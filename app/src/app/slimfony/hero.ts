import { Component, ViewEncapsulation, computed, signal } from '@angular/core';
import { GOAL_US, GUARD_US, SCENARIOS, below, fmt, isJwt, latency, share, type Route } from './chain';

const GOAL_LABELS = ['0', '250 µs: CI limit', '500', '750', '1 ms'] as const;

/** The hero: one request, as long as it really is, on a ruler that is 1 ms wide. Only totals are drawn; nothing is split up. */
@Component({
  selector: 'app-sl-hero',
  encapsulation: ViewEncapsulation.None,
  template: `
    <div class="sl-set">
      <div class="sl-pick" role="group" aria-label="Request">
        @for (s of scenarios; track s.id) {
          <button type="button" class="sl-chip" [attr.aria-pressed]="s.id === route()" (click)="route.set(s.id)">{{ short(s.id) }}</button>
        }
      </div>
      <label class="sl-every" [class.sl-off]="!jwt()">
        <input type="checkbox" [checked]="every() && jwt()" [disabled]="!jwt()" (change)="every.set($any($event.target).checked)" />
        Verify the JWT signature on every request<span class="sl-hint"> {{ jwt() ? '' : '(JWT routes only)' }}</span>
      </label>
      <p class="sl-note">{{ tail() }}</p>
    </div>

    <figure class="sl-fig" role="img" [attr.aria-label]="summary()">
      <p class="sl-big"><b>{{ fmt(l().p95) }}</b><i>µs</i></p>
      <p class="sl-cap">p95 of <code>Kernel::handle()</code> · {{ short(route()) }}{{ jwt() && every() ? ', signature verified on every request' : '' }}</p>

      <div class="sl-ruler" [style.--w]="goal()" style="--minor: 1%">
        <span class="sl-flag"><b>{{ fmt(l().p95) }} µs</b></span>
        <i class="sl-core"></i>
        <i class="sl-ci" [style.--w]="ci"></i>
      </div>
      <p class="sl-labels" aria-hidden="true">@for (t of goalLabels; track t) { <span>{{ t }}</span> }</p>
      <div class="sl-brace" [style.--w]="goal()" aria-hidden="true">
        <svg viewBox="0 0 100 14" preserveAspectRatio="none"><path d="M1 2 C3 9 12 6 25 8 S44 7 49 12 C53 7 70 9 80 7 S96 9 99 2" /></svg>
        <span>{{ fmt(left()) }} µs left for your code</span>
      </div>
    </figure>
    <p class="sr-only" role="status" aria-live="polite">{{ summary() }}</p>
  `,
  styles: [`
    app-sl-hero { display: block; }
    .sl-fig { margin: 0; }
    .sl-big { margin: 0; line-height: .78; letter-spacing: -.06em; font-variant-numeric: tabular-nums; }
    .sl-big b { font: 700 clamp(4rem, 14vw, 10rem)/.78 var(--font); color: var(--ink); }
    .sl-big i { margin-left: .15em; font: 700 clamp(1.25rem, 3vw, 2.5rem)/1 var(--font); letter-spacing: 0; color: var(--ink); }
    .sl-cap { margin: 1.25rem 0 3.5rem; font: 400 .875rem/1.4 var(--mono); color: var(--ink-2); }
    .sl-ruler { position: relative; height: 5.5rem; border-bottom: 2px solid var(--ink);
      background:
        repeating-linear-gradient(90deg, var(--ink) 0 1px, transparent 1px var(--minor)) left bottom / 100% .55rem no-repeat,
        repeating-linear-gradient(90deg, var(--ink) 0 1px, transparent 1px 10%) left bottom / 100% 1.1rem no-repeat,
        linear-gradient(90deg, var(--ink) 0 2px, transparent 2px) left bottom / 100% 1.7rem no-repeat; }
    .sl-core { position: absolute; left: 0; bottom: 0; height: 2.6rem; width: calc(var(--w, 0) * 100%); min-width: 3px; background: var(--signal); transition: width var(--dur-med) var(--ease-out); }
    .sl-flag { position: absolute; left: calc(var(--w, 0) * 100%); bottom: 0; height: 100%; border-left: 2px solid var(--ink); padding: 0 0 0 .5rem; font: 700 .875rem/1 var(--mono); white-space: nowrap; transition: left var(--dur-med) var(--ease-out); }
    .sl-flag b { position: relative; top: -.1rem; background: var(--bd); padding-right: .25rem; font-weight: 700; }
    .sl-labels { display: flex; justify-content: space-between; margin: .35rem 0 0; font: 400 .6875rem/1 var(--mono); color: var(--ink-2); }
    .sl-brace { margin: .1rem 0 1rem calc(var(--w, 0) * 100%); text-align: center; font: 400 .9375rem/1.3 var(--mono); color: var(--ink); transition: margin var(--dur-med) var(--ease-out); }
    .sl-brace svg { display: block; width: 100%; height: .9rem; fill: none; stroke: var(--ink); stroke-width: 2; vector-effect: non-scaling-stroke; stroke-linecap: round; } .sl-brace path { vector-effect: non-scaling-stroke; }
    .sl-ci { position: absolute; left: calc(var(--w) * 100%); bottom: 0; height: 100%; border-left: 2px dashed var(--ink); opacity: .55; }
    .sl-set { margin: 0 0 2.5rem; padding-bottom: 1.25rem; border-bottom: 1px solid var(--ink); display: grid; gap: .75rem; max-width: 52rem; }
    .sl-pick { display: flex; flex-wrap: wrap; gap: .5rem; }
    .sl-chip { min-height: 2.75rem; padding: 0 1rem; background: transparent; color: var(--ink); border: 1.5px solid var(--ink); border-radius: 0; font: 400 .875rem/1 var(--mono); cursor: pointer; transition: background-color var(--dur-fade) var(--ease-out); }
    .sl-chip:hover { background: var(--panel); }
    .sl-chip[aria-pressed='true'] { background: var(--ink); color: var(--bd); }
    .sl-every { display: flex; align-items: center; flex-wrap: wrap; gap: .6rem; min-height: 2.75rem; font: 400 1rem/1.4 var(--font); }
    .sl-every input { width: 1.25rem; height: 1.25rem; accent-color: var(--ink); }
    .sl-off, .sl-hint { color: var(--ink-2); }
    .sl-note { margin: 0; min-height: 1.5rem; color: var(--ink-2); font-size: .9375rem; }
    @media (prefers-reduced-motion: reduce) { .sl-core, .sl-flag, .sl-chip, .sl-brace { transition: none; } }
  `],
})
export class SlimHero {
  protected readonly scenarios = SCENARIOS;
  protected readonly goalLabels = GOAL_LABELS;
  protected readonly ci = share(GUARD_US, GOAL_US);
  protected readonly route = signal<Route>('authenticated');
  protected readonly every = signal(false);
  protected readonly jwt = computed(() => isJwt(this.route()));
  protected readonly l = computed(() => latency(this.route(), this.every()));
  protected readonly goal = computed(() => share(this.l().p95, GOAL_US));
  protected readonly left = computed(() => GOAL_US - this.l().p95);
  protected readonly fmt = fmt;

  protected short(id: Route): string {
    return id === 'public' ? 'public route' : id === 'authenticated' ? 'authenticated' : `JWT ${id === 'eddsa' ? 'EdDSA' : id.toUpperCase()}`;
  }

  protected tail(): string {
    return this.jwt() && this.every() ? 'The signature check is the cost here, not the core.' : this.jwt() ? 'A token that verified is remembered for 30 seconds: this costs the same as no authentication.' : '';
  }

  protected readonly summary = computed(() =>
    `${this.short(this.route())}${this.jwt() && this.every() ? ', signature verified on every request' : ''}: ${fmt(this.l().p95)} microseconds at p95, ${below(this.l().p95)} times below the 1 millisecond goal.`);
}
