import { Component, ViewEncapsulation, computed, signal } from '@angular/core';

type Lang = 'en' | 'hu';
type Level = 'exact' | 'close' | 'same_region' | 'disagree' | 'missing';
type Verdict = 'match' | 'review' | 'no match';
interface Row { field: string; a: string; b: string; level: Level }
interface Pair { title: string; rows: Row[]; verdict: Verdict; why: string }

/** Hand-written pairs, in the kind of mess a register holds. The levels are the ones Fuzzphony reports; the verdicts are what a careful reader would expect, not engine output. */
const PAIRS: Record<Lang, { label: string; pairs: Pair[] }> = {
  en: {
    label: 'English',
    pairs: [
      { title: 'A nickname', verdict: 'match', why: 'Bob is Robert, the birth date agrees to the day, and both live in Manchester.', rows: [
        { field: 'name', a: 'Robert Smith', b: 'Bob Smith', level: 'close' },
        { field: 'birth_date', a: '1980-04-02', b: '1980-04-02', level: 'exact' },
        { field: 'city', a: 'Manchester', b: 'Manchester', level: 'exact' },
      ] },
      { title: 'Same name, one thing differs', verdict: 'review', why: 'Name and date agree, the city does not. A person who moved, or two people: a human should look.', rows: [
        { field: 'name', a: 'John Smith', b: 'John Smith', level: 'exact' },
        { field: 'birth_date', a: '1980-04-02', b: '1980-04-02', level: 'exact' },
        { field: 'city', a: 'London', b: 'Leeds', level: 'disagree' },
      ] },
      { title: 'Namesakes', verdict: 'no match', why: 'A common name is hardly evidence. Different date, different city: two people.', rows: [
        { field: 'name', a: 'John Smith', b: 'John Smith', level: 'exact' },
        { field: 'birth_date', a: '1962-11-30', b: '1991-05-17', level: 'disagree' },
        { field: 'city', a: 'Bristol', b: 'Glasgow', level: 'disagree' },
      ] },
    ],
  },
  hu: {
    label: 'Magyar',
    pairs: [
      { title: 'Leánykori és házas név', verdict: 'match', why: 'A házas név mellett a leánykori név egyezik, a születési dátum azonos, a kerület és a város közel van.', rows: [
        { field: 'name', a: 'Kovács Jánosné (szül. Szabó Mária)', b: 'Szabó Mária', level: 'close' },
        { field: 'birth_date', a: '1975-03-12', b: '1975-03-12', level: 'exact' },
        { field: 'birth_place', a: 'Budapest XI. ker.', b: 'Budapest', level: 'close' },
      ] },
      { title: 'Hiányzó mező', verdict: 'review', why: 'A név és a dátum egyezik, a helyből nincs adat. Elég az átvizsgáláshoz, az automatikus összevonáshoz kevés.', rows: [
        { field: 'name', a: 'Tóth Anna', b: 'Tóth Anna', level: 'exact' },
        { field: 'birth_date', a: '1985-06-01', b: '1985-06-01', level: 'exact' },
        { field: 'birth_place', a: 'Szeged', b: '(üres)', level: 'missing' },
      ] },
      { title: 'Névrokonok', verdict: 'no match', why: 'A gyakori név önmagában nem bizonyíték. Más a születési év és más a város: két ember.', rows: [
        { field: 'name', a: 'Kiss István', b: 'Kiss István', level: 'exact' },
        { field: 'birth_date', a: '1958-02-14', b: '1983-09-30', level: 'disagree' },
        { field: 'birth_place', a: 'Pécs', b: 'Győr', level: 'disagree' },
      ] },
    ],
  },
};

