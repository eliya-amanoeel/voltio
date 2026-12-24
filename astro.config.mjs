// voltioel.se: a static site. Every file in src/pages/ is a page.
import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://voltioel.se',
  // Addresses without a slash at the end (/tjanster), as Google knows them. The build makes tjanster.html, and the
  // server finds it (deploy/Caddyfile).
  trailingSlash: 'never',
  build: { format: 'file', inlineStylesheets: 'never' },
  vite: {
    // Scripts, styles and pictures stay files of their own, so that the server can allow the site's files only.
    build: { assetsInlineLimit: 0 },
    // Keep older iPhones (iOS 14-16.3) working; Vite's own default is Safari 16.4. Only for what visitors get: the
    // pages themselves are made on Node.
    environments: {
      client: { build: { target: ['es2020', 'edge88', 'firefox78', 'chrome87', 'safari14'] } },
    },
  },
});
