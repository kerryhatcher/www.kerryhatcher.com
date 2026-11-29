# CLAUDE.md

## Running the site

Astro static site; **use bun for all Node operations** (`bun install`, `bun run …`,
`bunx …`) — not npm/npx/yarn. `just` wraps the common tasks (`just --list`).

```bash
bun install
bun run dev              # dev server, http://localhost:4321
bun run build            # static output → dist/
bun run preview          # serve dist/
bun run test             # build, then run the Playwright suite against dist/
```

`wrangler.jsonc` deploys `dist/` to Cloudflare Workers Static Assets
(`scripts/deploy.sh`, or `just deploy`).

## Project shape

- Astro 7, `output: 'static'`, `trailingSlash: 'always'`, `build.format: 'directory'`,
  `compressHTML: false`. URLs are `/<slug>/`, `/about/`, `/page/N/`, `/404.html` — they
  must not change (inbound links, feed, sitemap).
- Posts: `src/content/posts/YYYY-MM-DD-slug.{html,md}`. The URL slug is the filename
  minus the date. A custom loader in `src/content.config.ts` reads them: `.html`
  posts are Ghost imports emitted **verbatim** (never run them through Markdown);
  `.md` posts go through Astro's Markdown pipeline (remark `unified()` processor with
  single-tilde strikethrough disabled — see `astro.config.mjs`).
- Pages in `src/pages/` (`index`, `page/[page]`, `[slug]`, `about.md`, `404`,
  `feed.xml.ts` Atom, `sitemap.xml.ts`, legacy redirect stub). Layouts in
  `src/layouts/`, partials in `src/components/`, helpers in `src/lib/`.
- `src/lib/text.ts` / `dates.ts` / `seo.ts` deliberately reproduce Jekyll/Liquid behavior
  (reading-time math, excerpts, seo-tag descriptions, `America/Chicago` dates). Don't
  "simplify" them without re-running the tests — parity depends on the details.
- Single SCSS entry `src/styles/main.scss`; client JS in `src/scripts/main.js`;
  static files (including `public/assets/images/**`) keep their `/assets/...` URLs.
- Site config (title, nav, social, posts per page) lives in `src/lib/site.ts`.
- See `DESIGN.md` for the visual system. Update it when the design changes.

## Embedded docs sites (`/rust-dev/`, `/xp8/`)

`vendor/rusty-dev` is a git submodule (Starlight docs site in its `web/` dir).
`integrations/rust-dev-docs.mjs` builds it with `BASE_PATH=/rust-dev` after every
`astro build` and copies the output into `dist/rust-dev/`. `scripts/update-docs-submodules.sh`
(`git submodule update --init --remote`) runs automatically on `bun run dev`, `bun run build`,
`bun run test`, and in the GitHub Actions workflows (`deploy.yml`, `preview.yml`) so builds
always pull the latest docs submodule commits; set `SKIP_DOCS_SUBMODULE_UPDATE=1` to skip
the remote update (e.g. offline work). `astro dev` serves a cached docs build from
`vendor/rusty-dev/web/dist` (no hot reload; rebuilt on start when missing or when the
submodule commit/base/site changes, or delete that folder). `SKIP_RUST_DEV_DOCS=1` skips it (used by fixture builds in tests).

`vendor/xp8` uses the same integration with `BASE_PATH=/xp8`, publishing to
`dist/xp8/` and serving its cached `vendor/xp8/web/dist` in the dev server.
Use `SKIP_XP8_DOCS=1` to skip it, or delete that cache to force a dev rebuild.
Both docs sites are linked from `/docs/` and included by the existing deployment workflows.

The shared integration automatically merges generated docs sitemap URL sets into
`dist/sitemap.xml` after each build. New sites using this integration are included
automatically; register them in `src/lib/docs.ts` for the docs directory and dev sitemap.

## Tests (Playwright)

`tests/` guards the rendered output — see `tests/README.md`. Key points:

- The suite compares `dist/` against `tests/fixtures/baseline.json` and
  `tests/__screenshots__/` (git-ignored, local only; visual tests skip if absent). The baseline was captured from the original Jekyll site. A failing
  parity test means the output changed; either fix the code or, if the change is
  intentional, re-capture (`bun run capture-baseline`, `bun run test:update-screenshots`)
  and review the diff.
- Always rebuild before testing (`bun run test` does). Running `test:only` against a
  stale `dist/` gives misleading results.
- `bunx playwright` must stay on the version whose Chromium revision is installed
  (currently 1.62.x → revision 1234). If browsers are missing: `bunx playwright install chromium`.
- Playwright context options like `reducedMotion` must go under `use.contextOptions`
  here — the top-level `use.reducedMotion` is silently ignored in this setup.

## Content rules

- Post bodies must start at `<h2>` — the layout emits the only `<h1>`
  (`scripts/check-post-headings.sh`, run by `just build`).

## Code review & static analysis

Before wrapping up changes, scan them with both the CodeRabbit CLI and the SonarQube CLI:

- **CodeRabbit CLI:** verify authentication with `coderabbit auth status --agent`, then run `coderabbit review --agent --include-untracked` (or `--uncommitted` / `--base master` as appropriate). Address actionable findings (prioritizing `critical` and `major`) and re-run to verify fixes.
- **SonarQube CLI:** verify authentication with `sonar auth status`, then run `sonar analyze` (or `sonar analyze --file <path>` for specific files, and `sonar analyze secrets` to check for hardcoded secrets). Project configuration lives in `sonar-project.properties` (`kerryhatcher_www.kerryhatcher.com`).
