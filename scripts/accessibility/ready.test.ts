import { expect, test } from 'bun:test';
import { chromium } from 'playwright';
import { waitForRenderedDiagrams } from './ready';

test('scanner waits for asynchronous diagram rendering instead of scanning temporary SVGs', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent('<pre class="mermaid">flowchart LR</pre>');
    let completed = false;
    const waiting = waitForRenderedDiagrams(page).then(() => { completed = true; });
    await page.waitForTimeout(100);
    expect(completed).toBe(false);
    await page.evaluate(() => {
      const pre = document.querySelector('pre')!;
      pre.innerHTML = '<svg role="graphics-document" aria-label="Boot chain"></svg>';
      pre.setAttribute('data-processed', 'true');
      const scratch = document.createElement('div');
      scratch.id = 'scratch';
      scratch.innerHTML = '<svg id="mermaid-in-progress"></svg>';
      document.body.appendChild(scratch);
    });
    await page.waitForTimeout(100);
    expect(completed).toBe(false);
    await page.locator('#scratch').evaluate(node => node.remove());
    await waiting;
    expect(completed).toBe(true);
  } finally { await browser.close(); }
});
