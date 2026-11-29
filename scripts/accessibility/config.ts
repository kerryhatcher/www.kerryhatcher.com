/** Versioned scan policy. Findings requiring judgment are reported, never counted as passes. */
export const profiles = [
  { name: 'desktop-light', width: 1280, height: 900, colorScheme: 'light' },
  { name: 'desktop-dark', width: 1280, height: 900, colorScheme: 'dark' },
  { name: 'mobile-light', width: 390, height: 900, colorScheme: 'light' },
] as const;
export const axeTags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];
export const ibmPolicy = {
  // Matches accessibility-checker-engine@4.0.35 in package.json/bun.lock.
  ruleArchive: '13November2026',
  policies: ['WCAG_2_2'],
  failLevels: ['violation'],
  reportLevels: ['violation', 'potentialviolation', 'recommendation', 'potentialrecommendation', 'manual'],
};
