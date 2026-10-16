import { randomBytes, pbkdf2Sync } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { ask, hidden, wrangler } from './cli.mjs';
export async function collectAccounts() {
  console.log('\nSet up your two accounts. Passwords are entered privately, never saved in the repository.');
  console.log('IMPORTANT: preserve existing permanent IDs. Do not give an old ID to a different person.');
  const users = [];
  async function add(defaults) {
    console.log(`\n${defaults.role === 'master' ? 'MASTER: may manage ALL blogposts, but no website code/settings.' : 'CONTRIBUTOR: may create, edit, schedule and remove ONLY their own posts.'}`);
    const id = await ask('Permanent account ID', defaults.id || '');
    const username = await ask('Username', defaults.username || '');
    const displayName = await ask('Public author name', defaults.displayName || 'TechnoGalaxy contributor');
    if (!/^[a-zA-Z0-9_-]{3,50}$/.test(id) || !/^[a-zA-Z0-9_.-]{3,60}$/.test(username) || displayName.length < 2 || displayName.length > 100 || users.some(u => u.id === id || u.username === username)) throw Error('Use valid, unique IDs and usernames and a 2–100 character author name.');
    console.log('Enter the password requested for THIS account in chat, or choose a stronger unique replacement.');
    const password = await hidden('Password (not displayed)'), confirmation = await hidden('Confirm password');
    if (password !== confirmation || password.length < 10 || password.length > 256) throw Error('Passwords must match and have 10–256 characters.');
    const salt = randomBytes(24).toString('hex');
    users.push({ id, username, displayName, role: defaults.role, salt, passwordHash: pbkdf2Sync(password, salt, 100000, 32, 'sha256').toString('hex') });
  }
  await add({ id: 'master_primary', username: 'omor_mainmin', role: 'master', displayName: 'TechnoGalaxy editorial' });
  await add({ id: 'editor_primary', username: 'muser_fawmin', role: 'editor', displayName: 'TechnoGalaxy contributor' });
  while (users.length < 50 && (await ask('Add another contributor account? (y/N)', 'n')).toLowerCase() === 'y') await add({ role: 'editor' });
  return JSON.stringify(users);
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  try {
    console.log('WARNING: this replaces ALL accounts. Include existing contributors to retain their access.');
    if ((await ask('Continue? (y/N)', 'n')).toLowerCase() !== 'y') process.exit(0);
    await wrangler(['secret', 'put', 'ADMIN_USERS_JSON'], { secret: await collectAccounts() });
    console.log('Accounts uploaded. Removed accounts, changed passwords and changed roles invalidate old sessions.');
  } catch (error) { console.error(error.message); process.exit(1); }
}
