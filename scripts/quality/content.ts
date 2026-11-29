import { parse } from 'parse5';
import type { Finding } from './policy';

export function jsonLdErrors(html: string, file: string): Finding[] {
  const findings: Finding[] = [];
  function visit(node: any) {
    if (node.tagName === 'script' && node.attrs?.some((a: any) => a.name === 'type' && a.value.toLowerCase() === 'application/ld+json')) {
      try { JSON.parse((node.childNodes ?? []).map((n: any) => n.value ?? '').join('')); }
      catch { findings.push({ file, rule: 'json-ld-syntax', message: 'Invalid JSON-LD JSON syntax', level: 'error' }); }
    }
    for (const child of node.childNodes ?? []) visit(child);
  }
  visit(parse(html));
  return findings;
}

export function linkFindings(report: any, origin: string): Finding[] {
  if (!report || typeof report.error_map !== 'object' || report.error_map === null) throw new Error('Invalid lychee report');
  return Object.values(report.error_map).flatMap((list: any) => {
    if (!Array.isArray(list)) throw new Error('Invalid lychee error list');
    return list.map((item: any) => {
      if (typeof item.url !== 'string' || typeof item.status?.text !== 'string') throw new Error('Invalid lychee finding');
      const local = new URL(item.url).origin === origin;
      return { file: local ? new URL(item.url).pathname + new URL(item.url).hash : item.url, rule: 'broken-link', message: item.status.text,
        level: local || [404, 410].includes(Number(item.status.code)) ? 'error' as const : 'warning' as const };
    });
  });
}
