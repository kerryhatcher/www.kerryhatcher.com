/** Mermaid renders after window.load and temporarily appends an unnamed SVG. */
export async function waitForRenderedDiagrams(page: any, puppeteer = false) {
  const ready = () => {
    const finished = Array.from(document.querySelectorAll('pre.mermaid')).every(diagram =>
      diagram.hasAttribute('data-processed') && diagram.querySelector('svg') !== null);
    const rendering = Array.from(document.querySelectorAll('svg[id^="mermaid-"]')).some(svg => !svg.closest('pre.mermaid'));
    return finished && !rendering;
  };
  if (puppeteer) await page.waitForFunction(ready, { timeout: 30000 });
  else await page.waitForFunction(ready, null, { timeout: 30000 });
}
