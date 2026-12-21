import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {createHarness,ORIGIN} from './harness.mjs';const {handleRequest}=await import('../src/worker.mjs');import {offerInput,OFFERS_RELEASE} from '../src/features.mjs';
import {validateConfig,checkRemoteStorage,checkPublicFeed,SCHEMA_PROBE} from '../scripts/offers-check.mjs';
const checked={title:'A checked student learning benefit',provider:'Fixture provider',benefit:'Reduced pricing for verified students; renewal charges are explained by the provider.',eligibility:'Eligible enrolled students, subject to the provider verification process.',regions:'Check provider eligible countries',url:'https://provider.example.com/students',sourceUrl:'https://provider.example.com/terms',checkedOn:new Date().toISOString().slice(0,10)};
const publicRequest=h=>handleRequest(new Request(ORIGIN+'/api/student-offers'),h.env);
test('Offers health/feed are independent of invitation cookies and never expose drafts or internal ownership',async t=>{
 const h=await createHarness();t.after(()=>h.dispose());const u=await h.login();const made=await h.request('/api/offers',{...u,method:'POST',body:{offer:checked}});assert.equal(made.status,200);const draft=await made.json();
 const health=await h.request('/api/offers/health',u);assert.equal(health.status,200);assert.equal((await health.json()).schemaReady,true);
 h.env.ENTRY_KEY_HASH=undefined;const r=await publicRequest(h);assert.equal(r.status,200);assert.equal(r.headers.get('x-tg-offers'),OFFERS_RELEASE);assert(r.headers.get('cache-control').includes('no-store'));const x=await r.json();assert.deepEqual(x.offers,[]);assert(!JSON.stringify(x).includes(draft.id));
 const slash=await handleRequest(new Request(ORIGIN+'/api/student-offers/'),h.env);assert.equal(slash.status,200);
});
test('Free/discount classification is explicit and mutually exclusive without rewriting older records',()=>{
 assert.equal(offerInput(checked).isDiscounted,false);assert.equal(offerInput({...checked,isDiscounted:true}).isDiscounted,true);assert.equal(offerInput({...checked,isFree:true}).isFree,true);assert.throws(()=>offerInput({...checked,isDiscounted:'true'}));assert.throws(()=>offerInput({...checked,isFree:true,isDiscounted:true}));
});
test('Publish, preserve draft, unpublish and republish retain ID and enforce ownership, version, CSRF and confirmation',async t=>{
 const h=await createHarness();t.after(()=>h.dispose());const u=await h.login(),other=await h.login('editor_two','192.0.2.33');const made=await h.request('/api/offers',{...u,method:'POST',body:{offer:{...checked,isDiscounted:true},publish:true,confirmed:true}});const p=await made.json();assert.equal(made.status,200);let x=await(await publicRequest(h)).json();assert.equal(x.offers.length,1);assert.equal(x.offers[0].isDiscounted,true);assert(!JSON.stringify(x).includes('ownerId'));assert(!JSON.stringify(x).includes('owner_id'));
 await h.request('/api/offers/'+p.id,{...u,method:'POST',body:{version:p.version,offer:{...checked,title:'An unpublished revision of this learning benefit'},publish:false}});x=await(await publicRequest(h)).json();assert.equal(x.offers[0].title,checked.title);
 const request=(auth,body)=>h.request('/api/offers/'+p.id+'/unpublish',{...auth,method:'POST',body});assert.equal((await request(other,{version:2,confirmed:true})).status,404);assert.equal((await request(u,{version:1,confirmed:true})).status,409);assert.equal((await request(u,{version:2})).status,400);assert.equal((await request({cookie:u.cookie},{version:2,confirmed:true})).status,403);assert.equal((await request(u,{version:2,confirmed:true})).status,200);
 x=await(await publicRequest(h)).json();assert.equal(x.offers.length,0);const list=await(await h.request('/api/offers',u)).json();assert.equal(list.offers[0].id,p.id);assert.equal(list.offers[0].version,3);assert.equal(list.offers[0].offer.title,'An unpublished revision of this learning benefit');
 const again=await h.request('/api/offers/'+p.id,{...u,method:'POST',body:{version:3,offer:checked,publish:true,confirmed:true}});assert.equal(again.status,200);assert.equal((await(await publicRequest(h)).json()).offers[0].id,p.id);assert.equal(h.calls.length,0);
});
test('Missing offers schema produces a recoverable 503 code, not an invented empty feed or raw database error',async t=>{
 const h=await createHarness();t.after(()=>h.dispose());const u=await h.login();await h.DB.prepare('DROP TABLE student_offers').run();for(const r of [await publicRequest(h),await h.request('/api/offers',u),await h.request('/api/offers/health',u)]){assert.equal(r.status,503);const x=await r.json();assert.equal(x.code,'OFFERS_STORAGE_UNAVAILABLE');assert(!JSON.stringify(x).includes('SQLITE'));}assert.equal((await h.request('/api/posts',u)).status,200);
});
test('One malformed published record cannot blank all valid offers; public response allows only known fields',async t=>{
 const h=await createHarness();t.after(()=>h.dispose());const u=await h.login();const create=()=>h.request('/api/offers',{...u,method:'POST',body:{offer:checked,publish:true,confirmed:true}});const a=await(await create()).json(),b=await(await create()).json();await h.DB.prepare('UPDATE student_offers SET published_body=? WHERE id=?').bind('{broken',a.id).run();const x=await(await publicRequest(h)).json();assert.equal(x.partial,true);assert.equal(x.offers.length,1);assert.equal(x.offers[0].id,b.id);assert(!JSON.stringify(x).includes('{broken'));await h.DB.prepare('UPDATE student_offers SET body=? WHERE id=?').bind('{broken',a.id).run();const list=await h.request('/api/offers',u);assert.equal(list.status,200);assert.equal((await list.json()).offers.find(r=>r.id===a.id).offer,null);
});
test('Deployment guard rejects missing feed routes, wrong project and placeholder database',async()=>{
 const c=JSON.parse(fs.readFileSync(new URL('../wrangler.jsonc',import.meta.url)));assert.equal(validateConfig(c),c);for(const route of ['technogalaxy.tech/api/student-offers*','www.technogalaxy.tech/api/student-offers*'])assert.throws(()=>validateConfig({...c,routes:c.routes.filter(r=>r.pattern!==route)}),/missing Worker route/);assert.throws(()=>validateConfig({...c,name:'gameverse-editorial'}),/wrong Worker/);assert.throws(()=>validateConfig({...c,d1_databases:[{binding:'DB',database_name:'technogalaxy-admin',database_id:'REPLACE_WITH_D1_DATABASE_ID'}]}));
 let args;await checkRemoteStorage(async a=>{args=a;});assert.equal(args[args.indexOf('--command')+1],SCHEMA_PROBE);assert(!/INSERT|UPDATE|DELETE|DROP|ALTER|CREATE/.test(SCHEMA_PROBE));await assert.rejects(()=>checkRemoteStorage(async()=>{throw Error('SQLite unavailable')}),/Do not run setup/);
});
test('Live verification distinguishes healthy empty feed, missing backend, security block and partial corruption',async()=>{
 const good={service:'technogalaxy-student-offers',release:OFFERS_RELEASE,offers:[],partial:false};const response=(x,status=200,headers={'x-tg-offers':OFFERS_RELEASE})=>Response.json(x,{status,headers});await checkPublicFeed(ORIGIN,async()=>response(good));for(const x of [()=>response({},404),()=>response({},403),()=>new Response('<html>404</html>'),()=>response({...good,partial:true}),()=>response({...good,release:'old'})])await assert.rejects(()=>checkPublicFeed(ORIGIN,async()=>x()));
});
test('Admin retains Free, discount, refresh and unpublish controls; startup cannot depend on the articles list',()=>{
 const html=fs.readFileSync(new URL('../src/admin.html',import.meta.url),'utf8');for(const id of ['offers-link','offers-readiness','refresh-offers','offer-isFree','offer-isDiscounted','unpublish-offer'])assert(html.includes('id="'+id+'"'));assert(html.includes("try{await refreshList();}catch"));assert(html.includes('await refreshOffers();'));assert(!html.includes("if(grantedAccess.manageOffers===false)$('offers-desk').hidden=true"));
});
test('Offer ordering preserves editor ownership, keeps other offers in place, and publishes the owner order',async t=>{
 const h=await createHarness();t.after(()=>h.dispose());const one=await h.login(),two=await h.login('editor_two','192.0.2.34'),owner=await h.login('master_owner','192.0.2.35');
 const create=async user=>{const r=await h.request('/api/offers',{...user,method:'POST',body:{offer:checked,publish:true,confirmed:true}});assert.equal(r.status,200,await r.clone().text());return(await r.json()).id;};
 const first=await create(one),second=await create(one),other=await create(two);
 const publicIds=async()=>(await(await publicRequest(h)).json()).offers.map(row=>row.id);
 const original=await publicIds(),own=[first,second].filter(id=>original.includes(id)).reverse(),editorList=await(await h.request('/api/offers',one)).json();
 assert.equal((await h.request('/api/offers/order',{...one,method:'POST',body:{ids:own,revision:editorList.orderRevision}})).status,200);
 const afterEditor=await publicIds(),expected=[...original],slots=original.map((id,index)=>id===first||id===second?index:-1).filter(index=>index!==-1);
 slots.forEach((slot,index)=>expected[slot]=own[index]);assert.deepEqual(afterEditor,expected);assert(afterEditor.includes(other));
 assert.equal((await h.request('/api/offers/order',{...one,method:'POST',body:{ids:own,revision:editorList.orderRevision}})).status,409);
 const ownerList=await(await h.request('/api/offers',owner)).json(),all=ownerList.offers.map(row=>row.id).reverse();
 assert.equal((await h.request('/api/offers/order',{...owner,method:'POST',body:{ids:all,revision:ownerList.orderRevision}})).status,200);
 assert.deepEqual(await publicIds(),[...afterEditor].reverse());
 assert(editorList.offers.some(row=>row.id===first));
});
