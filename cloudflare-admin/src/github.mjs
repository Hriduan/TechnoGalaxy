import { fail, articleFiles } from './security.mjs';
export async function publishToGitHub(env, row, post, displayName, send = fetch) {
  if (!env.GITHUB_TOKEN) fail(503, 'The owner must configure the GitHub publishing secret.');
  const owner = env.GITHUB_OWNER, repo = env.GITHUB_REPO, branch = env.GITHUB_BRANCH || 'main';
  if (!/^[A-Za-z0-9_.-]+$/.test(owner || '') || !/^[A-Za-z0-9_.-]+$/.test(repo || '') || !/^[A-Za-z0-9_./-]+$/.test(branch)) fail(503, 'Invalid repository configuration.');
  const base = `https://api.github.com/repos/${owner}/${repo}`;
  async function api(route, method = 'GET', body, allowMissing = false) {
    const response = await send(base + route, {
      method, headers: { Authorization: `Bearer ${env.GITHUB_TOKEN}`, Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'TechnoGalaxy-Restricted-Publisher', 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined
    });
    if (allowMissing && response.status === 404) return null;
    if (!response.ok) {
      if (response.status === 409 || response.status === 422) fail(409, 'The repository changed while publishing. Wait for the current build to finish, then retry.');
      fail(502, `GitHub publishing failed (HTTP ${response.status}). The owner should check the token, repository and branch rules.`);
    }
    return response.json();
  }
  // Only a server-created UUID and immutable server-created namespace may generate paths.
  if (!/^admin-[a-z0-9-]+-[a-f0-9]{8}$/.test(row.slug) || !/^[a-f0-9-]{36}$/.test(row.id)) fail(403, 'Invalid publishing namespace.');
  const ref = await api('/git/ref/heads/' + branch.split('/').map(encodeURIComponent).join('/'));
  const parent = ref.object.sha;
  const head = await api('/git/commits/' + parent);
  const existing = await api(`/contents/blogposts/${row.slug}/article.json?ref=${parent}`, 'GET', undefined, true);
  let current = null;
  if (existing) {
    try {
      current = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(existing.content.replace(/\s/g, '')), c => c.charCodeAt(0))));
    } catch { fail(403, 'The destination is not an editable admin article.'); }
    if (current.publicationChannel !== 'restricted-admin' || current.adminOrigin?.postId !== row.id || current.adminOrigin?.ownerId !== row.owner_id) fail(403, 'You cannot modify this article.');
  } else if (row.published_at) {
    fail(409, 'The published article was moved or removed by the site owner. Contact the owner.');
  }
  const now = new Date().toISOString();
  const files = articleFiles({ ...row, published_at: current?.datePublished || null }, post, displayName, now);
  // Deliberately no generic path, deletion, repository browsing or workflow-dispatch API.
  const prefix = `blogposts/${row.slug}/`;
  for (const file of files) {
    if (!file.path.startsWith(prefix) || !/^(?:article\.json|images\/(?:cover|inline-[1-3])\.(?:jpg|png|webp))$/.test(file.path.slice(prefix.length))) fail(403, 'Disallowed file path.');
  }
  const tree = [];
  for (const file of files) {
    const blob = await api('/git/blobs', 'POST', { content: file.content, encoding: file.encoding });
    tree.push({ path: file.path, mode: '100644', type: 'blob', sha: blob.sha });
  }
  const nextTree = await api('/git/trees', 'POST', { base_tree: head.tree.sha, tree });
  const commit = await api('/git/commits', 'POST', {
    message: `Editorial desk: ${current ? 'update' : 'publish'} ${row.slug}`,
    tree: nextTree.sha, parents: [parent]
  });
  // Fast-forward only: a concurrent publisher cannot be overwritten.
  await api('/git/refs/heads/' + branch.split('/').map(encodeURIComponent).join('/'), 'PATCH', { sha: commit.sha, force: false });
  return { commit: commit.sha, publishedAt: current?.datePublished || now, url: `${env.SITE_ORIGIN}/blogposts/${row.slug}/` };
}
