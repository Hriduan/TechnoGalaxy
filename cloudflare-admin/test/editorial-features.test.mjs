import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {createHarness,fixture,ORIGIN} from './harness.mjs';
import {cleanSlug,externalUrl,traffic,publicOffers} from '../src/features.mjs';
const {handleRequest} = await import('../src/worker.mjs');
const checked={title:'Verified learning benefit for eligible students',provider:'Example provider',benefit:'A test benefit with the exact cost and renewal conditions stated.',eligibility:'Current eligible university students, subject to provider verification.',regions:'See provider eligible regions',url:'https://provider.example.com/students',sourceUrl:'https://provider.example.com/terms',checkedOn:new Date().toISOString().slice(0,10)};
const post=async(h,u,title)=>{const r=await h.request('/api/posts',{...u,method:'POST',body:{post:{...fixture(),...(title?{title}:{})}}});assert.equal(r.status,201,await r.clone().text());return r.json()};
test('Clean article URLs are readable, collision-safe, owned and stable; legacy bundles retain redirects',async t=>{
 const h=await createHarness();t.after(()=>h.dispose());const one=await h.login(),two=await h.login('editor_two','192.0.2.22');
 const a=await post(h,one,"NVIDIA’s AI-defined factory"),b=await post(h,one,"NVIDIA’s AI-defined factory");assert.equal(a.slug,'nvidias-ai-defined-factory');assert.equal(b.slug,a.slug+'-2');
 const legacy='admin-old-factory-story-12345678';await h.DB.prepare('UPDATE posts SET slug=?,public_slug=NULL WHERE id=?').bind(legacy,a.id).run();
 const address=body=>h.request('/api/posts/'+a.id+'/address',{...one,method:'POST',body:{version:1,confirmed:true,...body}});
 assert.equal((await address({slug:'../../settings'})).status,400);
 assert.equal((await h.request('/api/posts/'+a.id+'/address',{...two,method:'POST',body:{version:1,confirmed:true}})).status,404);
 const r=await address({slug:'nvidia-ai-factory'});assert.equal(r.status,200,await r.clone().text());
 const publish=await h.request('/api/posts/'+a.id+'/publish',{...one,method:'POST',body:{version:2,confirmed:true}});assert.equal(publish.status,200,await publish.clone().text());
 assert.equal((await publish.json()).url,ORIGIN+'/blogposts/nvidia-ai-factory/');assert.equal(h.remote.get('blogposts/'+legacy+'/article.json').publicSlug,'nvidia-ai-factory');
 assert.equal((await h.request('/api/posts/'+a.id+'/address',{...one,method:'POST',body:{version:2,confirmed:true,slug:'another-url'}})).status,409);
 assert.equal(cleanSlug("NVIDIA's CUDA: a clearer view"),'nvidias-cuda-a-clearer-view');
});
test('Scheduled edits retain time, actor and retries while atomically advancing the scheduled revision',async t=>{
 const h=await createHarness();t.after(()=>h.dispose());const u=await h.login(),other=await h.login('editor_two','192.0.2.22'),master=await h.login('master_owner','192.0.2.23');const p=await post(h,u);const when=Date.now()+180000;
 await h.request('/api/posts/'+p.id+'/schedule',{...u,method:'POST',body:{version:1,confirmed:true,scheduledAt:new Date(when).toISOString()}});
 const body={version:1,confirmed:true,post:{...fixture(),title:'Updated while keeping the scheduled publication time'}};
 assert.equal((await h.request('/api/posts/'+p.id,{...other,method:'POST',body})).status,404);
 const saved=await h.request('/api/posts/'+p.id,{...master,method:'POST',body});assert.equal(saved.status,200,await saved.clone().text());
 const row=await h.DB.prepare('SELECT * FROM posts WHERE id=?').bind(p.id).first();assert.equal(row.scheduled_at,when);assert.equal(row.next_attempt_at,when);assert.equal(row.schedule_actor_id,u===null?'':'editor_one');assert.equal(row.version,2);assert.equal(row.schedule_version,2);assert.equal(row.schedule_state,'scheduled');
 assert.equal((await h.request('/api/posts/'+p.id,{...u,method:'POST',body})).status,409);
 await h.DB.prepare("UPDATE posts SET schedule_state='processing',lock_until=? WHERE id=?").bind(Date.now()+120000,p.id).run();
 assert.equal((await h.request('/api/posts/'+p.id,{...u,method:'POST',body:{...body,version:2}})).status,409);
 await h.DB.prepare("UPDATE posts SET schedule_state='scheduled',lock_until=0 WHERE id=?").bind(p.id).run();await h.runScheduled(when+1);
 assert.equal(h.remote.get('blogposts/'+p.slug+'/article.json').title,body.post.title);assert.equal(h.remote.get('blogposts/'+p.slug+'/article.json').datePublished,new Date(when).toISOString());
});
test('Permanent categories change only the category map and validate across admins',async t=>{
 const h=await createHarness();t.after(()=>h.dispose());const u=await h.login(),v=await h.login('editor_two','192.0.2.22');const cfg=JSON.parse(fs.readFileSync(new URL('../../src/config.json',import.meta.url)));h.remote.set('src/config.json',cfg);
 const input={label:'Student opportunities',short:'Students',description:'Learning tools and opportunities for eligible students.',confirmed:true};const r=await h.request('/api/categories',{...u,method:'POST',body:input});assert.equal(r.status,201,await r.clone().text());const c=await r.json();assert.equal(c.slug,'student-opportunities');
 const next=JSON.parse(h.remote.get('src/config.json'));const expected=structuredClone(cfg);expected.categories[c.slug]=next.categories[c.slug];assert.deepEqual(next,expected);
 assert.equal((await (await h.request('/api/me',v)).json()).categories[c.slug],input.label);
 const p=await h.request('/api/posts',{...v,method:'POST',body:{post:{...fixture(),category:c.slug}}});assert.equal(p.status,201,await p.clone().text());
 assert.equal((await h.request('/api/categories',{cookie:u.cookie,method:'POST',body:input})).status,403);
 assert.equal((await h.request('/api/categories',{...u,method:'POST',body:{...input,label:'Artificial intelligence',slug:'ai'}})).status,201);
 assert.equal((await h.request('/api/categories',{...u,method:'POST',body:{...input,slug:'ai',label:'Overwrite security'}})).status,409);
});
test('Student offers enforce drafts, ownership, confirmations, scheduled visibility, expiry and safe links',async t=>{
 const h=await createHarness();t.after(()=>h.dispose());const u=await h.login(),other=await h.login('editor_two','192.0.2.22'),m=await h.login('master_owner','192.0.2.23');
 const save=(id,user,input)=>h.request('/api/offers'+(id?'/'+id:''),{...user,method:'POST',body:input});
 let r=await save(null,u,{offer:checked,owner_id:'master_owner'});assert.equal(r.status,200,await r.clone().text());let row=await r.json();assert.equal((await publicOffers(h.env)).offers.length,0);
 assert.equal((await (await h.request('/api/offers',other)).json()).offers.length,0);
 assert.equal((await save(row.id,other,{offer:checked,version:1})).status,404);
 assert.equal((await save(row.id,u,{offer:checked,version:1,publish:true})).status,400);
 r=await save(row.id,m,{offer:checked,version:1,publish:true,confirmed:true});assert.equal(r.status,200);row=await r.json();assert.equal((await publicOffers(h.env)).offers.length,1);
 const newDraft={...checked,title:'New private offer changes must not leak publicly'};r=await save(row.id,u,{offer:newDraft,version:2});assert.equal(r.status,200);assert.equal((await publicOffers(h.env)).offers[0].title,checked.title);
 assert.equal((await save(row.id,u,{offer:checked,version:2})).status,409);
 r=await save(row.id,u,{offer:newDraft,version:3,publish:true,confirmed:true,startsAt:new Date(Date.now()+300000).toISOString(),endsAt:new Date(Date.now()+600000).toISOString()});assert.equal(r.status,200);assert.equal((await publicOffers(h.env)).offers.length,0);
 await h.DB.prepare('UPDATE student_offers SET starts_at=0 WHERE id=?').bind(row.id).run();assert.equal((await publicOffers(h.env)).offers.length,1);
 const publicResponse=await handleRequest(new Request(ORIGIN+'/api/student-offers'),h.env);assert.equal(publicResponse.status,200);const data=await publicResponse.json();assert(!JSON.stringify(data).includes('owner_id'));assert(!JSON.stringify(data).includes('editor_one'));
 await h.DB.prepare('UPDATE student_offers SET ends_at=? WHERE id=?').bind(Date.now()-1,row.id).run();assert.equal((await publicOffers(h.env)).offers.length,0);
 assert.equal((await h.request('/api/offers/'+row.id+'/delete',{...other,method:'POST',body:{version:4,confirmed:true}})).status,404);
 assert.equal((await h.request('/api/offers/'+row.id+'/delete',{...m,method:'POST',body:{version:4,confirmed:true}})).status,200);
 for(const url of ['javascript:alert(1)','http://example.com','https://127.0.0.1/a','https://localhost/a','https://user:password@example.com','https://example.com:8443'])assert.throws(()=>externalUrl(url));
});
test('Traffic is master-only, missing data stays missing, and daily totals are honestly labelled',async t=>{
 const h=await createHarness();t.after(()=>h.dispose());const u=await h.login(),m=await h.login('master_owner','192.0.2.23');assert.equal((await h.request('/api/traffic',u)).status,403);assert.equal((await (await h.request('/api/traffic',m)).json()).configured,false);
 h.env.ANALYTICS_TOKEN='local-test-not-a-real-token';h.env.ANALYTICS_ZONE_ID='a'.repeat(32);let calls=0;
 const send=async(url,opts)=>{calls++;assert.equal(url,'https://api.cloudflare.com/client/v4/graphql');assert(!opts.body.includes(h.env.ANALYTICS_TOKEN));return Response.json({data:{viewer:{zones:[{httpRequests1dGroups:[{dimensions:{date:new Date().toISOString().slice(0,10)},uniq:{uniques:10},sum:{pageViews:30,requests:50}}]}]}}})};
 const report=await traffic(h.env,send);assert.equal(report.today.uniques,10);assert.equal(report.visitorDays,10);assert(report.note.includes('not a lifetime'));await traffic(h.env,send);assert.equal(calls,1);
});

