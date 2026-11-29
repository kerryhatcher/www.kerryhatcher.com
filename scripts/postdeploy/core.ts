export const ORIGIN = 'https://www.kerryhatcher.com';
export type Manifest = { sha: string; origin: string; paths: string[] };
export function validateManifest(value: any, expectedSha: string): Manifest {
  if (!/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(expectedSha) || value?.sha !== expectedSha || value.origin !== ORIGIN || !Array.isArray(value.paths) || !value.paths.length) throw new Error('Deployment manifest does not match this production release');
  if (value.paths.some((path: unknown) => typeof path !== 'string' || !path.startsWith('/') || new URL(path, ORIGIN).origin !== ORIGIN)) throw new Error('Invalid production path');
  return value;
}
export async function waitForRelease(sha: string, options: { fetcher?: typeof fetch; sleep?: (ms: number) => Promise<any>; attempts?: number } = {}) {
  const fetcher = options.fetcher ?? fetch;
  let last = 'No response';
  for (let i = 0; i < (options.attempts ?? 12); i++) {
    try {
      const response = await fetcher(`${ORIGIN}/deployment.json?release=${sha}&attempt=${i}`, { cache: 'no-store', signal: AbortSignal.timeout(5000) });
      if (response.ok && (await response.json()).sha === sha) return;
      last = `Unexpected release or HTTP ${response.status}`;
    } catch (error) { last = String(error); }
    if (i + 1 < (options.attempts ?? 12)) await (options.sleep ?? Bun.sleep)(5000);
  }
  throw new Error(`Expected release is not live: ${last}`);
}
export function securityGate(tool: 'testssl' | 'zap', report: any, exitCode: number): { findings: any[]; blocking: any[] } {
  if (tool === 'testssl') {
    if (exitCode !== 0 || !Array.isArray(report) || !report.length || !report.some(item => typeof item.severity === 'string')) throw new Error('testssl did not produce a complete scan');
    return { findings: report, blocking: report.filter(item => ['HIGH', 'CRITICAL', 'FATAL', 'ERROR'].includes(String(item.severity).toUpperCase())) };
  }
  if (![0, 2].includes(exitCode) || !Array.isArray(report?.site) || !report.site.length || report.site.some((site: any) => !Array.isArray(site.alerts))) throw new Error('ZAP did not produce a complete scan');
  const findings = report.site.flatMap((site: any) => site.alerts);
  if (findings.some((alert: any) => !/^\d+$/.test(String(alert.riskcode)))) throw new Error('Unrecognized ZAP risk code');
  return { findings, blocking: findings.filter((alert: any) => Number(alert.riskcode) >= 3) };
}
