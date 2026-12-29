import type { ReactNode } from 'react';
import { EmptyState, LoadingState } from '@/components/ui/States';
import { useMe } from '@/features/accounts/hooks';
import { capabilitiesOf } from '@/features/accounts/roles';
import { useT } from '@/i18n';

/**
 * Shows newsroom/dashboard screens only to reporters and superadmins (or reviewers when
 * `requireReview` is set). UX only — Django enforces IsReporter / IsDistrictReporter.
 */
export function NewsroomOnly({ requireReview = false, children }: { requireReview?: boolean; children: ReactNode }) {
  const t = useT();
  const me = useMe();
  if (me.isPending && me.fetchStatus !== 'idle') return <LoadingState />;
  const caps = capabilitiesOf(me.data);
  const allowed = requireReview ? caps.canReview : caps.canWrite;
  if (!allowed) return <EmptyState icon="lock-closed-outline" message={t('error')} />;
  return <>{children}</>;
}
