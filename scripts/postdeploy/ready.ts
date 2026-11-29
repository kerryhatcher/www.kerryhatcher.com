import { mkdir } from 'node:fs/promises';
import { validateManifest, waitForRelease } from './core';
await mkdir('postdeploy-reports/readiness', { recursive: true });
const manifest = validateManifest(await Bun.file('.postdeploy/manifest.json').json(), process.env.GITHUB_SHA ?? '');
await waitForRelease(manifest.sha);
await Bun.write('postdeploy-reports/readiness/release.json', JSON.stringify({ sha: manifest.sha, origin: manifest.origin, verifiedAt: new Date().toISOString() }, null, 2));
console.log(`Verified production release ${manifest.sha}`);
