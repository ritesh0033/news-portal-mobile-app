import type { CategoryTree, NewsListItem } from './types';

/** Categories with dedicated sidebar/banner sections, excluded from main category rows. */
export const DEDICATED_SECTION_SLUGS = ['opinion', 'blog', 'editorial'];

/** Categories rendered below the sidebar sections on the web home page. */
export const WIDE_CATEGORY_SLUGS = ['entertainment', 'sports'];

/** Editorials stay on the homepage for 3 days after publication. */
export const EDITORIAL_LIFETIME_MS = 3 * 24 * 60 * 60 * 1000;

/** Editorial priority for homepage category rows (matches frontend/src/features/news/client-ranking.ts). */
const CATEGORY_PRIORITY = [
  'politics',
  'national',
  'business',
  'society',
  'technology',
  'world',
  'sports',
  'entertainment',
];

/** Ranks a feed slice by view count descending (used for Trending Now). */
export function rankByViews(items: NewsListItem[]): NewsListItem[] {
  return [...items].sort((a, b) => b.views - a.views);
}

/** Ranks a feed slice by published_at descending (used for CategoryRow, Editorial, Blog, Opinion). */
export function sortByLatest(items: NewsListItem[]): NewsListItem[] {
  return [...items].sort((a, b) => {
    const at = a.published_at ? new Date(a.published_at).getTime() : 0;
    const bt = b.published_at ? new Date(b.published_at).getTime() : 0;
    return bt - at;
  });
}

/** Orders categories by CATEGORY_PRIORITY, preserving relative order for ties/unknowns. */
export function sortCategoriesByPriority<T extends Pick<CategoryTree, 'slug'>>(categories: T[]): T[] {
  const rank = (slug: string) => {
    const i = CATEGORY_PRIORITY.indexOf(slug);
    return i === -1 ? CATEGORY_PRIORITY.length : i;
  };
  return [...categories].sort((a, b) => rank(a.slug) - rank(b.slug));
}

/** Menu sections first (by menu_order), then remaining categories by homepage priority. */
export function orderBySections<T extends Pick<CategoryTree, 'slug' | 'name' | 'show_in_menu' | 'menu_order'>>(
  categories: T[],
): T[] {
  const main = categories
    .filter((c) => c.show_in_menu)
    .sort((a, b) => a.menu_order - b.menu_order || a.name.localeCompare(b.name));
  const rest = sortCategoriesByPriority(categories.filter((c) => !c.show_in_menu));
  return [...main, ...rest];
}

/** Strips redundant "Editorial: " / "सम्पादकीय: " prefix from editorial headlines. */
export function stripEditorialPrefix(title: string): string {
  return title.replace(/^\s*(editorial|सम्पादकीय)\s*[:：-]\s*/i, '');
}

/** True when an editorial was published within EDITORIAL_LIFETIME_MS. */
export function isCurrentEditorial(article: Pick<NewsListItem, 'published_at'>, now: number = Date.now()): boolean {
  if (!article.published_at) return false;
  return now - new Date(article.published_at).getTime() <= EDITORIAL_LIFETIME_MS;
}

/** Excludes the active article and returns the latest `limit` related stories from the same category. */
export function selectRelatedNews(items: NewsListItem[], currentSlug: string, limit = 4): NewsListItem[] {
  return sortByLatest(items.filter((item) => item.slug !== currentSlug)).slice(0, limit);
}
