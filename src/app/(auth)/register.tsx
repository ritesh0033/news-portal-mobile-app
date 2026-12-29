import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { apiErrorMessage } from '@/api/errors';
import { AuthForm } from '@/components/accounts/AuthForm';
import { GoogleSignInButton } from '@/components/accounts/GoogleSignInButton';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { syncWardIfUnset, useGoogleAuth, useRegister } from '@/features/accounts/hooks';
import { postAuthDestination } from '@/features/accounts/roles';
import type { User } from '@/features/accounts/types';
import { useT } from '@/i18n';
import { useEdition, usePreferencesStore } from '@/stores/preferences.store';
import { radius, spacing, useTheme } from '@/theme';

export default function RegisterScreen() {
  const t = useT();
  const edition = useEdition();
  const { colors } = useTheme();
  const router = useRouter();
  const register = useRegister();
  const wardId = usePreferencesStore((s) => s.ward?.id);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');

  const finishAuth = async (user?: User) => {
    if (user) await syncWardIfUnset(user.ward);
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
    register.mutate(
      {
        full_name: fullName.trim(),
        email: email.trim(),
        password,
        phone: phone.trim() || undefined,
        // The device's ward becomes the account's location preference.
        ward: wardId,
      },
      { onSuccess: () => void finishAuth() },
    );
  };

  const activeError = google.errorMessage ?? (register.isError ? apiErrorMessage(register.error, edition) : null);

  return (
    <AuthForm title={t('register')} error={activeError}>
      <TextField label={t('fullName')} value={fullName} onChangeText={setFullName} autoComplete="name" textContentType="name" />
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
        autoComplete="new-password"
        textContentType="newPassword"
      />
      <TextField
        label={t('phone')}
        value={phone}
        onChangeText={setPhone}
        keyboardType="phone-pad"
        autoComplete="tel"
        returnKeyType="done"
        onSubmitEditing={submit}
      />
      <Button
        title={t('register')}
        onPress={submit}
        loading={register.isPending}
        disabled={!fullName.trim() || !email.trim() || password.length < 8 || google.isPending}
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
        disabled={register.isPending}
      />

      <Button
        title={`${t('haveAccount')} ${t('signIn')}`}
        backgroundColor={colors.primary}
        textColor="#FFFFFF"
        onPress={() => router.replace('/(auth)/login')}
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
