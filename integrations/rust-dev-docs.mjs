import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { extname, join, normalize, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { nameMermaidDiagrams } from './docs-accessibility.mjs';
import { linkRepositoryFiles } from './docs-links.mjs';

// Builds embedded Starlight submodules for the dev server and static deployment.
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp',
  '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.wasm': 'application/wasm',
};

function buildDocs({ base, site, logger, repo: REPO, web: WEB, repository }) {
  if (!existsSync(`${WEB}package.json`)) {
    throw new Error(`vendor/${repository} is empty. Run: git submodule update --init`);
  }
  const env = { ...process.env, BASE_PATH: base, SITE_URL: site };
  logger.info(`building ${repository} docs`);
  execFileSync('bun', ['install', '--frozen-lockfile'], { cwd: WEB, env, stdio: 'inherit' });
  execFileSync('bun', ['run', 'build'], { cwd: WEB, env, stdio: 'inherit' });
  makeDocsAccessible(`${WEB}dist`, { base, repository, root: `${WEB}dist` });
  cpSync(fileURLToPath(new URL('../public/favicon.svg', import.meta.url)), `${WEB}dist/favicon.svg`);
  writeFileSync(`${WEB}dist/${MARKER}`, stamp(base, site, submoduleHead(REPO)));
}

// Records which base/site/commit the cached docs build was made for, so `astro dev`
// never reuses output from a standalone build (whose base is /rusty-dev) or an older submodule commit.
function makeDocsAccessible(dir, options) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) makeDocsAccessible(path, options);
    else if (entry.name.endsWith('.html')) {
      const html = nameMermaidDiagrams(linkRepositoryFiles(readFileSync(path, 'utf8'), {
        ...options, pagePath: `${options.base}/${relative(options.root, path).replace(/index\.html$/, '')}`,
      }))
        // Mermaid's dark edge labels otherwise render at 4.43:1 contrast.
        // A hosting override keeps diagram source and upstream files unchanged.
        .replace('</head>', '<style data-hosted-docs-contrast>html[data-theme=dark] .mermaid .labelBkg, html[data-theme=dark] .mermaid .edgeLabel, html[data-theme=dark] .mermaid .edgeLabel p { color: #eee !important; background-color: #222 !important; }</style></head>')
        .replace(/<aside\b(?![^>]*\baria-label=)([^>]*class="[^"]*right-sidebar-container[^"]*"[^>]*)>/g, '<aside aria-label="On this page"$1>')
        // Pair each read-only Markdown checkbox with its visible task text.
        .replace(/(<li class="task-list-item">)(<input type="checkbox"[^>]*>[\s\S]*?)(<\/li>)/g, '$1<label>$2</label>$3')
        .replace(/<th><\/th>(\s*<th>CLI tool<\/th>\s*<th>GUI application<\/th>)/g, '<th>Packaging decision</th>$1')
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
function submoduleHead(repoDir) {
  try {
    const dotGit = join(repoDir, '.git');
    let gitDir = dotGit;
    if (statSync(dotGit).isFile()) {
      const match = /^gitdir:\s*(.+)$/m.exec(readFileSync(dotGit, 'utf8'));
      if (!match) return '';
      gitDir = resolve(repoDir, match[1].trim());
    }
    const head = readFileSync(join(gitDir, 'HEAD'), 'utf8').trim();
    if (!head.startsWith('ref:')) return head;
    const ref = head.slice(4).trim();
    const refFile = join(gitDir, ref);
    if (existsSync(refFile)) return readFileSync(refFile, 'utf8').trim();
    const packed = join(gitDir, 'packed-refs');
    if (!existsSync(packed)) return '';
    const line = readFileSync(packed, 'utf8').split('\n').find((l) => l.endsWith(` ${ref}`));
    return line ? line.split(' ')[0] : '';
  } catch {
    return '';
  }
}
const stamp = (base, site, rev) => `${base} ${site} ${rev} accessibility-links-v7\n`;
const cacheIsCurrent = (root, base, site, rev) =>
  existsSync(`${root}/${MARKER}`) && readFileSync(`${root}/${MARKER}`, 'utf8') === stamp(base, site, rev);

export default function rustDevDocs({ base = '/rust-dev', site, repository = 'rusty-dev', skipEnv = 'SKIP_RUST_DEV_DOCS' }) {
  const REPO = fileURLToPath(new URL(`../vendor/${repository}/`, import.meta.url));
  const WEB = fileURLToPath(new URL(`../vendor/${repository}/web/`, import.meta.url));
  const build = (logger) => buildDocs({ base, site, logger, repo: REPO, web: WEB, repository });
  return {
    name: `${repository}-docs`,
    hooks: {
      // `astro dev` only serves src/pages and public/, so serve the docs build
      // (rebuilt on start when missing or built for a different base/site/commit; delete vendor/rusty-dev/web/dist to force).
      'astro:server:setup': ({ server, logger }) => {
        if (process.env[skipEnv]) return;
        const root = `${WEB}dist`;
        if (!cacheIsCurrent(root, base, site, submoduleHead(REPO))) build(logger);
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
