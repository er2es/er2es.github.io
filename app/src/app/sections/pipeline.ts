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
 * Under it is the page of the chosen job, again as in GitLab: the log (a dark terminal: what the runner writes, and as the output of the script what the card of
 * the role holds in the git log), and beside it the facts of the job (how long, the stage, the runner, the tags). "Retry" plays the run again.
 * A job is a button (the arrow keys move between them); the chosen one is the current one; the log is a region that follows it.
 */
@Component({
  selector: 'app-pipeline',
  template: `
    <header class="phead">
      <p class="ptitle">{{ x().pipeTitle }}</p>
      <button type="button" class="again" (click)="again()"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M20 11a8 8 0 1 0-2.3 6.3M20 4v7h-7" /></svg>{{ x().pipeRetry }}</button>
      <p class="pmeta">
        <span class="badge"><svg class="mark" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke-width="2.4" stroke-linecap="round" aria-hidden="true" focusable="false"><circle class="ring" cx="12" cy="12" r="10" /><g class="st live"><path class="spin" d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" /></g></svg>{{ x().running }}</span>
        <span>{{ by() }}</span>
        <span class="branch mono"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true" focusable="false"><circle cx="6" cy="5" r="2.2" /><circle cx="6" cy="19" r="2.2" /><circle cx="18" cy="8" r="2.2" /><path d="M6 7.2v9.6M18 10.2c0 4-6 3-11 7" /></svg>main</span>
        <span class="latest">latest</span>
        <span class="fact"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true" focusable="false"><circle cx="5" cy="12" r="3" /><circle cx="19" cy="12" r="3" /><path d="M8 12h8" /></svg>{{ summary() }}</span>
        <span class="fact"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>{{ span }}</span>
      </p>
    </header>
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
                    <span class="per mono"><span>{{ per(j.id) }}</span>@if (!j.main) { <span><span aria-hidden="true">∥ </span>{{ x().partTime }}</span> }</span>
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
        <header class="jh">
          <span class="badge" [class.ok]="id !== latest"><svg class="mark" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">@if (id === latest) { <circle class="ring" cx="12" cy="12" r="10" /><g class="st live"><path class="spin" d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" /></g> } @else { <g class="st dn"><circle class="core" cx="12" cy="12" r="10" /><path class="tick" d="M8.5 12.5l2.5 2.5 4.5-5" pathLength="1" /></g> }</svg>{{ id === latest ? x().running : x().passed }}</span>
          <h3>{{ c().items[id].title }} <span class="org">· {{ c().items[id].org }}</span></h3>
        </header>
        <div class="jcols">
          <!-- the lines a runner writes round the script are part of the picture: only what the script itself says (the points of the role) is read out -->
          <div class="term mono">
            <p class="ln" aria-hidden="true" lang="en"><span>Running with gitlab-runner</span></p>
            <p class="ln sec" aria-hidden="true" lang="en"><span>Preparing the "{{ ci[stage().id] }}" environment</span></p>
            <p class="ln cmd" aria-hidden="true" lang="en"><span>$ git switch {{ fact().main ? 'main' : '--create part-time' }}</span></p>
            <p class="ln sec" aria-hidden="true" lang="en"><span>Executing "step_script" stage of the job script</span></p>
            <p class="ln cmd" aria-hidden="true" lang="en"><span>$ ./{{ id }}.sh</span></p>
            <ul>@for (p of c().items[id].points; track $index) { <li class="ln" [style.--i]="$index"><span>{{ p }}</span></li> }</ul>
            @if (id === latest) {
              <p class="ln" aria-hidden="true"><i class="caret"></i></p>
            } @else {
              @if (fact().keywords.length) {
                <p class="ln sec" aria-hidden="true" lang="en"><span>Uploading artifacts for successful job</span></p>
                <p class="ln" aria-hidden="true" lang="en"><span>skills/: found {{ fact().keywords.length }} matching artifact files</span></p>
              }
              <p class="ln end" aria-hidden="true" lang="en"><span>Job succeeded</span></p>
            }
          </div>
          <dl class="facts">
            <div><dt>{{ x().jobTime }}</dt><dd>{{ per(id) }}</dd></div>
            <div><dt>Stage</dt><dd><span class="mono">{{ ci[stage().id] }}</span> · {{ x().stages[stage().id] }}</dd></div>
            <div><dt>Runner</dt><dd>{{ c().items[id].org }}</dd></div>
            @if (fact().keywords.length) {
              <div><dt>{{ c().ui.tags }}</dt><dd class="tags">@for (k of fact().keywords; track k) { <span>{{ tag(k) }}</span> }</dd></div>
            }
          </dl>
        </div>
      }
    </section>
  `,
  styles: [`
    :host { display: block; margin-top: 0.5rem; --wire-idle: color-mix(in srgb, var(--fg-2) 45%, transparent); --wire-done: color-mix(in srgb, var(--accent) 80%, transparent); --wire-hot: var(--lane-1); }
    /* the header of the pipeline, as GitLab has it: the title of the commit, then who started it, the branch, how many jobs, how long */
    .phead { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 0.5rem 1rem; margin-bottom: 1.25rem; padding: 0.875rem 1rem; border: 1px solid var(--line); border-radius: var(--r-ctl); corner-shape: squircle; background: color-mix(in srgb, var(--bg-2) 70%, transparent); }
    .ptitle { font-weight: 600; overflow-wrap: anywhere; }
    .pmeta { grid-column: 1 / -1; display: flex; flex-wrap: wrap; align-items: center; gap: 0.375rem 0.75rem; color: var(--fg-2); font-size: var(--t-footnote); }
    .badge { display: inline-flex; flex: none; align-items: center; gap: 0.375rem; padding: 0.125rem 0.625rem 0.125rem 0.375rem; border-radius: 999px; background: color-mix(in srgb, var(--lane-1) 14%, transparent); color: var(--fg); font: 600 var(--t-footnote) / 1.4 var(--font); }
    .badge.ok { background: var(--tint-accent); }
    .badge .mark { margin: 0; }
    .branch, .fact { display: inline-flex; align-items: center; gap: 0.25rem; }
    .branch { padding: 0.125rem 0.5rem; border-radius: 6px; background: var(--tint-hover); color: var(--fg); }
    .latest { padding: 0 0.5rem; border: 1px solid var(--accent); border-radius: 999px; color: var(--accent); font-weight: 600; }
    .again { display: none; align-items: center; gap: 0.375rem; min-height: 32px; padding: 0 0.75rem; border: 1px solid var(--line); border-radius: var(--r-pop); background: none; color: var(--fg); font: 600 var(--t-footnote) / 1 var(--font); cursor: pointer; transition: background-color var(--dur-fade) var(--ease-out); }
    @media (hover: hover) { .again:hover { background: var(--tint-hover); } }
    .again:active { background: var(--tint-press); }
    .again:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }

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
      position: relative; display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: start; gap: 0.5rem; width: 100%; padding: 0.4375rem 0.4375rem; font: inherit; text-align: left; cursor: pointer; color: var(--fg); text-decoration: none;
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
    .per { display: flex; flex-wrap: wrap; gap: 0 0.625rem; color: var(--fg-2); font-size: 0.6875rem; font-variant-numeric: tabular-nums; }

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

    /* the page of the chosen job: its status and name, the log, and the facts beside it */
    .joblog { margin-top: 1.75rem; scroll-margin-top: calc(var(--bar-h) + 1rem); }
    .jh { display: flex; flex-wrap: wrap; align-items: center; gap: 0.375rem 0.75rem; margin-bottom: 0.75rem; }
    .jh h3 { font-size: var(--t-body); }
    .jh .org { font-size: var(--t-footnote); }
    .jcols { display: grid; gap: 1.25rem; }
    /* the log is a dark terminal in both themes, as it is in GitLab */
    .term { padding: 0.75rem 1rem 0.75rem 0; border-radius: var(--r-ctl); corner-shape: squircle; background: #18171d; box-shadow: 0 0 0 1px var(--line); color: #ececef; font-size: 0.8125rem; font-weight: 400; line-height: 1.65; counter-reset: line; }
    @media (max-width: 599px) { .term .ln { grid-template-columns: 2rem minmax(0, 1fr); gap: 0.5rem; } }
    .term ul { list-style: none; margin: 0; padding: 0; }
    .ln { display: grid; grid-template-columns: 3rem minmax(0, 1fr); gap: 0.75rem; margin: 0; }
    .ln::before { counter-increment: line; content: counter(line); color: #b3b2b8; text-align: right; user-select: none; }
    .ln > span { overflow-wrap: anywhere; }
    .ln.sec { color: #8fd3f4; font-weight: 600; }
    .ln.cmd, .ln.end { color: #91d4a8; font-weight: 600; }
    .caret { width: 0.55em; height: 1.1em; align-self: center; background: #ececef; }
    .facts { display: grid; align-content: start; gap: 0.75rem; margin: 0; font-size: var(--t-footnote); }
    .facts div { display: grid; grid-template-columns: 6rem minmax(0, 1fr); gap: 0.25rem 0.5rem; }
    .facts dt { color: var(--fg-2); }
    .facts dd { margin: 0; font-weight: 600; }

    /* from 1000px the cards are columns, and the curves between the jobs are drawn */
    @media (min-width: 1000px) {
      .stages { grid-template-columns: repeat(4, minmax(0, 1fr)) minmax(0, 0.8fr); gap: 2.5rem; }
      .wires { display: block; }
      .stage::after { display: none; }
      .jcols { grid-template-columns: minmax(0, 1fr) 17rem; }
      .facts div:has(.tags) { grid-template-columns: minmax(0, 1fr); }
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
      .term li { animation: pipe-line var(--dur-med) var(--ease-out) both; animation-delay: calc(var(--i) * var(--dur-tap) / 2); }
      .caret { animation: pipe-caret 1.1s step-end 12; }
      .again { display: inline-flex; } /* there is nothing to run again where nothing moves */
      :host(.still) * { animation: none !important; } /* for a moment, so that the run begins again (again()) */
    }
    @keyframes pipe-flash { 0% { opacity: 0; } 8%, 92% { opacity: 1; } 100% { opacity: 0; } }
    @keyframes pipe-appear { from { opacity: 0; } }
    @keyframes pipe-tick { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
    @keyframes pipe-draw { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
    @keyframes pipe-spin { to { rotate: 360deg; } }
    @keyframes pipe-caret { 50% { opacity: 0; } }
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
  protected readonly by = computed(() => this.x().pipeBy.replace('{year}', String(STAGES[0]!.from)));
  /** The chosen job: its facts, and the stage it is in. */
  protected readonly fact = computed(() => FACT_BY_ID[this.picked()]);
  protected readonly stage = computed(() => STAGES[STAGE_OF.get(this.picked())!]!);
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

  /** Retry: the run is played from its beginning (its animations are taken away and given back). */
  protected again(): void {
    const el = this.host.nativeElement;
    el.classList.add('still');
    void el.offsetWidth;
    el.classList.remove('still');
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
