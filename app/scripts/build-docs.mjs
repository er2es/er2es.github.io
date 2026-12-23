import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { withCsp } from './csp.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, '..', 'docs');
const built = join(root, 'dist', 'cv', 'browser');

if (basename(out) !== 'docs') throw new Error(`refusing to clean ${out}`);

// facts shown on the easter egg sheet: the real toolchain of this very build
const counts = existsSync(join(root, 'test-counts.json')) ? JSON.parse(readFileSync(join(root, 'test-counts.json'), 'utf8')) : { unit: 0, e2e: 0 };
const ts = JSON.parse(readFileSync(join(root, 'node_modules', 'typescript', 'package.json'), 'utf8')).version;
const version = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version;
writeFileSync(
  join(root, 'src', 'app', 'egg', 'build-info.ts'),
  `/** Overwritten by scripts/build-docs.mjs on every build. */\nexport const BUILD = { date: '${new Date().toISOString().slice(0, 10)}', typescript: '${ts}', node: '${process.version}', version: '${version}', unit: ${counts.unit}, e2e: ${counts.e2e}, coverage: ${counts.coverage ?? 0} };\n`,
);

execFileSync(
  process.execPath,
  [join(root, 'node_modules', '@angular', 'cli', 'bin', 'ng.js'), 'build'],
  { cwd: root, stdio: 'inherit' },
);
if (!existsSync(join(built, 'index.html'))) throw new Error('ng build produced no index.html');

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
cpSync(built, out, { recursive: true });
rmSync(join(out, 'index.csr.html'), { force: true });
// the licence notices of the bundled libraries (the build writes them beside, not inside, the browser folder)
const licences = join(root, 'dist', 'cv', '3rdpartylicenses.txt');
if (existsSync(licences)) cpSync(licences, join(out, '3rdpartylicenses.txt'));

// which list of articles this build carries: .github/workflows/articles.yml compares it with dev.to to see whether there is a new one
const articles = readFileSync(join(root, 'src', 'app', 'content', 'articles.data.ts'), 'utf8').replaceAll('\r\n', '\n');
const from = articles.indexOf('export const ARTICLE_DATA');
if (from < 0) throw new Error('ARTICLE_DATA not found in content/articles.data.ts');
writeFileSync(join(out, 'articles.sha256'), createHash('sha256').update(articles.slice(from)).digest('hex') + '\n');

// The prerendered HTML is complete without JS: hydration code must not compete with the
// portrait (LCP) and the critical HTML for bandwidth, so the module bundle is fetched at low priority.
// Each kind of page is a lazy chunk (src/app/app.ts), named here so that it is fetched beside the main bundle and not after it has run.
const chunks = readdirSync(out).filter((f) => /^chunk-.*\.js$/.test(f)).map((name) => ({ name, code: readFileSync(join(out, name), 'utf8') }));
const chunkOf = (selector) => {
  const found = chunks.filter((c) => new RegExp(`selectors:\\[\\[["'\`]${selector}["'\`]\\]\\]`).test(c.code));
  if (found.length !== 1) throw new Error(`${selector}: in ${found.length} chunks, expected one`);
  return found[0].name;
};
for (const [page, selector] of [['index.html', 'app-home'], [join('hu', 'index.html'), 'app-home'], [join('fuzzphony', 'index.html'), 'app-fuzzphony'], [join('slimfony', 'index.html'), 'app-slimfony']]) {
  const file = join(out, page);
  const html = readFileSync(file, 'utf8')
    .replace('</head>', `<link rel="modulepreload" href="${chunkOf(selector)}"></head>`)
    .replace(/<link rel="modulepreload" (?![^>]*fetchpriority)/g, '<link rel="modulepreload" fetchpriority="low" ')
    .replace(/<script src="([^"]+\.js)" type="module"(?![^>]*fetchpriority)/g, '<script src="$1" type="module" fetchpriority="low"');
  if (!html.includes('fetchpriority="low"')) throw new Error(`${page}: no module script to deprioritise`);
  writeFileSync(file, withCsp(html));
}
const notFound = join(out, '404.html');
writeFileSync(notFound, withCsp(readFileSync(notFound, 'utf8')));
// the sitemap: both languages, each pointing at the other, last modified on the day of this build
const site = /SITE_URL = '([^']+)'/.exec(readFileSync(join(root, 'src', 'app', 'content', 'model.ts'), 'utf8'))?.[1];
if (!site) throw new Error('SITE_URL not found in content/model.ts');
const today = new Date().toISOString().slice(0, 10);
const pages = [['en', `${site}/`], ['hu', `${site}/hu/`]];
const alternates = pages.map(([l, href]) => `    <xhtml:link rel="alternate" hreflang="${l}" href="${href}"/>`).join(String.fromCharCode(10));
const project = ['fuzzphony', 'slimfony'].map((name) => `  <url>
    <loc>${site}/${name}/</loc>
    <lastmod>${today}</lastmod>
  </url>
`).join('');
const entries = pages.map(([, href]) => `  <url>
    <loc>${href}</loc>
    <lastmod>${today}</lastmod>
${alternates}
  </url>
`).join('') + project;
writeFileSync(
  join(out, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${entries}</urlset>
`,
);
console.log(`docs/ ready: ${readdirSync(out).join(', ')}`);
