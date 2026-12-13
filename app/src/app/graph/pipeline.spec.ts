import { FACTS } from '../content/model';
import { buildLinks, buildPipeline } from './pipeline';

const jobs = FACTS.filter((f) => f.kind === 'job').map((f) => ({ id: f.id, start: f.start!, end: f.end!, main: f.main }));

describe('buildPipeline', () => {
  const stages = buildPipeline(jobs);

  it('puts every job in a stage, oldest stage first', () => {
    expect(stages.map((s) => s.id)).toEqual(['support', 'qa', 'dev', 'lead']);
    expect(stages.flatMap((s) => s.jobs).map((j) => j.id).sort()).toEqual(jobs.map((j) => j.id).sort());
    expect(stages.map((s) => s.from)).toEqual([...stages.map((s) => s.from)].sort((a, b) => a - b));
  });

  it('keeps a part-time job beside the main ones of the stage it began in', () => {
    expect(stages[1]!.jobs.map((j) => j.id)).toEqual(['pricing-co', 'edu-authority', 'health-inst']);
    expect(stages[2]!.jobs.map((j) => j.id)).toEqual(['uni-admin', 'welfare', 'uni-med']);
  });

  it('spans from the first start to the last end of its jobs', () => {
    expect(stages[1]).toMatchObject({ from: 2011, to: 2015 });
  });

  it('keeps only the latest full-time job running, and counts at least one year', () => {
    const all = stages.flatMap((s) => s.jobs);
    expect(all.filter((j) => j.status === 'running').map((j) => j.id)).toEqual(['chamber']);
    expect(all.find((j) => j.id === 'chamber')!.years).toBe(5);
    expect(all.find((j) => j.id === 'pricing-co')!.years).toBe(1);
    expect(buildPipeline([{ id: 'x', start: 2022, end: 2022, main: true }, { id: 'y', start: 2010, end: 2011, main: true }]).flatMap((s) => s.jobs).map((j) => [j.id, j.years])).toEqual([['y', 1], ['x', 1]]);
  });

  it('finds the latest job whatever the order of the input', () => {
    const inOrder = [...jobs].sort((a, b) => a.start - b.start);
    expect(buildPipeline(inOrder).flatMap((s) => s.jobs).filter((j) => j.status === 'running').map((j) => j.id)).toEqual(['chamber']);
  });

  it('leaves out a stage with no job in it', () => {
    expect(buildPipeline([{ id: 'x', start: 2017, end: 2019, main: true }]).map((s) => s.id)).toEqual(['dev']);
  });
});

describe('buildLinks', () => {
  const stages = buildPipeline(jobs);
  const links = buildLinks(stages).map((l) => `${l.from}>${l.to}`);

  it('leads the last main job of a stage to every job of the next', () => {
    expect(links).toEqual(expect.arrayContaining(['edu-nonprofit>pricing-co', 'edu-nonprofit>edu-authority', 'edu-nonprofit>health-inst', 'edu-authority>uni-admin', 'edu-authority>welfare', 'edu-authority>uni-med', 'uni-med>chamber']));
  });

  it('joins a part-time job to the first job of the next stage', () => {
    expect(links).toEqual(expect.arrayContaining(['health-inst>uni-admin', 'welfare>chamber']));
    expect(links).toHaveLength(9);
  });

  it('has no links out of the last stage, and none out of a stage that has no main job', () => {
    expect(links.some((l) => l.startsWith('chamber>'))).toBe(false);
    const onlySide = buildLinks([
      { id: 'qa', from: 2011, to: 2012, jobs: [{ id: 'a', years: 1, main: false, status: 'passed' }] },
      { id: 'dev', from: 2016, to: 2017, jobs: [{ id: 'b', years: 1, main: true, status: 'running' }] },
    ]);
    expect(onlySide).toEqual([{ from: 'a', to: 'b' }]);
  });
});
