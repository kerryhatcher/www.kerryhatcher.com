const { chromium } = require('playwright');
const origin = process.env.POSTDEPLOY_ORIGIN || 'https://www.kerryhatcher.com';
module.exports = {
  ci: {
    collect: {
      url: ['/', '/about/', '/docs/', '/rust-dev/', '/out-of-runway-the-fy27-bcsd-budget/'].map(path => new URL(path, origin).href),
      numberOfRuns: 3,
      chromePath: chromium.executablePath(),
      // Cloudflare injects /cdn-cgi/challenge-platform/.../main.js at the edge; it uses deprecated
      // browser APIs that this site cannot fix, so keep those two audits out of the score.
      settings: { onlyCategories: ['performance', 'best-practices', 'seo'], skipAudits: ['deprecations', 'inspector-issues'], chromeFlags: '--headless --no-sandbox --disable-dev-shm-usage' },
    },
    assert: { assertions: {
      'categories:performance': ['warn', { minScore: 0.8, aggregationMethod: 'median' }],
      'categories:best-practices': ['error', { minScore: 0.9, aggregationMethod: 'median' }],
      'categories:seo': ['error', { minScore: 0.9, aggregationMethod: 'median' }],
    } },
    upload: { target: 'filesystem', outputDir: 'postdeploy-reports/lighthouse' },
  },
};
