import { expect, test } from 'bun:test';
import { linkRepositoryFiles } from '../../integrations/docs-links.mjs';

const options = { base: '/rust-dev', repository: 'rusty-dev', pagePath: '/rust-dev/' };
test('embedded repository documents link to main and preserve anchors', () => {
  const html = '<a class="skill" href="skills/rust-dev/SKILL.md#setup">Rust</a><a href="../tools/bessemer/README.md">Bessemer</a>';
  const result = linkRepositoryFiles(html, { ...options, pagePath: '/rust-dev/code-quality/' });
  expect(result).toContain('href="https://github.com/kerryhatcher/rusty-dev/blob/main/tools/bessemer/README.md"');
  const skill = linkRepositoryFiles(html, options);
  expect(skill).toContain('class="skill" href="https://github.com/kerryhatcher/rusty-dev/blob/main/skills/rust-dev/SKILL.md#setup"');
  expect(linkRepositoryFiles(skill, options)).toBe(skill);
});

test('page navigation, external links, and literal code samples stay unchanged', () => {
  const html = '<a href="/rust-dev/testing/">Testing</a><a href="https://example.com/skills/rust-dev/SKILL.md">External</a><a href="#skills">Section</a><code>&lt;a href="skills/rust-dev/SKILL.md"&gt;</code>';
  expect(linkRepositoryFiles(html, options)).toBe(html);
});

test('approved documentation references change destination without rewriting code or the excluded literacy citation', () => {
  const literacy = 'https://www.thenationalliteracyinstitute.com/post/literacy-statistics-2024-2025-where-we-are-now';
  const html = `<a href="https://rustwasm.github.io/wasm-bindgen/">Guide</a><li>Esper, Sonim XP8 device page: <a href="https://www.esper.io/devices/sonim-xp8">https://www.esper.io/devices/sonim-xp8</a></li><a href="${literacy}">Literacy</a><code>https://rustwasm.github.io/wasm-bindgen/</code>`;
  const result = linkRepositoryFiles(html, options);
  expect(result).toContain('href="https://wasm-bindgen.github.io/wasm-bindgen/"');
  expect(result).toContain('Sonim, XP8 manuals and datasheets: <a href="https://sonimtech.com/support/device-support-guides">https://sonimtech.com/support/device-support-guides</a>');
  expect(result).toContain(`<a href="${literacy}">Literacy</a>`);
  expect(result).toContain('<code>https://rustwasm.github.io/wasm-bindgen/</code>');
});


test('mapped links preserve section fragments unless the replacement specifies one', () => {
  const result = linkRepositoryFiles('<a href="https://rustwasm.github.io/wasm-bindgen/#web-sys">Guide</a><a href="https://nexte.st/docs/ci-features/#old-section">CI</a>', options);
  expect(result).toContain('href="https://wasm-bindgen.github.io/wasm-bindgen/#web-sys"');
  expect(result).toContain('href="https://nexte.st/docs/configuration/#profiles"');
});


test('404 metadata points at the generated file instead of a nonexistent directory', () => {
  const html = '<link rel="canonical" href="https://www.kerryhatcher.com/rust-dev/404/"><meta property="og:url" content="https://www.kerryhatcher.com/rust-dev/404/">';
  const result = linkRepositoryFiles(html, { ...options, pagePath: '/rust-dev/404.html' });
  expect(result).toContain('href="https://www.kerryhatcher.com/rust-dev/404.html"');
  expect(result).toContain('content="https://www.kerryhatcher.com/rust-dev/404.html"');
  expect(linkRepositoryFiles(html, options)).toBe(html);
});
