/**
 * The demo matcher of the Fuzzphony page. An illustration of the idea (fold accents, forgive a typo, compare trigrams),
 * not the engine: the real thing runs inside PostgreSQL. Pure functions, no DOM.
 */

/** Lower case, accents removed, anything that is not a letter or a digit becomes a space (like `unaccent` + a simple parser). */
export const fold = (s: string): string =>
  s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

export const words = (s: string): string[] => (fold(s) ? fold(s).split(' ') : []);

/** The trigrams of one word, padded like pg_trgm does (two spaces in front, one behind). */
export const trigrams = (word: string): string[] => {
  const p = `  ${word} `;
  const out = new Set<string>();
  for (let i = 0; i + 3 <= p.length; i++) out.add(p.slice(i, i + 3));
  return [...out];
};

/** pg_trgm's similarity: shared trigrams over all trigrams, 0..1. */
export const similarity = (a: string, b: string): number => {
  const x = trigrams(a);
  const y = new Set(trigrams(b));
  const shared = x.filter((t) => y.has(t)).length;
  return shared === 0 ? 0 : shared / (x.length + y.size - shared);
};

/** How many slips a word is forgiven: one from 4 letters, two from 8. */
export const allowed = (word: string): number => (word.length >= 8 ? 2 : word.length >= 4 ? 1 : 0);

export type Op = { kind: 'keep' | 'fold' | 'sub' | 'ins' | 'del' | 'swap'; from: string; to: string };

const base = (c: string): string => c.normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/**
 * The proofreader's marks: how the typed word turns into the target, letter by letter (Damerau-Levenshtein with
 * transpositions). A letter that only lacks its accent costs nothing and is marked `fold`.
 */
export const editScript = (typed: string, target: string): Op[] => {
  const a = [...typed.toLowerCase()];
  const b = [...target.toLowerCase()];
  const w = b.length + 1;
  const m = new Array<number>((a.length + 1) * w).fill(0);
  const d = (i: number, j: number): number => Number(m[i * w + j]);
  const set = (i: number, j: number, v: number): void => { m[i * w + j] = v; };
  const ca = (i: number): string => String(a[i]);
  const cb = (j: number): string => String(b[j]);
  const same = (i: number, j: number): boolean => base(ca(i)) === base(cb(j));
  /** Letters i-2,i-1 of the typed word are letters j-1,j-2 of the target, crossed over. */
  const crossed = (i: number, j: number): boolean => i > 1 && j > 1 && same(i - 1, j - 2) && same(i - 2, j - 1);
  for (let i = 0; i <= a.length; i++) {
    for (let j = 0; j <= b.length; j++) {
      if (i === 0 || j === 0) { set(i, j, i + j); continue; }
      let v = Math.min(d(i - 1, j) + 1, d(i, j - 1) + 1, d(i - 1, j - 1) + (same(i - 1, j - 1) ? 0 : 1));
      if (crossed(i, j)) v = Math.min(v, d(i - 2, j - 2) + 1);
      set(i, j, v);
    }
  }
  const ops: Op[] = [];
  let i = a.length;
  let j = b.length;
  while (i > 0 || j > 0) {
    if (crossed(i, j) && !same(i - 1, j - 1) && d(i, j) === d(i - 2, j - 2) + 1) {
      ops.push({ kind: 'swap', from: ca(i - 2) + ca(i - 1), to: cb(j - 2) + cb(j - 1) });
      i -= 2; j -= 2;
    } else if (i > 0 && j > 0 && d(i, j) === d(i - 1, j - 1) + (same(i - 1, j - 1) ? 0 : 1)) {
      const [x, y] = [ca(i - 1), cb(j - 1)];
      ops.push(same(i - 1, j - 1) ? { kind: x === y ? 'keep' : 'fold', from: x, to: y } : { kind: 'sub', from: x, to: y });
      i--; j--;
    } else if (j > 0 && (i === 0 || d(i, j) === d(i, j - 1) + 1)) {
      ops.push({ kind: 'ins', from: '', to: cb(j - 1) });
      j--;
    } else {
      ops.push({ kind: 'del', from: ca(i - 1), to: '' });
      i--;
    }
  }
  return ops.reverse();
};

/** How far apart two words are, counting only the marks that cost something (an accent is free). */
export const slips = (ops: readonly Op[]): number => ops.filter((o) => o.kind !== 'keep' && o.kind !== 'fold').length;

export interface Pair { typed: string; word: string; kind: 'exact' | 'prefix' | 'typo'; sim: number }
export interface Hit { name: string; score: number; pairs: Pair[] }

