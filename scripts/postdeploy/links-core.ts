import { parse } from 'parse5';
export function extractLinks(html: string, pageUrl: string): string[] {
  const document: any = parse(html);
  let base = pageUrl;
  function walk(node: any, visit: (node: any) => void) { visit(node); for (const child of node.childNodes ?? []) walk(child, visit); }
  let foundBase = false;
  walk(document, node => { if (node.tagName === 'base' && !foundBase) { const href = node.attrs?.find((a: any) => a.name === 'href')?.value; if (href) { base = new URL(href, pageUrl).href; foundBase = true; } } });
  const links = new Set<string>([pageUrl]);
  walk(document, node => {
    for (const attr of node.attrs ?? []) {
      if (!['href', 'src', 'poster', 'cite'].includes(attr.name) || !attr.value || node.tagName === 'base') continue;
      try { const url = new URL(attr.value, base); if (['http:', 'https:'].includes(url.protocol)) links.add(url.href); } catch { /* Invalid URL is handled by HTML validators. */ }
    }
  });
  return [...links].sort((a, b) => a.localeCompare(b, 'en'));
}
