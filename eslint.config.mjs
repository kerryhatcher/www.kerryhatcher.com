import js from '@eslint/js';
import { createRequire } from 'node:module';
const lintRequire = createRequire(new URL('./.quality/lint/package.json', import.meta.url));
const ts = lintRequire('typescript-eslint');
const { default: astro } = await import('./.quality/lint/node_modules/eslint-plugin-astro/lib/index.mjs');
export default [
  { ignores: ['node_modules/**', 'vendor/**', 'dist/**', '.astro/**', '.tools/**', '**/*-reports/**', '.lighthouseci/**', '.postdeploy/**'] },
  js.configs.recommended,
  ...ts.configs.recommended,
  ...astro.configs['flat/recommended'],
  { files: ['**/*.{js,mjs,cjs,ts,astro}'], languageOptions: { globals: Object.fromEntries([
    'window', 'document', 'localStorage', 'sessionStorage', 'IntersectionObserver', 'ResizeObserver', 'requestAnimationFrame', 'cancelAnimationFrame',
    'console', 'URL', 'URLSearchParams', 'fetch', 'Request', 'Response', 'AbortController', 'AbortSignal', 'Headers', 'FormData', 'Event', 'HTMLElement', 'SVGElement',
    'HTMLFormElement', 'HTMLButtonElement', 'HTMLInputElement', 'HTMLTextAreaElement', 'KeyboardEvent', 'Element', 'Node', 'Buffer', 'process', 'Bun', 'module', 'require',
    'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'crypto', 'performance', 'TextEncoder', 'TextDecoder', 'DOMParser', 'WebSocket',
  ].map(name => [name, 'readonly'])) }, rules: {
    '@typescript-eslint/no-explicit-any': 'off',
    '@typescript-eslint/no-require-imports': 'off',
    '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrors: 'none' }],
    'no-empty': ['error', { allowEmptyCatch: true }],
    'no-undef': 'off',
  } },
  { files: ['**/*.astro'], languageOptions: { parserOptions: { parser: ts.parser } }, rules: { 'no-undef': 'off' } },
  { files: ['**/*.{js,mjs,cjs}'], rules: { 'no-undef': 'error' } },
  { files: ['src/pages/out-of-road-the-fy27-bcsd-budget.astro/*.js'], languageOptions: { globals: { target: 'readonly' } } },
];
