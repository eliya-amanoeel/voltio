// What every page keeps to.
import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import config from '../astro.config.mjs';
import {
  axeViolations, brokenRules, builtPages, distDir, leadsToPage, searchPages, underServerPolicy,
} from './helpers';

for (const url of builtPages()) {
  test.describe(url, () => {
    test('requests nothing from another domain and sets no cookies', async ({ page, context, baseURL }) => {
      const elsewhere: string[] = [];
      page.on('request', (request) => {
        const target = new URL(request.url());
        if (target.protocol !== 'data:' && target.origin !== new URL(baseURL!).origin) elsewhere.push(request.url());
      });
      await page.goto(url, { waitUntil: 'networkidle' });
      expect(elsewhere).toEqual([]);
      expect(await context.cookies()).toEqual([]);
    });

    test("loads under the server's rule for what a page may load, and breaks none of it", async ({ page }) => {
      await underServerPolicy(page);
      await page.goto(url, { waitUntil: 'networkidle' });
      expect(await brokenRules(page)).toEqual([]);
      // The rule is in force: a <style> the page did not bring with it is blocked.
      await page.evaluate(() => document.head.append(Object.assign(document.createElement('style'), { textContent: 'p {}' })));
      await expect.poll(() => brokenRules(page)).toContainEqual(expect.stringMatching(/^style-src/));
    });

    test('names itself, and its address where search engines are offered it', async ({ page }) => {
      await page.goto(url);
      const meta = (property: string) => page.locator(`meta[property="og:${property}"]`);
      await expect(meta('title')).toHaveAttribute('content', await page.title());
      const description = await page.locator('meta[name="description"]').getAttribute('content');
      await expect(meta('description')).toHaveAttribute('content', description!);

      const offered = searchPages().includes(url);
      const canonical = page.locator('link[rel="canonical"]');
      await expect(canonical).toHaveCount(offered ? 1 : 0);
      await expect(meta('url')).toHaveCount(offered ? 1 : 0);
      await expect(page.locator('meta[name="robots"][content="noindex"]')).toHaveCount(offered ? 0 : 1);
      if (offered) {
        const address = new URL(url, config.site).href;
        await expect(canonical).toHaveAttribute('href', address);
        await expect(meta('url')).toHaveAttribute('content', address);
      }
    });

    test('shows the preview picture when its link is shared', async ({ page }) => {
      await page.goto(url);
      const meta = (property: string) => page.locator(`meta[property="og:${property}"]`);
      const picture = new URL((await meta('image').getAttribute('content'))!);
      expect(picture.origin).toBe(new URL(config.site!).origin);
      const png = readFileSync(path.join(distDir, picture.pathname));
      // A PNG file begins with its width and height, at bytes 16 and 20.
      await expect(meta('image:width')).toHaveAttribute('content', String(png.readUInt32BE(16)));
      await expect(meta('image:height')).toHaveAttribute('content', String(png.readUInt32BE(20)));
    });

    test('axe finds no WCAG 2.2 AA violations', async ({ page }) => {
      await page.goto(url);
      expect(await axeViolations(page)).toEqual([]);
    });

    test('has no sideways scrolling, and ends at the bottom of the screen or below', async ({ page, viewport }) => {
      await page.goto(url);
      for (const size of [viewport!, { width: 320, height: 1400 }]) {
        await page.setViewportSize(size);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
        const end = await page.locator('.site-footer').evaluate((footer) => footer.getBoundingClientRect().bottom + scrollY);
        expect(end).toBeGreaterThanOrEqual(await page.evaluate(() => window.innerHeight) - 1);
      }
    });

    test('has no broken links to pages or anchors on the site', async ({ page, baseURL }) => {
      await page.goto(url);
      const links = await page.locator('a[href]').evaluateAll((all) => all.map((a) => (a as HTMLAnchorElement).href));
      const internal = links.map((link) => new URL(link)).filter((link) => link.origin === new URL(baseURL!).origin);
      expect(internal.length).toBeGreaterThan(0);
      expect(internal.filter((link) => !leadsToPage(link)).map((link) => link.pathname + link.hash)).toEqual([]);
    });
  });
}

test('no two pages have the same title or description, and none shows an &amp;', async ({ page }) => {
  const seen: string[] = [];
  for (const url of builtPages()) {
    await page.goto(url);
    seen.push(await page.title(), (await page.locator('meta[name="description"]').getAttribute('content'))!);
  }
  expect(new Set(seen).size).toBe(seen.length);
  expect(seen.filter((text) => text.includes('&amp;'))).toEqual([]);
});
