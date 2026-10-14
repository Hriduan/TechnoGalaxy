// Install Playwright in the local development environment. Not a production dependency.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const BASE=process.env.TEST_BASE_URL||'http://127.0.0.1:8780',SHOT=process.env.QA_SCREENSHOT_DIR||'/data/tg-v2-qa';
(async()=>{
 fs.mkdirSync(SHOT,{recursive:true});const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/local/bin/chromium',args:['--no-sandbox']});const context=await browser.newContext({serviceWorkers:'block',reducedMotion:'reduce'});const errors=[],external=[],page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));await context.route('https://**/*',r=>{external.push(r.request().url());return r.abort()});let checks=0;
 await page.goto(BASE+'/');const slugs=await page.evaluate(()=>TG_POSTS.map(p=>p.slug));const routes=['','articles/','topics/','topics/ai/','topics/computing/','topics/security/','topics/connected/','topics/web/','about/','editorial/','privacy/','contact/','404/',...slugs.map(s=>'blogposts/'+s+'/')];
 for(const width of [320,390,768,1440]){
  await page.setViewportSize({width,height:1000});
  for(const route of routes){await page.goto(BASE+'/'+route);await page.waitForTimeout(35);
   assert.equal(await page.locator('h1').count(),1,route+' h1');assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false,route+' horizontal overflow '+width);checks+=2;
   const failed=await page.locator('img').evaluateAll(images=>images.filter(i=>i.loading!=='lazy'&&(!i.complete||i.naturalWidth===0)).map(i=>i.src));assert.deepEqual(failed,[],route+' missing hero/logo images');checks++;
   assert.ok(await page.locator('link[rel=canonical]').getAttribute('href'));assert.ok(await page.locator('meta[name=description]').getAttribute('content'));checks+=2;
   assert.ok(await page.locator('[data-ad-placeholder]').count()>=2,route+' ad placements');checks++;
   if(route.startsWith('blogposts/')){assert.equal(await page.locator('.article-figure img,.inline-figure img').count(),4);assert.equal(await page.locator('.inline-figure').count(),3);checks+=2}
   if(route==='contact/'){
    const contrast=await page.locator('.prose .button').evaluate(e=>{const s=getComputedStyle(e);const luminance=c=>{const v=c.match(/[\d.]+/g).slice(0,3).map(Number).map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4});return v[0]*.2126+v[1]*.7152+v[2]*.0722};const a=luminance(s.color),b=luminance(s.backgroundColor);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)});assert.ok(contrast>=4.5,'Correction button contrast');checks++;
   }
   if(width===1440){await page.locator('img[loading=lazy]').evaluateAll(nodes=>nodes.forEach(n=>n.loading='eager'));await page.waitForFunction(()=>[...document.images].every(i=>i.complete&&i.naturalWidth>0));const name=route?route.replaceAll('/','_'):'home';await page.screenshot({path:path.join(SHOT,name+'.png'),fullPage:true});}
  }
 }
 assert.deepEqual(external,[],'Readers contacted an external API/ad/font service');checks++;
 await page.goto(BASE+'/');await page.locator('[data-filter="security"]').click();assert.equal(await page.locator('[data-story]:visible').count(),await page.evaluate(()=>TG_POSTS.slice(0,6).filter(p=>p.category==='security').length));checks++;
 await page.locator('[data-filter="all"]').click();await page.locator('[data-save]').first().click();assert.equal(await page.locator('[data-save]').first().getAttribute('aria-pressed'),'true');checks++;
 await page.goto(BASE+'/articles/');await page.locator('[data-filter="saved"]').click();assert.equal(await page.locator('[data-story]:visible').count(),1);checks++;
 await page.locator('[data-save][aria-pressed="true"]').click();assert.equal(await page.locator('[data-filter-empty]').isVisible(),true);checks++;
 await page.keyboard.press('Control+k');await page.locator('#search-dialog').waitFor({state:'visible'});await page.locator('[data-search-input]').fill('passkeys');assert.equal(await page.locator('.search-result').count(),1);checks++;
 await page.setViewportSize({width:390,height:1000});await page.screenshot({path:path.join(SHOT,'search-mobile.png')});await page.locator('[data-search-input]').fill('nonexistent-galaxy-term');assert.match(await page.locator('[data-search-results]').textContent(),/No matching/);checks++;await page.screenshot({path:path.join(SHOT,'search-empty-mobile.png')});await page.keyboard.press('Escape');await page.locator('#search-dialog').waitFor({state:'hidden'});assert.equal(await page.locator('#search-dialog').isVisible(),false);checks++;
 await page.goto(BASE+'/');await page.locator('[data-menu]').click();assert.equal(await page.locator('#mobile-nav').isVisible(),true);checks++;await page.screenshot({path:path.join(SHOT,'nav-mobile.png')});await page.keyboard.press('Escape');assert.equal(await page.locator('#mobile-nav').isVisible(),false);checks++;
 for(const route of ['articles/','topics/','about/','blogposts/'+slugs[0]+'/']){await page.goto(BASE+'/'+route);await page.screenshot({path:path.join(SHOT,(route.replaceAll('/','_'))+'mobile.png')});}
 await page.locator('.faq summary').first().click();assert.equal(await page.locator('.faq details').first().getAttribute('open'),'');checks++;await page.locator('.faq').scrollIntoViewIfNeeded();await page.screenshot({path:path.join(SHOT,'faq-mobile.png')});
 await page.locator('.article-outline summary').click();assert.equal(await page.locator('.article-outline nav').isVisible(),true);checks++;
 await page.locator('.article-outline').scrollIntoViewIfNeeded();await page.screenshot({path:path.join(SHOT,'outline-mobile.png')});
 await page.locator('.faq').scrollIntoViewIfNeeded();await page.waitForTimeout(30);
 const before=await page.locator('.read-progress').evaluate(e=>parseFloat(e.style.width));assert.ok(before>0);checks++;
 await page.locator('[data-ad-toggle]').click();assert.equal(await page.locator('[data-ad-placeholder]:visible').count(),0);checks++;await page.reload();assert.equal(await page.locator('[data-ad-placeholder]:visible').count(),0);checks++;
 await page.goto(BASE+'/');await page.evaluate(()=>{localStorage.setItem('tg-theme','dark');document.documentElement.dataset.theme='dark'});await page.locator('.footer-links [data-theme-toggle]').click();assert.equal(await page.locator('html').getAttribute('data-theme'),'light');await page.reload();assert.equal(await page.locator('html').getAttribute('data-theme'),'light');checks+=2;await page.setViewportSize({width:1440,height:1000});await page.evaluate(()=>scrollTo(0,0));await page.waitForTimeout(50);await page.screenshot({path:path.join(SHOT,'home-light.png')});
 await page.goto(BASE+'/posts/'+slugs[0]+'/');await page.waitForURL('**/blogposts/'+slugs[0]+'/');checks++;
 page.on('dialog',d=>d.accept());await page.locator('[data-reset-preferences]').click();assert.equal(await page.evaluate(()=>localStorage.getItem('tg-saved')),null);assert.equal(await page.evaluate(()=>localStorage.getItem('tg-hide-ads')),null);checks+=2;
 assert.deepEqual(errors,[]);checks++;await browser.close();fs.writeFileSync('docs/QA-RESULTS.json',JSON.stringify({status:'PASS',browserChecks:checks,routes:routes.length,widths:[320,390,768,1440],externalReaderRequests:external.length,browserErrors:errors,apiTesting:'No owner-configured publishing API, Docker execution, Git push or Pages deployment performed'},null,2)+'\n');console.log('PASS: '+checks+' browser checks across '+routes.length+' routes: responsiveness, metadata/images, no tracking calls, filters/bookmarks, search, mobile menu, FAQ, reading progress, ad visibility and theme persistence.');
})().catch(e=>{console.error(e);process.exit(1)});
