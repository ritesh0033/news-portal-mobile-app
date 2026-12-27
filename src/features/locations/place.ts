import * as Location from 'expo-location';
import { AppState } from 'react-native';
import { fetchWithTimeout } from '@/api/http';
import { kv } from '@/lib/storage';

/**
 * Web-parity live reader location, reverse geocoding, and weather (mirrors
 * `frontend/src/lib/reader-position.ts`, `geocode.ts`, and `weather.ts`, plus
 * `docs/API_INTEGRATION.md` §3).
 *
 * Uses free, keyless public endpoints directly (not Django):
 * - ipwho.is for an instant IP-based city/timezone/offset guess without prompting
 * - Photon (Komoot) + Nominatim (OpenStreetMap) for bilingual English/Nepali place names
 * - Open-Meteo for current weather, day/night flag, IANA timezone, and UTC offset
 */

const IP_LOOKUP_URL = 'https://ipwho.is/?fields=success,latitude,longitude,city,country,country_code,timezone';
const PHOTON_URL = 'https://photon.komoot.io/reverse';
const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/reverse';
const WEATHER_URL = 'https://api.open-meteo.com/v1/forecast';
const GEOCODE_HEADERS = { 'User-Agent': 'nepali-awaz-mobile/1.0 (weather place name)' };

const GEOCODE_TTL_MS = 24 * 60 * 60_000;
const WEATHER_TTL_MS = 15 * 60_000;

const DEVANAGARI = /[ऀ-ॿ]/;
/** "पोखरा महानगरपालिका" → "पोखरा": municipality type is noise in a compact place label. */
const MUNICIPALITY_SUFFIX = /\s*(उप)?(महा)?नगरपालिका$|\s*गाउँपालिका$/;
const ADDRESS_KEYS = ['city', 'town', 'village', 'municipality', 'suburb', 'city_district', 'county', 'state_district'] as const;

export interface ReaderPosition {
  lat: number;
  lon: number;
  source: 'gps' | 'ip';
}

interface IpFallbackMeta {
  city: string | null;
  country: string | null;
  countryCode: string | null;
  timeZone: string | null;
  timeZoneAbbr: string | null;
  utcOffsetSeconds: number | null;
}

export interface PlaceWeather {
  temperatureC: number;
  weatherCode: number;
  timeZone: string | null;
  timeZoneAbbr: string | null;
  utcOffsetSeconds: number | null;
  isDay: boolean | null;
  feelsLikeC: number | null;
  humidity: number | null;
  windSpeedKmh: number | null;
}

export interface PlaceResolution {
  name: string;
  nameEn: string;
  countryCode: string | null;
  /** Raw locality/district names from geocoders for matching Nepal districts/municipalities. */
  candidates: string[];
}

export interface ReaderPlaceWeather {
  temperatureC: number;
  weatherCode: number;
  isDay: boolean | null;
  feelsLikeC: number | null;
  humidity: number | null;
  windSpeedKmh: number | null;
}

export interface ReaderPlace {
  name: string;
  nameEn: string;
  countryCode: string | null;
  timeZone: string | null;
  timeZoneAbbr: string | null;
  utcOffsetSeconds: number | null;
  weather: ReaderPlaceWeather | null;
  source: 'gps' | 'ip';
}

export type LocationPermission = 'granted' | 'prompt' | 'denied' | 'unknown';

interface CachedEntry<T> {
  at: number;
  value: T;
}

/** ~110 m precision: tells neighbouring municipalities apart without leaking exact coordinates. */
export const roundCoord = (n: number): number => Math.round(n * 1000) / 1000;
/** ~1.1 km precision for Open-Meteo caching (docs/API_INTEGRATION.md §3). */
const roundWeatherCoord = (n: number): number => Math.round(n * 100) / 100;

const inFlightGeocode = new Map<string, Promise<PlaceResolution | null>>();
const inFlightWeather = new Map<string, Promise<PlaceWeather | null>>();

function readKvCache<T>(key: string, maxAgeMs: number): T | null {
  try {
    const entry = kv.getJSON<CachedEntry<T>>(key);
    if (entry && Date.now() - entry.at < maxAgeMs) return entry.value;
  } catch {
    // Storage unavailable in unit tests or transient SQLite issues — continue with network.
  }
  return null;
}

