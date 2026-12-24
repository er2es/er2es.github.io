import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page, type Response } from '@playwright/test';
import { EXTRA } from '../src/app/content/extra';
import { ARTICLES, cardTopics, formatDate, minutesLabel, topicLabel } from '../src/app/content/research';

const EMAIL = 'szabo.jozsef.acc@gmail.com';
const PAGES = [
  { url: '/', lang: 'en', name: 'József Szabó' },
  { url: '/hu/', lang: 'hu', name: 'Szabó József' },
];

const ready = async (page: Page, url: string) => {
  await page.goto(url);
  await page.waitForLoadState('networkidle');
};

for (const p of PAGES) {
  test.describe(p.url, () => {
    test('renders with the right language, one email, no console errors', async ({ page }) => {
      const errors: string[] = [];
      page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
      page.on('pageerror', (e) => errors.push(String(e)));
      await ready(page, p.url);
      await expect(page.locator('html')).toHaveAttribute('lang', p.lang);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(p.name);
      const html = await page.content();
      const emails = [...new Set(html.match(/[\w.+-]+@[\w-]+\.[\w.]+/g) ?? [])];
      expect(emails).toEqual([EMAIL]);
      expect(html).not.toMatch(/\+36/);
      expect(errors).toEqual([]);
    });

    for (const scheme of ['light', 'dark'] as const) {
      test(`axe finds no violations (${scheme})`, async ({ page }) => {
        await page.emulateMedia({ colorScheme: scheme });
        await ready(page, p.url);
        const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
        expect(r.violations).toEqual([]);
      });
    }

    test('palette opens with Ctrl+K, searches, closes with Escape, and is accessible', async ({ page }) => {
      await ready(page, p.url);
      await page.keyboard.press('Control+k');
      const dlg = page.getByRole('dialog');
      await expect(dlg).toBeVisible();
      await page.keyboard.type('selenium');
      await expect(dlg.getByRole('option').filter({ hasText: /tester|tesztelő/i }).first()).toBeVisible();
      const r = await new AxeBuilder({ page }).include('dialog').analyze();
      expect(r.violations).toEqual([]);
      await page.keyboard.press('Escape');
      await expect(dlg).toBeHidden();
    });
  });
}

test('the theme is a two-way switch: Auto (the system’s own, nothing kept) and its opposite (kept), with the opposite’s icon', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await ready(page, '/');
  const radios = page.getByRole('radiogroup', { name: 'Theme' }).getByRole('radio');
  const stored = () => page.evaluate(() => localStorage.getItem('cv:theme'));
  await expect(radios).toHaveCount(2);
  await expect(radios.nth(0)).toHaveAccessibleName('Auto');
  await expect(radios.nth(1)).toHaveAccessibleName('Dark'); // the system is light: the other one is dark
  await expect(radios.nth(0)).toHaveAttribute('aria-checked', 'true');
  await radios.nth(1).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(radios.nth(1)).toHaveAttribute('aria-checked', 'true');
  expect(await stored()).toBe('dark');
  await radios.nth(1).press('ArrowLeft'); // back to Auto: nothing kept
  await expect(page.locator('html')).not.toHaveAttribute('data-theme', /./);
  await expect(radios.nth(0)).toBeFocused();
  expect(await stored()).toBe('auto');
  await radios.nth(0).press('ArrowRight');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(radios.nth(1)).toBeFocused();
  await page.emulateMedia({ colorScheme: 'dark' }); // the system changes: Auto is dark now, the other one is light
  await expect(radios.nth(1)).toHaveAccessibleName('Light');
});

test('language switch is an in-app navigation and keeps hreflang correct', async ({ page }) => {
  await ready(page, '/');
  await page.evaluate(() => ((window as unknown as { __m: number }).__m = 1));
  await page.getByRole('link', { name: 'Magyar' }).first().click();
  await expect(page).toHaveURL(/\/hu\/?$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'hu');
  expect(await page.evaluate(() => (window as unknown as { __m?: number }).__m)).toBe(1); // no full reload
});

test('back and forward switch the language in-app, and the switch keeps the scroll position', async ({ page }) => {
  await ready(page, '/');
  await page.evaluate(() => ((window as unknown as { __m: number }).__m = 1));
  await page.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; document.getElementById('skills')!.scrollIntoView(); });
  const y = await page.evaluate(() => scrollY);
  await page.getByRole('link', { name: 'Magyar' }).first().click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'hu');
  await expect(page.locator('#skills h2')).toHaveText('Készségek');
  expect(Math.abs((await page.evaluate(() => scrollY)) - y)).toBeLessThan(400);
  await page.goBack();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('#skills h2')).toHaveText('Skills');
  await page.goForward();
  await expect(page).toHaveURL(/\/hu\/$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'hu');
  expect(await page.evaluate(() => (window as unknown as { __m?: number }).__m)).toBe(1);
});

test.describe('browser language detection', () => {
  test.describe('Hungarian browser', () => {
    test.use({ locale: 'hu-HU' });
    test('/ goes to the Hungarian page before first paint', async ({ page }) => {
      await page.goto('/');
      await expect(page).toHaveURL(/\/hu\/$/);
      await expect(page.locator('html')).toHaveAttribute('lang', 'hu');
    });
    test('an explicit choice of English wins over the browser language', async ({ page }) => {
      await page.addInitScript(() => sessionStorage.setItem('cv:lang', 'en'));
      await page.goto('/');
      await expect(page).toHaveURL(/\/$/);
      await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    });
    test('switching to English from the Hungarian page sticks within the tab session', async ({ page }) => {
      await ready(page, '/hu/');
      await page.getByRole('link', { name: 'English' }).first().click();
      await expect(page.locator('html')).toHaveAttribute('lang', 'en');
      await page.goto('/');
      await expect(page).toHaveURL(/\/$/);
      await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    });
  });
  test('a new tab session with a Hungarian browser goes to /hu/ again, and old localStorage choices are ignored', async ({ browser, baseURL }) => {
    const first = await browser.newContext({ locale: 'hu-HU', baseURL });
    const p1 = await first.newPage();
    await ready(p1, '/hu/');
    await p1.getByRole('link', { name: 'English' }).first().click();
    await expect(p1.locator('html')).toHaveAttribute('lang', 'en');
    await first.close();
    const second = await browser.newContext({ locale: 'hu-HU', baseURL });
    const p2 = await second.newPage();
    await p2.addInitScript(() => localStorage.setItem('cv:lang', 'en')); // a value from the old, permanent behaviour
    await p2.goto('/');
    await expect(p2).toHaveURL(/\/hu\/$/);
    await second.close();
  });
  for (const locale of ['en-US', 'de-DE', 'fr-FR']) {
    test.describe(`${locale} browser`, () => {
      test.use({ locale });
      test('stays on the English page', async ({ page }) => {
        await ready(page, '/');
        await expect(page).toHaveURL(/\/$/);
        await expect(page.locator('html')).toHaveAttribute('lang', 'en');
      });
      test('an explicit /hu/ link is respected', async ({ page }) => {
        await ready(page, '/hu/');
        await expect(page.locator('html')).toHaveAttribute('lang', 'hu');
      });
    });
  }
});

test.describe('JavaScript disabled', () => {
  test.use({ javaScriptEnabled: false });
  for (const p of PAGES) {
    test(`${p.url} is readable and navigable`, async ({ page }) => {
      await page.goto(p.url);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(p.name);
      await expect(page.locator('#experience')).toContainText('2021–2026');
      const hrefs = await page.locator('header nav a').evaluateAll((a) => a.map((x) => x.getAttribute('href')));
      expect(hrefs.every((h) => h!.startsWith(p.url))).toBe(true);
    });
  }
});

test.describe('reduced motion, transparency and high contrast', () => {
  test('stays accessible', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce', contrast: 'more' });
    await ready(page, '/');
    const r = await new AxeBuilder({ page }).withTags(['wcag2aa']).analyze();
    expect(r.violations).toEqual([]);
  });
});

test('no horizontal scroll on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await ready(page, '/');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test.describe('search results land exactly on their target', () => {
  for (const p of PAGES) {
    test(`${p.url}: every result exists and is shown below the header`, async ({ page }) => {
      test.setTimeout(120_000); // ~45 palette round trips; clicks wait for the results' short entrance to settle (60 s was too tight with the whole suite running in parallel)
      await ready(page, p.url);
      const queries = ['php', 'qa', 'symfony', 'wordpress', 'laravel', 'egyetem', 'university', 'tesztel', 'tester', 'postgre', 'angular', 'survey', 'kérdőív', 'english', 'angol', 'education', 'tanulm', 'award', 'elismer', 'contact', 'kapcsolat', 'profile', 'profil', 'audit', 'fuzzphony', 'seeddms', 'vba'];
      const open = async (q: string) => {
        await page.keyboard.press('Control+k');
        await page.getByRole('dialog').waitFor();
        await page.keyboard.type(q);
        // the list re-renders one frame after the last keystroke: wait for it before reading or clicking
        await page.evaluate(() => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))));
      };
      const seen = new Map<string, string>(); // anchor -> query that finds it
      for (const q of queries) {
        await open(q);
        const anchors = await page.getByRole('dialog').getByRole('option').evaluateAll((os) => os.map((o) => o.getAttribute('data-anchor')).filter(Boolean) as string[]);
        for (const a of anchors) if (!seen.has(a)) seen.set(a, q);
        await page.keyboard.press('Escape');
        await expect(page.getByRole('dialog')).toBeHidden();
      }
      expect(seen.size).toBeGreaterThanOrEqual(14);
      for (const [anchor, q] of seen) {
        await open(q);
        await page.getByRole('dialog').locator(`[role=option][data-anchor="${anchor}"]`).first().click();
        await expect(page.getByRole('dialog')).toBeHidden();
        await page.waitForFunction((id) => {
          const el = document.getElementById(id);
          if (!el) return false;
          const r = el.getBoundingClientRect();
          const header = document.querySelector('header')!.getBoundingClientRect().bottom;
          const atBottom = window.scrollY >= document.documentElement.scrollHeight - window.innerHeight - 2;
          // lands just under the fixed header; targets near the page end cannot reach the top, they must still be in view
          return atBottom ? r.bottom > header && r.top < window.innerHeight : r.top >= header - 2 && r.top < window.innerHeight * 0.6;
        }, anchor, { timeout: 4000 }).catch(async (e) => {
          const m = await page.evaluate((id) => { const el = document.getElementById(id); const r = el?.getBoundingClientRect(); return { id, found: !!el, top: r?.top, bottom: r?.bottom, header: document.querySelector('header')!.getBoundingClientRect().bottom, sy: scrollY, max: document.documentElement.scrollHeight - innerHeight }; }, anchor);
          throw new Error(`result ${JSON.stringify(m)} (query "${q}"): ${e.message}`);
        });
        if (anchor.startsWith('job-')) {
          expect(await page.locator(`#${anchor} details`).evaluate((d) => (d as HTMLDetailsElement).open)).toBe(true);
        }
      }
    });
  }
});

test.describe('easter egg', () => {
  test('console hint, and three Shifts open "Under the hood" with live numbers', async ({ page }) => {
    const logs: string[] = [];
    page.on('console', (m) => logs.push(m.text()));
    await ready(page, '/');
    expect(logs.some((l) => /stat/.test(l) && /shift shift shift/.test(l) && /Geralt/.test(l))).toBe(true);
    await page.keyboard.press('Shift');
    await page.keyboard.press('Shift');
    await page.keyboard.press('Shift');
    // first the photo, then any key moves on to the sheet, which sits on the photo's glow
    await expect(page.locator('app-pup .pup')).toBeVisible();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    // the scene is the dog's life on one screen: born, teen, adult, each with its picture
    await expect(page.locator('app-pup .tag')).toHaveText(['born', 'teen', 'adult']);
    await expect(page.locator('app-pup .frame img')).toHaveCount(3);
    await page.keyboard.press('Space');
    await expect(page.locator('app-pup .pup.sheet')).toBeAttached();
    const dlg = page.getByRole('dialog', { name: 'Under the hood' });
    await expect(dlg).toBeVisible();
    await expect(dlg.getByText('Third-party cookies')).toBeVisible();
    // the build's own facts: the version and the coverage come from the build
    await expect(dlg.locator('dd', { hasText: /^v\d+\.\d+\.\d+$/ })).toHaveCount(1);
    await expect(dlg.locator('dd', { hasText: /^\d+%$/ })).toHaveCount(1);
    await expect(dlg.locator('dd').nth(1)).toHaveText('0'); // third-party requests
    await expect(dlg.locator('dd').nth(2)).toHaveText('0'); // cookies
    const r = await new AxeBuilder({ page }).include('dialog').analyze();
    expect(r.violations).toEqual([]);
    await expect(page.locator('app-pup .stage')).toHaveCSS('opacity', '0'); // the photo has finished stepping back
    await page.keyboard.press('Escape');
    await expect(dlg).toBeHidden();
    // while the glow fades out, the photo does not come back
    await expect(page.locator('app-pup .pup.leave .stage')).toHaveCSS('opacity', '0');
    await expect(page.locator('app-pup')).toHaveCount(0, { timeout: 3000 }); // the glow leaves with the sheet
  });

  test('behind the photo and behind the sheet the page neither scrolls nor takes clicks', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await ready(page, '/');
    for (let i = 0; i < 3; i++) await page.keyboard.press('Shift');
    await expect(page.locator('app-pup .hint')).toBeAttached();
    await page.mouse.move(640, 400);
    await page.mouse.wheel(0, 900);
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => scrollY)).toBe(0);
    expect(await page.evaluate(() => !!document.querySelector('app-header[inert]') && !!document.querySelector('main[inert]'))).toBe(true);
    await page.keyboard.press('Space');
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.mouse.wheel(0, 900);
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => scrollY)).toBe(0);
    await expect(page.locator('app-pup .stage')).toHaveCSS('opacity', '0', { timeout: 3000 }); // the photo itself is gone
  });

  test('Escape on the photo itself closes it without ever opening the sheet', async ({ page }) => {
    await ready(page, '/');
    for (let i = 0; i < 3; i++) await page.keyboard.press('Shift');
    await expect(page.locator('app-pup .pup')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('app-pup .pup')).toHaveCount(0, { timeout: 3000 });
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });
});

