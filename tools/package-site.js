// One archive, directly uploadable contents, with sources/tools for future edits.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{execFileSync}=require('node:child_process');
const destination=path.resolve(process.argv[2]||'GameVerse-All-In-One.zip');
execFileSync(process.execPath,['tools/build-catalog.js'],{stdio:'inherit'});
execFileSync(process.execPath,['tools/check-build.js'],{stdio:'inherit'});
const staging=fs.mkdtempSync(path.join(os.tmpdir(),'gameverse-package-'));
try{
 for(const name of fs.readdirSync('.')){
  if(['_site','.git','node_modules'].includes(name)||name.endsWith('.zip'))continue;
  fs.cpSync(name,path.join(staging,name),{recursive:true});
 }
 // Confirm archive root includes the complete deployment, not an enclosing folder.
 for(const name of ['index.html','build.json','site.config.json','README.md','assets','games','site','tools','.github'])if(!fs.existsSync(path.join(staging,name)))throw Error('Missing '+name);
 fs.rmSync(destination,{force:true});execFileSync('zip',['-q','-r',destination,'.'],{cwd:staging,stdio:'inherit'});
 console.log('Created one direct-upload archive: '+path.basename(destination));
}finally{fs.rmSync(staging,{recursive:true,force:true})}
