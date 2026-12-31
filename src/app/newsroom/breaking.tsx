import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { apiErrorMessage } from '@/api/errors';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { EDITION_LABEL, LOCATION_SCOPES, SCOPE_LABEL, SCOPES } from '@/components/newsroom/labels';
import { NewsroomOnly } from '@/components/newsroom/NewsroomOnly';
import { WardField } from '@/components/newsroom/WardField';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Segmented } from '@/components/ui/Segmented';
import { SelectSheet, type SelectOption } from '@/components/ui/SelectSheet';
import { TextField } from '@/components/ui/TextField';
import { useCapabilities } from '@/features/accounts/hooks';
import { useCategories } from '@/features/news/hooks';
import type { ScopeLevel } from '@/features/news/types';
import { useCreateArticle } from '@/features/newsroom/hooks';
import { breakingPayload } from '@/features/newsroom/payload';
import { useT } from '@/i18n';
import { isEdition, type Edition } from '@/lib/edition';
import { pick } from '@/lib/format';
import { useEdition } from '@/stores/preferences.store';
import { spacing } from '@/theme';

const EDITION_OPTIONS: Edition[] = ['en', 'ne'];

/** A headline-only breaking story: live at once, details added later from My articles. */
export default function BreakingScreen() {
  const params = useLocalSearchParams<{ edition?: string }>();
  const t = useT();
  const sessionEdition = useEdition();
  const caps = useCapabilities();
  const router = useRouter();
  const [selectedEdition, setSelectedEdition] = useState<Edition>(
    isEdition(params.edition) ? params.edition : sessionEdition,
  );
  const targetEdition = caps.isSuperadmin ? selectedEdition : sessionEdition;
  const categories = useCategories(targetEdition);
  const create = useCreateArticle();
  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [scope, setScope] = useState<ScopeLevel>('national');
  const [wardId, setWardId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const changeEdition = (next: Edition) => {
    setSelectedEdition(next);
    setCategoryId(null);
  };

  const options = useMemo<SelectOption<number>[]>(
    () =>
      (categories.data ?? []).flatMap((c) => [
        { value: c.id, label: pick(c.name, c.name_np, targetEdition) },
        ...c.children.map((child) => ({ value: child.id, label: pick(child.name, child.name_np, targetEdition), nested: true })),
      ]),
    [categories.data, targetEdition],
  );

  const submit = () => {
    if (!title.trim()) return setError(t('missingTitle'));
    if (categoryId === null) return setError(t('missingCategory'));
    setError(null);
    create.mutate(breakingPayload({ title, categoryId, scope, wardId }, targetEdition), {
      onSuccess: () => router.back(),
      onError: (e) => setError(apiErrorMessage(e, sessionEdition)),
    });
  };

  return (
    <NewsroomOnly>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
        <Stack.Screen options={{ title: t('breakingHeadline') }} />
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.content}>
            <AppText tone="muted">{t('breakingHint')}</AppText>
            {caps.isSuperadmin ? (
              <View style={styles.editionWrap}>
                <AppText variant="label">{t('edition')}</AppText>
                <Segmented<Edition>
                  value={selectedEdition}
                  onChange={changeEdition}
                  options={EDITION_OPTIONS.map((value) => ({ value, label: t(EDITION_LABEL[value]) }))}
                />
              </View>
            ) : null}
            <TextField label={t('headline')} value={title} onChangeText={setTitle} maxLength={255} multiline />
            <SelectSheet label={t('category')} placeholder={t('chooseCategory')} options={options} value={categoryId} onChange={setCategoryId} />
            <SelectSheet<ScopeLevel>
              label={t('reach')}
              placeholder={t('select')}
              options={SCOPES.map((s) => ({ value: s, label: t(SCOPE_LABEL[s]) }))}
              value={scope}
              onChange={setScope}
            />
            <WardField wardId={wardId} onChange={setWardId} required={LOCATION_SCOPES.includes(scope)} />
            {error ? <AppText tone="primary">{error}</AppText> : null}
            <Button title={t('publishHeadline')} onPress={submit} loading={create.isPending} />
          </View>
          <SiteFooter />
        </ScrollView>
      </KeyboardAvoidingView>
    </NewsroomOnly>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { flexGrow: 1, justifyContent: 'space-between' },
  content: { padding: spacing.lg, gap: spacing.md },
  editionWrap: { gap: spacing.xs },
});
