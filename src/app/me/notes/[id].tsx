import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from 'react-native';
import { apiErrorMessage } from '@/api/errors';
import { NoteForm } from '@/components/notes/NoteForm';
import { Button } from '@/components/ui/Button';
import { ErrorState, LoadingState } from '@/components/ui/States';
import { useDeleteNote, useNote, useUpdateNote } from '@/features/notes/hooks';
import { useT } from '@/i18n';
import { useEdition } from '@/stores/preferences.store';
import { spacing, useTheme } from '@/theme';

export default function EditNoteScreen() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const noteId = Number(id) || 0;
  const t = useT();
  const edition = useEdition();
  const router = useRouter();
  const { colors } = useTheme();
  const note = useNote(noteId);
  const updateNote = useUpdateNote(noteId);
  const deleteNote = useDeleteNote();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (note.isPending) {
    return (
      <>
        <Stack.Screen options={{ title: t('editNote') }} />
        <LoadingState />
      </>
    );
  }

  if (note.isError) {
    return (
      <>
        <Stack.Screen options={{ title: t('editNote') }} />
        <ErrorState message={apiErrorMessage(note.error, edition)} onRetry={() => note.refetch()} />
      </>
    );
  }

  const confirmDelete = () => {
    Alert.alert(t('deleteNoteConfirm'), undefined, [
      { text: t('cancel'), style: 'cancel' },
      {
        text: t('delete'),
        style: 'destructive',
        onPress: () => {
          deleteNote.mutate(noteId, {
            onSuccess: () => router.back(),
            onError: (err) => setErrorMessage(apiErrorMessage(err, edition)),
          });
        },
      },
    ]);
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={90}>
      <Stack.Screen options={{ title: t('editNote') }} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <NoteForm
          note={note.data}
          submitLabel={t('saveChanges')}
          submitting={updateNote.isPending}
          errorMessage={errorMessage}
          onSubmit={(payload) => {
            setErrorMessage(null);
            updateNote.mutate(payload, {
              onSuccess: () => router.back(),
              onError: (err) => setErrorMessage(apiErrorMessage(err, edition)),
            });
          }}
        />
        <Button
          title={t('delete')}
          variant="secondary"
          textColor={colors.breaking}
          loading={deleteNote.isPending}
          onPress={confirmDelete}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.md },
});
