import * as Location from 'expo-location';
import { loadDistricts, loadMunicipalities } from './sources';
import type { District, Municipality } from './types';

export type LocateResult =
  | { status: 'denied' }
  | { status: 'unavailable' }
  | { status: 'outside' }
  | { status: 'ok'; district: District; municipality: Municipality | null };

/** "Kathmandu Metropolitan City" / "Lalitpur Sub-Metropolitan" → "kathmandu" / "lalitpur". */
function normalise(name: string | null | undefined): string {
  return (name ?? '')
    .toLowerCase()
    .replace(/\b(metropolitan|sub-metropolitan|sub metropolitan|rural|municipality|city|district|gaunpalika|nagarpalika)\b/g, '')
    .replace(/[^a-zऀ-ॿ]+/g, ' ')
    .trim();
}

function sameName(a: string, b: string): boolean {
  return a.length > 0 && b.length > 0 && (a === b || a.startsWith(b) || b.startsWith(a));
}

/**
 * GPS → on-device reverse geocode → the matching district (and municipality when the
 * geocoder names one). Coordinates never leave the phone — only the names are matched
 * against the location lists (the offline copy when synced). Ward boundaries can't be known this way, so the
 * reader still confirms the ward number.
 */
export async function locateReader(): Promise<LocateResult> {
  const permission = await Location.requestForegroundPermissionsAsync();
  if (!permission.granted) return { status: 'denied' };

  let places: Location.LocationGeocodedAddress[];
  try {
    const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    places = await Location.reverseGeocodeAsync(position.coords);
  } catch {
    return { status: 'unavailable' };
  }
  const place = places[0];
  if (!place) return { status: 'unavailable' };
  if (place.isoCountryCode && place.isoCountryCode !== 'NP') return { status: 'outside' };

  const candidates = [place.subregion, place.district, place.city, place.region].map(normalise).filter(Boolean);
  const districts = await loadDistricts();
  const district = districts.find((d) => candidates.some((c) => sameName(normalise(d.name), c) || sameName(normalise(d.name_np), c)));
  if (!district) return { status: 'unavailable' };

  const cityNames = [place.city, place.district, place.name].map(normalise).filter(Boolean);
  const municipalities = await loadMunicipalities(district.id);
  const municipality =
    municipalities.find((m) => cityNames.some((c) => sameName(normalise(m.name), c) || sameName(normalise(m.name_np), c))) ?? null;

  return { status: 'ok', district, municipality };
}
