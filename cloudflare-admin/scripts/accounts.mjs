import { randomBytes, pbkdf2Sync } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { ask, hidden, wrangler } from './cli.mjs';
export async function collectAccounts() {
  console.log('\nCreate the complete editor account list. Each person needs a unique account to keep post ownership separate.');
  console.log('Keep each editor ID unchanged when rotating passwords. Never give a removed editor ID to someone else.');
  const users = [];
  do {
    const id = await ask('Permanent editor ID', users.length ? '' : 'editor_primary');
    const username = await ask('Username', users.length ? '' : 'muser_fawmin');
    const displayName = await ask('Public author name', users.length ? '' : 'TechnoGalaxy contributor');
    if (!/^[a-zA-Z0-9_-]{3,50}$/.test(id) || !/^[a-zA-Z0-9_.-]{3,60}$/.test(username) || displayName.length < 2 || displayName.length > 100 || users.some(u => u.id === id || u.username === username)) throw Error('Use valid, unique IDs and usernames, and an author name of 2–100 characters.');
    console.log('For the initial account, enter the password you requested in chat. It is deliberately not embedded in repository files.');
    const password = await hidden('Password (not displayed)');
    const confirmation = await hidden('Confirm password');
    if (password !== confirmation || password.length < 10 || password.length > 256) throw Error('Passwords must match and contain 10–256 characters.');
    const salt = randomBytes(24).toString('hex');
    users.push({ id, username, displayName, salt, passwordHash: pbkdf2Sync(password, salt, 100000, 32, 'sha256').toString('hex') });
  } while (users.length < 50 && (await ask('Add another editor? (y/N)', 'n')).toLowerCase() === 'y');
  return JSON.stringify(users);
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  try {
    console.log('WARNING: this replaces ALL editor accounts. Omitted accounts immediately lose access. Existing posts remain stored.');
    if ((await ask('Continue? (y/N)', 'n')).toLowerCase() !== 'y') process.exit(0);
    await wrangler(['secret', 'put', 'ADMIN_USERS_JSON'], { secret: await collectAccounts() });
    console.log('Accounts updated. Removed accounts and changed passwords invalidate their old sessions.');
  } catch (error) { console.error(error.message); process.exit(1); }
}
