import { describe, expect, it } from 'vitest';
import { CATALOGUE, CATALOGUE_JA, allowed, bigrams, foldOps, highlightJa, normJa, searchJa, termsJa, editScript, fold, highlight, search, similarity, slips, trigrams, words, adminSearch, markText } from './matcher';

describe('fold and words', () => {
  it('drops accents, case and punctuation', () => {
    expect(fold('Kávéfőző, KAPSZULÁS!')).toBe('kavefozo kapszulas');
    expect(words('Wireless  mouse')).toEqual(['wireless', 'mouse']);
    expect(words('  ')).toEqual([]);
  });
});

describe('trigrams', () => {
  it('pads like pg_trgm', () => {
    expect(trigrams('cat').sort()).toEqual(['  c', ' ca', 'at ', 'cat'].sort());
  });
  it('measures shared over all', () => {
    expect(similarity('mouse', 'mouse')).toBe(1);
    expect(similarity('mouse', 'xyz')).toBe(0);
    expect(similarity('cable', 'table')).toBeCloseTo(1 / 3, 5);
  });
});

describe('allowed', () => {
  it('is one slip from 4 letters and two from 8', () => {
    expect([3, 4, 7, 8].map((n) => allowed('a'.repeat(n)))).toEqual([0, 1, 1, 2]);
  });
});

describe('editScript', () => {
  const kinds = (a: string, b: string): string[] => editScript(a, b).map((o) => o.kind);
  it('keeps equal words', () => {
    expect(kinds('mouse', 'mouse')).toEqual(['keep', 'keep', 'keep', 'keep', 'keep']);
    expect(slips(editScript('mouse', 'mouse'))).toBe(0);
  });
  it('marks accents as free folds', () => {
    const ops = editScript('kavefozo', 'kávéfőző');
    expect(ops.filter((o) => o.kind === 'fold').map((o) => o.to)).toEqual(['á', 'é', 'ő', 'ő']);
    expect(slips(ops)).toBe(0);
  });
  it('finds an inserted, a deleted, a replaced and a swapped letter', () => {
    expect(kinds('wireles', 'wireless')).toContain('ins');
    expect(kinds('mousse', 'mouse')).toContain('del');
    expect(kinds('mouze', 'mouse')).toContain('sub');
    const swap = editScript('proszivo', 'porszívó');
    expect(swap.filter((o) => o.kind === 'swap')).toHaveLength(1);
    expect(slips(swap)).toBe(1);
  });
  it('handles empty words', () => {
    expect(editScript('', 'ab').map((o) => o.kind)).toEqual(['ins', 'ins']);
    expect(editScript('ab', '').map((o) => o.kind)).toEqual(['del', 'del']);
  });
});

describe('search', () => {
  it('finds accented names from a plain query', () => {
    const hits = search('kavefozo', CATALOGUE).map((h) => h.name);
    expect(hits.slice(0, 3)).toEqual(['Filteres kávéfőző', 'Kávéfőző', 'Kávéfőző, kapszulás']);
    expect(hits).not.toContain('Kávédaráló');
  });
  it('forgives one slip in a long word', () => {
    const hit = search('wireles mouse', CATALOGUE)[0];
    expect(hit?.name).toBe('Wireless mouse');
    expect(hit?.pairs.map((p) => p.kind)).toEqual(['typo', 'exact']);
  });
  it('forgives a swap', () => {
    expect(search('proszivo', CATALOGUE).map((h) => h.name)).toEqual(['Porszívó']);
  });
  it('matches a prefix and requires every word', () => {
    expect(search('wire', CATALOGUE).map((h) => h.name)).toContain('Wired mouse');
    expect(search('wireless zebra', CATALOGUE)).toEqual([]);
  });
  it('is honest about look-alikes', () => {
    expect(search('cable', CATALOGUE).map((h) => h.name)).toEqual(expect.arrayContaining(['HDMI cable', 'Table lamp']));
  });
  it('ranks exact above a typo and returns nothing for an empty query', () => {
    const hits = search('mouse', CATALOGUE);
    expect(hits[0]?.score).toBe(1);
    expect(search('', CATALOGUE)).toEqual([]);
  });
});

describe('a product with the word twice', () => {
  it('keeps the first of equal matches', () => {
    expect(search('mouse', ['Mouse mouse pad'])[0]?.pairs).toHaveLength(1);
  });
});

describe('highlight', () => {
  it('marks the matched words and keeps the rest', () => {
    expect(highlight('Kávéfőző, kapszulás', new Set(['kavefozo']))).toEqual([
      { text: 'Kávéfőző', hit: true },
      { text: ', kapszulás', hit: false },
    ]);
  });
});

