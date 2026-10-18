import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import {spawnSync} from 'node:child_process';
test('Public staging permits students but rejects backend, source and traversal paths',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'tg-stage-'));try{
 fs.mkdirSync(path.join(dir,'automation'));fs.copyFileSync(new URL('../../automation/stage-public.mjs',import.meta.url),path.join(dir,'automation/stage-public.mjs'));
 const rel='students/index.html';for(const p of [rel,'dist/'+rel]){fs.mkdirSync(path.dirname(path.join(dir,p)),{recursive:true});fs.writeFileSync(path.join(dir,p),'public student page');}
 const check=files=>{fs.writeFileSync(path.join(dir,'automation/public-files.json'),JSON.stringify(files));return spawnSync(process.execPath,['automation/stage-public.mjs','--check-only'],{cwd:dir,encoding:'utf8'});};
 assert.equal(check([rel]).status,0);for(const p of ['cloudflare-admin/src/worker.mjs','src/config.json','../private.txt','/etc/passwd','blogposts/story/article.json']){const result=check([p]);assert.notEqual(result.status,0,p);assert(result.stderr.includes('Invalid public path'),p);}
 fs.writeFileSync(path.join(dir,'dist',rel),'mismatched');assert(check([rel]).stderr.includes('Public copy mismatch'));
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
