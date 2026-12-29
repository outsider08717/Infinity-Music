const fs = require('node:fs/promises');
const path = require('node:path');
function parse(raw='') {
  const cookie={};
  for(const item of String(raw).split(';')){
    const match=/^\s*(MUSIC_U|__csrf|NMTID|MUSIC_A)=([^\s;]{1,8192})\s*$/.exec(item);
    if(match)try {cookie[match[1]]=decodeURIComponent(match[2])}catch{}
  }
  if(cookie.MUSIC_U)delete cookie.MUSIC_A;
  return cookie;
}
function vault(dir, safeStorage) {
  const file=path.join(dir,'music-session.bin');
  async function decode(name){
    const cookie=parse(safeStorage.decryptString(await fs.readFile(name)));
    if(!cookie.MUSIC_U)throw Error('Invalid saved session');
    return cookie;
  }
  async function save(cookie) {
    if(!safeStorage.isEncryptionAvailable()||!cookie.MUSIC_U)throw Error('Credential store unavailable');
    const bytes=safeStorage.encryptString(Object.entries(cookie).map(([k,v])=>k+'='+encodeURIComponent(v)).join(';'));
    const temp=file+'.new';
    await fs.writeFile(temp,bytes,{mode:0o600});
    if((await decode(temp)).MUSIC_U!==cookie.MUSIC_U)throw Error('Credential store verification failed');
    await fs.rename(temp,file);
    await fs.copyFile(file,file+'.backup').catch(()=>{});
  }
  async function load(legacy){
    let cookie={};
    try{cookie=await decode(file)}catch{
      try{
        cookie=await decode(file+'.backup');
        if(cookie.MUSIC_U)await save(cookie);
      }catch{}
    }
    // Do not remove a legacy credential until the protected replacement has been read back.
    if(!cookie.MUSIC_U && legacy){
      cookie=parse(legacy);
      if(cookie.MUSIC_U){
        try{await save(cookie)}catch{return {cookie,stored:false}}
      }
    }
    return {cookie,stored:!!cookie.MUSIC_U};
  }
  async function clear(){
    await fs.rm(file+'.new',{force:true});
    await fs.rm(file+'.backup',{force:true});
    await fs.rm(file,{force:true});
  }
  return {load,save,clear};
}
module.exports={vault,parse};
