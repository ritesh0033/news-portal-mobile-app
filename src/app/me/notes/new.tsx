import { Stack, useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from 'react-native';
import { apiErrorMessage } from '@/api/errors';
import { NoteForm } from '@/components/notes/NoteForm';
import { useCreateNote } from '@/features/notes/hooks';
import { useT } from '@/i18n';
import { useEdition } from '@/stores/preferences.store';
import { spacing } from '@/theme';

export default function NewNoteScreen() {
  const t = useT();
  const edition = useEdition();
  const router = useRouter();
  const createNote = useCreateNote();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={90}>
      <Stack.Screen options={{ title: t('newNote') }} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <NoteForm
          submitLabel={t('addNote')}
          submitting={createNote.isPending}
          errorMessage={errorMessage}
          onSubmit={(payload, reset) => {
            setErrorMessage(null);
            createNote.mutate(payload, {
              onSuccess: () => {
                reset();
                router.back();
              },
              onError: (err) => setErrorMessage(apiErrorMessage(err, edition)),
            });
          }}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
});
