import { DOCUMENT } from '@angular/common';
import { Component, ViewEncapsulation, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { SITE_URL } from '../content/model';
import { ThemeSwitch } from '../core/theme-switch';
import { GUARD_US, NOT_FOUND, SCENARIOS, SHIFTS, fmt, share } from './chain';
import { SlimHero } from './hero';
import { SlimRack } from './rack';

export const SL_VERSION = '2.0.3';
const CORE = 'https://github.com/slimfony/core';
const DEMO = 'https://github.com/slimfony/demo';
const URL = `${SITE_URL}/slimfony/`;
const TITLE = 'slimfony/core: a PHP core for small services on FrankenPHP worker mode';
const DESC = 'slimfony/core is a PHP core for small services on FrankenPHP worker mode. What one request costs, measured in microseconds; the middleware chain; limits and defaults; a demo service you can run. MIT.';

const PKG_D = 'M12 2.5l8.5 4.5v10L12 21.5 3.5 17V7z M3.5 7L12 11.5 20.5 7 M12 11.5v10';

/**
 * The Slimfony page, English only. Standalone, like the Fuzzphony page.
 * Colours, each with one meaning: orange = the measured request (the bar, the rulers, the travelling dot); black on white = everything else;
 * hatching = refused or not recommended. Type: Source Sans 3 (the CV serves it already: no extra download) and the system monospace for code and figures.
 */
@Component({
  selector: 'app-slimfony',
  imports: [SlimHero, SlimRack, ThemeSwitch],
  encapsulation: ViewEncapsulation.None,
  template: `
    <svg width="0" height="0" aria-hidden="true" focusable="false" style="position:absolute"><symbol id="sl-pkg" viewBox="0 0 24 24"><path d="${PKG_D}" /></symbol></svg>
    <a class="sl-skip" href="#sl-main">Skip to the content</a>
    <header class="sl-top sl-wrap">
      <p class="sl-brand"><b>slimfony/core</b> <span>rev. {{ version }} · MIT</span></p>
      <nav aria-label="Project">
        <a href="${CORE}" target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="square" aria-hidden="true" focusable="false"><path d="M8 7l-5 5 5 5M16 7l5 5-5 5" /></svg>Source on GitHub<span class="sr-only"> (new tab)</span></a>
        <a href="${DEMO}" target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="square" aria-hidden="true" focusable="false"><path d="M8 7l-5 5 5 5M16 7l5 5-5 5" /></svg>Demo on GitHub<span class="sr-only"> (new tab)</span></a>
        <a href="https://packagist.org/packages/slimfony/core" target="_blank" rel="noopener noreferrer"><svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true" focusable="false"><use href="#sl-pkg" /></svg>Package on Packagist<span class="sr-only"> (new tab)</span></a>
        <app-theme-switch />
      </nav>
    </header>

    <main id="sl-main" tabindex="-1">
      <section class="sl-intro sl-wrap" aria-labelledby="sl-h1">
        <p class="sl-eyebrow">Datasheet · slimfony/core {{ version }}</p>
        <h1 id="sl-h1">A PHP core for small services on FrankenPHP worker mode</h1>
        <p class="sl-lead">It routes the request, runs your controller, and answers errors, authentication, metrics and health checks, all from a few Symfony components. It boots once per worker, so a request pays for none of that setup.</p>
        <p class="sl-who"><b>Who it is for:</b> a team that runs many small PHP services on FrankenPHP worker mode and wants the same logging, security headers, error format and metrics in every one of them.</p>
        <p class="sl-cta">
          <a class="sl-btn" href="${CORE}" target="_blank" rel="noopener noreferrer">Open slimfony/core on GitHub<span class="sr-only"> (new tab)</span></a>
          <code class="sl-cmd">composer require slimfony/core</code>
        </p>
      </section>

      <section class="sl-hero sl-wrap" aria-labelledby="sl-cost-h">
        <h2 id="sl-cost-h">What one request costs</h2>
        <app-sl-hero />
      </section>

      <section class="sl-abs sl-wrap" aria-labelledby="sl-what-h">
        <h2 id="sl-what-h" class="sr-only">What it does</h2>
        <p class="sl-statement">The container, the router and the middleware chain are built when you build the image. A worker boots once, then serves requests, and keeps nothing between them.</p>
        <ul class="sl-facts">
          <li>Nothing is computed per request that can be done at build or boot.</li>
          <li>No YAML, no event dispatcher, no polyfills. <code>firebase/php-jwt</code> is needed only if you verify JWTs.</li>
          <li>No error details reach the client, request ids are validated, security headers are set, bodies over a size limit are refused, and nothing is trusted until you configure it.</li>
          <li>Services are reset after every request. If a reset fails, the worker stops instead of serving with leftover state.</li>
        </ul>
        <dl class="sl-spec">
          <div><dt>PHP</dt><dd>8.6, and no other version. CI runs it with the highest and the lowest dependencies that <code>composer.json</code> allows</dd></div>
          <div><dt>Symfony components</dt><dd><code>^8.2</code>: http-foundation, routing, dependency-injection</dd></div>
          <div><dt>Database</dt><dd>Doctrine DBAL <code>^4.6</code>. PostgreSQL is what the retries and failover are written and tested for</dd></div>
          <div><dt>Server</dt><dd>FrankenPHP, worker mode and classic mode</dd></div>
        </dl>
      </section>

      <section class="sl-sec sl-wrap" aria-labelledby="sl-p-h">
        <h2 id="sl-p-h"><span>Fig. 2</span> What runs on every request</h2>
        <div class="sl-two">
          <app-sl-rack />
          <div class="sl-text">
            <p>The middleware chain of a typical production service, outermost first. The request goes in through every unit, and the response comes back out through the same ones.</p>
            <p class="sl-side">Only the order is drawn. How one request's time divides between the units is not measured, so no unit is drawn longer than another: the total is the only figure.</p>
          </div>
        </div>
      </section>

      <section class="sl-sec sl-wrap" aria-labelledby="sl-c-h">
        <h2 id="sl-c-h"><span>Table 3</span> Measured cost per request</h2>
        <p class="sl-lead">What the core itself adds to a request: <code>Kernel::handle()</code> with the chain above, one request at a time, in microseconds.<sup>1</sup> Your own code is not in these figures.</p>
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
          <li>The goal is a p95 below 1 ms. The core's own work (routing, five middleware, controller, response) stays below 15 µs at p95, about seventy times below the goal. CI fails if any scenario's p95 exceeds 250 µs.</li>
          <li>With JWT authentication the default costs the same as no authentication: a token that verified is remembered for 30 seconds.</li>
          <li>Verifying the signature on every request (<code>cacheSeconds: 0</code>) makes the whole request take 57 µs (RS256), 60 µs (EdDSA) or 95 µs (ES256) at p95. The signature check is the cost, not the core.</li>
        </ul>
        <ol class="sl-fn"><li><sup>1</sup> Linux CI runner, PHP 8.6, Symfony 8.2, opcache and JIT on, 30,000 requests per scenario. It excludes HTTP parsing and the network. Runner hardware varies, which is why the CI guard sits at 250 µs, far above the usual result. Performance figures are not a promise (<code>STABILITY.md</code>).</li></ol>
      </section>

      <section class="sl-sec sl-wrap" aria-labelledby="sl-m-h">
        <h2 id="sl-m-h"><span>Table 4</span> Limits and defaults</h2>
        <p class="sl-lead">What the core limits, and what it does when you configure nothing. Hatched is refused.</p>
        <table class="sl-tbl">
          <caption class="sr-only">Limits and defaults</caption>
          <thead><tr><th scope="col">Setting</th><th scope="col">Default</th><th scope="col" class="sl-gcol">Range</th></tr></thead>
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
        <p class="sl-side">Raising a minimum (a newer PHP, a new major or minor of a dependency) is a new major version, with the reasons in the changelog and what to do in <code>UPGRADE.md</code>.</p>
      </section>

      <section class="sl-sec sl-wrap" aria-labelledby="sl-s-h">
        <h2 id="sl-s-h"><span>Table 5</span> What PHP 8.6 and Symfony 8.2 changed</h2>
        <p class="sl-lead">The last 1.x release on PHP 8.4 with Symfony 8.1, the same code on PHP 8.6 with Symfony 8.2, then version 2.0 on PHP 8.6. One machine (Linux containers on a development PC, 4 CPUs), opcache and JIT on, the median of three runs; p50 / p95 in microseconds.</p>
        <table class="sl-tbl sl-n sl-s">
          <caption class="sr-only">Latency by version of PHP, Symfony and the core, p50 and p95 in microseconds</caption>
          <thead><tr><th scope="col">Scenario</th><th scope="col">PHP 8.4, Symfony 8.1</th><th scope="col">PHP 8.6, Symfony 8.2</th><th scope="col">Core 2.0, PHP 8.6</th><th scope="col">Speed-up (p50)</th></tr></thead>
          <tbody>
            @for (r of shifts; track r.label) {
              <tr><th scope="row">{{ r.label }}</th><td>{{ r.before }}</td><td>{{ r.php }}</td><td><b>{{ r.v2 }}</b></td><td>{{ r.speedup }}</td></tr>
            }
          </tbody>
        </table>
        <ul class="sl-list">
          <li>A typical request is about 1.5 times faster. Most of that comes from PHP 8.6 and Symfony 8.2 (about 1.35 times); the rest is the optimisation of the hot path in version 2.0.</li>
          <li>The requests that verify a signature on every call gain less, because OpenSSL dominates them.</li>
          <li>Without opcache (the CLI default) the same scenarios are two to three times slower. These figures are the overhead of <code>Kernel::handle()</code> on one machine, not a promise.</li>
        </ul>
      </section>

      <section class="sl-sec sl-wrap" aria-labelledby="sl-a-h">
        <h2 id="sl-a-h"><span>§ 5</span> Services it is meant for</h2>
        <p class="sl-lead">A small service that does one job, runs for a long time, and has to be fast, observable and hard to misuse.</p>
        <div class="sl-cols">
          <p><b>A resource server behind a gateway.</b> An orders, catalogue or pricing API that accepts bearer tokens from your identity provider, checks scopes per route and answers from PostgreSQL. A key rotation at the provider is picked up without a restart; <code>/healthz</code>, <code>/readyz</code> and a protected <code>/metrics</code> come with it.</p>
          <p><b>An intake endpoint that must not lose anything.</b> A webhook receiver or an upload API that answers <code>202</code> once the request is stored and does the work later: the request and its message are written in one transaction (an outbox), and workers take them from there.</p>
          <p><b>A queue consumer or a scheduled job.</b> The relay, the importer or the nightly job boots the same container as the web workers, is reset after every message, stops on a memory limit or a signal, and shows its metrics to Prometheus, without a second framework.</p>
          <p><b>Many small services, one set of rules.</b> The same logging, headers, error format, metrics and reset behaviour in every service, and one code style, which <code>tests/ArchitectureTest.php</code> checks.</p>
        </div>
      </section>

      <section class="sl-sec sl-wrap" aria-labelledby="sl-n-h">
        <h2 id="sl-n-h"><span>§ 6</span> When not to use it</h2>
        <div class="sl-no">
          <p>If you want the whole Symfony ecosystem (forms, templates, an ORM, bundles, Messenger), or you build a content-driven site. The core has no argument resolver for controllers, no event dispatcher and no bundles, on purpose. A service that outgrows it should move to Symfony, not stretch the core.</p>
          <p>Every service owns its dependency tree and commits its own <code>composer.lock</code>: it is a base for services, not a shared library.</p>
        </div>
      </section>

      <section class="sl-sec sl-wrap" aria-labelledby="sl-r-h">
        <h2 id="sl-r-h"><span>§ 7</span> A demo service you can run</h2>
        <p class="sl-lead"><a href="${DEMO}" target="_blank" rel="noopener noreferrer">slimfony/demo<span class="sr-only"> (new tab)</span></a> is a complete service on the core: FrankenPHP in worker mode (PHP 8.6, on core 2.0), PostgreSQL behind PgBouncer, NATS JetStream, Prometheus and Grafana. It needs about 3 GB of memory for Docker. This starts everything:</p>
        <pre class="sl-code"><code>docker compose up -d --build --wait</code></pre>
        <p>The case is a bank sending account statements as ZIP files of ISO 20022 CAMT.053 XML. The service takes thousands in at once and books every statement all or nothing, with importers that run into deadlocks and retry, and chaos switches that kill an importer or cut the database connections in the middle of a batch.</p>
        <ul class="sl-nums" aria-label="Measured end to end with k6, each against its baseline">
          <li><b>15,000</b><span>requests per second, <code>GET /healthz</code> in worker mode, p95 7 ms. Baseline: the same app in classic mode, about 1,300 per second (3.6 ms per request, against 0.5 ms).</span></li>
          <li><b>12,400</b><span>requests per second for a verified token and a database read, with 16 PHP workers. Baseline: about 6,500 with 4 workers.</span></li>
          <li><b>11.5 s</b><span>for 1,000 ZIPs (10,000 statements) with eight importers. Baseline: about 35 ms per ZIP with one importer.</span></li>
        </ul>
        <p class="sl-side">One laptop-class machine (i5-14400, everything in Docker, k6 on the same host): read the ratios, not the absolute numbers. Method and every run are in <a href="${DEMO}/tree/main/benchmarks" target="_blank" rel="noopener noreferrer">benchmarks/<span class="sr-only"> (new tab)</span></a>. They were measured before the demo moved to core 2.0, on core 1.0 and PHP 8.4, and have not been repeated yet.</p>
        <p>For a service of your own, start smaller: <a href="https://github.com/slimfony/starter-template" target="_blank" rel="noopener noreferrer">slimfony/starter-template<span class="sr-only"> (new tab)</span></a> has the structure that every service needs (health checks, metrics, logs, a production image, CI) and no business logic.</p>
      </section>

      <section class="sl-sec sl-wrap" aria-labelledby="sl-o-h">
        <h2 id="sl-o-h"><span>§ 8</span> Install, versions and stability</h2>
        <pre class="sl-code"><code>composer require slimfony/core</code></pre>
        <p>Semantic Versioning covers the <code>&#64;api</code> classes and the contracts that are not classes: the metrics the core creates, the fields of a log line, the shape of an error response, the request attributes and route defaults, the environment variables and the <code>warmup</code> command. A breaking change to them is a new major version. <a href="${CORE}/blob/main/STABILITY.md" target="_blank" rel="noopener noreferrer">STABILITY.md<span class="sr-only"> (new tab)</span></a> lists what is and is not covered. <a href="${CORE}/blob/main/UPGRADE.md" target="_blank" rel="noopener noreferrer">UPGRADE.md<span class="sr-only"> (new tab)</span></a> says what each version asks of your code: version 2.0 needs PHP 8.6. The guide has a chapter each on production, the database, metrics and health, authentication, consumers and jobs, reliable processing, failure behaviour, sizing and the pitfalls of worker mode: <a href="${CORE}/tree/main/guide" target="_blank" rel="noopener noreferrer">guide/<span class="sr-only"> (new tab)</span></a>.</p>
      </section>
    </main>

    <footer class="sl-foot sl-wrap">
      <p class="sl-key"><b>Key.</b> Orange: the measured request. Hatched: refused, or not recommended. Black on white: everything else.</p>
      <p>slimfony/core {{ version }}, MIT-licensed. Every figure is from the project's README and the demo's benchmarks. Type: Source Sans 3, which the CV already serves, so there is no extra download, and the system monospace for code and figures. No trackers, no external requests.</p>
      <p>Made by József Szabó · <a href="${CORE}" target="_blank" rel="noopener noreferrer">Source<span class="sr-only"> (new tab)</span></a></p>
    </footer>
  `,
  styles: [`
    app-slimfony { display: block; min-height: 100vh; background: var(--bd); color: var(--ink); font: 400 1.0625rem/1.6 var(--font); font-variant-numeric: tabular-nums; color-scheme: light; }
    app-slimfony a { color: var(--ink); text-decoration: underline; text-decoration-thickness: 1.5px; text-underline-offset: .2em; }
    app-slimfony a:hover { background: var(--ink); color: var(--bd); }
    app-slimfony :focus-visible { outline: 3px solid var(--ink); outline-offset: 2px; }
    app-slimfony code { font: 400 .875em/1.5 var(--mono); }
    .sl-wrap { max-width: 92rem; margin: 0 auto; padding-left: clamp(1rem, 4vw, 3.5rem); padding-right: clamp(1rem, 4vw, 3.5rem); }
    .sl-skip { position: absolute; left: 1rem; top: -4rem; padding: .5rem 1rem; background: var(--ink); color: var(--bd) !important; }
    .sl-skip:focus { top: 1rem; z-index: 2; }
    .sl-top { display: flex; align-items: center; flex-wrap: wrap; gap: .25rem 1.5rem; padding-top: .75rem; padding-bottom: .75rem; border-bottom: 2px solid var(--ink); font: 400 .8125rem/1.4 var(--mono); }
    .sl-brand { margin: 0 auto 0 0; } .sl-brand b { font-weight: 700; } .sl-brand span { margin-left: .75rem; color: var(--ink-2); }
    .sl-top nav { display: flex; flex-wrap: wrap; align-items: center; gap: 0 1.25rem; }
    .sl-top nav a { display: inline-flex; align-items: center; gap: .5rem; min-height: 2.75rem; text-decoration: none; }
    .sl-top nav a:hover { background: none; color: var(--ink); text-decoration: underline; }
    .sl-intro { padding-top: clamp(2rem, 6vw, 4.5rem); padding-bottom: clamp(2rem, 5vw, 3.5rem); }
    .sl-eyebrow { margin: 0; font: 400 .75rem/1.5 var(--mono); letter-spacing: .08em; text-transform: uppercase; color: var(--ink-2); }
    app-slimfony h1 { margin: 1rem 0 0; max-width: 21ch; font: 700 clamp(2.25rem, 6vw, 4.75rem)/1.02 var(--font); letter-spacing: -.035em; }
    .sl-intro .sl-lead { max-width: 44rem; margin: 1.5rem 0 0; } .sl-who { max-width: 44rem; margin: 1rem 0 0; color: var(--ink-2); font-size: 1.125rem; } .sl-who b { color: var(--ink); }
    .sl-cta { display: flex; flex-wrap: wrap; align-items: center; gap: 1rem 1.5rem; margin: 2rem 0 0; }
    app-slimfony a.sl-btn { display: inline-flex; align-items: center; min-height: 2.75rem; padding: 0 1.25rem; background: var(--ink); color: var(--bd); text-decoration: none; font-weight: 700; }
    app-slimfony a.sl-btn:hover { background: var(--ink-2); }
    .sl-cmd { padding: .8rem 1.1rem; background: var(--panel); color: var(--ink); } .sl-cmd::before { content: "$ "; color: var(--ink-2); user-select: none; }
    .sl-hero { padding-top: 2.5rem; padding-bottom: clamp(3rem, 7vw, 6rem); border-top: 2px solid var(--ink); }
    .sl-hero > h2 { margin: 0 0 1.5rem; font: 700 1.25rem/1.3 var(--font); }
    .sl-abs { padding-top: clamp(3rem, 6vw, 5rem); padding-bottom: clamp(3rem, 6vw, 5rem); border-top: 2px solid var(--ink); }
    .sl-statement { max-width: 34ch; margin: 0; font: 700 clamp(1.75rem, 4.6vw, 3.75rem)/1.08 var(--font); letter-spacing: -.03em; }
    .sl-facts { max-width: 52rem; margin: 2.5rem 0 0; padding-left: 1.25rem; } .sl-facts li { margin: .5rem 0; } .sl-facts li::marker { color: var(--ink); }
    .sl-spec { display: grid; gap: 0; margin: 2.5rem 0 0; max-width: 56rem; border-top: 1px solid var(--ink); }
    .sl-spec div { display: grid; grid-template-columns: 11rem minmax(0, 1fr); gap: 1rem; padding: .5rem 0; border-bottom: 1px solid var(--rule); }
    @media (max-width: 40rem) { .sl-spec div { grid-template-columns: minmax(0, 1fr); gap: 0; } }
    .sl-spec dt { font: 400 .75rem/1.9 var(--mono); letter-spacing: .06em; text-transform: uppercase; color: var(--ink-2); } .sl-spec dd { margin: 0; }
    .sl-sec { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1rem 3rem; padding-top: 2.5rem; padding-bottom: 3.5rem; border-top: 1px solid var(--ink); }
    @media (min-width: 62rem) { .sl-sec { grid-template-columns: 12rem minmax(0, 1fr); } .sl-sec > h2 { position: sticky; top: 1rem; align-self: start; } .sl-sec > :not(h2) { grid-column: 2; } }
    .sl-sec > h2 { margin: 0; font: 700 1rem/1.3 var(--font); letter-spacing: -.01em; } .sl-sec > h2 span { display: block; margin-bottom: .25rem; font: 400 .6875rem/1 var(--mono); letter-spacing: .1em; text-transform: uppercase; color: var(--ink-2); }
    .sl-sec > :not(h2) { max-width: 60rem; margin-top: 0; margin-bottom: 0; }
    .sl-sec > .sl-two { max-width: 68rem; }
    .sl-lead { font-size: 1.25rem; line-height: 1.45; }
    .sl-two { display: grid; gap: 2.5rem; } @media (min-width: 64rem) { .sl-two { grid-template-columns: minmax(0, 28rem) minmax(0, 1fr); } }
    .sl-text > p:first-child { margin-top: 0; }
    .sl-side { padding-left: .75rem; border-left: 2px solid var(--ink); color: var(--ink-2); font-size: .9375rem; }
    .sl-tbl { width: 100%; border-collapse: collapse; font-size: .9375rem; }
    .sl-tbl th, .sl-tbl td { padding: .5rem .75rem .5rem 0; border-bottom: 1px solid var(--rule); text-align: left; vertical-align: top; }
    .sl-tbl thead th { border-bottom: 2px solid var(--ink); font: 400 .6875rem/1.4 var(--mono); letter-spacing: .08em; text-transform: uppercase; }
    .sl-tbl tbody th { font-weight: 400; } .sl-tbl td { overflow-wrap: anywhere; }
    .sl-n td { font: 400 .9375rem/1.5 var(--mono); white-space: nowrap; } .sl-n td.sl-gcol { white-space: normal; }
    .sl-hot td:nth-child(3) { font-weight: 700; }
    .sl-gcol { width: 9rem; } .sl-tbl thead th.sl-nc { text-transform: none; } .sl-gcol i { display: block; height: .75rem; width: calc(var(--w, 0) * 100%); min-width: 2px; background: var(--signal); }
    @media (max-width: 44rem) { .sl-s td { white-space: normal; font-size: .8125rem; } .sl-s th, .sl-s td { padding-right: .3rem; } .sl-gcol { display: none; } .sl-n td { padding-right: .4rem; } }
    .sl-gauge { display: flex; height: .9rem; border: 1.5px solid var(--ink); } .sl-gauge i { flex: var(--a); background: var(--panel); } .sl-gauge u { flex: var(--b); text-decoration: none; background: repeating-linear-gradient(135deg, var(--ink) 0 1.5px, transparent 1.5px 6px); }
    .sl-list { padding-left: 1.25rem; } .sl-list li { margin: .45rem 0; } .sl-list li::marker { color: var(--ink); }
    .sl-fn { margin: 0; padding: 0; list-style: none; font-size: .8125rem; color: var(--ink-2); } app-slimfony sup { font: 700 .7em/1 var(--mono); }
    .sl-cols { columns: 20rem 2; column-gap: 3rem; } .sl-cols p { margin: 0 0 1.25rem; break-inside: avoid; } .sl-cols p:first-child { margin-top: 0; }
    .sl-no { padding: 1.5rem; border: 2px solid var(--ink); background: repeating-linear-gradient(135deg, var(--panel) 0 10px, var(--bd) 10px 20px); } .sl-no p { margin: 0 0 .75rem; max-width: 46rem; background: var(--bd); padding: .25rem .5rem; } .sl-no p:last-child { margin: 0; }
    .sl-code { margin: 1rem 0; padding: .85rem 1rem; background: var(--ink); color: var(--bd); overflow-x: auto; max-width: 100%; } .sl-code code { white-space: pre-wrap; overflow-wrap: anywhere; color: var(--bd); }
    .sl-nums { list-style: none; margin: 2rem 0 !important; padding: 0; display: grid; gap: 1.5rem 2rem; grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr)); max-width: 68rem !important; }
    .sl-nums b { display: block; font: 700 clamp(2.5rem, 6vw, 4.5rem)/.9 var(--font); letter-spacing: -.05em; border-top: 3px solid var(--ink); padding-top: .5rem; } .sl-nums span { display: block; margin-top: .5rem; font-size: .875rem; color: var(--ink-2); }
    .sl-foot { padding-top: 2rem; padding-bottom: 4rem; border-top: 2px solid var(--ink); color: var(--ink-2); font-size: .9375rem; } .sl-foot p { margin: .25rem 0 .75rem; max-width: 60rem; } .sl-key b { color: var(--ink); }
  `],
})
export class SlimfonyPage {
  protected readonly version = SL_VERSION;
  protected readonly shifts = SHIFTS;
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
    meta.addTag({ name: 'theme-color', media: '(prefers-color-scheme: light)', content: '#f5f5f1' });
    meta.addTag({ name: 'theme-color', media: '(prefers-color-scheme: dark)', content: '#0e0e0c' });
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
