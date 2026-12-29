const fs=require('node:fs/promises');
const path=require('node:path');
function playback(dir){
  const fileFor=uid=>path.join(dir,'last-playback.'+(Number.isSafeInteger(uid)&&uid>0?uid:0)+'.json');
  async function save(state) {
    if(!state||!Array.isArray(state.queue)||!Array.isArray(state.history))return;
    const file=fileFor(state.uid);
    const data=JSON.stringify(state);
    if(data.length>16*1024*1024)throw Error('Queue too large');
    await fs.writeFile(file+'.new',data,{mode:0o600});
    await fs.rename(file+'.new',file);
  }
  async function restore(uid){
    try{
      const data=JSON.parse(await fs.readFile(fileFor(uid),'utf8'));
      if(data.uid===uid&&Array.isArray(data.queue)&&Array.isArray(data.history))return data;
    }catch{}
  }
  return {save,restore};
}
module.exports={playback};
