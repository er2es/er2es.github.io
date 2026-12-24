import { Component, ViewEncapsulation, computed, inject, signal, DestroyRef } from '@angular/core';
import { CATALOGUE_EN, CATALOGUE_HU, CATALOGUE_JA, bigrams, editScript, foldOps, highlight, highlightJa, normJa, search, searchJa, termsJa, trigrams, words, type Hit, type Op, type Pair } from './matcher';

type Lang = 'en' | 'hu' | 'ja';
const LANGS: Record<Lang, { label: string; tag: string; catalogue: readonly string[]; examples: readonly string[]; note: string }> = {
  en: { label: 'English', tag: 'en', catalogue: CATALOGUE_EN, examples: ['wireles mouse', 'hedphones', 'keybord', 'cable'], note: 'A slip is forgiven per word, and the last word may still be growing. Look-alikes are honest: cable also finds table.' },
  hu: { label: 'Magyar', tag: 'hu', catalogue: CATALOGUE_HU, examples: ['kavefozo', 'porzsivo', 'vizforalo', 'asztli lampa'], note: 'Accents are folded, so kavefozo is Kávéfőző. Typos are forgiven too: porzsivo swaps two letters, vizforalo drops one.' },
  ja: { label: '日本語', tag: 'ja', catalogue: CATALOGUE_JA, examples: ['らーめん', 'ﾜｲﾔﾚｽ', 'タワー', '京都 抹茶'], note: 'Japanese has no spaces to split on. The experimental cjk analyzer reads two-character tokens, with no word segmentation: hiragana and katakana are the same letters to it, and so are full- and half-width forms.' },
};
const SHOWN = 8;

interface Proof { key: string; typed: string; word: string; kind: Pair['kind']; sim: string; ops: Op[]; grams: { t: string; shared: boolean }[] }
interface Row { name: string; score: number; width: number; parts: { text: string; hit: boolean }[] }

