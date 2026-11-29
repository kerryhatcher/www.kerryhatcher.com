import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Builds the rusty-dev docs site (git submodule at vendor/rusty-dev, a Starlight
// project in web/) and copies it into dist/<base>/ so it is served at
// https://www.kerryhatcher.com/rust-dev/ by the same static-assets Worker.
const SUBMODULE = fileURLToPath(new URL('../vendor/rusty-dev/', import.meta.url));
const WEB = `${SUBMODULE}web/`;

export default function rustDevDocs({ base = '/rust-dev', site }) {
  return {
    name: 'rust-dev-docs',
    hooks: {
      'astro:build:done': ({ dir, logger }) => {
        if (process.env.SKIP_RUST_DEV_DOCS) {
          logger.info('SKIP_RUST_DEV_DOCS set; not building rusty-dev docs');
          return;
        }
        if (!existsSync(`${WEB}package.json`)) {
          throw new Error(
            'vendor/rusty-dev is empty. Run: git submodule update --init',
          );
        }
        const env = { ...process.env, BASE_PATH: base, SITE_URL: site };
        logger.info('building rusty-dev docs');
        execFileSync('bun', ['install', '--frozen-lockfile'], { cwd: WEB, env, stdio: 'inherit' });
        execFileSync('bun', ['run', 'build'], { cwd: WEB, env, stdio: 'inherit' });

        const target = fileURLToPath(new URL(`.${base}/`, dir));
        rmSync(target, { recursive: true, force: true });
        cpSync(`${WEB}dist`, target, { recursive: true });
        logger.info(`copied rusty-dev docs to ${base}/`);
      },
    },
  };
}
