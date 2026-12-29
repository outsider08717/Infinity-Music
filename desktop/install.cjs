const fs=require('node:fs/promises');
const path=require('node:path');
const {spawn}=require('node:child_process');
async function prepare(file,release,install){
  if(!release.trusted||!['portable','setup'].includes(install.kind))throw Error('Unverified');
  const target=install.file;
  const stat=await fs.lstat(target);
  if(!stat.isFile()||stat.nlink!==1)throw Error('Invalid target');
  if(install.kind==='portable'){
    if(!(stat.mode&0o200))throw Error('Read only');
    const probe=await fs.mkdtemp(path.join(path.dirname(target),'.infinity-write-'));
    await fs.rmdir(probe);
  }
  const dir=await fs.mkdtemp(path.join(path.dirname(file),'apply-'));
  const helper=path.join(dir,'InfinityUpdate.exe');
  await fs.copyFile(path.join(process.resourcesPath,'InfinityUpdate.exe'),helper,fs.constants.COPYFILE_EXCL);
  const args=[String(process.pid),install.kind,file,target,release.file.sha256,String(release.file.size)];
  return ()=>new Promise((resolve,reject)=>{
    const env={...process.env};
    for(const k of Object.keys(env))if(k.startsWith('PORTABLE_EXECUTABLE_'))delete env[k];
    const child=spawn(helper,args,{cwd:dir,env,detached:true,windowsHide:true,stdio:'ignore',shell:false});
    child.once('error',reject);
    child.once('spawn',()=>{child.unref();resolve()});
  });
}
module.exports={prepare};
