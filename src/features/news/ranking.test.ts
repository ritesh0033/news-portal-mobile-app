import {
  EDITORIAL_LIFETIME_MS,
  isCurrentEditorial,
  orderBySections,
  rankByViews,
  selectRelatedNews,
  sortByLatest,
  sortCategoriesByPriority,
  stripEditorialPrefix,
} from './ranking';
import type { CategoryTree, NewsListItem } from './types';

function makeCategory(slug: string, overrides: Partial<CategoryTree> = {}): CategoryTree {
  return {
    id: 1,
    name: slug,
    name_np: slug,
    slug,
    edition: 'en',
    show_in_menu: true,
    menu_order: 0,
    children: [],
    ...overrides,
  };
}

function makeArticle(overrides: Partial<NewsListItem> = {}): NewsListItem {
  return {
    id: 1,
    title: 'Headline',
    title_np: 'शीर्षक',
    subheading: '',
    subheading_np: '',
    slug: 'headline',
    cover_image: null,
    edition: 'en',
    category: {
      id: 1,
      name: 'Politics',
      name_np: 'राजनीति',
      slug: 'politics',
      parent: null,
      edition: 'en',
      show_in_menu: true,
      menu_order: 1,
    },
    author: { id: 1, full_name: 'Reporter', full_name_np: '', avatar: null, is_superadmin: false },
    ward: null,
    scope_level: 'national',
    status: 'published',
    published_at: '2026-12-10T10:00:00Z',
    views: 10,
    is_breaking: false,
    breaking_at: null,
    is_emergency: false,
    is_banner: false,
    banner_at: null,
    excerpt: '',
    excerpt_np: '',
    details_status: '',
    ...overrides,
  };
}

describe('news client ranking', () => {
  it('ranks by views descending', () => {
    const items = [makeArticle({ id: 1, views: 10 }), makeArticle({ id: 2, views: 50 }), makeArticle({ id: 3, views: 25 })];
    expect(rankByViews(items).map((i) => i.id)).toEqual([2, 3, 1]);
  });

  it('sorts by published_at descending', () => {
    const items = [
      makeArticle({ id: 1, published_at: '2026-12-09T10:00:00Z' }),
      makeArticle({ id: 2, published_at: '2026-12-11T10:00:00Z' }),
      makeArticle({ id: 3, published_at: null }),
    ];
    expect(sortByLatest(items).map((i) => i.id)).toEqual([2, 1, 3]);
  });

  it('sorts categories by web priority and places unknowns last', () => {
    const cats = [makeCategory('custom'), makeCategory('sports'), makeCategory('politics'), makeCategory('business')];
    expect(sortCategoriesByPriority(cats).map((c) => c.slug)).toEqual(['politics', 'business', 'sports', 'custom']);
  });

  it('orders menu sections first by menu_order then remaining by priority', () => {
    const cats = [
      makeCategory('world', { show_in_menu: false, menu_order: 0 }),
      makeCategory('sports', { show_in_menu: true, menu_order: 2 }),
      makeCategory('politics', { show_in_menu: true, menu_order: 1 }),
    ];
    expect(orderBySections(cats).map((c) => c.slug)).toEqual(['politics', 'sports', 'world']);
  });

  it('strips editorial prefix and checks 3-day lifetime', () => {
    expect(stripEditorialPrefix('Editorial: Budget outlook')).toBe('Budget outlook');
    expect(stripEditorialPrefix('सम्पादकीय : आजको प्रश्न')).toBe('आजको प्रश्न');
    const now = Date.parse('2026-12-11T12:00:00Z');
    expect(isCurrentEditorial({ published_at: new Date(now - EDITORIAL_LIFETIME_MS + 1000).toISOString() }, now)).toBe(true);
    expect(isCurrentEditorial({ published_at: new Date(now - EDITORIAL_LIFETIME_MS - 1000).toISOString() }, now)).toBe(false);
  });

  it('selects latest related stories while excluding current slug', () => {
    const items = [
      makeArticle({ id: 1, slug: 'current', published_at: '2026-12-12T10:00:00Z' }),
      makeArticle({ id: 2, slug: 'older', published_at: '2026-12-09T10:00:00Z' }),
      makeArticle({ id: 3, slug: 'newest', published_at: '2026-12-11T10:00:00Z' }),
      makeArticle({ id: 4, slug: 'middle', published_at: '2026-12-10T10:00:00Z' }),
    ];
    expect(selectRelatedNews(items, 'current', 2).map((i) => i.slug)).toEqual(['newest', 'middle']);
  });
});
