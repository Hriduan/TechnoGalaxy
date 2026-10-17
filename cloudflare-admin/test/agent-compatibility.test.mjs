import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHarness, fixture } from './harness.mjs';
import { CONTENT_LIMITS, validatePost, articleFiles } from '../src/security.mjs';
function expanded() {
  const p = fixture();
  p.sources = Array.from({ length: 100 }, (_, i) => ({ title: 'Source document ' + (i + 1), url: 'https://example.com/source-' + (i + 1), publisher: 'Example publisher' }));
  p.sections = Array.from({ length: 100 }, (_, i) => ({ heading: 'Useful section ' + (i + 1), paragraphs: ['A distinct source-linked paragraph explaining the relevant evidence in section ' + (i + 1) + '.'], sourceIds: [i + 1] }));
  p.images = Array.from({ length: 20 }, (_, i) => ({ ...p.cover, afterSection: i * 4 }));
  p.faq = [{ question: 'Where is the final source?', answer: 'The final reference remains available as source number one hundred.', sourceIds: [100] }];
  return p;
}
test('Dynamic content inputs accept 100 sources, 100 sections and 20 inline images', () => {
  const p = validatePost(expanded());
  assert.equal(p.sources.length, 100); assert.equal(p.sections.length, 100); assert.equal(p.images.length, 20);
  assert.deepEqual(p.faq[0].sourceIds, [100]);
  const row = { slug: 'admin-expanded-test-12345678', id: '12345678-1234-1234-1234-123456789abc', owner_id: 'editor_one' };
  const files = articleFiles(row, p, 'Contributor', new Date().toISOString());
  assert(files.some(f => f.path.endsWith('inline-20.png')));
  for (const field of ['sources', 'sections', 'images']) {
    const q = expanded(); q[field].push(structuredClone(q[field][0]));
    assert.throws(() => validatePost(q));
  }
});
test('Rights, ownership, CSRF and scheduling checks stay enforced for expanded posts', async t => {
  const h = await createHarness(); t.after(() => h.dispose());
  const user = await h.login(), other = await h.login('editor_two', '192.0.2.42');
  const created = await h.request('/api/posts', { ...user, method: 'POST', body: { post: expanded() } });
  assert.equal(created.status, 201, await created.clone().text()); const p = await created.json();
  const read = await (await h.request('/api/posts/' + p.id, user)).json(); assert.equal(read.imageLimit, 20); assert.equal(read.post.images.length, 20);
  assert.equal((await h.request('/api/posts/' + p.id + '/publish', { ...user, method: 'POST', body: { version: 1 } })).status, 400);
  assert.equal((await h.request('/api/posts/' + p.id + '/publish', { ...other, method: 'POST', body: { version: 1, confirmed: true } })).status, 404);
  assert.equal((await h.request('/api/posts/' + p.id + '/publish', { cookie: user.cookie, method: 'POST', body: { version: 1, confirmed: true } })).status, 403);
  const schedule = await h.request('/api/posts/' + p.id + '/schedule', { ...user, method: 'POST', body: { version: 1, confirmed: true, scheduledAt: new Date(Date.now() + 600000).toISOString() } });
  assert.equal(schedule.status, 200, await schedule.clone().text());
  assert.equal((await h.request('/api/posts/' + p.id + '/cancel-schedule', { ...user, method: 'POST', body: { version: 1 } })).status, 200);
  const published = await h.request('/api/posts/' + p.id + '/publish', { ...user, method: 'POST', body: { version: 1, confirmed: true } });
  assert.equal(published.status, 200, await published.clone().text());
  assert(h.remote.has('blogposts/' + p.slug + '/images/inline-20.png'));
  assert.equal(h.remote.get('blogposts/' + p.slug + '/article.json').sections.length, 100);
});
test('Agent confirmations are ordinary page controls, not browser-native dialogs', () => {
  const html = fs.readFileSync(new URL('../src/admin.html', import.meta.url), 'utf8');
  assert(!/\b(?:confirm|prompt)\s*\(/.test(html));
  for (const text of ['id="action-confirmation"', 'id="confirmation-accept"', 'id="confirmation-cancel"', 'Confirm publish', 'Confirm schedule', 'Confirm removal', "typedValue: selected.slug", "$('rights').checked"]) assert(html.includes(text), text);
  assert(html.includes('fitDraftImages(collect())'));
  assert.deepEqual(CONTENT_LIMITS, { sources: 100, sections: 100, inlineImages: 20, postBytes: 1450000 });
});
