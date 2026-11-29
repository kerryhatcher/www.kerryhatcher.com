export type Finding = { file: string; rule: string; message: string; level: 'error' | 'warning'; count?: number };
export function key(finding: Finding): string { return JSON.stringify([finding.file, finding.rule, finding.message]); }
export function regressions(findings: Finding[], baseline: Record<string, number>) {
  const counts: Record<string, number> = {};
  for (const finding of findings.filter(f => f.level === 'error')) counts[key(finding)] = (counts[key(finding)] ?? 0) + (finding.count ?? 1);
  return Object.entries(counts).filter(([id, count]) => count > (baseline[id] ?? 0)).map(([id, count]) => ({ id: JSON.parse(id), count, allowed: baseline[id] ?? 0 }));
}
export function baselineCounts(findings: Finding[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const finding of findings.filter(f => f.level === 'error')) counts[key(finding)] = (counts[key(finding)] ?? 0) + (finding.count ?? 1);
  return counts;
}
