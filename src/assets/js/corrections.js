'use strict';
(()=>{
 const d=document,form=d.getElementById('correction-form');if(!form)return;
 const select=d.getElementById('correction-recipient'),status=d.getElementById('correction-status'),submit=d.getElementById('correction-compose'),refresh=d.getElementById('correction-refresh');let addresses=[];
 const field=id=>d.getElementById(id);
 const params=new URLSearchParams(location.search),article=params.get('article');
 if(article){try{const u=new URL(article);if(u.origin===location.origin&&u.pathname.startsWith('/blogposts/')&&!u.username&&!u.password){u.hash='';u.search='';field('correction-article').value=u.href;}}catch{}}
 field('correction-title').value=(params.get('title')||'').replace(/[\x00-\x1f\x7f]/g,' ').slice(0,200);
 function validEmail(v){return typeof v==='string'&&v.length<=254&&!/[\r\n\x00-\x20\x7f]/.test(v)&&/^[^@]+@[^@]+\.[^@]+$/.test(v);}
 async function load(){
  submit.disabled=true;select.disabled=true;refresh.disabled=true;status.textContent='Checking the current correction contact…';
  try{
   const response=await fetch('/api/correction-contact',{credentials:'omit',cache:'no-store',headers:{Accept:'application/json'}});if(!response.ok)throw Error();
   const data=await response.json();if(!Array.isArray(data.emails)||data.emails.length>20||!data.emails.every(validEmail))throw Error();
   const previous=select.value;addresses=data.emails;select.replaceChildren();
   for(const email of addresses){const option=d.createElement('option');option.value=email;option.textContent=email;select.append(option);}
   if(addresses.includes(previous))select.value=previous;
   select.disabled=!addresses.length;submit.disabled=!addresses.length;
   status.textContent=addresses.length?'Choose a mailbox and prepare your request below. Nothing is sent by this website.':'The owner has not enabled a correction email at the moment. Please check back later.';
  }catch{addresses=[];select.replaceChildren();status.textContent='Correction contacts are temporarily unavailable. Refresh contacts or try again later. Your draft stays on this page.';}
  finally{refresh.disabled=false;}
 }
 refresh.addEventListener('click',load);
 form.addEventListener('submit',async event=>{
  event.preventDefault();if(!form.reportValidity())return;
  const recipient=select.value;if(!addresses.includes(recipient)||!validEmail(recipient)){status.textContent='Refresh contacts before composing your request.';return;}
  let url;try{url=new URL(field('correction-article').value);if(url.protocol!=='https:'||url.origin!==location.origin||url.username||url.password)throw Error();}catch{status.textContent='Use the HTTPS link to the TechnoGalaxy article you want reviewed.';field('correction-article').focus();return;}
  submit.disabled=true;
  // Recheck the current list so a removed mailbox is not used by an older open page.
  try{const r=await fetch('/api/correction-contact',{credentials:'omit',cache:'no-store',headers:{Accept:'application/json'}});const current=await r.json();if(!r.ok||!Array.isArray(current.emails)||!current.emails.includes(recipient)){await load();status.textContent='The correction contact list changed. Select a current mailbox and compose again.';return;}}
  catch{status.textContent='Unable to confirm the current mailbox. Refresh contacts and try again.';submit.disabled=false;return;}
  const title=field('correction-title').value.replace(/[\r\n]/g,' ').trim();
  const body=['Article: '+(title||'See link below'),'Article link: '+url.href,'','Statement to review:',field('correction-claim').value.trim(),'','Suggested correction:',field('correction-suggestion').value.trim(),'','Supporting sources / explanation:',field('correction-sources').value.trim(),'','Please review this correction request against the published sources.'].join('\n');
  location.href='mailto:'+encodeURIComponent(recipient)+'?subject='+encodeURIComponent('Correction request: '+(title||'TechnoGalaxy article'))+'&body='+encodeURIComponent(body);
  status.textContent='A draft was requested in your email app. Review it and press Send there. Delivery has not been confirmed by TechnoGalaxy. If no app opens, copy the mailbox and your request into your preferred email service.';submit.disabled=false;
 });
 load();
})();
