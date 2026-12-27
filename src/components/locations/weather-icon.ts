import type Ionicons from '@expo/vector-icons/Ionicons';

type IconName = keyof typeof Ionicons.glyphMap;

/** Maps an Open-Meteo WMO weather interpretation code + day/night flag to an Ionicons glyph. */
export function weatherIcon(code: number, isDay: boolean): IconName {
  if (code === 0) return isDay ? 'sunny-outline' : 'moon-outline';
  if (code >= 1 && code <= 3) return isDay ? 'partly-sunny-outline' : 'cloudy-night-outline';
  if (code === 45 || code === 48) return 'cloudy-outline';
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return 'rainy-outline';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow-outline';
  if (code >= 95) return 'thunderstorm-outline';
  return isDay ? 'partly-sunny-outline' : 'cloudy-night-outline';
}
