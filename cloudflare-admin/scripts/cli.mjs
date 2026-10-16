import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import { fileURLToPath } from 'node:url';
const cli = fileURLToPath(new URL('../node_modules/wrangler/bin/wrangler.js', import.meta.url));
export function wrangler(args, { secret, capture = false } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [cli, ...args], { stdio: [secret !== undefined ? 'pipe' : 'inherit', capture ? 'pipe' : 'inherit', 'inherit'] });
    let output = '';
    if (capture) child.stdout.on('data', chunk => { output += chunk; stdout.write(chunk); });
    if (secret !== undefined) child.stdin.end(secret + '\n');
    child.on('error', reject); child.on('exit', code => code === 0 ? resolve(output) : reject(Error(`Cloudflare command failed (exit ${code}). No credentials were written to the project.`)));
  });
}
export async function ask(message, fallback = '') {
  const rl = createInterface({ input: stdin, output: stdout });
  try { return (await rl.question(message + (fallback ? ` [${fallback}]` : '') + ': ')).trim() || fallback; }
  finally { rl.close(); }
}
export function hidden(message) {
  if (!stdin.isTTY) throw Error('Use an interactive terminal so private values can be entered without being displayed.');
  return new Promise((resolve, reject) => {
    let value = ''; stdout.write(message + ': '); stdin.setRawMode(true); stdin.resume(); stdin.setEncoding('utf8');
    function finish() { stdin.removeListener('data', read); stdin.setRawMode(false); stdin.pause(); stdout.write('\n'); }
    function read(chunk) {
      for (const c of chunk) {
        if (c === '\u0003') { finish(); reject(Error('Cancelled.')); return; }
        if (c === '\r' || c === '\n') { finish(); resolve(value); return; }
        if (c === '\u007f' || c === '\b') value = value.slice(0, -1);
        else if (c >= ' ') value += c;
      }
    }
    stdin.on('data', read);
  });
}