test('the easter egg counts only cookies this page set, not those of other sites on the same host', async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: 'other-project', value: '1', url: baseURL! }, { name: 'another', value: '2', url: baseURL! }]);
  await ready(page, '/');
  for (let i = 0; i < 3; i++) await page.keyboard.press('Shift');
  await page.keyboard.press('Space'); // past the photo
  const dlg = page.getByRole('dialog', { name: 'Under the hood' });
  await expect(dlg).toBeVisible();
  expect(await page.evaluate(() => document.cookie.split(';').length)).toBeGreaterThanOrEqual(2);
  await expect(dlg.locator('dd').nth(2)).toHaveText('0');
});

test.describe('interaction layer', () => {
  test('hero entrance plays once, transform only, and is skipped under reduced motion', async ({ page }) => {
    await ready(page, '/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.locator('html')).toHaveClass(/\bsettled\b/);
    const uses = await page.evaluate(() => [...document.styleSheets].flatMap((s) => [...s.cssRules]).map((r) => r.cssText).filter((t) => /@keyframes[^{]*settle/.test(t)));
    expect(uses.length).toBeGreaterThan(0);
    for (const k of uses) expect(k).not.toMatch(/opacity/); // never fades text or the LCP portrait
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    const names = await page.evaluate(() => document.getAnimations().map((a) => (a as CSSAnimation).animationName ?? ''));
    expect(names.filter((n) => /settle|ping|drift/.test(n))).toEqual([]);
  });

  test('portrait follows a fine pointer and lets go on leave; not under reduced motion', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await ready(page, '/');
    await expect(page.locator('html')).toHaveClass(/\bsettled\b/); // hydrated, listeners attached
    const pic = page.locator('.portrait');
    const box = (await pic.boundingBox())!;
    await page.mouse.move(box.x + box.width * 0.9, box.y + box.height * 0.1, { steps: 4 });
    await expect(pic).toHaveClass(/tracking/);
    expect(await pic.evaluate((e) => e.style.getPropertyValue('--tilt-y'))).toMatch(/deg$/);
    await page.mouse.move(box.x + box.width / 2, 880, { steps: 4 }); // below the hero
    await expect(pic).not.toHaveClass(/tracking/);
    expect(await pic.evaluate((e) => e.style.getPropertyValue('--tilt-y'))).toBe('');
  });

  test('the skills are plain labels: nothing to press, and nothing lights up elsewhere', async ({ page }) => {
    await ready(page, '/');
    await expect(page.locator('#skills button')).toHaveCount(0);
    await expect(page.locator('#skills li.pill').first()).toHaveText('PHP');
    await page.locator('#skills li.pill', { hasText: 'PHP' }).first().click();
    expect(await page.locator('.row.lit, .card.lit').count()).toBe(0); // nothing is lit, neither a role nor a project card
    expect(await page.locator('#skills li.pill[title]').count()).toBe(0); // no tooltips: a label is just a label
    const r = await new AxeBuilder({ page }).include('#skills').analyze();
    expect(r.violations).toEqual([]);
  });

  test('career entries: arrow keys move between them, Home and End jump', async ({ page }) => {
    await ready(page, '/');
    const summaries = page.locator('#experience summary');
    await summaries.first().focus();
    await page.keyboard.press('ArrowDown');
    await expect(summaries.nth(1)).toBeFocused();
    await page.keyboard.press('End');
    await expect(summaries.last()).toBeFocused();
    await page.keyboard.press('ArrowUp');
    await expect(summaries.nth(-2)).toBeFocused();
    await page.keyboard.press('Home');
    await expect(summaries.first()).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    expect(await summaries.nth(1).evaluate((s) => (s.parentElement as HTMLDetailsElement).open)).toBe(true);
  });

  test('theme change starts from the position that was chosen and cleans up after itself', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await ready(page, '/');
    const btn = page.getByRole('radio', { name: 'Dark' });
    const seen = page.evaluate(() => new Promise<string>((resolve) => {
      const root = document.documentElement;
      const mo = new MutationObserver(() => { if (root.classList.contains('theme-vt')) { mo.disconnect(); resolve(root.style.getPropertyValue('--vt-x')); } });
      mo.observe(root, { attributes: true });
    }));
    await btn.press('Enter'); // keyboard activation still has an origin: the position itself
    const x = parseFloat(await seen);
    const b = (await btn.boundingBox())!;
    expect(Math.abs(x - (b.x + b.width / 2))).toBeLessThan(2);
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(page.locator('html')).not.toHaveClass(/theme-vt/);
    expect(await page.evaluate(() => document.documentElement.style.getPropertyValue('--vt-x'))).toBe('');
  });

  test('palette marks the matched text and gives each result an icon', async ({ page }) => {
    await ready(page, '/');
    await page.keyboard.press('Control+k');
    await page.getByRole('combobox').waitFor();
    await page.keyboard.type('tester');
    const first = page.getByRole('dialog').getByRole('option').first();
    await expect(first.locator('.hit').first()).toHaveText(/tester/i);
    await expect(first.locator('svg')).toHaveCount(1);
  });

  test('palette forgives a typo, but only when nothing matches as typed', async ({ page }) => {
    await ready(page, '/');
    await page.keyboard.press('Control+k');
    await page.getByRole('combobox').waitFor();
    await page.keyboard.type('symfny');
    await expect(page.getByRole('dialog').locator('[role=option][data-anchor="job-chamber"]')).toHaveCount(1); // the role that names Symfony
  });

  test('the roles can be read as a pipeline: stages, the latest job still running, the log of the chosen job; the choice is kept, and a search jump chooses the job', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await ready(page, '/hu/');
    const log = page.locator('#experience .log');
    const pipe = page.locator('#experience app-pipeline');
    await expect(log).toBeVisible();
    await expect(pipe).toBeHidden();
    await page.getByRole('button', { name: 'pipeline', exact: true }).click();
    await expect(pipe).toBeVisible();
    await expect(log).toBeHidden();
    await expect(pipe.locator('.stage')).toHaveCount(5); // four stages, and the one that waits for a hand
    await expect(pipe.locator('.stage:not(.next) .job.running')).toHaveCount(1); // the latest role is still running
    await expect(pipe.locator('.job.running')).toContainText('fut');
    await expect(pipe.locator('.job:not(.running)').first()).toContainText('lefutott');
    await expect(pipe.locator('.job.side')).toHaveCount(2); // the part-time roles run beside the main ones
    const first = pipe.locator('.job').first();
    await first.click();
    await expect(first).toHaveAttribute('aria-current', 'true');
    await expect(pipe.locator('.joblog h3')).toContainText('IT-asszisztens');
    await first.focus();
    await page.keyboard.press('ArrowRight'); // to the next stage
    await expect(pipe.locator('.stage').nth(1).locator('.job').first()).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(pipe.locator('.stage').nth(1).locator('.job').nth(1)).toBeFocused();
    await page.keyboard.press('End');
    await expect(pipe.locator('.job.manual')).toBeFocused(); // the job that waits for a hand leads to Contact
    await expect(pipe.locator('.job.manual')).toHaveAttribute('href', /#contact$/);
    await page.reload();
    await page.waitForLoadState('networkidle');
    await expect(pipe).toBeVisible(); // kept
    await page.keyboard.press('Control+k');
    await page.getByRole('combobox').waitFor();
    await page.keyboard.type('szoftvertesztelő');
    await page.getByRole('dialog').getByRole('option').first().click();
    await expect(pipe).toBeVisible(); // it stays a pipeline, and the job of the role is the chosen one
    await expect(log).toBeHidden();
    await expect(pipe.locator('.joblog h3')).toContainText('Szoftvertesztelő');
    await expect(pipe.locator('.job[aria-current]')).toHaveCount(1);
  });

  test('the page of a job is a log in a terminal with the facts of the job beside it, and "Retry" plays the run again', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await ready(page, '/hu/');
    await page.getByRole('button', { name: 'pipeline', exact: true }).click();
    const pipe = page.locator('app-pipeline');
    const job = pipe.getByRole('region', { name: 'Job log' });
    // the latest role: still running, so there is no last line yet, only the cursor
    await expect(pipe.locator('.phead')).toContainText('Szabó József indította 2008-ban');
    await expect(job.locator('.badge')).toHaveText('fut');
    await expect(job.locator('.caret')).toBeAttached();
    await expect(job.locator('.end')).toHaveCount(0);
    // a finished, part-time one: its branch, its result, its facts
    await pipe.locator('.job.side').first().click();
    await expect(job.locator('.badge')).toHaveText('lefutott');
    await expect(job.locator('.term')).toContainText('$ git switch --create part-time');
    await expect(job.locator('.end')).toHaveText('Job succeeded');
    await expect(job.locator('.facts div').first()).toHaveText('Időtartam2014–2015');
    // what a screen reader gets of the log is the text of the role, not the runner's lines
    expect(await job.locator('.term').evaluate((t) => [...t.querySelectorAll('.ln')].filter((l) => !l.closest('[aria-hidden]')).every((l) => l.tagName === 'LI'))).toBe(true);
    // the run has ended; Retry begins it again
    const running = () => pipe.locator('.wires path').first().evaluate((e) => e.getAnimations().filter((a) => a instanceof CSSAnimation).length); // (not the fade of a hover)
    await expect.poll(running, { timeout: 10_000 }).toBe(0);
    await pipe.getByRole('button', { name: 'Újrafuttatás' }).click();
    expect(await running()).toBe(1);
  });

  test('every control has the font of the site, not the one the browser gives to buttons', async ({ page }) => {
    await ready(page, '/');
    const odd = await page.evaluate(() => [...document.querySelectorAll('button, input')].filter((e) => !/Source Sans|mono/i.test(getComputedStyle(e).fontFamily)).map((e) => e.className));
    expect(odd).toEqual([]);
  });

  test('the header selection follows the current section', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await ready(page, '/');
    await page.getByRole('navigation', { name: /./ }).first().getByRole('link', { name: 'Skills' }).click();
    const link = page.locator('header nav a[aria-current]');
    await expect(link).toHaveText('Skills');
    await expect.poll(async () => page.evaluate(() => {
      const nav = document.querySelector('header nav')!;
      const cur = nav.querySelector('a[aria-current]')!.getBoundingClientRect();
      if (!CSS.supports('anchor-name: --a')) return 0;
      return Math.abs(nav.querySelector('.sel')!.getBoundingClientRect().left - cur.left);
    })).toBeLessThan(2);
  });
});