describe('Japanese (the cjk analyzer\'s idea)', () => {
  it('reads width forms and hiragana as katakana', () => {
    expect(normJa('らーめん')).toBe('ラーメン');
    expect(normJa('ﾜｲﾔﾚｽ ＵＳＢ')).toBe('ワイヤレス usb');
  });
  it('makes bigrams, a single character alone', () => {
    expect(bigrams('東京タワー')).toEqual(['東京', '京タ', 'タワ', 'ワー']);
    expect(bigrams('茶')).toEqual(['茶']);
    expect(bigrams('')).toEqual([]);
  });
  it('shows what the fold changed', () => {
    expect(foldOps('らーめん').map((o) => o.kind)).toEqual(['fold', 'keep', 'fold', 'fold']);
    expect(foldOps('ﾊﾞ')).toEqual([{ kind: 'fold', from: 'ﾊﾞ', to: 'バ' }]);
    expect(foldOps('茶')).toEqual([{ kind: 'keep', from: '茶', to: '茶' }]);
  });
  it('finds a term anywhere inside a name, in any kana', () => {
    expect(searchJa('らーめん', CATALOGUE_JA).map((h) => h.name)).toEqual(['ラーメン', 'ラーメンどんぶり']);
    expect(searchJa('タワー', CATALOGUE_JA).map((h) => h.name)).toEqual(['東京タワー']);
    expect(searchJa('京都 抹茶', CATALOGUE_JA).map((h) => h.name)).toEqual(['京都の抹茶']);
    expect(searchJa('  ', CATALOGUE_JA)).toEqual([]);
    expect(searchJa('ゾウ', CATALOGUE_JA)).toEqual([]);
  });
  it('breaks ties alphabetically and keeps punctuation out of the way', () => {
    expect(searchJa('茶', ['抹茶B', '抹茶A']).map((h) => h.name)).toEqual(['抹茶A', '抹茶B']);
    expect(highlightJa('コーヒー・豆', ['豆']).at(-1)).toEqual({ text: '豆', hit: true });
    expect(foldOps('ー!')).toEqual([{ kind: 'fold', from: 'ー!', to: 'ー' }]);
  });
  it('takes the terms apart and marks them in a name', () => {
    expect(termsJa('らーめん  ')).toEqual([{ raw: 'らーめん', norm: 'ラーメン' }]);
    expect(highlightJa('ラーメンどんぶり', ['ラーメン'])).toEqual([{ text: 'ラーメン', hit: true }, { text: 'どんぶり', hit: false }]);
    expect(highlightJa('東京タワー', ['東京', 'タワ'])).toEqual([{ text: '東京タワ', hit: true }, { text: 'ー', hit: false }]);
  });
});

describe('the EasyAdmin list', () => {
  const names = (q: string, on: boolean): string[] => adminSearch(q, on).rows.map((c) => c.name);
  it('shows every row while nothing is typed', () => {
    expect(adminSearch('  ', true)).toMatchObject({ how: 'all', read: '' });
    expect(names('', false)).toHaveLength(6);
  });
  it('finds what contains the text either way, in the middle of a word and in a code too', () => {
    for (const on of [false, true]) {
      expect(names('GNER', on)).toEqual(['Anna Wagner']);
      expect(names('c-105', on)).toEqual(['Lucía Romero', 'Anna Wagner', 'Hugo Martin']);
    }
  });
  it('sets accents aside only with Fuzzphony', () => {
    expect(adminSearch('lucia', false).how).toBe('none');
    expect(adminSearch('lucia', true)).toMatchObject({ how: 'contains', read: 'lucia' });
    expect(names('lucia', true)).toEqual(['Lucía Romero']);
  });
  it('forgives a typing mistake only with Fuzzphony, and only when no row contains the text', () => {
    expect(adminSearch('huges', false).how).toBe('none');
    expect(adminSearch('huges', true)).toMatchObject({ how: 'typo', read: 'Hughes' });
    expect(names('huges', true)).toEqual(['Walter Hughes']);
    expect(names('hug', true)).toEqual(['Walter Hughes', 'Hugo Martin']); // contained, so nothing is corrected
    expect(adminSearch('krakwo', true)).toMatchObject({ how: 'typo', read: 'Kraków' });
  });
  it('takes the closest spelling when there are more', () => {
    const list = [{ ref: '1', name: 'Mortensen', city: 'Oslo' }, { ref: '2', name: 'Martensen', city: 'Bergen' }];
    expect(adminSearch('Martensem', true, list)).toMatchObject({ read: 'Martensen', rows: [list[1]] });
  });
  it('does not correct a code, a short word, or what is like nothing', () => {
    expect(adminSearch('C-10428', true)).toEqual({ how: 'none', read: '', rows: [] });
    expect(adminSearch('grz', true).how).toBe('none');
    expect(adminSearch('zebra', true).how).toBe('none');
  });
  it('marks the place of the text in a cell', () => {
    expect(markText('Lucía Romero', 'lucia')).toEqual([{ text: 'Lucía', hit: true }, { text: ' Romero', hit: false }]);
    expect(markText('Anna Wagner', 'gner')).toEqual([{ text: 'Anna Wa', hit: false }, { text: 'gner', hit: true }]);
    expect(markText('Graz', 'gner')).toEqual([{ text: 'Graz', hit: false }]);
    expect(markText('Graz', '')).toEqual([{ text: 'Graz', hit: false }]);
  });
});
