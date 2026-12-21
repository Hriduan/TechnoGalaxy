import {ORIGINAL_SLUGS,isSharedOriginal} from './shared-originals.mjs';
import {serveNewsSitemap,topicsRedirect,reconcileNewsCatalog} from './discovery.mjs';
import {adPolicy,setAdPolicy,rememberNews} from './runtime-control.mjs';
import {authorView,saveAuthor} from './author.mjs';
import {registry, accountView, saveAccount, permissions, can, requirePermission, credentialVersion} from './accounts.mjs';
import { contactView, saveContact } from './contact.mjs';
import page from './admin.html';
import { policy, isTarget, reviewer as canReview, validApproval, needsApproval, requestApproval, controlView, setPolicy, reviewRows, audit } from './approvals.mjs';
import { cleanSlug, safeAddress, categories, addCategory, offersApi, reorderOffers, publicOffers, offersStorage, OFFERS_RELEASE, traffic } from './features.mjs';
import { PREFIX, CATEGORIES, HttpError, fail, equal, random, sha256, passwordHash, validatePost, imageOptions, editableArticle, assertPublishable } from './security.mjs';
import { publishToGitHub, readArticle, catalog, deleteFromGitHub, publicArticleDates } from './github.mjs';
const COOKIE = '__Secure-tg_editor';
const ENTRY_COOKIE = '__Secure-tg_entry';
const TTL = 8 * 60 * 60;
const MAX_BODY = 1500000;
const json = (value, status = 200, headers = {}) => new Response(JSON.stringify(value), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...headers } });
async function body(request, max = MAX_BODY) {
  if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json')) fail(415, 'Use JSON requests.');
  if (Number(request.headers.get('content-length')) > max) fail(413, 'Request too large.');
  if (!request.body) fail(400, 'A request body is required.');
  const reader = request.body.getReader(), chunks = []; let size = 0;
  while (true) { const { value, done } = await reader.read(); if (done) break; size += value.byteLength; if (size > max) { await reader.cancel(); fail(413, 'Request too large.'); } chunks.push(value); }
  const data = new Uint8Array(size); let offset = 0; for (const chunk of chunks) { data.set(chunk, offset); offset += chunk.byteLength; }
  try { return JSON.parse(new TextDecoder().decode(data)); } catch { fail(400, 'Invalid JSON.'); }
}
function configuredAccounts(env) {
  let values; try { values = JSON.parse(env.ADMIN_USERS_JSON || '[]'); } catch { fail(503, 'Admin accounts are not configured.'); }
  if (env.APPROVAL_ADMIN_JSON) {
    let extra; try { extra = JSON.parse(env.APPROVAL_ADMIN_JSON); } catch { fail(503, 'Invalid approval account configuration.'); }
    if (!extra || extra.role !== 'reviewer' || extra.username !== 'mizan_fawmin') fail(503, 'Invalid approval account role.');
    if (!Array.isArray(values)) fail(503, 'Invalid existing accounts.');
    values = [...values, extra];
  }
  if (!Array.isArray(values) || !values.length || values.length > 50 || values.some(u => !/^[a-zA-Z0-9_-]{3,50}$/.test(u.id || '') || !/^[a-zA-Z0-9_.-]{3,60}$/.test(u.username || '') || !/^[a-f0-9]{64}$/.test(u.passwordHash || '') || !/^[a-f0-9]{32,64}$/.test(u.salt || '') || typeof u.displayName !== 'string' || u.displayName.length < 2 || u.displayName.length > 100) || new Set(values.map(u => u.id)).size !== values.length || new Set(values.map(u => u.username)).size !== values.length) fail(503, 'The owner must configure valid editor accounts.');
  if (values.some(u => u.role && !['editor', 'master', 'reviewer'].includes(u.role))) fail(503, 'Invalid account roles.');
  return values.map(u => ({ ...u, role: u.role || 'editor' }));
}
async function accounts(env){return (await registry(env,configuredAccounts(env))).users.filter(u=>!u.deleted&&u.enabled!==false);}
const cookie = (token, age) => `${COOKIE}=${token}; Path=${PREFIX}/; HttpOnly; Secure; SameSite=Strict; Max-Age=${age}`;
async function authenticate(request, env, users) {
  const token = request.headers.get('cookie')?.split(';').map(x => x.trim()).find(x => x.startsWith(COOKIE + '='))?.slice(COOKIE.length + 1);
  if (!token || !/^[a-f0-9]{64}$/.test(token)) fail(401, 'Please sign in.');
  const tokenHash = await sha256(token);
  const session = await env.DB.prepare('SELECT * FROM sessions WHERE token_hash = ? AND expires_at > ?').bind(tokenHash, Date.now()).first();
  const user = session && users.find(u => u.id === session.owner_id);
  if (!user || !equal(session.credential_version, await credentialVersion(user))) fail(401, 'Your session expired. Please sign in again.');
  return { user, session, tokenHash };
}
function requireMaster(user) { if (user.role !== 'master') fail(403, 'Only the master admin can do this.'); }
async function ownPost(env, id, user) {
  if (!/^[a-f0-9-]{36}$/.test(id)) fail(404, 'Post not found.');
  const statement = env.DB.prepare('SELECT * FROM posts WHERE id = ? AND deleted_at IS NULL').bind(id);
  const row = await statement.first();
  if (!row || user.role!=='master' && row.owner_id!==user.id && !isSharedOriginal(row.slug)) fail(404, 'Post not found.');
  return row;
}
function unlocked(row) {
  if (['scheduled', 'processing'].includes(row.schedule_state)) fail(409, 'Cancel this post’s schedule before editing or publishing it now.');
}
const postView = row => ({ id: row.id, slug: row.slug, publicSlug: row.public_slug || row.slug, ownerId: row.owner_id, version: row.version,
  publishedAt: row.published_at, modifiedAt: row.published_modified_at || (row.source_json ? JSON.parse(row.source_json).dateModified : null) || null, imageLimit: imageOptions(row).imageLimit,
  scheduledAt: row.scheduled_at, scheduleState: row.schedule_state, scheduleError: row.schedule_error,
  reviewToken: row.review_token, reviewState: row.review_state, reviewVersion: row.review_version, reviewAction: row.review_action, reviewNote: row.review_note,
  post: JSON.parse(row.body) });
