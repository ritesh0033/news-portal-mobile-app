import { StyleSheet, View } from 'react-native';

const STEPS = 20;

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function interpolateHex(from: string, to: string, t: number): string {
  const [r1, g1, b1] = hexToRgb(from);
  const [r2, g2, b2] = hexToRgb(to);
  const r = Math.round(r1 + (r2 - r1) * t);
  const g = Math.round(g1 + (g2 - g1) * t);
  const b = Math.round(b1 + (b2 - b1) * t);
  return `rgb(${r},${g},${b})`;
}

/**
 * Horizontal brand gradient strip (`from-brand to-accent` or reversed) without native
 * dependencies so it stays Expo Go-compatible.
 */
export function BrandGradientBar({
  height = 6,
  reverse = false,
}: {
  height?: number;
  reverse?: boolean;
}) {
  const start = reverse ? '#F6B91A' : '#BB1919';
  const end = reverse ? '#BB1919' : '#F6B91A';

  return (
    <View style={[styles.row, { height }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {Array.from({ length: STEPS }, (_, i) => (
        <View
          key={i}
          style={[
            styles.step,
            { backgroundColor: interpolateHex(start, end, i / (STEPS - 1)) },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', width: '100%' },
  step: { flex: 1 },
});
