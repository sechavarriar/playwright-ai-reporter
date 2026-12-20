import { defineConfig } from '@playwright/test';
import config from './playwright.config';

// npm run demo: a test that always fails, to see the AI reporter at work.
// Sauce Demo has a user with bugs on purpose (problem_user), and that user cannot check out.
// The user is in demo/shopper.ts.
export default defineConfig({
  ...config,
  testDir: './demo',
  outputDir: 'demo-results',
  retries: 0,
  projects: config.projects?.filter((project) => project.name === 'chromium').map((project) => ({ ...project, testDir: './demo' })),
  reporter: [['list'], ['./reporters/AIReporter.ts', { outputFile: 'demo-results/ai-diagnosis.md' }]],
});
