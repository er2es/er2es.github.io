/**
 * The figures of the Slimfony page. Every number here is copied from the slimfony/core README (`composer bench` on the CI
 * runner: Linux, PHP 8.4, opcache and JIT, 30,000 requests per scenario, microseconds). Nothing is derived, estimated or split up.
 */

export type Route = 'public' | 'authenticated' | 'rs256' | 'es256' | 'eddsa';

export interface Latency { p50: number; p95: number; p99: number }

export interface Scenario { id: Route; label: string; remembered: Latency; every?: Latency }

/** `remembered`: the default (a token that verified is remembered for 30 seconds). `every`: the signature is verified on every request. */
export const SCENARIOS: readonly Scenario[] = [
  { id: 'public', label: 'GET /healthz (public route)', remembered: { p50: 28.8, p95: 40.3, p99: 51.2 } },
  { id: 'authenticated', label: 'GET /hello/{name} (authenticated, scope check, JSON response)', remembered: { p50: 34.1, p95: 44.3, p99: 56.5 } },
  { id: 'rs256', label: 'RS256 JWT', remembered: { p50: 35.7, p95: 46.5, p99: 58.4 }, every: { p50: 129.2, p95: 151.1, p99: 168.6 } },
  { id: 'es256', label: 'ES256 JWT', remembered: { p50: 35.4, p95: 46.3, p99: 57.4 }, every: { p50: 197.4, p95: 222.4, p99: 245.1 } },
  { id: 'eddsa', label: 'EdDSA JWT', remembered: { p50: 35.3, p95: 46.9, p99: 58.9 }, every: { p50: 116.7, p95: 136.8, p99: 152.2 } },
];

/** `GET /unknown`: a 404 through the whole chain (in the README table, not a choice of the chart). */
export const NOT_FOUND: Latency = { p50: 34.4, p95: 44.0, p99: 55.8 };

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
