const https=require('node:https');
const fs=require('node:fs');
const fsp=fs.promises;
const path=require('node:path');
const {createHash}=require('node:crypto');
const {pipeline}=require('node:stream/promises');
const {allowed}=require('./release.cjs');

function open(url,source,{signal,range=0,depth=0,timeout=15000}={}){
  return new Promise((resolve,reject)=>{
    if(depth>5||!allowed(url,source,depth>0))throw Error('Refused update URL');
    const headers={'User-Agent':'Infinity-Music-Updater','Accept-Encoding':'identity'};
    if(range)headers.Range='bytes='+range+'-';
    const req=https.get(url,{signal,headers},res=>{
      clearTimeout(connect);
      if([301,302,303,307,308].includes(res.statusCode)){
        res.destroy();
        try{
          if(!res.headers.location)throw Error('Empty redirect');
          resolve(open(new URL(res.headers.location,url).href,source,{signal,range,depth:depth+1,timeout}));
        }catch(e){reject(e)}
        return;
      }
      resolve(res);
    });
    const connect=setTimeout(()=>req.destroy(Error('Connection timeout')),timeout);
    req.on('error',error=>{clearTimeout(connect);reject(error)});
    req.setTimeout(timeout,()=>req.destroy(Error('Timeout')));
  });
}
async function json(url,source,signal){
  const res=await open(url,source,{signal:AbortSignal.any([signal,AbortSignal.timeout(8500)]),timeout:7500});
  if(res.statusCode!==200){
    res.destroy();
    throw Error([403,429].includes(res.statusCode)?'rate':'metadata');
  }
  let data='';
  res.setEncoding('utf8');
  for await(const chunk of res){
    data+=chunk;
    if(data.length>1048576)throw Error('Metadata too large');
  }
  return JSON.parse(data);
}
async function hash(file,signal){
  const h=createHash('sha256');
  for await(const chunk of fs.createReadStream(file,{signal}))h.update(chunk);
  return h.digest('hex');
}
async function matches(file,expected,signal){
  const stat=await fsp.lstat(file).catch(()=>null);
  return !!stat&&stat.isFile()&&stat.size===expected.size&&await hash(file,signal)===expected.sha256;
}
async function download(dir,release,signal,progress,fetchFile=open){
  const {file,source}=release;
  const root=path.join(dir,release.version+'-'+file.sha256);
  await fsp.mkdir(root,{recursive:true,mode:0o700});
  if(!(await fsp.lstat(root)).isDirectory())throw Error('Invalid destination');
  const dest=path.join(root,file.name),part=dest+'.part';
  if(await matches(dest,file,signal))return dest;
  const stat=await fsp.lstat(part).catch(()=>null);
  if(stat&&(!stat.isFile()||stat.nlink!==1))throw Error('Unsafe temporary file');
  let offset=stat?.size||0;
  if(offset>file.size){await fsp.unlink(part);offset=0}
  if(offset<file.size){
    const res=await fetchFile(file.url,source,{signal,range:offset});
    if(res.statusCode===200)offset=0;
    else if(res.statusCode!==206||res.headers['content-range']!=='bytes '+offset+'-'+(file.size-1)+'/'+file.size){
      res.destroy();
      if(res.statusCode===416||res.statusCode===206)await fsp.rm(part,{force:true});
      throw Error('Bad range');
    }
    if(res.headers['content-length']!==undefined&&Number(res.headers['content-length'])!==file.size-offset){
      res.destroy();throw Error('Wrong size');
    }
    let count=offset,last=performance.now(),lastCount=count,rate=0;
    progress(count,0);
    const meter=async function*(input){
      for await(const chunk of input){
        count+=chunk.length;
        if(count>file.size)throw Error('Oversized file');
        const now=performance.now();
        if(now-last>=180||count===file.size){
          const speed=(count-lastCount)*1000/Math.max(1,now-last);
          rate=rate?rate*.7+speed*.3:speed;
          progress(count,rate);
          last=now;lastCount=count;
        }
        yield chunk;
      }
    };
    await pipeline(res,meter,fs.createWriteStream(part,{flags:offset?'a':stat&&stat.size<=file.size?'w':'wx',mode:0o600}),{signal});
    if(count!==file.size)throw Error('Incomplete download');
  }
  progress(file.size,0,true);
  if(!await matches(part,file,signal)){await fsp.unlink(part);throw Error('integrity')}
  signal.throwIfAborted();
  await fsp.rename(part,dest);
  return dest;
}
module.exports={json,hash,download,matches};
