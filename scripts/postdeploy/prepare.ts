import { mkdir } from 'node:fs/promises';
import { discoverPages } from '../accessibility/site';
import { ORIGIN, validateManifest } from './core';
const sha = process.env.GITHUB_SHA ?? '';
const manifest = validateManifest({ sha, origin: ORIGIN, paths: discoverPages('dist').filter(page => !page.redirect).map(page => page.path) }, sha);
await mkdir('.postdeploy', { recursive: true });
await Bun.write('.postdeploy/manifest.json', JSON.stringify(manifest, null, 2));
await Bun.write('dist/deployment.json', JSON.stringify({ sha }));
