// Only invoked for an already published, matching stable GitHub Release.
const path=require('node:path');
const fs=require('node:fs/promises');
const {execFileSync}=require('node:child_process');
const {manifest}=require('./manifest.cjs');
const {version}=require('../package.json');
const {stable,sources,verifyManifest}=require('../desktop/release.cjs');
const {hash}=require('../desktop/download.cjs');
const cfg=require('../desktop/update-sources.json');
const repo='outsider08717/Infinity-Music',tag='v'+version;
async function checkLocal(){
  const doc=JSON.parse(await fs.readFile('dist/latest.json','utf8'));
  if(doc.version!==version||!stable(version)||doc.arch!=='x64'||doc.platform!=='win32')throw Error('Inconsistent build');
  if(cfg.publicKey&&!verifyManifest(doc,cfg.publicKey))throw Error('Missing or invalid pinned signature');
  for(const file of Object.values(doc.files)){
    const location=path.join('dist',file.name);
    if(file.size!==(await fs.stat(location)).size||file.sha256!==await hash(location))throw Error('Hash mismatch');
  }
  return doc;
}
function run(tool,args){
  const env={...process.env};
  delete env.UPDATE_PRIVATE_KEY;
  if(tool==='gh'){
    delete env.AWS_ACCESS_KEY_ID;
    delete env.AWS_SECRET_ACCESS_KEY;
  }else delete env.GH_TOKEN;
  return execFileSync(tool,args,{env,encoding:'utf8',windowsHide:true});
}
async function githubUpload(doc){
  const release=()=>JSON.parse(run('gh',['api','repos/'+repo+'/releases/tags/'+tag]));
  const info=release();
  if(info.tag_name!==tag||info.draft||info.prerelease)throw Error('Release not eligible');
  for(const name of [doc.files.setup.name,doc.files.portable.name,'SHA256SUMS.txt','latest.json']){
    const file=path.join('dist',name),size=(await fs.stat(file)).size,digest='sha256:'+await hash(file);
    const find=()=>release().assets.find(asset=>asset.name===name);
    let asset=find();
    if(!asset){
      run('gh',['release','upload',tag,file,'--repo',repo]);
      asset=find();
    }
    // Never overwrite an existing installer or replace an older release.
    if(!asset||asset.size!==size||asset.digest!==digest||asset.state!=='uploaded')throw Error('Asset verification failed: '+name);
    console.log('Verified '+name);
  }
}
async function syncMirror(){
  const env=process.env;
  const mirror=sources(cfg).find(s=>s.id===env.MIRROR_ID&&s.id!=='github');
  if(!mirror)throw Error('Unknown mirror');
  const endpoint=new URL(env.S3_ENDPOINT);
  if(endpoint.protocol!=='https:'||endpoint.username||endpoint.password||!env.UPDATE_PRIVATE_KEY||
     !/^[\w.-]+(\/[\w.-]+)*$/.test(env.S3_DEST||'')||env.S3_DEST.includes('..'))throw Error('Invalid mirror configuration');
  const doc=await manifest({base:mirror.base,output:'mirror.json'});
  const cp=(from,to,extra=[])=>run('aws',['s3','cp',from,to,'--endpoint-url',endpoint.href,'--only-show-errors',...extra]);
  for(const name of [doc.files.setup.name,doc.files.portable.name,'SHA256SUMS.txt','latest.json']){
    const index=name==='latest.json';
    const key='s3://'+env.S3_DEST+'/'+(index?'':tag+'/')+name;
    const input=path.join('dist',index?'mirror.json':name);
    const output=path.join('.local','verify-'+name);
    cp(input,key,index?['--content-type','application/json','--cache-control','no-cache']:[]);
    cp(key,output);
    if(await hash(output)!==await hash(input))throw Error('Mirror verification failed');
    await fs.unlink(output);
    console.log('Verified mirror '+name);
  }
}
async function release(){
  const env=process.env;
  if(env.GITHUB_EVENT_NAME!=='release'||env.GITHUB_REPOSITORY!==repo||env.RELEASE_TAG!==tag)throw Error('Not a matching release event');
  const doc=await checkLocal();
  if(process.argv.includes('--mirror'))await syncMirror();
  else await githubUpload(doc);
}
if(require.main===module)release().catch(e=>{console.error(e.message);process.exitCode=1});
module.exports={checkLocal};
