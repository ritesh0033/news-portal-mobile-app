import { Stack, useRouter } from 'expo-router';
import { Alert, FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { apiErrorMessage } from '@/api/errors';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { NoteCard } from '@/components/notes/NoteCard';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/States';
import { useDeleteNote, useNotes } from '@/features/notes/hooks';
import { useT } from '@/i18n';
import { useEdition } from '@/stores/preferences.store';
import { useIsSignedIn } from '@/stores/session.store';
import { spacing, useTheme } from '@/theme';

export default function NotesScreen() {
  const t = useT();
  const edition = useEdition();
  const router = useRouter();
  const { colors } = useTheme();
  const signedIn = useIsSignedIn(edition);
  const notes = useNotes();
  const deleteNote = useDeleteNote();
  const items = notes.data?.pages.flatMap((p) => p.results) ?? [];

  if (!signedIn) {
    return (
      <View style={styles.center}>
        <Stack.Screen options={{ title: t('notes') }} />
        <EmptyState icon="create-outline" message={t('signInForNotes')} />
        <Button title={t('signIn')} onPress={() => router.push('/(auth)/login')} />
      </View>
    );
  }

  const confirmDelete = (id: number) => {
    Alert.alert(t('deleteNoteConfirm'), undefined, [
      { text: t('cancel'), style: 'cancel' },
      {
        text: t('delete'),
        style: 'destructive',
        onPress: () => deleteNote.mutate(id),
      },
    ]);
  };

  return (
    <>
      <Stack.Screen options={{ title: t('notes') }} />
      <FlatList
        data={items}
        keyExtractor={(n) => String(n.id)}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={notes.isRefetching}
            onRefresh={() => {
              void notes.refetch();
            }}
            tintColor={colors.primary}
          />
        }
        ListHeaderComponent={
          <View style={styles.header}>
            <AppText tone="muted" style={styles.hint}>
              {t('notesHint')}
            </AppText>
            <Button icon="add" title={t('newNote')} onPress={() => router.push('/me/notes/new')} />
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.cardWrap}>
            <NoteCard
              note={item}
              onEdit={() => router.push({ pathname: '/me/notes/[id]', params: { id: String(item.id) } })}
              onDelete={() => confirmDelete(item.id)}
              deleting={deleteNote.isPending && deleteNote.variables === item.id}
            />
          </View>
        )}
        ListEmptyComponent={
          notes.isPending ? (
            <LoadingState />
          ) : notes.isError ? (
            <ErrorState message={apiErrorMessage(notes.error, edition)} onRetry={() => notes.refetch()} />
          ) : (
            <EmptyState icon="create-outline" message={t('notesEmpty')} />
          )
        }
        ListFooterComponent={<SiteFooter />}
        onEndReached={() => {
          if (notes.hasNextPage && !notes.isFetchingNextPage) {
            void notes.fetchNextPage();
          }
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, padding: spacing.xl, gap: spacing.md },
  list: { flexGrow: 1, paddingTop: spacing.lg, gap: spacing.md },
  header: { gap: spacing.md, marginBottom: spacing.xs, paddingHorizontal: spacing.lg },
  hint: { fontSize: 14, lineHeight: 20 },
  cardWrap: { marginBottom: spacing.xs, paddingHorizontal: spacing.lg },
});
