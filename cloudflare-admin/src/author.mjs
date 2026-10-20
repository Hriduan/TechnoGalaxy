import {githubClient,headOf,commitTree} from './github.mjs';
import {originalProfileUpload} from './profile-upload.mjs';
import {fail,sha256,image} from './security.mjs';
import {validateAuthor} from './discovery.mjs';
const filePath='src/author.json';
async function load(api,ref) {
  const file=await api(`/contents/${filePath}?ref=${encodeURIComponent(ref)}`,'GET',undefined,true);
  if(!file?.content)fail(503,'Deploy the author profile source to GitHub before using these settings.');
  try {
    const raw=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(file.content.replace(/\s/g,'')),c=>c.charCodeAt(0))));
    return {profile:validateAuthor(raw),revision:await sha256(JSON.stringify(raw))};
  }catch{fail(503,'The repository author profile is invalid. Repair src/author.json before editing.');}
}
export async function authorView(env,send=fetch) {
  const {api,branch}=githubClient(env,send);return load(api,branch);
}
export async function saveAuthor(env,input,send=fetch) {
  let profile;try{profile=validateAuthor(input.profile);}catch(e){fail(400,e.message);}
  const {api,branch}=githubClient(env,send),{parent,baseTree}=await headOf(api,branch);
  const current=await load(api,parent);
  if(input.revision!==current.revision)fail(409,'The author profile changed. Reload it before saving.');
  const tree=[];
  if(input.imageUpload!=null){
    if(input.imageUpload.existingPath)fail(400,'Upload image bytes, not a file path.');
    const original=input.imageUpload.kind==='original';
    const im=original?originalProfileUpload({...input.imageUpload,alt:input.imageUpload.alt||profile.name}):image({...input.imageUpload,alt:input.imageUpload.alt||profile.name,caption:'Author profile image'},'Author profile image');
    const digest=await sha256(im.data),src=`assets/images/author-profile-${digest}.${original?'jpg':im.extension}`;
    const source=original?`assets/author-originals/author-source-${digest}.${im.extension}`:src;
    profile.image={src,alt:im.alt,...(original?{source}:{})};
    const blob=await api('/git/blobs','POST',{content:im.data,encoding:'base64'});
    tree.push({path:'src/'+source,mode:'100644',type:'blob',sha:blob.sha});
  }else if(profile.image&&(profile.image.src!==current.profile.image?.src||profile.image.source!==current.profile.image?.source))fail(400,'Use the image upload control to select a new profile image.');
  if(JSON.stringify(profile)===JSON.stringify(current.profile))return {...current,message:'No author details changed.'};
  const content=JSON.stringify(profile,null,2)+'\n';
  const blob=await api('/git/blobs','POST',{content,encoding:'utf-8'});
  const commit=await commitTree(api,branch,parent,baseTree,[...tree,{path:filePath,mode:'100644',type:'blob',sha:blob.sha}],'Editorial desk: update public author profile');
  return {profile,revision:await sha256(JSON.stringify(profile)),commit,message:'Author details saved to GitHub. The public profile and inherited article bylines update after the existing site build succeeds.'};
}
