import dns from 'node:dns/promises';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
export async function checkRoute(origin) {
  const host = new URL(origin).hostname;
  try {
    const names = await dns.resolveNs(host);
    console.log('Public nameservers: ' + names.join(', '));
    if (!names.some(x => /\.ns\.cloudflare\.com\.?$/i.test(x))) console.log('WARNING: nameservers are not standard Cloudflare nameservers. For a normal full-zone setup, activate the zone at the registrar. An explicitly configured partial/CNAME setup is a separate exception.');
  } catch { console.log('Nameserver lookup was unavailable.'); }
  try {
    const response = await fetch(origin + '/muser_faw/', { redirect: 'manual', signal: AbortSignal.timeout(20000), headers: { 'Cache-Control': 'no-cache' } });
    const marker = response.headers.get('x-tg-desk');
    console.log('Public route: HTTP ' + response.status + ', server=' + (response.headers.get('server') || 'unknown'));
    if (marker === 'private') {
      const source = await fetch(origin + '/cloudflare-admin/src/admin.html', { redirect: 'manual', signal: AbortSignal.timeout(20000), headers: { 'Cache-Control': 'no-cache' } });
      if (source.status !== 404) { console.log('NOT READY: backend source path is not blocked (HTTP ' + source.status + '). Enable GitHub Pages → GitHub Actions and verify the /cloudflare-admin* source-blocking routes.'); return false; }
      console.log('PASS: the private Worker receives requests and backend source HTML is not publicly served. A 404 without the invitation is intentional.'); return true;
    }
    console.log('NOT READY: the expected private Worker marker is missing. GitHub.com means the request bypassed the Worker.');
    console.log('Fix Cloudflare domain activation/nameservers, orange-cloud DNS proxy, and the /muser_faw* Worker route. Also exclude the path from cache overrides.');
  } catch (e) { console.log('Route check unavailable: ' + e.message); }
  return false;
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const config = JSON.parse(fs.readFileSync(new URL('../wrangler.jsonc', import.meta.url), 'utf8'));
  if (!await checkRoute(config.vars.SITE_ORIGIN)) process.exitCode = 1;
}
