import { expect, test } from 'bun:test';
import { ORIGIN, securityGate, validateManifest, waitForRelease } from './core';
import { extractLinks } from './links-core';
const sha = 'a'.repeat(40);
test('release manifest rejects another revision and off-site paths', () => {
  expect(validateManifest({ sha, origin: ORIGIN, paths: ['/'] }, sha).paths).toEqual(['/']);
  for (const value of [{ sha: 'b'.repeat(40), origin: ORIGIN, paths: ['/'] }, { sha, origin: ORIGIN, paths: ['//evil.example/'] }, { sha, origin: ORIGIN, paths: [] }]) expect(() => validateManifest(value, sha)).toThrow();
});
test('readiness retries an old release and accepts only the deployed SHA', async () => {
  let calls = 0;
  await waitForRelease(sha, { attempts: 2, sleep: async () => {}, fetcher: (async () => Response.json({ sha: ++calls === 1 ? 'old' : sha })) as typeof fetch });
  expect(calls).toBe(2);
  await expect(waitForRelease(sha, { attempts: 2, sleep: async () => {}, fetcher: (async () => Response.json({ sha: 'old' })) as typeof fetch })).rejects.toThrow('not live');
});
test('link collection resolves page fragments, relative paths and HTML entities', () => {
  const links = extractLinks('<a href="#section">A</a><a href="../other/">B</a><a href="https://external.example/?a=1&amp;b=2">C</a><img src="/image.png"><form action="https://forms.example/submit"></form><a href="mailto:test@example.com">D</a>', ORIGIN + '/post/');
  expect(links).toEqual([ORIGIN + '/image.png', ORIGIN + '/other/', ORIGIN + '/post/', ORIGIN + '/post/#section', 'https://external.example/?a=1&b=2'].sort());
  expect(extractLinks('<base href="/docs/"><a href="guide/">Guide</a>', ORIGIN + '/post/')).toContain(ORIGIN + '/docs/guide/');
});
test('TLS security gate detects high findings and fails incomplete scans', () => {
  expect(securityGate('testssl', [{ severity: 'OK' }, { severity: 'LOW' }], 0).blocking).toHaveLength(0);
  expect(securityGate('testssl', [{ severity: 'HIGH' }], 0).blocking).toHaveLength(1);
  expect(() => securityGate('testssl', [], 0)).toThrow();
  expect(() => securityGate('testssl', [{ severity: 'OK' }], 246)).toThrow();
});
test('ZAP retains medium findings and fails high risk or missing reports', () => {
  expect(securityGate('zap', { site: [{ alerts: [{ riskcode: '2' }] }] }, 2).blocking).toHaveLength(0);
  expect(securityGate('zap', { site: [{ alerts: [{ riskcode: '3' }] }] }, 0).blocking).toHaveLength(1);
  expect(() => securityGate('zap', { site: [] }, 0)).toThrow();
  expect(() => securityGate('zap', { site: [{ alerts: [] }] }, 3)).toThrow();
});
