/**
 * Documentation sites hosted under this domain, listed on /docs/.
 * To add one: publish it at its own path (see integrations/rust-dev-docs.mjs
 * for the submodule pattern) and append an entry here.
 */
export interface DocSite {
  title: string;
  /** Site-relative path of the docs site, with trailing slash. */
  url: string;
  description: string;
  /** Source repository. */
  repo: string;
}

export const docSites: DocSite[] = [
  {
    title: 'Production Rust',
    url: '/rust-dev/',
    description:
      'Production Rust project setup: tooling, CI/CD, security, testing, release, and governance patterns.',
    repo: 'https://github.com/kerryhatcher/rusty-dev',
  },
  {
    title: 'Sonim XP8',
    url: '/xp8/',
    description: 'Hardware, firmware, and mainline Linux reference for the Sonim XP8 (XP8800).',
    repo: 'https://github.com/kerryhatcher/xp8',
  },
];
