import { expect, test } from 'bun:test';
import { nameMermaidDiagrams } from '../../integrations/docs-accessibility.mjs';

test('diagram names use page/section context and preserve generated markup', () => {
  const html = '<h1>XP8</h1><h2>Boot &amp; security<a class="anchor-link"><span class="sr-only">Section title</span></a></h2><pre class="mermaid">flowchart LR\nA --&gt; B</pre><pre class="mermaid">graph TB\nC --&gt; D</pre>';
  const result = nameMermaidDiagrams(html);
  expect(result).toContain('accTitle: XP8 — Boot &amp; security — diagram 1\nA --&gt; B');
  expect(result).toContain('accTitle: XP8 — Boot &amp; security — diagram 2\nC --&gt; D');
  expect(result).not.toContain('accTitle: XP8 — Boot &amp; securitySection title');
  expect(nameMermaidDiagrams(result)).toBe(result);
});

test('authored diagram accessibility titles are preserved', () => {
  const html = '<h1>Security</h1><pre class="mermaid">flowchart LR\naccTitle: Author supplied title\nA --&gt; B</pre>';
  expect(nameMermaidDiagrams(html)).toBe(html);
});