test.describe('email address: visible, copyable, answered on the button', () => {
  const COPIED = { en: 'Email address copied to clipboard', hu: 'Az e-mail-cím a vágólapra került' };
  const SHORT = { en: 'Copied', hu: 'Másolva' };
  for (const p of PAGES) {
    test(`${p.url}: the address is text in the hero and contact; Enter copies it and a bubble under the button confirms`, async ({ page, context }) => {
      await context.grantPermissions(['clipboard-read', 'clipboard-write']);
      await ready(page, p.url);
      await expect(page.locator('.hero > .text').getByText(EMAIL, { exact: true })).toBeVisible();
      await expect(page.locator('#contact').getByText(EMAIL, { exact: true })).toBeVisible();
      await expect(page.locator('#contact a[href^="mailto:"]')).toHaveAttribute('href', `mailto:${EMAIL}`); // the mail icon beside the other links
      const copy = page.locator('.hero > .text').getByRole('button', { name: new RegExp(EMAIL.replace(/\./g, '\\.')) });
      await copy.focus();
      await page.keyboard.press('Enter');
      const heard = page.locator('.hero > .text [role=status]');
      const bubble = page.locator('.hero > .text .bubble');
      await expect(heard).toHaveText(COPIED[p.lang as 'en' | 'hu']); // a screen reader hears the sentence
      await expect(bubble).toHaveText(SHORT[p.lang as 'en' | 'hu']); // the eye gets the short word, under the icon
      await expect(copy.locator('.tick')).toHaveCount(1); // and the copy icon has turned into a check
      expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(EMAIL);
      await expect(copy).toBeFocused(); // the answer never takes focus
      // each button answers for itself; a second click on the same one restarts it instead of stacking
      await page.locator('#contact').getByRole('button', { name: new RegExp(EMAIL.replace(/\./g, '\\.')) }).click();
      await expect(page.locator('#contact .bubble')).toHaveCount(1);
      await copy.click();
      await expect(bubble).toHaveCount(1);
      await expect(bubble).toBeHidden({ timeout: 5000 });
      await expect(copy.locator('.tick')).toHaveCount(0);
      const r = await new AxeBuilder({ page }).include('.hero').include('#contact').analyze();
      expect(r.violations).toEqual([]);
    });
  }

  test('when copying fails, it says so and selects the address for a manual copy', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('denied')) } });
      document.execCommand = () => false;
    });
    await ready(page, '/');
    await page.locator('.hero > .text').getByRole('button', { name: /@/ }).click();
    await expect(page.locator('.hero > .text .bubble.error')).toHaveText('Could not copy. The address is shown below.');
    expect(await page.evaluate(() => getSelection()?.toString())).toBe(EMAIL);
  });
});

test('external links open in a new tab, say so, and the GitHub link carries its mark', async ({ page }) => {
  for (const p of PAGES) {
    await ready(page, p.url);
    const ext = page.locator('main a[href^="http"]');
    expect(await ext.count()).toBeGreaterThan(0);
    for (const a of await ext.all()) {
      await expect(a).toHaveAttribute('target', '_blank');
      await expect(a).toHaveAttribute('rel', /noopener/);
      await expect(a).toHaveAccessibleName(p.lang === 'en' ? /\(opens in a new tab\)$/ : /\(új lapon nyílik\)$/);
    }
    const gh = page.locator('#p-fuzzphony a[href^="https://github.com/"]');
    await expect(gh.locator('svg[aria-hidden="true"]')).toHaveCount(1);
    expect((await gh.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  }
});

test('the entrances play once: scrolling to the bottom and back to the top starts no animation', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await ready(page, '/');
  await expect(page.locator('html')).toHaveClass(/settled/);
  await page.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; scrollTo(0, document.documentElement.scrollHeight); });
  await page.waitForTimeout(1400);
  await page.evaluate(() => scrollTo(0, 0));
  await page.waitForTimeout(300);
  const running = await page.evaluate(() => document.getAnimations().map((a) => (a as CSSAnimation).animationName ?? '').filter((n) => /settle|ping/.test(n)));
  expect(running).toEqual([]);
});

test('palette: empty query lists only the six sections; the placeholder is an example', async ({ page }) => {
  for (const p of PAGES) {
    await ready(page, p.url);
    await page.keyboard.press('Control+k');
    const input = page.getByRole('combobox');
    await expect(input).toHaveAttribute('placeholder', p.lang === 'en' ? 'e.g. PHP, Selenium' : 'pl. PHP, Selenium');
    await expect(page.getByRole('dialog').getByRole('option')).toHaveCount(6);
    await page.keyboard.press('Escape');
  }
});

test.describe('the portrait is never downloaded larger than it is shown', () => {
  for (const d of [
    { name: 'phone at 1.75x (Lighthouse mobile)', viewport: { width: 412, height: 823 }, deviceScaleFactor: 1.75, file: 'portrait-480.avif' },
    { name: 'phone at 3x', viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, file: 'portrait-640.avif' },
    { name: 'desktop at 1x', viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, file: 'portrait-320.avif' },
    { name: 'desktop at 2x', viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, file: 'portrait-640.avif' },
  ]) {
    test.describe(d.name, () => {
      test.use({ viewport: d.viewport, deviceScaleFactor: d.deviceScaleFactor });
      test(`takes ${d.file}, and the file covers the shown size`, async ({ page }) => {
        const images: string[] = [];
        page.on('request', (r) => { if (r.resourceType() === 'image' && /portrait-/.test(r.url())) images.push(r.url().replace(/^.*\//, '')); });
        await ready(page, '/');
        expect(images).toEqual([d.file]);
        const img = page.locator('.portrait img');
        // the chosen file is wide enough for the device pixels it covers (640 is the largest there is)
        const [shown, file] = await img.evaluate((i: HTMLImageElement) => [i.getBoundingClientRect().width * devicePixelRatio, Number(/portrait-(\d+)/.exec(i.currentSrc)![1])]);
        expect(file).toBeGreaterThanOrEqual(Math.min(640, Math.floor(shown)));
      });
    });
  }
});

test.describe('the URL hash changes only when the visitor jumps, and goes at the top', () => {
  const scrollTo = async (page: Page, y: number) => {
    await page.evaluate((yy) => window.scrollTo({ top: yy, behavior: 'instant' }), y);
    await page.waitForTimeout(350);
  };
  const hash = (page: Page) => page.evaluate(() => location.hash);
  // a spot inside a section, so the test does not depend on how tall the sections above it are
  const inside = (page: Page, id: string, fraction = 0.5) =>
    page.evaluate(([i, f]) => { const r = document.getElementById(i as string)!.getBoundingClientRect(); return Math.round(scrollY + r.top + r.height * (f as number) - 200); }, [id, fraction]);

  test('scrolling alone never writes a hash; a click writes it and scrolling on leaves it; the top removes it', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await ready(page, '/hu/');
    await scrollTo(page, await inside(page, 'skills'));
    expect(await hash(page)).toBe('');
    await scrollTo(page, 0);
    expect(await hash(page)).toBe('');

    await page.getByRole('link', { name: 'Projektek' }).first().click();
    await expect.poll(() => hash(page)).toBe('#projects');
    await page.waitForTimeout(1300); // the jump has come to rest
    await scrollTo(page, await inside(page, 'skills'));
    expect(await hash(page)).toBe('#projects'); // the last jump, not the section in view
    await scrollTo(page, await inside(page, 'about'));
    expect(await hash(page)).toBe('#projects');

    await scrollTo(page, 0);
    expect(await hash(page)).toBe('');
    await scrollTo(page, await inside(page, 'skills'));
    expect(await hash(page)).toBe(''); // not put back by scrolling

    await page.getByRole('link', { name: 'Kapcsolat' }).first().click();
    await expect.poll(() => hash(page)).toBe('#contact');
  });

  test('a page loaded with a hash keeps it, and drops it once the visitor is back at the top', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/#job-chamber');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1500);
    expect(await hash(page)).toBe('#job-chamber');
    await scrollTo(page, await inside(page, 'projects'));
    expect(await hash(page)).toBe('#job-chamber');
    await scrollTo(page, 0);
    expect(await hash(page)).toBe('');
  });
});

test.describe('bottom tab bar on phones', () => {
  for (const [path, name] of [['/', 'About'], ['/hu/', 'Rólam']] as const) {
    test(`${path}: all six sections are there, fitting at 360 and 390 wide`, async ({ page }) => {
      for (const width of [360, 390]) {
        await page.setViewportSize({ width, height: 760 });
        await ready(page, path);
        const nav = page.getByRole('navigation', { name: path === '/' ? 'Quick navigation' : 'Gyors navigáció' });
        await expect(nav.getByRole('link')).toHaveCount(6);
        await expect(nav.getByRole('link', { name })).toBeVisible(); // icon only is fine: the name is still there
        const inside = await nav.evaluate((n) => {
          const box = n.getBoundingClientRect();
          return [...n.querySelectorAll('a')].every((a) => { const r = a.getBoundingClientRect(); return r.left >= box.left - 1 && r.right <= box.right + 1 && r.width >= 40; });
        });
        expect(inside).toBe(true);
      }
    });
  }

  test('jumps through the About tab like every other link', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 760 });
    await ready(page, '/');
    await page.getByRole('navigation', { name: 'Quick navigation' }).getByRole('link', { name: 'About' }).click();
    await expect.poll(() => page.evaluate(() => location.hash)).toBe('#about');
    await expect(page.getByRole('navigation', { name: 'Quick navigation' }).getByRole('link', { name: 'About' })).toHaveAttribute('aria-current', 'location');
  });
});

test.describe('the portrait hands over to the header', () => {
  const progress = (page: Page) => page.evaluate(() => [document.querySelector<HTMLElement>('.portrait')!.style.getPropertyValue('--p'), document.querySelector<HTMLElement>('app-header .brand')!.style.getPropertyValue('--p')].map(Number));

  test('the hero portrait drains as the header avatar fills, both by the same scroll position, and it all runs backwards', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await ready(page, '/');
    await page.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; });
    expect(await progress(page)).toEqual([0, 0]);
    await page.evaluate(() => window.scrollTo(0, 200));
    await expect.poll(async () => (await progress(page))[0]).toBeGreaterThan(0.05);
    const [hero, slot] = await progress(page);
    expect(hero).toBeLessThan(0.95);
    expect(slot).toBe(hero); // one number for both
    await expect(page.locator('.portrait')).not.toHaveClass(/docked/); // still something left to drain
    const filling = await page.locator('.avatar-slot .fill').evaluate((e) => getComputedStyle(e).clipPath);
    expect(filling).toContain('inset(');
    await page.evaluate(() => window.scrollTo(0, 700));
    await expect(page.locator('.portrait')).toHaveClass(/docked/); // spent
    expect(await progress(page)).toEqual([1, 1]);
    await expect(page.locator('.avatar-slot')).toHaveClass(/filled/);
    // the name is built with it: a soft edge that has run through all of it by now, and that is at the start at the top
    expect(await page.locator('app-header .mark').evaluate((e) => getComputedStyle(e).maskImage)).toContain('140%');
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect.poll(() => page.locator('app-header .mark').evaluate((e) => getComputedStyle(e).maskImage)).toContain('0%, rgba(0, 0, 0, 0) 0%');
    await page.evaluate(() => window.scrollTo(0, 700));
    // the photo the hero already has, painted from it (not downloaded again)
    await expect.poll(() => page.locator('.avatar-slot canvas.fill').evaluate((e) => (e as HTMLCanvasElement).dataset['src'])).toContain('/img/portrait');
    // and it is the whole photo, not a corner of it: the person in the middle is darker than the wall at the top
    expect(await page.locator('.avatar-slot canvas.fill').evaluate((e) => { const c = e as HTMLCanvasElement; const g = c.getContext('2d')!; return g.getImageData(c.width / 2, c.height / 2, 1, 1).data[0]! < g.getImageData(c.width / 2, c.height / 4, 1, 1).data[0]! - 60; })).toBe(true);
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(page.locator('.portrait')).not.toHaveClass(/docked/);
    expect(await progress(page)).toEqual([0, 0]);
  });

  test('a spent hero portrait cannot be pointed at (no hover and no scratching of what is not there)', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await ready(page, '/');
    await page.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; window.scrollTo(0, 700); });
    await expect(page.locator('.portrait')).toHaveClass(/docked/);
    expect(await page.locator('.portrait').evaluate((e) => getComputedStyle(e).pointerEvents)).toBe('none');
  });

  test('under reduced motion there is no half-way: the slot is simply full once the portrait has left', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 1280, height: 800 });
    await ready(page, '/');
    await page.evaluate(() => window.scrollTo({ top: 120, behavior: 'instant' }));
    await page.waitForTimeout(200);
    expect(await progress(page)).toEqual([0, 0]); // portrait still partly in view
    await page.evaluate(() => window.scrollTo({ top: 700, behavior: 'instant' }));
    await expect.poll(() => progress(page)).toEqual([1, 1]);
  });
});