async function lockPost(env, row, reviewToken=null) {
  const lock = Date.now() + 120000;
  const changed = await env.DB.prepare('UPDATE posts SET lock_until = ? WHERE id = ? AND version = ? AND lock_until < ? AND deleted_at IS NULL AND (? IS NULL OR review_token = ?)')
    .bind(lock, row.id, row.version, Date.now(),reviewToken,reviewToken).run();
  if (!changed.meta.changes) fail(409, 'The post is busy or has changed. Reload and try again.');
  return lock;
}
async function release(env, row, lock) { await env.DB.prepare('UPDATE posts SET lock_until = 0 WHERE id = ? AND lock_until = ?').bind(row.id, lock).run(); }
async function validated(env, post, options = {}) { return validatePost(post, { ...options, categories: await categories(env) }); }
async function allocateSlug(env, title, githubFetch, ownId = null) {
  const base = cleanSlug(title), items = env.GITHUB_TOKEN ? await catalog(env, githubFetch) : [];
  for (let n = 1; n <= 1000; n++) {
    const slug = n === 1 ? base : base + '-' + n;
    const existing = await env.DB.prepare('SELECT id FROM posts WHERE (slug = ? OR public_slug = ?) AND id != ?').bind(slug, slug, ownId || '').first();
    if (!existing && !items.some(x => x.slug === slug)) return slug;
  }
  fail(409, 'Choose a more distinctive article title or address.');
}
async function publishRow(env, row, actor, users, githubFetch) {
  users=await accounts(env);actor=users.find(u=>u.id===actor.id);requirePermission(actor,'publishArticles');if(actor.role!=='master')requirePermission(users.find(u=>u.id===row.owner_id),'publishArticles');
  if (await needsApproval(env, row, users)) fail(409, 'This exact article revision requires approval before publication.');
  // Only an authenticated, version-bound reviewer decision can delegate publication of Muse content.
  let publishingActor = actor;
  if (actor.role === 'reviewer' && actor.id !== row.owner_id) {
    const p = await policy(env);
    if (!isTarget(row,users) || !validApproval(row,p,users)) fail(403,'Review permission is missing.');
    publishingActor = users.find(u=>u.id===row.owner_id);
  }
  if (!row.published_at && /^admin-[a-z0-9-]+-[a-f0-9]{8}$/.test(row.slug) && (!row.public_slug || row.public_slug === row.slug)) {
    const target = await allocateSlug(env, JSON.parse(row.body).title, githubFetch, row.id);
    const changed = await env.DB.prepare('UPDATE posts SET public_slug = ? WHERE id = ? AND version = ? AND (public_slug IS NULL OR public_slug = slug) AND deleted_at IS NULL').bind(target,row.id,row.version).run();
    if (!changed.meta.changes) fail(409,'The article address changed during publication. Reload and retry.');
    row = {...row, public_slug:target};
  }
  const author = users.find(u => u.id === row.owner_id)?.displayName || actor.displayName;
  const result=await publishToGitHub(env, row, assertPublishable(await validated(env, JSON.parse(row.body), imageOptions(row))), author, githubFetch, publishingActor);
  await rememberNews(env,{url:result.url,title:row.title,datePublished:result.publishedAt});
  return result;
}
function deskPage() {
    const nonce = random();
    return new Response(page.replaceAll('__NONCE__', nonce), { headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Security-Policy': `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'nonce-${nonce}'; img-src data: blob: https://technogalaxy.tech; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-src 'self'; frame-ancestors 'none'; object-src 'none'`
    } });
}
function schedulerAllowed(row, actor, users) { const owner=users.find(u=>u.id===row.owner_id);return actor?.role==='master'||can(actor,'scheduleArticles')&&can(actor,'publishArticles')&&can(owner,'scheduleArticles')&&can(owner,'publishArticles')&& (actor.role === 'master' || actor.id === row.owner_id || (canReview(actor) && isTarget(row,users))); }
async function route(request, env, githubFetch) {
  const url = new URL(request.url), pathname = url.pathname;
  if(pathname==='/news-sitemap.xml')return serveNewsSitemap(request,env,githubFetch);
  if(pathname==='/api/ad-policy'||pathname==='/api/ad-policy/'){
    const host=new URL(env.SITE_ORIGIN).hostname;
    if(request.method!=='GET'||url.protocol!=='https:'||![host,'www.'+host].includes(url.hostname)||url.port)fail(404,'Not found.');
    return json(await adPolicy(env),200,{'Cache-Control':'no-store','CDN-Cache-Control':'no-store','Access-Control-Allow-Origin':env.SITE_ORIGIN});
  }
  if(pathname==='/topics'||pathname==='/topics/')return topicsRedirect(request,env.SITE_ORIGIN);
  if (pathname === '/api/correction-contact') {
    const host = new URL(env.SITE_ORIGIN).hostname;
    if (request.method !== 'GET' || url.protocol !== 'https:' || ![host, 'www.' + host].includes(url.hostname) || url.port) fail(404, 'Not found.');
    return json(await contactView(env,true));
  }
  if (pathname === '/api/student-offers' || pathname === '/api/student-offers/') {
    const host = new URL(env.SITE_ORIGIN).hostname;
    if (request.method !== 'GET' || url.protocol !== 'https:' || ![host, 'www.' + host].includes(url.hostname) || url.port) fail(404, 'Not found.');
    return json(await publicOffers(env));
  }
  const root = pathname === PREFIX || pathname === PREFIX + '/';
  if (!root && !pathname.startsWith(PREFIX + '/')) fail(404, 'Not found.');
  // The account-level workers.dev subdomain may exist, but never serves this desk.
  if (url.origin !== env.SITE_ORIGIN) {
    const canonical = new URL(env.SITE_ORIGIN);
    if (request.method === 'GET' && url.protocol === 'https:' && url.hostname === 'www.' + canonical.hostname && !url.port)
      return new Response(null, { status: 308, headers: { Location: canonical.origin + pathname + url.search } });
    fail(404, 'Not found.');
  }
  // Fail closed until the owner privately provisions an unpredictable invitation key.
  const entryHash = env.ENTRY_KEY_HASH;
  if (!/^[a-f0-9]{64}$/.test(entryHash || '')) fail(404, 'Not found.');
  if (root && request.method === 'GET' && url.searchParams.has('invite')) {
    const invite = url.searchParams.get('invite');
    if (!/^[a-f0-9]{64}$/.test(invite || '') || !equal(await sha256(invite), entryHash)) fail(404, 'Not found.');
    return new Response(null, { status: 303, headers: {
      Location: PREFIX + '/',
      // Lax permits the clean-path GET after following an owner-shared link from another site.
      // This is not the login session; authenticated writes still require Strict session + Origin + CSRF.
      'Set-Cookie': `${ENTRY_COOKIE}=${invite}; Path=${PREFIX}/; HttpOnly; Secure; SameSite=Lax; Max-Age=${TTL}`
    } });
  }
  const entry = request.headers.get('cookie')?.split(';').map(x => x.trim()).find(x => x.startsWith(ENTRY_COOKIE + '='))?.slice(ENTRY_COOKIE.length + 1);
  if (!/^[a-f0-9]{64}$/.test(entry || '') || !equal(await sha256(entry), entryHash)) fail(404, 'Not found.');
  if (pathname === PREFIX && request.method === 'GET') return new Response(null, { status: 308, headers: { Location: PREFIX + '/' } });
  if (!env.DB) fail(503, 'The owner must configure the private database.');
  if (request.method !== 'GET') {
    if (request.method !== 'POST') fail(405, 'Method not allowed.');
    if (request.headers.get('origin') !== env.SITE_ORIGIN) fail(403, 'Requests must originate from this website.');
  }
  if (request.method === 'GET' && pathname === PREFIX + '/') {
    return deskPage();
  }
  const users = await accounts(env);
  if (pathname === PREFIX + '/api/login' && request.method === 'POST') {
    const input = await body(request, 2048);
    if (typeof input.username !== 'string' || typeof input.password !== 'string' || input.username.length > 80 || input.password.length > 256) fail(400, 'Enter a valid username and password.');
    const now = Date.now(), ip = request.headers.get('CF-Connecting-IP') || 'unknown';
    const keys = ['ip:' + await sha256(ip), 'account:' + await sha256(input.username.toLowerCase())];
    for (let i = 0; i < keys.length; i++) {
      const counter = await env.DB.prepare(`INSERT INTO login_limits (key, attempts, expires_at) VALUES (?, 1, ?)
        ON CONFLICT(key) DO UPDATE SET attempts = CASE WHEN expires_at < ? THEN 1 ELSE attempts + 1 END,
        expires_at = CASE WHEN expires_at < ? THEN excluded.expires_at ELSE expires_at END RETURNING attempts`).bind(keys[i], now + 900000, now, now).first();
      if (counter.attempts > (i === 0 ? 8 : 30)) return json({ error: 'Too many sign-in attempts. Try again in 15 minutes.' }, 429, { 'Retry-After': '900' });
    }
    const user = users.find(u => equal(u.username, input.username));
    const expected = user?.passwordHash || '0'.repeat(64), salt = user?.salt || '0'.repeat(32);
    const valid = equal(await passwordHash(input.password, salt), expected);
    if (!user || !valid) fail(401, 'Incorrect username or password.');
    const token = random(), csrf = random();
    await env.DB.prepare('INSERT INTO sessions (token_hash, owner_id, credential_version, csrf, expires_at) VALUES (?, ?, ?, ?, ?)')
      .bind(await sha256(token), user.id, await credentialVersion(user), csrf, now + TTL * 1000).run();
    return json({ ok: true }, 200, { 'Set-Cookie': cookie(token, TTL) });
  }
  const { user, session, tokenHash } = await authenticate(request, env, users);
  if (request.method === 'POST' && !equal(request.headers.get('x-csrf-token'), session.csrf)) fail(403, 'Security token expired. Reload the editor.');
  if (request.method === 'GET' && pathname === PREFIX + '/admin-control') { requireMaster(user); return deskPage(); }
  if (request.method === 'GET' && pathname === PREFIX + '/reviews') { if (!canReview(user)) fail(403,'Review access required.'); return deskPage(); }
  if (request.method === 'GET' && [PREFIX + '/published',PREFIX + '/scheduled'].includes(pathname)) return deskPage();
  if (pathname === PREFIX + '/api/me' && request.method === 'GET') {
    const p=await policy(env);
    return json({ username:user.username, displayName:user.displayName, role:user.role, permissions:permissions(user), csrf:session.csrf, categories:await categories(env), approval:{enabled:p.enabled, required:p.enabled&&user.approvalTarget===true, canReview:canReview(user)} });
  }
  if(pathname===PREFIX+'/api/author'){requireMaster(user);if(request.method==='GET')return json(await authorView(env,githubFetch));if(request.method==='POST')return json(await saveAuthor(env,await body(request,17*1024*1024),githubFetch));fail(405,'Method not allowed.');}
  if (pathname === PREFIX + '/api/accounts') {
    requireMaster(user);
    if(request.method==='GET')return json(await accountView(env,configuredAccounts(env)));
    return json(await saveAccount(env,configuredAccounts(env),user,await body(request,16384)));
  }
  if (pathname === PREFIX + '/api/correction-contact') {
    requireMaster(user);
    if(request.method==='GET')return json(await contactView(env));
    if(request.method==='POST')return json(await saveContact(env,await body(request,8192),user));
  }
  if (pathname === PREFIX + '/api/admin-control') {
    requireMaster(user);
    if(request.method==='GET')return json(await controlView(env,users));
    if(request.method==='POST')return json(await setPolicy(env,await body(request,2048),user,users));
  }
  if(pathname===PREFIX+'/api/ad-policy'){
    requireMaster(user);
    if(request.method==='GET')return json(await adPolicy(env));
    if(request.method==='POST')return json(await setAdPolicy(env,await body(request,2048),user));
    fail(405,'Method not allowed.');
  }
  if (pathname === PREFIX + '/api/reviews' && request.method==='GET') return json(await reviewRows(env,user,users));
  const reviewMatch=pathname.match(/^\/muser_faw\/api\/reviews\/([a-f0-9-]{36})(?:\/(approve|reject))?$/);
  if(reviewMatch){
    const row=await reviewRows(env,user,users,reviewMatch[1]);
    if(request.method==='GET'&&!reviewMatch[2])return json(postView(row));
    if(request.method==='POST'&&reviewMatch[2]){
      const input=await body(request,4096), p=await policy(env);
      if(reviewMatch[2]==='approve'){requirePermission(user,'publishArticles');if(row.review_action==='schedule')requirePermission(user,'scheduleArticles');}
      if(!p.enabled)fail(409,'Approval is switched off. No review action is needed; the author can explicitly publish or schedule again.');
      if(row.owner_id===user.id)fail(403,'You cannot approve your own submission.');
      if(input.confirmed!==true||input.reviewToken!==row.review_token||input.version!==row.version||row.review_version!==row.version||row.review_state!=='pending')fail(409,'This submission changed or was already reviewed. Reload it.');
      if(row.review_epoch!==p.revision)fail(409,'Approval settings changed. Ask the author to resubmit.');
      const lock=await lockPost(env,row,row.review_token);
      try {
        const currentPolicy=await policy(env);if(!currentPolicy.enabled||currentPolicy.revision!==row.review_epoch)fail(409,'Approval settings changed. Reload.');
        if(reviewMatch[2]==='reject'){
          if(typeof input.note!=='string'||input.note.trim().length<5||input.note.trim().length>1000)fail(400,'Explain the requested changes in 5–1000 characters.');
          await env.DB.prepare(`UPDATE posts SET review_state='changes_requested',review_note=?,reviewed_by=?,reviewed_at=?,next_attempt_at=NULL
           WHERE id=? AND version=? AND lock_until=?`).bind(input.note.trim(),user.id,new Date().toISOString(),row.id,row.version,lock).run();
          await audit(env,'changes_requested',user,row);
          return json({message:'Changes requested. No article was published. The requested schedule is retained but held.'});
        }
        assertPublishable(await validated(env,JSON.parse(row.body),imageOptions(row)));
        if(row.review_action==='schedule'&&(!Number.isFinite(row.scheduled_at)||row.scheduled_at<Date.now()+60000))fail(409,'The requested time has passed or is too close. Ask the author to submit a new future time or explicitly request publication now.');
        const reviewedAt=new Date().toISOString();
        await env.DB.prepare(`UPDATE posts SET review_state='approved',reviewed_by=?,reviewed_at=?,review_note=NULL WHERE id=? AND version=? AND lock_until=?`).bind(user.id,reviewedAt,row.id,row.version,lock).run();
        const approved={...row,review_state:'approved',reviewed_by:user.id,reviewed_at:reviewedAt};
        try {
          if(row.review_action==='schedule'){
            await env.DB.prepare(`UPDATE posts SET schedule_state='scheduled',next_attempt_at=scheduled_at,schedule_version=version,schedule_actor_id=?,schedule_error=NULL,schedule_attempts=0 WHERE id=? AND lock_until=?`).bind(user.id,row.id,lock).run();
            await audit(env,'schedule_approved',user,row);
            return json({scheduledAt:row.scheduled_at,message:'Approved. The unchanged requested time is now scheduled.'});
          }
          const result=await publishRow(env,approved,user,users,githubFetch);
          await env.DB.prepare(`UPDATE posts SET published_at=?,published_modified_at=?,commit_sha=?,published_version=version,schedule_state='none',scheduled_at=NULL,next_attempt_at=NULL,schedule_error=NULL WHERE id=? AND lock_until=?`).bind(result.publishedAt,result.modifiedAt,result.commit,row.id,lock).run();
          await audit(env,'publication_approved',user,row);
          return json({...result,message:'Approved and committed to GitHub. The article goes live after deployment succeeds.'});
        } catch(error){
          await env.DB.prepare(`UPDATE posts SET review_state='pending',reviewed_by=NULL,reviewed_at=NULL WHERE id=? AND version=? AND lock_until=?`).bind(row.id,row.version,lock).run();throw error;
        }
      } finally { await release(env,row,lock); }
    }
  }
  if (pathname === PREFIX + '/api/categories' && request.method === 'POST') {requirePermission(user,'addCategories');return json(await addCategory(env, await body(request, 4096), user, githubFetch), 201);}
  if (pathname === PREFIX + '/api/traffic' && request.method === 'GET') { requireMaster(user); return json(await traffic(env)); }
  if(pathname === PREFIX + '/api/offers/health' && request.method === 'GET'){requirePermission(user,'manageOffers');return json(await offersStorage(env));}
  if(pathname===PREFIX+'/api/offers/order'){
    requirePermission(user,'manageOffers');
    if(request.method!=='POST')fail(405,'Method not allowed.');
    return json(await reorderOffers(env,user,await body(request,12000)));
  }
  const offerMatch = pathname.match(/^\/muser_faw\/api\/offers(?:\/([a-f0-9-]{36})(?:\/(delete|unpublish))?)?$/);
  if (offerMatch) {
    requirePermission(user,'manageOffers');
    if (request.method === 'GET' && !offerMatch[1]) return json(await offersApi(env, user, null, 'list'));
    if (request.method === 'POST') return json(await offersApi(env, user, offerMatch[1], offerMatch[2] || 'save', await body(request, 12000)));
    fail(405, 'Method not allowed.');
  }
  if (pathname === PREFIX + '/api/logout' && request.method === 'POST') {
    await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(tokenHash).run();
    return json({ ok: true }, 200, { 'Set-Cookie': cookie('', 0) });
  }
  if (pathname === PREFIX + '/api/catalog' && request.method === 'GET') {
    const allItems = env.GITHUB_TOKEN ? await catalog(env, githubFetch) : [];
    const items=user.role==='master'?allItems:allItems.filter(x=>isSharedOriginal(x.slug));
    const managed = await env.DB.prepare('SELECT slug FROM posts WHERE deleted_at IS NULL').all();
    const known = new Set(managed.results.map(x => x.slug));
    return json({ posts: items.filter(x => !known.has(x.slug)) });
  }
  if (pathname === PREFIX + '/api/import' && request.method === 'POST') {
    requirePermission(user,'editArticles'); const input = await body(request, 2048);
    if(user.role!=='master'&&!isSharedOriginal(input.slug))fail(403,'Only the shared original library and your own articles are available.');
    const article = await readArticle(env, input.slug, githubFetch);
    const existing = await env.DB.prepare('SELECT * FROM posts WHERE slug = ?').bind(article.slug).first();
    if (existing && !existing.deleted_at) return json({ id: existing.id });
    if (existing?.lock_until > Date.now()) fail(409, 'The post is busy. Try again shortly.');
    const paths = [article.image, article.thumbnail, ...(article.images || []).flatMap(i => [i.src, i.mobileSrc, i.darkSrc].filter(Boolean))];
    if (paths.some(p => typeof p !== 'string' || !p.startsWith(`blogposts/${article.slug}/images/`) || p.includes('..'))) fail(400, 'Unsupported image paths in this article.');
    const source = JSON.stringify(article), id = existing?.id || crypto.randomUUID();
    const row = { source_json: source }, post = await validated(env, editableArticle(article), imageOptions(row));
    const now = new Date().toISOString();
    if (existing) {
      await env.DB.prepare(`UPDATE posts SET body = ?, source_json = ?, title = ?, published_at = ?, published_modified_at = ?, deleted_at = NULL,
        version = version + 1, published_version = version + 1, updated_at = ?, lock_until = 0, schedule_state = 'none' WHERE id = ?`)
        .bind(JSON.stringify(post), source, post.title, article.datePublished, article.dateModified, now, id).run();
    } else {
      await env.DB.prepare('INSERT INTO posts (id, owner_id, slug, body, source_json, title, created_at, updated_at, published_at, published_modified_at, published_version) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)')
        .bind(id, user.id, article.slug, JSON.stringify(post), source, post.title, now, now, article.datePublished, article.dateModified).run();
    }
    if (article.publicSlug && safeAddress(article.publicSlug)) await env.DB.prepare('UPDATE posts SET public_slug = ? WHERE id = ?').bind(article.publicSlug, id).run();
    return json({ id }, 201);
  }
  if (pathname === PREFIX + '/api/posts' && request.method === 'GET') {
    const offset = Number(url.searchParams.get('offset') || 0);
    if (!Number.isInteger(offset) || offset < 0 || offset > 100000) fail(400, 'Invalid list offset.');
    const fields = `id, owner_id, slug, public_slug, title, version, created_at, updated_at, published_at, COALESCE(published_modified_at, json_extract(source_json, '$.dateModified')) AS published_modified_at, published_version, commit_sha, scheduled_at, schedule_state, schedule_error, review_state, review_note`;
    const result = user.role === 'master'
      ? await env.DB.prepare(`SELECT ${fields} FROM posts WHERE deleted_at IS NULL ORDER BY COALESCE(published_at, updated_at) DESC, id LIMIT 101 OFFSET ?`).bind(offset).all()
      : await env.DB.prepare(`SELECT ${fields} FROM posts WHERE (owner_id = ? OR slug IN (${ORIGINAL_SLUGS.map(()=>'?').join(',')})) AND deleted_at IS NULL ORDER BY COALESCE(published_at, updated_at) DESC, id LIMIT 101 OFFSET ?`).bind(user.id,...ORIGINAL_SLUGS, offset).all();
    // The public index and public pages are built from the same article JSON. Always prefer that
    // dateModified over a draft timestamp or an older imported source_json snapshot.
    if(env.GITHUB_TOKEN){
      const dates=await publicArticleDates(env,githubFetch),writes=[];
      for(const item of result.results.slice(0,100))if(item.published_at){
        const truth=dates.get(item.public_slug||item.slug)||dates.get(item.slug);
        if(truth&&truth!==item.published_modified_at){
          item.published_modified_at=truth;
          writes.push(env.DB.prepare('UPDATE posts SET published_modified_at=? WHERE id=?').bind(truth,item.id));
        }
      }
      if(writes.length)await env.DB.batch(writes);
    }
    return json({ posts: result.results.slice(0, 100), nextOffset: result.results.length > 100 ? offset + 100 : null });
  }
  if (pathname === PREFIX + '/api/posts' && request.method === 'POST') {
    requirePermission(user,'editArticles');
    const input = await body(request), post = await validated(env, input.post);
    const total = await env.DB.prepare('SELECT COUNT(*) AS total FROM posts WHERE owner_id = ? AND deleted_at IS NULL').bind(user.id).first();
    if (total.total >= (user.role === 'master' ? 2000 : 200)) fail(400, 'Your account has reached its stored-post limit. Contact the site owner.');
    const id = crypto.randomUUID(), slug = await allocateSlug(env, post.title, githubFetch), now = new Date().toISOString();
    await env.DB.prepare('INSERT INTO posts (id, owner_id, slug, public_slug, title, body, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').bind(id, user.id, slug, slug, post.title, JSON.stringify(post), now, now).run();
    return json({ id, slug, publicSlug: slug, version: 1 }, 201);
  }
  const match = pathname.match(/^\/muser_faw\/api\/posts\/([a-f0-9-]{36})(?:\/(publish|schedule|cancel-schedule|delete|address))?$/);
  if (match) {
    const row = await ownPost(env, match[1], user), operation = match[2];
    if (request.method === 'GET' && !operation) return json(postView(row));
    if (request.method === 'POST') {
      const input = await body(request);
      requirePermission(user,({publish:'publishArticles',schedule:'scheduleArticles','cancel-schedule':'scheduleArticles',delete:'removeArticles',address:'editArticles'})[operation]||'editArticles');
      if(operation==='schedule')requirePermission(user,'publishArticles');
      if (!Number.isInteger(input.version) || input.version !== row.version) fail(409, 'This post changed in another tab. Reload it before saving.');
      if (operation === 'address') {
        if (input.confirmed !== true) fail(400, 'Confirm improving this article address.');
        if (!/^admin-[a-z0-9-]+-[a-f0-9]{8}$/.test(row.slug) || (row.public_slug && row.public_slug !== row.slug)) fail(409, 'This article already has its permanent clean address.');
        if (row.schedule_state === 'processing') fail(409, 'Publication is running. Wait and reload.');
        const requested = input.slug || JSON.parse(row.body).title;
        if (input.slug && (!safeAddress(input.slug) || cleanSlug(input.slug) !== input.slug)) fail(400, 'Use lowercase words separated by hyphens, at most 90 characters.');
        const target = await allocateSlug(env, requested, githubFetch, row.id);
        const changed = await env.DB.prepare(`UPDATE posts SET public_slug = ?, version = version + 1, review_state='none',review_version=NULL,reviewed_by=NULL,
          schedule_version = CASE WHEN schedule_state = 'scheduled' THEN version + 1 ELSE schedule_version END
          WHERE id = ? AND version = ? AND lock_until < ? AND schedule_state != 'processing' AND deleted_at IS NULL`).bind(target,row.id,row.version,Date.now()).run();
        if (!changed.meta.changes) fail(409, 'The post changed or publication started. Reload.');
        return json({ id:row.id,slug:row.slug,publicSlug:target,version:row.version+1,message:'Clean address reserved. Republish this article, or let its existing schedule publish it, to activate the new URL and old-link redirect.' });
      }
      if (operation === 'cancel-schedule') {
        const result = await env.DB.prepare(`UPDATE posts SET schedule_state = 'cancelled', scheduled_at = NULL, next_attempt_at = NULL,
          schedule_version = NULL, schedule_actor_id = NULL, schedule_error = NULL, review_state='none',review_version=NULL,review_action=NULL,reviewed_by=NULL WHERE id = ? AND version = ? AND lock_until < ? AND deleted_at IS NULL`)
          .bind(row.id, row.version, Date.now()).run();
        if (!result.meta.changes) fail(409, 'Publication is already running. Wait, then reload.');
        return json({ ok: true });
      }
      if (!operation) {
        if (row.schedule_state === 'processing') fail(409, 'Publication is already running. Wait and reload.');
        if (['scheduled','awaiting_approval'].includes(row.schedule_state) && input.confirmed !== true) fail(400, 'Confirm that these edits should replace the scheduled draft.');
        if (['scheduled','awaiting_approval'].includes(row.schedule_state)) {
          const actor = users.find(u => u.id === row.schedule_actor_id);
          if (!schedulerAllowed(row,actor,users)) fail(403, 'The scheduling account no longer has permission. The master admin must review this schedule.');
        }
        const post = await validated(env, input.post, imageOptions(row));
        const heldSchedule=['scheduled','awaiting_approval'].includes(row.schedule_state);
        if (heldSchedule) assertPublishable(post);
        const shared=isSharedOriginal(row.slug), nextOwner=shared?user.id:row.owner_id;
        if(shared&&row.owner_id!==user.id&&heldSchedule)fail(409,'Cancel the shared article schedule before taking over its edits.');
        const p=await policy(env), hold=p.enabled&&isTarget({...row,owner_id:nextOwner},users)&&heldSchedule;
        const result = await env.DB.prepare(`UPDATE posts SET body = ?, title = ?, version = version + 1, updated_at = ?, owner_id = ?,
          schedule_version = CASE WHEN schedule_state IN ('scheduled','awaiting_approval') THEN version + 1 ELSE schedule_version END,
          schedule_state = CASE WHEN ? THEN 'awaiting_approval' WHEN schedule_state IN ('scheduled','awaiting_approval') THEN 'scheduled' ELSE 'none' END, schedule_error = NULL,
          review_token=lower(hex(randomblob(16))),review_state=CASE WHEN ? THEN 'pending' ELSE 'none' END,review_version=CASE WHEN ? THEN version+1 ELSE NULL END,
          review_action=CASE WHEN ? THEN 'schedule' ELSE NULL END,review_epoch=?,review_requested_at=?,review_requested_by=?,reviewed_by=NULL,reviewed_at=NULL,review_note=NULL,
          next_attempt_at=CASE WHEN ? THEN NULL WHEN schedule_state IN ('scheduled','awaiting_approval') THEN scheduled_at ELSE next_attempt_at END
          WHERE id = ? AND version = ? AND lock_until < ? AND deleted_at IS NULL AND schedule_state != 'processing'`)
          .bind(JSON.stringify(post), post.title, new Date().toISOString(),nextOwner,hold?1:0,hold?1:0,hold?1:0,hold?1:0,p.revision,new Date().toISOString(),user.id,hold?1:0,row.id,row.version,Date.now()).run();
        if (!result.meta.changes) fail(409, 'The post is being published or has changed. Please reload.');
        return json({ id: row.id, slug: row.slug, publicSlug: row.public_slug || row.slug, version: row.version + 1, scheduledAt: row.scheduled_at, scheduleState: hold?'awaiting_approval':heldSchedule?'scheduled':row.schedule_state, reviewState:hold?'pending':'none' });
      }
      if(isSharedOriginal(row.slug)&&row.owner_id!==user.id&&user.role!=='master'&&['publish','schedule'].includes(operation))fail(409,'Save this shared article under your account before publishing or scheduling it.');
      if (input.confirmed !== true) fail(400, 'Confirm your permission for this publication or removal.');
      if (operation === 'schedule') {
        unlocked(row); assertPublishable(await validated(env, JSON.parse(row.body), imageOptions(row)));
        const when = typeof input.scheduledAt === 'string' ? Date.parse(input.scheduledAt) : NaN;
        if (!Number.isFinite(when) || when < Date.now() + 60000 || when > Date.now() + 366 * 86400000) fail(400, 'Choose a publication time at least one minute and at most one year ahead.');
        if((await policy(env)).enabled&&isTarget(row,users)){const lock=await lockPost(env,row);try{return json(await requestApproval(env,row,user,users,'schedule',when),202)}finally{await release(env,row,lock)}}
        const result = await env.DB.prepare(`UPDATE posts SET scheduled_at = ?, next_attempt_at = ?, schedule_version = version, schedule_actor_id = ?,
          schedule_state = 'scheduled', schedule_error = NULL, schedule_attempts = 0 WHERE id = ? AND version = ? AND lock_until < ? AND deleted_at IS NULL AND schedule_state NOT IN ('scheduled', 'processing')`)
          .bind(when, when, user.id, row.id, row.version, Date.now()).run();
        if (!result.meta.changes) fail(409, 'The post changed or is busy. Reload and try again.');
        return json({ scheduledAt: when, message: 'Scheduled. Publication starts after the chosen time; the GitHub deployment adds a further delay.' });
      }
      if (operation !== 'delete') unlocked(row);
      if(operation==='publish'&&(await policy(env)).enabled&&isTarget(row,users)){
        assertPublishable(await validated(env,JSON.parse(row.body),imageOptions(row)));
        const lock=await lockPost(env,row);try{return json(await requestApproval(env,row,user,users,'publish'),202)}finally{await release(env,row,lock)}
      }
      if (operation === 'delete' && input.confirmSlug !== row.slug) fail(400, 'Confirm the exact post being removed.');
      const lock = await lockPost(env, row);
      try {
        if (operation === 'delete') {
          const result = await deleteFromGitHub(env, row, user, githubFetch);
          await rememberNews(env,{url:`${env.SITE_ORIGIN}/blogposts/${row.public_slug||row.slug}/`},{remove:true});
          await env.DB.prepare(`UPDATE posts SET deleted_at = ?, schedule_state = 'cancelled', scheduled_at = NULL, next_attempt_at = NULL, lock_until = 0 WHERE id = ? AND lock_until = ?`)
            .bind(new Date().toISOString(), row.id, lock).run();
          return json({ ...result, message: 'Post removed from the source repository. It disappears from the live site after the next successful GitHub Pages deployment.' });
        }
        const result = await publishRow(env, row, user, users, githubFetch);
        await env.DB.prepare(`UPDATE posts SET published_at = ?, published_modified_at = ?, commit_sha = ?, published_version = version, lock_until = 0,
          schedule_state = 'none', scheduled_at=NULL,next_attempt_at=NULL,schedule_error = NULL,review_state='none' WHERE id = ? AND lock_until = ?`).bind(result.publishedAt, result.modifiedAt, result.commit, row.id, lock).run();
        return json({ ...result, message: 'Committed to GitHub. The article becomes live after the GitHub Pages build succeeds.' });
      } finally { await release(env, row, lock); }
    }
  }
  fail(404, 'Not found.');
}
export async function handleRequest(request, env, githubFetch = fetch) {
  let response;
  try { response = await route(request, env, githubFetch); }
  catch (error) {
    response = json({ error: error instanceof HttpError ? error.message : 'The editorial service is unavailable. Contact the site owner.', ...(error instanceof HttpError && error.code==='OFFERS_STORAGE_UNAVAILABLE'?{code:error.code}:{}) }, error instanceof HttpError ? error.status : 503);
  }
  // Public News XML must not inherit private-desk discovery/cache headers.
  if(['/news-sitemap.xml','/topics','/topics/','/api/ad-policy','/api/ad-policy/'].includes(new URL(request.url).pathname))return response;
  const headers = new Headers(response.headers);
  if(new URL(request.url).pathname.startsWith('/api/student-offers'))headers.set('X-TG-Offers',OFFERS_RELEASE);
  for (const [key, value] of Object.entries({
    'Cache-Control': 'private, no-store, max-age=0', 'CDN-Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'no-referrer',
    'X-Robots-Tag': 'noindex, nofollow, noarchive', 'X-TG-Desk': 'private', 'X-TG-Desk-Release':'v2.5', 'Permissions-Policy': 'camera=(), microphone=(), geolocation=()'
  })) headers.set(key, value);
  return new Response(response.body, { status: response.status, headers });
}
export async function runScheduled(env, githubFetch = fetch, now = Date.now()) {
  const users = await accounts(env);
  if (env.ANALYTICS_TOKEN && env.ANALYTICS_ZONE_ID) { try { await traffic(env); } catch { /* Reporting failure must never stop scheduled publication. */ } }
  const due = await env.DB.prepare(`SELECT * FROM posts WHERE deleted_at IS NULL AND schedule_state IN ('scheduled', 'processing')
    AND scheduled_at <= ? AND next_attempt_at <= ? AND lock_until < ? ORDER BY scheduled_at ASC LIMIT 2`).bind(now, now, now).all();
  for (const row of due.results) {
    const lease = now + 120000;
    const claim = await env.DB.prepare(`UPDATE posts SET lock_until = ?, schedule_state = 'processing' WHERE id = ? AND version = ?
      AND deleted_at IS NULL AND schedule_state IN ('scheduled', 'processing') AND lock_until < ?`).bind(lease, row.id, row.version, now).run();
    if (!claim.meta.changes) continue;
    try {
      const actor = users.find(u => u.id === row.schedule_actor_id);
      if (!schedulerAllowed(row,actor,users)) fail(403, 'The account that scheduled this post no longer has permission.');
      if (row.schedule_version !== row.version) fail(409, 'The scheduled draft changed. Review and schedule it again.');
      if(await needsApproval(env,row,users)){await requestApproval(env,row,actor,users,'schedule',row.scheduled_at);await release(env,row,lease);continue;}
      const result = await publishRow(env, { ...row, planned_date: new Date(row.scheduled_at).toISOString() }, actor, users, githubFetch);
      await env.DB.prepare(`UPDATE posts SET published_at = ?, published_modified_at = ?, commit_sha = ?, published_version = version, schedule_state = 'published',
        schedule_error = NULL, next_attempt_at = NULL, lock_until = 0 WHERE id = ? AND lock_until = ?`).bind(result.publishedAt, result.modifiedAt, result.commit, row.id, lease).run();
    } catch (error) {
      const attempts = row.schedule_attempts + 1, retry = attempts < 5 && (!(error instanceof HttpError) || [409, 502, 503].includes(error.status));
      const message = error instanceof HttpError ? error.message : 'Scheduled publication failed. The owner should check the database and GitHub connection.';
      await env.DB.prepare(`UPDATE posts SET schedule_state = ?, schedule_error = ?, schedule_attempts = ?, next_attempt_at = ?, lock_until = 0 WHERE id = ? AND lock_until = ?`)
        .bind(retry ? 'scheduled' : 'failed', message, attempts, retry ? now + (2 ** (attempts - 1)) * 60000 : null, row.id, lease).run();
    }
  }
  await env.DB.batch([
    env.DB.prepare('DELETE FROM sessions WHERE expires_at < ?').bind(now),
    env.DB.prepare('DELETE FROM login_limits WHERE expires_at < ?').bind(now)
  ]);
  try{await reconcileNewsCatalog(env,githubFetch)}catch{console.warn('TG_NEWS_RECONCILE_FAILED')}
}
export default {
  fetch(request, env) { return handleRequest(request, env); },
  async scheduled(_event, env) { await runScheduled(env); }
};
