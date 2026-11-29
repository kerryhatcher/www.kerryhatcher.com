# Production audits

After a successful production deployment, `.github/workflows/deploy.yml` waits for `/deployment.json` to contain the deployed commit SHA. A private workflow artifact supplies the built page inventory; the public marker exposes only the revision. If readiness fails, audits do not run against a stale deployment.

Four independent jobs then audit `https://www.kerryhatcher.com`:

- **testssl.sh 3.2.5**, pinned by Git commit: protocols, defaults, vulnerabilities and headers at Cloudflare's public TLS endpoint. High/critical findings and scanner failures fail the job. This validates production edge configuration rather than the local development server.
- **ZAP 2.17.0** baseline container: time-limited spider and passive analysis, with form processing/submission disabled. No active attack scan or AJAX spider. High alerts fail; lower alerts remain in reports.
- **lychee 0.24.2**, checksum-pinned binary: fetches every deployed page in the build inventory, extracts local and external links, and checks those URLs and anchor fragments. Failed checks fail this production job, including external bot-protection responses; inspect the report to distinguish unavailable links from blocked requests.
- **Lighthouse CI 0.16.1**: five representative production pages, three runs each. Median best-practices/SEO below 0.90 fail; performance below 0.80 warns. Reports are filesystem artifacts, not public Lighthouse storage uploads.

The jobs use read-only GitHub permissions and do not receive Cloudflare deployment credentials. Reports and scanner logs are retained as workflow artifacts for 14 days. A failed audit marks the workflow failed; it does not automatically roll back an already completed deployment. ZAP needs Docker only on the hosted runner. testssl uses the runner's shell/OpenSSL tooling. Neither is installed or run by the local quality command.

`bun run postdeploy:test` exercises revision matching, retry behavior, URL extraction, security severities and incomplete-report handling. Workflow syntax can be checked with `actionlint .github/workflows/deploy.yml .github/workflows/preview.yml`. Live production TLS/security scans require a real deployment; configuring this workflow does not itself run them.