test.describe('career graph', () => {
  const setup = async (page: Page, width = 1280) => {
    await page.setViewportSize({ width, height: 800 });
    await ready(page, '/hu/');
    return {
      lit: page.locator('#experience .row.lit'),
      lane: (name: string) => page.locator('.arc .name', { hasText: name }),
    };
  };

  test('the log starts collapsed and nothing is lit; the family names are labels, not buttons', async ({ page }) => {
    const { lit, lane } = await setup(page);
    await expect(page.locator('#experience details[open]')).toHaveCount(0);
    await expect(lit).toHaveCount(0);
    await expect(page.locator('.arc button')).toHaveCount(0);
    await expect(lane('Backend')).toBeVisible();
  });

  test('the empty years at the start of a row are one bar, which says there are no contributions: no card, no highlight', async ({ page }) => {
    await setup(page);
    const frontend = page.locator('.arc .lane').nth(1);
    await frontend.scrollIntoViewIfNeeded();
    await expect(frontend.locator('.gap')).toHaveCount(1); // one bar, not nine squares
    await expect(frontend.locator('.cell[data-l="0"]')).toHaveCount(0);
    const gap = (await frontend.locator('.gap').boundingBox())!;
    await page.mouse.move(gap.x + gap.width / 2, gap.y + gap.height / 2);
    await expect(page.locator('.arc .mini')).toHaveText('2011–2019 · nincs tevékenység');
    await expect(page.locator('.arc .tip')).toHaveCount(0);
    await expect(page.locator('.arc .head')).toHaveCount(0);
    const lit = (await frontend.locator('.cell').last().boundingBox())!;
    await page.mouse.move(lit.x + lit.width / 2, lit.y + lit.height / 2);
    await expect(page.locator('.arc .tip')).toBeVisible(); // a square with something in it has the card, and no small tooltip
    await expect(page.locator('.arc .mini')).toHaveCount(0);
    await page.mouse.move(gap.x + gap.width / 2, gap.y + gap.height / 2);
    await expect(page.locator('.arc .mini')).toContainText('nincs tevékenység');
    await expect(page.locator('.arc .tip')).toHaveCount(0);
  });

  test('pointing at a year shows its card (no click needed) and leaves the roles log alone', async ({ page }) => {
    const { lit } = await setup(page);
    const track = page.locator('.arc .lane').first().locator('.track');
    await track.scrollIntoViewIfNeeded();
    const box = (await track.boundingBox())!;
    await page.mouse.move(box.x + box.width * 0.5, box.y + box.height / 2);
    await expect(page.locator('.arc .tip b')).toHaveText('2017'); // the card is where the year is told
    await expect(page.locator('.arc .mini')).toHaveCount(0);
    await expect(lit).toHaveCount(0);
    await page.mouse.move(2, 2);
    await expect(page.locator('.arc .tip')).toHaveCount(0);
  });

  test('the grey block carries no text of its own: pointing at it names the first job by its card', async ({ page }) => {
    await setup(page);
    await expect(page.locator('.arc .base').first()).toHaveText('');
    await page.locator('.arc .base').first().scrollIntoViewIfNeeded();
    const b = (await page.locator('.arc .base').first().boundingBox())!;
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
    await expect(page.locator('.arc .tip b')).toHaveText('IT-asszisztens');
  });

  test('nothing in the graph moves the page or the URL: not a square, not the foundation', async ({ page }) => {
    await setup(page);
    await page.locator('.arc').scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    const y = await page.evaluate(() => scrollY);
    await page.locator('.arc .lane').first().locator('.cell[data-l="4"]').last().click();
    await page.locator('.arc .base').first().click();
    await page.waitForTimeout(500);
    expect(await page.evaluate(() => scrollY)).toBe(y);
    expect(await page.evaluate(() => location.hash)).toBe('');
    await expect(page.locator('#experience details[open]')).toHaveCount(0);
  });

  test.describe('on a touch screen', () => {
    test.use({ hasTouch: true });

    test('touching a square shows its year and does not scroll the page', async ({ page }) => {
      await setup(page, 390);
      await page.locator('.arc').scrollIntoViewIfNeeded();
      await page.waitForTimeout(300);
      const y = await page.evaluate(() => scrollY);
      const box = (await page.locator('.arc .lane').first().locator('.cell[data-l="4"]').last().boundingBox())!;
      await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
      await expect(page.locator('.arc .tip b')).toHaveText('2026'); // the card above the row: the one place the year is told
      expect(await page.evaluate(() => scrollY)).toBe(y);
    });

    test('touching the same year again puts it away, and so does a touch elsewhere', async ({ page }) => {
      await setup(page, 390);
      await page.locator('.arc').scrollIntoViewIfNeeded();
      await page.waitForTimeout(300);
      const box = (await page.locator('.arc .lane').first().locator('.cell[data-l="4"]').last().boundingBox())!;
      const at = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
      await page.touchscreen.tap(at.x, at.y);
      await expect(page.locator('.arc .tip')).toBeVisible();
      await page.touchscreen.tap(at.x, at.y); // on itself
      await expect(page.locator('.arc .tip')).toHaveCount(0);
      await page.touchscreen.tap(at.x, at.y);
      await expect(page.locator('.arc .tip')).toBeVisible();
      await page.touchscreen.tap(8, 8); // elsewhere
      await expect(page.locator('.arc .tip')).toHaveCount(0);
    });

    test('touching a stretch of empty years says so (the whole stretch is one bar), and a touch elsewhere puts it away', async ({ page }) => {
      await setup(page, 390);
      const lane = page.locator('.arc .lane').nth(1); // the frontend row: nothing until 2020
      await lane.scrollIntoViewIfNeeded();
      await page.waitForTimeout(300);
      const gap = (await lane.locator('.gap').boundingBox())!;
      await page.touchscreen.tap(gap.x + gap.width / 2, gap.y + gap.height / 2);
      await expect(page.locator('.arc .mini')).toHaveText('2011–2019 · nincs tevékenység');
      await expect(page.locator('.arc .tip')).toHaveCount(0);
      await page.touchscreen.tap(8, 8);
      await expect(page.locator('.arc .mini')).toHaveCount(0);
    });
  });
});

test.describe('content security policy', () => {
  for (const p of PAGES) {
    test(`${p.url}: scripts run only by hash, and nothing the site does is refused`, async ({ page }) => {
      const refused: string[] = [];
      await page.addInitScript(() => {
        document.addEventListener('securitypolicyviolation', (e) => {
          (window as unknown as { __csp: string[] }).__csp = [...((window as unknown as { __csp?: string[] }).__csp ?? []), `${e.violatedDirective} ${e.blockedURI}`];
        });
      });
      page.on('console', (m) => { if (/Content Security Policy|Refused to/i.test(m.text())) refused.push(m.text()); });
      await ready(page, p.url);
      const policy = (await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content')) ?? '';
      expect(policy).toMatch(/script-src 'self' 'sha256-/);
      expect(policy).not.toMatch(/script-src[^;]*unsafe-(inline|eval)/);
      expect(policy).toContain("object-src 'none'");

      // use everything that runs script: theme, palette and search, the photo scene and the sheet, the language switch
      await page.locator('app-header .theme .seg').first().click();
      await page.keyboard.press('Control+K');
      await expect(page.getByRole('dialog')).toBeVisible();
      await page.keyboard.type('php');
      await page.keyboard.press('Escape');
      for (let i = 0; i < 3; i++) await page.keyboard.press('Shift');
      await expect(page.locator('app-pup .pup')).toBeVisible();
      await page.keyboard.press('Space');
      await expect(page.getByRole('dialog')).toBeVisible();
      await page.keyboard.press('Escape');
      await page.locator('app-header a[hreflang]').click();
      await page.waitForTimeout(600);

      expect(await page.evaluate(() => (window as unknown as { __csp?: string[] }).__csp ?? [])).toEqual([]);
      expect(refused).toEqual([]);
    });
  }

  test('a script that is not in the page at build time is refused', async ({ page }) => {
    await ready(page, '/');
    const ran = await page.evaluate(() => {
      (window as unknown as { __injected?: boolean }).__injected = false;
      const s = document.createElement('script');
      s.textContent = 'window.__injected = true';
      document.head.appendChild(s);
      return (window as unknown as { __injected: boolean }).__injected;
    });
    expect(ran).toBe(false);
  });
});

test('the header monogram follows the order of the name: SzJ in Hungarian, JSz in English', async ({ page }) => {
  const path = async (url: string) => { await ready(page, url); return page.locator('app-header .sz path').getAttribute('d'); };
  const hu = await path('/hu/');
  const en = await path('/');
  expect(en).not.toBe(hu);
  expect(en!.startsWith('M26.9 1.4')).toBe(true); // the J first
  expect(hu!.startsWith('M30.9 1.4')).toBe(true); // the S first
});

test('the portrait and the name in the header lead back to the very top of the page, and the hash goes', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await ready(page, '/');
  await page.locator('app-header .links a[href$="#projects"]').click();
  await expect.poll(() => page.evaluate(() => location.hash)).toBe('#projects');
  await page.waitForTimeout(1300);
  await page.locator('app-header .brand').click();
  await expect.poll(() => page.evaluate(() => scrollY), { timeout: 5000 }).toBe(0);
  await expect.poll(() => page.evaluate(() => location.hash)).toBe('');
});

test.describe('review fixes', () => {
  test('phone: the contact icons wrap inside the page margin', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await ready(page, '/hu/');
    const lefts = await page.locator('#contact .icon').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().left)));
    expect(lefts.length).toBe(5); // mail, GitHub, LinkedIn, dev.to and the verification badge
    for (const x of lefts) expect(x).toBeGreaterThanOrEqual(16);
  });

  test('phone: the tabs stay where they are while the current section changes', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await ready(page, '/hu/');
    const xs = () => page.evaluate(() => [...document.querySelectorAll('app-tabbar a svg')].map((e) => Math.round(e.getBoundingClientRect().left)));
    const before = await xs();
    for (const id of ['experience', 'projects', 'contact']) {
      await page.evaluate((i) => { const el = document.getElementById(i)!; scrollTo({ top: el.getBoundingClientRect().top + scrollY - 70, behavior: 'instant' }); }, id);
      await page.waitForTimeout(600);
      expect(await xs()).toEqual(before);
    }
  });

  test('the footer names the release and links to it, to the code licence and to the content licence', async ({ page }) => {
    await ready(page, '/');
    const links = await page.locator('footer a').evaluateAll((els) => els.map((e) => (e as HTMLAnchorElement).href));
    expect(links[0]).toMatch(/\/releases\/tag\/v\d+\.\d+\.\d+$/);
    expect(links[1]).toMatch(/\/blob\/main\/LICENSE$/);
    expect(links[2]).toMatch(/\/blob\/main\/LICENSE-CONTENT\.md$/); // the texts and photographs have their own licence
  });

for (const path of ['/', '/hu/', '/fuzzphony/', '/slimfony/']) {
  test(`${path} sends no request to anybody else, not even when it is read to the end`, async ({ page, baseURL }) => {
    const asked: string[] = [];
    page.on('request', (r) => { if (/^https?:/.test(r.url())) asked.push(r.url()); });
    await ready(page, path);
    const height = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < height; y += 700) await page.evaluate((to) => { scrollTo({ top: to, behavior: 'instant' }); }, y);
    await page.waitForLoadState('networkidle');
    expect(asked.length).toBeGreaterThan(0);
    expect(asked.filter((u) => new URL(u).origin !== new URL(baseURL!).origin)).toEqual([]);
  });
}

for (const path of ['/fuzzphony/', '/slimfony/']) {
  test(`${path} has a top bar of the same height before and after the font has arrived, so the page does not jump`, async ({ page, context }) => {
    const plain = await context.newPage();
    await plain.route(/\.woff2$/, (r) => r.abort()); // the fallback font stays
    await ready(page, path);
    await ready(plain, path);
    const height = (p: Page) => p.locator('header').evaluate((e) => Math.round(e.getBoundingClientRect().height));
    for (const width of [320, 360, 375, 390, 412, 430, 520, 600, 648, 656, 700, 768]) {
      for (const p of [page, plain]) await p.setViewportSize({ width, height: 800 });
      expect(Math.abs((await height(page)) - (await height(plain))), `${width} px`).toBeLessThanOrEqual(2);
    }
  });
}

