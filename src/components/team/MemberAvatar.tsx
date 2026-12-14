import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { nameInitials } from '@/features/team/org';
import { useTheme } from '@/theme';

/**
 * Round member photo with a soft brand ring, or initials on a brand circle
 * when no photo is set (matching `frontend/src/components/team/TeamMemberCard.tsx`).
 */
export function MemberAvatar({ uri, size, name = '' }: { uri: string | null; size: number; name?: string }) {
  const { colors, dark } = useTheme();
  const initials = nameInitials(name);
  const ringColor = dark ? 'rgba(187, 25, 25, 0.24)' : 'rgba(187, 25, 25, 0.12)';

  const ringPadding = size >= 96 ? 8 : 6;

  return (
    <View
      style={[
        styles.ring,
        {
          width: size + ringPadding,
          height: size + ringPadding,
          borderRadius: (size + ringPadding) / 2,
          borderWidth: size >= 96 ? 4 : 3,
          borderColor: ringColor,
        },
      ]}>
      {uri ? (
        <Image
          source={uri}
          style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: colors.skeleton }}
          contentFit="cover"
          transition={150}
        />
      ) : (
        <View
          style={[
            styles.fallback,
            {
              width: size,
              height: size,
              borderRadius: size / 2,
              backgroundColor: colors.brand,
            },
          ]}>
          {initials ? (
            <AppText style={[styles.initials, { fontSize: Math.round(size / 3), lineHeight: Math.round(size / 2.4) }]}>
              {initials}
            </AppText>
          ) : (
            <Ionicons name="person" size={size * 0.48} color="#FFFFFF" />
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  ring: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  fallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
});
