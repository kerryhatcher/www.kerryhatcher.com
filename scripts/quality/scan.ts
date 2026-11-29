import { mkdir, readFile, stat } from 'node:fs/promises';
import { resolve, relative, sep } from 'node:path';
import { parseArgs } from 'node:util';
import { HtmlValidate } from 'html-validate';
import stylelint from 'stylelint';
import { createRequire } from 'node:module';
import { discoverPages } from '../accessibility/site';
import { extractLinks } from '../postdeploy/links-core';
import { site } from '../../src/lib/site';
import { jsonLdErrors, linkFindings } from './content';
import { assertStylelintCompleted, runWithFreshAssertions } from './runtime';
import { baselineCounts, regressions, type Finding } from './policy';
const require = createRequire(import.meta.url);
const { structuredDataTest } = require('structured-data-testing-tool');
const { values } = parseArgs({ options: { engine: { type: 'string', multiple: true }, 'update-baseline': { type: 'boolean' } } });
const engines = values.engine ?? ['html', 'nu', 'css', 'eslint', 'structured-data', 'links', 'lighthouse', 'dependencies'];
const known = new Set(['html', 'nu', 'css', 'eslint', 'structured-data', 'links', 'lighthouse', 'dependencies']);
if (engines.some(e => !known.has(e))) throw new Error('Unknown quality engine');
const dir = resolve(process.env.SITE_DIR ?? 'dist');
const output = resolve(process.env.QUALITY_REPORT_DIR ?? 'quality-reports/latest');
await mkdir(output, { recursive: true });
const pages = discoverPages(dir).filter(p => !p.redirect);
if (!pages.length) throw new Error('Build is empty');
const files = pages.map(p => resolve(dir, '.' + p.path, ...(p.path.endsWith('/') ? ['index.html'] : [])));
const baselineFile = '.quality/legacy-baseline.json';
const baseline: any = await Bun.file(baselineFile).exists() ? await Bun.file(baselineFile).json() : { engines: {} };
const nextBaseline: any = { description: 'Existing imported/generated markup and source lint debt. Exact file/rule/message counts; new or increased errors fail. Does not suppress links, metadata, performance, dependency security or scanner errors.', engines: { ...baseline.engines } };
const summary: any = { startedAt: new Date().toISOString(), pages: pages.length, engines: {}, technicalErrors: [] };
const server = Bun.serve({ hostname: '127.0.0.1', port: 0, async fetch(request) {
  const path = new URL(request.url).pathname;
  let file = resolve(dir, '.' + decodeURIComponent(path));
  if (file !== dir && !file.startsWith(dir + sep)) return new Response('Forbidden', { status: 403 });
  try {
    if ((await stat(file)).isDirectory()) { file = resolve(file, 'index.html'); }
    return new Response(Bun.file(file));
  }
  catch { return new Response('Not found', { status: 404 }); }
} });
const origin = `http://127.0.0.1:${server.port}`;
function fileLabel(file: string) { return relative(process.cwd(), file.replace(/^file:/, '')); }
async function command(name: string, args: string[]) {
  const child = Bun.spawn(args, { stdout: 'pipe', stderr: 'pipe', env: { ...process.env, IBM_TELEMETRY_DISABLED: 'true' } });
  const [stdout, stderr, code] = await Promise.all([new Response(child.stdout).text(), new Response(child.stderr).text(), child.exited]);
  await Bun.write(resolve(output, name + '.stdout.log'), stdout);
  await Bun.write(resolve(output, name + '.stderr.log'), stderr);
  return { stdout, stderr, code };
}
async function record(name: string, findings: Finding[], extra: any = {}) {
  await Bun.write(resolve(output, name + '.json'), JSON.stringify({ findings, ...extra }, null, 2));
  const ratcheted = ['html', 'nu', 'css', 'eslint'].includes(name);
  if (values['update-baseline'] && ratcheted) nextBaseline.engines[name] = baselineCounts(findings);
  let allowed = {};
  if (ratcheted) allowed = values['update-baseline'] ? nextBaseline.engines[name] : baseline.engines?.[name] ?? {};
  const newErrors = regressions(findings, allowed);
  summary.engines[name] = { errors: findings.filter(f => f.level === 'error').length, warnings: findings.filter(f => f.level === 'warning').length, regressions: newErrors, baselineApplied: ratcheted };
  console.log(`${name}: ${summary.engines[name].errors} findings, ${newErrors.length} new/blocking groups, ${summary.engines[name].warnings} warnings`);
}
try {
  for (const engine of engines) {
    console.log(`Checking ${engine}`);
    try {
      if (engine === 'html') {
        const validator = new HtmlValidate(JSON.parse(await readFile('.quality/htmlvalidate.json', 'utf8')));
        const findings: Finding[] = [];
        for (const file of files) { const report = await validator.validateFile(file); for (const result of report.results) for (const m of result.messages) findings.push({ file: fileLabel(file), rule: m.ruleId ?? 'parser', message: m.message, level: m.severity === 2 ? 'error' : 'warning' }); }
        await record(engine, findings);
      } else if (engine === 'nu') {
        const result = await command(engine, ['java', '-jar', require.resolve('vnu-jar/build/dist/vnu.jar'), '--format', 'json', ...files]);
        let report: any; try { report = JSON.parse(result.stderr || result.stdout); } catch { throw new Error(`Nu did not return JSON (exit ${result.code})`); }
        if (!Array.isArray(report.messages) || ![0, 1].includes(result.code)) throw new Error('Nu scanner failure');
        await record(engine, report.messages.map((m: any) => ({ file: fileLabel(m.url ?? ''), rule: m.type, message: m.message, level: m.type === 'error' ? 'error' : 'warning' })), { version: report.version });
      } else if (engine === 'css') {
        const result = await stylelint.lint({ files: ['src/styles/**/*.scss'], configFile: '.quality/stylelint.cjs', customSyntax: 'postcss-scss', allowEmptyInput: false });
        assertStylelintCompleted(result.results);
        const findings: Finding[] = [];
        // Astro containers are linted by ESLint; only pass actual SCSS to Stylelint.
        for (const resultFile of result.results) for (const m of resultFile.warnings) findings.push({ file: fileLabel(resultFile.source), rule: m.rule, message: m.text, level: m.severity === 'error' ? 'error' : 'warning' });
        await record(engine, findings);
      } else if (engine === 'eslint') {
        const raw = resolve(output, 'eslint-raw.json');
        const child = Bun.spawn([process.execPath, resolve('scripts/quality/lint.ts'), process.cwd(), raw], { cwd: resolve('.quality/lint'), stdout: 'pipe', stderr: 'pipe' });
        const [stdout, stderr, code] = await Promise.all([new Response(child.stdout).text(), new Response(child.stderr).text(), child.exited]);
        await Bun.write(resolve(output, 'eslint.stderr.log'), stderr);
        if (code) throw new Error(`ESLint runtime failed: ${stderr || stdout}`);
        const report = await Bun.file(raw).json();
        await record(engine, report.flatMap(result => result.messages.map(m => ({ file: fileLabel(result.filePath), rule: m.ruleId ?? 'parser', message: m.message, level: m.severity === 2 ? 'error' as const : 'warning' as const }))));
      } else if (engine === 'structured-data') {
        const findings: Finding[] = [];
        for (const file of files) {
          const html = await Bun.file(file).text();
          findings.push(...jsonLdErrors(html, fileLabel(file)));
          try {
            const result = await structuredDataTest(html, { tests: [{ type: 'metatag', test: '"og:title"', description: 'Open Graph title' }, { type: 'metatag', test: '"og:url"', description: 'Canonical Open Graph URL' }] });
            if (!result.schemas?.length) findings.push({ file: fileLabel(file), rule: 'structured-data', message: 'No structured-data schema detected', level: 'warning' });
          } catch (error: any) { if (error.type === 'VALIDATION_FAILED') for (const f of error.res.failed) findings.push({ file: fileLabel(file), rule: 'structured-data', message: f.description ?? JSON.stringify(f), level: 'error' }); else throw error; }
        }
        await record(engine, findings);
      } else if (engine === 'links') {
        const urls = new Set<string>(); for (let i = 0; i < files.length; i++) for (const url of extractLinks(await Bun.file(files[i]).text(), origin + pages[i].path, site.url)) urls.add(url);
        await Bun.write(resolve(output, 'urls.txt'), [...urls].sort((a, b) => a.localeCompare(b, 'en')).join('\n'));
        const result = await command(engine, [resolve('.tools/quality/lychee'), '--format', 'json', '--no-progress', '--max-concurrency', '4', '--timeout', '20', '--max-retries', '2', '--include-fragments=anchor-only', '--output', resolve(output, 'links-raw.json'), resolve(output, 'urls.txt')]);
        if (![0, 2].includes(result.code)) throw new Error(`lychee scanner error ${result.code}`);
        const report = await Bun.file(resolve(output, 'links-raw.json')).json();
        const findings = linkFindings(report, origin);
        if (result.code === 2 && !findings.length) throw new Error('Unrecognized lychee error report');
        await record(engine, findings, { raw: 'links-raw.json' });
      } else if (engine === 'lighthouse') {
        const base = require(resolve('.github/audits/lighthouserc.cjs'));
        base.ci.collect.url = ['/', '/about/', '/better-python-logging/', '/rust-dev/'].map(path => origin + path);
        base.ci.upload.outputDir = resolve(output, 'lighthouse');
        const config = resolve(output, 'lighthouserc.json'); await Bun.write(config, JSON.stringify(base));
        const { result, assertions } = await runWithFreshAssertions(resolve('.lighthouseci/assertion-results.json'),
          () => command(engine, [process.execPath, '--bun', 'node_modules/@lhci/cli/src/cli.js', 'autorun', `--config=${config}`]));
        const failures = assertions.filter((r: any) => r.passed === false);
        if (result.code && !failures.some((r: any) => r.level === 'error')) throw new Error(`Lighthouse runtime error ${result.code}`);
        await record(engine, failures.map((r: any) => ({ file: r.url, rule: r.auditId, message: `${r.operator}: expected ${r.expected}, actual ${r.actual}`, level: r.level === 'error' ? 'error' : 'warning' })));
      } else if (engine === 'dependencies') {
        const result = await command(engine, [resolve('.tools/quality/osv-scanner'), 'scan', 'source', '--lockfile=bun.lock', '--lockfile=.quality/lint/bun.lock', '--format=json', `--output=${resolve(output, 'dependencies-raw.json')}`]);
        if (![0, 1].includes(result.code)) throw new Error(`OSV runtime error ${result.code}`);
        const report = await Bun.file(resolve(output, 'dependencies-raw.json')).json();
        const findings: Finding[] = [];
        for (const group of report.results ?? []) for (const pkg of group.packages ?? []) for (const v of pkg.vulnerabilities ?? []) findings.push({ file: 'bun.lock', rule: v.id, message: `${pkg.package.name}@${pkg.package.version}: ${v.summary ?? v.id}`, level: 'error' });
        if (result.code === 1 && !findings.length) throw new Error('Unrecognized OSV report');
        await record(engine, findings, { raw: 'dependencies-raw.json' });
      }
    } catch (error) { summary.technicalErrors.push({ engine, error: String(error) }); console.error(engine, error); }
  }
} finally { server.stop(true); }
summary.finishedAt = new Date().toISOString();
await Bun.write(resolve(output, 'summary.json'), JSON.stringify(summary, null, 2));
if (values['update-baseline'] && !summary.technicalErrors.length) await Bun.write(baselineFile, JSON.stringify(nextBaseline, null, 2) + '\n');
console.log(`Quality reports: ${output}`);
if (summary.technicalErrors.length) process.exitCode = 1;
else if (Object.values(summary.engines).some((e: any) => e.regressions.length)) process.exitCode = 2;
else process.exitCode = 0;
