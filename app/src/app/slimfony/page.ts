import { DOCUMENT } from '@angular/common';
import { Component, ViewEncapsulation, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { SITE_URL } from '../content/model';
import { GUARD_US, NOT_FOUND, SCENARIOS, fmt, share } from './chain';
import { SlimHero } from './hero';
import { SlimRack } from './rack';

export const SL_VERSION = '1.0.5';
const CORE = 'https://github.com/slimfony/core';
const DEMO = 'https://github.com/slimfony/demo';
const URL = `${SITE_URL}/slimfony/`;
const TITLE = 'slimfony/core: a small, strict core for PHP microservices on FrankenPHP';
const DESC = 'A few Symfony components, compiled once at build time, no state between requests: a core for PHP microservices on FrankenPHP worker mode. Datasheet, measured overhead, reference service. MIT.';

const PKG_D = 'M12 2.5l8.5 4.5v10L12 21.5 3.5 17V7z M3.5 7L12 11.5 20.5 7 M12 11.5v10';

/** The Slimfony page, English only: a measuring-instrument datasheet. Standalone, like the Fuzzphony page. */
@Component({
  selector: 'app-slimfony',
  imports: [SlimHero, SlimRack],
  encapsulation: ViewEncapsulation.None,
  template: `
    <svg width="0" height="0" aria-hidden="true" focusable="false" style="position:absolute"><symbol id="sl-pkg" viewBox="0 0 24 24"><path d="${PKG_D}" /></symbol></svg>
    <a class="sl-skip" href="#sl-main">Skip to the content</a>
    <header class="sl-top sl-wrap">
      <p class="sl-brand"><b>slimfony/core</b> <span>rev. {{ version }} · MIT</span></p>
      <nav aria-label="Project">
        <a href="${CORE}" target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="square" aria-hidden="true" focusable="false"><path d="M8 7l-5 5 5 5M16 7l5 5-5 5" /></svg>Core<span class="sr-only"> on GitHub (new tab)</span></a>
        <a href="${DEMO}" target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="square" aria-hidden="true" focusable="false"><path d="M8 7l-5 5 5 5M16 7l5 5-5 5" /></svg>Demo<span class="sr-only"> on GitHub (new tab)</span></a>
        <a href="https://packagist.org/packages/slimfony/core" target="_blank" rel="noopener noreferrer"><svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true" focusable="false"><use href="#sl-pkg" /></svg>Packagist<span class="sr-only"> (new tab)</span></a>
      </nav>
      <a class="sl-back" href="/">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="square" aria-hidden="true" focusable="false"><path d="M19 12H5M11 6l-6 6 6 6" /></svg>
        Back to the CV
      </a>
    </header>

    <main id="sl-main" tabindex="-1">
      <section class="sl-hero sl-wrap" aria-labelledby="sl-h1">
        <h1 id="sl-h1">slimfony/core <span>· datasheet · one request, as long as it really is</span></h1>
        <app-sl-hero />
      </section>

      <section class="sl-abs sl-wrap" aria-label="Abstract">
        <p class="sl-statement">A small, strict core for PHP microservices on FrankenPHP worker mode: <em>compiled once</em>, and no state kept between requests.</p>
        <dl class="sl-spec">
          <div><dt>PHP</dt><dd>8.4 and 8.5, both in CI</dd></div>
          <div><dt>Symfony components</dt><dd><code>^8.1</code>: http-foundation, routing, dependency-injection</dd></div>
          <div><dt>Database</dt><dd>Doctrine DBAL <code>^4.5</code>. PostgreSQL is what the retries and failover are written and tested for</dd></div>
          <div><dt>Server</dt><dd>FrankenPHP, worker mode and classic mode</dd></div>
        </dl>
        <p class="sl-run">It is built from a few Symfony components and is the base for our own services, not a library for arbitrary apps. <b>Fast:</b> nothing is computed per request that can be done at build or boot: the container, the router, the middleware chain. <b>Small:</b> no YAML, no event dispatcher, no polyfills; <code>firebase/php-jwt</code> is needed only when you verify JWTs. <b>Secure by default:</b> no leaked errors, validated request ids, security headers, a body size limit, nothing trusted until configured. <b>Worker-safe:</b> services are reset after every request, and if a reset fails the worker stops.</p>
      </section>

      <section class="sl-sec sl-wrap" aria-labelledby="sl-p-h">
        <h2 id="sl-p-h"><span>Fig. 2</span> Pinout</h2>
        <div class="sl-two">
          <app-sl-rack />
          <div class="sl-text">
            <p>The chain of a typical production service, outermost first. The request goes in through every unit, and the response comes back out through the same ones.</p>
            <p class="sl-side">Only the order is drawn. How one request's time divides between the units is not measured, so no unit is drawn longer than another: the total is the only figure.</p>
          </div>
        </div>
      </section>

      <section class="sl-sec sl-wrap" aria-labelledby="sl-c-h">
        <h2 id="sl-c-h"><span>Table 3</span> Characteristics</h2>
        <p class="sl-lead">The overhead of the core, not an end-to-end throughput claim. <code>Kernel::handle()</code> with the chain above, one request at a time, microseconds.<sup>1</sup></p>
        <table class="sl-tbl sl-n">
          <caption class="sr-only">Latency of the core per scenario, in microseconds</caption>
          <thead><tr><th scope="col">Scenario</th><th scope="col">p50</th><th scope="col">p95</th><th scope="col">p99</th><th scope="col" class="sl-gcol sl-nc">p95, scale 250 µs</th></tr></thead>
          <tbody>
            @for (s of scenarios; track s.id) {
              <tr><th scope="row">{{ s.label }}{{ s.every ? ', token remembered (default)' : '' }}</th><td>{{ fmt(s.remembered.p50) }}</td><td>{{ fmt(s.remembered.p95) }}</td><td>{{ fmt(s.remembered.p99) }}</td><td class="sl-gcol"><i [style.--w]="bar(s.remembered.p95)"></i></td></tr>
            }
            <tr><th scope="row">GET /unknown (404 through the chain)</th><td>{{ fmt(notFound.p50) }}</td><td>{{ fmt(notFound.p95) }}</td><td>{{ fmt(notFound.p99) }}</td><td class="sl-gcol"><i [style.--w]="bar(notFound.p95)"></i></td></tr>
            @for (s of scenarios; track s.id) {
              @if (s.every; as e) {
                <tr class="sl-hot"><th scope="row">{{ s.label }}, signature verified on every request</th><td>{{ fmt(e.p50) }}</td><td>{{ fmt(e.p95) }}</td><td>{{ fmt(e.p99) }}</td><td class="sl-gcol"><i [style.--w]="bar(e.p95)"></i></td></tr>
              }
            }
          </tbody>
        </table>
        <ul class="sl-list">
          <li>The goal is a p95 below 1 ms. The core's own work stays below 50 µs at p95. CI fails if any scenario's p95 exceeds 250 µs.</li>
          <li>With JWT authentication the default costs the same as no authentication: a token that verified is remembered for 30 seconds.</li>
          <li>Verifying the signature on every request (<code>cacheSeconds: 0</code>) makes the whole request take 137 µs (EdDSA), 151 µs (RS256) or 222 µs (ES256) at p95. The signature check is the cost, not the core.</li>
        </ul>
        <ol class="sl-fn"><li><sup>1</sup> Linux CI runner, PHP 8.4, opcache and JIT on, 30,000 requests per scenario. It excludes HTTP parsing, the network and your own code. The CI guard sits at 250 µs, ten times the usual result. Performance figures are not a promise (<code>STABILITY.md</code>).</li></ol>
      </section>

      <section class="sl-sec sl-wrap" aria-labelledby="sl-m-h">
        <h2 id="sl-m-h"><span>Table 4</span> Absolute maximum ratings</h2>
        <p class="sl-lead">What the core limits, and the defaults. Hatched is refused.</p>
        <table class="sl-tbl sl-rate">
          <caption class="sr-only">Limits and defaults</caption>
          <thead><tr><th scope="col">Parameter</th><th scope="col">Default</th><th scope="col" class="sl-gcol">Range</th></tr></thead>
          <tbody>
            <tr><th scope="row">Request body, <code>BodySizeLimitMiddleware</code></th><td>1 MiB (1,048,576 bytes); more is a 413, declared or chunked</td><td class="sl-gcol"><span class="sl-gauge" style="--a: 3; --b: 2" aria-hidden="true"><i></i><u></u></span></td></tr>
            <tr><th scope="row">A verified JWT is remembered</th><td>30 seconds; <code>cacheSeconds: 0</code> verifies every request</td><td class="sl-gcol"></td></tr>
            <tr><th scope="row"><code>/metrics</code>, <code>METRICS_TOKEN</code></th><td>Bearer token, at least 16 characters</td><td class="sl-gcol"><span class="sl-gauge" style="--a: 2; --b: 3" aria-hidden="true"><u></u><i></i></span></td></tr>
            <tr><th scope="row">Requests per worker, <code>MAX_REQUESTS</code></th><td>0: the worker is never restarted for its age</td><td class="sl-gcol"></td></tr>
            <tr><th scope="row">Worker memory limit, <code>maxMemoryBytes</code></th><td>0: off</td><td class="sl-gcol"></td></tr>
            <tr><th scope="row">A failed reset after a request</th><td>The worker stops</td><td class="sl-gcol"></td></tr>
            <tr><th scope="row">Proxies and hosts</th><td>No proxy is trusted; any <code>Host</code> is accepted until <code>TRUSTED_HOSTS</code> is set</td><td class="sl-gcol"></td></tr>
            <tr><th scope="row">A route without <code>_public</code></th><td>Needs a verified token (deny by default)</td><td class="sl-gcol"></td></tr>
          </tbody>
        </table>
        <p class="sl-side">A PHP version is dropped in a minor release at its end of life, announced one minor ahead.</p>
      </section>

      <section class="sl-sec sl-wrap" aria-labelledby="sl-a-h">
        <h2 id="sl-a-h"><span>§ 5</span> Typical applications</h2>
        <p class="sl-lead">A small service that does one job, runs for a long time, and has to be fast, observable and hard to misuse.</p>
        <div class="sl-cols">
          <p><b>A. A resource server behind a gateway.</b> An orders, catalogue or pricing API that accepts bearer tokens from your identity provider, checks scopes per route and answers from PostgreSQL. A key rotation at the provider is picked up without a restart; <code>/healthz</code>, <code>/readyz</code> and a protected <code>/metrics</code> come with it.</p>
          <p><b>B. An intake endpoint that must not lose anything.</b> A webhook receiver or an upload API that answers <code>202</code> once the request is stored and does the work later: the request and its message are written in one transaction (an outbox), and workers take them from there.</p>
          <p><b>C. A queue consumer or a scheduled job.</b> The relay, the importer or the nightly job boots the same container as the web workers, is reset after every message, stops on a memory limit or a signal, and shows its metrics to Prometheus, without a second framework.</p>
          <p><b>D. Many small services, one set of rules.</b> The same logging, headers, error format, metrics and reset behaviour in every service, and one code style, which <code>tests/ArchitectureTest.php</code> checks.</p>
        </div>
      </section>

      <section class="sl-sec sl-wrap" aria-labelledby="sl-n-h">
        <h2 id="sl-n-h"><span>§ 6</span> Not recommended for</h2>
        <div class="sl-no">
          <p>Where you want the whole Symfony ecosystem (forms, templates, an ORM, bundles, Messenger), or a content-driven site. The core has no argument resolver for controllers, no event dispatcher and no bundles, on purpose. A service that outgrows it should move to Symfony, not stretch the core.</p>
          <p>Every service owns its dependency tree and commits its own <code>composer.lock</code>: it is a base for services, not a shared library.</p>
        </div>
      </section>

      <section class="sl-sec sl-wrap" aria-labelledby="sl-r-h">
        <h2 id="sl-r-h"><span>§ 7</span> Reference design</h2>
        <p class="sl-lead"><a href="${DEMO}" target="_blank" rel="noopener noreferrer">slimfony/demo<span class="sr-only"> (new tab)</span></a> is a complete service on the core: PHP 8.4 on FrankenPHP in worker mode, PostgreSQL behind PgBouncer, NATS JetStream, Prometheus and Grafana, started with one command. It needs about 3 GB of memory for Docker.</p>
        <pre class="sl-code"><code>docker compose up -d --build --wait</code></pre>
        <p>The case is a bank sending account statements as ZIP files of ISO 20022 CAMT.053 XML. The service takes thousands in at once and books every statement all or nothing, with importers that run into deadlocks and retry, and chaos switches that kill an importer or cut the database connections in the middle of a batch.</p>
        <ul class="sl-nums" aria-label="Measured end to end with k6">
          <li><b>15,000</b><span>requests per second, <code>GET /healthz</code>, no error, p95 7 ms</span></li>
          <li><b>12,400</b><span>requests per second, a verified token and a database read, with 16 PHP workers (about 6,500 with 4)</span></li>
          <li><b>1,300</b><span>requests per second, the same app in classic mode: 3.6 ms per request, against 0.5 ms in worker mode</span></li>
          <li><b>11.5 s</b><span>for 1,000 ZIPs, 10,000 statements, with eight importers</span></li>
        </ul>
        <p class="sl-side">One laptop-class machine (i5-14400, everything in Docker, k6 on the same host): read the ratios, not the absolute numbers. Method and every run are in <a href="${DEMO}/tree/main/benchmarks" target="_blank" rel="noopener noreferrer">benchmarks/<span class="sr-only"> (new tab)</span></a>. A smaller starter template without the demo's domain is planned.</p>
      </section>

      <section class="sl-sec sl-wrap" aria-labelledby="sl-o-h">
        <h2 id="sl-o-h"><span>§ 8</span> Ordering information</h2>
        <pre class="sl-code"><code>composer require slimfony/core</code></pre>
        <p>Semantic Versioning covers the <code>&#64;api</code> classes and the contracts that are not classes: the metrics the core creates, the fields of a log line, the shape of an error response, the request attributes and route defaults, the environment variables and the <code>warmup</code> command. A breaking change to them is a new major version. <a href="${CORE}/blob/main/STABILITY.md" target="_blank" rel="noopener noreferrer">STABILITY.md<span class="sr-only"> (new tab)</span></a> lists what is and is not covered. The guide has a chapter each on production, the database, metrics and health, authentication, consumers and jobs, reliable processing, failure behaviour, sizing and the pitfalls of worker mode: <a href="${CORE}/tree/main/guide" target="_blank" rel="noopener noreferrer">guide/<span class="sr-only"> (new tab)</span></a>.</p>
        <table class="sl-tbl sl-rev-t">
          <caption>Revision history</caption>
          <thead><tr><th scope="col">Rev.</th><th scope="col">Date</th><th scope="col">Change</th></tr></thead>
          <tbody>
            <tr><th scope="row">1.0.5</th><td>2026-11-23</td><td><code>doctrine/dbal</code> is <code>^4.5</code> again: nothing in the core needs 4.6.</td></tr>
            <tr><th scope="row">1.0.0</th><td>2026-11-18</td><td>The public API is covered by SemVer, after an independent review of the whole library.</td></tr>
          </tbody>
        </table>
      </section>
    </main>

    <footer class="sl-foot sl-wrap">
      <p>slimfony/core {{ version }}, MIT-licensed. Every figure is from the project's README and the demo's benchmarks. No trackers, no external requests.</p>
      <p>Made by József Szabó · <a href="/">Back to the CV</a> · <a href="${CORE}" target="_blank" rel="noopener noreferrer">Source<span class="sr-only"> (new tab)</span></a></p>
    </footer>
  `,
  styles: [`
    app-slimfony { display: block; min-height: 100vh; background: var(--bd); color: var(--ink); font: 400 1.0625rem/1.6 var(--font); color-scheme: light; }
    app-slimfony a { color: var(--ink); text-decoration: underline; text-decoration-color: var(--signal); text-decoration-thickness: 2px; text-underline-offset: .2em; }
    app-slimfony a:hover { background: var(--signal); color: var(--ink); }
    app-slimfony :focus-visible { outline: 3px solid var(--ink); outline-offset: 2px; }
    app-slimfony code { font: 400 .875em/1.5 var(--mono); }
    .sl-wrap { max-width: 92rem; margin: 0 auto; padding-left: clamp(1rem, 4vw, 3.5rem); padding-right: clamp(1rem, 4vw, 3.5rem); }
    .sl-skip { position: absolute; left: 1rem; top: -4rem; padding: .5rem 1rem; background: var(--ink); color: var(--bd) !important; }
    .sl-skip:focus { top: 1rem; z-index: 2; }
    .sl-top { display: flex; align-items: center; flex-wrap: wrap; gap: .25rem 1.5rem; padding-top: .75rem; padding-bottom: .75rem; border-bottom: 2px solid var(--ink); font: 400 .8125rem/1.4 var(--mono); }
    .sl-brand { margin: 0 auto 0 0; } .sl-brand b { font-weight: 700; } .sl-brand span { margin-left: .75rem; color: var(--ink-2); }
    .sl-top nav { display: flex; flex-wrap: wrap; gap: 0 1.25rem; }
    .sl-top nav a { display: inline-flex; align-items: center; gap: .5rem; min-height: 2.75rem; text-decoration: none; }
    .sl-top nav a:hover { background: none; text-decoration: underline; text-decoration-color: var(--signal); }
    .sl-top a.sl-back { display: inline-flex; align-items: center; gap: .5rem; min-height: 2.75rem; padding: 0 1rem; border: 2px solid var(--ink); text-decoration: none; font-weight: 700; }
    .sl-top a.sl-back:hover { background: var(--ink); color: var(--bd); }
    .sl-hero { padding-top: clamp(1.5rem, 4vw, 3rem); padding-bottom: clamp(3rem, 7vw, 6rem); }
    app-slimfony h1 { margin: 0 0 1.5rem; font: 700 .8125rem/1.4 var(--mono); letter-spacing: .08em; text-transform: uppercase; } app-slimfony h1 span { font-weight: 400; color: var(--ink-2); }
    .sl-abs { padding-top: clamp(3rem, 7vw, 6rem); padding-bottom: clamp(3rem, 7vw, 6rem); border-top: 2px solid var(--ink); }
    .sl-statement { max-width: 20ch; margin: 0; font: 700 clamp(2.25rem, 7vw, 6.25rem)/.98 var(--font); letter-spacing: -.045em; }
    .sl-statement em { font-style: normal; color: var(--signal-t); }
    .sl-spec { display: grid; gap: 0; margin: 3rem 0 0; max-width: 56rem; border-top: 1px solid var(--ink); }
    .sl-spec div { display: grid; grid-template-columns: 11rem minmax(0, 1fr); gap: 1rem; padding: .5rem 0; border-bottom: 1px solid var(--rule); }
    @media (max-width: 40rem) { .sl-spec div { grid-template-columns: minmax(0, 1fr); gap: 0; } }
    .sl-spec dt { font: 400 .75rem/1.9 var(--mono); letter-spacing: .06em; text-transform: uppercase; color: var(--ink-2); } .sl-spec dd { margin: 0; }
    .sl-run { max-width: 56rem; margin: 2rem 0 0; column-gap: 3rem; color: var(--ink-2); }
    .sl-run b { color: var(--ink); }
    @media (min-width: 62rem) { .sl-run { columns: 2; } }
    .sl-sec { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1rem 3rem; padding-top: 2.5rem; padding-bottom: 3.5rem; border-top: 1px solid var(--ink); }
    @media (min-width: 62rem) { .sl-sec { grid-template-columns: 12rem minmax(0, 1fr); } .sl-sec > h2 { position: sticky; top: 1rem; align-self: start; } .sl-sec > :not(h2) { grid-column: 2; } }
    .sl-sec > h2 { margin: 0; font: 700 1rem/1.3 var(--font); letter-spacing: -.01em; } .sl-sec > h2 span { display: block; margin-bottom: .25rem; font: 400 .6875rem/1 var(--mono); letter-spacing: .1em; text-transform: uppercase; color: var(--signal-t); }
    .sl-sec > :not(h2) { max-width: 60rem; margin-top: 0; margin-bottom: 0; }
    .sl-sec > .sl-two { max-width: 68rem; }
    .sl-lead { font-size: 1.25rem; line-height: 1.45; }
    .sl-two { display: grid; gap: 2.5rem; } @media (min-width: 64rem) { .sl-two { grid-template-columns: minmax(0, 28rem) minmax(0, 1fr); } }
    .sl-text > p:first-child { margin-top: 0; }
    .sl-side { padding-left: .75rem; border-left: 3px solid var(--signal); color: var(--ink-2); font-size: .9375rem; }
    .sl-tbl { width: 100%; border-collapse: collapse; font-size: .9375rem; }
    .sl-tbl th, .sl-tbl td { padding: .5rem .75rem .5rem 0; border-bottom: 1px solid var(--rule); text-align: left; vertical-align: top; }
    .sl-tbl thead th { border-bottom: 2px solid var(--ink); font: 400 .6875rem/1.4 var(--mono); letter-spacing: .08em; text-transform: uppercase; }
    .sl-tbl tbody th { font-weight: 400; } .sl-tbl td { overflow-wrap: anywhere; }
    .sl-n td { font: 400 .9375rem/1.5 var(--mono); font-variant-numeric: tabular-nums; white-space: nowrap; } .sl-n td.sl-gcol { white-space: normal; }
    .sl-hot td:nth-child(3) { font-weight: 700; color: var(--signal-t); }
    .sl-gcol { width: 9rem; } .sl-tbl thead th.sl-nc { text-transform: none; } .sl-gcol i { display: block; height: .75rem; width: calc(var(--w, 0) * 100%); min-width: 2px; background: var(--signal); }
    @media (max-width: 44rem) { .sl-gcol { display: none; } .sl-n td { padding-right: .4rem; } }
    .sl-gauge { display: flex; height: .9rem; border: 1.5px solid var(--ink); } .sl-gauge i { flex: var(--a); background: var(--panel); } .sl-gauge u { flex: var(--b); text-decoration: none; background: repeating-linear-gradient(135deg, var(--ink) 0 1.5px, transparent 1.5px 6px); }
    .sl-list { padding-left: 1.25rem; } .sl-list li { margin: .45rem 0; } .sl-list li::marker { color: var(--signal-t); }
    .sl-fn { margin: 0; padding: 0; list-style: none; font-size: .8125rem; color: var(--ink-2); } app-slimfony sup { font: 700 .7em/1 var(--mono); color: var(--signal-t); }
    .sl-cols { columns: 20rem 2; column-gap: 3rem; } .sl-cols p { margin: 0 0 1.25rem; break-inside: avoid; } .sl-cols p:first-child { margin-top: 0; }
    .sl-no { padding: 1.5rem; border: 2px solid var(--ink); background: repeating-linear-gradient(135deg, var(--panel) 0 10px, var(--bd) 10px 20px); } .sl-no p { margin: 0 0 .75rem; max-width: 46rem; background: var(--bd); padding: .25rem .5rem; } .sl-no p:last-child { margin: 0; }
    .sl-code { margin: 1rem 0; padding: .85rem 1rem; background: var(--ink); color: var(--bd); overflow-x: auto; max-width: 100%; } .sl-code code { white-space: pre-wrap; overflow-wrap: anywhere; color: var(--bd); }
    .sl-nums { list-style: none; margin: 2rem 0 !important; padding: 0; display: grid; gap: 1.5rem 2rem; grid-template-columns: repeat(auto-fit, minmax(13rem, 1fr)); max-width: 68rem !important; }
    .sl-nums b { display: block; font: 700 clamp(2.5rem, 6vw, 4.5rem)/.9 var(--font); letter-spacing: -.05em; border-top: 3px solid var(--ink); padding-top: .5rem; } .sl-nums span { display: block; margin-top: .5rem; font-size: .875rem; color: var(--ink-2); }
    .sl-rev-t { margin-top: 2rem; } .sl-rev-t caption { text-align: left; padding-bottom: .5rem; font: 700 .875rem/1.3 var(--font); } .sl-rev-t tbody th { font-family: var(--mono); font-weight: 700; white-space: nowrap; } .sl-rev-t td:nth-child(2) { white-space: nowrap; font-family: var(--mono); font-size: .8125rem; }
    .sl-foot { padding-top: 2rem; padding-bottom: 4rem; border-top: 2px solid var(--ink); color: var(--ink-2); font-size: .9375rem; } .sl-foot p { margin: .25rem 0; }
  `],
})
export class SlimfonyPage {
  protected readonly version = SL_VERSION;
  protected readonly scenarios = SCENARIOS;
  protected readonly notFound = NOT_FOUND;
  protected readonly fmt = fmt;
  protected readonly bar = (us: number): number => share(us, GUARD_US);

  constructor() {
    inject(Title).setTitle(TITLE);
    const meta = inject(Meta);
    const doc = inject(DOCUMENT);
    doc.documentElement.lang = 'en';
    doc.head.querySelectorAll('meta[name="theme-color"], link[rel="canonical"], link[rel="alternate"][hreflang], script[data-ld]').forEach((n) => n.remove());
    for (const [attr, key, content] of [
      ['name', 'description', DESC], ['property', 'og:title', TITLE], ['property', 'og:description', DESC], ['property', 'og:type', 'website'],
      ['property', 'og:url', URL], ['property', 'og:locale', 'en_US'], ['property', 'og:site_name', 'slimfony/core'], ['name', 'twitter:card', 'summary'],
    ] as const) {
      meta.updateTag({ [attr]: key, content }, `${attr}='${key}'`);
    }
    meta.addTag({ name: 'theme-color', content: '#0e0d0b' });
    const link = doc.createElement('link');
    link.rel = 'canonical';
    link.href = URL;
    doc.head.appendChild(link);
    const ld = doc.createElement('script');
    ld.type = 'application/ld+json';
    ld.setAttribute('data-ld', '');
    ld.textContent = JSON.stringify({
      '@context': 'https://schema.org', '@type': 'SoftwareSourceCode', name: 'slimfony/core', description: DESC, url: URL,
      codeRepository: CORE, programmingLanguage: 'PHP', license: 'https://opensource.org/licenses/MIT', inLanguage: 'en',
    });
    doc.head.appendChild(ld);
  }
}
