import * as Location from 'expo-location';
import { fetchWithTimeout } from '@/api/http';
import { kv } from '@/lib/storage';
import { locateReader } from './device-location';
import {
  _resetReaderPlaceForTest,
  getReaderPlaceSnapshot,
  getWeatherForCoords,
  guessPositionFromIp,
  reverseGeocodePlace,
  subscribeReaderPlace,
} from './place';
import * as sources from './sources';

jest.mock('@/api/http', () => ({ fetchWithTimeout: jest.fn() }));
jest.mock('@/lib/storage', () => {
  const store = new Map<string, string>();
  return {
    kv: {
      getString: (k: string) => store.get(k) ?? null,
      setString: (k: string, v: string) => store.set(k, v),
      remove: (k: string) => store.delete(k),
      getJSON: <T,>(k: string) => {
        const raw = store.get(k);
        return raw ? (JSON.parse(raw) as T) : null;
      },
      setJSON: (k: string, v: unknown) => store.set(k, JSON.stringify(v)),
      _clear: () => store.clear(),
    },
  };
});
jest.mock('expo-location', () => ({
  Accuracy: { Balanced: 3 },
  requestForegroundPermissionsAsync: jest.fn(),
  getForegroundPermissionsAsync: jest.fn(),
  getCurrentPositionAsync: jest.fn(),
  reverseGeocodeAsync: jest.fn(),
}));
jest.mock('./sources', () => ({
  loadDistricts: jest.fn(),
  loadMunicipalities: jest.fn(),
}));

const mFetch = fetchWithTimeout as jest.MockedFunction<typeof fetchWithTimeout>;
const mLocation = Location as jest.Mocked<typeof Location>;
const mSources = sources as jest.Mocked<typeof sources>;

function jsonResponse(body: unknown, ok = true): Response {
  return { ok, json: async () => body } as unknown as Response;
}

beforeEach(() => {
  jest.clearAllMocks();
  _resetReaderPlaceForTest();
  (kv as unknown as { _clear: () => void })._clear();
});

describe('reverseGeocodePlace', () => {
  it('merges Photon English city and Nominatim Nepali name and caches 24h', async () => {
    mFetch.mockImplementation(async (url) => {
      if (url.includes('photon.komoot.io')) {
        return jsonResponse({ features: [{ properties: { city: 'Pokhara', county: 'Kaski' } }] });
      }
      if (url.includes('accept-language=en')) {
        return jsonResponse({ address: { city: 'Pokhara', state_district: 'Kaski', country_code: 'np', country: 'Nepal' } });
      }
      return jsonResponse({ address: { city: 'पोखरा महानगरपालिका', state_district: 'कास्की', country_code: 'np', country: 'नेपाल' } });
    });

    const first = await reverseGeocodePlace(28.2096, 83.9856);
    expect(first).toEqual({
      name: 'पोखरा',
      nameEn: 'Pokhara',
      countryCode: 'np',
      candidates: expect.arrayContaining(['Pokhara', 'Kaski', 'पोखरा महानगरपालिका']),
    });
    expect(mFetch).toHaveBeenCalledTimes(3);

    // Second call hits kv-store cache instead of network.
    const second = await reverseGeocodePlace(28.2096, 83.9856);
    expect(second).toEqual(first);
    expect(mFetch).toHaveBeenCalledTimes(3);
  });

  it('appends country name when outside Nepal', async () => {
    mFetch.mockImplementation(async (url) => {
      if (url.includes('photon.komoot.io')) {
        return jsonResponse({ features: [{ properties: { city: 'London' } }] });
      }
      if (url.includes('accept-language=en')) {
        return jsonResponse({ address: { city: 'City of Westminster', country_code: 'gb', country: 'United Kingdom' } });
      }
      return jsonResponse({ address: { city: 'लण्डन', country_code: 'gb', country: 'संयुक्त अधिराज्य' } });
    });

    const res = await reverseGeocodePlace(51.5074, -0.1278);
    expect(res?.nameEn).toBe('London, United Kingdom');
    expect(res?.name).toBe('लण्डन, संयुक्त अधिराज्य');
    expect(res?.countryCode).toBe('gb');
  });
});

