/**
 * The figures of the Slimfony page. Every number here is copied from the slimfony/core README (`composer bench` on the CI
 * runner: Linux, PHP 8.6, Symfony 8.2, opcache and JIT, 30,000 requests per scenario, microseconds). Nothing is derived, estimated or split up.
 */

export type Route = 'public' | 'authenticated' | 'rs256' | 'es256' | 'eddsa';

export interface Latency { p50: number; p95: number; p99: number }

export interface Scenario { id: Route; label: string; remembered: Latency; every?: Latency }

/** `remembered`: the default (a token that verified is remembered for 30 seconds). `every`: the signature is verified on every request. */
export const SCENARIOS: readonly Scenario[] = [
  { id: 'public', label: 'GET /healthz (public route)', remembered: { p50: 11.2, p95: 11.5, p99: 17.3 } },
  { id: 'authenticated', label: 'GET /hello/{name} (authenticated, scope check, JSON response)', remembered: { p50: 12.3, p95: 12.9, p99: 18.4 } },
  { id: 'rs256', label: 'RS256 JWT', remembered: { p50: 12.7, p95: 13.3, p99: 18.8 }, every: { p50: 49.3, p95: 57.2, p99: 66.4 } },
  { id: 'es256', label: 'ES256 JWT', remembered: { p50: 12.4, p95: 12.8, p99: 18.4 }, every: { p50: 84.4, p95: 95.4, p99: 108.3 } },
  { id: 'eddsa', label: 'EdDSA JWT', remembered: { p50: 12.3, p95: 12.6, p99: 18.2 }, every: { p50: 53.9, p95: 60.3, p99: 75.5 } },
];

/** `GET /unknown`: a 404 through the whole chain (in the README table, not a choice of the chart). */
export const NOT_FOUND: Latency = { p50: 12.2, p95: 12.7, p99: 18.6 };

/** The goal of the README (p95 below 1 ms) and the limit at which the CI fails (p95 of any scenario above 250 µs). */
export const GOAL_US = 1000;
export const GUARD_US = 250;

/** The chain of the benchmark, outermost first, then what the kernel does after it. Only the order is known, not the time of each. */
export const CHAIN: readonly string[] = ['Metrics', 'RequestId', 'SecurityHeaders', 'BodySizeLimit', 'Auth', 'Router', 'Controller'];

export const isJwt = (route: Route): boolean => route === 'rs256' || route === 'es256' || route === 'eddsa';

export const find = (route: Route): Scenario => SCENARIOS.find((s) => s.id === route) ?? SCENARIOS[0]!;

/** The measured latency for a choice; "verify on every request" only means something for a JWT route. */
export const latency = (route: Route, everyRequest: boolean): Latency => {
  const s = find(route);
  return everyRequest && s.every ? s.every : s.remembered;
};

/** How much of a scale a duration takes, 0..1. */
export const share = (us: number, scale: number): number => Math.min(1, us / scale);

/** One decimal, as the README prints it. */
export const fmt = (us: number): string => us.toFixed(1);

/** How many times the goal is larger than the figure, rounded down ("22 times below the goal"). */
export const below = (us: number): number => Math.floor(GOAL_US / us);

/**
 * What the new PHP and Symfony changed (README, "What PHP 8.6 and Symfony 8.2 changed"): one machine, the median of three runs, p50 / p95 in
 * microseconds, as the README prints them.
 */
export interface Shift { label: string; before: string; php: string; v2: string; speedup: string }
export const SHIFTS: readonly Shift[] = [
  { label: 'GET /healthz', before: '17.5 / 26.7', php: '12.6 / 18.0', v2: '11.7 / 15.9', speedup: '1.50×' },
  { label: 'GET /hello/{name} (authenticated, JSON)', before: '18.9 / 29.2', php: '14.1 / 21.4', v2: '13.0 / 18.9', speedup: '1.45×' },
  { label: 'GET /unknown (404)', before: '20.8 / 38.8', php: '14.9 / 23.7', v2: '14.2 / 22.9', speedup: '1.46×' },
  { label: 'RS256, token remembered', before: '19.6 / 32.1', php: '14.7 / 24.7', v2: '13.6 / 20.2', speedup: '1.44×' },
  { label: 'RS256, verified on every request', before: '73.7 / 123.0', php: '64.3 / 111.4', v2: '61.1 / 106.5', speedup: '1.21×' },
  { label: 'ES256, verified on every request', before: '136.6 / 215.9', php: '126.2 / 200.2', v2: '122.8 / 190.5', speedup: '1.11×' },
];
