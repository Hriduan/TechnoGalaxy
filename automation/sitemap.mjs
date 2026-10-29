/** Existing build's sitemap implementation: only declared public pages, checked against rendered HTML. */
import fs from 'node:fs';
import path from 'node:path';
import {publicRoute, xmlEscape} from './site-policy.mjs';
export function createSitemap(out, routes, modified = new Map()) {
  const seen = new Set(), entries = [];
  for (const route of routes) {
    const url = publicRoute(route);
    if (seen.has(url)) throw Error(`Duplicate sitemap candidate: ${url}`);
    seen.add(url);
    const file = path.join(out, route, 'index.html');
    const html = fs.readFileSync(file, 'utf8'), head = html.split('</head>')[0];
    if (route === '404/' || /<meta\b[^>]*http-equiv=["']refresh["']/i.test(head) || /<meta\b[^>]*name=["'](?:robots|googlebot)["'][^>]*content=["'][^"']*\b(?:noindex|none)\b/i.test(head)) continue;
    const canonical = [...head.matchAll(/<link\b[^>]*rel="canonical"[^>]*href="([^"]+)"/gi)];
    if (canonical.length !== 1 || canonical[0][1] !== url) throw Error(`${file}: canonical must equal ${url}`);
    const date = modified.get(route);
    if (date !== undefined && (!/^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d{2}:\d{2})$/.test(date) || !Number.isFinite(Date.parse(date)))) throw Error(`${route}: invalid sitemap lastmod`);
    entries.push(`<url><loc>${xmlEscape(url)}</loc>${date ? `<lastmod>${xmlEscape(date)}</lastmod>` : ''}</url>`);
  }
  if (entries.length > 50000) throw Error('Sitemap exceeds 50,000 URLs; implement a sitemap index before publishing');
  const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + entries.join('\n') + '\n</urlset>\n';
  if (Buffer.byteLength(xml) > 50 * 1024 * 1024) throw Error('Sitemap exceeds the uncompressed 50 MiB limit');
  return xml;
}
