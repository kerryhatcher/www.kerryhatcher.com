import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { ORIGIN, SITE_DIR } from './support/site';
import { discoverPages } from '../scripts/accessibility/site';
import { axeTags } from '../scripts/accessibility/config';
import { waitForRenderedDiagrams } from '../scripts/accessibility/ready';

const routes = discoverPages(SITE_DIR).filter(page => !page.redirect).map(page => page.path);
for (const { colorScheme, width } of [
  { colorScheme: 'light', width: 1280 },
  { colorScheme: 'dark', width: 1280 },
  { colorScheme: 'light', width: 390 },
] as const) {
  test(`WCAG 2.2 AA across every built page (${colorScheme}, ${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    test.setTimeout(240000);
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
    await page.route('**/*', route => new URL(route.request().url()).origin === new URL(ORIGIN).origin ? route.continue() : route.abort());
    const failures: unknown[] = [];
    for (const path of routes) {
      await page.goto(path);
      await waitForRenderedDiagrams(page);
      // Redirect stubs are navigation mechanisms, not rendered reading surfaces.
      if (await page.locator('meta[http-equiv="refresh"]').count()) continue;
      const results = await new AxeBuilder({ page }).withTags(axeTags).analyze();
      if (results.violations.length) failures.push({ path, violations: results.violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => ({ target: n.target, summary: n.failureSummary })) })) });
    }
    expect(failures).toEqual([]);
  });
}

test('keyboard skip navigation moves focus into main and exposes focused content', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/about/');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('main')).toBeFocused();
  await page.keyboard.press('Tab');
  const focused = page.locator(':focus');
  await expect(focused).toBeVisible();
  expect(await focused.evaluate(el => el.getBoundingClientRect().top >= document.querySelector('header')!.getBoundingClientRect().bottom)).toBeTruthy();
});

test('every built page reflows with WCAG text spacing at 320px', async ({ page }) => {
  test.setTimeout(120000);
  await page.setViewportSize({ width: 320, height: 874 });
  await page.route('**/*', route => new URL(route.request().url()).origin === new URL(ORIGIN).origin ? route.continue() : route.abort());
  for (const path of routes) {
    await page.goto(path);
    await page.addStyleTag({ content: '* { line-height: 1.5 !important; letter-spacing: .12em !important; word-spacing: .16em !important; } p { margin-bottom: 2em !important; }' });
    expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(320);
  }
});

for (const width of [390, 1280]) {
  test(`documentation search and navigation work by keyboard (${width}px)`, async ({ page }) => {
    // Search must initialize when opened even if the browser never becomes idle.
    await page.addInitScript(() => { window.requestIdleCallback = () => 0; });
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/rust-dev/');
    const search = page.getByRole('button', { name: 'Search', exact: true });
    await search.focus();
    await page.keyboard.press('Enter');
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('textbox', { name: 'Search', exact: true })).toBeFocused();
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    expect(results.violations).toEqual([]);
    await page.keyboard.press('Escape');
    await expect(dialog).not.toBeVisible();
    await expect(search).toBeFocused();
  });
}
