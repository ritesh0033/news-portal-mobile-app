import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { apiErrorMessage } from '@/api/errors';
import { AuthForm } from '@/components/accounts/AuthForm';
import { GoogleSignInButton } from '@/components/accounts/GoogleSignInButton';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { syncWardIfUnset, useGoogleAuth, useLogin } from '@/features/accounts/hooks';
import { postAuthDestination } from '@/features/accounts/roles';
import type { User } from '@/features/accounts/types';
import { useT } from '@/i18n';
import { useEdition } from '@/stores/preferences.store';
import { radius, spacing, useTheme } from '@/theme';

export default function LoginScreen() {
  const t = useT();
  const edition = useEdition();
  const { colors } = useTheme();
  const router = useRouter();
  const login = useLogin();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const finishAuth = async (user: User) => {
    await syncWardIfUnset(user.ward);
    const dest = postAuthDestination(user);
    if (dest) {
      router.replace(dest);
      return;
    }
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  const google = useGoogleAuth(finishAuth);

  const submit = () => {
    google.clearError();
    login.mutate({ email: email.trim(), password }, { onSuccess: finishAuth });
  };

  const activeError = google.errorMessage ?? (login.isError ? apiErrorMessage(login.error, edition) : null);

  return (
    <AuthForm title={t('signIn')} error={activeError}>
      <TextField
        label={t('email')}
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        textContentType="emailAddress"
      />
      <TextField
        label={t('password')}
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="done"
        onSubmitEditing={submit}
      />
      <Button
        title={t('signIn')}
        onPress={submit}
        loading={login.isPending}
        disabled={!email.trim() || !password || google.isPending}
        style={styles.pillButton}
      />

      <View style={styles.dividerRow}>
        <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
        <AppText variant="caption" tone="muted">
          {t('or')}
        </AppText>
        <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
      </View>

      <GoogleSignInButton
        onPress={() => void google.trigger()}
        loading={google.isPending}
        disabled={login.isPending}
      />

      <Button
        title={`${t('noAccount')} ${t('register')}`}
        backgroundColor={colors.primary}
        textColor="#FFFFFF"
        onPress={() => router.replace('/(auth)/register')}
        style={styles.pillButton}
      />
    </AuthForm>
  );
}

const styles = StyleSheet.create({
  pillButton: {
    borderRadius: radius.md,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginVertical: spacing.xs,
  },
  dividerLine: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
  },
});
