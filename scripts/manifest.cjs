const crypto=require('node:crypto');
const fs=require('node:fs/promises');
const path=require('node:path');
const {github,filename,stable,verifyManifest}=require('../desktop/release.cjs');
const {hash}=require('../desktop/download.cjs');
const config=require('../desktop/update-sources.json');
const {version}=require('../package.json');
async function manifest({dir='dist',base=github.base,key=process.env.UPDATE_PRIVATE_KEY,output='latest.json',publishedAt}={}){
  if(stable(version)!==version)throw Error('Release version must be stable');
  const u=new URL(base);
  if(u.protocol!=='https:'||u.search||u.hash||u.username||u.password||!base.endsWith('/'))throw Error('Invalid base URL');
  const changelog=await fs.readFile('CHANGELOG.md','utf8');
  const releaseNotes=changelog.split(/^## /m).find(sec=>sec.split(/\r?\n/)[0].trim()===version)?.split(/\r?\n/).slice(1).join('\n').trim();
  if(!releaseNotes)throw Error('Missing changelog entry for '+version);
  const doc={version,publishedAt:publishedAt||process.env.RELEASE_DATE||new Date().toISOString(),releaseNotes,platform:'win32',arch:'x64',files:{}};
  for(const kind of ['setup','portable']){
    const name=filename(version,kind),file=path.join(dir,name);
    doc.files[kind]={name,url:base+'v'+version+'/'+name,size:(await fs.stat(file)).size,sha256:await hash(file)};
  }
  if(key){
    const privateKey=crypto.createPrivateKey(key);
    if(privateKey.asymmetricKeyType!=='ed25519')throw Error('Expected an Ed25519 private key');
    doc.signature=crypto.sign(null,Buffer.from(JSON.stringify(doc)),privateKey).toString('base64');
    if(!verifyManifest(doc,config.publicKey))throw Error('Signing key does not match pinned public key');
  }else if(base!==github.base)throw Error('Mirrors require signed metadata');
  const sums=Object.values(doc.files).map(f=>f.sha256+'  '+f.name).join('\n')+'\n';
  await fs.writeFile(path.join(dir,'SHA256SUMS.txt'),sums);
  await fs.writeFile(path.join(dir,output),JSON.stringify(doc,null,2)+'\n');
  return doc;
}
if(require.main===module)manifest().then(m=>console.log('Generated latest.json',m.version,m.signature?'signed':'unsigned')).catch(e=>{console.error(e.message);process.exitCode=1});
module.exports={manifest};
