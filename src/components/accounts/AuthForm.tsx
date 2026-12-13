import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { radius, spacing, useTheme } from '@/theme';

/** Shared centered shell for login and register: pill title badge, fields, error line. */
export function AuthForm({ title, error, children }: { title: string; error?: string | null; children: ReactNode }) {
  const { colors } = useTheme();
  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.inner}>
          <View style={styles.header}>
            <View style={[styles.titleBadge, { backgroundColor: colors.primary }]}>
              <AppText variant="heading" tone="inverse" style={styles.titleText}>
                {title.toUpperCase()}
              </AppText>
            </View>
          </View>
          {children}
          {error ? (
            <AppText tone="primary" style={styles.errorText}>
              {error}
            </AppText>
          ) : null}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  inner: {
    width: '100%',
    maxWidth: 420,
    gap: spacing.md,
  },
  header: {
    width: '100%',
    marginBottom: spacing.sm,
  },
  titleBadge: {
    width: '100%',
    minHeight: 48,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleText: {
    textAlign: 'center',
    letterSpacing: 1.5,
  },
  errorText: {
    textAlign: 'center',
  },
});