test('a project page does not download the code of the CV', async ({ page }) => {
  const withHero = async (path: string) => {
    const scripts: Promise<string>[] = [];
    const keep = (r: Response) => { if (/\.js$/.test(new URL(r.url()).pathname)) scripts.push(r.text()); };
    page.on('response', keep);
    await ready(page, path);
    page.off('response', keep);
    return (await Promise.all(scripts)).filter((code) => code.includes('app-hero')).length;
  };
  expect(await withHero('/fuzzphony/')).toBe(0);
  expect(await withHero('/slimfony/')).toBe(0);
  expect(await withHero('/')).toBe(1); // the CV's own chunk: the search above looks for the right thing
});

  test.describe('research articles, as the build fetched them', () => {
  const block = (page: Page) => page.locator('#about-research');
  const open = async (page: Page, url = '/hu/') => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await ready(page, url);
    await block(page).scrollIntoViewIfNeeded();
  };

  test('shows the newest ones first, with date and reading time', async ({ page }) => {
    await open(page);
    const cards = block(page).locator('.art');
    await expect(cards).toHaveCount(8);
    for (const [i, a] of ARTICLES.slice(0, 8).entries()) {
      await expect(cards.nth(i)).toHaveAttribute('href', a.url);
      await expect(cards.nth(i).locator('.t')).toContainText(a.title);
      await expect(cards.nth(i).locator('time')).toHaveText(formatDate(a.date, 'hu'));
      await expect(cards.nth(i)).toContainText(minutesLabel(a.minutes, 'hu'));
    }
  });

  test('has a filter of the four topics, with "All", and shows more only on request, centred', async ({ page }) => {
    await open(page);
    await expect(block(page).locator('.art')).toHaveCount(8);
    const more = block(page).getByRole('button', { name: `Még ${ARTICLES.length - 8} cikk` });
    await expect(more).toBeVisible();
    const [bx, bw] = (await more.evaluate((e) => { const r = e.getBoundingClientRect(); return [r.x, r.width]; })) as [number, number];
    const [cx, cw] = (await block(page).locator('ul.cards').evaluate((e) => { const r = e.getBoundingClientRect(); return [r.x, r.width]; })) as [number, number];
    expect(Math.abs(bx + bw / 2 - (cx + cw / 2))).toBeLessThan(2); // in the middle of the cards
    await more.click();
    await expect(block(page).locator('.art')).toHaveCount(ARTICLES.length);
    await expect(more).toHaveCount(0);
    const chips = block(page).locator('.topics .topic');
    await expect(chips.first()).toContainText('Mind');
    await expect(chips.first()).toHaveAttribute('aria-pressed', 'true');
    const names = (await chips.allTextContents()).map((t) => t.replace(/\s*\(\d+\)$/, '').trim());
    expect(names.every((n) => ['Mind', 'Symfony', 'PostgreSQL', 'QA', 'Angular'].includes(n))).toBe(true);
    await chips.filter({ hasText: 'QA' }).click();
    await expect(chips.filter({ hasText: 'QA' })).toHaveAttribute('aria-pressed', 'true');
    const qa = ARTICLES.filter((a) => a.topics.includes('qa')).map((a) => a.url);
    await expect.poll(() => block(page).locator('.art').evaluateAll((els) => els.map((e) => e.getAttribute('href')))).toEqual(qa.slice(0, 8));
    await chips.filter({ hasText: 'QA' }).click(); // again: the filter goes away
    await expect(chips.first()).toHaveAttribute('aria-pressed', 'true');
    await expect(block(page).locator('.art').first()).toHaveAttribute('href', ARTICLES[0]!.url);
  });
});

test('a menu item pressed again after a language switch writes its address again', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await ready(page, '/');
  const projects = page.locator('.links a').nth(3);
  await projects.click();
  await expect(page).toHaveURL(/\/#projects$/);
  await page.locator('app-header a.chip[hreflang="hu"]').click();
  await expect(page).toHaveURL(/\/hu\/$/);
  await projects.click();
  await expect(page).toHaveURL(/\/hu\/#projects$/);
});

test('research cards on a phone: the three newest and a "more" button for the rest, and PHP is a pill only where nothing else is', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await ready(page, '/hu/');
  const block = page.locator('#about-research');
  await block.scrollIntoViewIfNeeded();
  await expect(block.locator('.art:visible')).toHaveCount(3);
  const more = block.getByRole('button', { name: `Még ${ARTICLES.length - 3} cikk` });
  await expect(more).toBeVisible();
  await more.click();
  await expect(block.locator('.art:visible')).toHaveCount(ARTICLES.length); // "more" shows all of them
  const pills = await block.locator('.art').evaluateAll((els) => els.map((e) => [...e.querySelectorAll('.pills span')].map((s) => s.textContent)));
  expect(pills).toEqual(ARTICLES.map((a) => cardTopics(a).map((id) => topicLabel(id, 'hu'))));
  await expect(block.locator('.more-articles')).toBeHidden();
});

test('the hero and Contact have the verification badge among the round icons (an icon with a tooltip, no text)', async ({ page }) => {
  await ready(page, '/');
  for (const where of ['app-hero', 'app-contact']) {
    const badge = page.locator(`${where} a.icon[data-tip]`);
    await expect(badge).toHaveAttribute('href', 'https://support.claude.com/en/articles/14604842-cyber-verification-program');
    await expect(badge).toHaveAttribute('data-tip', 'Anthropic CVP: Defense Access');
    await expect(badge.locator('.sr-only')).toContainText('(opens in a new tab)');
  }
});

test('the footer does not carry the verification badge (the hero and Contact do)', async ({ page }) => {
  await ready(page, '/hu/');
  await expect(page.locator('footer a.cvp')).toHaveCount(0);
});

test('the footer has a link back to the top, which also takes the #section off the address', async ({ page }) => {
    await ready(page, '/');
    await page.locator('app-header .links a', { hasText: 'Skills' }).click();
    await expect.poll(() => page.evaluate(() => location.hash)).not.toBe('');
    await page.locator('footer a.up').scrollIntoViewIfNeeded();
    await page.locator('footer a.up').click();
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
    await expect.poll(() => page.evaluate(() => location.hash)).toBe('');
  });

  test('phone: a long project description folds and unfolds', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await ready(page, '/');
    const more = page.locator('#projects .more').first();
    await expect(more).toHaveAttribute('aria-expanded', 'false');
    await more.click();
    await expect(more).toHaveAttribute('aria-expanded', 'true');
    await more.click(); // and folds again: the text and its list are cut off together, fading out
    await expect(more).toHaveAttribute('aria-expanded', 'false');
    const fold = page.locator('#projects .fold.cut').first();
    expect(await fold.evaluate((e) => getComputedStyle(e).maskImage)).toContain('gradient');
    await more.click();
    await page.setViewportSize({ width: 1280, height: 800 });
    await expect(more).toBeHidden();
  });
});

test.describe('own tooltips and the theme answer', () => {
  test('a tooltip is a data attribute with no browser title, it exists only on hover, and it never widens the page', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await ready(page, '/hu/');
    expect(await page.locator('[title]:not(svg *)').count()).toBe(0); // no native title tooltips left
    const search = page.locator('app-header button[data-tip]').first();
    const shown = () => search.evaluate((e) => getComputedStyle(e, '::after').display);
    expect(await shown()).toBe('none');
    await search.hover();
    await expect.poll(shown).toBe('block');
    expect(await search.evaluate((e) => getComputedStyle(e, '::after').content)).toContain('Ctrl K');
  });

  test('a click on the theme is answered in words; going back to the system\u2019s own says what Auto follows', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.emulateMedia({ colorScheme: 'dark' });
    await ready(page, '/hu/');
    const group = page.getByRole('radiogroup', { name: 'T\u00e9ma' });
    const hint = page.getByRole('status').filter({ hasText: /Vil\u00e1gos|S\u00f6t\u00e9t|Auto/ });
    await expect(hint).toHaveCount(0);
    await group.getByRole('radio', { name: 'Vil\u00e1gos' }).click();
    await expect(hint).toHaveText(/Vil\u00e1gos/);
    await group.getByRole('radio', { name: 'Auto' }).click(); // the system's own: Auto
    await expect(hint).toContainText('a rendszered t\u00e9m\u00e1j\u00e1t k\u00f6veti (most: s\u00f6t\u00e9t)');
    await expect(hint).toHaveCount(0, { timeout: 5000 }); // and it goes away by itself
  });
});

test.describe('skill pills on a touch screen', () => {
  test.use({ hasTouch: true });

  test('touching a pill plays its glint once and then lets go', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await ready(page, '/hu/');
    const pill = page.locator('#skills li.pill', { hasText: 'Symfony' });
    await pill.scrollIntoViewIfNeeded();
    // the glint is quick now: watch for the class to come (and what it plays) instead of catching it by luck
    await pill.evaluate((e) => {
      const w = window as unknown as { __glint?: string };
      new MutationObserver(() => {
        if (e.classList.contains('touched') && !w.__glint) w.__glint = getComputedStyle(e, '::after').animationName;
      }).observe(e, { attributes: true, attributeFilter: ['class'] });
    });
    await pill.tap();
    await expect.poll(() => page.evaluate(() => (window as unknown as { __glint?: string }).__glint)).toMatch(/glint/);
    await expect(pill).not.toHaveClass(/touched/, { timeout: 3000 });
  });
});

test.describe('HIG and motion polish', () => {
  test('a skill pill is not pressable: no press scale rule applies to it', async ({ page }) => {
    await ready(page, '/hu/');
    const rules = await page.evaluate(() => [...document.styleSheets].flatMap((s) => [...s.cssRules]).map((r) => r.cssText).filter((t) => /\.pill[^{]*:active/.test(t)));
    expect(rules).toEqual([]);
  });

  test('the tooltip waits 400 ms on hover, and Escape hides it until the pointer moves', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await ready(page, '/hu/');
    const search = page.locator('app-header button[data-tip]').first();
    await search.hover();
    await expect.poll(() => search.evaluate((e) => getComputedStyle(e, '::after').animationDelay)).toBe('0.4s');
    await expect.poll(() => search.evaluate((e) => getComputedStyle(e, '::after').display)).toBe('block');
    await page.keyboard.press('Escape');
    await expect.poll(() => search.evaluate((e) => getComputedStyle(e, '::after').display)).toBe('none');
    await page.mouse.move(2, 2);
    await search.hover();
    await expect.poll(() => search.evaluate((e) => getComputedStyle(e, '::after').display)).toBe('block');
  });

  test('keyboard focus shows a tooltip at once', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await ready(page, '/hu/');
    const search = page.locator('app-header button[data-tip]').first();
    await page.keyboard.press('Tab');
    await search.focus();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    await expect.poll(() => search.evaluate((e) => getComputedStyle(e, '::after').display)).toBe('block');
    expect(await search.evaluate((e) => getComputedStyle(e, '::after').animationDelay)).toBe('0s');
  });

  test('phone: the targets are at least 44 px high', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await ready(page, '/hu/');
    const tall = (sel: string) => page.locator(sel).evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().height)));
    for (const h of await tall('.arc .name')) expect(h).toBeGreaterThanOrEqual(44);
    for (const h of await tall('#projects .more')) expect(h).toBeGreaterThanOrEqual(44); // the button itself is 44 px high, not a smaller one with a bigger invisible target
    for (const h of await tall('footer a')) expect(h).toBeGreaterThanOrEqual(44);
    expect((await tall('app-header .brand'))[0]).toBeGreaterThanOrEqual(44);
  });

  test.describe('on a touch screen', () => {
    test.use({ hasTouch: true });

    test('tapping a hobby tile shows its name for a moment, tapping elsewhere puts it away', async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 800 });
      await ready(page, '/hu/');
      const tile = page.locator('.tile.dog');
      await tile.scrollIntoViewIfNeeded();
      await tile.tap();
      await expect(tile).toHaveClass(/tip-open/);
      expect(await tile.evaluate((e) => getComputedStyle(e, '::after').display)).toBe('block');
      await page.locator('.tile.cinema').tap();
      await expect(tile).not.toHaveClass(/tip-open/);
      await expect(page.locator('.tile.cinema')).toHaveClass(/tip-open/);
    });

    test('a tap gives the tile the look and the icon motion that a mouse hover gives', async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 800 });
      await ready(page, '/hu/');
      const woods = page.locator('.tile.woods');
      await woods.scrollIntoViewIfNeeded();
      const before = await woods.evaluate((e) => getComputedStyle(e).color);
      await woods.tap();
      await expect(woods).toHaveClass(/tip-open/);
      await expect.poll(() => woods.evaluate((e) => getComputedStyle(e).color)).not.toBe(before); // the accent colour, as under a mouse (it fades in)
      await expect.poll(() => woods.evaluate((e) => e.querySelector('.tree')!.getAnimations().map((a) => (a as CSSAnimation).animationName).join())).toContain('sway'); // the trees sway
    });

    test('three quick taps on the name bring up the dog scene (taps on the address button do not), and the round X closes it', async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 800 });
      await ready(page, '/hu/');
      const addr = page.locator('.addr').first();
      await addr.tap();
      await addr.dispatchEvent('click');
      await addr.dispatchEvent('click');
      await addr.dispatchEvent('click');
      await expect(page.locator('app-pup')).toHaveCount(0);
      const name = page.locator('#hero-title');
      await name.tap();
      await name.dispatchEvent('click'); // the next two without the tap's own waiting, so that they are quick whatever the load
      await name.dispatchEvent('click');
      await expect(page.locator('app-pup .pup')).toBeVisible();
      await page.getByRole('button', { name: 'Bezárás' }).tap();
      await expect(page.locator('app-pup')).toHaveCount(0, { timeout: 3000 });
    });
  });

  test('the theme answer is a live region that is always there, so it is announced', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.emulateMedia({ colorScheme: 'dark' });
    await ready(page, '/hu/');
    const live = page.locator('app-header .ctl [role="status"]');
    await expect(live).toHaveCount(1);
    await expect(live).toHaveText('');
    await page.getByRole('radiogroup', { name: 'Téma' }).getByRole('radio', { name: 'Világos' }).click();
    await expect(live).toContainText('Világos');
  });
});

