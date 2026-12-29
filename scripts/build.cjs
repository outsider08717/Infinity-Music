const path=require('node:path');
const fs=require('node:fs');
const {execFileSync}=require('node:child_process');
const {manifest}=require('./manifest.cjs');
const {sources}=require('../desktop/release.cjs');
const config=require('../desktop/update-sources.json');
const csc=path.join(process.env.SystemRoot,'Microsoft.NET','Framework64','v4.0.30319','csc.exe');
const options={stdio:'inherit',windowsHide:true,env:{...process.env}};
delete options.env.UPDATE_PRIVATE_KEY;
async function build(){
  sources(config);
  fs.mkdirSync('.local/helper',{recursive:true});
  execFileSync(csc,['/nologo','/target:winexe','/optimize+','/platform:x64','/codepage:65001','/out:'+path.resolve('.local/helper/InfinityUpdate.exe'),path.resolve('scripts/InfinityUpdate.cs')],options);
  if(process.argv.includes('--helper'))return;
  const cli=require.resolve('electron-builder/out/cli/cli.js');
  execFileSync(process.execPath,[cli,'--win','--x64','--publish','never'],options);
  const doc=await manifest();
  console.log('Built '+doc.version+(doc.signature?' (signed manifest)':' (unsigned, manual install only)'));
}
build().catch(e=>{console.error(e.message);process.exitCode=1});
