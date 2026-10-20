import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import {spawnSync} from 'node:child_process';
// Resolve only the profile's managed content-addressed file. Source JSON is never rewritten.
export function prepareAuthorImage(root,out,author){
 if(!author.image)return {src:'assets/icons/mark.svg',inlineSrc:null};
 const rel=author.image.source||author.image.src;
 const file=path.join(root,'src',rel);
 if(!fs.existsSync(file))throw Error('Profile source is missing: src/'+rel+'. Refusing to publish a broken portrait.');
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'tg-profile-'));
 try{
  const dest=path.join(tmp,'portrait.jpg');
  const run=spawnSync(process.env.PYTHON||'python3',[path.join(root,'automation/convert-profile.py'),file,dest],{encoding:'utf8',timeout:65000,maxBuffer:1024*1024});
  if(run.status!==0)throw Error('Profile image conversion failed. Install automation/requirements.txt and ffmpeg. '+(run.stderr||run.error?.message||'').slice(-1200));
  const meta=JSON.parse(run.stdout.trim()),bytes=fs.readFileSync(dest);
  if(bytes.length>245760||bytes[0]!==255||bytes[1]!==216)throw Error('Invalid converted profile image');
  const publicSrc=author.image.src.replace(/\.(?:png|webp)$/i,'.jpg');
  const target=path.join(out,publicSrc);fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,bytes);
  author.image={src:publicSrc,alt:author.image.alt};
  return {src:publicSrc,inlineSrc:'data:image/jpeg;base64,'+bytes.toString('base64'),...meta};
 }finally{fs.rmSync(tmp,{recursive:true,force:true})}
}
