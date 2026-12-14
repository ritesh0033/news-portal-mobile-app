import { STRINGS, type StringKey } from '@/i18n/strings';
import {
  bioParagraphs,
  nameInitials,
  safeSocialLinks,
  teamMemberRole,
  teamMemberSummary,
  tiersByLevel,
} from './org';
import type { TeamMember } from './types';

function makeMember(overrides: Partial<TeamMember>): TeamMember {
  return {
    id: 1,
    full_name: 'Sita Sharma',
    full_name_np: 'सीता शर्मा',
    photo: null,
    designation: '',
    level: 'ward',
    bio: '',
    social_links: {},
    is_editor_in_chief: false,
    ...overrides,
  };
}

function makeT(edition: 'en' | 'ne') {
  return (key: StringKey, vars?: Record<string, string | number>): string => {
    let text: string = STRINGS[edition][key];
    if (vars) {
      for (const [name, value] of Object.entries(vars)) {
        text = text.replace(`{${name}}`, String(value));
      }
    }
    return text;
  };
}

const tEn = makeT('en');
const tNe = makeT('ne');

describe('tiersByLevel', () => {
  it('groups editor-in-chief, national+international, district, and ward into tiers', () => {
    const eic = makeMember({ id: 1, is_editor_in_chief: true, level: '' });
    const nat = makeMember({ id: 2, level: 'national' });
    const intl = makeMember({ id: 3, level: 'international' });
    const dist = makeMember({ id: 4, level: 'district' });
    const ward = makeMember({ id: 5, level: 'ward' });

    const tiers = tiersByLevel([ward, dist, intl, eic, nat]);
    expect(tiers).toEqual([[eic], [intl, nat], [dist], [ward]]);
  });

  it('drops empty tiers and handles missing levels', () => {
    const eic = makeMember({ id: 1, is_editor_in_chief: true, level: '' });
    const ward = makeMember({ id: 2, level: 'ward' });

    expect(tiersByLevel([eic, ward])).toEqual([[eic], [ward]]);
    expect(tiersByLevel([])).toEqual([]);
  });
});

describe('teamMemberRole', () => {
  it('prefers trimmed designation over editor-in-chief and level', () => {
    expect(teamMemberRole(makeMember({ designation: '  Managing Editor  ', is_editor_in_chief: true }), tEn)).toBe(
      'Managing Editor',
    );
  });

  it('uses Editor-in-Chief when flagged without designation', () => {
    expect(teamMemberRole(makeMember({ is_editor_in_chief: true, level: '' }), tEn)).toBe('Editor-in-Chief');
    expect(teamMemberRole(makeMember({ is_editor_in_chief: true, level: '' }), tNe)).toBe('प्रधान सम्पादक');
  });

  it('falls back to reporter level label', () => {
    expect(teamMemberRole(makeMember({ level: 'district' }), tEn)).toBe('District reporter');
    expect(teamMemberRole(makeMember({ level: 'national' }), tNe)).toBe('राष्ट्रिय रिपोर्टर');
    expect(teamMemberRole(makeMember({ level: '' }), tEn)).toBe('Ward reporter');
  });
});

describe('teamMemberSummary', () => {
  it('extracts the first sentence from bio including Devanagari danda', () => {
    expect(
      teamMemberSummary(makeMember({ bio: 'First sentence here. Second sentence here.' }), 'Nepali Awaz', tEn),
    ).toBe('First sentence here.');
    expect(
      teamMemberSummary(makeMember({ bio: 'पहिलो वाक्य। दोस्रो वाक्य।' }), 'नेपाली आवाज', tNe),
    ).toBe('पहिलो वाक्य।');
  });

  it('falls back to role at site name when bio is empty', () => {
    expect(teamMemberSummary(makeMember({ level: 'district' }), 'Nepali Awaz', tEn)).toBe(
      'District reporter at Nepali Awaz',
    );
    expect(teamMemberSummary(makeMember({ is_editor_in_chief: true, level: '' }), 'नेपाली आवाज', tNe)).toBe(
      'नेपाली आवाज मा प्रधान सम्पादक',
    );
  });
});

describe('bioParagraphs, nameInitials, safeSocialLinks', () => {
  it('splits bio on newlines and drops blank lines', () => {
    expect(bioParagraphs('  Line one  \n\n\nLine two\n')).toEqual(['Line one', 'Line two']);
  });

  it('computes up to two uppercase initials', () => {
    expect(nameInitials('Ram Bahadur Thapa')).toBe('RB');
    expect(nameInitials('Sita')).toBe('S');
    expect(nameInitials('')).toBe('');
  });

  it('filters out non-http(s) social links', () => {
    expect(
      safeSocialLinks({
        twitter: 'https://x.com/test',
        bad: 'javascript:alert(1)',
        website: 'http://example.com',
      }),
    ).toEqual([
      ['twitter', 'https://x.com/test'],
      ['website', 'http://example.com'],
    ]);
  });
});
