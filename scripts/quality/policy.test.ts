import { expect, test } from 'bun:test';
import { baselineCounts, regressions, type Finding } from './policy';
import { jsonLdErrors, linkFindings } from './content';
const finding: Finding = { file: 'dist/index.html', rule: 'content-model', message: 'Invalid child', level: 'error' };
test('legacy policy rejects new files and increased error counts', () => {
  const baseline = baselineCounts([finding]);
  expect(regressions([finding], baseline)).toEqual([]);
  expect(regressions([finding, finding], baseline)).toHaveLength(1);
  expect(regressions([{ ...finding, file: 'dist/new/index.html' }], baseline)).toHaveLength(1);
  expect(regressions([{ ...finding, level: 'warning' }], {})).toEqual([]);
});
test('malformed JSON-LD fails even when metadata extraction ignores it', () => {
  expect(jsonLdErrors('<script type="application/ld+json">{"@type":</script>', '/')).toHaveLength(1);
  expect(jsonLdErrors('<script type="application/ld+json">{"@type":"BlogPosting"}</script>', '/')).toEqual([]);
});
test('link policy blocks local failures and external gone pages, discloses blocking servers', () => {
  const result = linkFindings({ error_map: { source: [
    { url: 'http://127.0.0.1:123/nope', status: { code: 404, text: 'Not Found' } },
    { url: 'https://example.org/gone', status: { code: 410, text: 'Gone' } },
    { url: 'https://example.org/blocked', status: { code: 403, text: 'Forbidden' } },
  ] } }, 'http://127.0.0.1:123');
  expect(result.map(f => f.level)).toEqual(['error', 'error', 'warning']);
  expect(result[0].file).toBe('/nope');
  expect(() => linkFindings({}, '')).toThrow();
});

test('structured-data extractor still detects JSON-LD and fails missing required metadata', async () => {
  const { createRequire } = await import('node:module');
  const { structuredDataTest } = createRequire(import.meta.url)('structured-data-testing-tool');
  const html = '<html><head><meta property="og:title" content="Example"><script type="application/ld+json">{"@context":"https://schema.org","@type":"BlogPosting","headline":"Example"}</script></head></html>';
  const result = await structuredDataTest(html);
  expect(result.schemas).toContain('BlogPosting');
  await expect(structuredDataTest(html, { tests: [{ type: 'metatag', test: '"og:url"', description: 'Canonical Open Graph URL' }] })).rejects.toMatchObject({ type: 'VALIDATION_FAILED' });
});
