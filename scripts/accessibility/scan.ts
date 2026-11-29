import { mkdir, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, resolve, sep } from 'node:path';
import { createRequire } from 'node:module';
import { networkInterfaces } from 'node:os';
import { parseArgs } from 'node:util';
import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import { profiles, axeTags, ibmPolicy } from './config';
import { discoverPages, isAllowedRequest } from './site';
import { resolveModernColors } from './colors';
import { waitForRenderedDiagrams } from './ready';

const { values } = parseArgs({ options: {
  path: { type: 'string', multiple: true }, profile: { type: 'string', multiple: true },
  engine: { type: 'string', multiple: true }, help: { type: 'boolean' },
} });
if (values.help) {
  console.log('bun run a11y:scan [--path /about/] [--profile desktop-light|desktop-dark|mobile-light] [--engine axe|pa11y|ibm]\nUses SITE_DIR=dist and A11Y_REPORT_DIR=accessibility-reports/latest. Exit: 0 no violations, 1 scanner error, 2 violations.');
  process.exit(0);
}
const engines = values.engine ?? ['axe', 'pa11y', 'ibm'];
for (const engine of engines) if (!['axe', 'pa11y', 'ibm'].includes(engine)) throw new Error(`Unknown engine: ${engine}`);
const selectedProfiles = profiles.filter(profile => !values.profile || values.profile.includes(profile.name));
if (!selectedProfiles.length || values.profile?.some(name => !profiles.some(profile => profile.name === name))) throw new Error('Unknown profile');
const siteDir = resolve(process.env.SITE_DIR ?? 'dist');
if (!existsSync(siteDir)) throw new Error(`Missing build at ${siteDir}; run bun run build first`);
const reportDir = resolve(process.env.A11Y_REPORT_DIR ?? 'accessibility-reports/latest');
const inventory = discoverPages(siteDir);
const pages = inventory.filter(page => !page.redirect && (!values.path || values.path.includes(page.path)));
if (!pages.length || values.path?.some(path => !pages.some(page => page.path === path))) throw new Error('No built page for requested path; run bun run build first');
await mkdir(reportDir, { recursive: true });
const require = createRequire(import.meta.url);
const engineRoot = dirname(require.resolve('accessibility-checker-engine/package.json'));
const versions = Object.fromEntries(['@axe-core/playwright', 'axe-core', 'pa11y', 'pa11y-ci', 'accessibility-checker', 'accessibility-checker-engine', 'playwright'].map(name => [name, require(`${name}/package.json`).version]));
const nativeFetch = globalThis.fetch;
const blockedBrowserRequests = new Set<string>();
const blockedHostRequests = new Set<string>();
// Ephemeral loopback server owns both the built site and the pinned IBM rules.
const server = Bun.serve({ hostname: '127.0.0.1', port: 0, async fetch(request) {
  const url = new URL(request.url);
  const rulesPrefix = '/__a11y_rules/';
  const isRule = url.pathname.startsWith(rulesPrefix);
  const root = isRule ? engineRoot : siteDir;
  let file = resolve(root, '.' + decodeURIComponent(isRule ? '/' + url.pathname.slice(rulesPrefix.length) : url.pathname));
  if (file !== root && !file.startsWith(root + sep)) return new Response('Forbidden', { status: 403 });
  const candidate = Bun.file(file);
  if (!(await candidate.exists()) || (await candidate.stat()).isDirectory()) file = resolve(file, 'index.html');
  if (!existsSync(file)) return new Response('Not found', { status: 404 });
  return new Response(Bun.file(file));
} });
const origin = `http://127.0.0.1:${server.port}`;
// IBM captures fetch during import, so install this guard before importing it.
globalThis.fetch = ((input: any, init?: any) => {
  const url = typeof input === 'string' || input instanceof URL ? String(input) : input.url;
  if (new URL(url).origin !== origin) {
    blockedHostRequests.add(url);
    return Promise.reject(new Error(`Offline scan blocked host request: ${url}`));
  }
  return nativeFetch(input, init);
}) as typeof fetch;
process.env.IBM_TELEMETRY_DISABLED = 'true';
let browser: Awaited<ReturnType<typeof chromium.launch>> | undefined;
let puppeteerBrowser: any;
let ibm: any;
const results: Record<string, any[]> = Object.fromEntries(engines.map(engine => [engine, []]));
const errors: any[] = [];
const startedAt = new Date().toISOString();
try {
  // Namespace maps this user to root. Chromium's user sandbox cannot nest here;
  // the entire process tree already has an isolated network and only scans local content.
  const isolated = process.env.A11Y_NETWORK_ISOLATED === '1';
  if (isolated && Object.keys(networkInterfaces()).some(name => name !== 'lo')) throw new Error('Offline namespace has a non-loopback network interface');
  const launchArgs = ['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'];
  if (isolated) launchArgs.push('--no-sandbox');
  browser = await chromium.launch({ args: launchArgs });
  if (engines.includes('ibm')) {
    const archive = require(resolve(engineRoot, 'archives.json')).find((item: any) => item.id === ibmPolicy.ruleArchive);
    if (!archive || archive.version !== versions['accessibility-checker-engine'] || !archive.policies.some((policy: any) => policy.id === 'WCAG_2_2')) throw new Error('IBM package/archive/policy mismatch; update the pinned scan policy');
    ibm = await import('accessibility-checker');
    await ibm.setConfig({
      ...ibmPolicy, ruleServer: `${origin}/__a11y_rules`, rulePack: `${origin}/__a11y_rules`,
      engineMode: 'INJECT', perfMetrics: false, outputFormat: ['disable'],
      cacheFolder: resolve(reportDir, 'ibm-cache'),
    });
  }
  let pa11y: any;
  if (engines.includes('pa11y')) {
    pa11y = (await import('pa11y')).default;
    const puppeteer = (await import('puppeteer')).default;
    // Reuse the versioned browser already installed for Playwright; no Puppeteer download.
    puppeteerBrowser = await puppeteer.launch({ executablePath: chromium.executablePath(), headless: true, args: launchArgs });
  }
  for (const profile of selectedProfiles) {
    const context = await browser.newContext({ viewport: { width: profile.width, height: profile.height }, colorScheme: profile.colorScheme, reducedMotion: 'reduce', serviceWorkers: 'block' });
    await context.route('**/*', route => {
      if (isAllowedRequest(route.request().url(), origin)) return route.continue();
      blockedBrowserRequests.add(route.request().url());
      return route.abort();
    });
    const page = await context.newPage();
    for (const entry of pages) {
      const label = `${profile.name} ${entry.path}`;
      console.log(`Scanning ${label}`);
      try {
        const response = await page.goto(origin + entry.path, { waitUntil: 'load', timeout: 30000 });
        if (response?.status() !== 200) throw new Error(`Unexpected HTTP ${response?.status()}`);
        await waitForRenderedDiagrams(page);
        if (engines.includes('axe')) {
          try {
            const scan = await new AxeBuilder({ page }).withTags(axeTags).analyze();
            results.axe.push({ path: entry.path, profile: profile.name, violations: scan.violations, needsReview: scan.incomplete, passes: scan.passes.map(rule => rule.id) });
          } catch (error) { errors.push({ engine: 'axe', label, error: String(error) }); }
        }
        if (ibm) {
          try {
            const normalizedColorProperties = await resolveModernColors(page);
            const scan = await ibm.getCompliance(page, label);
            if (!Array.isArray(scan.report.results)) throw new Error(JSON.stringify(scan.report));
            const findings = [];
            const excludedExternalFrames = [];
            for (const finding of scan.report.results) {
              const framePath = finding.path?.dom?.match(/^(.*?\/iframe\[\d+\])(?=\/)/i)?.[1];
              const src = framePath ? await page.locator('xpath=' + framePath).evaluate(element => element.hasAttribute('srcdoc') ? null : element.getAttribute('src')).catch(() => null) : null;
              if (src && !isAllowedRequest(new URL(src, page.url()).href, origin)) {
                excludedExternalFrames.push({ ...finding, exclusionReason: 'External frame blocked by offline policy; its generated empty document is not the authored content', frameSource: src });
              } else findings.push(finding);
            }
            results.ibm.push({ path: entry.path, profile: profile.name,
              violations: findings.filter((item: any) => item.level === 'violation'),
              needsReview: findings.filter((item: any) => ['potentialviolation', 'manual'].includes(item.level)),
              recommendations: findings.filter((item: any) => ['recommendation', 'potentialrecommendation'].includes(item.level)),
              normalizedColorProperties, excludedExternalFrames,
            });
          } catch (error) { errors.push({ engine: 'ibm', label, error: String(error) }); }
        }
        if (pa11y) {
          const pp = await puppeteerBrowser.newPage();
          try {
            await pp.setViewport({ width: profile.width, height: profile.height });
            await pp.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: profile.colorScheme }, { name: 'prefers-reduced-motion', value: 'reduce' }]);
            await pp.setRequestInterception(true);
            pp.on('request', (request: any) => {
              if (isAllowedRequest(request.url(), origin)) return request.continue();
              blockedBrowserRequests.add(request.url());
              return request.abort();
            });
            await pp.goto(origin + entry.path, { waitUntil: 'load', timeout: 30000 });
            await waitForRenderedDiagrams(pp, true);
            const scan = await pa11y(origin + entry.path, { browser: puppeteerBrowser, page: pp, ignoreUrl: true, viewport: { width: profile.width, height: profile.height }, runners: ['htmlcs'], standard: 'WCAG2AA', includeWarnings: true, includeNotices: true, timeout: 60000 });
            results.pa11y.push({ path: entry.path, profile: profile.name,
              violations: scan.issues.filter((item: any) => item.type === 'error'),
              needsReview: scan.issues.filter((item: any) => item.type !== 'error'),
            });
          } catch (error) { errors.push({ engine: 'pa11y', label, error: String(error) }); }
          finally { await pp.close(); }
        }
      } catch (error) { errors.push({ engine: 'navigation', label, error: String(error) }); }
    }
    await context.close();
  }
} catch (error) { errors.push({ engine: 'setup', error: String(error) }); }
finally {
  try { await ibm?.close(); } catch (error) { errors.push({ engine: 'ibm-close', error: String(error) }); }
  try { await puppeteerBrowser?.close(); } catch (error) { errors.push({ engine: 'pa11y-close', error: String(error) }); }
  try { await browser?.close(); } catch (error) { errors.push({ engine: 'browser-close', error: String(error) }); }
  server.stop(true);
  globalThis.fetch = nativeFetch;
}
if (blockedHostRequests.size) errors.push({ engine: 'network', error: 'Unexpected scanner network requests were blocked; see network evidence' });
const summary = {
  startedAt, finishedAt: new Date().toISOString(), siteDir, versions,
  runtime: { bun: Bun.version, platform: process.platform, arch: process.arch, chromium: browser?.version() },
  policy: { axeTags, ibm: ibmPolicy, pa11y: { runner: 'htmlcs', standard: 'WCAG2AA' } },
  pages: pages.map(page => page.path), skippedRedirects: inventory.filter(page => page.redirect), profiles: selectedProfiles,
  engines: Object.fromEntries(engines.map(engine => [engine, { scans: results[engine].length, violations: results[engine].reduce((n, scan) => n + scan.violations.length, 0), needsReview: results[engine].reduce((n, scan) => n + scan.needsReview.length, 0), excludedExternalFrameFindings: results[engine].reduce((n, scan) => n + (scan.excludedExternalFrames?.length ?? 0), 0) }])),
  errors, network: { namespaceIsolated: process.env.A11Y_NETWORK_ISOLATED === '1', interfaces: Object.keys(networkInterfaces()), externalBrowserRequestsBlocked: [...blockedBrowserRequests].sort((a, b) => a.localeCompare(b, 'en')), unexpectedHostRequestsBlocked: [...blockedHostRequests].sort((a, b) => a.localeCompare(b, 'en')) },
};
for (const engine of engines) await writeFile(resolve(reportDir, `${engine}.json`), JSON.stringify(results[engine], null, 2));
await writeFile(resolve(reportDir, 'summary.json'), JSON.stringify(summary, null, 2));
console.log(JSON.stringify(summary.engines, null, 2));
console.log(`Reports: ${reportDir}`);
if (errors.length) console.error(errors);
if (errors.length) process.exitCode = 1;
else if (Object.values(summary.engines).some(result => result.violations > 0)) process.exitCode = 2;
else process.exitCode = 0;