/** The best word of a product for one typed word (the last typed word may still be growing, so it also matches as a prefix), or null when none is close enough. */
const best = (typed: string, product: string[], last: boolean): Pair | null => {
  let found: Pair | null = null;
  for (const w of product) {
    let pair: Pair | null = null;
    if (w === typed) pair = { typed, word: w, kind: 'exact', sim: 1 };
    else if (last && typed.length >= 3 && w.startsWith(typed)) pair = { typed, word: w, kind: 'prefix', sim: 0.9 };
    else if (typed.length >= 4 && slips(editScript(typed, w)) <= allowed(typed)) pair = { typed, word: w, kind: 'typo', sim: similarity(typed, w) };
    if (pair && (!found || pair.sim > found.sim)) found = pair;
  }
  return found;
};

/** Every word of the query must be found (AND); the hits come best first, ties in alphabetical order. */
export const search = (query: string, catalogue: readonly string[]): Hit[] => {
  const q = words(query);
  if (q.length === 0) return [];
  const hits: Hit[] = [];
  for (const name of catalogue) {
    const product = words(name);
    const pairs: Pair[] = [];
    for (const [n, t] of q.entries()) {
      const p = best(t, product, n === q.length - 1);
      if (!p) break;
      pairs.push(p);
    }
    if (pairs.length === q.length) hits.push({ name, score: pairs.reduce((s, p) => s + p.sim, 0) / pairs.length, pairs });
  }
  return hits.sort((x, y) => y.score - x.score || x.name.localeCompare(y.name));
};

/** Splits a name into plain and marked parts, marking the words that matched (whole words, accents ignored). */
export const highlight = (name: string, matched: ReadonlySet<string>): { text: string; hit: boolean }[] => {
  const out: { text: string; hit: boolean }[] = [];
  for (const part of name.split(/([\p{L}\p{N}]+)/u)) {
    if (part === '') continue;
    const hit = matched.has(fold(part));
    const last = out[out.length - 1];
    if (last && last.hit === hit) last.text += part;
    else out.push({ text: part, hit });
  }
  return out;
};

/** Japanese, the way the opt-in `cjk` analyzer reads it: NFKC (width forms), hiragana folded to katakana, no word segmentation. */
export const normJa = (s: string): string =>
  s.normalize('NFKC').toLowerCase().replace(/[\u3041-\u3096]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60)).replace(/[^\p{L}\p{N}\p{M}]+/gu, ' ').trim();

/** The two-character tokens of a run of text (a single character stands alone). */
export const bigrams = (s: string): string[] => {
  const c = [...s];
  return c.length < 2 ? c : [...new Set(c.slice(0, -1).map((x, i) => x + String(c[i + 1])))];
};

/** What the cjk fold did to a typed word: letter by letter where the lengths allow it, else as one change. */
export const foldOps = (raw: string): Op[] => {
  const a = [...raw];
  const b = [...normJa(raw)];
  if (a.length !== b.length) return [{ kind: 'fold', from: raw, to: normJa(raw) }];
  return a.map((c, i) => ({ kind: c === b[i] ? 'keep' : 'fold', from: c, to: String(b[i]) }));
};

/** The terms of a typed query: as typed, and as the analyzer reads them. */
export const termsJa = (query: string): { raw: string; norm: string }[] =>
  query.split(/\s+/).map((raw) => ({ raw, norm: normJa(raw).replace(/ /g, '') })).filter((t) => t.norm !== '');

/** Every typed term must appear in the product, anywhere inside it (there are no words to start from). The tighter the match, the higher it ranks. */
export const searchJa = (query: string, catalogue: readonly string[]): Hit[] => {
  const terms = termsJa(query).map((t) => t.norm);
  if (terms.length === 0) return [];
  const hits: Hit[] = [];
  for (const name of catalogue) {
    const n = normJa(name).replace(/ /g, '');
    if (terms.every((t) => n.includes(t))) {
      hits.push({ name, score: terms.reduce((s, t) => s + t.length, 0) / n.length, pairs: terms.map((t) => ({ typed: t, word: t, kind: 'exact', sim: 1 })) });
    }
  }
  return hits.sort((x, y) => y.score - x.score || x.name.localeCompare(y.name));
};

/** Marks where the terms sit in a name (width and kana forms folded, so the marks fall where the match was). */
export const highlightJa = (name: string, terms: readonly string[]): { text: string; hit: boolean }[] => {
  const chars = [...name];
  const folded = chars.map((c) => normJa(c) || c).join('');
  const on = new Array<boolean>(chars.length).fill(false);
  for (const t of terms) {
    for (let at = folded.indexOf(t); at >= 0; at = folded.indexOf(t, at + 1)) on.fill(true, at, at + [...t].length);
  }
  const out: { text: string; hit: boolean }[] = [];
  chars.forEach((c, i) => {
    const hit = on[i] === true;
    const last = out[out.length - 1];
    if (last && last.hit === hit) last.text += c;
    else out.push({ text: c, hit });
  });
  return out;
};

