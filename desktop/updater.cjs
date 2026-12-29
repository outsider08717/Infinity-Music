const path=require('node:path');
const fs=require('node:fs/promises');
const DAY=86400000;
function createUpdater({app,shell,install,notify,restart,config=require('./update-sources.json'),io,now=Date.now,apply}){
  const dir=path.join(app.getPath('userData'),'updates'),prefsPath=path.join(dir,'preferences.json');
  const current=app.getVersion(),kind=install?.kind||'setup';
  const prefs={automatic:true,autoDownload:false,source:'auto',checked:0,attempt:0,skip:'',later:'',until:0};
  const state={phase:'idle',current,kind,bytes:0,speed:0};
  let release,job,local,disposed=false,schedule,retryAt=0,retries=0,writing=Promise.resolve();
  const sources=()=>require('./release.cjs').sources(config);
  const network=()=>io||require('./download.cjs');
  const ready=fs.readFile(prefsPath,'utf8').then(text=>{
    const data=JSON.parse(text);
    for(const key of Object.keys(prefs))if(typeof data[key]===typeof prefs[key])prefs[key]=data[key];
    if(!config.sources.some(s=>s.id===prefs.source)&&prefs.source!=='github')prefs.source='auto';
    if(data.candidate){
      release=require('./release.cjs').restore(data.candidate,config,kind,current);
      if(release)state.phase='available';
    }
  }).catch(()=>{});
  function save(){
    const text=JSON.stringify({...prefs,candidate:release?require('./release.cjs').cached(release):null});
    return writing=writing.catch(()=>{}).then(async()=>{
      await fs.mkdir(dir,{recursive:true});
      await fs.writeFile(prefsPath+'.new',text);
      await fs.rename(prefsPath+'.new',prefsPath);
    });
  }
  function snapshot(){
    const {automatic,autoDownload,source,checked}=prefs;
    const versions=release?{version:release.version,date:release.date,notes:release.notes,
      size:release.file.size,from:release.source.name,trusted:!!(release.trusted&&install)}:{};
    return {...state,...versions,automatic,autoDownload,source,checked,
      sources:[{id:'github',name:'GitHub'},...config.sources.map(({id,name})=>({id,name}))]};
  }
  function emit(phase,info={},prompt=false){
    Object.assign(state,{phase,error:''},info);
    if(!disposed)notify({...snapshot(),prompt});
  }
  function ordered(){
    return sources().sort((a,b)=>Number(b.id===prefs.source)-Number(a.id===prefs.source));
  }
  function plan(){
    clearTimeout(schedule);
    if(disposed||!prefs.automatic)return;
    let delay=DAY-Math.max(0,now()-prefs.attempt);
    if(retryAt)delay=retryAt-now();
    if(prefs.until>now()&&prefs.later)delay=Math.min(delay,prefs.until-now());
    schedule=setTimeout(()=>automatic().catch(()=>{}),Math.max(10000,Math.min(DAY,delay))).unref();
  }
  function shouldPrompt(){
    return prefs.automatic&&release&&release.version!==prefs.skip&&
      (prefs.later!==release.version||now()>=prefs.until);
  }
  async function automatic(online=false){
    await ready;
    if(disposed||!prefs.automatic||job)return;
    const due=prefs.later&&prefs.until<=now()&&now()-prefs.attempt<DAY;
    if(online&&(!retryAt||retryAt>now()+4*60000))return;
    if(due&&release&&shouldPrompt()&&['available','ready','cancelled'].includes(state.phase)){
      prefs.until=now()+DAY;await save();emit(state.phase,{},true);plan();return;
    }
    if(!online&&(!retryAt||now()<retryAt)&&prefs.attempt&&prefs.attempt<=now()&&now()-prefs.attempt<DAY){plan();return}
    await check(false);
  }
  async function check(manual){
    if(disposed||job)return;
    job=new AbortController();
    let found,success=false,rate=false;
    const signal=job.signal;
    const old=release;
    emit('checking');
    prefs.attempt=now();
    try{
      await save();
      for(const src of ordered()){
        if(signal.aborted)return;
        try{
          const r=await require('./release.cjs').lookup(src,config,kind,current,(url,s)=>network().json(url,s,signal));
          success=true;
          if(r){found=r;break}
          if(src.id==='github')break;
        } catch(e){if(e.message==='rate')rate=true}
      }
      if(signal.aborted)return;
      if(!success)throw Error('No source');
      prefs.checked=now();retryAt=0;retries=0;
      if(prefs.later&&prefs.until<=now()){prefs.later='';prefs.until=0}
      release=found;
      await save();
      if(!found){local=null;emit('latest',{bytes:0,speed:0});return}
      if(old?.version!==found.version||old?.file.sha256!==found.file.sha256)local=null;
      const prompt=!manual&&shouldPrompt();
      if(prompt){prefs.later=found.version;prefs.until=now()+DAY;await save()}
      emit(local?'ready':'available',{bytes:local?found.file.size:0,speed:0},manual||(prompt&&!prefs.autoDownload));
      if(!local&&!manual&&prefs.autoDownload&&prompt){
        job=null;await transfer(true);
      }else if(local&&prompt&&prefs.autoDownload)emit('ready',{},true);
    }catch{
      if(!signal.aborted){
        retryAt=0;
        if(!manual&&!rate&&retries++===0)retryAt=now()+5*60000;
        if(prefs.until<=now()){prefs.later='';prefs.until=0;await save().catch(()=>{})}
        emit('failed',{error:rate?'rate':'check'});
      }
    }finally{job=null;plan()}
  }
  async function transfer(background=false){
    if(job||!release||disposed)return;
    job=new AbortController();
    const signal=job.signal,net=network();
    let failure='download';
    emit('downloading',{bytes:0,speed:0});
    try{
      const alternatives=[release.source,...ordered().filter(s=>s.id!==release.source.id)];
      for(const src of alternatives){
        if(signal.aborted)break;
        let candidate=release;
        if(src.id!==release.source.id){
          try{
            candidate=await require('./release.cjs').lookup(src,config,kind,current,(url,s)=>net.json(url,s,signal));
            if(candidate?.version!==release.version||candidate.file.sha256!==release.file.sha256||candidate.file.size!==release.file.size)continue;
          }catch{continue}
        }
        for(let i=0;i<2&&!signal.aborted;i++){
          try{
            local=await net.download(dir,candidate,signal,(bytes,speed,verifying)=>{
              if(!signal.aborted)emit(verifying?'verifying':'downloading',{bytes,speed});
            });
            signal.throwIfAborted();
            if(candidate.trusted||!release.trusted)release=candidate;
            emit('ready',{bytes:release.file.size,speed:0},background&&shouldNotifyReady());
            return;
          }catch(e){
            if(e.message==='integrity'){failure='integrity';break}
            if(!signal.aborted&&!i)await require('node:timers/promises').setTimeout(550,undefined,{signal}).catch(()=>{});
          }
        }
      }
      emit(signal.aborted?'cancelled':'failed',{error:signal.aborted?'':failure,speed:0});
    }finally{job=null;plan()}
  }
  function shouldNotifyReady(){return prefs.automatic&&prefs.skip!==release.version}
  async function command(action,value){
    await ready;
    if(disposed)return snapshot();
    switch(action){
      case 'state':break;
      case 'online':automatic(true).catch(()=>{});break;
      case 'check':await check(true);break;
      case 'set':{
        const key=value?.key,v=value?.value;
        if(!((['automatic','autoDownload'].includes(key)&&typeof v==='boolean')||
          (key==='source'&&(v==='auto'||sources().some(s=>s.id===v)))))throw Error('Invalid preference');
        const old=prefs[key];prefs[key]=v;
        try{await save()}catch(e){prefs[key]=old;throw e}
        plan();break;
      }
      case 'skip':
      case 'later':
        if(!release||job)break;
        prefs.skip=action==='skip'?release.version:'';
        prefs.later=action==='later'?release.version:'';
        prefs.until=action==='later'?now()+4*60*60000:0;
        await save();plan();break;
      case 'download':
        if(['available','cancelled','failed'].includes(state.phase))await transfer();break;
      case 'cancel':
        if(['downloading','verifying'].includes(state.phase))job?.abort();break;
      case 'folder':
        if(local&&release)shell.showItemInFolder(local);break;
      case 'install':
        if(job||!local||!release?.trusted||!install||state.phase!=='ready')break;
        job=new AbortController();emit('installing');
        try{
          if(!await network().matches(local,release.file,job.signal))throw Error('integrity');
          const run=await (apply||require('./install.cjs').prepare)(local,release,install);
          await restart(run);
        }catch(e){
          if(e.message==='integrity'){local=null;emit('failed',{error:'integrity'})}
          else {emit('manual',{error:'manual'});shell.showItemInFolder(local)}
        }finally{job=null}
        break;
      default:throw Error('Invalid action');
    }
    return snapshot();
  }
  function dispose(){disposed=true;job?.abort();clearTimeout(schedule)}
  return {automatic,command,dispose};
}
module.exports={createUpdater};
