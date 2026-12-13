import { Component, DestroyRef, ElementRef, afterNextRender, computed, inject, input, signal } from '@angular/core';
import { EXTRA } from '../content/extra';
import { FACT_BY_ID, FACTS, period, tagLabel, type ItemId, type SiteContent } from '../content/model';
import { anchorHref, inPageClick } from '../core/nav';
import { buildLinks, buildPipeline, type StageId } from '../graph/pipeline';

const STAGES = buildPipeline(FACTS.filter((f) => f.kind === 'job').map((f) => ({ id: f.id as ItemId, start: f.start!, end: f.end!, main: f.main })));
const JOBS = STAGES.flatMap((s) => s.jobs);
const LATEST = JOBS.find((j) => j.status === 'running')!.id;
const SPAN = `${STAGES[0]!.from}–${STAGES[STAGES.length - 1]!.to}`;
/** What a phase of the career is called in a pipeline (the same in both languages: it is the jargon of the picture). */
const CI: Record<StageId, string> = { support: 'setup', qa: 'test', dev: 'build', lead: 'deploy' };
/** The job that waits after the last stage is the reader's to start. */
const NEXT = 'next';
type JobId = ItemId | typeof NEXT;
const LINKS: { from: JobId; to: JobId }[] = [...buildLinks(STAGES), { from: LATEST, to: NEXT }];
/** The index of the stage a job is in (the next job is in the one after the last). */
const STAGE_OF = new Map<JobId, number>([...STAGES.flatMap((s, i) => s.jobs.map((j): [JobId, number] => [j.id, i])), [NEXT, STAGES.length]]);

interface Wire { key: string; d: string; from: JobId; to: JobId; s: number }

/**
 * The roles as the run of a pipeline, drawn the way GitLab draws one: the header of the pipeline (its status, the branch), a card for each stage
 * (setup, test, build, deploy: the phases of the career) with a row for each job (a status mark, its name, a line under it), and smooth curves between the jobs
 * that depend on one another. Pointing at a job fades the rest and lights its curves, as GitLab does. It runs when it is shown: stage after stage the jobs turn
 * (blue), then pass (green), and the curves grow into the next stage; the latest role goes on running. A part-time role is a parallel job (a bar on its edge).
 * After the last stage waits one for a hand: the next job, which is the reader's to start (it leads to Contact).
 * The log of the chosen job lies underneath (what the card of the role holds in the git log), its lines coming in one after another.
 * A job is a button (the arrow keys move between them); the chosen one is the current one; the log is a region that follows it.
 */
