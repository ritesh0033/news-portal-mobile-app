import { useResolvedWard } from '@/features/locations/hooks';
import type { NewsListItem } from '@/features/news/types';
import { useEdition } from '@/stores/preferences.store';
import { formatArticleLocation } from './byline';

/**
 * Resolves a story's human-readable location from its `ward` id (SQLite-first, cached 24 h).
 * Returns an empty string when no ward is attached or while the lookup is pending.
 */
export function useArticleLocation(article: Pick<NewsListItem, 'ward' | 'scope_level'>): string {
  const edition = useEdition();
  const wardQuery = useResolvedWard(article.ward);

  if (article.ward != null && wardQuery.isPending) {
    return '';
  }
  return formatArticleLocation(article.scope_level, wardQuery.data ?? null, edition);
}
