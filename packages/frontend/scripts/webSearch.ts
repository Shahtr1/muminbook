import type { Plugin } from 'vite';
import { muminbookMotto } from '../src/app/brand.ts';
import {
  publicPages,
  signInPath,
  siteName,
  siteOrigin,
} from '../src/app/seo/publicPages.ts';

const shareImage = `${siteOrigin}/images/social/muminbook.jpg`;
const defaultTitle = '<title>muminbook</title>';

function pageHead({ path, title, description }: (typeof publicPages)[number]) {
  const canonical = `${siteOrigin}${path}`;
  return [
    `<title>${title}</title>`,
    `<meta name="description" content="${description}" />`,
    `<link rel="canonical" href="${canonical}" />`,
    '<meta property="og:type" content="website" />',
    `<meta property="og:site_name" content="${siteName}" />`,
    `<meta property="og:url" content="${canonical}" />`,
    `<meta property="og:title" content="${title}" />`,
    `<meta property="og:description" content="${description}" />`,
    `<meta property="og:image" content="${shareImage}" />`,
    '<meta property="og:image:type" content="image/jpeg" />',
    '<meta property="og:image:width" content="1200" />',
    '<meta property="og:image:height" content="630" />',
    `<meta property="og:image:alt" content="${muminbookMotto}" />`,
    '<meta name="twitter:card" content="summary_large_image" />',
  ].join('\n    ');
}

export function webSearch(): Plugin {
  return {
    name: 'muminbook-web-search',
    configurePreviewServer(server) {
      server.middlewares.use((request, _response, next) => {
        // Match the root rewrite in Cloudflare Pages while testing the build.
        if (request.url?.split('?')[0] === '/')
          request.url = `${signInPath}.html`;
        next();
      });
    },
    generateBundle: {
      order: 'post',
      handler(_options, bundle) {
        const shell = bundle['index.html'];
        if (shell?.type !== 'asset' || typeof shell.source !== 'string') {
          this.error('Expected Vite to emit the web application HTML.');
        }
        const html = shell.source;
        if (!html.includes(defaultTitle)) {
          this.error('The web application HTML is missing its default title.');
        }

        // Generate public entry documents from the same built React shell.
        for (const page of publicPages) {
          this.emitFile({
            type: 'asset',
            fileName: `${page.path.slice(1)}.html`,
            source: html.replace(defaultTitle, pageHead(page)),
          });
        }

        // Cloudflare Pages serves this shell for app routes and unknown URLs.
        shell.source = html.replace(
          defaultTitle,
          `${defaultTitle}\n    <meta name="robots" content="noindex" />`
        );

        const sitemapEntries = publicPages
          .map(({ path }) => `  <url><loc>${siteOrigin}${path}</loc></url>`)
          .join('\n');
        this.emitFile({
          type: 'asset',
          fileName: 'sitemap.xml',
          source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapEntries}\n</urlset>\n`,
        });
        this.emitFile({
          type: 'asset',
          fileName: 'robots.txt',
          source: `User-agent: *\nAllow: /\n\nSitemap: ${siteOrigin}/sitemap.xml\n`,
        });
        this.emitFile({
          type: 'asset',
          fileName: '_redirects',
          source: `/ ${signInPath} 200\n`,
        });
      },
    },
  };
}