@Component({
  selector: 'app-pipeline',
  template: `
    <div class="phead">
      <span class="badge"><svg class="mark" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true" focusable="false"><circle class="ring" cx="12" cy="12" r="10" /><g class="st live"><path class="spin" d="M12 2a10 10 0 0 1 10 10" /></g></svg>{{ x().running }}</span>
      <b class="mono">Pipeline</b>
      <span class="mono dim">{{ span }}</span>
      <span class="chip mono"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true" focusable="false"><circle cx="6" cy="5" r="2.2" /><circle cx="6" cy="19" r="2.2" /><circle cx="18" cy="8" r="2.2" /><path d="M6 7.2v9.6M18 10.2c0 4-6 3-11 7" /></svg>main</span>
      <span class="mono dim">{{ summary() }}</span>
    </div>
    <!-- eslint-disable-next-line @angular-eslint/template/interactive-supports-focus -- one delegated keydown handler for the jobs inside (arrow keys); the group itself is not an interactive element -->
    <div class="stages" [class.hot]="hot() !== null" (keydown)="onKey($event)">
      <svg class="wires" aria-hidden="true" focusable="false">
        @for (w of wires(); track w.key) {
          <path [attr.d]="w.d" pathLength="1" [style.--s]="w.s" [class.idle]="w.to === next" [class.lit]="hot() === w.from || hot() === w.to" [class.dim]="hot() !== null && hot() !== w.from && hot() !== w.to" />
        }
      </svg>
      @for (s of stages; track s.id; let si = $index) {
        <section class="stage" [style.--s]="si" [attr.aria-label]="x().stages[s.id]">
          <h3 class="sh">
            <svg class="mark" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
              @if (s.id === 'lead') { <circle class="ring" cx="12" cy="12" r="10" /><g class="st live"><circle class="halo" cx="12" cy="12" r="12" /><path class="spin" d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" /></g> } @else { <g class="st dn"><circle class="core" cx="12" cy="12" r="10" /><path class="tick" d="M8.5 12.5l2.5 2.5 4.5-5" pathLength="1" /></g> }
            </svg>
            <b class="mono">{{ ci[s.id] }}</b><small>{{ x().stages[s.id] }}</small>
          </h3>
          <ul>
            @for (j of s.jobs; track j.id; let ji = $index) {
              <li [id]="'pipe-job-' + j.id" tabindex="-1" [style.--j]="ji">
                <button type="button" class="job" [class.side]="!j.main" [class.running]="j.status === 'running'" [class.dim]="faded(j.id)" [attr.data-job]="j.id" [attr.aria-current]="picked() === j.id ? 'true' : null" aria-controls="pipe-log"
                  (click)="pick(j.id)" (pointerenter)="aim($event, j.id)" (pointerleave)="aim($event, null)" (focus)="hot.set(j.id)" (blur)="hot.set(null)">
                  <svg class="mark" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
                    @if (j.status === 'running') { <circle class="ring" cx="12" cy="12" r="10" /><g class="st live"><circle class="halo" cx="12" cy="12" r="12" /><path class="spin" d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" /></g> } @else {
                      <g class="st fl"><path class="spin" d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" /></g>
                      <g class="st dn"><circle class="core" cx="12" cy="12" r="10" /><path class="tick" d="M8.5 12.5l2.5 2.5 4.5-5" pathLength="1" /></g>
                    }
                  </svg>
                  <span class="jt">
                    <b>{{ c().items[j.id].title }}</b>
                    <span class="org">{{ c().items[j.id].org }}</span>
                    <span class="per mono">{{ per(j.id) }}@if (!j.main) { · <span aria-hidden="true">∥ </span>{{ x().partTime }} }</span>
                  </span>
                  <span class="sr-only"> · {{ j.status === 'running' ? x().running : x().passed }}</span>
                </button>
              </li>
            }
          </ul>
        </section>
      }
      <!-- after the last stage, one that waits for a hand: the next job is the reader's to start -->
      <section class="stage next" [style.--s]="stages.length">
        <h3 class="sh"><b class="mono">next</b><small>{{ x().nextStage }}</small></h3>
        <ul>
          <li>
            <a class="job manual" data-job="next" [class.dim]="faded('next')" [attr.href]="contactHref()" (click)="toContact($event)" (pointerenter)="aim($event, 'next')" (pointerleave)="aim($event, null)" (focus)="hot.set('next')" (blur)="hot.set(null)">
              <svg class="mark" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle class="ring" cx="12" cy="12" r="10" /><path d="M10 8.5l5 3.5-5 3.5z" fill="currentColor" stroke="currentColor" /></svg>
              <span class="jt"><b>{{ x().nextTitle }}</b><span class="org">{{ x().nextHow }}</span></span>
            </a>
          </li>
        </ul>
      </section>
    </div>
    <section class="joblog" id="pipe-log" role="region" [attr.aria-label]="x().jobLog">
      <p class="sr-only" role="status">{{ c().items[picked()].title }}, {{ c().items[picked()].org }}</p>
      @for (id of [picked()]; track id) {
        <p class="cmd mono" aria-hidden="true">$ cat {{ id }}.log</p>
        <h3>{{ c().items[id].title }} <span class="org">· {{ c().items[id].org }}</span> <small class="mono">{{ per(id) }}</small></h3>
        <ul class="pts">@for (p of c().items[id].points; track $index) { <li [style.--i]="$index"><span class="n mono" aria-hidden="true"></span><span>{{ p }}</span></li> }</ul>
        @if (keywords().length) {
          <p class="tags"><span class="sr-only">{{ c().ui.tags }}: </span>@for (k of keywords(); track k) { <span>{{ tag(k) }}</span> }</p>
        }
        <p class="end mono" [class.run]="id === latest">{{ id === latest ? x().jobRunning : x().jobDone }}</p>
      }
    </section>
  `,
  styles: [`
    :host { display: block; margin-top: 0.5rem; --wire-idle: color-mix(in srgb, var(--fg-2) 45%, transparent); --wire-done: color-mix(in srgb, var(--accent) 80%, transparent); --wire-hot: var(--lane-1); }
    /* the header of the pipeline: its status, what it is, the branch */
    .phead { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem 0.75rem; margin-bottom: 1rem; padding: 0.625rem 0.875rem; border: 1px solid var(--line); border-radius: var(--r-ctl); corner-shape: squircle; background: color-mix(in srgb, var(--bg-2) 70%, transparent); font-size: var(--t-footnote); }
    .dim { color: var(--fg-2); }
    .badge { display: inline-flex; align-items: center; gap: 0.375rem; padding: 0.125rem 0.625rem 0.125rem 0.375rem; border-radius: 999px; background: color-mix(in srgb, var(--lane-1) 14%, transparent); color: var(--fg); font: 600 var(--t-footnote) / 1.4 var(--mono); }
    .chip { display: inline-flex; align-items: center; gap: 0.25rem; padding: 0.125rem 0.5rem; border-radius: var(--r-pop); background: var(--tint-hover); }

    .stages { position: relative; display: grid; gap: 1.75rem; }
    /* the curves between the jobs lie under the cards, and are drawn from the places of the rows (a script measures them) */
    .wires { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; pointer-events: none; display: none; }
    .wires path { fill: none; stroke: var(--wire-done); stroke-width: 2; transition: opacity var(--dur-fade) var(--ease-out), stroke var(--dur-fade) var(--ease-out); }
    .wires path.idle { stroke: var(--wire-idle); }
    .wires path.lit { stroke: var(--wire-hot); stroke-width: 2.5; }
    .wires path.dim { opacity: 0.2; }

    /* a stage is a card, as in GitLab: its status and name in a head, and a row for each job */
    .stage { position: relative; z-index: 1; min-width: 0; align-self: start; padding: 0.375rem; border: 1px solid var(--line); border-radius: var(--r-ctl); corner-shape: squircle; background: color-mix(in srgb, var(--bg-2) 88%, transparent); }
    .stage.next { border-style: dashed; background: none; }
    .sh { display: grid; grid-template-columns: auto 1fr; align-items: center; gap: 0 0.5rem; padding: 0.5rem 0.5rem 0.625rem; margin-bottom: 0.25rem; border-bottom: 1px solid var(--line); font-size: var(--t-subhead); }
    .sh small { grid-column: 2; color: var(--fg-2); font-size: var(--t-footnote); font-weight: 500; }
    .sh .mark { grid-row: 1 / 3; }
    .next .sh { grid-template-columns: 1fr; }
    .stage ul { display: grid; gap: 0.125rem; }
    .stage li { outline: none; }
    /* narrower than 1000px the cards lie one under the other, with a short line in the gap */
    .stage:not(:last-child)::after { content: ''; position: absolute; left: 50%; top: 100%; width: 2px; height: 1.75rem; translate: -1px 0; background: var(--wire-done); }
    .stage.next::after { display: none; }
    .stage:nth-last-child(2)::after { background: var(--wire-idle); }

    .job {
      position: relative; display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: start; gap: 0.5rem; width: 100%; padding: 0.4375rem 0.4375rem; text-align: left; cursor: pointer; color: var(--fg); text-decoration: none;
      border: 0; border-radius: var(--r-pop); background: none;
      transition: background-color var(--dur-fade) var(--ease-out), box-shadow var(--dur-fade) var(--ease-out), opacity var(--dur-fade) var(--ease-out), scale var(--dur-short) var(--ease-spring);
    }
    @media (hover: hover) { .job:hover { background: var(--tint-hover); } }
    .job:active { background: var(--tint-press); scale: var(--press-scale); transition-duration: var(--dur-tap); transition-timing-function: var(--ease-out); }
    .job[aria-current] { box-shadow: inset 0 0 0 2px var(--accent); }
    .job:focus-visible { outline: 2px solid var(--accent); outline-offset: -2px; }
    .job.dim { opacity: 0.4; }
    /* a parallel job (a part-time role): a bar down its edge */
    .job.side::before { content: ''; position: absolute; left: 0; top: 0.5rem; bottom: 0.5rem; width: 3px; border-radius: 2px; background: var(--lane-1); }
    /* a job that waits for a hand: quiet, with a play mark */
    .job.manual .mark { color: var(--fg-2); }
    @media (hover: hover) { .job.manual:hover .mark { color: var(--accent); } }
    .jt { display: grid; min-width: 0; gap: 0.0625rem; line-height: 1.3; }
    .jt b { font-size: 0.875rem; overflow-wrap: anywhere; }
    .org { color: var(--fg-2); font-size: 0.75rem; overflow-wrap: anywhere; }
    .per { color: var(--fg-2); font-size: 0.6875rem; font-variant-numeric: tabular-nums; }

    /* the status marks: a grey ring is always under them; a job in the middle of its run shows blue, a job that has passed shows green (a light disc with a solid one in it, as in GitLab) */
    .mark { flex: none; margin-top: 1px; }
    .ring { stroke: var(--fg-2); opacity: 0.45; }
    .st { opacity: 0; }
    .st.dn { opacity: 1; color: var(--accent); }
    .st.live { opacity: 1; color: var(--lane-1); }
    .st.fl { color: var(--lane-1); }
    .halo { fill: currentColor; stroke: none; opacity: 0.2; }
    .core { fill: currentColor; stroke: none; }
    .tick { stroke: var(--accent-fg); }
    .spin { transform-origin: 12px 12px; }

    .joblog { margin-top: 1.75rem; padding: 1rem 1.25rem; border: 1px solid var(--line); border-radius: var(--r-ctl); corner-shape: squircle; background: color-mix(in srgb, var(--bg-2) 72%, transparent); scroll-margin-top: calc(var(--bar-h) + 1rem); }
    .cmd { color: var(--fg-2); font-size: var(--t-footnote); margin-bottom: 0.5rem; }
    .joblog h3 { font-size: var(--t-body); }
    .joblog h3 small { margin-inline-start: 0.5rem; font-size: var(--t-footnote); color: var(--fg-2); font-weight: 500; }
    /* the lines of a log: numbered, and (when the log is chosen) coming in one after another */
    .pts { list-style: none; padding: 0; margin: 0.75rem 0; display: grid; gap: 0.75rem; counter-reset: line; }
    .pts li { display: grid; grid-template-columns: 1.75rem minmax(0, 1fr); gap: 0.5rem; }
    .pts .n { color: var(--fg-2); font-size: var(--t-footnote); line-height: 1.7; text-align: right; user-select: none; }
    .pts .n::before { counter-increment: line; content: counter(line); }
    .tags { padding-bottom: 0.25rem; }
    .end { margin-top: 0.5rem; color: var(--accent); font-size: var(--t-footnote); }
    .end::before { content: '✓ '; }
    .end.run::before { content: '● '; }
    .end.run { color: var(--fg-2); }

    /* from 1000px the cards are columns, and the curves between the jobs are drawn */
    @media (min-width: 1000px) {
      .stages { grid-template-columns: repeat(4, minmax(0, 1fr)) minmax(0, 0.8fr); gap: 2.5rem; }
      .wires { display: block; }
      .stage::after { display: none; }
    }

    /*
     * The run, when the pipeline is shown (never under reduced motion, which shows the end of it): stage after stage, one step (--dur-long) each, the jobs
     * of a stage turn blue and then pass; the curves into the next stage grow when the one before has passed. The latest job does not pass: it goes on running.
     */
    @media (prefers-reduced-motion: no-preference) {
      .st.fl { animation: pipe-flash var(--dur-long) linear both; animation-delay: calc(var(--s) * var(--dur-long)); }
      .st.dn, .st.live { animation: pipe-appear var(--dur-short) var(--ease-out) backwards; animation-delay: calc((var(--s) + 1) * var(--dur-long)); }
      .st.live { animation-delay: calc(var(--s) * var(--dur-long)); }
      .st.dn .tick { stroke-dasharray: 1; animation: pipe-tick var(--dur-med) var(--ease-out) backwards; animation-delay: calc((var(--s) + 1) * var(--dur-long)); }
      .spin { animation: pipe-spin 1.1s linear 8; animation-delay: calc(var(--s) * var(--dur-long)); }
      .phead .spin { animation-delay: 0s; }
      .wires path { stroke-dasharray: 1; animation: pipe-draw var(--dur-med) var(--ease-out) backwards; animation-delay: calc((var(--s) + 1) * var(--dur-long)); }
      .pts li { animation: pipe-line var(--dur-med) var(--ease-out) both; animation-delay: calc(var(--i) * var(--dur-tap) / 2); }
    }
    @keyframes pipe-flash { 0% { opacity: 0; } 8%, 92% { opacity: 1; } 100% { opacity: 0; } }
    @keyframes pipe-appear { from { opacity: 0; } }
    @keyframes pipe-tick { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
    @keyframes pipe-draw { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
    @keyframes pipe-spin { to { rotate: 360deg; } }
    @keyframes pipe-line { from { opacity: 0; translate: 0 4px; } }
    @media (prefers-reduced-motion: reduce) { .job:active { scale: none; } }
  `],
})
export class Pipeline {
  readonly c = input.required<SiteContent>();
  protected readonly stages = STAGES;
  protected readonly ci = CI;
  protected readonly span = SPAN;
  protected readonly latest = LATEST;
  protected readonly next = NEXT;
  /** The log under the pipeline is the latest job's to begin with: a page that opens on a log, not on an empty box. */
  protected readonly picked = signal<ItemId>(LATEST);
  /** The job that is pointed at (or has the focus): the rest of the picture steps back. */
  protected readonly hot = signal<JobId | null>(null);
  protected readonly wires = signal<Wire[]>([]);
  protected readonly x = computed(() => EXTRA[this.c().lang]);
  protected readonly summary = computed(() => this.x().pipeSummary.replace('{stages}', String(STAGES.length)).replace('{jobs}', String(JOBS.length)));
  protected readonly keywords = computed(() => FACT_BY_ID[this.picked()].keywords);
  protected readonly contactHref = computed(() => anchorHref(this.c().lang, 'contact'));
  /** The jobs that are linked to the one pointed at (and it itself). */
  private readonly related = computed(() => {
    const h = this.hot();
    return new Set<JobId>(h === null ? [] : [h, ...LINKS.filter((l) => l.from === h || l.to === h).flatMap((l) => [l.from, l.to])]);
  });
  /** The years of a role as the CV gives them (not a length worked out from them: they are whole years). */
  protected per = (id: ItemId): string => period(FACT_BY_ID[id]);
  protected tag = (k: string): string => tagLabel(k, this.c().lang);
  protected faded = (id: JobId): boolean => this.hot() !== null && !this.related().has(id);

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  constructor() {
    const destroy = inject(DestroyRef);
    afterNextRender(() => {
      // a jump to a role from a search result or a link, while the roles are a pipeline, chooses its job (core/nav.ts)
      const take = (e: Event): void => {
        const id = (e as CustomEvent<string>).detail as ItemId;
        if (id in FACT_BY_ID) this.picked.set(id);
      };
      document.addEventListener('cv:pipe-pick', take);
      destroy.onDestroy(() => document.removeEventListener('cv:pipe-pick', take));
      // the curves are drawn from where the rows are: again when the pipeline is shown, resized, or its text changes
      const box = this.host.nativeElement.querySelector<HTMLElement>('.stages');
      if (!box) return;
      const ro = new ResizeObserver(() => this.draw(box));
      ro.observe(box);
      box.querySelectorAll('.stage').forEach((s) => ro.observe(s));
      destroy.onDestroy(() => ro.disconnect());
      void document.fonts?.ready.then(() => this.draw(box));
    });
  }