describe('getWeatherForCoords', () => {
  it('reads Open-Meteo weather details, day/night flag, timezone, and UTC offset and caches', async () => {
    mFetch.mockResolvedValueOnce(
      jsonResponse({
        timezone: 'Asia/Kathmandu',
        timezone_abbreviation: 'GMT+5:45',
        utc_offset_seconds: 20700,
        current: {
          temperature_2m: 22.7,
          weather_code: 1,
          is_day: 1,
          apparent_temperature: 23.4,
          relative_humidity_2m: 58,
          wind_speed_10m: 9.2,
        },
      }),
    );

    const first = await getWeatherForCoords(27.7172, 85.324);
    expect(first).toEqual({
      temperatureC: 22.7,
      weatherCode: 1,
      timeZone: 'Asia/Kathmandu',
      timeZoneAbbr: 'GMT+5:45',
      utcOffsetSeconds: 20700,
      isDay: true,
      feelsLikeC: 23.4,
      humidity: 58,
      windSpeedKmh: 9.2,
    });
    const second = await getWeatherForCoords(27.7172, 85.324);
    expect(second).toEqual(first);
    expect(mFetch).toHaveBeenCalledTimes(1);
  });

  it('reads UK GMT/BST offset and night flag', async () => {
    mFetch.mockResolvedValueOnce(
      jsonResponse({
        timezone: 'Europe/London',
        timezone_abbreviation: 'GMT',
        utc_offset_seconds: 0,
        current: {
          temperature_2m: 6.2,
          weather_code: 61,
          is_day: 0,
          apparent_temperature: 3.1,
          relative_humidity_2m: 86,
          wind_speed_10m: 18.5,
        },
      }),
    );

    const res = await getWeatherForCoords(51.5074, -0.1278);
    expect(res).toEqual({
      temperatureC: 6.2,
      weatherCode: 61,
      timeZone: 'Europe/London',
      timeZoneAbbr: 'GMT',
      utcOffsetSeconds: 0,
      isDay: false,
      feelsLikeC: 3.1,
      humidity: 86,
      windSpeedKmh: 18.5,
    });
  });

  it('bypasses cache when forceRefresh is true', async () => {
    mFetch
      .mockResolvedValueOnce(
        jsonResponse({
          timezone: 'Europe/London',
          timezone_abbreviation: 'GMT',
          utc_offset_seconds: 0,
          current: { temperature_2m: 7, weather_code: 3, is_day: 1 },
        }),
      )
      .mockResolvedValueOnce(
        jsonResponse({
          timezone: 'Europe/London',
          timezone_abbreviation: 'GMT',
          utc_offset_seconds: 0,
          current: { temperature_2m: 8.5, weather_code: 0, is_day: 1 },
        }),
      );

    await getWeatherForCoords(51.5074, -0.1278);
    const refreshed = await getWeatherForCoords(51.5074, -0.1278, undefined, true);
    expect(refreshed?.temperatureC).toBe(8.5);
    expect(mFetch).toHaveBeenCalledTimes(2);
  });
});

function waitForPlace(timeoutMs = 1000): Promise<ReturnType<typeof getReaderPlaceSnapshot>['place']> {
  const existing = getReaderPlaceSnapshot().place;
  if (existing) return Promise.resolve(existing);
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      unsub();
      resolve(getReaderPlaceSnapshot().place);
    }, timeoutMs);
    const unsub = subscribeReaderPlace(() => {
      const place = getReaderPlaceSnapshot().place;
      if (place) {
        clearTimeout(timer);
        unsub();
        resolve(place);
      }
    });
  });
}

