import { parse } from 'parse5';

// Hosting corrections for references in the embedded documentation submodules.
const externalReferences = new Map([
  ['https://rustwasm.github.io/wasm-bindgen/', 'https://wasm-bindgen.github.io/wasm-bindgen/'],
  ['https://rustwasm.github.io/wasm-bindgen/wasm-bindgen-test/index.html', 'https://wasm-bindgen.github.io/wasm-bindgen/wasm-bindgen-test/index.html'],
  ['https://rustwasm.github.io/wasm-pack/', 'https://wasm-bindgen.github.io/wasm-pack/'],
  ['https://dioxuslabs.com/learn/', 'https://dioxuslabs.com/learn/0.7/'],
  ['https://nexte.st/docs/ci-features/', 'https://nexte.st/docs/configuration/#profiles'],
  ['https://github.com/ids1024/cargo-trust', 'https://github.com/JumpiiX/cargo-trust'],
  ['https://www.cisa.gov/resources-tools/resources/software-acquisition-guide-government-enterprise-consumers', 'https://www.cisa.gov/sites/default/files/2024-07/PDM24050%20Software%20Acquisition%20Guide%20for%20Government%20Enterprise%20ConsumersV2_508c.pdf'],
  ['https://www.esper.io/devices/sonim-xp8', 'https://sonimtech.com/support/device-support-guides'],
]);

function correctedTarget(href, { origin, pagePath, prefix, repository }) {
  if (!URL.canParse(href, origin + pagePath)) return;
  const url = new URL(href, origin + pagePath);
  const external = externalReferences.get(url.origin + url.pathname);
  if (external) {
    const target = new URL(external);
    if (!target.hash) target.hash = url.hash;
    return target.href;
  }
  if (url.origin !== origin || !url.pathname.startsWith(prefix)) return;
  const path = url.pathname.slice(prefix.length);
  if (/^(?:skills\/[^/]+\/SKILL\.md|tools\/[^/]+\/README\.md)$/.test(path)) {
    return `https://github.com/kerryhatcher/${repository}/blob/main/${path}${url.search}${url.hash}`;
  }
}

function notFoundMetadata(node, base, pagePath) {
  if (pagePath !== `${base}/404.html`) return;
  const attrs = Object.fromEntries((node.attrs ?? []).map(attr => [attr.name, attr.value]));
  const canonical = node.tagName === 'link' && attrs.rel === 'canonical';
  const openGraph = node.tagName === 'meta' && attrs.property === 'og:url';
  if (!canonical && !openGraph) return;
  const name = canonical ? 'href' : 'content';
  if (!URL.canParse(attrs[name])) return;
  const url = new URL(attrs[name]);
  if (url.pathname !== `${base}/404/`) return;
  url.pathname = pagePath;
  const location = node.sourceCodeLocation.attrs[name];
  return { start: location.startOffset, end: location.endOffset,
    value: `${name}="${url.href.replaceAll('&', '&amp;').replaceAll('"', '&quot;')}"` };
}

// Repository files are not routes in the embedded documentation site.
export function linkRepositoryFiles(html, { base, repository, pagePath }) {
  const document = parse(html, { sourceCodeLocationInfo: true });
  const edits = [];
  const origin = 'https://docs.invalid';
  const prefix = `${base}/`;
  function visit(node) {
    const metadata = notFoundMetadata(node, base, pagePath);
    if (metadata) edits.push(metadata);
    if (node.tagName === 'a') {
      const href = node.attrs.find(attr => attr.name === 'href');
      const target = href && correctedTarget(href.value, { origin, pagePath, prefix, repository });
      if (target) {
        const location = node.sourceCodeLocation.attrs.href;
        edits.push({ start: location.startOffset, end: location.endOffset,
          value: `href="${target.replaceAll('&', '&amp;').replaceAll('"', '&quot;')}"` });
      }
    }
    // The XP8 reference uses the publisher's name and a bare URL as its label.
    if (node.nodeName === '#text' && node.value === 'Esper, Sonim XP8 device page: ') {
      const location = node.sourceCodeLocation;
      edits.push({ start: location.startOffset, end: location.endOffset,
        value: 'Sonim, XP8 manuals and datasheets: ' });
    }
    if (node.nodeName === '#text' && node.parentNode?.tagName === 'a'
      && node.value === 'https://www.esper.io/devices/sonim-xp8') {
      const location = node.sourceCodeLocation;
      edits.push({ start: location.startOffset, end: location.endOffset,
        value: 'https://sonimtech.com/support/device-support-guides' });
    }
    for (const child of node.childNodes ?? []) visit(child);
  }
  visit(document);
  for (const edit of edits.sort((a, b) => b.start - a.start)) {
    html = html.slice(0, edit.start) + edit.value + html.slice(edit.end);
  }
  return html;
}
