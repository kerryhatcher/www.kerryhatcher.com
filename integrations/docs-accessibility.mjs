import { parse } from 'parse5';

function headingText(node) {
  if (node.attrs?.some(attr => attr.name === 'class' && /(?:^|\s)(?:sr-only|anchor-link)(?:\s|$)/.test(attr.value))) return '';
  if (node.nodeName === '#text') return node.value;
  return (node.childNodes ?? []).map(headingText).join('');
}

/** Let Mermaid generate its own SVG title/aria-labelledby from page context. */
export function nameMermaidDiagrams(html) {
  const document = parse(html, { sourceCodeLocationInfo: true });
  const edits = [];
  let pageTitle = '';
  let section = '';
  let ordinal = 0;
  function visit(node) {
    if (/^h[1-6]$/.test(node.tagName ?? '')) {
      const text = headingText(node).replace(/\s+/g, ' ').trim();
      if (node.tagName === 'h1') pageTitle = text;
      section = text;
      ordinal = 0;
    }
    if (node.tagName === 'pre' && node.attrs.some(attr => attr.name === 'class' && attr.value.split(/\s+/).includes('mermaid'))) {
      ordinal++;
      const location = node.sourceCodeLocation;
      const start = location.startTag.endOffset;
      const end = location.endTag.startOffset;
      const source = html.slice(start, end);
      if (!/^\s*accTitle\s*:/m.test(source)) {
        const title = [pageTitle, section !== pageTitle ? section : '', `diagram ${ordinal}`].filter(Boolean).join(' — ');
        const escaped = title.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
        const labelled = source.replace(/^(\s*(?:flowchart|graph)\b[^\n]*\n)/, prefix => `${prefix}accTitle: ${escaped}\n`);
        if (labelled !== source) edits.push({ start, end, text: labelled });
      }
    }
    for (const child of node.childNodes ?? []) visit(child);
  }
  visit(document);
  for (const edit of edits.reverse()) html = html.slice(0, edit.start) + edit.text + html.slice(edit.end);
  return html;
}
