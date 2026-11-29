# WCAG accessibility review

Target: [WCAG 2.2 Level AA](https://www.w3.org/TR/WCAG22/). Reviewed 28 November 2026.

**Status: accessibility fixes implemented; full-site conformance is not established.**
Automated results cover the first-party HTML and interactive states listed below. They do not certify third-party content or replace an assistive-technology evaluation.

## Scope and method

- Built the complete Astro site, including the pinned Production Rust documentation submodule: 73 HTML files, including the legacy redirect and 21 documentation pages.
- Added `tests/wcag.spec.ts`, which discovers HTML from the actual build rather than a fixed list. axe-core checks WCAG 2 A/AA, WCAG 2.1 A/AA, WCAG 2.2 AA, and best-practice rules on desktop in light and dark themes, and on a 390px light-theme viewport. The legacy URL redirects to the current article and therefore audits that destination again.
- External network requests are blocked in the page scans. Embedded players, external maps, remote article previews, and remote fonts are consequently outside the automated evidence. An empty violations array does not mean every success criterion was evaluated.
- Checked every built page at 320px with WCAG text-spacing overrides. Existing checks cover 200% text enlargement (also checked separately across documentation routes), keyboard scrolling of article tables, descriptive frame titles, accessible image links, reader-font persistence, reduced motion, JavaScript-disabled reading, and navigation.
- Added keyboard checks for skip-link focus and documentation search: opening, initial input focus, modal accessibility, Escape dismissal, and return focus at desktop and mobile widths.
- Visually inspected desktop and mobile rendering in two bounded rounds, including the reading and documentation surfaces. Inspected contact sheets of imported photos and screenshots before writing alternatives.
- Ran the Impeccable mechanical detector. Its 134 findings were pre-existing design-token/type-scale advisories and padding warnings, rather than confirmed WCAG failures. Preserved the incumbent visual system. The design sidecar is stale; refreshing it is a separate design-documentation task.

## Changes

| Issue | Change | Relevant criteria |
| --- | --- | --- |
| Archive articles incorrectly override their native role with `listitem` | Native `ul`/`li` archive structure, preserving layout | 1.3.1, 4.1.2 |
| Decorative monogram is visible but omitted from the home link's name | Home link name includes the visible monogram and author name | 2.5.3 |
| Skip target does not explicitly accept focus | Main landmark accepts programmatic focus without entering the tab sequence | 2.4.1, 2.4.3 |
| Sticky header can cover keyboard focus | Header height is measured and used for scroll clearance; focus reveals its container and clears the header | 2.4.7, 2.4.11 |
| Multiple table landmarks have identical names | Numbered table-region names, retaining keyboard scrolling | 1.3.1, 2.1.1 |
| Documentation code and tables are not consistently keyboard scrollable | Hosting integration adds `tabindex="0"` to documentation `pre` and `table` elements | 2.1.1 |
| Documentation search label includes a separate visible shortcut hint | Removed the supplemental shortcut badge; retained the Search name on desktop and icon-only mobile, and retained keyboard shortcuts | 2.5.3, 4.1.2 |
| Imported informative images have empty alternatives | Descriptions for 83 body photos, logos, and screenshots | 1.1.1 |
| Cover-image alternatives repeat article titles | Added 17 cover descriptions; explicitly marked 23 illustrative stock covers decorative | 1.1.1 |
| Muted dark-theme text and highlighted text have limited contrast margin | Increased muted-text luminance and darkened the highlight surface | 1.4.3 |
| Contact controls rely on faint decorative borders | Control borders use the stronger text token | 1.4.11 |
| Footer links have small hit areas; font toggle is inactive without JavaScript | Increased footer link height; hide the inactive toggle when scripts are disabled | 2.5.8, 4.1.2 |

Documentation fixes live in `integrations/rust-dev-docs.mjs`, and run in both development and production builds. No uncommitted submodule edits are required. Content regression fixtures were updated for intended accessible names, image alternatives and associated social-image metadata, native lists, table names, and corresponding feed content hashes; editorial prose and link destinations were preserved.

## Remaining conformance evidence

These are release gates for a full conformance claim, not assertions that all the listed material fails:

1. **Prerecorded media (1.2.2, 1.2.3, 1.2.5):** verify accurate synchronized captions and necessary audio descriptions for each video below. Auto-generated caption availability alone is insufficient evidence of accuracy. Supply corrected caption tracks and described versions where visual information is not already conveyed by audio. A transcript alone does not satisfy every AA media requirement.
2. **External embedded content (1.1.1, 1.3.1, 2.1.1, 2.4.3, 4.1.2):** evaluate map and article embeds with keyboard and assistive technology. The voter map needs an accessible equivalent for any information unique to that interactive view. The article already states its principal findings and methodology, but equivalence of the complete map has not been established. The venue map has its location/address in article text.
3. **Images containing detailed text (1.1.1, 1.4.5):** screenshot alternatives identify the displayed subject and salient information, with surrounding explanations and source links retained. Review whether any historical screenshot contains essential detail unavailable in prose; provide a full text equivalent when necessary. Prefer real text for future instructional screenshots and campaign graphics.
4. **Assistive technology and user evaluation:** complete NVDA/Firefox or Chrome and VoiceOver/Safari reading and navigation checks, including tables, reader mode, form status announcements, browser zoom, forced colors, and platform-specific documentation search shortcuts. Programmatic focus checks do not prove announcement quality.

## Embedded content inventory

| Article | Embed |
| --- | --- |
| [/to-the-west/](/to-the-west/) | [To The West](https://www.youtube.com/embed/F_FwEsYKtpc?feature=oembed) |
| [/state-of-play-gaming-on-linux-in-the-roaring-20s/](/state-of-play-gaming-on-linux-in-the-roaring-20s/) | [Factorio trailer](https://www.youtube.com/embed/DR01YdFtWFI) |
| [/a-successful-beginning-not-an-end/](/a-successful-beginning-not-an-end/) | [20MAR25 BCSD Board Meeting Public Comments](https://www.youtube.com/embed/igs3e5Kttog?feature=oembed) |
| [/investing-in-bibb-countys-future/](/investing-in-bibb-countys-future/) | [Bibb County school board members split over proposed budget for the district](https://www.youtube.com/embed/rdPz308biA4?feature=oembed) |
| [/better-schools-brighter-futures-literacy-special-edition/](/better-schools-brighter-futures-literacy-special-edition/) | [Map of the Bibb County Professional Learning Center](https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d6703.195061783691!2d-83.64355189999999!3d32.855906399999995!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x88f3fef18d4f620d%3A0xc668fd873ec1df9!2sBibb%20County%20Professional%20Learning%20Center!5e0!3m2!1sen!2sus!4v1749491328678!5m2!1sen!2sus) |
| [/better-schools-brighter-futures-literacy-special-edition/](/better-schools-brighter-futures-literacy-special-edition/) | [Sounding Out a Better Way to Teach Reading](https://www.nytimes.com/svc/oembed/html/?url=https%3A%2F%2Fwww.nytimes.com%2F2022%2F10%2F06%2Feducation%2Flearning%2Fschools-teaching-reading-phonics.html) |
| [/better-schools-brighter-futures-literacy-special-edition/](/better-schools-brighter-futures-literacy-special-edition/) | [You Were Probably Taught to Read Wrong \| Otherwords](https://www.youtube.com/embed/bGsNcFfezLM?feature=oembed) |
| [/better-schools-brighter-futures-literacy-special-edition/](/better-schools-brighter-futures-literacy-special-edition/) | [Why everyone stopped reading.](https://www.youtube.com/embed/A3wJcF0t0bQ?feature=oembed) |
| [/better-schools-brighter-futures-literacy-special-edition/](/better-schools-brighter-futures-literacy-special-edition/) | [The American Literacy Crisis, Explained](https://www.youtube.com/embed/ZvCT31BOLDM?feature=oembed) |
| [/better-schools-brighter-futures-literacy-special-edition/](/better-schools-brighter-futures-literacy-special-edition/) | [Why Nobody Can Read Anymore](https://www.youtube.com/embed/4KlNgXg25C8?feature=oembed) |
| [/digital-privacy-and-freedoms-are-under-threat/](/digital-privacy-and-freedoms-are-under-threat/) | [The Global Shadow of Uzbekistani Surveillance](https://www.youtube.com/embed/nRPjLEBn2j0?feature=oembed) |
| [/yesterday-and-tomorrow/](/yesterday-and-tomorrow/) | [Bibb County Board of Education Meeting (edited for brevity) - June 18, 2025](https://www.youtube.com/embed/xLByYgaYoRk?feature=oembed) |
| [/coding-with-ai-how-real-time-collaboration-transforms-your-workflow/](/coding-with-ai-how-real-time-collaboration-transforms-your-workflow/) | [Coding w/ AI - Part 1 - Overview](https://www.youtube.com/embed/0dpOz061HAM?feature=oembed) |
| [/trust-then-verify-1-035-reasons-why/](/trust-then-verify-1-035-reasons-why/) | [MBC Voter Reg Errors](https://maps.kerryhatcher.com/226qntx2j28ii3p7rzfqpajv3uff4gsmz6xrymm6uvu6qip2/privacy-mismatches.html) |
| [/out-of-runway-the-fy27-bcsd-budget/](/out-of-runway-the-fy27-bcsd-budget/) | [BCSD BOE Meeting 21 May 2026](https://www.youtube-nocookie.com/embed/QpxVOT7LK7k?feature=oembed) |

## Reproduce

```sh
git submodule update --init --recursive
bun install --frozen-lockfile
bun run build
node node_modules/@playwright/test/cli.js test tests/wcag.spec.ts tests/accessibility.spec.ts tests/behavior.spec.ts
node node_modules/@playwright/test/cli.js test
```

Configured contact-form tests use a synthetic endpoint and mocked responses; no messages are sent. See `tests/contact.spec.ts` for fixture environment variables. Default builds intentionally disable the contact form and show the public email alternative. Local pixel baselines are not committed, so their tests skip when absent; rendered review was performed separately.

## Verification results

- Complete production build, including documentation: passed.
- Complete Playwright suite: **119 passed, 19 skipped**. Skips are 14 absent local pixel baselines and 5 enabled-form fixture cases that do not apply to the default build.
- Separate configured contact build: **5 passed, 2 skipped** (the two default-build cases). Includes native required-field validation, error/success focus, and axe scans for the initial/error/success states. Responses were intercepted; no real messages were sent.
- All 73 HTML routes: zero axe violations under the selected WCAG/best-practice tags in desktop light, desktop dark, and mobile light scans. This is automated rule coverage, not 73 individual conformance certifications.
- Every built route passed the 320px text-spacing reflow check. Desktop/mobile search dialogs passed keyboard focus and axe checks.
- `git diff --check`: passed.

## Additional unattended engines

The Bun setup now also runs Pa11y/HTML CodeSniffer and IBM Equal Access, with pinned local IBM rules and OS-level loopback-only network isolation. See [the scanner setup](ACCESSIBILITY-TOOLS.md) for commands, policy coverage and report semantics.

The additional engines identified imported signup inputs without accessible names, repeated signup input IDs, and an unnamed documentation sidebar. The imported controls now have labels and unique IDs; the sidebar is labeled. IBM's modern-color parsing limitation is handled using equivalent browser-computed RGB values in the scan only. Findings from blocked external frame documents are disclosed separately, not attributed to the authored first-party page or counted as passes. These changes do not resolve the outstanding media and assistive-technology evidence listed above.
