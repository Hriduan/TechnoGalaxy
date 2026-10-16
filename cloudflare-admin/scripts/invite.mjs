import { randomBytes, createHash } from 'node:crypto';
import fs from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { ask, wrangler } from './cli.mjs';
export async function provisionInvitation() {
  const config = JSON.parse(fs.readFileSync(new URL('../wrangler.jsonc', import.meta.url), 'utf8'));
  const key = randomBytes(32).toString('hex');
  await wrangler(['secret', 'put', 'ENTRY_KEY_HASH'], { secret: createHash('sha256').update(key).digest('hex') });
  console.log('\nPRIVATE INVITATION LINK — save in your password manager; share only with your admins.');
  console.log(config.vars.SITE_ORIGIN + '/muser_faw/?invite=' + key);
  console.log('Only its hash was uploaded. The link is not saved in project files and cannot be retrieved later.');
  console.log('The plain address returns 404 to visitors without an invitation cookie. Invited users must still log in.');
  console.log('Anyone holding the link can forward it. Run npm run invite again to revoke ALL previous invitation links/cookies.');
  console.log('Rotation does not remove accounts, drafts or posts. Existing account sessions remain subject to the new invitation gate.');
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  process.chdir(fileURLToPath(new URL('../', import.meta.url)));
  try {
    if ((await ask('Generate a NEW private link and revoke any older invitation links? (y/N)', 'n')).toLowerCase() === 'y') await provisionInvitation();
  } catch (error) { console.error(error.message); process.exit(1); }
}
