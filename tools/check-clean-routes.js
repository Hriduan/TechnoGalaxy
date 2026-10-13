const fs=require('node:fs'),assert=require('node:assert/strict');
const names=['games','about','support','privacy','offline','repair','recover','detail','play'];
for(const name of names){
 const html=fs.readFileSync('_site/'+name+'/index.html','utf8');assert.ok(html.includes('<base href="../">'),name+' base');assert.ok(html.includes('data-gv-page="'+name+'.html"'),name+' page identity');
 const alias=fs.readFileSync('_site/'+name+'.html','utf8');assert.ok(alias.includes('location.replace(target.href)'),name+' redirect');assert.ok(alias.includes('target.search=location.search;target.hash=location.hash'),name+' query/hash');
}
const sitemap=fs.readFileSync('_site/sitemap.xml','utf8');assert.ok(!sitemap.includes('.html'),'Sitemap contains old HTML URLs');
for(const name of ['games','about','support','privacy'])assert.ok(sitemap.includes('/'+name+'/</loc>'),name+' sitemap');
assert.ok(fs.readFileSync('_site/index.html','utf8').includes("location.pathname.endsWith('/index.html')"),'Root index compatibility');
console.log('PASS: clean directory routes, legacy query/hash redirects, canonical sitemap and index normalization.');
