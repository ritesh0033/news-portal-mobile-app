import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { apiErrorMessage } from '@/api/errors';
import { ArticleEditor, type SaveIntent } from '@/components/newsroom/ArticleEditor';
import { EDITION_LABEL } from '@/components/newsroom/labels';
import { NewsroomOnly } from '@/components/newsroom/NewsroomOnly';
import { AppText } from '@/components/ui/AppText';
import { Segmented } from '@/components/ui/Segmented';
import { useCapabilities } from '@/features/accounts/hooks';
import { useCreateArticle } from '@/features/newsroom/hooks';
import type { NewsWritePayload } from '@/features/newsroom/types';
import { useT } from '@/i18n';
import { isEdition, type Edition } from '@/lib/edition';
import { useEdition } from '@/stores/preferences.store';
import { spacing } from '@/theme';

const EDITION_OPTIONS: Edition[] = ['en', 'ne'];

export default function NewArticleScreen() {
  const params = useLocalSearchParams<{ edition?: string }>();
  const t = useT();
  const sessionEdition = useEdition();
  const caps = useCapabilities();
  const router = useRouter();
  const create = useCreateArticle();
  const [selectedEdition, setSelectedEdition] = useState<Edition>(
    isEdition(params.edition) ? params.edition : sessionEdition,
  );
  const [notice, setNotice] = useState<string | null>(null);

  const targetEdition = caps.isSuperadmin ? selectedEdition : sessionEdition;

  const submit = (body: NewsWritePayload | FormData, intent: SaveIntent) => {
    setNotice(null);
    create.mutate(body, {
      onSuccess: (article) => {
        // A draft continues in the saved article's editor, so the next save updates it
        // instead of creating a duplicate. Anything else returns to the previous screen.
        if (intent === 'draft') {
          router.replace({
            pathname: '/newsroom/[slug]/edit',
            params: { slug: article.slug, edition: article.edition, notice: t('draftSaved') },
          });
        } else {
          router.back();
        }
      },
      onError: (error) => setNotice(apiErrorMessage(error, sessionEdition)),
    });
  };

  const editionPicker = caps.isSuperadmin ? (
    <View style={styles.editionWrap}>
      <AppText variant="label">{t('edition')}</AppText>
      <Segmented<Edition>
        value={selectedEdition}
        onChange={setSelectedEdition}
        options={EDITION_OPTIONS.map((value) => ({ value, label: t(EDITION_LABEL[value]) }))}
      />
    </View>
  ) : undefined;

  return (
    <NewsroomOnly>
      <Stack.Screen options={{ title: t('newArticle') }} />
      <ArticleEditor
        articleEdition={targetEdition}
        onSubmit={submit}
        submitting={create.isPending}
        notice={notice}
        topSlot={editionPicker}
      />
    </NewsroomOnly>
  );
}

const styles = StyleSheet.create({
  editionWrap: { gap: spacing.xs },
});