test('Queued legacy articles get professional URLs at publication without cancelling their schedule',async t=>{
 const h=await createHarness();t.after(()=>h.dispose());const u=await h.login();const input=fixture();input.title='Professional scheduled technology analysis';
 const created=await h.request('/api/posts',{...u,method:'POST',body:{post:input}});const p=await created.json();
 const legacy='admin-professional-scheduled-analysis-abcdef12';await h.DB.prepare('UPDATE posts SET slug=?,public_slug=NULL WHERE id=?').bind(legacy,p.id).run();
 const when=Date.now()+180000;const schedule=await h.request('/api/posts/'+p.id+'/schedule',{...u,method:'POST',body:{version:1,confirmed:true,scheduledAt:new Date(when).toISOString()}});assert.equal(schedule.status,200,await schedule.clone().text());
 const before=await h.DB.prepare('SELECT * FROM posts WHERE id=?').bind(p.id).first();assert.equal(before.schedule_state,'scheduled');assert.equal(before.scheduled_at,when);assert.equal(before.schedule_version,1);
 await h.runScheduled(when+1);
 const after=await h.DB.prepare('SELECT * FROM posts WHERE id=?').bind(p.id).first();assert.equal(after.public_slug,'professional-scheduled-technology-analysis');assert.equal(after.slug,legacy);assert.equal(after.owner_id,before.owner_id);
 const article=h.remote.get('blogposts/'+legacy+'/article.json');assert(article);assert.equal(article.publicSlug,after.public_slug);assert.equal(article.datePublished,new Date(when).toISOString());assert.equal(article.title,input.title);
});
