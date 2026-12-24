// The page tests. `npm test` builds the site first; the tests run against the built site in Chromium, WebKit (Safari)
// and Firefox, each at desktop and phone width.
import { defineConfig, type PlaywrightTestConfig } from '@playwright/test';

// A port of its own, so the tests never meet a preview server someone has running on Astro's default 4321.
const port = 4339;

const desktop = { viewport: { width: 1440, height: 900 } };
const phone = { viewport: { width: 390, height: 844 }, hasTouch: true, deviceScaleFactor: 3 };

// Runs once, in a project of its own below.
const testIgnore = 'files.spec.ts';

// Firefox cannot emulate a phone (isMobile), so its phone run is the phone's width and touch.
const browserProjects: PlaywrightTestConfig['projects'] = (['chromium', 'webkit', 'firefox'] as const).flatMap(
  (browserName) => [
    { name: `${browserName}-desktop`, testIgnore, use: { browserName, ...desktop } },
    {
      name: `${browserName}-phone`,
      testIgnore,
      use: { browserName, ...phone, isMobile: browserName !== 'firefox' },
    },
  ],
);

export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // Every core of GitHub's machine; a Mac keeps Playwright's usual half.
  workers: process.env.CI ? '100%' : undefined,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    contextOptions: { reducedMotion: 'reduce' },
  },
  webServer: {
    // Playwright starts and stops this server itself, so it must run in the foreground. --ignore-lock is Astro's
    // flag for a one-off foreground server (Astro otherwise backgrounds preview when an AI agent runs it).
    command: `npm run preview -- --host 127.0.0.1 --port ${port} --ignore-lock`,
    url: `http://127.0.0.1:${port}`,
    reuseExistingServer: false,
  },
  projects: [
    // Checks on the built files, which need no browser.
    { name: 'files', testMatch: 'files.spec.ts' },
    ...browserProjects,
  ],
});
