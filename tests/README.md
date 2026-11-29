# Tests

Playwright suite that guards the site's rendered output. It was written *before* the
Jekyll → Astro migration, captured against the Jekyll build, and then used to drive
the Astro port until the two matched.

```bash
bun run test            # astro build, then run everything against dist/
bun run test:only       # reuse the existing dist/
```

| Spec | What it checks |
| --- | --- |
| `parity.spec.ts` | Every page (49) vs `fixtures/baseline.json`: head/SEO meta, JSON-LD, nav/footer, headings, visible text, links, images, layout outline, post-body HTML hash |
| `feed-sitemap.spec.ts` | Atom feed entries and sitemap URLs/lastmod vs baseline |
| `routing.spec.ts` | Real 404 + custom page, trailing-slash redirect, legacy redirect stub, robots.txt |
| `integrity.spec.ts` | Every internal link and local image resolves; images decode |
| `behavior.spec.ts` | Reader-mode toggle + persistence, reveal-on-scroll, reading progress, sticky header, skip link, pagination, mobile overflow/YouTube embed |
| `wcag.spec.ts` | Every built HTML page (including documentation) with axe WCAG 2.2 AA rules in both desktop themes and on mobile; 320px text-spacing reflow; keyboard skip navigation and documentation search |
| `accessibility.spec.ts` | Enlarged-text reflow, table keyboard scrolling, image/link names, frame titles, and print legibility |
| `visual.spec.ts` | Pixel baselines (desktop + mobile) in `__screenshots__/` — **local only, not committed**; skipped when absent |

`support/static-server.ts` mimics Cloudflare Static Assets routing (`auto-trailing-slash`,
`404-page`) so tests exercise production-like URLs.

## Updating baselines on purpose

If you *intend* to change the site, update the expectations and review the git diff:

```bash
bun run capture-baseline            # rewrites tests/fixtures/baseline.json from dist/
bun run test:update-screenshots     # (re)creates the local, git-ignored tests/__screenshots__/
```

## Known quirks preserved from Jekyll

The migration kept behavior 1:1. These pre-existing oddities are intentionally reproduced
(and therefore pinned by the baseline) — fix them deliberately and re-capture:

- Home (`/`) and `/page/N/` don't mark "Home" with `aria-current` in the nav.
- `/page/2+` have no `<h1>` (the hero, which holds it, only renders on page 1).
- jekyll-seo-tag dropped a `|` in titles (`Networking 101 | …` → `Networking 101 …`) in og/twitter/JSON-LD.
- JSON-LD `description` contains literal HTML entities (`&#39;`, `&nbsp;`).
- `<link rel="alternate" type="application/atom+xml">` is emitted twice (absolute + relative).
- A few legacy Ghost thumbnails have no file extension and are served as `application/octet-stream`.

Only one deliberate difference: Jekyll's rouge classes (`language-plaintext highlighter-rouge`)
on inline `<code>` are ignored by the comparison — no CSS references them.

## Accessibility review

The target is WCAG 2.2 AA. See [the audit report](../docs/WCAG-AUDIT.md) for scope and outstanding media/assistive-technology evidence. An axe pass is not a full conformance claim.

```sh
bun run build
node node_modules/@playwright/test/cli.js test tests/wcag.spec.ts tests/accessibility.spec.ts tests/behavior.spec.ts
```

The page scans and parity capture block third-party requests for deterministic results; external media and maps require separate evaluation. Intentional accessibility changes update the migration baseline without changing editorial prose.

To test the enabled contact form without sending messages:

```sh
PUBLIC_HTP_FORM_ENDPOINT=https://forms.example.invalid/public/forms/00000000-0000-0000-0000-000000000001 SKIP_RUST_DEV_DOCS=1 bun run build --outDir .astro/contact-fixture
SITE_DIR=.astro/contact-fixture PORT=4174 CONTACT_HTP_FIXTURE=1 CONTACT_HTP_ENDPOINT=https://forms.example.invalid/public/forms/00000000-0000-0000-0000-000000000001 node node_modules/@playwright/test/cli.js test tests/contact.spec.ts
```

## Three-engine offline scans

Use `bun run a11y` to build, run axe/HTML CodeSniffer/IBM Equal Access, and run the existing interaction checks. `bun run a11y:scan` scans an existing build; `bun run a11y:test` checks runner failure behavior. See [setup, network isolation and report semantics](../docs/ACCESSIBILITY-TOOLS.md).

## Quality and production audits

See [local/PR quality checks](../docs/QUALITY-CHECKS.md) for Bun setup, engines, existing markup debt, and report semantics. See [production audits](../docs/POSTDEPLOY-AUDITS.md) for the post-deployment TLS, ZAP, link and Lighthouse gates.
