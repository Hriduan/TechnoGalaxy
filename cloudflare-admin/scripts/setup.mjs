import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ask, hidden, wrangler } from './cli.mjs';
import { provisionInvitation } from './invite.mjs';
import { collectAccounts } from './accounts.mjs';
process.chdir(fileURLToPath(new URL('../', import.meta.url)));
try {
  const configPath = 'wrangler.jsonc', config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  console.log('TechnoGalaxy restricted editorial desk — one-time setup');
  console.log(`Target: ${config.vars.SITE_ORIGIN}/muser_faw/\nRepository: ${config.vars.GITHUB_OWNER}/${config.vars.GITHUB_REPO}, branch ${config.vars.GITHUB_BRANCH}`);
  console.log('Before continuing: add the domain to Cloudflare, keep its GitHub Pages DNS records, enable the proxy, and run npm run login.');
  console.log('Review your Cloudflare plan and GitHub Actions billing/eligibility. No free-tier or immediate-deployment guarantee is made.');
  if ((await ask('Are the domain, repository, login and billing settings ready? (y/N)', 'n')).toLowerCase() !== 'y') process.exit(0);
  const token = await hidden('Fine-grained GitHub token (selected repository, Contents read/write only)');
  if (token.length < 20 || /\s/.test(token)) throw Error('Enter a valid GitHub token.');
  const users = await collectAccounts();
  if (config.d1_databases[0].database_id === 'REPLACE_WITH_D1_DATABASE_ID') {
    const output = await wrangler(['d1', 'create', 'technogalaxy-admin', '--no-update-config'], { capture: true });
    const match = output.match(/(?:database_id["']?\s*[:=]\s*["'])([a-f0-9-]{36})/i);
    if (!match) throw Error('Copy the database UUID from the output into wrangler.jsonc, then run setup again.');
    config.d1_databases[0].database_id = match[1];
    fs.writeFileSync(configPath, JSON.stringify(config, null, 2) + '\n');
  }
  await wrangler(['d1', 'migrations', 'apply', 'DB', '--remote']);
  // Publish the closed (no-account) Worker first, then add encrypted secrets.
  await wrangler(['deploy']);
  await wrangler(['secret', 'put', 'GITHUB_TOKEN'], { secret: token });
  await wrangler(['secret', 'put', 'ADMIN_USERS_JSON'], { secret: users });
  await provisionInvitation();
  console.log(`\nSetup completed. Use the PRIVATE INVITATION LINK printed above, then sign in. The plain URL returns 404 without its access cookie.\nNo password, password hash or GitHub token was saved in the project files.`);
} catch (error) { console.error(error.message); process.exit(1); }
