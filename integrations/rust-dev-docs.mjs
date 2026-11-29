import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

// Builds the rusty-dev docs site (git submodule at vendor/rusty-dev, a Starlight
// project in web/) and copies it into dist/<base>/ so it is served at
// https://www.kerryhatcher.com/rust-dev/ by the same static-assets Worker.
const SUBMODULE = fileURLToPath(new URL('../vendor/rusty-dev/', import.meta.url));
const WEB = `${SUBMODULE}web/`;

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp',
  '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.wasm': 'application/wasm',
};

function buildDocs({ base, site, logger }) {
  if (!existsSync(`${WEB}package.json`)) {
    throw new Error('vendor/rusty-dev is empty. Run: git submodule update --init');
  }
  const env = { ...process.env, BASE_PATH: base, SITE_URL: site };
  logger.info('building rusty-dev docs');
  execFileSync('bun', ['install', '--frozen-lockfile'], { cwd: WEB, env, stdio: 'inherit' });
  execFileSync('bun', ['run', 'build'], { cwd: WEB, env, stdio: 'inherit' });
  makeDocsAccessible(`${WEB}dist`);
  writeFileSync(`${WEB}dist/${MARKER}`, stamp(base, site));
}

// Records which base/site the cached docs build was made for, so `astro dev`
// never reuses output from a standalone build (whose base is /rusty-dev).
// Keep hosting accessibility fixes here rather than leaving uncommitted changes
// inside the upstream submodule. This runs for both preview and production builds.
function makeDocsAccessible(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) makeDocsAccessible(path);
    else if (entry.name.endsWith('.html')) {
      const html = readFileSync(path, 'utf8')
        .replace(/<aside\b(?![^>]*\baria-label=)([^>]*class="[^"]*right-sidebar-container[^"]*"[^>]*)>/g, '<aside aria-label="On this page"$1>')
        .replace(/<(pre|table)(?=[\s>])(?![^>]*\btabindex=)/g, '<$1 tabindex="0"')
        .replace(/<button\b[^>]*data-open-modal[^>]*>[\s\S]*?<\/button>/g, button =>
          // The shortcut hint is supplemental; keep it out of the button's
          // visible label while preserving the Search name on icon-only mobile.
          button.replace(/<kbd\b[\s\S]*?<\/kbd>\s*<\/kbd>/g, ''));
      writeFileSync(path, html);
    }
  }
}

const MARKER = '.built-for';
const stamp = (base, site) => `${base} ${site} accessibility-v1\n`;
const cacheIsCurrent = (root, base, site) =>
  existsSync(`${root}/${MARKER}`) && readFileSync(`${root}/${MARKER}`, 'utf8') === stamp(base, site);

export default function rustDevDocs({ base = '/rust-dev', site }) {
  return {
    name: 'rust-dev-docs',
    hooks: {
      // `astro dev` only serves src/pages and public/, so serve the docs build
      // (rebuilt on start when missing or built for a different base/site; delete vendor/rusty-dev/web/dist to force).
      'astro:server:setup': ({ server, logger }) => {
        if (process.env.SKIP_RUST_DEV_DOCS) return;
        const root = `${WEB}dist`;
        if (!cacheIsCurrent(root, base, site)) buildDocs({ base, site, logger });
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
        if (process.env.SKIP_RUST_DEV_DOCS) {
          logger.info('SKIP_RUST_DEV_DOCS set; not building rusty-dev docs');
          return;
        }
        buildDocs({ base, site, logger });

        const target = fileURLToPath(new URL(`.${base}/`, dir));
        rmSync(target, { recursive: true, force: true });
        cpSync(`${WEB}dist`, target, { recursive: true, filter: (src) => !src.endsWith(MARKER) });
        logger.info(`copied rusty-dev docs to ${base}/`);
      },
    },
  };
}
