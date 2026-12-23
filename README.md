# er2es.github.io

[![CI](https://github.com/er2es/er2es.github.io/actions/workflows/ci.yml/badge.svg)](https://github.com/er2es/er2es.github.io/actions/workflows/ci.yml)
[![codecov](https://codecov.io/gh/er2es/er2es.github.io/graph/badge.svg)](https://codecov.io/gh/er2es/er2es.github.io)
[![Angular](https://img.shields.io/badge/Angular-22-DD0031?logo=angular&logoColor=white)](https://angular.dev)
[![License: MIT](https://img.shields.io/badge/code-MIT-blue)](LICENSE)

[![Open in GitHub Codespaces](https://github.com/codespaces/badge.svg)](https://codespaces.new/er2es/er2es.github.io)

Personal CV site of József Szabó, in English (`/`) and Hungarian (`/hu/`), with a page each for two of the
author's open-source projects (`/fuzzphony/` and `/slimfony/`, in English). Live at <https://er2es.github.io>.

## Stack

- Angular 22 (standalone components, signals, zoneless), TypeScript, SCSS
- Static prerender (SSG) with hydration, no server at runtime
- No UI library, one self-hosted variable font (Source Sans 3, OFL), no analytics, no cookies, no third-party requests (the list of the author's dev.to articles is fetched while the site is built, not by the visitor's browser)
- Strict Content Security Policy as a `<meta>` tag: scripts only from the site itself or by hash, written into the pages at build time
- Quality gates: type check (strict TypeScript, strict Angular templates), ESLint with angular-eslint, Vitest (unit), Playwright and axe-core (end-to-end and accessibility), Lighthouse (performance gate)

## Layout

| Path | What it is |
|---|---|
| `app/` | Angular workspace: sources, tests, build and quality scripts |
| `docs/` | The built site: output of `npm run build`, not in the repository. The CI builds, tests and deploys its own |

## Commands

Run from `app/` (Node 24.15 or newer, see `.nvmrc`). There is also a dev container: open the repository in GitHub
Codespaces and everything is installed.

| Command | What it does |
|---|---|
| `npm install` | Install dependencies |
| `npm start` | Development server on <http://localhost:4200> |
| `npm run build` | Build and prerender into `../docs`; `preview`, `e2e` and `lighthouse` work on this build, so run it first |
| `npm run preview` | Serve `../docs` the way GitHub Pages does (compression, short cache) on port 4300 |
| `npm run typecheck` | Type check of the app, its templates, the unit tests and the end-to-end tests |
| `npm run lint` | ESLint (TypeScript, Angular templates and their accessibility rules) |
| `npm test` | Unit tests |
| `npm run test:coverage` | Unit tests with coverage of the logic layer (`core`, `graph`, `content`, search, skill matching and the calculations of the project pages) |
| `npm run e2e` | End-to-end tests with an accessibility scan, both languages and the project pages |
| `npm run check:contrast` | Fails if a text or accent colour pair of either theme falls below 7:1 (WCAG AAA), or if the dark tokens are not mirrored in `index.html` |
| `npm run check:design` | Fails if a component or stylesheet breaks the [design rules](#design-rules): a corner, a transition or a state colour that is not a token |
| `npm run articles` | Fetch the list of dev.to articles into `src/app/content/articles.data.ts` |
| `npm run card` | Draw the social cards (link previews) again after the name or the role line has changed |
| `npm run lighthouse` | Lighthouse on `/`, `/hu/`, `/fuzzphony/` and `/slimfony/`, mobile and desktop; needs `npm run preview` running |
| `npm run verify` | All gates in one go: types, lint, unit, contrast, design rules, privacy, build, end-to-end, Lighthouse |

## Design rules

The look is one system, kept in tokens (`app/src/styles/_tokens.scss`) rather than numbers scattered over the components.
`npm run check:design` (`app/scripts/check-design.mjs`) reads the styles of every component and stylesheet and fails the build
when one of these rules is broken:

| Rule | What it means |
| --- | --- |
| Corners are tokens | `--radius` (22 px, surfaces and tiles), `--r-ctl` (16 px, a control inside a surface), `--r-pop` (10 px, tooltips and notes), or a full round (`999px`, `50%`). Only tiny shapes, up to 6 px, have their own |
| Transitions use duration tokens | `--dur-tap` 80 ms (a press goes in), `--dur-press` 150 ms, `--dur-fade` 200 ms, `--dur-short` 250 ms, `--dur-med` 400 ms, `--dur-ring` 600 ms, `--dur-long` 700 ms, `--dur-play` 900 ms. A transition never carries a number of milliseconds |
| Fades use `--dur-fade` | A transition of opacity or of a colour alone lasts `--dur-fade`, the one duration reduced motion leaves alone (it removes movement, not fades). The long arrivals of a whole scene stay on the movement tokens |
| Keyframe names are unique | The global stylesheets never define the same `@keyframes` twice: animation names are global and the later one silently wins |
| Short animations use them too | An animation under a second lasts a duration token; long and endless ones (the backdrop, an icon's own movement) are free |
| States use tint tokens | Hover, pressed, selected and current are painted with `--tint-hover`, `--tint-press`, `--tint-current`, `--tint-accent` and `--tint-accent-strong`, never with a colour mixed on the spot. Resting rings and fills are `--ring`, `--ring-accent`, `--veil` and `--glint` |

Beside these, text and accent colours keep a contrast of at least 7:1 in both themes (`npm run check:contrast`), and every
motion is switched off or reduced under `prefers-reduced-motion`.

## Continuous integration

Every push to `main` and every pull request runs types, lint, unit tests with coverage (reported to Codecov), the
colour-contrast check, the design-rules check, the build and the end-to-end tests on that build in GitHub Actions.
Coverage counts the logic layer; the components are exercised by the Playwright tests, which are not part of that number.

The site is deployed by the same workflow: the very files that the end-to-end tests ran on are handed to a `deploy` job,
which publishes them to GitHub Pages, and only from `main` (a pull request never deploys). Pages is set to deploy from
Actions, so nothing publishes without the checks having passed.

On `main` the list of dev.to articles is fetched before the build. A second workflow (`articles.yml`) looks at dev.to four
times a day and starts the first one only if the list differs from the one on the site, so a new article appears within
about six hours without a release; `gh workflow run ci.yml` brings it at once. If dev.to does not answer, a push goes out
with the list in the repository, and any other run stops and leaves the site as it is.

The actions are pinned to a commit; Dependabot keeps them, and the npm packages, up to date.

## Release

On a branch: `npm version X.Y.Z --no-git-tag-version`, `npm run articles` and `npm run verify` (it also updates the test
counts that the site shows, `app/test-counts.json`), then open a pull request. When the checks are green, squash-merge it:
the workflow on `main` builds and checks the site again and then deploys it. Then create the GitHub release `vX.Y.Z`, which
the footer of the site links to.

`npm run portrait` and `npm run check:privacy` read local source material that is not part of this repository, so they, and
`npm run verify` that runs both, only work on the author's machine. Anywhere else run the other checks one by one, as the
CI does.

## License

The code is MIT-licensed (`LICENSE`). The personal content of the site, meaning its texts and photographs, is not: see
`LICENSE-CONTENT.md`.
