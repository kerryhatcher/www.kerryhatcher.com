# Local and pull request checks

Use Bun on Linux x86_64. Java 17 or newer, `tar`, and the system libraries required by Playwright Chromium must be available. This workstation already has Java and browser dependencies; no new system packages or Docker are needed for the local quality tools.

```sh
bun install --frozen-lockfile
bunx playwright install chromium
bun run quality:setup
bun run quality:test
bun run quality
```

`quality:setup` downloads SHA-256 verified, version-pinned lychee and OSV binaries into the ignored `.tools/quality/` directory. It also installs a separate, locked TypeScript 6 ESLint runtime under `.quality/lint/`; the application keeps TypeScript 7. Java runs the Nu checker JAR shipped in `vnu-jar`. The committed Bun patch for `web-auto-extractor@1.0.17` adapts its old Cheerio calls to the security-pinned Cheerio API, including CommonJS interop on Bun 1.4.5. Frozen installs apply it automatically. Do not enable the Nu downloader postinstall. On a fresh Linux machine, Playwright may require system browser libraries (`bunx playwright install --with-deps chromium`); this can require administrator access.

`bun run quality` builds and runs every quality engine. After a build, use `bun run quality:scan --engine html --engine nu` (or another engine) to narrow a check. `bun run check` installs the local tools, builds, runs quality checks, then the existing accessibility and Playwright suites; a failed stage stops that command. Internet access is expected for external links, OSV advisory data, and resources loaded by Lighthouse.

| Engine | Scope and failure policy |
| --- | --- |
| HTML-validate and Nu | Every built nonredirect HTML page; new or increased errors fail against the recorded legacy baseline. |
| Stylelint | Source SCSS under `src/styles`; deprecated compatibility declarations are warnings. Astro embedded styles are not covered by Stylelint. |
| ESLint | Application JS, TS, Astro, integrations and scanner scripts. |
| Structured data | Open Graph title/URL checks, extracted schemas and JSON-LD JSON syntax. Missing schemas are warnings; this is not exhaustive schema.org validation. |
| lychee | Links and resources extracted from every built page, including external URLs and anchor fragments. Local failures and external 404/410 fail; other external failures are warnings because bot protection and temporary outages are common. |
| Lighthouse | Four representative local pages, three runs each. Median best-practices and SEO scores below 0.90 fail; performance below 0.80 warns. |
| OSV | Root and isolated lint Bun lockfiles; detected vulnerabilities fail. |

Reports, including all known findings, appear in `quality-reports/latest/`. Exit 0 means no blocking findings, exit 2 means findings, and exit 1 means a scanner failed. Warnings require attention even when a command succeeds. Scanner failures never become baseline entries.

## Existing debt and baseline policy

The initial legacy snapshot records 1,648 HTML-validate errors and 10,860 Nu errors, largely in imported/generated content. These errors have not been fixed or declared compliant. The baseline stores counts for each exact file/rule/message combination; an added page, new error type, or increased count fails. A baseline is a regression gate, not a standards compliance certificate. Inspect `html.json` and `nu.json` for the full findings.

After deliberately reviewing changes, maintainers can run `bun run quality:baseline` against the current build. Review the JSON diff before committing. Do not use this command to make a failing PR green without investigating its errors. Links, structured data, Lighthouse, dependency vulnerabilities and scanner errors cannot use this baseline.

The first full link scan found 24 blocking failures and 32 warnings across 1,429 unique URLs. Those findings are intentionally not exempted; link checks can fail PRs until the underlying links are repaired. External results will change over time.

The `quality` job in `.github/workflows/preview.yml` uses the same setup, contract tests and `bun run quality` command, including external link checking. It installs Java 21 and Chromium dependencies on its ephemeral Ubuntu runner and uploads reports for 14 days, including on failure. Existing PR accessibility and functional tests remain in the preview job. Repository branch protection must require the quality job if it should prevent merges.

For accessibility scope and limitations, see [ACCESSIBILITY-TOOLS.md](ACCESSIBILITY-TOOLS.md). Automated checks do not establish complete WCAG conformance.

Owned absolute production URLs are checked against the local candidate build during
local and PR link scans, so a new page is validated before it exists in production.
External URLs are still checked over the internet; post-deploy scans use production.
