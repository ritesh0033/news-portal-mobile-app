import type { ReporterLevel } from '@/features/accounts/types';
import type { StringKey } from '@/i18n';
import type { TeamMember } from './types';

type TranslateFn = (key: StringKey, vars?: Record<string, string | number>) => string;

/**
 * Org-chart rows matching `frontend/src/app/[edition]/team/page.tsx`:
 * Editor-in-Chief alone on top, then national + international together,
 * then district, then ward.
 */
const LEVEL_ROW: Record<string, number> = {
  national: 1,
  international: 1,
  district: 2,
  ward: 3,
};

const REPORTER_LEVEL_KEY: Record<ReporterLevel, StringKey> = {
  ward: 'wardReporter',
  district: 'districtReporter',
  national: 'nationalReporter',
  international: 'internationalReporter',
};

/** Groups team members into org-chart tiers, dropping empty rows. */
export function tiersByLevel(members: TeamMember[]): TeamMember[][] {
  const rows: TeamMember[][] = [[], [], [], [], []];
  for (const member of members) {
    const rowIndex = member.is_editor_in_chief ? 0 : (LEVEL_ROW[member.level] ?? 4);
    rows[rowIndex].push(member);
  }
  return rows.filter((row) => row.length > 0);
}

/**
 * A team member's title matching `frontend/src/lib/format.ts#teamMemberRole`:
 * custom designation first, else Editor-in-Chief, else their reporter level.
 */
export function teamMemberRole(
  member: Pick<TeamMember, 'designation' | 'level' | 'is_editor_in_chief'>,
  t: TranslateFn,
): string {
  const designation = member.designation.trim();
  if (designation) return designation;
  if (member.is_editor_in_chief) return t('editorInChief');
  const level: ReporterLevel = member.level || 'ward';
  return t(REPORTER_LEVEL_KEY[level]);
}

/** Splits a member bio into trimmed paragraphs on blank lines or line breaks. */
export function bioParagraphs(bio: string): string[] {
  return bio
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);
}

/**
 * One-line card summary matching `frontend/src/lib/format.ts#teamMemberSummary`:
 * the bio's first sentence, or a fallback naming their role at the site.
 */
export function teamMemberSummary(
  member: Pick<TeamMember, 'designation' | 'level' | 'is_editor_in_chief' | 'bio'>,
  siteName: string,
  t: TranslateFn,
): string {
  const first = bioParagraphs(member.bio)[0];
  if (first) return first.match(/^.+?[.!?।](?=\s|$)/)?.[0] ?? first;
  const role = member.is_editor_in_chief
    ? teamMemberRole(member, t)
    : t(REPORTER_LEVEL_KEY[member.level || 'ward']);
  return t('teamMemberAt', { role, site: siteName });
}

/** Up to two uppercase initials for a member's avatar fallback. */
export function nameInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase();
}

/** Filters `social_links` to valid http(s) URLs only. */
export function safeSocialLinks(socialLinks: Record<string, string> | null | undefined): [string, string][] {
  return Object.entries(socialLinks ?? {}).filter(([, url]) => /^https?:\/\//.test(url));
}
