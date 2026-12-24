// The sitemap: every page search engines are offered, at its full address. No dates and no priorities, as in solidev: a
// date would be the build's, not the day the page changed, and search engines ignore priorities.
import type { APIRoute } from 'astro';
import { listed } from '../lib/listed';

const paths = Object.keys(import.meta.glob('./*.astro')).map((file) => file.slice(1).replace(/(index)?\.astro$/, ''));

export const GET: APIRoute = ({ site }) => {
  const addresses = paths.filter(listed).map((path) => new URL(path, site).href).sort();
  return new Response(
    [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...addresses.flatMap((address) => ['  <url>', `    <loc>${address}</loc>`, '  </url>']),
      '</urlset>',
      '',
    ].join('\n'),
  );
};