/** The signature demo: a typed query is proofread in front of the reader, with the proofreader's marks. An illustration, not the engine. */
@Component({
  selector: 'app-fz-demo',
  encapsulation: ViewEncapsulation.None,
  template: `
    <div class="fz-langs" role="group" aria-label="Language of the sample catalogue">
      @for (l of langs; track l) {
        <button type="button" class="fz-chip" [attr.lang]="L[l].tag" [attr.aria-pressed]="l === lang()" (click)="pick(l)">{{ L[l].label }}</button>
      }
    </div>
    <div class="fz-field">
      <label for="fz-q" class="fz-lbl">Search the sample catalogue</label>
      <input id="fz-q" class="fz-q" type="search" [attr.lang]="L[lang()].tag" [value]="q()" (input)="type($any($event.target).value)" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" />
    </div>
    <p class="fz-try"><span>Try</span>
      @for (e of L[lang()].examples; track e) { <button type="button" class="fz-chip" [attr.lang]="L[lang()].tag" [attr.aria-pressed]="e === q()" (click)="type(e)">{{ e }}</button> }
    </p>
    <p class="fz-cat" [attr.lang]="L[lang()].tag"><span lang="en">What is in the catalogue</span> @for (n of L[lang()].catalogue; track n) { <i>{{ n }}</i> }</p>

    <ol class="fz-proofs" [attr.lang]="L[lang()].tag" aria-label="How each typed word was read">
      @for (p of proofs(); track p.key) {
        <li class="fz-proof">
          <p class="fz-ops" aria-hidden="true">
            @for (o of p.ops; track $index) {
              <span class="fz-op fz-k-{{ o.kind }}" [style.--i]="$index"><i>{{ o.kind === 'keep' || o.kind === 'del' || o.kind === 'ins' ? '' : o.to }}</i><b>{{ o.kind === 'ins' ? '^' : o.from }}</b></span>
            }
          </p>
          <p class="fz-gist"><span class="sr-only">{{ p.typed }} read as {{ p.word }}. </span>{{ gist(p) }}</p>
          <p class="fz-grams" aria-hidden="true">@for (g of p.grams; track g.t) { <code [class.fz-on]="g.shared">{{ g.t.replaceAll(' ', '·') }}</code> }</p>
        </li>
      }
    </ol>

    <p class="fz-count" role="status" aria-live="polite">{{ announced() }}</p>
    <ol class="fz-hits" [attr.lang]="L[lang()].tag">
      @for (h of shown(); track h.name) {
        <li [style.--w]="h.width"><span class="fz-sc">{{ h.score.toFixed(2) }}</span><span>@for (s of h.parts; track $index) { @if (s.hit) { <mark>{{ s.text }}</mark> } @else { <ng-container>{{ s.text }}</ng-container> } }</span></li>
      }
    </ol>
    @if (more() > 0) { <p class="fz-more">and {{ more() }} more</p> }

    <p class="fz-fine">{{ L[lang()].note }}</p>
    <p class="fz-fine">Illustration, not the engine. This page runs a small catalogue in your browser to show the idea. Fuzzphony itself runs inside PostgreSQL, on 200,000 products and more.</p>
  `,
  styles: [`
    app-fz-demo { display: block; }
    .fz-langs { display: flex; flex-wrap: wrap; gap: .5rem; margin-top: 1.5rem; }
    .fz-field { display: grid; gap: .25rem; margin-top: 1.25rem; }
    .fz-lbl { font: 600 .75rem/1 var(--font); letter-spacing: .12em; text-transform: uppercase; color: var(--ink-2); }
    .fz-q { width: 100%; padding: .25em 0; background: transparent; color: var(--ink); border: 0; border-bottom: 2px solid var(--ink); border-radius: 0; font: 400 clamp(2rem, 7vw, 3.5rem)/1.15 var(--font); outline: none; }
    .fz-cat { margin: 1rem 0 0; font-size: .9375rem; line-height: 1.6; color: var(--ink-2); } .fz-cat span { display: block; margin-bottom: .15rem; font: 600 .6875rem/1.4 var(--font); letter-spacing: .1em; text-transform: uppercase; } .fz-cat i { font-style: normal; } .fz-cat i + i::before { content: ' · '; }
    .fz-q:focus-visible { border-bottom-color: var(--red); box-shadow: 0 2px 0 var(--red); }
    .fz-try { display: flex; flex-wrap: wrap; gap: .5rem; align-items: center; margin: 1rem 0 0; font: 600 .75rem/1 var(--font); letter-spacing: .12em; text-transform: uppercase; color: var(--ink-2); }
    .fz-chip { min-height: 2.75rem; padding: 0 .9rem; background: transparent; color: var(--ink); border: 1px solid var(--ink); border-radius: 0; font: 400 .9375rem/1 var(--mono); cursor: pointer; letter-spacing: 0; text-transform: none; transition: background-color var(--dur-fade) var(--ease-out); }
    .fz-chip:hover, .fz-chip[aria-pressed='true'] { background: var(--mark); color: var(--on-mark); }
    .fz-chip:focus-visible { outline: 2px solid var(--red); outline-offset: 2px; }
    .fz-proofs { list-style: none; margin: 2rem 0 0; padding: 0; display: grid; gap: 1.5rem; }
    .fz-proof { padding-top: 1rem; border-top: 1px solid var(--rule); }
    .fz-ops { display: flex; flex-wrap: wrap; margin: 0; font: 400 clamp(1.75rem, 7vw, 2.75rem)/1 var(--mono); }
    .fz-op { position: relative; display: inline-grid; justify-items: center; min-width: .62em; }
    .fz-ops:lang(ja) .fz-op b, .fz-ops:lang(ja) .fz-op i { font-family: var(--font), sans-serif; font-style: normal; }
    .fz-op i { min-height: 1.1em; font-style: normal; color: var(--red-t); font-family: var(--font); font-style: italic; }
    .fz-op b { font-weight: 400; position: relative; }
    .fz-k-sub b, .fz-k-del b { color: var(--ink-2); }
    .fz-k-sub b::after, .fz-k-del b::after { content: ''; position: absolute; left: -.05em; right: -.05em; top: 52%; height: 2px; background: var(--red); transform-origin: left; animation: fz-draw var(--dur-long) var(--ease-out) both; animation-delay: calc(var(--i) * 140ms); }
    .fz-k-ins b { color: var(--red-t); }
    .fz-k-swap b { text-decoration: underline wavy var(--red); text-underline-offset: .18em; }
    .fz-k-fold b { text-decoration: underline dotted var(--red); text-decoration-thickness: 2px; text-underline-offset: .18em; }
    .fz-k-fold i, .fz-k-sub i, .fz-k-swap i { animation: fz-fade var(--dur-long) var(--ease-out) both; animation-delay: calc(var(--i) * 90ms + 200ms); }
    .fz-gist { margin: .5rem 0 0; color: var(--ink-2); font-size: .9375rem; }
    .fz-grams { margin: .5rem 0 0; display: flex; flex-wrap: wrap; gap: .25rem; }
    .fz-grams code { padding: 0 .3em; font: 400 .75rem/1.6 var(--mono); color: var(--ink-2); border: 1px solid var(--rule); }
    .fz-grams code.fz-on { background: var(--mark); color: var(--on-mark); border-color: var(--mark); }
    .fz-count { margin: 2rem 0 .5rem; font: 600 .75rem/1.4 var(--font); letter-spacing: .12em; text-transform: uppercase; color: var(--ink-2); }
    .fz-hits { list-style: none; margin: 0; padding: 0; }
    .fz-hits li { position: relative; display: grid; grid-template-columns: 3rem 1fr; padding: .4rem 0; border-top: 1px solid var(--rule); font-size: 1.25rem; }
    .fz-hits li::after { content: ''; position: absolute; left: 3rem; bottom: -1px; height: 2px; width: calc((100% - 3rem) * var(--w, 1)); background: var(--red); transform-origin: left; animation: fz-draw var(--dur-long) var(--ease-out) both; }
    .fz-hits li:last-child { border-bottom: 1px solid var(--rule); }
    .fz-sc { font: 400 .8125rem/2 var(--mono); color: var(--ink-2); }
    .fz-hits mark { background: var(--mark); color: var(--on-mark); padding: 0 .1em; }
    .fz-more { margin: .5rem 0 0; color: var(--ink-2); font-size: .9375rem; }
    .fz-fine { margin: 2rem 0 0; padding-left: .75rem; border-left: 2px solid var(--red); color: var(--ink-2); font-size: .9375rem; }
    @keyframes fz-draw { from { transform: scaleX(0); } }
    @keyframes fz-fade { from { opacity: 0; translate: 0 .15em; } }
    @media (prefers-reduced-motion: reduce) { .fz-op b::after { animation: none; } .fz-op i { animation: none; } }
  `],
})
export class FuzzDemo {
  protected readonly L = LANGS;
  protected readonly langs: readonly Lang[] = ['en', 'hu', 'ja'];
  protected readonly lang = signal<Lang>('en');
  protected readonly q = signal<string>(LANGS.en.examples[0] ?? '');
  private readonly said = signal<string>(LANGS.en.examples[0] ?? '');
  private timer: ReturnType<typeof setTimeout> | undefined;

