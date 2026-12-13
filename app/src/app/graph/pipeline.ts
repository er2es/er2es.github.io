export type StageId = 'support' | 'qa' | 'dev' | 'lead';

/** The phases of the career, each from the year it begins: a job belongs to the phase that was going on when it started. */
const PHASES: readonly { id: StageId; from: number }[] = [
  { id: 'support', from: 2008 },
  { id: 'qa', from: 2011 },
  { id: 'dev', from: 2016 },
  { id: 'lead', from: 2021 },
];

export interface PipeInput<Id extends string = string> { id: Id; start: number; end: number; main: boolean }
export interface PipeJob<Id extends string = string> { id: Id; years: number; main: boolean; status: 'passed' | 'running' }
export interface Stage<Id extends string = string> { id: StageId; from: number; to: number; jobs: PipeJob<Id>[] }

/**
 * The jobs as the stages of a pipeline, oldest first: every job has passed except the latest full-time one, which is still running.
 * A part-time job sits in the stage it began in, beside the main one (a parallel job).
 */
export function buildPipeline<Id extends string>(jobs: readonly PipeInput<Id>[]): Stage<Id>[] {
  const latest = jobs.filter((j) => j.main).reduce((a, b) => (b.start > a.start ? b : a)).id;
  return PHASES.map((p, i) => {
    const next = PHASES[i + 1]?.from ?? Infinity;
    const own = jobs.filter((j) => j.start >= p.from && j.start < next).sort((a, b) => a.start - b.start);
    return {
      id: p.id,
      from: Math.min(...own.map((j) => j.start)),
      to: Math.max(...own.map((j) => j.end)),
      jobs: own.map((j): PipeJob<Id> => ({ id: j.id, years: Math.max(1, j.end - j.start), main: j.main, status: j.id === latest ? 'running' : 'passed' })),
    };
  }).filter((s) => s.jobs.length > 0);
}

export interface Link<Id extends string = string> { from: Id; to: Id }

/**
 * What flows into what, between neighbouring stages (the dependencies GitLab draws): the last main job of a stage leads to every job of the next stage,
 * and a part-time job of a stage joins the first job of the next (a parallel job that ends there).
 */
export function buildLinks<Id extends string>(stages: readonly Stage<Id>[]): Link<Id>[] {
  const links: Link<Id>[] = [];
  stages.slice(0, -1).forEach((s, i) => {
    const next = stages[i + 1]!;
    const last = s.jobs.filter((j) => j.main).pop();
    if (last) for (const t of next.jobs) links.push({ from: last.id, to: t.id });
    for (const side of s.jobs.filter((j) => !j.main)) links.push({ from: side.id, to: next.jobs[0]!.id });
  });
  return links;
}
