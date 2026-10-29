/** Production URL and artifact policy. No preview hostname may enter published metadata. */
export const ORIGIN = 'https://technogalaxy.tech';
export function productionOrigin(configured, override) {
  for (const [name, value] of [['src/config.json siteUrl', configured], ['SITE_URL', override]]) {
    if (value === undefined) continue;
    if (typeof value !== 'string' || ![ORIGIN, ORIGIN + '/'].includes(value)) {
      throw Error(`${name}: expected ${ORIGIN} (no www, path, query or credentials)`);
    }
  }
  return ORIGIN;
}
export function publicRoute(route) {
  if (typeof route !== 'string' || !/^(?:[a-z0-9]+(?:-[a-z0-9]+)*\/)*$/.test(route)) {
    throw Error(`Invalid canonical route: ${JSON.stringify(route)}`);
  }
  return ORIGIN + '/' + route;
}
export const xmlEscape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
