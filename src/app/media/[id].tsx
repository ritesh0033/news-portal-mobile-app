import { Image } from 'expo-image';
import { Stack, useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { apiErrorMessage } from '@/api/errors';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/States';
import { useMediaDetail } from '@/features/media/hooks';
import { useT } from '@/i18n';
import { formatDateTime, formatDuration, pick } from '@/lib/format';
import { openSafeUrl, safeHttpUrl } from '@/lib/url';
import { useEdition } from '@/stores/preferences.store';
import { radius, spacing, useTheme } from '@/theme';

export default function MediaDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const mediaId = Number(id);
  const t = useT();
  const edition = useEdition();
  const { colors } = useTheme();
  const query = useMediaDetail(mediaId);

  if (query.isPending) {
    return (
      <>
        <Stack.Screen options={{ title: t('media') }} />
        <LoadingState />
      </>
    );
  }
  if (query.isError) {
    return (
      <>
        <Stack.Screen options={{ title: t('media') }} />
        <ErrorState message={apiErrorMessage(query.error, edition)} onRetry={() => query.refetch()} />
      </>
    );
  }
  if (!query.data) return <EmptyState message={t('noMediaYet')} />;

  const item = query.data;
  const playUrl = safeHttpUrl(item.stream_url || item.file_url);

  return (
    <ScrollView contentContainerStyle={[styles.scroll, { backgroundColor: colors.background }]}>
      <Stack.Screen options={{ title: pick(item.title, item.title_np, edition) }} />
      {item.thumbnail ? (
        <Image source={item.thumbnail} style={[styles.cover, { backgroundColor: colors.surface }]} contentFit="cover" />
      ) : null}
      <View style={styles.content}>
        <AppText variant="caption" style={[styles.type, { color: colors.indigo }]}>
          {item.type.toUpperCase()} · {formatDuration(item.duration, edition)}
        </AppText>
        <AppText variant="title">{pick(item.title, item.title_np, edition)}</AppText>
        <AppText variant="caption" tone="muted">
          {formatDateTime(item.published_at, edition)}
        </AppText>
        {playUrl ? (
          <Button
            title={t('openMedia')}
            onPress={() => {
              void openSafeUrl(playUrl);
            }}
          />
        ) : null}
      </View>
      <SiteFooter />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 1 },
  cover: { width: '100%', aspectRatio: 16 / 9 },
  content: { padding: spacing.lg, gap: spacing.md, borderRadius: radius.md },
  type: { fontWeight: '700', letterSpacing: 0.8 },
});
