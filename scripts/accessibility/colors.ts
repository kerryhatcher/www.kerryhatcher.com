/** IBM's contrast parser cannot interpret modern CSS colors. Resolve only their
 * computed color values through the browser's sRGB canvas, preserving appearance. */
export async function resolveModernColors(page: any): Promise<number> {
  return page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    const cache = new Map<string, string>();
    const pending: [HTMLElement | SVGElement, string, string][] = [];
    for (const element of document.querySelectorAll<HTMLElement | SVGElement>('*')) {
      const computed = getComputedStyle(element);
      for (const property of ['color', 'background-color', 'border-top-color', 'border-right-color', 'border-bottom-color', 'border-left-color', 'outline-color']) {
        const value = computed.getPropertyValue(property);
        if (!/^(oklch|oklab|lab|lch|color)\(/.test(value)) continue;
        if (!cache.has(value)) {
          ctx.clearRect(0, 0, 1, 1);
          ctx.fillStyle = value;
          ctx.fillRect(0, 0, 1, 1);
          const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
          cache.set(value, `rgba(${r}, ${g}, ${b}, ${a / 255})`);
        }
        pending.push([element, property, cache.get(value)!]);
      }
    }
    // Read before writing so inherited colors are captured from the original page.
    for (const [element, property, color] of pending) element.style.setProperty(property, color, 'important');
    return pending.length;
  });
}
