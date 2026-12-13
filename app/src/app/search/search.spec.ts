import { getContent } from '../content';
import { FACTS } from '../content/model';
import { buildDocs, distance, fuzzyStarts, highlight, norm, search, buildCvContext } from './search';

const docs = buildDocs(getContent('en'));
const huDocs = buildDocs(getContent('hu'));

describe('highlight', () => {
  const marked = (label: string, q: string) => highlight(label, q).filter((s) => s.hit).map((s) => s.text);

  it('marks every token, ignoring case and accents, and keeps the original text', () => {
    expect(marked('Szoftvertesztelő (QA)', 'teszteló qa')).toEqual(['tesztelő', 'QA']);
    expect(highlight('PHP developer · PHP', 'php').map((s) => s.text).join('')).toBe('PHP developer · PHP');
    expect(marked('PHP developer · PHP', 'php')).toEqual(['PHP', 'PHP']);
  });

  it('returns the label as one plain run without a query or a match', () => {
    expect(highlight('Profile', '')).toEqual([{ text: 'Profile', hit: false }]);
    expect(highlight('Profile', 'zzz')).toEqual([{ text: 'Profile', hit: false }]);
  });
});

describe('search', () => {
  it('indexes every item', () => {
    for (const f of FACTS) expect(docs.some((d) => d.id === `item:${f.id}`)).toBe(true);
  });

  it('is accent- and case-insensitive', () => {
    expect(norm('Árvíztűrő tükörfúrógép')).toBe('arvizturo tukorfurogep');
    const hu = buildDocs(getContent('hu'));
    expect(search(hu, 'szoftvertesztelo').some((d) => d.id === 'item:pricing-co')).toBe(true);
    expect(search(docs, 'SELENIUM').map((d) => d.id)).toEqual(expect.arrayContaining(['item:edu-authority', 'item:pricing-co']));
  });

  it('requires every token to match', () => {
    expect(search(docs, 'symfony postgresql').some((d) => d.id === 'item:chamber')).toBe(true);
    expect(search(docs, 'symfony zzzzqqq')).toEqual([]);
  });

  it('survives regex characters, blanks and long input', () => {
    for (const q of ['(', '[a-', '\\', '.*', '   ', '', 'x'.repeat(5000)]) {
      expect(() => search(docs, q)).not.toThrow();
    }
    expect(search(docs, '   ')).toEqual([]);
  });

  it('builds a CV context that includes the email once and the content', () => {
    const ctx = buildCvContext(getContent('en'));
    expect(ctx).toContain('szabo.jozsef.acc@gmail.com');
    expect(ctx).toContain('Symfony');
  });
});

describe('search ranking', () => {
  const docs = huDocs;

  it('matches the start of a word, not the middle of one', () => {
    const titles = search(docs, 'angol').map((d) => d.title);
    expect(titles[0]).toBe('Nyelvek'); // the languages, not "hangoltam" in a WordPress project
    expect(search(docs, 'ngol')).toEqual([]);
  });

  it('finds the hobbies', () => {
    expect(search(docs, 'mozi')[0]!.id).toBe('profile:hobbies');
    expect(search(docs, 'kutya')[0]!.anchor).toBe('profile-afk');
  });

  it('finds a project by any of its tags', () => {
    for (const tag of ['limesurvey', 'evasys', 'spss']) expect(search(docs, tag).map((d) => d.id)).toContain('item:surveys');
  });

  it('puts an entry before a whole section when they score the same', () => {
    expect(search(docs, 'selenium')[0]!.id).not.toBe('section:profile');
  });
});

describe('highlight with nothing to look for', () => {
  it('returns the label as one plain run', () => {
    expect(highlight('Symfony', '   ')).toEqual([{ text: 'Symfony', hit: false }]);
  });
});

describe('typos', () => {
  it('counts a swap of two neighbours as one slip', () => {
    expect(distance('symfony', 'symfony')).toBe(0);
    expect(distance('symfony', 'symfny')).toBe(1);
    expect(distance('postgres', 'postrges')).toBe(1);
    expect(distance('', 'ab')).toBe(2);
  });

  it('allows one slip from five letters, two from eight, and none below', () => {
    expect(fuzzyStarts('symfony', 'symfny')).toBe(true);
    expect(fuzzyStarts('symfony', 'symfnoy')).toBe(true);
    expect(fuzzyStarts('selenium', 'selnium')).toBe(true);
    expect(fuzzyStarts('postgresql', 'postgrsql')).toBe(true);
    expect(fuzzyStarts('php', 'phq')).toBe(false);
    expect(fuzzyStarts('angol', 'ngol')).toBe(false); // too short to guess
    expect(fuzzyStarts('symfony', 'sxmfxny')).toBe(false);
    expect(fuzzyStarts('ab', 'abcde')).toBe(false); // the word is shorter than the query
  });

  it('finds the entry through a typo, but only when nothing matches as typed', () => {
    expect(search(docs, 'symfny').map((d) => d.id)).toContain('item:chamber');
    expect(search(docs, 'selnium').map((d) => d.id)).toEqual(expect.arrayContaining(['item:pricing-co']));
    expect(search(docs, 'symfony postgrsql').some((d) => d.id === 'item:chamber')).toBe(true);
    expect(search(docs, 'databses').map((d) => d.id)).toContain('skills:database'); // a typo in a title
    expect(search(docs, 'qqqqzzzz')).toEqual([]);
    expect(search(huDocs, 'mozi')[0]!.id).toBe('profile:hobbies'); // an exact hit is not pushed down by near ones
  });

  it('marks the whole word that the typo points at', () => {
    expect(highlight('Symfony · PHP', 'symfny').filter((s) => s.hit).map((s) => s.text)).toEqual(['Symfony']);
  });
});
