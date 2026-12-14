import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import type { Note, NotePayload } from '@/features/notes/types';
import { useT } from '@/i18n';
import { formatPinnedDate, nepalTodayIso, parseIsoDate } from '@/lib/format';
import { useEdition } from '@/stores/preferences.store';
import { radius, spacing, useTheme } from '@/theme';

/**
 * Create / edit form for private notes matching `frontend/src/components/notes/NoteForm.tsx`.
 */
export function NoteForm({
  note,
  submitLabel,
  submitting = false,
  errorMessage = null,
  onSubmit,
}: {
  note?: Note;
  submitLabel: string;
  submitting?: boolean;
  errorMessage?: string | null;
  onSubmit: (payload: NotePayload, reset: () => void) => void;
}) {
  const t = useT();
  const edition = useEdition();
  const { colors } = useTheme();
  const [title, setTitle] = useState(note?.title ?? '');
  const [body, setBody] = useState(note?.body ?? '');
  const [date, setDate] = useState(note?.date ?? '');
  const [validationError, setValidationError] = useState<string | null>(null);

  const parsedDate = date.trim() ? parseIsoDate(date) : null;
  const reset = () => {
    setTitle('');
    setBody('');
    setDate('');
    setValidationError(null);
  };

  const handleSubmit = () => {
    const trimmedBody = body.trim();
    if (!trimmedBody) {
      setValidationError(t('noteBodyRequired'));
      return;
    }
    const trimmedDate = date.trim();
    if (trimmedDate && !parsedDate) {
      setValidationError(t('noteDateInvalid'));
      return;
    }
    setValidationError(null);
    onSubmit(
      {
        title: title.trim(),
        body: trimmedBody,
        date: parsedDate,
      },
      reset,
    );
  };

  const displayError = validationError ?? errorMessage;

  return (
    <View style={styles.form}>
      <TextField
        label={t('noteTitleOptional')}
        value={title}
        onChangeText={setTitle}
        maxLength={200}
      />
      <TextField
        label={t('noteBodyPlaceholder')}
        value={body}
        onChangeText={setBody}
        multiline
        textAlignVertical="top"
        style={styles.bodyInput}
      />
      <View style={styles.dateWrap}>
        <TextField
          label={t('notePinDate')}
          value={date}
          onChangeText={setDate}
          placeholder="YYYY-MM-DD"
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={10}
        />
        <View style={styles.dateActions}>
          <Pressable
            accessibilityRole="button"
            onPress={() => setDate(nepalTodayIso())}
            style={({ pressed }) => [
              styles.chip,
              { borderColor: colors.border, backgroundColor: colors.surface, opacity: pressed ? 0.7 : 1 },
            ]}>
            <AppText variant="caption" style={{ color: colors.primary, fontWeight: '600' }}>
              {t('today')}
            </AppText>
          </Pressable>
          {date.trim() ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => setDate('')}
              style={({ pressed }) => [
                styles.chip,
                { borderColor: colors.border, backgroundColor: colors.surface, opacity: pressed ? 0.7 : 1 },
              ]}>
              <AppText variant="caption" tone="muted">
                {t('clear')}
              </AppText>
            </Pressable>
          ) : null}
          {parsedDate ? (
            <AppText variant="caption" tone="muted">
              📅 {formatPinnedDate(parsedDate, edition)}
            </AppText>
          ) : null}
        </View>
      </View>

      {displayError ? (
        <AppText variant="caption" style={{ color: colors.breaking }}>
          {displayError}
        </AppText>
      ) : null}

      <Button title={submitLabel} onPress={handleSubmit} loading={submitting} />
    </View>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: spacing.md,
  },
  bodyInput: {
    minHeight: 110,
    paddingTop: spacing.sm,
  },
  dateWrap: {
    gap: spacing.xs,
  },
  dateActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.sm,
  },
  chip: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
  },
});