test.describe('the menu follows the click', () => {
  const current = (page: Page) => page.evaluate(() => [...document.querySelectorAll('app-header .links a')].filter((a) => a.hasAttribute('aria-current')).map((a) => a.textContent!.trim()));

  test('at the bottom, where About and Contact are both in view, a click on About makes About current and a click on Contact brings Contact back', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await ready(page, '/hu/');
    await page.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; scrollTo(0, document.documentElement.scrollHeight); });
    await expect.poll(() => current(page)).toEqual(['Kapcsolat']);
    await page.locator('app-header .links a', { hasText: 'Rólam' }).click();
    await expect.poll(() => current(page)).toEqual(['Rólam']);
    await page.locator('app-header .links a', { hasText: 'Kapcsolat' }).click();
    await expect.poll(() => current(page)).toEqual(['Kapcsolat']);
  });

  test('a click on the section already at the top still makes it current at once', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await ready(page, '/hu/');
    await page.locator('app-header .links a', { hasText: 'Projektek' }).click();
    await expect.poll(() => current(page)).toEqual(['Projektek']);
    await page.waitForTimeout(1300);
    await page.locator('app-header .links a', { hasText: 'Projektek' }).click(); // the same one again: nothing to scroll
    await expect.poll(() => current(page)).toEqual(['Projektek']);
  });
});

test.describe('the desktop menu', () => {
  test('has an icon before each label, and its pill follows the pointer and returns to the current item', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await ready(page, '/hu/');
    const links = page.locator('app-header .links a');
    await expect(links.locator('svg')).toHaveCount(6);
    const target = (i: number) => links.nth(i).evaluate((a) => getComputedStyle(a).getPropertyValue('anchor-name'));
    await expect.poll(() => target(0)).toBe('--nav-target');
    await links.nth(3).hover();
    await expect.poll(() => target(3)).toBe('--nav-target');
    await expect.poll(() => target(0)).toBe('none');
    await page.mouse.move(600, 600);
    await expect.poll(() => target(0)).toBe('--nav-target');
  });

  test('fits the bar at the narrowest desktop width, in both languages', async ({ page }) => {
    for (const width of [900, 1100]) for (const path of ['/', '/hu/']) {
      await page.setViewportSize({ width, height: 800 });
      await ready(page, path);
      const over = await page.evaluate(() => {
        const bar = document.querySelector('app-header .bar')!.getBoundingClientRect();
        const last = document.querySelector('app-header .ctl')!.getBoundingClientRect();
        const nav = document.querySelector('app-header .links')!.getBoundingClientRect();
        return { wide: document.documentElement.scrollWidth > innerWidth, clipped: last.right > bar.right || nav.right > last.left + 1 };
      });
      expect(over).toEqual({ wide: false, clipped: false });
    }
  });
});

test.describe('the search on a phone', () => {
  test('is a full-screen opaque sheet whose Close button stays inside it, even for long results', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 780 });
    await ready(page, '/hu/');
    await page.locator('app-header button[aria-label]').first().click();
    const dlg = page.getByRole('dialog');
    await expect(dlg).toBeVisible();
    await page.keyboard.type('php');
    await expect(dlg.getByRole('option').first()).toBeVisible();
    await page.waitForTimeout(600); // the sheet's entrance
    const m = await page.evaluate(() => {
      const d = document.querySelector('dialog')!.getBoundingClientRect();
      const b = document.querySelector('dialog .field button')!.getBoundingClientRect();
      const bg = getComputedStyle(document.querySelector('dialog')!).backgroundColor;
      return { w: d.width, h: d.height, vw: innerWidth, vh: innerHeight, inside: b.right <= d.right && b.left >= d.left, bg };
    });
    expect(m.w).toBe(m.vw);
    expect(m.h).toBe(m.vh);
    expect(m.inside).toBe(true);
    expect(m.bg).not.toMatch(/rgba\(.*, 0\.\d+\)$/); // no alpha: nothing shows through
  });
});

test('the header holds the monogram until the portrait arrives, which pushes it out, and it returns when the portrait leaves', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await ready(page, '/hu/');
  const slot = page.locator('app-header .avatar-slot');
  const sz = slot.locator('svg.sz');
  await expect(sz).toHaveCount(1);
  await expect(slot).not.toHaveClass(/filled/);
  await expect.poll(() => sz.evaluate((e) => getComputedStyle(e).opacity)).toBe('1');
  await page.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; scrollTo(0, 1200); });
  await expect(slot).toHaveClass(/filled/);
  await expect.poll(() => sz.evaluate((e) => getComputedStyle(e).opacity)).toBe('0');
  await page.evaluate(() => scrollTo(0, 0));
  await expect(slot).not.toHaveClass(/filled/);
  await expect.poll(() => sz.evaluate((e) => getComputedStyle(e).opacity)).toBe('1');
});


test('a short-lived answer counts its two seconds down in a line along its bottom edge', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.emulateMedia({ colorScheme: 'dark' });
  await ready(page, '/hu/');
  const life = (sel: string) => page.locator(sel).evaluate((e) => { const a = getComputedStyle(e, '::after'); return `${a.animationName} ${a.animationDuration}`; });
  await page.locator('.hero > .text button.addr').click();
  await expect.poll(() => life('.hero > .text .bubble')).toBe('info-life 2s');
  await page.getByRole('radiogroup', { name: 'Téma' }).getByRole('radio', { name: 'Világos' }).click();
  await expect.poll(() => life('app-header .hint')).toBe('info-life 2s');
});

test('text meets the enhanced (AAA) contrast of 7:1, in both themes and both languages', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  for (const p of PAGES) for (const scheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    await ready(page, p.url);
    // text that is still fading in (a card's entrance) has not got its colour yet: the finite animations are let to end first
    await page.evaluate(() => Promise.race([
      Promise.all(document.getAnimations().filter((a) => a.playState === 'running' && a.timeline instanceof DocumentTimeline && a.effect?.getComputedTiming().iterations !== Infinity).map((a) => a.finished.catch(() => undefined))),
      new Promise((r) => setTimeout(r, 1500)),
    ]));
    const r = await new AxeBuilder({ page }).withRules(['color-contrast-enhanced']).analyze();
    expect(r.violations.map((v) => v.nodes.map((n) => n.target.join(' ')))).toEqual([]);
  }
});

test.describe('what crawlers read', () => {
  test('robots.txt lets search and answer engines in and keeps the training crawlers out; the sitemap has both pages with a date', async ({ request }) => {
    const robots = await (await request.get('/robots.txt')).text();
    expect(robots).toMatch(/User-agent: OAI-SearchBot[\s\S]*?Allow: \//);
    expect(robots).toMatch(/User-agent: GPTBot[\s\S]*?Disallow: \//);
    expect(robots).toContain('Sitemap: https://er2es.github.io/sitemap.xml');
    const sitemap = await (await request.get('/sitemap.xml')).text();
    expect(sitemap.match(/<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/g)).toHaveLength(4);
    expect(sitemap).toContain('<loc>https://er2es.github.io/fuzzphony/</loc>');
    expect(sitemap).toContain('<loc>https://er2es.github.io/slimfony/</loc>');
    expect(sitemap).toContain('<loc>https://er2es.github.io/</loc>');
    expect(sitemap).toContain('<loc>https://er2es.github.io/hu/</loc>');
    expect(sitemap).toContain('hreflang="hu"');
    const llms = await (await request.get('/llms.txt')).text();
    expect(llms).toMatch(/^# /);
    expect(llms).toContain('https://er2es.github.io/hu/');
  });

  for (const p of PAGES) {
    test(`${p.url}: a social card of its own, and structured data whose nodes point at each other`, async ({ page, request }) => {
      await ready(page, p.url);
      const meta = (key: string) => page.locator(`meta[property="${key}"], meta[name="${key}"]`).getAttribute('content');
      expect(await meta('og:image')).toBe(`https://er2es.github.io/img/card-${p.lang}.jpg`);
      expect(await meta('twitter:card')).toBe('summary_large_image');
      const card = await request.get(`/img/card-${p.lang}.jpg`);
      expect(card.status()).toBe(200);
      expect(card.headers()['content-type']).toContain('image/jpeg');
      expect((await card.body()).length).toBeGreaterThan(10_000);
      const graph = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!)['@graph'] as Record<string, unknown>[];
      const ids = new Set(graph.map((n) => n['@id']));
      const refs = JSON.stringify(graph).match(/\{"@id":"[^"]+"\}/g) ?? [];
      expect(refs.length).toBeGreaterThan(2);
      for (const r of refs) expect(ids.has(JSON.parse(r)['@id'])).toBe(true);
    });
  }
});

test('the nodes of the career line say full-time or part-time, and the two branches have their own colours', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await ready(page, '/hu/');
  const tips = await page.locator('#experience .row .hit').evaluateAll((els) => els.map((e) => e.getAttribute('data-tip')));
  expect(tips.filter((t) => t === 'Teljes munkaid\u0151').length).toBeGreaterThan(4);
  expect(tips.filter((t) => t === 'R\u00e9szmunkaid\u0151')).toHaveLength(2); // the two branches
  const colours = await page.evaluate(() => ['--lane-1', '--lane-2'].map((v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim()));
  expect(new Set(colours).size).toBe(2);
  const accent = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--accent').trim());
  expect(colours).not.toContain(accent);
  expect(await page.locator('#experience .row .dot .half').count()).toBe(2); // the two branch nodes are half the colour of the main line, the others whole
  const hit = page.locator('#experience .row .hit').nth(6);
  await hit.scrollIntoViewIfNeeded();
  await hit.hover();
  await expect.poll(() => hit.evaluate((e) => getComputedStyle(e, '::after').display), { timeout: 3000 }).toBe('block');
});

test('a node of the career line opens and closes its entry', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await ready(page, '/hu/');
  const row = page.locator('#experience .row').nth(3);
  const node = row.locator('.hit').last();
  await node.scrollIntoViewIfNeeded();
  await expect(row.locator('details')).not.toHaveAttribute('open', '');
  await node.click();
  await expect(row.locator('details')).toHaveAttribute('open', '');
  await node.click();
  await expect(row.locator('details')).not.toHaveAttribute('open', '');
});

test('on a wide screen Up and Down step from the open role card to the next one, and Escape puts it away', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await ready(page, '/hu/');
  const rows = page.locator('#experience .row');
  await rows.nth(1).locator('summary').scrollIntoViewIfNeeded();
  await rows.nth(1).locator('summary').click();
  await expect(rows.nth(1).locator('details')).toHaveAttribute('open', '');
  await expect(rows.nth(1).locator('.shut')).toBeVisible(); // the round X, as on a project tile
  await page.keyboard.press('ArrowDown');
  await expect(rows.nth(2).locator('details')).toHaveAttribute('open', '');
  await expect(rows.nth(1).locator('details')).not.toHaveAttribute('open', ''); // one at a time
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowUp');
  await expect(rows.nth(0).locator('details')).toHaveAttribute('open', '');
  await page.keyboard.press('ArrowUp'); // at the top of the log: nothing to step to, and the card stays
  await expect(rows.nth(0).locator('details')).toHaveAttribute('open', '');
  await page.keyboard.press('Escape');
  await expect(page.locator('#experience details[open]')).toHaveCount(0);
});

test('an open role card or project tile comes to the middle of the screen', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 820 });
  await ready(page, '/hu/');
  const middle = (selector: string) => page.evaluate((sel) => {
    const r = document.querySelector(sel)!.getBoundingClientRect();
    return Math.abs(r.top + r.height / 2 - innerHeight / 2);
  }, selector);
  const row = page.locator('#experience .row').nth(4);
  await row.scrollIntoViewIfNeeded();
  await row.locator('summary').click();
  await expect.poll(() => middle('#experience details[open]'), { timeout: 4000 }).toBeLessThan(30);
  await page.locator('#experience details[open] summary').press('Escape');
  const more = page.locator('#projects .more.wide').first();
  await more.scrollIntoViewIfNeeded();
  await more.click();
  await expect.poll(() => middle('#projects .card.float'), { timeout: 4000 }).toBeLessThan(30);
});

test('the round X of an open role card puts it away, and a closed one has none', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await ready(page, '/hu/');
  const rows = page.locator('#experience .row');
  await rows.nth(1).locator('summary').scrollIntoViewIfNeeded();
  await expect(rows.nth(1).locator('.shut')).toBeHidden();
  await rows.nth(1).locator('summary').click();
  await expect(rows.nth(1).locator('details')).toHaveAttribute('open', '');
  await rows.nth(1).locator('.shut').click();
  await expect(page.locator('#experience details[open]')).toHaveCount(0);
  await expect(page.locator('#experience .key')).toHaveCount(0); // the small keys are gone
});

test('on a wide screen an open project tile is put away by Escape and by its round X', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await ready(page, '/hu/');
  const more = page.locator('#projects .more.wide').first();
  await more.scrollIntoViewIfNeeded();
  await more.click();
  await expect(page.locator('#projects .card.float.lifted')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(page.locator('#projects .card.float')).toHaveCount(0, { timeout: 3000 });
  await more.click();
  await expect(page.locator('#projects .card.float.lifted')).toHaveCount(1);
  await page.locator('#projects .card.float .shut').click();
  await expect(page.locator('#projects .card.float')).toHaveCount(0, { timeout: 3000 });
});

