// The pages search engines are not offered: the thank-you page comes only after a message, and the 404 page shows where
// nothing exists. Every other page is listed, in its <head> (layouts/page.astro) and in the sitemap.
const unlisted = ['/tack', '/404'];

export const listed = (path: string) => !unlisted.includes(path);
