import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { fixture } from './harness.mjs';
import { validatePost, articleFiles } from '../src/security.mjs';

test('Admin-authored stories use the unchanged public template and stay out of admin discovery', () => {
  const source = fileURLToPath(new URL('../../', import.meta.url));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tg-template-'));
  try {
    for (const item of ['src', 'blogposts']) fs.cpSync(path.join(source, item), path.join(dir, item), { recursive: true });
    fs.mkdirSync(path.join(dir, 'automation'));
    for (const file of ['build.mjs', 'check.mjs']) fs.copyFileSync(path.join(source, 'automation', file), path.join(dir, 'automation', file));
    const input = fixture(); input.title = 'Example <script>alert("unsafe")</script> story';
    const row = { slug: 'admin-template-test-12345678', id: '12345678-1234-1234-1234-123456789abc', owner_id: 'editor_one' };
    for (const file of articleFiles(row, validatePost(input), 'First contributor', '2026-10-10T10:30:00.000Z')) {
      const destination = path.join(dir, file.path); fs.mkdirSync(path.dirname(destination), { recursive: true }); fs.writeFileSync(destination, file.content, file.encoding === 'base64' ? 'base64' : 'utf8');
    }
    execFileSync(process.execPath, ['automation/build.mjs'], { cwd: dir });
    execFileSync(process.execPath, ['automation/check.mjs'], { cwd: dir });
    const html = fs.readFileSync(path.join(dir, 'dist/blogposts', row.slug, 'index.html'), 'utf8');
    for (const marker of ['class="article-head"', 'class="article-layout"', 'class="article-body"', 'class="sources"', 'class="takeaways"', 'class="reading-aside"']) assert(html.includes(marker));
    assert(html.includes('Contributor-authored · source-linked')); assert(html.includes('First contributor'));
    assert(!html.includes('<script>alert("unsafe")</script>')); assert(html.includes('&lt;script&gt;'));
    for (const file of ['index.html', 'articles/index.html', 'updates/index.html', 'feed.xml', 'sitemap.xml', 'assets/js/public-data.js']) {
      const text = fs.readFileSync(path.join(dir, 'dist', file), 'utf8'); assert(text.includes(row.slug), `Missing public integration in ${file}`); assert(!text.includes('/muser_faw'));
    }
    for (const route of ['index.html', 'about/index.html', 'contact/index.html', `blogposts/${row.slug}/index.html`]) {
      const text = fs.readFileSync(path.join(dir, 'dist', route), 'utf8');
      assert(text.includes('https://www.facebook.com/profile.php?id=61595187130938'));
      assert(text.includes('https://www.instagram.com/thetechnogalaxy/'));
    }
    assert(!fs.existsSync(path.join(dir, 'dist/cloudflare-admin')));
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
