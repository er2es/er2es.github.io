import { DOCUMENT } from '@angular/common';
import { Component, ViewEncapsulation, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { DEVTO_URL, SITE_URL } from '../content/model';
import { ThemeSwitch } from '../core/theme-switch';
import { FuzzDemo } from './demo';
import { FuzzAdmin } from './easyadmin';
import { FuzzLinkage } from './linkage';

export const FZ_VERSION = '1.2.8';
const REPO = 'https://github.com/er2es/fuzzphony';
const DOCS = `${REPO}/blob/main/docs`;
const URL = `${SITE_URL}/fuzzphony/`;
const TITLE = 'Fuzzphony: fuzzy search for PHP and Symfony, inside PostgreSQL';
const DESC = 'Typo-tolerant, accent-insensitive, ranked full-text search with filters and a real query language, inside the PostgreSQL you already run. No search service, no second copy of your data. MIT.';

/** The Fuzzphony page, English only: a printer's galley proof. Standalone: it shares nothing with the CV page but the build. */
@Component({
  selector: 'app-fuzzphony',
  imports: [FuzzAdmin, FuzzDemo, FuzzLinkage, ThemeSwitch],
  encapsulation: ViewEncapsulation.None,
  template: `
    <a class="fz-skip" href="#fz-main">Skip to the content</a>
    <header class="fz-bar fz-wrap">
      <p class="fz-brand"><b>Fuzzphony</b> <span>v{{ version }} · MIT</span></p>
      <nav aria-label="Project">
        <a href="${REPO}" target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true" focusable="false"><path d="M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z" /></svg>GitHub<span class="sr-only"> (new tab)</span></a>
        <a href="${REPO}/tree/main/demo" target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M8 5v14l11-7z" /></svg>Demo<span class="sr-only"> (new tab)</span></a>
        <a href="https://packagist.org/packages/fuzzphony/fuzzphony" target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 2.5l8.5 4.5v10L12 21.5 3.5 17V7z M3.5 7L12 11.5 20.5 7 M12 11.5v10" /></svg>Packagist<span class="sr-only"> (new tab)</span></a>
        <app-theme-switch />
        </nav>
    </header>

    <main id="fz-main" tabindex="-1">
      <section class="fz-hero fz-wrap" aria-labelledby="fz-h1">
        <div class="fz-hl">
          <p class="fz-eyebrow">PHP library · Symfony bundle · PostgreSQL</p>
          <h1 id="fz-h1">Typo-tolerant search for PHP, inside the PostgreSQL you already run</h1>
          <p class="fz-intro">A customer types <em>wireles mouse</em> or <em>kavefozo</em> and still finds the product. Fuzzphony adds ranked, accent-insensitive search with filters, facets and a query language to an application that already uses PostgreSQL. You do not run Elasticsearch or Meilisearch, and you do not keep a second copy of your data in step.</p>
          <p class="fz-cta"><code class="fz-code fz-one">composer require fuzzphony/fuzzphony</code><a class="fz-btn" href="${DOCS}/README.md" target="_blank" rel="noopener noreferrer">Read the documentation<span class="sr-only"> (new tab)</span></a></p>
        </div>
        <p class="fz-note fz-facts">MIT · PHP 8.4+ · PostgreSQL 15+. Symfony 7.4+ is optional: plain PHP works too.</p>
      </section>

      <section class="fz-sec fz-wrap" aria-labelledby="fz-proof-h">
        <span class="fz-n" aria-hidden="true"></span>
        <div class="fz-main fz-hr">
          <h2 id="fz-proof-h">Try it on a small catalogue</h2>
          <p>Type a misspelled word. Red marks what Fuzzphony had to correct; yellow marks the text that matched. It runs in your browser, on the same matching rules as the library.</p>
          <app-fz-demo />
        </div>
        <p class="fz-note">Marks: <b>^</b> a missing letter, a struck letter replaced, a wavy line for two letters swapped, a dotted line for an accent or a kana form.</p>
      </section>

      <section class="fz-sec fz-wrap" aria-labelledby="fz-side-h">
        <span class="fz-n" aria-hidden="true">01</span>
        <div class="fz-main">
          <h2 id="fz-side-h">Your tables are not touched</h2>
          <p>The index lives in a sidecar table next to yours. No column is added to your tables; with <code>schema: fuzzphony</code> not even a table lands in your schema. It suits the legacy system, the ERP, the tables another team owns.</p>
          <div class="fz-side" role="img" aria-label="Your table product on the left, never altered; the Fuzzphony sidecar table on the right, kept in step by a trigger or a queue.">
            <div><h3>product</h3><p>yours · never altered</p><ul><li>id</li><li>name</li><li>price</li><li>in_stock</li></ul></div>
            <p class="fz-link"><span>trigger</span><span>or queue</span></p>
            <div class="fz-car"><h3>sidecar</h3><p>Fuzzphony's · the index</p><ul><li>id</li><li>folded text</li><li>trigrams</li><li>full-text vector</li></ul></div>
          </div>
          <p>With <code>sync: trigger</code> a row and its index entry change in one transaction; with the queue, within one worker batch. A search runs inside your transaction.</p>
        </div>
        <p class="fz-note">No dual write. No search service to run, feed, back up or secure.</p>
      </section>

      <section class="fz-sec fz-wrap" aria-labelledby="fz-key-h">
        <span class="fz-n" aria-hidden="true">02</span>
        <div class="fz-main">
          <h2 id="fz-key-h">Query syntax</h2>
          <p>People who search can use operators if they want to. A broken query never throws an error: it is repaired and reported as a warning.</p>
          <table class="fz-tbl">
            <caption class="sr-only">Query syntax</caption>
            <thead><tr><th scope="col">Type</th><th scope="col">Means</th></tr></thead>
            <tbody>
              <tr><td><code>wireless mouse</code></td><td>both words</td></tr>
              <tr><td><code>"wireless mouse"</code></td><td>the exact phrase</td></tr>
              <tr><td><code>mouse OR trackpad</code></td><td>either (also <code>|</code>)</td></tr>
              <tr><td><code>-cable</code></td><td>without (also <code>NOT</code>, <code>!</code>)</td></tr>
              <tr><td><code>keyb*</code></td><td>a prefix</td></tr>
              <tr><td><code>brand:logitech</code></td><td>only in that field</td></tr>
              <tr><td><code>(mouse OR trackpad) -cable</code></td><td>grouping</td></tr>
            </tbody>
          </table>
        </div>
        <p class="fz-note">Typos are forgiven per word: one slip from four letters, two from eight.</p>
      </section>

      <section class="fz-sec fz-wrap" aria-labelledby="fz-who-h">
        <span class="fz-n" aria-hidden="true">03</span>
        <div class="fz-main">
          <h2 id="fz-who-h">Hidden fields stay hidden</h2>
          <p>A tenant-scoped index refuses a search without a tenant. A field can be granted to a role, and a field a viewer may not see is not matched, ranked, highlighted, counted or suggested from. The tests prove that a hidden field cannot change a restricted viewer's results.</p>
        </div>
        <p class="fz-note">Search text is bound as a parameter; highlights are escaped. <a href="${DOCS}/security.md" target="_blank" rel="noopener noreferrer">Security<span class="sr-only"> (new tab)</span></a></p>
      </section>

      <section class="fz-sec fz-wrap" aria-labelledby="fz-adm-t">
        <span class="fz-n" aria-hidden="true">04</span>
        <div class="fz-main">
          <h2 id="fz-adm-t">EasyAdmin: the search box of your admin lists</h2>
          <p>One line of configuration, and the search of your EasyAdmin lists forgives typing mistakes, ignores accents and puts the best row first. There is no index to define, and your CRUD controllers stay as they are. Switch it on and off here:</p>
          <app-fz-admin />
          <pre class="fz-code"><code># config/packages/fuzzphony.yaml
fuzzphony:
    easyadmin: true</code></pre>
          <p>Then one command creates and fills the indexes:</p>
          <pre class="fz-code"><code>bin/console fuzzphony:easyadmin <span class="fz-nb">--apply</span></code></pre>
          <ul class="fz-list">
            <li><b>What EasyAdmin finds is still found</b>, in the middle of a word too. A mistake is forgiven only when no row contains the text, so the lists do not get noisier.</li>
            <li><b>Permissions, filters, sorting, paging and the autocomplete of association fields work as before.</b> A field that the person may not see is not searched for them.</li>
            <li><b>Nobody waits for an index.</b> Until a list has one, EasyAdmin's own search answers. You can switch it on in an admin that has been in use for years, and fill the large tables in the background.</li>
            <li><b>A row that was just saved is found at once</b>, and no worker is needed for it.</li>
          </ul>
        </div>
        <p class="fz-note">New in 1.2.7. For EasyAdmin 4.29.18 or 5.10.4 and later, with Doctrine ORM. An index takes disk space, several times that of the table it searches. <a href="${DOCS}/easyadmin.md" target="_blank" rel="noopener noreferrer">EasyAdmin<span class="sr-only"> (new tab)</span></a></p>
      </section>

      <section class="fz-sec fz-wrap" aria-labelledby="fz-link-h">
        <span class="fz-n" aria-hidden="true">05</span>
        <div class="fz-main">
          <h2 id="fz-link-h">Record linkage: is this person already in the register?</h2>
          <p>Search finds a row. Linkage decides whether two rows describe the same person or company. It copes with nicknames and married names, typos, a swapped day and month, a missing field, a company renamed or re-formed. It scores a pair of rows field by field, with a Fellegi-Sunter model, in bits, so every answer explains itself.</p>
          <app-fz-link />
          <p>Each pair ends as a match, a pair for review, or a non-match. It finds its candidates in the sidecar index of your search index, so a lookup costs about as much as a search. You get the lookup, a batch deduplication into clusters, a review queue with decisions and a hash-chained audit log, weights trained on your own data without any labels, and the tools a register needs: erasure, subject access, retention. Hungarian and English name rules and identifier checksums are included, with an opt-in place gazetteer and a fold for Japanese, Chinese and Korean text.</p>
          <p>It is opt-in. Without a linkage profile nothing is built, and nothing changes in your search.</p>
        </div>
        <p class="fz-note">Experimental: no backward-compatibility promise yet. Measured on public benchmark data (real names, synthetic duplicates): pairwise precision 98.8 % and recall 83.5 % on 100,000 rows, F1 90.5. There is no open labelled Hungarian data, so no Hungarian accuracy claim is made. Measure on yours with <code>fuzzphony:linkage:evaluate</code>. <a href="${DOCS}/linkage.md" target="_blank" rel="noopener noreferrer">Linkage<span class="sr-only"> (new tab)</span></a> · <a href="${DOCS}/linkage-accuracy.md" target="_blank" rel="noopener noreferrer">accuracy<span class="sr-only"> (new tab)</span></a></p>
      </section>

      <section class="fz-sec fz-wrap" aria-labelledby="fz-set-h">
        <span class="fz-n" aria-hidden="true">06</span>
        <div class="fz-main">
          <h2 id="fz-set-h">Install and first search</h2>
          <pre class="fz-code"><code>composer require fuzzphony/fuzzphony</code></pre>
          <p>In Symfony, add the bundle to <code>config/bundles.php</code>:</p>
          <pre class="fz-code"><code>Fuzzphony\\Bundle\\FuzzphonyBundle::class => ['all' => true],</code></pre>
          <p>Then create the index, fill it, check it and search:</p>
          <pre class="fz-code"><code>bin/console fuzzphony:schema --apply
bin/console fuzzphony:reindex products
bin/console fuzzphony:doctor
bin/console fuzzphony:search products 'wireles mouse' -w "price&lt;=20000"</code></pre>
        </div>
        <p class="fz-note">PHP 8.4+, PostgreSQL 15+ with <code>pg_trgm</code> and <code>unaccent</code>. Symfony 7.4+ is optional: plain PHP works too. <code>fuzzphony:doctor</code> checks all of it and prints the fix.</p>
      </section>

      <section class="fz-sec fz-wrap" aria-labelledby="fz-demo-h">
        <span class="fz-n" aria-hidden="true">07</span>
        <div class="fz-main">
          <h2 id="fz-demo-h">Run the demo on your machine</h2>
          <p>The repository has a complete demo application: a product catalogue of 500,000 rows (1,000,000 with the large profile) in PostgreSQL, with search, relevance, language and tuning pages. Every search shows the SQL and the query plan it ran.</p>
          <pre class="fz-code"><code>git clone {{ cloneUrl }}
cd fuzzphony/demo
./up.sh</code></pre>
          <p>Then open <code>http://localhost:8000</code>. It needs Docker, and the repository, not the Composer package: the demo is not installed with the library.</p>
          <p><a href="${REPO}/tree/main/demo" target="_blank" rel="noopener noreferrer">The demo folder on GitHub<span class="sr-only"> (new tab)</span></a> · <a href="${DOCS}/screenshots.md" target="_blank" rel="noopener noreferrer">screenshots<span class="sr-only"> (new tab)</span></a></p>
        </div>
        <p class="fz-note">A local showcase, not a production template: it shows its SQL on purpose and ships throwaway secrets. Do not expose it to the internet as it is.</p>
      </section>

      <section class="fz-sec fz-wrap" aria-labelledby="fz-err-h">
        <span class="fz-n" aria-hidden="true">08</span>
        <div class="fz-main">
          <h2 id="fz-err-h">What it does not do</h2>
          <ul class="fz-list">
            <li>Typo tolerance is trigram-based: it compares letters, not meaning, so it cannot tell a typo from a look-alike word. <em>cable</em> also finds <em>table</em>.</li>
            <li>It matches whole words and the beginnings of words, not any fragment from the middle: it does not replace <code>LIKE '%…%'</code> where a part-number fragment must be found. (The EasyAdmin integration does find any part of a word.)</li>
            <li>PostgreSQL only. Not for analytics-style aggregations, and not for semantic or vector search.</li>
            <li>Measured up to a million documents per index. Beyond a few million, measure first.</li>
            <li>Record linkage and the CJK analyzer are experimental and say so: they carry no backward-compatibility promise yet.</li>
          </ul>
        </div>
        <p class="fz-note">Every limit, with what to do about it: <a href="${DOCS}/limitations.md" target="_blank" rel="noopener noreferrer">limitations<span class="sr-only"> (new tab)</span></a></p>
      </section>

      <section class="fz-sec fz-wrap" aria-labelledby="fz-how-h">
        <span class="fz-n" aria-hidden="true">09</span>
        <div class="fz-main">
          <h2 id="fz-how-h">How it is tested</h2>
          <p>Fuzzphony is built in an agentic workflow, with AI agents doing the work under human review, and it is tested harder than that sounds like it should need. The test suites are extensive; mutation testing checks that the tests would notice a change, PHPStan runs at its strictest level, Deptrac enforces the architecture rules, and independent reviews hunt for what the tests miss: tenant isolation, hidden fields, escaping.</p>
          <p>Every release carries a source tarball, checksums and a signed build provenance attestation.</p>
        </div>
        <p class="fz-note">One such review found a cross-tenant leak that a high mutation score had not: <a href="${DEVTO_URL}" target="_blank" rel="noopener noreferrer">the write-up is on dev.to<span class="sr-only"> (new tab)</span></a>.</p>
      </section>
    </main>

    <footer class="fz-foot fz-wrap">
      <p>Fuzzphony {{ version }}, MIT-licensed. Set in Source Sans. No trackers, no external requests.</p>
      <p>Made by József Szabó · <a href="${REPO}" target="_blank" rel="noopener noreferrer">Source<span class="sr-only"> (new tab)</span></a></p>
    </footer>
  `,
  styles: [`
    app-fuzzphony { display: block; overflow-x: clip; min-height: 100vh; background: var(--paper); color: var(--ink); font: 400 1.125rem/1.6 var(--font); }
    app-fuzzphony a { color: inherit; text-decoration: underline; text-decoration-color: var(--red); text-decoration-thickness: 2px; text-underline-offset: .2em; }
    app-fuzzphony a:hover { background: var(--mark); color: var(--on-mark); }
    app-fuzzphony :focus-visible { outline: 2px solid var(--red); outline-offset: 3px; }
    app-fuzzphony em { font-style: italic; }
    app-fuzzphony code { font: 400 .875em/1.5 var(--mono); }
    .fz-wrap { max-width: 82rem; margin: 0 auto; padding-left: clamp(1rem, 4vw, 3rem); padding-right: clamp(1rem, 4vw, 3rem); }
    .fz-skip { position: absolute; left: 1rem; top: -4rem; padding: .5rem 1rem; background: var(--ink); color: var(--paper) !important; }
    .fz-skip:focus { top: 1rem; z-index: 2; }
    .fz-bar { display: flex; justify-content: space-between; align-items: baseline; gap: 1rem; flex-wrap: wrap; padding-top: 1.25rem; padding-bottom: 1.25rem; border-bottom: 2px solid var(--ink); font: 600 .8125rem/1.4 var(--font); letter-spacing: .12em; text-transform: uppercase; }
    .fz-brand { margin: 0; } .fz-brand span { margin-left: .75rem; color: var(--ink-2); }
    .fz-bar nav { display: flex; flex-wrap: wrap; align-items: center; gap: 0 1.5rem; margin-left: auto; }
    .fz-bar nav a { display: inline-flex; align-items: center; gap: .5rem; text-decoration: none; padding: .75rem 0; } .fz-bar nav a:hover { text-decoration: underline; background: none; color: inherit; }
    .fz-hero { position: relative; display: grid; grid-template-columns: 3rem minmax(0, 38rem) minmax(0, 17rem); column-gap: 2.5rem; align-items: end; padding-top: clamp(3rem, 8vw, 6rem); padding-bottom: clamp(3rem, 8vw, 6rem); }
    .fz-hl { grid-column: 1 / 3; }
    .fz-hr > h2 { margin-bottom: .5rem; }
    .fz-hr > p { margin: 0; }
    .fz-eyebrow { margin: 0; font: 600 .8125rem/1.4 var(--font); letter-spacing: .12em; text-transform: uppercase; color: var(--ink-2); }
    app-fuzzphony h1, app-fuzzphony h2 { font-family: inherit; }
    h1 { text-wrap: balance; max-width: 20ch; margin: 1rem 0 0; font-weight: 500; font-size: clamp(2.25rem, 6.5vw, 4.5rem); line-height: 1.04; }
    .fz-intro { max-width: 40rem; margin: 1.75rem 0 0; color: var(--ink-2); font-size: 1.25rem; }
    .fz-cta { display: flex; flex-wrap: wrap; align-items: center; gap: 1rem 1.5rem; margin: 2.5rem 0 0; }
    .fz-code { padding: .6rem .9rem; background: var(--wash); border-left: 3px solid var(--ink); overflow-x: auto; max-width: 100%; }
    .fz-one { background: var(--ink); color: var(--paper); border: 0; padding: .8rem 1.1rem; } .fz-one::before { content: '$ '; opacity: .65; user-select: none; }
    pre.fz-code { margin: 1rem 0; padding: .9rem 1rem; } pre.fz-code code { white-space: pre-wrap; overflow-wrap: anywhere; }
    .fz-btn { display: inline-flex; align-items: center; min-height: 2.75rem; padding: 0 1.25rem; background: transparent; color: var(--ink) !important; border: 2px solid var(--ink); text-decoration: none !important; font: 600 .8125rem/1 var(--font); letter-spacing: .12em; text-transform: uppercase; }
    .fz-nb { white-space: nowrap; }
    .fz-btn:hover { background: var(--ink) !important; color: var(--paper) !important; }
    .fz-sec { position: relative; display: grid; grid-template-columns: 3rem minmax(0, 38rem) minmax(0, 17rem); column-gap: 2.5rem; padding-top: 4rem; padding-bottom: 4rem; border-top: 1px solid var(--rule); }
    .fz-n { padding-top: .6rem; font: 400 .8125rem/1 var(--mono); color: var(--ink-2); }
    .fz-main > *:first-child { margin-top: 0; }
    h2 { margin: 0 0 1rem; font-size: clamp(2rem, 5vw, 3.25rem); line-height: 1.05; font-weight: 500; letter-spacing: -.02em; }
    h3 { margin: 0; font: 600 .8125rem/1.4 var(--mono); letter-spacing: .04em; }
    .fz-note::before { content: '¶'; display: block; margin-bottom: .15rem; color: var(--red); font-weight: 600; }
    .fz-note { align-self: start; margin: .5rem 0 0; padding-left: .75rem; border-left: 2px solid var(--red); color: var(--ink-2); font-size: 1rem; line-height: 1.5; }
    .fz-tbl { width: 100%; margin-top: 1.5rem; border-collapse: collapse; font-size: 1rem; }
    .fz-tbl th { text-align: left; padding: .5rem 0; border-bottom: 2px solid var(--ink); font: 600 .75rem/1 var(--font); letter-spacing: .12em; text-transform: uppercase; }
    .fz-tbl td { padding: .6rem 1rem .6rem 0; border-bottom: 1px solid var(--rule); vertical-align: top; }
    .fz-pair caption { padding-bottom: .5rem; text-align: left; font-style: italic; font-size: .9375rem; line-height: 1.4; color: var(--ink-2); caption-side: top; }
    .fz-pair tbody th { padding: .6rem 1rem .6rem 0; border-bottom: 1px solid var(--rule); font: 400 .875rem/1.5 var(--mono); text-align: left; vertical-align: top; }
    .fz-lv { font: 600 .75rem/1.9 var(--font); letter-spacing: .1em; text-transform: uppercase; color: var(--ink-2); }
    .fz-ex { color: var(--ink); } .fz-no { color: var(--red-t); }
    .fz-list { margin: 1rem 0 0; padding-left: 1.25rem; } .fz-list li { margin: .6rem 0; padding-left: .25rem; } .fz-list li::marker { color: var(--red); content: '¶  '; }
    .fz-side { display: grid; grid-template-columns: 1fr auto 1fr; align-items: stretch; gap: .5rem; margin: 1.5rem 0; font-family: var(--mono); }
    .fz-side > div { padding: .75rem; border: 1px solid var(--ink); } .fz-side p { margin: 0; font-size: .75rem; color: var(--ink-2); }
    .fz-side ul { margin: .75rem 0 0; padding: 0; list-style: none; font-size: .8125rem; } .fz-side li { padding: .2rem 0; border-top: 1px solid var(--rule); }
    .fz-car { border-style: dashed !important; border-color: var(--red) !important; }
    .fz-link { display: grid; align-content: center; justify-items: center; gap: .25rem; font-size: .6875rem !important; text-transform: uppercase; letter-spacing: .08em; } .fz-link::before { content: ''; width: 2.25rem; height: 2px; background: var(--red); order: 1; } .fz-link span:last-child { order: 2; }
    .fz-foot { padding-top: 3rem; padding-bottom: 4rem; border-top: 2px solid var(--ink); color: var(--ink-2); font-size: 1rem; } .fz-foot p { margin: .25rem 0; }
    @media (max-width: 62rem) { .fz-hero { grid-template-columns: 1fr; } .fz-hl { grid-column: 1; } .fz-facts { margin-top: 1.5rem; } .fz-sec { grid-template-columns: 2.5rem minmax(0, 1fr); column-gap: 1rem; } .fz-note { grid-column: 2; margin-top: 1.5rem; } }
    @media (max-width: 40rem) { .fz-sec { grid-template-columns: minmax(0, 1fr); padding-top: 2.5rem; padding-bottom: 2.5rem; } .fz-n { display: none; } .fz-note { grid-column: 1; } .fz-side { grid-template-columns: 1fr; } .fz-link::before { width: 2px; height: 1.25rem; } }
    /* one row for the name and the switch, one for the links, whatever the width of the font: the page must not jump when the font arrives */
    @media (max-width: 42rem) { .fz-bar { position: relative; } .fz-bar nav { flex-basis: 100%; gap: 0 1rem; margin-left: 0; } .fz-bar app-theme-switch { position: absolute; top: .45rem; right: clamp(1rem, 4vw, 3rem); } }
  `],
})
export class FuzzphonyPage {
  protected readonly version = FZ_VERSION;
  protected readonly cloneUrl = `${REPO}.git`;

  constructor() {
    inject(Title).setTitle(TITLE);
    const meta = inject(Meta);
    const doc = inject(DOCUMENT);
    doc.documentElement.lang = 'en';
    doc.head.querySelectorAll('meta[name="theme-color"], link[rel="canonical"], link[rel="alternate"][hreflang], script[data-ld]').forEach((n) => n.remove());
    for (const [attr, key, content] of [
      ['name', 'description', DESC], ['property', 'og:title', TITLE], ['property', 'og:description', DESC], ['property', 'og:type', 'website'],
      ['property', 'og:url', URL], ['property', 'og:locale', 'en_US'], ['property', 'og:site_name', 'Fuzzphony'], ['name', 'twitter:card', 'summary'],
    ] as const) {
      meta.updateTag({ [attr]: key, content }, `${attr}='${key}'`);
    }
    meta.addTag({ name: 'theme-color', media: '(prefers-color-scheme: light)', content: '#f4f0e6' });
    meta.addTag({ name: 'theme-color', media: '(prefers-color-scheme: dark)', content: '#161512' });
    const link = doc.createElement('link');
    link.rel = 'canonical';
    link.href = URL;
    doc.head.appendChild(link);
    const ld = doc.createElement('script');
    ld.type = 'application/ld+json';
    ld.setAttribute('data-ld', '');
    ld.textContent = JSON.stringify({
      '@context': 'https://schema.org', '@type': 'SoftwareSourceCode', name: 'Fuzzphony', description: DESC, url: URL,
      codeRepository: REPO, programmingLanguage: 'PHP', license: 'https://opensource.org/licenses/MIT', inLanguage: 'en',
    });
    doc.head.appendChild(ld);
  }
}
