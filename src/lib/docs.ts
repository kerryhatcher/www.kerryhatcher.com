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
  chapters: { title: string; path: string }[];
  /** Source repository. */
  repo: string;
}

export const docSites: DocSite[] = [
  {
    title: 'Production Rust',
    url: '/rust-dev/',
    description:
      'Set up a Rust project that other people can build, test, and maintain. Follow it from the first files through a published release.',
    chapters: [
      { title: 'Set up a new project', path: 'scaffolding/' },
      { title: 'Test your software', path: 'testing/' },
      { title: 'Prepare a release', path: 'releases/' },
    ],
    repo: 'https://github.com/kerryhatcher/rusty-dev',
  },
  {
    title: 'Sonim XP8',
    url: '/xp8/',
    description: 'Look inside the rugged XP8 phone. Identify its hardware, trace what happens when it powers on, and explore how Linux runs on it.',
    chapters: [
      { title: 'Get to know the phone', path: 'device-overview/' },
      { title: 'Follow the startup sequence', path: 'boot-chain/' },
      { title: 'Explore Linux on the XP8', path: 'mainline-linux/' },
    ],
    repo: 'https://github.com/kerryhatcher/xp8',
  },
];
