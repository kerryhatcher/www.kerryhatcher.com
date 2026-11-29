import { mkdir } from 'node:fs/promises';
import { validateManifest } from './core';
import { extractLinks } from './links-core';
const manifest = validateManifest(await Bun.file('.postdeploy/manifest.json').json(), process.env.GITHUB_SHA ?? '');
await mkdir('postdeploy-reports/lychee', { recursive: true });
const urls = new Set<string>();
const failures: any[] = [];
for (const path of manifest.paths) {
  const url = new URL(path, manifest.origin).href;
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(20000) });
    if (!response.ok || !response.headers.get('content-type')?.includes('text/html')) throw new Error(`HTTP ${response.status}, ${response.headers.get('content-type')}`);
    for (const link of extractLinks(await response.text(), response.url)) urls.add(link);
  } catch (error) { failures.push({ url, error: String(error) }); }
}
await Bun.write('postdeploy-reports/lychee/urls.txt', [...urls].sort((a, b) => a.localeCompare(b, 'en')).join('\n') + '\n');
await Bun.write('postdeploy-reports/lychee/collection.json', JSON.stringify({ pages: manifest.paths.length, urls: urls.size, failures }, null, 2));
if (failures.length) throw new Error(`Could not collect ${failures.length} production pages; see collection.json`);
