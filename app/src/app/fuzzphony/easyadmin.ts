import { Component, ViewEncapsulation, computed, signal } from '@angular/core';
import { adminSearch, markText } from './matcher';

const EXAMPLES = ['huges', 'lucia', 'gner', 'C-10428'] as const;

/** An admin list with its search box, with the integration on or off: the difference can be tried. An illustration, not the engine. */
@Component({
  selector: 'app-fz-admin',
  encapsulation: ViewEncapsulation.None,
  template: `
    <div class="fz-sw" role="group" aria-label="The integration">
      @for (v of [true, false]; track v) { <button type="button" class="fz-chip" [attr.aria-pressed]="on() === v" (click)="on.set(v)">easyadmin: {{ v }}</button> }
    </div>
    <div class="fz-adm">
      <div class="fz-adm-top">
        <h3 id="fz-adm-h">Customers</h3>
        <label class="fz-adm-q"><span class="sr-only">Search the customers</span>
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true" focusable="false"><circle cx="10.5" cy="10.5" r="6.5" /><path d="M15.5 15.5L21 21" /></svg>
          <input type="search" placeholder="Search" [value]="q()" (input)="q.set($any($event.target).value)" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" />
        </label>
      </div>
      <table aria-labelledby="fz-adm-h">
        <thead><tr><th scope="col">Name</th><th scope="col">City</th><th scope="col">Reference</th></tr></thead>
        <tbody>
          @for (r of rows(); track r.key) {
            <tr>@for (cell of r.cells; track $index) { <td>@for (p of cell; track $index) { @if (p.hit) { <mark>{{ p.text }}</mark> } @else { <ng-container>{{ p.text }}</ng-container> } }</td> }</tr>
          } @empty { <tr><td colspan="3" class="fz-adm-no">No results found.</td></tr> }
        </tbody>
      </table>
    </div>
    <p class="fz-try"><span>Try</span>
      @for (e of examples; track e) { <button type="button" class="fz-chip" [attr.aria-pressed]="e === q()" (click)="q.set(e)">{{ e }}</button> }
    </p>
    <p class="fz-fine" role="status">{{ why() }}</p>
  `,
  styles: [`
    app-fz-admin { display: block; margin: 1.5rem 0 2rem; }
    .fz-sw { display: flex; flex-wrap: wrap; gap: .5rem; margin-bottom: 1rem; }
    .fz-adm { border: 2px solid var(--ink); }
    .fz-adm-top { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .5rem 1rem; padding: .75rem 1rem; border-bottom: 2px solid var(--ink); }
    .fz-adm-top h3 { margin: 0; font: 600 1.25rem/1.3 var(--font); }
    .fz-adm-q { display: flex; flex: 1 1 12rem; align-items: center; gap: .5rem; max-width: 18rem; padding: 0 .75rem; border: 1px solid var(--ink); }
    .fz-adm-q:focus-within { outline: 2px solid var(--red); outline-offset: 2px; }
    .fz-adm-q svg { flex: none; }
    .fz-adm-q input { width: 100%; min-width: 0; min-height: 2.75rem; padding: 0; background: transparent; color: var(--ink); border: 0; border-radius: 0; font: 400 1rem/1 var(--font); outline: none; }
    .fz-adm-q input::placeholder { color: var(--ink-2); opacity: 1; }
    .fz-adm table { width: 100%; border-collapse: collapse; font-size: 1rem; }
    .fz-adm th { padding: .6rem 1rem; text-align: left; font: 600 .75rem/1.4 var(--font); letter-spacing: .1em; text-transform: uppercase; color: var(--ink-2); }
    .fz-adm td { padding: .6rem 1rem; border-top: 1px solid var(--rule); overflow-wrap: anywhere; }
    .fz-adm td:last-child { font: 400 .875rem/1.6 var(--mono); }
    .fz-adm mark { background: var(--mark); color: var(--on-mark); }
    .fz-adm .fz-adm-no { color: var(--ink-2); font: inherit; }
    app-fz-admin .fz-fine { min-height: 3lh; margin-top: 1rem; }
    @media (max-width: 40rem) { .fz-adm th, .fz-adm td { padding-left: .6rem; padding-right: .6rem; } .fz-adm-top { padding: .75rem .6rem; } }
  `],
})
export class FuzzAdmin {
  protected readonly examples = EXAMPLES;
  protected readonly on = signal(true);
  protected readonly q = signal<string>(EXAMPLES[0]);
  private readonly result = computed(() => adminSearch(this.q(), this.on()));
  protected readonly rows = computed(() => this.result().rows.map((c) => ({ key: c.ref, cells: [c.name, c.city, c.ref].map((v) => markText(v, this.result().read)) })));
  /** What happened, in a sentence. */
  protected readonly why = computed(() => {
    const q = this.q().trim();
    const { how, read } = this.result();
    if (how === 'all') return 'Six invented customers, in your browser: an illustration, not the engine.';
    if (!this.on()) return how === 'none' ? `EasyAdmin’s own search looks for “${q}” as it was typed, and no row contains it.` : `EasyAdmin’s own search: the rows that contain “${q}”.`;
    if (how === 'typo') return `No row contains “${q}”, so the closest spelling is listed: ${read}. The word it was corrected to is marked.`;
    if (how === 'contains') return `The rows that contain “${q}”, accents aside. When there are such rows, only they are listed: nothing is guessed.`;
    return /\d/.test(q) ? `Nothing. A code is not corrected: one digit off is another number.` : `No row contains “${q}”, and no word here is close enough to it.`;
  });
}
