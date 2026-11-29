import { docSites } from '../src/lib/docs';
import { expect, test } from '@playwright/test';
import { baseline, routes } from './support/baseline';
import { parseFeed, parseSitemap } from './support/xml';

test('feed.xml is a valid Atom feed matching the baseline', async ({ page, request }) => {
  const res = await request.get('/feed.xml');
  expect(res.status()).toBe(200);
  expect(res.headers()['content-type']).toMatch(/xml|atom/);
  await page.goto('/404.html');
  const feed = await parseFeed(page, await res.text());

  const { entries: expectedEntries, ...expectedMeta } = baseline.feed;
  const { entries, ...meta } = feed;
  expect(meta).toEqual(expectedMeta);
  expect(entries).toEqual(expectedEntries);
});

test('sitemap.xml preserves site URLs and includes every embedded docs sitemap', async ({ page, request }) => {
  const res = await request.get('/sitemap.xml');
  expect(res.status()).toBe(200);
  await page.goto('/404.html');
  const sitemap = await parseSitemap(page, await res.text());
  const sort = (u: { loc: string }[]) => [...u].sort((a, b) => a.loc.localeCompare(b.loc));
  const embedded = (loc: string) => docSites.some(doc => new URL(loc).pathname.startsWith(doc.url));
  const mainUrls = sitemap.urls.filter(({ loc }) => !embedded(loc));
  for (const doc of docSites) {
    const index = await request.get(`${doc.url}sitemap-0.xml`);
    expect(index.status()).toBe(200);
    const child = await parseSitemap(page, await index.text());
    expect(child.urls.length).toBeGreaterThan(0);
    expect(sort(sitemap.urls.filter(({ loc }) => new URL(loc).pathname.startsWith(doc.url))))
      .toEqual(sort(child.urls));
  }
  expect(new Set(sitemap.urls.map(url => url.loc)).size).toBe(sitemap.urls.length);
  expect(sort(mainUrls)).toEqual(sort(baseline.sitemap.urls));
  expect(mainUrls.map(({ loc }) => new URL(loc).pathname).sort())
    .toEqual(routes.filter(route => !['/404.html', '/contact/'].includes(route)).sort());
});

test('the legacy redirect stub is excluded from the sitemap', async ({ page, request }) => {
  await page.goto('/404.html');
  const sitemap = await parseSitemap(page, await (await request.get('/sitemap.xml')).text());
  expect(sitemap.urls.map((u) => u.loc).join('\n')).not.toContain('out-of-road');
});
