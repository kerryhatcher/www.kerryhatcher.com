const { chromium } = require('playwright');
const origin = process.env.POSTDEPLOY_ORIGIN || 'https://www.kerryhatcher.com';
module.exports = {
  ci: {
    collect: {
      url: ['/', '/about/', '/docs/', '/rust-dev/', '/out-of-runway-the-fy27-bcsd-budget/'].map(path => new URL(path, origin).href),
      numberOfRuns: 3,
      chromePath: chromium.executablePath(),
      settings: { onlyCategories: ['performance', 'best-practices', 'seo'], chromeFlags: '--headless --no-sandbox --disable-dev-shm-usage' },
    },
    assert: { assertions: {
      'categories:performance': ['warn', { minScore: 0.8, aggregationMethod: 'median' }],
      'categories:best-practices': ['error', { minScore: 0.9, aggregationMethod: 'median' }],
      'categories:seo': ['error', { minScore: 0.9, aggregationMethod: 'median' }],
    } },
    upload: { target: 'filesystem', outputDir: 'postdeploy-reports/lighthouse' },
  },
};