describe('subscribeReaderPlace fallbacks', () => {
  it('keeps UK weather, timezone, and IP city fallback when reverse geocoders fail', async () => {
    mLocation.getForegroundPermissionsAsync.mockResolvedValue({
      granted: false,
      canAskAgain: true,
    } as Location.LocationPermissionResponse);

    mFetch.mockImplementation(async (url) => {
      if (url.includes('ipwho.is')) {
        return jsonResponse({
          success: true,
          latitude: 51.5074,
          longitude: -0.1278,
          city: 'London',
          country: 'United Kingdom',
          country_code: 'GB',
          timezone: { id: 'Europe/London', abbr: 'GMT', offset: 0 },
        });
      }
      if (url.includes('open-meteo.com')) {
        return jsonResponse({
          timezone: 'Europe/London',
          timezone_abbreviation: 'GMT',
          utc_offset_seconds: 0,
          current: {
            temperature_2m: 9.1,
            weather_code: 63,
            is_day: 0,
            apparent_temperature: 6.4,
            relative_humidity_2m: 82,
            wind_speed_10m: 20,
          },
        });
      }
      return jsonResponse({}, false);
    });

    const place = await waitForPlace();

    expect(place).toEqual({
      name: 'London, United Kingdom',
      nameEn: 'London, United Kingdom',
      countryCode: 'gb',
      timeZone: 'Europe/London',
      timeZoneAbbr: 'GMT',
      utcOffsetSeconds: 0,
      weather: {
        temperatureC: 9.1,
        weatherCode: 63,
        isDay: false,
        feelsLikeC: 6.4,
        humidity: 82,
        windSpeedKmh: 20,
      },
      source: 'ip',
    });
  });

  it('uses OS reverse geocode fallback for GPS when remote geocoders fail', async () => {
    mLocation.getForegroundPermissionsAsync.mockResolvedValue({
      granted: true,
      canAskAgain: true,
    } as Location.LocationPermissionResponse);
    mLocation.getCurrentPositionAsync.mockResolvedValue({
      coords: { latitude: 53.4808, longitude: -2.2426 },
    } as Location.LocationObject);
    mLocation.reverseGeocodeAsync.mockResolvedValue([
      { city: 'Manchester', country: 'United Kingdom', isoCountryCode: 'GB' } as Location.LocationGeocodedAddress,
    ]);

    mFetch.mockImplementation(async (url) => {
      if (url.includes('ipwho.is')) {
        return jsonResponse({ success: false });
      }
      if (url.includes('open-meteo.com')) {
        return jsonResponse({
          timezone: 'Europe/London',
          timezone_abbreviation: 'BST',
          utc_offset_seconds: 3600,
          current: { temperature_2m: 15.2, weather_code: 2, is_day: 1 },
        });
      }
      return jsonResponse({}, false);
    });

    const place = await waitForPlace();

    expect(place?.nameEn).toBe('Manchester, United Kingdom');
    expect(place?.countryCode).toBe('gb');
    expect(place?.timeZoneAbbr).toBe('BST');
    expect(place?.utcOffsetSeconds).toBe(3600);
    expect(place?.weather?.temperatureC).toBe(15.2);
  });
});

describe('guessPositionFromIp', () => {
  it('returns ip coordinates on success and null on failure', async () => {
    mFetch.mockResolvedValueOnce(jsonResponse({ success: true, latitude: 27.7, longitude: 85.3 }));
    await expect(guessPositionFromIp()).resolves.toEqual({ lat: 27.7, lon: 85.3, source: 'ip' });

    mFetch.mockRejectedValueOnce(new Error('network'));
    await expect(guessPositionFromIp()).resolves.toBeNull();
  });
});

describe('locateReader with Photon/Nominatim fallback', () => {
  it('falls back to remote reverse geocoding when OS reverseGeocodeAsync returns empty', async () => {
    mLocation.requestForegroundPermissionsAsync.mockResolvedValue({ granted: true } as Location.LocationPermissionResponse);
    mLocation.getCurrentPositionAsync.mockResolvedValue({ coords: { latitude: 27.7172, longitude: 85.324 } } as Location.LocationObject);
    mLocation.reverseGeocodeAsync.mockResolvedValue([]);

    mFetch.mockImplementation(async (url) => {
      if (url.includes('photon.komoot.io')) {
        return jsonResponse({ features: [{ properties: { city: 'Kathmandu', county: 'Kathmandu' } }] });
      }
      if (url.includes('accept-language=en')) {
        return jsonResponse({ address: { city: 'Kathmandu', state_district: 'Kathmandu', country_code: 'np' } });
      }
      return jsonResponse({ address: { city: 'काठमाडौं', state_district: 'काठमाडौं', country_code: 'np' } });
    });

    const district = { id: 10, province: 3, name: 'Kathmandu', name_np: 'काठमाडौं', code: 'KTM' };
    const municipality = {
      id: 101,
      district: 10,
      name: 'Kathmandu Metropolitan City',
      name_np: 'काठमाडौं महानगरपालिका',
      code: 'KTM-1',
      type: 'metropolitan' as const,
      total_wards: 32,
    };
    mSources.loadDistricts.mockResolvedValue([district]);
    mSources.loadMunicipalities.mockResolvedValue([municipality]);

    const res = await locateReader();
    expect(res).toEqual({ status: 'ok', district, municipality });
  });
});
