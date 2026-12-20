import { articleShareUrls, articleWebUrl, photoSlots, toParagraphs } from './article';

describe('toParagraphs', () => {
  it('splits on line breaks and drops blanks', () => {
    expect(toParagraphs('One.\n\nTwo.\n  \nThree.')).toEqual(['One.', 'Two.', 'Three.']);
    expect(toParagraphs('')).toEqual([]);
    expect(toParagraphs(null)).toEqual([]);
  });
});

describe('photoSlots (same formula as the web ArticleBody)', () => {
  it('spreads photos evenly', () => {
    expect(photoSlots(6, 2)).toEqual([1, 3]);
  });
  it('stacks extra photos after the last paragraph', () => {
    expect(photoSlots(1, 3)).toEqual([0, 0, 0]);
  });
});

describe('articleWebUrl', () => {
  it('uses the web spelling of the Nepali edition', () => {
    expect(articleWebUrl('https://nepaliawaz.com', 'ne', 'budget-2083')).toBe('https://nepaliawaz.com/np/news/budget-2083');
    expect(articleWebUrl('https://nepaliawaz.com', 'en', 'a b')).toBe('https://nepaliawaz.com/en/news/a%20b');
  });
});

describe('articleShareUrls', () => {
  it('encodes url and title for Facebook and X share intents', () => {
    const urls = articleShareUrls('https://nepaliawaz.com/np/news/budget-2083', 'बजेट २०८३ & अर्थ');
    expect(urls.facebook).toBe(
      `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent('https://nepaliawaz.com/np/news/budget-2083')}`,
    );
    expect(urls.twitter).toBe(
      `https://twitter.com/intent/tweet?url=${encodeURIComponent('https://nepaliawaz.com/np/news/budget-2083')}&text=${encodeURIComponent('बजेट २०८३ & अर्थ')}`,
    );
  });
});
