import { translate } from '@/i18n';
import type { Edition } from '@/lib/edition';
import { pick } from '@/lib/format';
import type { AuthorSummary, ScopeLevel } from '@/features/news/types';
import type { SavedWard } from '@/stores/preferences.store';

/** Same rule as the web's `authorDisplayName`: a superadmin's story — or an author with
 * no name — is credited to the site; otherwise to the reporter in the edition's language. */
export function authorName(author: AuthorSummary, edition: Edition): string {
  if (author.is_superadmin) return translate(edition, 'appName');
  return pick(author.full_name, author.full_name_np, edition) || translate(edition, 'appName');
}

/** Formats a story's location from its resolved ward chain (returns empty when no ward is set). */
export function formatArticleLocation(scopeLevel: ScopeLevel, ward: SavedWard | null | undefined, edition: Edition): string {
  if (!ward) return '';
  if (scopeLevel === 'ward') {
    const wardLabel = translate(edition, 'wardN', { n: ward.wardNumber });
    const municipality = pick(ward.municipality.name, ward.municipality.name_np, edition);
    const district = pick(ward.district.name, ward.district.name_np, edition);
    return [wardLabel, municipality, district].filter(Boolean).join(', ');
  }
  if (scopeLevel === 'province') {
    return pick(ward.province.name, ward.province.name_np, edition);
  }
  return pick(ward.district.name, ward.district.name_np, edition);
}
