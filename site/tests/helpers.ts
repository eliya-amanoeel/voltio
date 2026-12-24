// What the tests share, read from the built site and the server's setup.
import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

const siteDir = path.resolve(import.meta.dirname, '..');
export const root = path.resolve(siteDir, '..'); // the repo
export const distDir = path.join(siteDir, 'dist');

/** The address of every page the build made: index.html is / and tjanster.html is /tjanster. */
export function builtPages(): string[] {
  return readdirSync(distDir)
    .filter((file) => file.endsWith('.html'))
    .map((file) => `/${file.replace(/(index)?\.html$/, '')}`)
    .sort();
}

/** The HTML of a built page, by its address. */
const builtHtml = (url: string) => readFileSync(path.join(distDir, `${url === '/' ? '/index' : url}.html`), 'utf8');

/** The built pages search engines are offered: all but the thank-you page and the 404 page. */
export const searchPages = () => builtPages().filter((url) => !['/tack', '/404'].includes(url));

/** Whether a link within the site leads to a built page and, with an #anchor, to an element on it. */
export function leadsToPage({ pathname, hash }: URL): boolean {
  if (!builtPages().includes(pathname)) return false;
  return !hash || builtHtml(pathname).includes(` id="${decodeURIComponent(hash.slice(1))}"`);
}

/** The server's setup for the site (deploy/Caddyfile), as it is written. */
export const caddyfile = () => readFileSync(path.join(root, 'deploy/Caddyfile'), 'utf8');

/** Loads pages under the server's rule for what they may load (Content-Security-Policy), as the server will send them,
 *  and gathers what the browser blocks. Call before page.goto; read the result with brokenRules. */
export async function underServerPolicy(page: Page) {
  const policy = caddyfile().match(/Content-Security-Policy "([^"]+)"/)?.[1];
  if (!policy) throw new Error('No Content-Security-Policy in deploy/Caddyfile');
  await page.route('**/*', async (route) => {
    if (route.request().resourceType() !== 'document') return route.continue();
    const response = await route.fetch();
    await route.fulfill({ response, headers: { ...response.headers(), 'content-security-policy': policy } });
  });
  await page.addInitScript(() => {
    const broken: string[] = ((window as unknown as { broken: string[] }).broken = []);
    document.addEventListener('securitypolicyviolation', (e) =>
      broken.push(`${e.violatedDirective}: ${e.blockedURI} ${e.sample}`.trim()));
  });
}

export const brokenRules = (page: Page): Promise<string[]> =>
  page.evaluate(() => (window as unknown as { broken: string[] }).broken);

/** What axe finds against WCAG 2.2 AA, in short. */
export async function axeViolations(page: Page): Promise<string[]> {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  return violations.flatMap(({ id, nodes }) => nodes.map(({ target, failureSummary }) => `${id}: ${target} ${failureSummary}`));
}