  /** The curves: from the right edge of the card of a job, at the height of its row, to the left edge of the card of the job it leads to. */
  private draw(box: HTMLElement): void {
    const b = box.getBoundingClientRect();
    if (!b.width || !matchMedia('(min-width: 1000px)').matches) return;
    const at = (id: JobId): { card: DOMRect; row: DOMRect } | null => {
      const job = box.querySelector<HTMLElement>(`[data-job="${id}"]`);
      const card = job?.closest('.stage');
      return job && card ? { card: card.getBoundingClientRect(), row: job.getBoundingClientRect() } : null;
    };
    this.wires.set(
      LINKS.flatMap((l): Wire[] => {
        const a = at(l.from);
        const z = at(l.to);
        if (!a || !z) return [];
        const x1 = a.card.right - b.left;
        const y1 = a.row.top + a.row.height / 2 - b.top;
        const x2 = z.card.left - b.left;
        const y2 = z.row.top + z.row.height / 2 - b.top;
        const m = (x1 + x2) / 2;
        return [{ key: `${l.from}>${l.to}`, d: `M${x1} ${y1}C${m} ${y1} ${m} ${y2} ${x2} ${y2}`, from: l.from, to: l.to, s: STAGE_OF.get(l.from)! }];
      }),
    );
  }

