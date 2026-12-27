import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { apiErrorMessage } from '@/api/errors';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { PhotoOfTheDayCard } from '@/components/media/PhotoOfTheDayCard';
import { authorName } from '@/components/news/byline';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/States';
import { TextField } from '@/components/ui/TextField';
import { usePhotoComments, usePhotoDetail, usePostPhotoComment } from '@/features/media/hooks';
import { useT } from '@/i18n';
import { relativeTime } from '@/lib/format';
import { useEdition } from '@/stores/preferences.store';
import { useIsSignedIn } from '@/stores/session.store';
import { radius, spacing, useTheme } from '@/theme';

export default function PhotoDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const photoId = Number(id);
  const t = useT();
  const edition = useEdition();
  const router = useRouter();
  const { colors } = useTheme();
  const signedIn = useIsSignedIn(edition);
  const photo = usePhotoDetail(photoId);
  const comments = usePhotoComments(photoId);
  const postComment = usePostPhotoComment(photoId);
  const [body, setBody] = useState('');

  if (photo.isPending) {
    return (
      <>
        <Stack.Screen options={{ title: t('photoOfTheDay') }} />
        <LoadingState />
      </>
    );
  }
  if (photo.isError) {
    return (
      <>
        <Stack.Screen options={{ title: t('photoOfTheDay') }} />
        <ErrorState message={apiErrorMessage(photo.error, edition)} onRetry={() => photo.refetch()} />
      </>
    );
  }
  if (!photo.data) return <EmptyState message={t('noPhotosYet')} />;

  const onSubmit = () => {
    const trimmed = body.trim();
    if (!trimmed) return;
    postComment.mutate(trimmed, { onSuccess: () => setBody('') });
  };

  return (
    <ScrollView contentContainerStyle={[styles.scroll, { backgroundColor: colors.background }]}>
      <Stack.Screen options={{ title: t('photoOfTheDay') }} />
      <PhotoOfTheDayCard photo={photo.data} variant="full" />

      <View style={styles.commentsSection}>
        <AppText variant="subheading">{t('comments')}</AppText>
        {signedIn ? (
          <View style={styles.composer}>
            <TextField
              value={body}
              onChangeText={setBody}
              placeholder={t('writeComment')}
              multiline
            />
            <Button title={t('post')} onPress={onSubmit} loading={postComment.isPending} />
          </View>
        ) : (
          <Button title={t('signInToComment')} variant="secondary" onPress={() => router.push('/(auth)/login')} />
        )}

        {(comments.data ?? []).length === 0 ? (
          <AppText variant="caption" tone="muted">
            {t('noComments')}
          </AppText>
        ) : (
          (comments.data ?? []).map((c) => (
            <View key={c.id} style={[styles.commentCard, { backgroundColor: colors.surface }]}>
              <AppText variant="label">{authorName(c.user, edition)}</AppText>
              <AppText variant="body">{c.body}</AppText>
              <AppText variant="caption" tone="muted">
                {relativeTime(c.created_at, edition)}
              </AppText>
            </View>
          ))
        )}
      </View>
      <SiteFooter />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 1 },
  commentsSection: { padding: spacing.lg, gap: spacing.md },
  composer: { gap: spacing.sm },
  commentCard: { padding: spacing.md, borderRadius: radius.md, gap: spacing.xs },
});
