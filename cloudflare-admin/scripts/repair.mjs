// Existing installations only: recover the existing database binding; never create/delete a database or reset accounts.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ask, wrangler } from './cli.mjs';
import { provisionInvitation } from './invite.mjs';
import { checkRoute } from './check-route.mjs';
process.chdir(fileURLToPath(new URL('../', import.meta.url)));
function parseArray(text) {
  // Wrangler --json is machine-readable. Fail safely on unexpected output.
  try { const value = JSON.parse(text.trim()); if (Array.isArray(value)) return value; } catch {}
  throw Error('Could not read Cloudflare JSON output. Nothing was recreated or deleted. Verify login/account and rerun.');
}
try {
  const config = JSON.parse(fs.readFileSync('wrangler.jsonc', 'utf8'));
  console.log('Repair existing TechnoGalaxy backend — NO database creation/deletion and NO password reset.');
  console.log('Target: ' + config.vars.SITE_ORIGIN + '\nRepository: ' + config.vars.GITHUB_OWNER + '/' + config.vars.GITHUB_REPO + '\nWorker: ' + config.name);
  await wrangler(['whoami']);
  if ((await ask('Are this account, repository and existing installation correct? (y/N)', 'n')).toLowerCase() !== 'y') process.exit(0);
  const dbs = parseArray(await wrangler(['d1', 'list', '--json'], { capture: true }));
  const configured = config.d1_databases[0];
  if (configured.database_id === 'REPLACE_WITH_D1_DATABASE_ID') {
    const matches = dbs.filter(x => x.name === configured.database_name);
    if (matches.length !== 1 || !/^[a-f0-9-]{36}$/i.test(matches[0].uuid || '')) throw Error('Could not uniquely find the EXISTING database. Stop and inspect the account. Do not run first-install setup or create another database.');
    configured.database_id = matches[0].uuid;
    fs.writeFileSync('wrangler.jsonc', JSON.stringify(config, null, 2) + '\n');
    console.log('Recovered the existing D1 database ID; no database was created.');
  } else if (!dbs.some(x => x.uuid === configured.database_id)) throw Error('The configured database does not exist in this account. Stop and verify the account/ID.');
  const secrets = parseArray(await wrangler(['secret', 'list'], { capture: true }));
  if (!['GITHUB_TOKEN', 'ADMIN_USERS_JSON'].every(name => secrets.some(x => x.name === name))) throw Error('The existing Worker is missing a required secret. Stop and complete the original setup; do not reset a working database.');
  await wrangler(['d1', 'migrations', 'apply', 'DB', '--remote']);
  await wrangler(['deploy']);
  console.log('Now generate a private invitation. Saving the new link revokes any older invitation cookies.');
  await provisionInvitation();
  const reachable = await checkRoute(config.vars.SITE_ORIGIN);
  console.log(reachable ? 'Repair deployed. Save your invitation link and test both logins.' : 'Repair deployed, but LIVE DNS/ROUTING IS STILL NOT READY. Complete the Cloudflare steps in ROUTING-FIX-START-HERE.md. A ZIP cannot change registrar nameservers.');
} catch (error) { console.error(error.message); process.exit(1); }
