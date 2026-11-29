import { rm } from 'node:fs/promises';
import type { LintResult } from 'stylelint';

/** Configuration/parser diagnostics mean the scanner did not complete reliably. */
export function assertStylelintCompleted(results: LintResult[]) {
  const diagnostics = results.flatMap(result => [
    ...result.invalidOptionWarnings ?? [], ...result.parseErrors ?? [],
    ...result.warnings.filter(warning => warning.rule === 'CssSyntaxError'),
  ]);
  if (diagnostics.length) throw new Error(`Stylelint scanner failure: ${diagnostics.map(d => d.text).join('; ')}`);
}

/** A failed collection must never inherit assertion failures from an older run. */
export async function runWithFreshAssertions<T>(path: string, run: () => Promise<T>): Promise<{ result: T; assertions: any[] }> {
  await rm(path, { force: true });
  const result = await run();
  let assertions: unknown;
  try { assertions = await Bun.file(path).json(); }
  catch { throw new Error('Lighthouse did not produce current assertion results'); }
  if (!Array.isArray(assertions)) throw new Error('Invalid Lighthouse assertion results');
  return { result, assertions };
}
