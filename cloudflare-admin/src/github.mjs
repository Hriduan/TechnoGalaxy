import {isSharedOriginal} from './shared-originals.mjs';
import { fail, articleFiles } from './security.mjs';
export function githubClient(env, send = fetch) {
  if (!env.GITHUB_TOKEN) fail(503, 'The owner must configure the GitHub publishing secret.');
  const owner = env.GITHUB_OWNER, repo = env.GITHUB_REPO, branch = env.GITHUB_BRANCH || 'main';
  if (!/^[A-Za-z0-9_.-]+$/.test(owner || '') || !/^[A-Za-z0-9_.-]+$/.test(repo || '') || !/^[A-Za-z0-9_./-]+$/.test(branch)) fail(503, 'Invalid repository configuration.');
  return { branch, async api(route, method = 'GET', body, allowMissing = false) {
    const response = await send(`https://api.github.com/repos/${owner}/${repo}` + route, {
      method, headers: { Authorization: `Bearer ${env.GITHUB_TOKEN}`, Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'TechnoGalaxy-Editorial-Publisher', 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined
    });
    if (allowMissing && response.status === 404) return null;
    if (!response.ok) {
      if ([409, 422].includes(response.status)) fail(409, 'The repository changed while publishing. Wait for the current build to finish, then retry.');
      fail(502, `GitHub publishing failed (HTTP ${response.status}). The owner should check the token, repository and branch rules.`);
    }
    return response.json();
  } };
}
const safeSlug = slug => typeof slug === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) && slug.length <= 180;
const branchPath = branch => branch.split('/').map(encodeURIComponent).join('/');
export async function readArticle(env, slug, send = fetch) {
  if (!safeSlug(slug)) fail(400, 'Invalid article address.');
  const { api, branch } = githubClient(env, send);
  const file = await api(`/contents/blogposts/${slug}/article.json?ref=${encodeURIComponent(branch)}`, 'GET', undefined, true);
  if (!file) fail(404, 'This article is not in the repository.');
  const article = decode(file);
  if (article.redirectTo) fail(409, 'This article address redirects to its canonical article and cannot be edited.');
  if (article.slug !== slug || !Array.isArray(article.sections) || !Array.isArray(article.sources)) fail(400, 'This article is not in the supported article format.');
  return article;
}
function decode(file) {
  try {
    if (!file.content || file.size > 1500000) throw Error();
    return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(file.content.replace(/\s/g, '')), c => c.charCodeAt(0))));
  } catch { fail(400, 'This article cannot be loaded in the editor. It may be too large or invalid.'); }
}
export async function catalog(env, send = fetch) {
  const { api, branch } = githubClient(env, send);
  const tree = await api(`/git/trees/${encodeURIComponent(branch)}?recursive=1`);
  if (tree.truncated) fail(503, 'The repository catalog is too large for a complete listing. Contact the owner.');
  const items = tree.tree.filter(x => x.type === 'blob' && /^blogposts\/[a-z0-9]+(?:-[a-z0-9]+)*\/article\.json$/.test(x.path)).map(x => ({ slug: x.path.split('/')[1] }));
  // This optional public index is parsed as JSON, never executed.
  const index = await api(`/contents/assets/js/public-data.js?ref=${encodeURIComponent(branch)}`, 'GET', undefined, true);
  let publishedBundleSlugs;
  if (index?.content) {
    try { const text = new TextDecoder().decode(Uint8Array.from(atob(index.content.replace(/\s/g, '')), c => c.charCodeAt(0)));
      const titles = JSON.parse(text.replace(/^window\.TG_POSTS\s*=\s*/, '').replace(/;\s*$/, ''));
      if (Array.isArray(titles)) {
        const titleBySlug = new Map(titles.map(p => [p.bundleSlug || p.slug, p.title]));
        for (const item of items) item.title = titleBySlug.get(item.slug) || item.slug;
        if (titles.every(p => p && typeof p.bundleSlug === 'string')) publishedBundleSlugs = new Set(titles.map(p => p.bundleSlug));
      }
    } catch { /* Slugs remain a complete, usable list. */ }
  }
  return publishedBundleSlugs ? items.filter(item => publishedBundleSlugs.has(item.slug)) : items;
}
export async function publicArticleDates(env,send=fetch){
  const {api,branch}=githubClient(env,send);
  const file=await api(`/contents/assets/news-index.json?ref=${encodeURIComponent(branch)}`,'GET',undefined,true);
  if(!file?.content)return new Map();
  try{
    const rows=decode(file), map=new Map();
    for(const row of rows){
      const match=String(row.url||'').match(/\/blogposts\/([a-z0-9-]+)\/?$/);
      if(match&&safeSlug(match[1])&&Number.isFinite(Date.parse(row.dateModified)))map.set(match[1],row.dateModified);
    }
    return map;
  }catch{return new Map()}
}
export async function headOf(api, branch) {
  const ref = await api('/git/ref/heads/' + branchPath(branch)), parent = ref.object.sha;
  const head = await api('/git/commits/' + parent); return { parent, baseTree: head.tree.sha };
}
export async function commitTree(api, branch, parent, baseTree, tree, message) {
  const nextTree = await api('/git/trees', 'POST', { base_tree: baseTree, tree });
  const commit = await api('/git/commits', 'POST', { message, tree: nextTree.sha, parents: [parent] });
  await api('/git/refs/heads/' + branchPath(branch), 'PATCH', { sha: commit.sha, force: false });
  return commit.sha;
}
async function newsIndexTree(api,parent,origin,removedUrls,article=null) {
  const file=await api(`/contents/assets/news-index.json?ref=${encodeURIComponent(parent)}`,'GET',undefined,true);
  if(!file)fail(503,'The public news index is missing. Restore assets/news-index.json before publication.');
  const index=decode(file);if(!Array.isArray(index))fail(503,'The public news index is invalid.');
  const items=index.filter(p=>!removedUrls.includes(p.url));
  if(article)items.push({url:origin+'/blogposts/'+(article.publicSlug||article.slug)+'/',title:article.title,datePublished:article.datePublished,dateModified:article.dateModified});
  items.sort((a,b)=>Date.parse(b.datePublished)-Date.parse(a.datePublished)||a.url.localeCompare(b.url));
  const blob=await api('/git/blobs','POST',{content:JSON.stringify(items),encoding:'utf-8'});
  return {path:'assets/news-index.json',mode:'100644',type:'blob',sha:blob.sha};
}
export async function publishToGitHub(env, row, post, displayName, send = fetch, actor = { id: row.owner_id, role: 'editor' }) {
  const master = actor.role === 'master';
  if (!safeSlug(row.slug) || !/^[a-f0-9-]{36}$/.test(row.id)) fail(403, 'Invalid publishing namespace.');
  if (!master && !isSharedOriginal(row.slug) && (actor.id !== row.owner_id || row.source_json)) fail(403, 'You cannot modify this article.');
  const { api, branch } = githubClient(env, send), { parent, baseTree } = await headOf(api, branch);
  const file = await api(`/contents/blogposts/${row.slug}/article.json?ref=${parent}`, 'GET', undefined, true);
  const current = file ? decode(file) : null;
  if(current?.redirectTo)fail(409,'This article address redirects to its canonical article and cannot be edited.');
  if(current&&current.slug!==row.slug)fail(409,'Article namespace mismatch.');
  if (current && !master && !isSharedOriginal(row.slug) && (current.publicationChannel !== 'restricted-admin' || current.adminOrigin?.postId !== row.id || current.adminOrigin?.ownerId !== row.owner_id)) fail(403, 'You cannot modify this article.');
  if (!current && row.published_at) fail(409, 'The published article was moved or removed. Contact the master admin.');
  const resultUrl = `${env.SITE_ORIGIN}/blogposts/${row.public_slug || row.slug}/`;
  if (current?.deskRevision?.postId === row.id && current.deskRevision.version === row.version && (current.publicSlug || current.slug) === (row.public_slug || row.slug)) return { commit: parent, publishedAt: current.datePublished, modifiedAt: current.dateModified, url: resultUrl, alreadyPublished: true };
  const now = new Date().toISOString();
  const files = articleFiles({ ...row, published_at: current?.datePublished || null }, post, current?.author || displayName, now);
  const article=JSON.parse(files.find(f=>f.path.endsWith('/article.json')).content);
  const prefix = `blogposts/${row.slug}/`, tree = [];
  for (const file of files) {
    if (!file.path.startsWith(prefix) || !/^(?:article\.json|images\/(?:cover|inline-[1-9]|inline-1[0-9]|inline-20)\.(?:jpg|png|webp))$/.test(file.path.slice(prefix.length))) fail(403, 'Disallowed file path.');
    const blob = await api('/git/blobs', 'POST', { content: file.content, encoding: file.encoding });
    tree.push({ path: file.path, mode: '100644', type: 'blob', sha: blob.sha });
  }
  tree.push(await newsIndexTree(api,parent,env.SITE_ORIGIN,[resultUrl,...(current?[env.SITE_ORIGIN+'/blogposts/'+(current.publicSlug||current.slug)+'/']:[])],article));
  const commit = await commitTree(api, branch, parent, baseTree, tree, `Editorial desk: ${current ? 'update' : 'publish'} ${row.slug}`);
  return { commit, publishedAt: article.datePublished, modifiedAt: article.dateModified, url: resultUrl };
}
export async function deleteFromGitHub(env, row, actor, send = fetch) {
  const master = actor.role === 'master';
  if (!safeSlug(row.slug) || !/^[a-f0-9-]{36}$/.test(row.id)) fail(403, 'Invalid removal target.');
  if (!master && !isSharedOriginal(row.slug) && (actor.id !== row.owner_id || row.source_json)) fail(403, 'You can remove only your own desk-created posts.');
  const { api, branch } = githubClient(env, send), { parent, baseTree } = await headOf(api, branch);
  const existing = await api(`/contents/blogposts/${row.slug}/article.json?ref=${parent}`, 'GET', undefined, true);
  if (existing && !master && !isSharedOriginal(row.slug)) {
    const current = decode(existing);
    if (current.publicationChannel !== 'restricted-admin' || current.adminOrigin?.postId !== row.id || current.adminOrigin?.ownerId !== row.owner_id) fail(403, 'You cannot remove this article.');
  }
  const listing = await api(`/git/trees/${baseTree}?recursive=1`);
  if (listing.truncated) fail(503, 'Cannot safely remove a post from an incomplete repository listing.');
  const prefixes = [`blogposts/${row.slug}/`, `posts/${row.slug}/`];
  const targets = listing.tree.filter(x => x.type === 'blob' && prefixes.some(p => x.path.startsWith(p)));
  if (!targets.length) return { commit: null, removedFromRepository: false };
  // Delete only this article bundle and its old generated redirect, never code or other posts.
  const tree = targets.map(x => ({ path: x.path, mode: x.mode || '100644', type: 'blob', sha: null }));
  const current=existing?decode(existing):null;
  tree.push(await newsIndexTree(api,parent,env.SITE_ORIGIN,[env.SITE_ORIGIN+'/blogposts/'+(current?.publicSlug||row.public_slug||row.slug)+'/']));
  const commit = await commitTree(api, branch, parent, baseTree, tree, `Editorial desk: remove ${row.slug}`);
  return { commit, removedFromRepository: true };
}