test('on a phone the "copied" bubble under the hero email button is not cut off', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 700 });
    await ready(page, '/hu/');
    await page.locator('.hero > .text button.addr').click();
    await expect(page.locator('.hero > .text .bubble')).toBeVisible();
    const m = await page.evaluate(() => ({ bubble: document.querySelector('.hero > .text .bubble')!.getBoundingClientRect().bottom, stage: document.querySelector('.stage')!.getBoundingClientRect().bottom }));
    expect(m.bubble).toBeLessThanOrEqual(m.stage);
  }
});

test.describe('the backdrop', () => {
  const painted = (page: Page) => page.evaluate(() => {
    const cv = document.querySelector('app-backdrop canvas') as HTMLCanvasElement;
    const px = cv.getContext('2d')!.getImageData(0, 0, cv.width, cv.height).data;
    let n = 0;
    let sum = 0;
    for (let i = 3; i < px.length; i += 4) if (px[i] > 0) { n++; sum += (i / 4) % 997 * px[i]; }
    return { n, sum };
  });

  test('sits behind the page, hidden from assistive technology, never catches the pointer, and draws lines that move with the scroll and bend around the mouse', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await ready(page, '/hu/');
    const host = page.locator('app-backdrop');
    await expect(host).toHaveAttribute('aria-hidden', 'true');
    expect(await host.evaluate((e) => { const c = getComputedStyle(e); return [c.position, c.zIndex, c.pointerEvents]; })).toEqual(['fixed', '-1', 'none']);
    const before = await painted(page);
    expect(before.n).toBeGreaterThan(2000);
    await page.mouse.move(300, 300);
    await page.mouse.move(640, 420, { steps: 5 });
    await page.waitForTimeout(500);
    const bent = await painted(page);
    expect(bent.sum).not.toBe(before.sum); // the pointer moved the lines
    await page.evaluate(() => scrollTo({ top: 1600, behavior: 'instant' }));
    await page.mouse.move(2, 2); // and away again: the bend lets go
    await page.waitForTimeout(900);
    const scrolled = await painted(page);
    expect(scrolled.sum).not.toBe(bent.sum); // the scroll moved them
  });

  test('under reduced motion the lines are drawn once and stay still', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 1280, height: 800 });
    await ready(page, '/hu/');
    const first = await painted(page);
    expect(first.n).toBeGreaterThan(2000);
    await page.mouse.move(300, 300);
    await page.mouse.move(640, 420, { steps: 5 });
    await page.evaluate(() => scrollTo({ top: 1200, behavior: 'instant' }));
    await page.waitForTimeout(500);
    expect((await painted(page)).sum).toBe(first.sum);
  });
});

test.describe('the menu', () => {
  test('the pill stretches towards where it goes, the label leans to the pointer, and the menu item names its file', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await ready(page, '/hu/');
    const nav = page.locator('app-header .links');
    const links = nav.locator('a');
    await links.nth(3).hover();
    await expect(nav).toHaveAttribute('data-dir', 'right'); // towards a later section
    await links.nth(1).hover();
    await expect(nav).toHaveAttribute('data-dir', 'left');
    const box = (await links.nth(1).boundingBox())!;
    await page.mouse.move(box.x + box.width - 6, box.y + box.height / 2);
    await expect.poll(() => links.nth(1).evaluate((e) => e.style.getPropertyValue('--tx'))).not.toBe('');
    await page.mouse.move(2, 2); // away from the menu: the lean is let go
    await expect.poll(() => links.nth(1).evaluate((e) => e.style.getPropertyValue('--tx'))).toBe('');
    expect(await links.evaluateAll((els) => els.map((e) => e.getAttribute('data-tip')))).toEqual(['README.md', 'CHANGELOG', 'tests/', 'projects/', 'AUTHORS', 'MAINTAINERS']);
    await links.nth(0).hover();
    await expect.poll(() => links.nth(0).evaluate((e) => getComputedStyle(e, '::after').fontFamily), { timeout: 3000 }).toMatch(/mono|Consolas|Menlo/i);
  });

  test('the current item fills with the progress through its section (the last one by the end of the page); the current icon draws itself', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await ready(page, '/hu/');
    await page.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; });
    const current = page.locator('app-header .links a[aria-current]');
    const at = (frac: number) => page.evaluate((f) => { const s = document.getElementById('experience')!; scrollTo(0, s.offsetTop + s.offsetHeight * f - innerHeight * 0.4); }, frac);
    await at(0.1);
    await expect(current).toContainText('Tapasztalat');
    await expect(current.locator('app-section-icon svg')).toHaveClass(/on/);
    const p = () => current.evaluate((e) => parseFloat(e.style.getPropertyValue('--p')));
    await expect.poll(p).toBeLessThan(0.3);
    await at(0.8);
    await expect.poll(p).toBeGreaterThan(0.6);
    await expect.poll(() => current.locator('.prog').evaluate((e) => getComputedStyle(e).opacity)).toBe('1'); // it fades in
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    await expect(current).toContainText('Kapcsolat');
    await expect.poll(p).toBeGreaterThan(0.95); // the last section is full at the bottom of the page
  });

  test('a click on a menu item brings its heading a line that goes away', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await ready(page, '/hu/');
    await page.locator('app-header .links a', { hasText: 'Projektek' }).click();
    await expect(page.locator('#projects h2')).toHaveClass(/flash-title/, { timeout: 4000 });
    await expect(page.locator('#projects h2')).not.toHaveClass(/flash-title/, { timeout: 4000 });
    await expect(page.locator('#projects.flash')).toHaveCount(0); // the whole section does not light up
  });
});

test.describe('the scratch card on the portrait', () => {
  const scratch = async (page: Page, rows = 9) => {
    const box = (await page.locator('.portrait').boundingBox())!;
    await page.mouse.move(box.x + 20, box.y + 30);
    await page.mouse.down();
    for (let i = 0; i < rows; i++) {
      const y = box.y + 24 + (box.height - 48) * (i / (rows - 1));
      await page.mouse.move(box.x + 20, y, { steps: 2 });
      await page.mouse.move(box.x + box.width - 20, y, { steps: 8 });
      if (await page.locator('app-scratch .prize.won').count()) break; // won: no need to scratch the rest
    }
    await page.mouse.up();
  };

  test('a click does nothing; scratching it away shows a prize and the address to copy, with confetti and a five second countdown, and the photo fades back', async ({ page, context }) => {
    test.setTimeout(45_000);
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.setViewportSize({ width: 1280, height: 800 });
    await ready(page, '/hu/');
    const prize = page.locator('app-scratch .prize');
    const box = (await page.locator('.portrait').boundingBox())!;
    expect(await page.locator('.portrait').evaluate((e) => getComputedStyle(e).cursor)).toContain('/img/coin.svg'); // a coin to hint at it, not the plain arrow
    await page.mouse.click(box.x + 100, box.y + 100);
    await expect(prize).not.toHaveClass(/on/); // a click is not a scratch
    await expect(prize).toHaveAttribute('aria-hidden', 'true'); // and the card is out of reach until it is won
    const confetti = page.locator('body > canvas').first().waitFor({ state: 'attached', timeout: 20_000 }); // it comes while the stroke is still going
    await scratch(page);
    await confetti;
    await expect(prize).toHaveClass(/won/);
    await expect(prize).toHaveAttribute('role', 'status');
    await expect(prize).toContainText('Kérem az igazi nyereményt 😁');
    await prize.getByRole('button', { name: /szabo\.jozsef\.acc@gmail\.com/ }).click(); // the address is copied, as everywhere else
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('szabo.jozsef.acc@gmail.com');
    await expect(prize.locator('.bubble')).toHaveText('Másolva');
    expect(await page.locator('.portrait img').evaluate((e) => getComputedStyle(e).borderTopLeftRadius)).toBe('22px'); // the photo has the radius of the menu bar
    await expect(page.locator('body > canvas')).toHaveCount(0, { timeout: 5000 }); // and the confetti is gone again
    expect(await prize.evaluate((e) => { const a = getComputedStyle(e, '::after'); return `${a.animationName} ${a.animationDuration}`; })).toBe('info-life 5s'); // five seconds, counted down along the bottom
    await expect(prize).not.toHaveClass(/on/, { timeout: 12_000 }); // the photo is back
  });

  test('under reduced motion there is no confetti; a stroke half way leaves the photo to come back by itself', async ({ page }) => {
    test.setTimeout(30_000);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 1280, height: 800 });
    await ready(page, '/hu/');
    const prize = page.locator('app-scratch .prize');
    await scratch(page);
    await expect(prize).toHaveClass(/won/);
    await expect(page.locator('body > canvas')).toHaveCount(0);
  });

  test('two scratches in a row give two different prizes', async ({ page }) => {
    test.setTimeout(60_000);
    await page.setViewportSize({ width: 1280, height: 800 });
    await ready(page, '/hu/');
    const title = () => page.locator('app-scratch .prize b').textContent();
    await scratch(page);
    await expect(page.locator('app-scratch .prize')).toHaveClass(/won/);
    const first = await title();
    await expect(page.locator('app-scratch .prize')).not.toHaveClass(/on/, { timeout: 12_000 });
    await scratch(page);
    await expect(page.locator('app-scratch .prize')).toHaveClass(/won/);
    expect(await title()).not.toBe(first);
  });

  test('scrolling away from the card and back finds the photo again', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await ready(page, '/hu/');
    const prize = page.locator('app-scratch .prize');
    await scratch(page);
    await expect(prize).toHaveClass(/won/);
    await page.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; scrollTo(0, 1500); });
    await expect(prize).not.toHaveClass(/on/);
    await page.evaluate(() => scrollTo(0, 0));
    await expect(prize).not.toHaveClass(/on/);
  });
});

test('the scroll-driven animations only move what the graphics card can move (transform, translate, scale, opacity)', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await ready(page, '/hu/');
  await page.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; scrollTo(0, document.getElementById('experience')!.offsetTop - 200); });
  await page.waitForTimeout(500);
  const props = await page.evaluate(() => {
    const all = new Set<string>();
    for (const a of document.getAnimations()) {
      if (!(a.timeline && 'source' in a.timeline)) continue; // the ones driven by scrolling
      for (const k of (a.effect as KeyframeEffect).getKeyframes()) for (const p of Object.keys(k)) all.add(p);
    }
    for (const skip of ['offset', 'computedOffset', 'easing', 'composite']) all.delete(skip);
    return [...all].sort();
  });
  expect(props.length).toBeGreaterThan(0); // there are some
  expect(props.every((p) => ['translate', 'scale', 'rotate', 'transform', 'opacity'].includes(p))).toBe(true);
});

test('the prize under the scratch card changes language with the page', async ({ page }) => {
  test.setTimeout(30_000);
  await page.setViewportSize({ width: 1280, height: 800 });
  await ready(page, '/hu/');
  const box = (await page.locator('.portrait').boundingBox())!;
  await page.mouse.move(box.x + 20, box.y + 30);
  await page.mouse.down();
  for (let i = 0; i < 9; i++) {
    const y = box.y + 24 + (box.height - 48) * (i / 8);
    await page.mouse.move(box.x + 20, y, { steps: 2 });
    await page.mouse.move(box.x + box.width - 20, y, { steps: 8 });
    if (await page.locator('app-scratch .prize.won').count()) break;
  }
  await page.mouse.up();
  const prize = page.locator('app-scratch .prize');
  await expect(prize).toHaveClass(/won/);
  const hu = await prize.locator('b').textContent();
  await page.mouse.move(2, 2);
  await page.getByRole('link', { name: /English/ }).first().click(); // the switch of language, while the card is up
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(prize.locator('em')).toHaveText(/Collect the real prize/);
  const en = await prize.locator('b').textContent();
  const titles = (l: 'en' | 'hu') => EXTRA[l].prizes.map((p) => p.title);
  expect(titles('en').indexOf(en!)).toBeGreaterThanOrEqual(0); // an English prize...
  expect(titles('en').indexOf(en!)).toBe(titles('hu').indexOf(hu!)); // ...and the very one that was there
});

