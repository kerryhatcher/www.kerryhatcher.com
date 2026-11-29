import { parse } from 'parse5';

// Repository files are not routes in the embedded documentation site.
export function linkRepositoryFiles(html, { base, repository, pagePath }) {
  const document = parse(html, { sourceCodeLocationInfo: true });
  const edits = [];
  const origin = 'https://docs.invalid';
  const prefix = `${base}/`;
  function visit(node) {
    if (node.tagName === 'a') {
      const href = node.attrs.find(attr => attr.name === 'href');
      if (href) {
        const url = new URL(href.value, origin + pagePath);
        const path = url.pathname.slice(prefix.length);
        if (url.origin === origin && url.pathname.startsWith(prefix)
          && /^(?:skills\/[^/]+\/SKILL\.md|tools\/[^/]+\/README\.md)$/.test(path)) {
          const location = node.sourceCodeLocation.attrs.href;
          const target = `https://github.com/kerryhatcher/${repository}/blob/main/${path}${url.search}${url.hash}`;
          edits.push({ start: location.startOffset, end: location.endOffset,
            value: `href="${target.replaceAll('&', '&amp;').replaceAll('"', '&quot;')}"` });
        }
      }
    }
    for (const child of node.childNodes ?? []) visit(child);
  }
  visit(document);
  for (const edit of edits.sort((a, b) => b.start - a.start)) {
    html = html.slice(0, edit.start) + edit.value + html.slice(edit.end);
  }
  return html;
}