/** The linkage chapter's examples: two rows side by side, the evidence of every field between them, and the verdict. */
@Component({
  selector: 'app-fz-link',
  encapsulation: ViewEncapsulation.None,
  template: `
    <div class="fz-langs" role="group" aria-label="Language of the examples">
      @for (l of langs; track l) { <button type="button" class="fz-chip" [attr.lang]="l" [attr.aria-pressed]="l === lang()" (click)="setLang(l)">{{ data[l].label }}</button> }
    </div>
    <div class="fz-langs" role="group" aria-label="Example">
      @for (p of pairs(); track p.title; let i = $index) { <button type="button" class="fz-chip" [attr.lang]="lang()" [attr.aria-pressed]="i === at()" (click)="at.set(i)">{{ p.title }}</button> }
    </div>
    <div class="fz-lk" [attr.lang]="lang()">
      <table class="fz-tbl">
        <caption class="sr-only">Two rows and the evidence of each field</caption>
        <thead><tr><th scope="col">Field</th><th scope="col">Row A</th><th scope="col">Evidence</th><th scope="col">Row B</th></tr></thead>
        <tbody>
          @for (r of pair().rows; track r.field) {
            <tr><th scope="row">{{ r.field }}</th><td>{{ r.a }}</td><td class="fz-lv fz-l-{{ r.level }}">{{ r.level.replace('_', ' ') }}</td><td>{{ r.b }}</td></tr>
          }
        </tbody>
      </table>
      <p class="fz-vd" role="status"><b class="fz-stamp fz-v-{{ stamp() }}">{{ pair().verdict }}</b> <span>{{ pair().why }}</span></p>
    </div>
    <p class="fz-fine">Hand-written examples of the kind of pair it judges. The evidence levels are the ones Fuzzphony reports; the verdicts are what a careful reader would expect here, not output of the engine.</p>
  `,
  styles: [`
    app-fz-link { display: block; margin-top: 1.5rem; }
    .fz-lk { margin-top: 1rem; }
    .fz-lk .fz-tbl { margin-top: 0; }
    .fz-lk .fz-tbl tbody th { padding: .6rem 1rem .6rem 0; border-bottom: 1px solid var(--rule); font: 400 .8125rem/1.5 var(--mono); text-align: left; vertical-align: top; }
    .fz-lk .fz-tbl td { font-size: 1rem; }
    .fz-lv { font: 600 .6875rem/2 var(--font); letter-spacing: .1em; text-transform: uppercase; color: var(--ink-2); white-space: nowrap; }
    .fz-l-exact { color: var(--ink); }
    .fz-l-disagree { color: var(--red-t); }
    .fz-vd { display: grid; gap: .75rem; margin: 1.25rem 0 0; }
    .fz-stamp { justify-self: start; padding: .25rem .75rem; border: 2px solid var(--ink); font: 700 .8125rem/1.4 var(--font); letter-spacing: .14em; text-transform: uppercase; rotate: -2deg; }
    .fz-v-review { border-color: var(--red); color: var(--red-t); }
    .fz-v-nomatch { border-style: dashed; color: var(--ink-2); border-color: var(--ink-2); }
    .fz-v-match { background: var(--mark); color: var(--on-mark); border-color: var(--ink); }
    @media (max-width: 40rem) { .fz-lk .fz-tbl { table-layout: fixed; } .fz-lk .fz-tbl th, .fz-lk .fz-tbl td { font-size: .8125rem; padding-right: .4rem; overflow-wrap: anywhere; } .fz-lv { font-size: .625rem; letter-spacing: .04em; white-space: normal; } }
  `],
})
export class FuzzLinkage {
  protected readonly data = PAIRS;
  protected readonly langs: readonly Lang[] = ['en', 'hu'];
  protected readonly lang = signal<Lang>('en');
  protected readonly at = signal(0);
  protected readonly pairs = computed(() => PAIRS[this.lang()].pairs);
  protected readonly pair = computed(() => this.pairs()[this.at()] ?? PAIRS.en.pairs[0] as Pair);
  protected readonly stamp = computed(() => this.pair().verdict.replace(' ', ''));

  protected setLang(l: Lang): void {
    this.lang.set(l);
    this.at.set(0);
  }
}
