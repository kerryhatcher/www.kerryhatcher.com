import { expect, test } from 'bun:test';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

async function fixture(broken: boolean, missingBrowser = false, mode = 'normal', profile = 'desktop-light') {
  const dir = await mkdtemp(join(tmpdir(), 'a11y-contract-'));
  const output = join(dir, 'reports');
  try {
    await writeFile(join(dir, 'index.html'), `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Scanner acceptance fixture</title>${mode === 'mobile-only' ? '<style>@media(max-width:600px){body{color:#aaa;background:#fff}}</style>' : ''}${mode === 'low-contrast' ? '<style>body {background:oklch(0.2 0.03 252);color:oklch(0.21 0.03 252)}</style>' : ''}</head><body><main><h1>Accessibility fixture</h1><p>This document is used to test scanner exit codes.</p>${broken ? '<img src="/image.svg">' : ''}${['external-frame', 'untitled-external-frame'].includes(mode) ? `<iframe src="https://example.invalid/report" ${mode === 'external-frame' ? 'title="External report"' : ''}></iframe>` : ''}</main></body></html>`);
    await writeFile(join(dir, 'image.svg'), '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><rect width="40" height="40" fill="red"/></svg>');
    const child = Bun.spawn([process.execPath, resolve('scripts/accessibility/offline.ts'), '--profile', profile], {
      env: { ...process.env, SITE_DIR: dir, A11Y_REPORT_DIR: output, ...(missingBrowser ? { PLAYWRIGHT_BROWSERS_PATH: join(dir, 'absent-browsers') } : {}) },
      stdout: 'pipe', stderr: 'pipe',
    });
    const [stdout, stderr, code] = await Promise.all([new Response(child.stdout).text(), new Response(child.stderr).text(), child.exited]);
    const summary = await Bun.file(join(output, 'summary.json')).json();
    const ibmResults = await Bun.file(join(output, 'ibm.json')).json();
    return { code, summary, stdout, stderr, ibmResults };
  } finally { await rm(dir, { recursive: true, force: true }); }
}

test('all three engines complete a clean local fixture without scanner egress', async () => {
  const result = await fixture(false);
  expect(result.code, result.stderr).toBe(0);
  expect(result.summary.errors).toEqual([]);
  expect(result.summary.network.unexpectedHostRequestsBlocked).toEqual([]);
  expect(result.summary.network.namespaceIsolated).toBe(true);
  for (const engine of ['axe', 'pa11y', 'ibm']) {
    expect(result.summary.engines[engine].scans).toBe(1);
    expect(result.summary.engines[engine].violations).toBe(0);
  }
}, 60000);

test('each engine detects a missing image alternative and the command fails', async () => {
  const result = await fixture(true);
  expect(result.code, result.stderr).toBe(2);
  expect(result.summary.errors).toEqual([]);
  for (const engine of ['axe', 'pa11y', 'ibm']) expect(result.summary.engines[engine].violations).toBeGreaterThan(0);
}, 60000);

test('missing browser is a scanner error, never a passing accessibility result', async () => {
  const result = await fixture(false, true);
  expect(result.code).toBe(1);
  expect(result.summary.errors.length).toBeGreaterThan(0);
  for (const engine of ['axe', 'pa11y', 'ibm']) expect(result.summary.engines[engine].scans).toBe(0);
}, 60000);


test('modern-color compatibility still detects genuine low contrast', async () => {
  const result = await fixture(false, false, 'low-contrast');
  expect(result.code, result.stderr).toBe(2);
  expect(result.summary.errors).toEqual([]);
  expect(result.summary.engines.ibm.violations).toBeGreaterThan(0);
  expect(result.summary.engines.axe.violations).toBeGreaterThan(0);
}, 60000);

test('blocked external frames are disclosed separately from authored-page violations', async () => {
  const result = await fixture(false, false, 'external-frame');
  expect(result.code, result.stderr).toBe(0);
  expect(result.summary.network.externalBrowserRequestsBlocked).toContain('https://example.invalid/report');
  for (const scan of result.ibmResults) for (const finding of scan.excludedExternalFrames ?? []) expect(finding.path.dom).toMatch(/\/iframe\[\d+\]\//);
}, 60000);


test('authored iframe title errors remain failures even when the external frame is blocked', async () => {
  const result = await fixture(false, false, 'untitled-external-frame');
  expect(result.code, result.stderr).toBe(2);
  expect(result.summary.errors).toEqual([]);
  expect(result.summary.engines.axe.violations).toBeGreaterThan(0);
  expect(result.summary.engines.ibm.violations).toBeGreaterThan(0);
}, 60000);


test('Pa11y detects defects visible only at the selected mobile viewport', async () => {
  const desktop = await fixture(false, false, 'mobile-only', 'desktop-light');
  expect(desktop.summary.engines.pa11y.violations).toBe(0);
  const mobile = await fixture(false, false, 'mobile-only', 'mobile-light');
  expect(mobile.summary.errors).toEqual([]);
  expect(mobile.summary.engines.pa11y.violations).toBeGreaterThan(0);
  expect(mobile.code).toBe(2);
}, 60000);
