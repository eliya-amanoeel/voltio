// Rules checked on the built files, which need no browser.
import { expect, test } from '@playwright/test';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import config from '../astro.config.mjs';
import { caddyfile, distDir, searchPages } from './helpers';

test('the server keeps for a year only the files whose names change with what they hold', () => {
  // deploy/Caddyfile caches one folder forever; the build must put there exactly its files with a hash.
  const forever = caddyfile().match(/@immutable path \/([\w-]+)\/\*/)?.[1];
  expect(forever).toBeDefined();
  const hashed = /\.[\w-]{8,}\.\w+$/;
  const inFolder = readdirSync(path.join(distDir, forever!));
  expect(inFolder.length).toBeGreaterThan(0);
  expect(inFolder.filter((file) => !hashed.test(file))).toEqual([]);
  expect(readdirSync(distDir).filter((file) => hashed.test(file))).toEqual([]);
});

test('robots.txt lets every search engine read every page, and names the sitemap', () => {
  expect(readFileSync(path.join(distDir, 'robots.txt'), 'utf8'))
    .toBe(`User-agent: *\nAllow: /\n\nSitemap: ${new URL('/sitemap.xml', config.site)}\n`);
});

test('the sitemap names every page search engines are offered, at its full address, and nothing else', () => {
  const sitemap = readFileSync(path.join(distDir, 'sitemap.xml'), 'utf8');
  const named = [...sitemap.matchAll(/<loc>([^<]*)<\/loc>/g)].map(([, address]) => address);
  expect(named).toEqual(searchPages().map((url) => new URL(url, config.site).href).sort());
});