function writeKvCache<T>(key: string, value: T): void {
  try {
    kv.setJSON(key, { at: Date.now(), value } satisfies CachedEntry<T>);
  } catch {
    // Cache writes are best-effort.
  }
}

async function getJson<T>(url: string, headers?: Record<string, string>, signal?: AbortSignal): Promise<T | null> {
  try {
    const res = await fetchWithTimeout(url, { headers }, signal);
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}

function buildUrl(base: string, params: Record<string, string | number>): string {
  const qs = Object.entries(params)
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
    .join('&');
  return `${base}?${qs}`;
}

interface PhotonResult {
  city: string | null;
  candidates: string[];
}

async function photonCity(lat: number, lon: number, signal?: AbortSignal): Promise<PhotonResult> {
  const url = buildUrl(PHOTON_URL, { lat, lon, lang: 'en' });
  const data = await getJson<{ features?: { properties?: Record<string, string> }[] }>(url, GEOCODE_HEADERS, signal);
  const p = data?.features?.[0]?.properties;
  if (!p) return { city: null, candidates: [] };
  const city =
    p.city ?? (['city', 'town', 'village'].includes(p.type ?? '') && p.name ? p.name : null) ?? p.county ?? p.state ?? null;
  const candidates = [p.county, p.city, p.name, p.district, p.state].filter((v): v is string => Boolean(v));
  return { city, candidates };
}

async function nominatimAddress(lat: number, lon: number, language: 'ne' | 'en', signal?: AbortSignal): Promise<Record<string, string> | null> {
  const url = buildUrl(NOMINATIM_URL, { format: 'jsonv2', lat, lon, zoom: 10, 'accept-language': language });
  const data = await getJson<{ address?: Record<string, string> }>(url, GEOCODE_HEADERS, signal);
  return data?.address ?? null;
}

const settlement = (address: Record<string, string> | null): string | null => {
  if (!address) return null;
  for (const key of ADDRESS_KEYS) if (address[key]) return address[key];
  return null;
};

/**
 * Resolves coordinates into bilingual place names via Photon + Nominatim (cached 24 h in kv-store).
 */
export function reverseGeocodePlace(latitude: number, longitude: number, signal?: AbortSignal): Promise<PlaceResolution | null> {
  const lat = roundCoord(latitude);
  const lon = roundCoord(longitude);
  const key = `place:geo:${lat},${lon}`;

  const cached = readKvCache<PlaceResolution>(key, GEOCODE_TTL_MS);
  if (cached) return Promise.resolve(cached);

  const pending = inFlightGeocode.get(key);
  if (pending) return pending;

  const task = (async (): Promise<PlaceResolution | null> => {
    const [photon, addressEn, addressNp] = await Promise.all([
      photonCity(lat, lon, signal),
      nominatimAddress(lat, lon, 'en', signal),
      nominatimAddress(lat, lon, 'ne', signal),
    ]);
    const cityNameEn = photon.city ?? settlement(addressEn);
    const nominatimNp = settlement(addressNp);
    const cityNameNp =
      nominatimNp && DEVANAGARI.test(nominatimNp) ? nominatimNp.replace(MUNICIPALITY_SUFFIX, '') || nominatimNp : cityNameEn;
    if (!cityNameNp || !cityNameEn) return null;

    const countryCode = (addressEn?.country_code ?? addressNp?.country_code ?? '').toLowerCase() || null;
    const abroad = countryCode !== null && countryCode !== 'np';
    const countryEn = addressEn?.country;
    const countryNp = addressNp?.country ?? countryEn;

    const candidates = Array.from(
      new Set([
        ...photon.candidates,
        ...(addressEn ? [addressEn.state_district, addressEn.county, addressEn.city, addressEn.town, addressEn.municipality, addressEn.village] : []),
        ...(addressNp ? [addressNp.state_district, addressNp.county, addressNp.city, addressNp.town, addressNp.municipality, addressNp.village] : []),
      ].filter((v): v is string => Boolean(v))),
    );

    const resolved: PlaceResolution = {
      name: abroad && countryNp ? `${cityNameNp}, ${countryNp}` : cityNameNp,
      nameEn: abroad && countryEn ? `${cityNameEn}, ${countryEn}` : cityNameEn,
      countryCode,
      candidates,
    };
    writeKvCache(key, resolved);
    return resolved;
  })().finally(() => {
    inFlightGeocode.delete(key);
  });

  inFlightGeocode.set(key, task);
  return task;
}

/**
 * Fetches current weather, day/night flag, IANA timezone, and UTC offset from Open-Meteo
 * (cached 15 min in kv-store unless `forceRefresh` is true).
 */
export function getWeatherForCoords(
  latitude: number,
  longitude: number,
  signal?: AbortSignal,
  forceRefresh = false,
): Promise<PlaceWeather | null> {
  const lat = roundWeatherCoord(latitude);
  const lon = roundWeatherCoord(longitude);
  const key = `place:weather:${lat},${lon}`;

  if (!forceRefresh) {
    const cached = readKvCache<PlaceWeather>(key, WEATHER_TTL_MS);
    if (cached && 'utcOffsetSeconds' in cached && 'isDay' in cached && 'timeZoneAbbr' in cached) {
      return Promise.resolve(cached);
    }
  }

  const pending = !forceRefresh ? inFlightWeather.get(key) : undefined;
  if (pending) return pending;

  const task = (async (): Promise<PlaceWeather | null> => {
    const url = buildUrl(WEATHER_URL, {
      latitude: lat,
      longitude: lon,
      current: 'temperature_2m,weather_code,is_day,apparent_temperature,relative_humidity_2m,wind_speed_10m',
      timezone: 'auto',
    });
    const data = await getJson<{
      current?: {
        temperature_2m?: number;
        weather_code?: number;
        is_day?: number;
        apparent_temperature?: number;
        relative_humidity_2m?: number;
        wind_speed_10m?: number;
      };
      timezone?: string;
      timezone_abbreviation?: string;
      utc_offset_seconds?: number;
    }>(url, undefined, signal);
    const temp = data?.current?.temperature_2m;
    const code = data?.current?.weather_code;
    if (typeof temp !== 'number' || typeof code !== 'number') return null;
    const weather: PlaceWeather = {
      temperatureC: temp,
      weatherCode: code,
      timeZone: data?.timezone ?? null,
      timeZoneAbbr: typeof data?.timezone_abbreviation === 'string' && data.timezone_abbreviation ? data.timezone_abbreviation : null,
      utcOffsetSeconds: typeof data?.utc_offset_seconds === 'number' ? data.utc_offset_seconds : null,
      isDay: data?.current?.is_day === 1 ? true : data?.current?.is_day === 0 ? false : null,
      feelsLikeC: typeof data?.current?.apparent_temperature === 'number' ? data.current.apparent_temperature : null,
      humidity: typeof data?.current?.relative_humidity_2m === 'number' ? data.current.relative_humidity_2m : null,
      windSpeedKmh: typeof data?.current?.wind_speed_10m === 'number' ? data.current.wind_speed_10m : null,
    };
    writeKvCache(key, weather);
    return weather;
  })().finally(() => {
    inFlightWeather.delete(key);
  });

  if (!forceRefresh) inFlightWeather.set(key, task);
  return task;
}

interface IpLookupResponse {
  success?: boolean;
  latitude?: number;
  longitude?: number;
  city?: string;
  country?: string;
  country_code?: string;
  timezone?: {
    id?: string;
    abbr?: string;
    offset?: number;
  };
}

async function fetchIpLocation(signal?: AbortSignal): Promise<{ position: ReaderPosition; fallback: IpFallbackMeta } | null> {
  const body = await getJson<IpLookupResponse>(IP_LOOKUP_URL, undefined, signal);
  if (body?.success && typeof body.latitude === 'number' && typeof body.longitude === 'number') {
    const countryCode = typeof body.country_code === 'string' && body.country_code ? body.country_code.toLowerCase() : null;
    const fallback: IpFallbackMeta = {
      city: typeof body.city === 'string' && body.city ? body.city : null,
      country: typeof body.country === 'string' && body.country ? body.country : null,
      countryCode,
      timeZone: typeof body.timezone?.id === 'string' && body.timezone.id ? body.timezone.id : null,
      timeZoneAbbr: typeof body.timezone?.abbr === 'string' && body.timezone.abbr ? body.timezone.abbr : null,
      utcOffsetSeconds: typeof body.timezone?.offset === 'number' ? body.timezone.offset : null,
    };
    return {
      position: { lat: body.latitude, lon: body.longitude, source: 'ip' },
      fallback,
    };
  }
  return null;
}

/** Approximate coordinates from the reader's IP (no permission required). */
export async function guessPositionFromIp(signal?: AbortSignal): Promise<ReaderPosition | null> {
  const result = await fetchIpLocation(signal);
  return result ? result.position : null;
}

async function osReverseGeocodeFallback(latitude: number, longitude: number): Promise<PlaceResolution | null> {
  try {
    const item = (await Location.reverseGeocodeAsync({ latitude, longitude }))[0];
    if (!item) return null;
    const city = item.city ?? item.subregion ?? item.district ?? item.region ?? item.name ?? null;
    if (!city) return null;
    const countryCode = item.isoCountryCode ? item.isoCountryCode.toLowerCase() : null;
    const abroad = countryCode !== null && countryCode !== 'np';
    const label = abroad && item.country ? `${city}, ${item.country}` : city;
    return {
      name: label,
      nameEn: label,
      countryCode,
      candidates: [item.subregion, item.district, item.city, item.region, item.name].filter((v): v is string => Boolean(v)),
    };
  } catch {
    return null;
  }
}

function ipFallbackToPlace(meta: IpFallbackMeta | null): PlaceResolution | null {
  if (!meta?.city) return null;
  const abroad = meta.countryCode !== null && meta.countryCode !== 'np';
  const label = abroad && meta.country ? `${meta.city}, ${meta.country}` : meta.city;
  return {
    name: label,
    nameEn: label,
    countryCode: meta.countryCode,
    candidates: [meta.city],
  };
}

// ── Shared reactive reader-place store (mirrors frontend/src/lib/reader-position.ts) ──

let currentPosition: ReaderPosition | null = null;
let currentIpFallback: IpFallbackMeta | null = null;
let currentPlace: ReaderPlace | null = null;
let currentPermission: LocationPermission = 'unknown';
let started = false;
let subscriberCount = 0;
let weatherTimer: ReturnType<typeof setInterval> | null = null;
let appStateSub: { remove: () => void } | null = null;
const listeners = new Set<() => void>();

export interface ReaderPlaceSnapshot {
  place: ReaderPlace | null;
  position: ReaderPosition | null;
  permission: LocationPermission;
}

let snapshot: ReaderPlaceSnapshot = {
  place: currentPlace,
  position: currentPosition,
  permission: currentPermission,
};

function notify(): void {
  snapshot = { place: currentPlace, position: currentPosition, permission: currentPermission };
  listeners.forEach((listener) => listener());
}

async function resolvePosition(pos: ReaderPosition, forceRefresh = false): Promise<void> {
  const [geoResult, weather] = await Promise.all([
    reverseGeocodePlace(pos.lat, pos.lon),
    getWeatherForCoords(pos.lat, pos.lon, undefined, forceRefresh),
  ]);
  // A newer position (e.g. GPS replacing IP) may have arrived while these requests were in flight.
  if (pos !== currentPosition) return;

  const ipMeta = pos.source === 'ip' ? currentIpFallback : null;
  let geo = geoResult;
  if (!geo && pos.source === 'gps') {
    geo = await osReverseGeocodeFallback(pos.lat, pos.lon);
    if (pos !== currentPosition) return;
  }
  if (!geo && ipMeta) {
    geo = ipFallbackToPlace(ipMeta);
  }

  const timeZone = weather?.timeZone ?? ipMeta?.timeZone ?? null;
  const timeZoneAbbr = weather?.timeZoneAbbr ?? ipMeta?.timeZoneAbbr ?? null;
  const utcOffsetSeconds = weather?.utcOffsetSeconds ?? ipMeta?.utcOffsetSeconds ?? null;
  const countryCode = geo?.countryCode ?? ipMeta?.countryCode ?? null;

  // Never discard live weather, timezone, or UTC offset just because reverse geocoding failed.
  if (!geo && !weather && utcOffsetSeconds === null) return;

  currentPlace = {
    name: geo?.name ?? '',
    nameEn: geo?.nameEn ?? '',
    countryCode,
    timeZone,
    timeZoneAbbr,
    utcOffsetSeconds,
    weather: weather
      ? {
          temperatureC: weather.temperatureC,
          weatherCode: weather.weatherCode,
          isDay: weather.isDay,
          feelsLikeC: weather.feelsLikeC,
          humidity: weather.humidity,
          windSpeedKmh: weather.windSpeedKmh,
        }
      : null,
    source: pos.source,
  };
  notify();
}

function publishPosition(next: ReaderPosition, options?: { ipFallback?: IpFallbackMeta | null; forceRefresh?: boolean }): void {
  if (currentPosition?.source === 'gps' && next.source === 'ip') return;
  if (next.source === 'ip' && options?.ipFallback !== undefined) {
    currentIpFallback = options.ipFallback;
  }
  const samePosition =
    currentPosition !== null &&
    currentPosition.source === next.source &&
    roundCoord(currentPosition.lat) === roundCoord(next.lat) &&
    roundCoord(currentPosition.lon) === roundCoord(next.lon);

  if (samePosition && !options?.forceRefresh) return;

  currentPosition = next;
  notify();
  void resolvePosition(next, Boolean(options?.forceRefresh));
}

async function fetchGpsPosition(forceRefresh = false): Promise<boolean> {
  try {
    const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    publishPosition(
      { lat: pos.coords.latitude, lon: pos.coords.longitude, source: 'gps' },
      { forceRefresh },
    );
    return true;
  } catch {
    return false;
  }
}

async function syncPermissionAndLocation(forceRefresh = false): Promise<void> {
  try {
    const perm = await Location.getForegroundPermissionsAsync();
    currentPermission = perm.granted ? 'granted' : perm.canAskAgain === false ? 'denied' : 'prompt';
    notify();
    if (perm.granted) {
      await fetchGpsPosition(forceRefresh);
      return;
    }
  } catch {
    // Location services unavailable on device — keep IP guess.
  }
  if (forceRefresh || currentPosition?.source !== 'gps') {
    const ipResult = await fetchIpLocation();
    if (ipResult) publishPosition(ipResult.position, { ipFallback: ipResult.fallback, forceRefresh });
  }
}

async function bootstrap(): Promise<void> {
  void fetchIpLocation().then((ipResult) => {
    if (ipResult) publishPosition(ipResult.position, { ipFallback: ipResult.fallback });
  });

  try {
    const perm = await Location.getForegroundPermissionsAsync();
    currentPermission = perm.granted ? 'granted' : perm.canAskAgain === false ? 'denied' : 'prompt';
    notify();
    if (perm.granted) await fetchGpsPosition();
  } catch {
    // Location services unavailable on device — keep IP guess.
  }
}

/** Prompts for foreground GPS permission (if needed) and refreshes live place & weather. */
export async function requestPreciseLocation(): Promise<boolean> {
  try {
    const perm = await Location.requestForegroundPermissionsAsync();
    if (!perm.granted) {
      currentPermission = perm.canAskAgain === false ? 'denied' : 'prompt';
      notify();
      return false;
    }
    currentPermission = 'granted';
    notify();
    return await fetchGpsPosition(true);
  } catch {
    return false;
  }
}

/** Re-checks the live location and weather without prompting for permission. */
export async function refreshReaderLocation(): Promise<void> {
  await syncPermissionAndLocation(true);
}

export function subscribeReaderPlace(listener: () => void): () => void {
  listeners.add(listener);
  subscriberCount += 1;
  if (!started) {
    started = true;
    void bootstrap();
  }
  if (weatherTimer === null) {
    weatherTimer = setInterval(() => {
      if (currentPosition) void resolvePosition(currentPosition);
    }, WEATHER_TTL_MS);
  }
  if (appStateSub === null && typeof AppState?.addEventListener === 'function') {
    appStateSub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void syncPermissionAndLocation(false);
    });
  }
  return () => {
    listeners.delete(listener);
    subscriberCount = Math.max(0, subscriberCount - 1);
    if (subscriberCount === 0) {
      if (weatherTimer !== null) {
        clearInterval(weatherTimer);
        weatherTimer = null;
      }
      if (appStateSub !== null) {
        appStateSub.remove();
        appStateSub = null;
      }
    }
  };
}

export function getReaderPlaceSnapshot(): ReaderPlaceSnapshot {
  return snapshot;
}

/** Test-only reset for clean unit test isolation. */
export function _resetReaderPlaceForTest(): void {
  currentPosition = null;
  currentIpFallback = null;
  currentPlace = null;
  currentPermission = 'unknown';
  started = false;
  subscriberCount = 0;
  if (weatherTimer !== null) {
    clearInterval(weatherTimer);
    weatherTimer = null;
  }
  if (appStateSub !== null) {
    appStateSub.remove();
    appStateSub = null;
  }
  inFlightGeocode.clear();
  inFlightWeather.clear();
  snapshot = { place: null, position: null, permission: 'unknown' };
}
