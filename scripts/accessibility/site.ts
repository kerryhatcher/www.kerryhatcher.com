import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

export function discoverPages(root: string): { path: string; redirect: boolean }[] {
  function walk(dir: string): string[] {
    return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) return walk(path);
      if (entry.isFile() && path.endsWith('.html')) return [path];
      return [];
    });
  }
  return walk(root).sort((a, b) => a.localeCompare(b, 'en')).map(file => ({
    path: '/' + relative(root, file).replaceAll('\\', '/').replace(/index\.html$/, ''),
    redirect: /<meta\b[^>]*http-equiv=["']refresh["']/i.test(readFileSync(file, 'utf8')),
  }));
}

/** Both browser processes and the Bun process enforce this exact origin. */
export function isAllowedRequest(url: string, origin: string): boolean {
  const parsed = new URL(url);
  return parsed.origin === origin || ['data:', 'about:', 'blob:'].includes(parsed.protocol);
}
