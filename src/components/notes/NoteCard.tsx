import { Pressable, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import type { Note } from '@/features/notes/types';
import { useT } from '@/i18n';
import { formatPinnedDate, relativeTime } from '@/lib/format';
import { useEdition } from '@/stores/preferences.store';
import { radius, spacing, useTheme } from '@/theme';

function splitBody(body: string): string[] {
  return body
    .split(/\r?\n\s*\r?\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

/**
 * Private reader note card matching `frontend/src/components/notes/NoteCard.tsx`.
 */
export function NoteCard({
  note,
  onEdit,
  onDelete,
  deleting = false,
  showDate = true,
}: {
  note: Note;
  onEdit: () => void;
  onDelete: () => void;
  deleting?: boolean;
  showDate?: boolean;
}) {
  const t = useT();
  const edition = useEdition();
  const { colors } = useTheme();
  const paragraphs = splitBody(note.body);

  return (
    <View style={[styles.card, { backgroundColor: colors.surfaceRaised, borderColor: colors.border }]}>
      {note.title ? (
        <AppText variant="subheading" style={styles.title}>
          {note.title}
        </AppText>
      ) : null}

      <View style={styles.bodyWrap}>
        {(paragraphs.length > 0 ? paragraphs : [note.body]).map((paragraph, i) => (
          <AppText key={i} style={[styles.paragraph, { color: colors.textMuted }]}>
            {paragraph}
          </AppText>
        ))}
      </View>

      <View style={styles.metaRow}>
        <View style={styles.metaLeft}>
          {showDate && note.date ? (
            <View style={[styles.datePill, { backgroundColor: colors.brandSoft }]}>
              <AppText variant="caption" style={[styles.dateText, { color: colors.primary }]}>
                📅 {formatPinnedDate(note.date, edition)}
              </AppText>
            </View>
          ) : null}
          <AppText variant="caption" tone="faint">
            {`${t('edited')} ${relativeTime(note.updated_at, edition)}`}
          </AppText>
        </View>

        <View style={styles.actions}>
          <Pressable accessibilityRole="button" onPress={onEdit} hitSlop={8}>
            <AppText variant="caption" style={[styles.actionText, { color: colors.primary }]}>
              {t('edit')}
            </AppText>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            disabled={deleting}
            onPress={onDelete}
            hitSlop={8}
            style={{ opacity: deleting ? 0.5 : 1 }}>
            <AppText variant="caption" style={[styles.actionText, { color: colors.breaking }]}>
              {t('delete')}
            </AppText>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.md,
    borderWidth: 1,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  title: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700',
  },
  bodyWrap: {
    gap: spacing.xs,
  },
  paragraph: {
    fontSize: 14,
    lineHeight: 20,
  },
  metaRow: {
    marginTop: spacing.xs,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  metaLeft: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.sm,
    flexShrink: 1,
  },
  datePill: {
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
  },
  dateText: {
    fontWeight: '600',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  actionText: {
    fontWeight: '700',
  },
});