  /** The pointer (a mouse, not a finger that has touched and gone) is over a job, or has left it. */
  protected aim(e: PointerEvent, id: JobId | null): void {
    if (e.pointerType === 'mouse') this.hot.set(id);
  }

  /** A job is chosen: its log follows. Under 1000px the log lies far below the jobs, so it is brought into view. */
  protected pick(id: ItemId): void {
    this.picked.set(id);
    if (matchMedia('(min-width: 1000px)').matches) return;
    requestAnimationFrame(() => this.host.nativeElement.querySelector('#pipe-log')?.scrollIntoView({ block: 'nearest' }));
  }

  protected toContact(e: Event): void {
    inPageClick(e, 'contact');
  }

  /** Arrow keys move between the jobs as the picture lies: left and right to the neighbouring stage (the same row, or the last one it has), up and down within the stage; Home and End to the first and the last job. */
  protected onKey(e: KeyboardEvent): void {
    if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
    const cols = [...this.host.nativeElement.querySelectorAll('.stage')].map((s) => [...s.querySelectorAll<HTMLElement>('.job')]);
    const ci = cols.findIndex((col) => col.includes(e.target as HTMLElement));
    if (ci < 0) return;
    const ri = cols[ci]!.indexOf(e.target as HTMLElement);
    const at = (c: number, r: number): HTMLElement | undefined => {
      const col = cols[Math.min(Math.max(c, 0), cols.length - 1)]!;
      return col[Math.min(Math.max(r, 0), col.length - 1)];
    };
    const next = { ArrowRight: at(ci + 1, ri), ArrowLeft: at(ci - 1, ri), ArrowDown: at(ci, ri + 1), ArrowUp: at(ci, ri - 1), Home: at(0, 0), End: at(cols.length - 1, 0) }[e.key as 'Home'];
    if (!next) return;
    e.preventDefault();
    next.focus();
  }
}