test.describe('the scratch card on a touch screen', () => {
  test.use({ hasTouch: true, isMobile: true });

  const finger = async (page: Page) => {
    const cdp = await page.context().newCDPSession(page);
    const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', x?: number, y?: number) =>
      cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: x!, y: y! }] });
    return { start: (x: number, y: number) => send('touchStart', x, y), move: (x: number, y: number) => send('touchMove', x, y), end: () => send('touchEnd') };
  };
  const setup = async (page: Page) => {
    await page.setViewportSize({ width: 390, height: 780 });
    await ready(page, '/hu/');
    await page.waitForTimeout(500);
    return (await page.locator('.portrait').boundingBox())!;
  };

  test('sideways strokes scratch at once, and the page stays where it is', async ({ page }) => {
    const box = await setup(page);
    const f = await finger(page);
    const y0 = await page.evaluate(() => scrollY);
    await f.start(box.x + 20, box.y + 30);
    for (let r = 0; r < 9; r++) {
      const y = box.y + 28 + r * ((box.height - 56) / 8);
      const [a, b] = r % 2 ? [box.x + box.width - 20, box.x + 20] : [box.x + 20, box.x + box.width - 20];
      for (let k = 0; k <= 8; k++) await f.move(a + ((b - a) * k) / 8, y);
      if (await page.locator('app-scratch .prize.won').count()) break;
    }
    await f.end();
    await expect(page.locator('app-scratch .prize')).toHaveClass(/won/);
    expect(await page.evaluate(() => scrollY)).toBe(y0);
  });

  test('a finger held still arms the photo, and then every stroke scratches, up and down too, without scrolling the page', async ({ page }) => {
    const box = await setup(page);
    const f = await finger(page);
    const y0 = await page.evaluate(() => scrollY);
    await f.start(box.x + 20, box.y + 40);
    await expect(page.locator('.portrait')).toHaveClass(/armed/, { timeout: 2000 }); // it is ready
    for (let c = 0; c < 9; c++) {
      const x = box.x + 20 + c * ((box.width - 40) / 8);
      const [a, b] = c % 2 ? [box.y + box.height - 20, box.y + 20] : [box.y + 20, box.y + box.height - 20];
      for (let k = 0; k <= 8; k++) await f.move(x, a + ((b - a) * k) / 8);
      if (await page.locator('app-scratch .prize.won').count()) break;
    }
    await f.end();
    await expect(page.locator('app-scratch .prize')).toHaveClass(/won/);
    await expect(page.locator('.portrait')).not.toHaveClass(/armed/);
    expect(await page.evaluate(() => scrollY)).toBe(y0);
  });

  test('a swipe up or down that starts on the photo is the page scrolling, not a scratch', async ({ page }) => {
    const box = await setup(page);
    const f = await finger(page);
    await f.start(box.x + box.width / 2, box.y + box.height - 20);
    for (let k = 1; k <= 8; k++) await f.move(box.x + box.width / 2 + k, box.y + box.height - 20 - k * 12);
    await f.end();
    await expect(page.locator('app-scratch .prize')).not.toHaveClass(/on/);
  });
});

test.describe('the Slimfony page', () => {
  test('is a page of its own, in English, with nothing of the CV in it', async ({ page }) => {
    await page.goto('/slimfony/');
    await expect(page.locator('h1')).toContainText('FrankenPHP worker mode');
    await expect(page.getByRole('link', { name: /Back to the CV/ })).toHaveCount(0);
    await expect(page).toHaveTitle(/slimfony\/core/);
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', 'https://er2es.github.io/slimfony/');
    await expect(page.locator('app-home')).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  });

  test('has no accessibility violations, in the light and in the dark', async ({ page }) => {
    for (const scheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto('/slimfony/');
      await page.waitForTimeout(800);
      const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
      expect(r.violations.map((v) => v.id)).toEqual([]);
    }
  });

  test('the chart shows the measured figures and follows the keyboard', async ({ page }) => {
    await page.goto('/slimfony/');
    const num = page.locator('.sl-big b');
    await expect(num).toHaveText('12.9'); // authenticated, token remembered
    const every = page.getByLabel('Verify the JWT signature on every request');
    await expect(every).toBeDisabled();
    // the page is a lazy chunk that hydrates a moment after the first paint: the first key press is retried until it takes
    await expect(async () => {
      await page.getByRole('button', { name: 'JWT EdDSA' }).focus();
      await page.keyboard.press('Enter');
      await expect(num).toHaveText('12.6', { timeout: 800 });
    }).toPass();
    await every.focus();
    await page.keyboard.press('Space');
    await expect(num).toHaveText('60.3');
    await page.getByRole('button', { name: 'JWT RS256' }).click();
    await expect(num).toHaveText('57.2');
    await page.getByRole('button', { name: 'JWT ES256' }).click();
    await expect(num).toHaveText('95.4');
    await page.getByRole('button', { name: 'public route' }).click();
    await expect(num).toHaveText('11.5');
    await expect(every).toBeDisabled();
    await expect(page.locator('.sl-fig')).toHaveAttribute('aria-label', /11\.5 microseconds/);
  });

  test('is reached from the project tile of the CV', async ({ page }) => {
    await page.goto('/');
    const [tab] = await Promise.all([page.context().waitForEvent('page'), page.locator('#p-slimfony a', { hasText: 'Project page' }).click()]);
    await expect(tab).toHaveURL(/\/slimfony\/$/);
  });

  test('works at 360 px and with reduced motion', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/slimfony/');
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
    await expect(page.locator('.sl-top')).toBeVisible();
    await expect(page.locator('.sl-core').first()).toBeVisible();
  });
});

test.describe('the Fuzzphony page', () => {
  test('is a page of its own, in English, with nothing of the CV in it', async ({ page }) => {
    await page.goto('/fuzzphony/');
    await expect(page.locator('h1')).toContainText('Typo-tolerant search for PHP');
    await expect(page).toHaveTitle(/Fuzzphony/);
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', 'https://er2es.github.io/fuzzphony/');
    await expect(page.locator('app-home')).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  });

  test('has no accessibility violations, in the light and in the dark', async ({ page }) => {
    for (const scheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto('/fuzzphony/');
      await page.waitForTimeout(1500);
      const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
      expect(r.violations.map((v) => v.id)).toEqual([]);
    }
  });

  test('the demo proofreads a typed query, by keyboard alone', async ({ page }) => {
    await page.goto('/fuzzphony/');
    await expect(page.locator('.fz-q')).toHaveValue('wireles mouse'); // the prerendered state
    await expect(page.locator('.fz-hits li').first()).toContainText('Wireless mouse');
    await expect(page.locator('.fz-k-ins')).toHaveCount(1);
    const demo = page.locator('.fz-hr'); // (the linkage chapter has its own language buttons)
    // the page is a lazy chunk that hydrates a moment after the first paint: the first key press is retried until it takes
    await expect(async () => {
      await demo.getByRole('button', { name: 'Magyar' }).focus();
      await page.keyboard.press('Enter');
      await expect(page.locator('.fz-q')).toHaveValue('kavefozo', { timeout: 800 });
    }).toPass();
    await expect(page.locator('.fz-hits li')).toHaveCount(3);
    await expect(page.locator('.fz-q')).toHaveAttribute('lang', 'hu');
    await demo.getByRole('button', { name: '日本語' }).click();
    await expect(page.locator('.fz-q')).toHaveValue('らーめん');
    await expect(page.locator('.fz-hits li').first()).toContainText('ラーメン');
    await demo.getByRole('button', { name: 'タワー' }).click();
    await expect(page.locator('.fz-hits li')).toHaveCount(1);
    await page.locator('.fz-q').fill('zebra');
    await expect(page.locator('.fz-hits li')).toHaveCount(0);
    await expect(page.locator('.fz-count')).toHaveText(/No product holds every word/);
  });

  test('the linkage chapter shows pairs in English and in Hungarian', async ({ page }) => {
    await ready(page, '/fuzzphony/'); // the buttons work once the page has hydrated
    const ch = page.locator('#fz-link-h').locator('xpath=ancestor::section');
    await expect(ch.locator('.fz-stamp')).toHaveText('match');
    await ch.getByRole('button', { name: 'Magyar' }).click();
    await expect(ch.locator('.fz-lk')).toHaveAttribute('lang', 'hu');
    await ch.getByRole('button', { name: 'Névrokonok' }).click();
    await expect(ch.locator('.fz-stamp')).toHaveText('no match');
  });

  test('an address that does not exist gets a 404 page that works without a server round trip', async ({ page }) => {
    const res = await page.goto('/fuzzfony');
    expect(res?.status()).toBe(404);
    await expect(page.getByRole('link', { name: /CV \(English\)/ })).toBeVisible();
    await expect(page.getByRole('link', { name: 'did you mean /fuzzphony/ ?' })).toBeVisible();
    await expect.poll(() => page.evaluate(() => document.body.className)).toMatch(/^u-/); // the script ran (the CSP let it)
  });

  test('is reached from the project tile of the CV', async ({ page }) => {
    await page.goto('/');
    const link = page.locator('#p-fuzzphony a', { hasText: 'Project page' });
    await expect(link).toHaveAttribute('target', '_blank');
    const [tab] = await Promise.all([page.context().waitForEvent('page'), link.click()]);
    await expect(tab).toHaveURL(/\/fuzzphony\/$/);
  });

  test('works at 360 px and with reduced motion', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/fuzzphony/');
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.getByRole('link', { name: /Back to the CV/ })).toHaveCount(0);
  });
});

test('an article that the Symfony weekly linked carries a mark with a link to the issue', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/');
  await page.locator('#about-research').scrollIntoViewIfNeeded();
  for (let i = 0; i < 6; i++) await page.locator('.more-articles:visible').first().click({ timeout: 1500 }).catch(() => undefined);
  const mark = page.locator('.feat');
  await expect(mark).toHaveCount(4);
  await expect(page.locator('#p-slimfony .weekly a')).toHaveAttribute('href', /a-week-of-symfony-1038-/);
  await expect(page.locator('.feat[href*="1031"]')).toHaveAttribute('href', /#they-talked-about-us:~:text=/);
  for (const n of [1031, 1038, 1039, 1041]) {
    const m = page.locator(`.feat[href*="a-week-of-symfony-${n}-"]`);
    await expect(m).toHaveCount(1);
    await expect(m).toHaveAttribute('target', '_blank');
    await expect(m).toContainText(`A Week of Symfony #${n}`);
  }
  await expect(page.locator('.feat[href*="1031"]').locator('xpath=preceding-sibling::a[1]')).toHaveAttribute('href', /i-couldnt-touch-the-database/);
});

test('the EasyAdmin list of the Fuzzphony page shows what the integration changes', async ({ page }) => {
  await ready(page, '/fuzzphony/');
  const admin = page.locator('app-fz-admin');
  await admin.scrollIntoViewIfNeeded();
  const rows = admin.locator('tbody tr');
  await expect(rows).toHaveText([/Walter Hughes/]); // "huges", corrected
  await expect(admin.locator('mark')).toHaveText('Hughes');
  await admin.getByRole('button', { name: 'easyadmin: false' }).click();
  await expect(rows).toHaveText(['No results found.']);
  await expect(admin.getByRole('status')).toContainText('as it was typed');
  await admin.getByRole('button', { name: 'gner' }).click(); // what EasyAdmin finds…
  await expect(rows).toHaveText([/Anna Wagner/]);
  await admin.getByRole('button', { name: 'easyadmin: true' }).click(); // …is still found
  await expect(rows).toHaveText([/Anna Wagner/]);
  await admin.getByRole('button', { name: 'C-10428' }).click();
  await expect(admin.getByRole('status')).toContainText('A code is not corrected');
  await admin.getByRole('searchbox', { name: 'Search the customers' }).fill('');
  await expect(rows).toHaveCount(6);
});

test('the Fuzzphony project card links the PHP Magazine article, in a new tab', async ({ page }) => {
  await page.goto('/');
  const link = page.locator('#p-fuzzphony a', { hasText: 'PHP Magazine' });
  await expect(link).toHaveAttribute('href', /phpmagazine\.net\/2026\/11\/fuzzphony-postgresql-search-php-without-elasticsearch/);
  await expect(link).toHaveAttribute('target', '_blank');
});

for (const path of ['/fuzzphony/', '/slimfony/']) {
  test(`${path} keeps the whole top bar, theme switch included, inside a 360 px screen`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto(path);
    const box = await page.getByRole('switch', { name: /Dark/ }).boundingBox();
    expect(box && box.x + box.width).toBeLessThanOrEqual(360);
    for (const a of await page.locator('header nav a').all()) {
      const b = await a.boundingBox();
      expect(b && b.x + b.width).toBeLessThanOrEqual(360);
    }
  });

  test(`${path} starts in the theme of the system and has a switch in the top bar that keeps its choice`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto(path);
    const sw = page.getByRole('switch', { name: /Dark/ });
    await expect(sw).toHaveAttribute('aria-checked', 'false');
    const bg = () => page.evaluate((tag) => getComputedStyle(document.querySelector(tag)!).backgroundColor, path === '/fuzzphony/' ? 'app-fuzzphony' : 'app-slimfony');
    const light = await bg();
    await sw.click();
    await expect(sw).toHaveAttribute('aria-checked', 'true');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect.poll(bg).not.toBe(light);
    await page.reload();
    await expect(page.getByRole('switch', { name: /Dark/ })).toHaveAttribute('aria-checked', 'true');
  });
}
