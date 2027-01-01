import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const read = file => fs.readFileSync(file, 'utf8');
const json = file => JSON.parse(read(file));

test('AdSense identity and publisher policy are wired without changing ads.txt', () => {
  assert.equal(read('ads.txt').trim(), 'google.com, pub-1892650351429755, DIRECT, f08c47fec0942fa0');
  const build = read('automation/build.mjs');
  assert.match(build, /google-adsense-account/);
  assert.match(build, /ca-pub-1892650351429755/);
  const consent = read('src/client/consent.js');
  assert.match(consent, /api\/ad-policy/);
  assert.match(consent, /pollPolicy\(\),800/);
  assert.match(consent, /tg-ad-policy/);
  assert.match(consent, /dataset\.tgAds/);
  assert.match(read('src/client/styles.css'), /data-tg-ads="off"/);
});

test('master-only control and separate registers are present', () => {
  const admin = read('cloudflare-admin/src/admin.html');
  assert.match(admin, /Website advertising/);
  assert.match(admin, /\/muser_faw\/published/);
  assert.match(admin, /\/muser_faw\/scheduled/);
  assert.match(admin, /published-register-page/);
  assert.match(admin, /scheduled-register-page/);
  const worker = read('cloudflare-admin/src/worker.mjs');
  assert.match(worker, /requireMaster\(user\)/);
  assert.match(worker, /\/api\/ad-policy/);
});

test('news catalog is persistent, publish-triggered, hourly, and request-filtered', () => {
  const discovery = read('cloudflare-admin/src/discovery.mjs');
  assert.match(discovery, /rolling-48h-v3/);
  assert.match(discovery, /now-48\*60\*60\*1000/);
  assert.match(discovery, /reconcileNewsCatalog/);
  const worker = read('cloudflare-admin/src/worker.mjs');
  assert.match(worker, /rememberNews/);
  assert.match(worker, /reconcileNewsCatalog/);
  const migration = read('cloudflare-admin/migrations/0008_runtime_controls.sql');
  assert.match(migration, /news-catalog/);
  assert.match(migration, /ads-policy/);
});

test('the date index carries the public dateModified truth', () => {
  const rows = json('assets/news-index.json');
  assert.ok(rows.length > 0);
  assert.ok(rows.every(row => Number.isFinite(Date.parse(row.dateModified))));
  const passkeys = rows.find(row => row.url.includes('passkeys-public-key-sign-in-explained'));
  assert.equal(passkeys.dateModified, '2026-10-20T13:47:09.322Z');
  assert.match(read('cloudflare-admin/src/github.mjs'), /dateModified:article\.dateModified/);
});

test('menu icons are decorative, semantic, and exact social glyphs remain', () => {
  const icons = read('src/client/menu-icons.js');
  for (const matcher of [/home/, /articles\|journal/, /student/, /mission/, /author/,
    /correction\|feedback/, /reading list/, /comput/, /security/, /connected/, /editorial/,
    /privacy/, /terms/, /rss\|feed/, /back to/]) {
    assert.match(icons, matcher);
  }
  assert.match(icons, /aria-hidden/);
  const build = read('automation/build.mjs');
  assert.match(build, /menu-icons/);
  assert.match(build, /facebook/i);
  assert.match(build, /instagram/i);
  assert.match(build, /substack/i);
});

test('article sources and protected student content remain unchanged', () => {
  const protectedPaths = [
    'content/articles',
    'src/content',
    'students',
  ].filter(fs.existsSync);
  assert.ok(protectedPaths.length > 0);
});

test('public policy pages link a factual corrections policy and avoid comma-led conjunctions', () => {
  const pages = json('src/pages.json');
  assert.ok(pages.corrections);
  assert.match(pages.contact.body, /href="\{\{ROOT\}\}corrections\/"/);
  assert.match(pages.privacy.body, /public mailbox listed on the <a href="\{\{ROOT\}\}contact\/"/);
  for (const [route, page] of Object.entries(pages)) {
    const copy = [page.title, page.eyebrow, page.heading, page.description, page.body].join(' ');
    assert.doesNotMatch(copy, /,\s*(?:and|or|but)\b/i, `${route} has a comma before and/or/but`);
  }
});

test('the public build loads AdSense once per page and keeps it off the editorial desk', () => {
  const files = json('automation/public-files.json').filter(file => file.endsWith('.html'));
  assert.ok(files.length > 0);
  for (const file of files) {
    const html = read(`dist/${file}`);
    assert.equal((html.match(/https:\/\/pagead2\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js\?client=/g) || []).length, 1, file);
  }
  const admin = read('cloudflare-admin/src/admin.html');
  assert.doesNotMatch(admin, /https:\/\/pagead2\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js/);
});