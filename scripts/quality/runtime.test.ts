import { expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import stylelint from 'stylelint';
import { assertStylelintCompleted, runWithFreshAssertions } from './runtime';

test('invalid Stylelint options are scanner failures, not clean scans', async () => {
  const result = await stylelint.lint({ code: 'a { color: #fff; }', config: { rules: { 'color-no-invalid-hex': false } } });
  expect(result.results[0].invalidOptionWarnings.length).toBeGreaterThan(0);
  expect(() => assertStylelintCompleted(result.results)).toThrow('Stylelint scanner failure');
});

test('CSS parse failures are not baseline-eligible findings', async () => {
  const result = await stylelint.lint({ code: 'a { color:', config: { rules: { 'color-no-invalid-hex': true } } });
  expect(() => assertStylelintCompleted(result.results)).toThrow('Stylelint scanner failure');
});

test('failed Lighthouse collection cannot reuse previous assertion failures', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'lhci-contract-'));
  const path = join(dir, 'assertion-results.json');
  try {
    await Bun.write(path, JSON.stringify([{ level: 'error', passed: false }]));
    await expect(runWithFreshAssertions(path, async () => ({ code: 1 }))).rejects.toThrow('current assertion results');
    expect(await Bun.file(path).exists()).toBe(false);
    const fresh = await runWithFreshAssertions(path, async () => {
      await Bun.write(path, '[]');
      return { code: 0 };
    });
    expect(fresh.assertions).toEqual([]);
  } finally { await rm(dir, { recursive: true, force: true }); }
});
