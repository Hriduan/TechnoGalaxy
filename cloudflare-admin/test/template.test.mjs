import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { fixture } from './fixtures.mjs';
import { validatePost, articleFiles } from '../src/security.mjs';

// Public redirects consolidate onto the canonical article; they must remain crawlable.
// Private desk/preview noindex rules are exercised separately by security tests.
function assertCrawlableRedirect(html, target, label) {
  const head = html.split('</head>')[0];
  assert(head.includes('http-equiv="refresh"'), label + ': redirect marker');
  // CSP's object-src 'none' is not a crawler directive. Inspect robots metadata only.
  for (const meta of head.matchAll(/<meta\b[^>]*>/gi)) {
    if (/\b(?:name|http-equiv)=["'](?:robots|googlebot|bingbot|x-robots-tag)["']/i.test(meta[0])) {
      assert(!/\b(?:noindex|nofollow|noai|none)\b/i.test(meta[0]), label + ': public redirect must not block crawlers');
    }
  }
  assert(head.includes('rel="canonical" href="https://technogalaxy.tech/blogposts/' + target + '/"'), label + ': canonical must be the destination article');
}

test('Admin-authored stories use the unchanged public template and stay out of admin discovery', () => {
  const source = fileURLToPath(new URL('../../', import.meta.url));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tg-template-'));
  try {
    for (const item of ['src', 'blogposts']) if (fs.existsSync(path.join(source, item))) fs.cpSync(path.join(source, item), path.join(dir, item), { recursive: true });
    fs.mkdirSync(path.join(dir, 'automation'));
    fs.mkdirSync(path.join(dir,'cloudflare-admin/src'),{recursive:true});
    for (const file of ['admin.html', 'discovery.mjs']) fs.copyFileSync(path.join(source, 'cloudflare-admin/src', file), path.join(dir, 'cloudflare-admin/src', file));
    for (const file of ['build.mjs', 'author-image.mjs', 'convert-profile.py', 'check.mjs', 'stage-public.mjs', 'prune-public.mjs', 'site-policy.mjs', 'sitemap.mjs', 'validate-source.mjs']) fs.copyFileSync(path.join(source, 'automation', file), path.join(dir, 'automation', file));
    const input = fixture(); input.title = 'Example <script>alert("unsafe")</script> story';
    input.sources = Array.from({ length: 100 }, (_, i) => ({ title: 'Reference ' + (i + 1), url: 'https://example.com/ref-' + i, publisher: 'Example documentation' }));
    input.sections = Array.from({ length: 100 }, (_, i) => ({ heading: 'Section heading ' + (i + 1), paragraphs: ['A useful source-linked explanation for section number ' + (i + 1) + '.'], sourceIds: [i + 1] }));
    input.images = Array.from({ length: 20 }, (_, i) => ({ ...input.cover, afterSection: i * 4 }));
    const row = { slug: 'admin-template-test-12345678', id: '12345678-1234-1234-1234-123456789abc', owner_id: 'editor_one', public_slug: 'a-professional-technology-story' };
    const newestPublishedAt = fs.readdirSync(path.join(source, 'blogposts'), { withFileTypes: true })
      .filter(entry => entry.isDirectory())
      .reduce((latest, entry) => {
        const articlePath = path.join(source, 'blogposts', entry.name, 'article.json');
        if (!fs.existsSync(articlePath)) return latest;
        const publishedAt = Date.parse(JSON.parse(fs.readFileSync(articlePath, 'utf8')).datePublished);
        return Number.isFinite(publishedAt) ? Math.max(latest, publishedAt) : latest;
      }, Date.now());
    const testPublishedAt = new Date(newestPublishedAt + 1).toISOString();
    for (const file of articleFiles(row, validatePost(input), 'First contributor', testPublishedAt)) {
      const destination = path.join(dir, file.path); fs.mkdirSync(path.dirname(destination), { recursive: true }); fs.writeFileSync(destination, file.content, file.encoding === 'base64' ? 'base64' : 'utf8');
    }
    // Include another existing legacy bundle: all redirects, not only this test's first fixture, must be checked correctly.
    const priorRow = { slug: 'admin-existing-legacy-story-87654321', id: '87654321-1234-1234-1234-123456789abc', owner_id: 'editor_one', public_slug: 'existing-legacy-story-clean-address', planned_date: '2026-10-10T08:00:00.000Z' };
    for (const file of articleFiles(priorRow, validatePost(fixture()), 'First contributor', '2026-10-10T09:30:00.000Z')) {
      const destination = path.join(dir, file.path); fs.mkdirSync(path.dirname(destination), { recursive: true }); fs.writeFileSync(destination, file.content, file.encoding === 'base64' ? 'base64' : 'utf8');
    }
    const scheduledArticle = JSON.parse(fs.readFileSync(path.join(dir, 'blogposts', priorRow.slug, 'article.json'), 'utf8'));
    assert.equal(scheduledArticle.datePublished, priorRow.planned_date);
    assert.equal(scheduledArticle.dateModified, priorRow.planned_date);
    execFileSync(process.execPath, ['automation/build.mjs'], { cwd: dir });
    execFileSync(process.execPath, ['automation/check.mjs'], { cwd: dir });
    execFileSync(process.execPath, ['automation/stage-public.mjs', '--check-only'], { cwd: dir });
    const html = fs.readFileSync(path.join(dir, 'dist/blogposts', row.public_slug, 'index.html'), 'utf8');
    for (const marker of ['class="article-head"', 'class="article-layout"', 'class="article-body"', 'class="sources"', 'class="takeaways"', 'class="reading-aside"']) assert(html.includes(marker));
    assert.equal((html.match(/data-content-heading/g) || []).length, 100);
    assert.equal((html.match(/<li id="source-/g) || []).length, 100);
    assert(html.includes('inline-20.png'));
    assert(html.includes('Contributor-authored · source-linked')); assert(html.includes(JSON.parse(fs.readFileSync(path.join(dir,'src/author.json'))).name.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])))); assert(html.includes('rel="author"'));
    assert(!html.includes('<script>alert("unsafe")</script>')); assert(html.includes('&lt;script&gt;'));
    for (const file of ['index.html', 'articles/index.html', 'updates/index.html', 'feed.xml', 'sitemap.xml', 'assets/js/public-data.js']) {
      const text = fs.readFileSync(path.join(dir, 'dist', file), 'utf8'); assert(text.includes(row.public_slug), `Missing public integration in ${file}`); assert(!text.includes('/muser_faw'));
    }
    for (const route of ['index.html', 'about/index.html', 'contact/index.html', `blogposts/${row.public_slug}/index.html`]) {
      const text = fs.readFileSync(path.join(dir, 'dist', route), 'utf8');
      assert(text.includes('https://www.facebook.com/profile.php?id=61595187130938'));
      assert(text.includes('https://www.instagram.com/thetechnogalaxy/'));
    }
    const redirect = fs.readFileSync(path.join(dir, 'dist/blogposts', row.slug, 'index.html'), 'utf8'); assert(redirect.includes('http-equiv="refresh"')); assert(redirect.includes('/blogposts/'+row.public_slug+'/')); assertCrawlableRedirect(redirect, row.public_slug, row.slug); assert(fs.existsSync(path.join(dir,'dist/students/index.html'))); assert(fs.readFileSync(path.join(dir,'dist/assets/js/students.js'),'utf8').includes('/api/student-offers'));
    const adSlots = ['article-after-cover', 'article-section-4', 'article-section-8', 'article-sidebar', 'article-after-reading', 'page-close'];
    for (const slug of fs.readdirSync(path.join(dir, 'dist/blogposts'))) {
      const text = fs.readFileSync(path.join(dir, 'dist/blogposts', slug, 'index.html'), 'utf8');
      if (text.includes('http-equiv="refresh"')) {
        const target = text.match(/http-equiv="refresh" content="0;url=\.\.\/\.\.\/blogposts\/([a-z0-9-]+)\//)?.[1];
        assert(target && target !== slug, slug + ': expected a different valid article target');
        assertCrawlableRedirect(text, target, slug);
        const destination = path.join(dir, 'dist/blogposts', target, 'index.html');
        assert(fs.existsSync(destination), slug + ': redirect target must exist');
        const canonical = fs.readFileSync(destination, 'utf8');
        assert(!canonical.includes('http-equiv="refresh"'), slug + ': redirect must lead directly to an article');
        for (const slot of adSlots) assert.equal(canonical.split('data-ad-slot="' + slot + '"').length - 1, 1, target + ': fixed ad ' + slot);
        continue;
      }
      for (const slot of adSlots) assert.equal(text.split('data-ad-slot="' + slot + '"').length - 1, 1, slug + ': fixed ad ' + slot);
      const footer = text.slice(text.indexOf('<footer'));
      assert(footer.indexOf('Independent context. Visible evidence.') < footer.indexOf('class="social-actions"'));
      assert(footer.indexOf('class="social-actions"') < footer.indexOf('class="footer-links"'));
      assert.equal((footer.match(/social-facebook/g) || []).length, 1);
    }
    assert(!fs.existsSync(path.join(dir, 'dist/cloudflare-admin')));
    fs.rmSync(path.join(dir, 'blogposts'), { recursive: true, force: true });
    execFileSync(process.execPath, ['automation/build.mjs'], { cwd: dir });
    execFileSync(process.execPath, ['automation/check.mjs'], { cwd: dir });
    execFileSync(process.execPath, ['automation/stage-public.mjs', '--check-only'], { cwd: dir });
    assert.equal(JSON.parse(fs.readFileSync(path.join(dir, 'dist/build.json'))).postCount, 0);
    assert(fs.readFileSync(path.join(dir, 'dist/index.html'), 'utf8').includes('A new chapter is on its way.'));

  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});


test('Legacy automatic generation stays present but disabled', () => {
  const root = fileURLToPath(new URL('../../', import.meta.url));
  const cfg = JSON.parse(fs.readFileSync(path.join(root, 'src/config.json')));
  assert.equal(cfg.automation.enabled, false);
  const workflow = fs.readFileSync(path.join(root, '.github/workflows/publish.yml'), 'utf8');
  assert(!/^  schedule:/m.test(workflow)); assert(workflow.includes('TG_LEGACY_GENERATOR_ENABLED'));
  for (const file of ['automation/publish.py', 'automation/free_ai.py', 'docs/LEGACY-publish.yml.disabled']) assert(fs.existsSync(path.join(root, file)));
});


test('Public redirect crawler checks distinguish CSP from restrictive robots metadata', () => {
  const base = '<head><link rel="canonical" href="https://technogalaxy.tech/blogposts/example/"><meta http-equiv="refresh" content="0;url=../../blogposts/example/">';
  assertCrawlableRedirect(base + '<meta http-equiv="Content-Security-Policy" content="object-src &apos;none&apos;">' + '</head>', 'example', 'CSP allowed');
  for (const value of ['noindex', 'nofollow', 'none']) {
    assert.throws(() => assertCrawlableRedirect(base + '<meta name="robots" content="' + value + '"></head>', 'example', 'robots blocked'), /must not block crawlers/);
  }
});