export const CATALOGUE_EN: readonly string[] = [
  'Wireless mouse', 'Wired mouse', 'Mouse pad', 'Wireless keyboard', 'Mechanical keyboard', 'Trackpad', 'Mouse trap',
  'Wireless headphones', 'Headphones stand', 'Earbuds', 'Speaker, portable', 'Webcam, full HD', 'USB hub',
  'Laptop bag', 'Laptop stand', 'Notebook, ruled', 'Fountain pen', 'Cable organiser', 'HDMI cable', 'Table lamp', 'Desk mat',
  'Coffee grinder', 'Electric kettle', 'Standing desk',
];

export const CATALOGUE_HU: readonly string[] = [
  'Kávéfőző', 'Kávéfőző, kapszulás', 'Filteres kávéfőző', 'Kávédaráló', 'Kávéscsésze készlet', 'Vízforraló',
  'Mosogatógép', 'Mosógép', 'Szárítógép', 'Mosogatószer', 'Porszívó', 'Robotporszívó', 'Porzsák porszívóhoz',
  'Asztali lámpa', 'Íróasztal', 'Irodai szék', 'Állítható monitorállvány', 'Mikrohullámú sütő', 'Hűtőszekrény', 'Vasaló',
];

export const CATALOGUE_JA: readonly string[] = [
  'ラーメン', 'ラーメンどんぶり', '東京タワー', '東京スカイツリー', '京都の抹茶', '抹茶アイス', 'コーヒーメーカー', 'コーヒー豆',
  '電気ケトル', '掃除機', 'ロボット掃除機', '洗濯機', '食器洗い機', 'ワイヤレスマウス', 'ワイヤレスキーボード', 'ヘッドホン',
  'ノートパソコン', '万年筆', '座椅子', '折りたたみ傘',
];

/** English and Hungarian together, for the tests of the word matcher. */
export const CATALOGUE: readonly string[] = [...CATALOGUE_EN, ...CATALOGUE_HU];

/** An invented customer of the EasyAdmin example. */
export interface Customer { ref: string; name: string; city: string }
export const CUSTOMERS: readonly Customer[] = [
  { ref: 'C-10482', name: 'Walter Hughes', city: 'Bristol' },
  { ref: 'C-10517', name: 'Lucía Romero', city: 'Sevilla' },
  { ref: 'C-10533', name: 'Anna Wagner', city: 'Graz' },
  { ref: 'C-10561', name: 'Hugo Martin', city: 'Lyon' },
  { ref: 'C-10604', name: 'Eszter Kovács', city: 'Győr' },
  { ref: 'C-10658', name: 'Marta Nowak', city: 'Kraków' },
];

/** How a list was answered: everything (no search), rows that contain the text, rows with its closest spelling (`read` is that word), or nothing. */
export interface AdminResult { how: 'all' | 'contains' | 'typo' | 'none'; read: string; rows: Customer[] }

/**
 * What the search box of an EasyAdmin list answers, as docs/easyadmin.md of Fuzzphony describes it. EasyAdmin alone: the rows that contain the text as it
 * was typed (upper and lower case aside). With Fuzzphony: accents aside as well; and only when no row contains the text, the rows with its closest
 * spelling in a name or a city. A word of up to three letters or with a digit is not corrected.
 */
export const adminSearch = (query: string, fuzzphony: boolean, list: readonly Customer[] = CUSTOMERS): AdminResult => {
  const q = query.trim();
  if (!q) return { how: 'all', read: '', rows: [...list] };
  const plain = (s: string): string => (fuzzphony ? base(s.toLowerCase()) : s.toLowerCase());
  const rows = list.filter((c) => [c.ref, c.name, c.city].some((v) => plain(v).includes(plain(q))));
  if (rows.length) return { how: 'contains', read: q, rows };
  const none: AdminResult = { how: 'none', read: '', rows: [] };
  if (!fuzzphony || q.length < 4 || /[\d\s]/.test(q)) return none;
  const near = list.flatMap((c) => `${c.name} ${c.city}`.split(' ').map((word) => ({ c, word, off: slips(editScript(q, word)) }))).filter((n) => n.off <= allowed(q));
  const best = near.sort((a, b) => a.off - b.off)[0];
  return best ? { how: 'typo', read: best.word, rows: near.filter((n) => n.word === best.word).map((n) => n.c) } : none;
};

/** A cell of the list in parts, the first place where the text stands marked (accents aside). */
export const markText = (cell: string, text: string): { text: string; hit: boolean }[] => {
  const at = text ? base(cell.toLowerCase()).indexOf(base(text.toLowerCase())) : -1;
  if (at < 0) return [{ text: cell, hit: false }];
  return [{ text: cell.slice(0, at), hit: false }, { text: cell.slice(at, at + text.length), hit: true }, { text: cell.slice(at + text.length), hit: false }].filter((p) => p.text);
};
