import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

// Builds embedded Starlight submodules for the dev server and static deployment.
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp',
  '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.wasm': 'application/wasm',
};

function buildDocs({ base, site, logger, web: WEB, repository }) {
  if (!existsSync(`${WEB}package.json`)) {
    throw new Error(`vendor/${repository} is empty. Run: git submodule update --init`);
  }
  const env = { ...process.env, BASE_PATH: base, SITE_URL: site };
  logger.info(`building ${repository} docs`);
  execFileSync('bun', ['install', '--frozen-lockfile'], { cwd: WEB, env, stdio: 'inherit' });
  execFileSync('bun', ['run', 'build'], { cwd: WEB, env, stdio: 'inherit' });
  writeFileSync(`${WEB}dist/${MARKER}`, stamp(base, site, submoduleHead(WEB)));
}

// Records which base/site/commit the cached docs build was made for, so `astro dev`
// never reuses output from a standalone build (whose base is /rusty-dev) or an older submodule commit.
const MARKER = '.built-for';
function submoduleHead(webDir) {
  try {
    return execFileSync('git', ['rev-parse', 'HEAD'], {
      cwd: webDir,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    return '';
  }
}
const stamp = (base, site, rev) => `${base} ${site} ${rev}\n`;
const cacheIsCurrent = (root, base, site, rev) =>
  existsSync(`${root}/${MARKER}`) && readFileSync(`${root}/${MARKER}`, 'utf8') === stamp(base, site, rev);

export default function rustDevDocs({ base = '/rust-dev', site, repository = 'rusty-dev', skipEnv = 'SKIP_RUST_DEV_DOCS' }) {
  const WEB = fileURLToPath(new URL(`../vendor/${repository}/web/`, import.meta.url));
  const build = (logger) => buildDocs({ base, site, logger, web: WEB, repository });
  return {
    name: `${repository}-docs`,
    hooks: {
      // `astro dev` only serves src/pages and public/, so serve the docs build
      // (rebuilt on start when missing or built for a different base/site/commit; delete vendor/rusty-dev/web/dist to force).
      'astro:server:setup': ({ server, logger }) => {
        if (process.env[skipEnv]) return;
        const root = `${WEB}dist`;
        if (!cacheIsCurrent(root, base, site, submoduleHead(WEB))) build(logger);
        server.middlewares.use((req, res, next) => {
          const url = new URL(req.url ?? '/', 'http://localhost');
          if (url.pathname === base) {
            res.statusCode = 301; res.setHeader('Location', `${base}/`); return res.end();
          }
          if (!url.pathname.startsWith(`${base}/`)) return next();
          let file = join(root, normalize(decodeURIComponent(url.pathname.slice(base.length))));
          if (!file.startsWith(root)) return next();
          if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
          if (!existsSync(file)) return next();
          res.setHeader('Content-Type', TYPES[extname(file)] ?? 'application/octet-stream');
          res.end(readFileSync(file));
        });
      },
      'astro:build:done': ({ dir, logger }) => {
        if (process.env[skipEnv]) {
          logger.info(`${skipEnv} set; not building ${repository} docs`);
          return;
        }
        build(logger);

        const target = fileURLToPath(new URL(`.${base}/`, dir));
        rmSync(target, { recursive: true, force: true });
        cpSync(`${WEB}dist`, target, { recursive: true, filter: (src) => !src.endsWith(MARKER) });
        const sitemap = fileURLToPath(new URL('sitemap.xml', dir));
        const entries = docsSitemapEntries(target);
        writeFileSync(sitemap, readFileSync(sitemap, 'utf8').replace('</urlset>', `${entries}</urlset>`));
        logger.info(`copied ${repository} docs to ${base}/ and added pages to sitemap`);
      },
    },
  };
}

// Read generated URL sets rather than the index, which points to those sets.
export function docsSitemapEntries(root) {
  if (!existsSync(root)) return '';
  return readdirSync(root)
    .filter(name => /^sitemap.*\.xml$/.test(name))
    .flatMap(name => readFileSync(join(root, name), 'utf8').match(/<url[ >][\s\S]*?<\/url>/g) ?? [])
    .join('\n');
}