  private find(q: string): Hit[] {
    const l = this.lang();
    return l === 'ja' ? searchJa(q, LANGS.ja.catalogue) : search(q, LANGS[l].catalogue);
  }
  protected readonly hits = computed(() => this.find(this.q()));
  protected readonly shown = computed<Row[]>(() => {
    const all = this.hits();
    const top = all[0]?.score ?? 1;
    const terms = termsJa(this.q()).map((t) => t.norm);
    const seen = new Set(all.flatMap((h) => h.pairs.map((p) => p.word)));
    return all.slice(0, SHOWN).map((h) => ({ name: h.name, score: h.score, width: h.score / top, parts: this.lang() === 'ja' ? highlightJa(h.name, terms) : highlight(h.name, seen) }));
  });
  protected readonly more = computed(() => Math.max(0, this.hits().length - SHOWN));

  /** Each typed word, read the way the best hit read it. */
  protected readonly proofs = computed<Proof[]>(() => {
    const top = this.hits()[0];
    if (this.lang() === 'ja') {
      const text = normJa(top?.name ?? '').replace(/ /g, '');
      return top ? termsJa(this.q()).map((t) => ({
        key: `${t.raw}>${t.norm}`, typed: t.raw, word: t.norm, kind: 'exact' as const, sim: '1.00', ops: foldOps(t.raw),
        grams: bigrams(t.norm).map((g) => ({ t: g, shared: text.includes(g) })),
      })) : [];
    }
    return (top?.pairs ?? []).map((p) => {
      const shared = new Set(trigrams(p.word));
      return {
        key: `${p.typed}>${p.word}`, typed: p.typed, word: p.word, kind: p.kind, sim: p.sim.toFixed(2),
        ops: editScript(p.typed, display(top?.name ?? '', p.word)),
        grams: trigrams(p.typed).map((t) => ({ t, shared: shared.has(t) })),
      };
    });
  });

  /** The live region follows the typing a moment late, so a screen reader is not read to on every key. */
  protected readonly announced = computed(() => {
    const empty = this.lang() === 'ja' ? termsJa(this.said()).length === 0 : words(this.said()).length === 0;
    const n = this.find(this.said()).length;
    return empty ? 'Type something.' : n === 0 ? 'No product holds every word.' : `${n} ${n === 1 ? 'product' : 'products'}`;
  });

  constructor() { inject(DestroyRef).onDestroy(() => clearTimeout(this.timer)); }

  protected pick(l: Lang): void {
    this.lang.set(l);
    this.type(LANGS[l].examples[0] ?? '');
  }

  protected type(v: string): void {
    this.q.set(v);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.said.set(v), 400);
  }

  protected gist(p: Proof): string {
    if (this.lang() === 'ja') return p.ops.some((o) => o.kind === 'fold') ? 'Kana and width folded: the same letters to the analyzer.' : 'Found as typed, anywhere inside the name.';
    if (p.kind === 'exact') return p.ops.some((o) => o.kind === 'fold') ? `Accents folded. Same word, similarity ${p.sim}.` : 'Found as typed.';
    if (p.kind === 'prefix') return 'The last word may still be growing: read as the beginning of a word.';
    return `A slip forgiven (trigram similarity ${p.sim}).`;
  }
}

/** The accented spelling of a folded word, taken from the product name that holds it (so the marks can show the accents). */
function display(name: string, folded: string): string {
  return name.split(/[^\p{L}\p{N}]+/u).find((w) => words(w)[0] === folded) ?? folded;
}
