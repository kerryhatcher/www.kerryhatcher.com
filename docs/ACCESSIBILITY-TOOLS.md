# Unattended accessibility scans

The repository runs three open-source engines with Bun on Linux:

- Playwright + axe-core: WCAG 2.2 A/AA and best-practice checks.
- Pa11y: HTML CodeSniffer's `WCAG2AA` rules, with warnings/notices retained. This is an additional rules engine, not a claim that HTML CodeSniffer covers all WCAG 2.2 criteria.
- IBM Equal Access: `WCAG_2_2` policy, pinned to the packaged 13 November 2026 rule archive.

No scanner SaaS, accounts, API keys, or Docker containers are required. The checked workstation already has the Linux `unshare` and `ip` commands and supports unprivileged user/network namespaces. Other workstations need these OS capabilities; the command fails if they are unavailable rather than falling back to a connected scan.

## Install once while connected

```sh
bun install --frozen-lockfile
bun --bun node_modules/playwright/cli.js install chromium
```

Bun blocks IBM's telemetry postinstall by default; do not enable it with `bun pm trust`. Runtime metrics are disabled as well. `.puppeteerrc.cjs` disables Puppeteer’s extra browser download. Both browser drivers reuse Playwright's installed Chromium, so there is no separate Puppeteer browser download to prepare.

Dependencies, the pinned documentation submodule, and browser binaries must be present before disconnected builds. `bun run build` builds the documentation and runs its frozen dependency installation; prepare those dependencies while connected. For a disconnected build, run `SKIP_DOCS_SUBMODULE_UPDATE=1 bun run a11y` to skip fetching submodule updates. Scanning an existing `dist/` does not install dependencies or contact package registries.

## Commands

```sh
bun run a11y                # Build, scan with all three engines, then run interaction/reflow checks
bun run a11y:scan           # Scan the existing dist/ with all three engines
bun run a11y:interactions   # Existing Playwright keyboard, form, reflow and behavior checks
bun run a11y:test           # Runner acceptance tests (clean page, known failure, missing browser)
```

The scanner discovers every built HTML page, including documentation, hidden contact pages and 404 pages. Redirect stubs are recorded and skipped. Each page is tested in desktop light, desktop dark and mobile light profiles. It owns an ephemeral loopback server and cleans up both browser processes on completion.

For focused investigations:

```sh
bun run a11y:scan --path /about/ --profile desktop-light
bun run a11y:scan --path /rust-dev/ --engine ibm
```

Options can be repeated. Set `SITE_DIR` to scan a different static build, or `A11Y_REPORT_DIR` to save a separate report. Default report directory: `accessibility-reports/latest/` (git-ignored).

## Actual offline execution

`a11y:scan` and `a11y:interactions` create a Linux network namespace and brings up only its loopback interface. This applies to the Bun process, the locally served IBM engine, and both Chromium processes, including browser background requests. The network namespace prevents successful external connections, not just page requests.

The internal scanner verifies that an isolated run has no non-loopback network interfaces. It also restricts browser requests and Bun fetches to its own loopback origin, records blocked external page resources, disables service workers in Playwright, and disables IBM metrics. IBM's archive metadata and engine JavaScript are served from the exact `accessibility-checker-engine` package in the lockfile; there is no CDN dependency during scanning.

The rootless namespace maps the invoking user to root inside the namespace. Chromium is launched with `--no-sandbox` there because its user sandbox cannot nest in this setup; scan only trusted local build artifacts. This is network isolation, not a general-purpose sandbox for hostile websites.

Do not run `scripts/accessibility/scan.ts` directly for an offline claim: it provides application-level guards but does not create the network namespace. Its summary records whether the namespace wrapper was used.

In GitHub Actions, `A11Y_NETNS_MODE=sudo` creates the network namespace using the runner's passwordless sudo, brings up loopback, and drops back to the job user with `runuser` before executing project code. This handles hosted runners that restrict unprivileged namespaces. No global sysctl changes are made. The PR and deployment workflows run the scan before publishing and upload reports even on failure.

## Reports and exit status

Each engine writes a JSON file (`axe.json`, `pa11y.json`, `ibm.json`); `summary.json` records versions, policies, page inventory, profiles, timestamps, counts, technical errors and network evidence.

- Exit **0**: no definite violations or scanner errors detected. Unresolved findings can still exist.
- Exit **1**: technical error or unexpected scanner host-network request. Missing browsers, failed navigation, or an unloaded engine cannot silently pass.
- Exit **2**: one or more definite violations detected.

Axe `incomplete` results, Pa11y warnings/notices and IBM potential violations/manual checks are saved separately as `needsReview`. They are not auto-dismissed, suppressed through baselines, or represented as verified passes. There is no interactive prompt. Full WCAG conformance cannot be inferred from exit 0.

IBM's contrast parser does not understand the site's OKLCH colors. Before its scan, the runner converts computed modern CSS color values through Chromium's sRGB canvas and applies equivalent RGB values in the test page only. Axe scans the original page; production CSS is unchanged. The IBM report records the number of resolved properties. A deliberately low-contrast OKLCH fixture verifies that this compatibility step preserves actual contrast failures.

IBM findings from empty documents created by blocked external iframes are retained in `excludedExternalFrames` with their frame URL and exclusion reason. They are not failures attributed to the authored first-party HTML and are not verified passes. Findings in local frames remain in scope. The acceptance suite verifies this distinction.

The scanner always attempts all selected engines and pages when it can, even after detecting violations. Existing interaction tests remain separate because static scans do not prove that a complete user flow works.

## Changing versions and policy

Update scanner versions and the lockfile intentionally. If updating IBM's engine, update the explicit archive in `scripts/accessibility/config.ts` to an archive included in that engine package and verify `WCAG_2_2` remains available. Run `bun run a11y:test`, then the full scan. No default `latest` archive or remote rule server is used.

External fonts, videos, maps and remote previews are blocked. Their accessibility is outside these offline results; see [the WCAG audit](WCAG-AUDIT.md) for remaining conformance evidence.

## Workstation verification (28 November 2026)

- Frozen Bun installation: passed with no lockfile changes.
- Full build, including documentation: passed.
- Each engine completed 216 scans (72 authored pages × 3 profiles), with zero definite violations and zero technical errors. The redirect stub is recorded separately.
- Runner acceptance suite: 8 passed, including known missing-alt and low-contrast failures, missing-browser errors, and retaining authored iframe-title errors when external frames are blocked.
- Isolated keyboard/reflow/contact-default checks: 49 passed, 5 configured-form fixture cases skipped.
- Content/feed/image regression checks: 58 passed.
- Network trace of the isolated smoke run: external Chromium background connections failed with `ENETUNREACH`; no successful external connections were observed. The scan namespace exposed only `lo`.
- Findings requiring judgment remain in JSON reports; zero definite violations is not a full WCAG conformance determination.

The current local evidence is in `accessibility-reports/latest/summary.json`. Its engine-run metadata records the final IBM scoping recheck separately. GitHub Actions wiring was added but has not been exercised on a hosted runner from this workstation; its sudo network-namespace path requires the runner's standard passwordless sudo capability.
