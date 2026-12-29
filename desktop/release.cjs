const valid=require('semver/functions/valid');
const gt=require('semver/functions/gt');
const crypto=require('node:crypto');
const repo='outsider08717/Infinity-Music';
const github={id:'github',name:'GitHub',base:'https://github.com/'+repo+'/releases/download/',index:'https://api.github.com/repos/'+repo+'/releases/latest'};
const digest=/^[a-f0-9]{64}$/;
const filename=(version,kind)=>'Infinity-Music-'+version+'-'+({setup:'Setup',portable:'Portable'})[kind]+'.exe';
function stable(tag){
  if(typeof tag!=='string'||!/^v?\d+\.\d+\.\d+$/.test(tag))return null;
  return valid(tag);
}
function sources(cfg){
  const all=[github];
  for(const s of cfg.sources){
    const u=new URL(s.base);
    if(!cfg.publicKey||!/^[-\w]{1,32}$/.test(s.id)||all.some(a=>a.id===s.id)||
      u.protocol!=='https:'||u.username||u.password||u.search||u.hash||!u.href.endsWith('/')||
      typeof s.name!=='string'||!s.name.trim()||s.name.length>40)throw Error('Invalid update source');
    all.push({...s,base:u.href,index:u.href+'latest.json'});
  }
  return all;
}
function allowed(url,source,redirect=false){
  const u=new URL(url);
  if(u.protocol!=='https:'||u.username||u.password||u.hash||/%(?:2f|5c|2e|25)/i.test(u.pathname))return false;
  if(u.href===source.index||u.href.startsWith(source.base))return true;
  return redirect&&source.id==='github'&&['https://release-assets.githubusercontent.com','https://objects.githubusercontent.com'].includes(u.origin);
}
function notes(text){
  let skip=false,fenced=false;
  const result=[];
  for(let line of String(text||'').slice(0,48000).split(/\r?\n/)){
    line=line.trim();
    if(/^(\x60\x60\x60|~~~)/.test(line)){fenced=!fenced;continue}
    if(fenced)continue;
    if(/^#{1,6}\s/.test(line)){
      skip=/安装|下载|反馈|致谢|构建|校验|使用方法|注意事项|交流群|install|support|feedback|checksums?|downloads?|contact|assets|how to/i.test(line);
      if(skip||/更新内容|changelog|what.s new/i.test(line))continue;
    }
    if(skip||!line||/^(\||---)|QQ\s*群|群号|SHA-?256|[a-f0-9]{64}|\.exe\b|<[^>]*>/i.test(line))continue;
    const cleaned=line.replace(/!?\[([^\]]+)\]\([^)]+\)/g,'$1').replace(/https?:\/\/\S+/g,'')
      .replace(/^[#>*+-]+\s*/,'').replace(/\*\*|__|\x60/g,'').trim();
    if(cleaned)result.push(cleaned);
  }
  return result.join('\n').slice(0,12000);
}
function verifyManifest(manifest,key){
  if(!key||!manifest||typeof manifest.signature!=='string')return false;
  const {signature,...body}=manifest;
  try{
    const publicKey=crypto.createPublicKey(key);
    return publicKey.asymmetricKeyType==='ed25519'&&crypto.verify(null,Buffer.from(JSON.stringify(body)),publicKey,Buffer.from(signature,'base64'));
  }catch{return false}
}
function validate(file,kind,version,source){
  if(!file||file.name!==filename(version,kind)||typeof file.url!=='string'||!allowed(file.url,source)||
     !Number.isSafeInteger(file.size)||file.size<=0||file.size>1024**3||!digest.test(file.sha256))throw Error('Invalid asset');
  if(source.id==='github'){
    if(!['v'+version,version].some(tag=>file.url===github.base+tag+'/'+file.name))throw Error('Invalid GitHub path');
  }else if(file.url!==source.base+'v'+version+'/'+file.name)throw Error('Invalid mirror path');
  return file;
}
function parseManifest(doc,source,key,kind){
  if(!verifyManifest(doc,key))throw Error('Signature mismatch');
  const v=stable(doc.version);
  if(!v||doc.version!==v||doc.platform!=='win32'||doc.arch!=='x64'||!Number.isFinite(Date.parse(doc.publishedAt)))throw Error('Invalid manifest');
  for(const type of ['setup','portable'])validate(doc.files?.[type],type,v,source);
  return {version:v,date:doc.publishedAt,notes:notes(doc.releaseNotes),file:doc.files[kind],trusted:true,source,manifest:doc};
}
async function lookup(source,config,kind,current,get){
  const doc=await get(source.index,source);
  if(source.id!=='github'){
    const r=parseManifest(doc,source,config.publicKey,kind);
    return gt(r.version,current)?r:null;
  }
  const v=stable(doc.tag_name);
  if(!doc.tag_name)throw Error('Missing release tag');
  if(doc.draft||doc.prerelease||!v||!gt(v,current))return null;
  const name=filename(v,kind);
  const asset=doc.assets?.find(a=>a.name===name&&(!a.state||a.state==='uploaded'));
  if(!asset||asset.browser_download_url!==github.base+doc.tag_name+'/'+name)throw Error('No compatible release');
  const result={version:v,date:doc.published_at,name:String(doc.name||''),notes:notes(doc.body),source};
  const manifest=doc.assets.find(a=>a.name==='latest.json');
  if(config.publicKey&&manifest){
    const url=github.base+doc.tag_name+'/latest.json';
    if(manifest.browser_download_url!==url)throw Error('Bad manifest URL');
    const signed=parseManifest(await get(url,source),source,config.publicKey,kind);
    if(signed.version!==v||signed.file.size!==asset.size||signed.file.url!==asset.browser_download_url||
       (asset.digest&&asset.digest!=='sha256:'+signed.file.sha256))throw Error('Inconsistent release');
    return {...signed,name:result.name};
  }
  const sha=String(asset.digest||'').match(/^sha256:([a-f0-9]{64})$/i)?.[1]?.toLowerCase();
  const file=validate({name,url:asset.browser_download_url,size:asset.size,sha256:sha},kind,v,source);
  return {...result,file,trusted:false};
}
// Persist only the necessary metadata. Trust is always recomputed from the pinned key.
function cached(r){
  if(!r)return null;
  if(r.trusted)return {id:r.source.id,manifest:r.manifest};
  return {id:'github',version:r.version,date:r.date,notes:r.notes,file:r.file};
}
function restore(data,config,kind,current){
  const source=sources(config).find(s=>s.id===data.id);
  if(!source)return;
  if(data.manifest){
    const result=parseManifest(data.manifest,source,config.publicKey,kind);
    return gt(result.version,current)?result:undefined;
  }
  if(source!==github||stable(data.version)!==data.version||!gt(data.version,current))return;
  const file=validate(data.file,kind,data.version,source);
  return {version:data.version,file,date:data.date,notes:notes(data.notes),trusted:false,source};
}
module.exports={github,filename,stable,sources,allowed,notes,lookup,verifyManifest,parseManifest,cached,restore};
