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
