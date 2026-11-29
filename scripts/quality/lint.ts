import { createRequire } from 'node:module';
import { resolve } from 'node:path';
const root = process.argv[2];
const require = createRequire(resolve(root, '.quality/lint/package.json'));
const { ESLint } = require('eslint');
const eslint = new ESLint({ cwd: root, overrideConfigFile: resolve(root, 'eslint.config.mjs') });
const report = await eslint.lintFiles(['src/**/*.{js,ts,astro}', 'integrations/**/*.mjs', 'scripts/**/*.{js,ts}']);
await Bun.write(process.argv[3], JSON.stringify(report));
