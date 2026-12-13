import { ARTICLES } from '../content/research';
import { EMAIL, FACTS, SKILLS, period, type SectionId, type SiteContent } from '../content/model';

export interface SearchDoc { id: string; section: SectionId; title: string; text: string; anchor: string }

export const norm = (s: string): string => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

const tokens = (s: string): string[] => norm(s).split(/[^\p{L}\p{N}.+#]+/u).filter(Boolean);

/** The edit distance of two short strings (insert, delete, replace, and swapping two neighbours count as one). */
export function distance(a: string, b: string): number {
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i, ...new Array<number>(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0]![j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(d[i - 1]![j]! + 1, d[i]![j - 1]! + 1, d[i - 1]![j - 1]! + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, d[i - 2]![j - 2]! + 1);
      d[i]![j] = v;
    }
  }
  return d[a.length]![b.length]!;
}

/** A word that starts like the query, give or take a typo: one slip from five letters on, two from eight ("symfny" finds "symfony"). Shorter queries stay exact. */
export function fuzzyStarts(word: string, q: string): boolean {
  if (q.length < 5) return false;
  const allowed = q.length >= 8 ? 2 : 1;
  for (let n = q.length - 1; n <= q.length + 1; n++) {
    if (n <= word.length && distance(word.slice(0, n), q) <= allowed) return true;
  }
  return false;
}

export interface Segment { text: string; hit: boolean }

/** Splits a label into plain and matched runs for the query's tokens, accent- and case-insensitively. */
export function highlight(label: string, query: string): Segment[] {
  const qt = tokens(query.slice(0, 200));
  if (!qt.length) return [{ text: label, hit: false }];
  // normalised text, and for each of its characters the index of the original character
  let flat = '';
  const from: number[] = [];
  [...label].forEach((ch, i) => {
    for (const n of norm(ch)) {
      flat += n;
      from.push(i);
    }
  });
  const chars = [...label];
  const hit = new Array<boolean>(chars.length).fill(false);
  for (const q of qt) {
    let found = false;
    for (let at = flat.indexOf(q); at !== -1; at = flat.indexOf(q, at + q.length)) {
      found = true;
      for (let k = at; k < at + q.length; k++) hit[from[k]!] = true;
    }
    if (found) continue;
    // a typo in the query: the words that are close to it are marked whole
    for (const m of flat.matchAll(/[\p{L}\p{N}.+#]+/gu)) {
      if (!fuzzyStarts(m[0], q)) continue;
      for (let k = m.index; k < m.index + m[0].length; k++) hit[from[k]!] = true;
    }
  }
  const out: Segment[] = [];
  chars.forEach((ch, i) => {
    const last = out[out.length - 1];
    if (last && last.hit === hit[i]) last.text += ch;
    else out.push({ text: ch, hit: hit[i]! });
  });
  return out;
}

export function buildDocs(c: SiteContent): SearchDoc[] {
  const h = c.profile.hobbies;
  const docs: SearchDoc[] = [
    { id: 'section:profile', section: 'profile', title: c.ui.sections.profile, text: c.profile.paragraphs.join(' '), anchor: 'profile' },
    { id: 'profile:hobbies', section: 'profile', title: c.profile.hobbies.label, text: [h.cinema, h.woods, h.dog, h.walk, h.pho, h.games].join(' '), anchor: 'profile-afk' },
  ];

  for (const f of FACTS) {
    const t = c.items[f.id];
    docs.push({
      id: `item:${f.id}`,
      section: f.kind === 'job' ? 'experience' : 'projects',
      title: t.org ? `${t.title} · ${t.org}` : t.title,
      text: [t.summary ?? '', ...t.points, ...f.keywords, period(f)].join(' '),
      anchor: f.kind === 'job' ? `job-${f.id}` : `p-${f.id}`,
    });
  }

  for (const g of SKILLS) {
    docs.push({
      id: `skills:${g.group}`,
      section: 'skills',
      title: c.skills.groups[g.group],
      text: g.items.map((s) => s.label?.[c.lang] ?? s.name).join(' '),
      anchor: `skills-${g.group}`,
    });
  }

  const a = c.about;
  docs.push(
    { id: 'about:education', section: 'about', title: a.education.heading, text: a.education.items.join(' '), anchor: 'about-education' },
    { id: 'about:languages', section: 'about', title: a.languages.heading, text: a.languages.items.join(' '), anchor: 'about-languages' },
    { id: 'about:soft', section: 'about', title: a.soft.label, text: [a.soft.team, a.soft.comms, a.soft.solo, a.soft.detail, a.soft.solve, a.soft.learn].join(' '), anchor: 'about-soft' },
    { id: 'about:research', section: 'about', title: a.research.heading, text: a.research.intro + ' ' + ARTICLES.map((r) => r.title).join(' '), anchor: 'about-research' },
    { id: 'about:award', section: 'about', title: a.award.heading, text: a.award.text, anchor: 'about-award' },
    { id: 'section:contact', section: 'contact', title: c.ui.sections.contact, text: `${c.contact.workMode} ${EMAIL}`, anchor: 'contact' },
  );
  return docs;
}

/** How many words of the text start with `q`: "angol" finds "angolul" but not "hangoltam". */
const wordsStarting = (words: readonly string[], q: string): number => words.filter((w) => w.startsWith(q)).length;

function score(d: SearchDoc, qt: readonly string[], fuzzy: boolean): number {
  const title = tokens(d.title);
  const text = tokens(d.text);
  let s = 0;
  for (const q of qt) {
    const inTitle = wordsStarting(title, q) > 0;
    const inText = wordsStarting(text, q); // the more often a word comes up, the more it is about it
    if (inTitle || inText > 0) {
      s += (inTitle ? 3 : 0) + Math.min(inText, 3) + (title[0]?.startsWith(q) ? 2 : 0);
      continue;
    }
    if (!fuzzy) return 0;
    const near = title.some((w) => fuzzyStarts(w, q)) ? 2 : text.some((w) => fuzzyStarts(w, q)) ? 1 : 0;
    if (!near) return 0;
    s += near;
  }
  return s;
}

export function search(docs: readonly SearchDoc[], query: string, limit = 6): SearchDoc[] {
  const qt = tokens(query.slice(0, 200));
  if (!qt.length) return [];
  // typos are forgiven only when nothing matches as typed: an exact hit never has to compete with a near one
  const ranked = (fuzzy: boolean) => docs.map((d, i) => ({ d, i, s: score(d, qt, fuzzy) })).filter((x) => x.s > 0);
  const hits = ranked(false);
  return (hits.length ? hits : ranked(true))
    .sort((a, b) => b.s - a.s || Number(a.d.id.startsWith('section:')) - Number(b.d.id.startsWith('section:')) || a.i - b.i) // on a tie an entry comes before a whole section
    .slice(0, limit)
    .map((x) => x.d);
}

export function buildCvContext(c: SiteContent): string {
  return `${buildDocs(c).map((d) => `## ${d.title}\n${d.text}`).join('\n\n')}\n\nEmail: ${EMAIL}`;
}
