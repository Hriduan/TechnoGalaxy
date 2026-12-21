import test from 'node:test';
import assert from 'node:assert/strict';
import { catalog, readArticle } from '../src/github.mjs';

const encode = value => Buffer.from(typeof value === 'string' ? value : JSON.stringify(value)).toString('base64');
const env = { GITHUB_TOKEN: 'test-token', GITHUB_OWNER: 'Hriduan', GITHUB_REPO: 'TechnoGalaxy', GITHUB_BRANCH: 'main' };

test('redirected article bundles stay out of the editor catalog and cannot be reopened', async () => {
  const publicIndex = 'window.TG_POSTS=' + JSON.stringify([
    { slug: 'active-route', bundleSlug: 'active-bundle', title: 'Active article' },
    { slug: 'clean-route', bundleSlug: 'renamed-bundle', title: 'Renamed article' }
  ]) + ';';
  const redirect = { slug: 'redirected-bundle', redirectTo: 'active-bundle' };
  const send = async url => {
    const request = new URL(url);
    if (request.pathname === '/repos/Hriduan/TechnoGalaxy/git/trees/main') return Response.json({
      tree: ['active-bundle', 'renamed-bundle', 'redirected-bundle'].map(slug => ({ type: 'blob', path: `blogposts/${slug}/article.json` }))
    });
    if (request.pathname === '/repos/Hriduan/TechnoGalaxy/contents/assets/js/public-data.js') return Response.json({ content: encode(publicIndex) });
    if (request.pathname === '/repos/Hriduan/TechnoGalaxy/contents/blogposts/redirected-bundle/article.json') return Response.json({ content: encode(redirect), size: JSON.stringify(redirect).length });
    throw new Error('Unexpected GitHub request: ' + request.pathname);
  };

  assert.deepEqual(await catalog(env, send), [
    { slug: 'active-bundle', title: 'Active article' },
    { slug: 'renamed-bundle', title: 'Renamed article' }
  ]);
  await assert.rejects(readArticle(env, 'redirected-bundle', send), error => error.status === 409 && /redirects to its canonical article/.test(error.message));
});
