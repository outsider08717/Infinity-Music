const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const vm=require('node:vm');
const {createMusic}=require('../desktop/netease/service.cjs');
const {routes}=require('../desktop/netease/routes.cjs');
const {vault}=require('../desktop/netease/vault.cjs');
const reporter=require('../app/listen.cjs');
const {startup,target}=require('../desktop/startup.cjs');
const {playback}=require('../desktop/playback.cjs');
const safeStorage={isEncryptionAvailable:()=>true,encryptString:x=>Buffer.from(Buffer.from(x).toString('base64')),decryptString:x=>Buffer.from(x.toString(),'base64').toString()};
async function temp(t){
  await fs.mkdir('.local',{recursive:true});
  const dir=await fs.mkdtemp(path.resolve('.local','music-'));
  t.after(()=>fs.rm(dir,{recursive:true,force:true}));
  return dir;
}
test('all existing renderer routes have local handlers, no relay URL in runtime',async()=>{
  const source=(await Promise.all(['app/index.html','app/lyrics.js','app/controls.js','main.js','preload.js','app/listen.cjs'].map(f=>fs.readFile(f,'utf8')))).join('\n');
  assert.doesNotMatch(source,/onrender\.com|KEEP_MS|API_HOST|localStorage\.clear\(\)/i);
  const paths=new Set([...source.matchAll(/(?:api|accountRequest|read|fetchAll)\((?:q,)?\s*'(\/[\w/]+)'/g)].map(m=>m[1]));
  for(const route of paths)assert.ok(Object.hasOwn(routes,route)||route.startsWith('/login/qr/'),route);
  assert.equal(paths.size,36);
});
test('fixed destinations, types, playlist response shape, access-controlled qualities',async t=>{
  const seen=[];
  const music=createMusic({dir:await temp(t),safeStorage,send:async(uri,q,session,mode)=>{
    seen.push({uri,q,mode});
    return {status:200,body:{code:200,playlist:{trackIds:[{id:1},{id:2},{id:3}]},cookie:'fixture'}};
  }});
  assert.equal((await music.call('/proxy',{url:'https://invalid.example'})).code,400);
  for(const level of ['standard','exhigh','lossless','hires']){
    await music.call('/song/url/v1',{id:1,level,proxy:'irrelevant',unblock:true});
    assert.deepEqual(seen.at(-1).q,{ids:'[1]',level,encodeType:'flac'});
  }
  await assert.rejects(music.call('/album',{id:'../1'}));
  await assert.rejects(music.call('/song/url/v1',{id:4,level:'unsafe'}));
  for(const like of [true,false]){
    const result=await music.call('/like',{id:2,like});
    assert.equal(seen.at(-1).q.like,like);assert.equal(result.cookie,undefined);
  }
  for(const op of ['add','del']){
    const r=await music.call('/playlist/tracks',{op,pid:13,tracks:'1,2'});
    assert.equal(r.body.code,200);assert.equal(seen.at(-1).q.op,op);
  }
  await music.call('/playlist/track/all',{id:1,limit:1,offset:1});
  assert.equal(seen.at(-1).q.c,'[{"id":2}]');
  await music.call('/lyric/new',{id:1});
  assert.equal(seen.at(-1).q.yv,0);
  for(const type of [1,10,100,1000]){
    await music.call('/cloudsearch',{type,keywords:'test',limit:12});
    assert.equal(seen.at(-1).q.type,type);
  }
});
test('legacy credentials survive migration, storage failure never permits deleting the original',async t=>{
  const dir=await temp(t);
  const old='MUSIC_U=sample%3D; __csrf=test; other=drop';
  const v=vault(dir,safeStorage);
  assert.equal((await v.load(old)).stored,true);
  assert.deepEqual((await v.load(old)).cookie,{MUSIC_U:'sample=',__csrf:'test'});
  assert.doesNotMatch(await fs.readFile(path.join(dir,'music-session.bin'),'utf8'),/MUSIC_U/);
  await fs.writeFile(path.join(dir,'music-session.bin'),'corrupt');
  assert.equal((await v.load()).cookie.MUSIC_U,'sample=');
  await v.clear();
  assert.equal((await vault(dir,{isEncryptionAvailable:()=>false}).load(old)).stored,false);
});
test('playlist header shares in-flight request and IPC discards expanded tracks',async t=>{
  let fetches=0;
  const m=createMusic({dir:await temp(t),safeStorage,send:async(uri,params)=>{
    if(uri.endsWith('playlist/detail')){
      fetches++;
      await new Promise(resolve=>setTimeout(resolve,10));
      return {status:200,body:{code:200,playlist:{trackIds:[{id:2}],tracks:[{id:2}],id:1,trackCount:1}}};
    }
    return {status:200,body:{code:200,songs:[{id:2,name:'Fixture',ar:[],unneeded:true}]}};
  }});
  await m.initialize();
  const [header,page]=await Promise.all([m.call('/playlist/detail',{id:1}),m.call('/playlist/track/all',{id:1,limit:10})]);
  assert.equal(fetches,1);assert.equal(header.playlist.trackCount,1);
  assert.equal(header.playlist.tracks,undefined);assert.equal(page.songs[0].unneeded,undefined);
});
test('QR session, restart, refresh, logout and no cookie returned to page',async t=>{
  const dir=await temp(t);
  const send=async(uri,q,cookie)=>{
    const res=(body,cookies='')=>({status:200,body,cookies});
    if(uri.endsWith('unikey'))return res({code:200,unikey:'demo'});
    if(uri.endsWith('client/login'))return res({code:803},'MUSIC_U=test1');
    if(uri.endsWith('refresh'))return res({code:200},'MUSIC_U=test2');
    return cookie.MUSIC_U==='test2'?res({code:200,profile:{userId:1}}):res({code:301});
  };
  const m=createMusic({dir,safeStorage,send});
  await m.call('/login/qr/key');
  assert.equal((await m.call('/login/qr/check',{key:'different'})).code,800);
  assert.match((await m.call('/login/qr/create',{key:'demo'})).data.qrimg,/^data:image/);
  assert.deepEqual(await m.call('/login/qr/check',{key:'demo'}),{code:803,stored:true});
  const m2=createMusic({dir,safeStorage,send});
  assert.equal((await m2.initialize()).signed,true);
  assert.equal((await m2.call('/user/account')).profile.userId,1);
  assert.equal(await m2.call('/logout'),true);
  assert.equal((await createMusic({dir,safeStorage,send}).initialize()).signed,false);
});
test('listening clock discounts pause, buffering, failed load, scrubbing and duplicate flush',async()=>{
  const html=await fs.readFile('app/index.html','utf8');
  const code=html.slice(html.indexOf('let scList='),html.indexOf("window.addEventListener('beforeunload',()=>scFlush"));
  const events={},records=[];
  let now=0;
  const A={duration:180,currentTime:0,paused:false,seeking:false,readyState:4,addEventListener:(k,f)=>events[k]=f};
  const ctx={A,mediaEvents:A,ck:true,me:{userId:9},performance:{now:()=>now},crypto,W:{listen:async r=>{records.push(r);return false}}};
  vm.runInNewContext(code+'\nthis.listen={scLoad,scTick,scSeek,scFlush}',ctx);
  const l=ctx.listen;
  const tick=(t,ms)=>{now+=ms;A.currentTime=t;l.scTick(t)};
  l.scLoad({id:12,d:180000},123);
  tick(0,5000);events.playing();tick(3,3000);
  events.pause();tick(3,10000);events.playing();tick(4,1000);
  events.waiting();tick(4,10000);events.playing();
  A.seeking=true;l.scSeek(150);events.seeking();tick(150,5000);A.seeking=false;events.seeked();
  tick(153,3000);l.scFlush('playlist');l.scFlush('quit');
  assert.equal(records.length,1);assert.equal(records[0].time,7);assert.equal(records[0].sourceid,'123');
  l.scLoad({id:11,d:180000},0);events.error();l.scFlush('quit');assert.equal(records.length,1);
  A.currentTime=0;A.loop=true;l.scLoad({id:19,d:180000},0);events.playing();tick(179.8,179800);
  A.currentTime=0;A.seeking=true;now+=210;events.seeking();A.seeking=false;events.seeked();
  tick(6,6000);l.scFlush('ended');
  assert.deepEqual(records.map(r=>r.reason),['playlist','loop','ended']);
  assert.notEqual(records[1].session,records[2].session);
  l.scLoad({id:1},0);events.playing();tick(16,10000);ctx.me.userId=11;l.scFlush('quit');assert.equal(records.length,3);
});
test('reporting checks business receipt, deduplicates, only retries confirmed failure',async()=>{
  let calls=0;
  const rec={id:1,sourceid:'30',source:'list',reason:'next',uid:2,time:15,total:200,session:crypto.randomUUID()};
  const cookie={MUSIC_U:'demo'},current=()=>({uid:2,cookie});
  const report=reporter(async(uri,data,_,mode)=>{
    assert.equal(uri,'/api/feedback/weblog');
    const {json}=JSON.parse(data.logs)[1];assert.equal(json.time,15);
    if(++calls===1){assert.equal(mode,'log');throw Object.assign(Error(),{code:'ENOTFOUND'})}
    return {status:200,body:{code:200,data:'success'}};
  },false,async()=>{});
  assert.equal(await report(rec,()=>null),false);
  assert.equal(await report({...rec,uid:3},current),false);
  assert.equal(await report(rec,current),true);
  assert.equal(await report(rec,current),false);assert.equal(calls,2);
  for(const body of [{},{code:200,success:false},{code:403},{code:200,details:{play:{code:403}}}])
    assert.equal(await reporter(async()=>({status:200,body}))(rec,current),false);
  let attempts=0;
  assert.equal(await reporter(async()=>{attempts++;throw Error('timeout')})(rec,current),false);
  assert.equal(attempts,1);
});
test('saved queue is scoped to account and recoverable after restart',async t=>{
  const dir=await temp(t);
  const state={uid:7,history:[{id:1}],queue:[{id:2}],time:8,volume:0.75};
  await playback(dir).save(state);
  assert.equal(await playback(dir).restore(3),undefined);
  await playback(dir).save({...state,uid:3,history:[]});
  assert.deepEqual(await playback(dir).restore(7),state);
});
test('Windows login uses original portable path, reports OS state, no write on read',()=> {
  const app={isPackaged:true},file='D:\\应用 文件夹\\播放.exe';
  const portable=target(app,{PORTABLE_EXECUTABLE_FILE:file,PORTABLE_EXECUTABLE_DIR:'D:\\应用 文件夹'},'C:\\temp\\extract.exe');
  assert.deepEqual(portable,{kind:'portable',file});
  assert.equal(target(app,{},file).kind,'setup');
  assert.equal(target(app,{PORTABLE_EXECUTABLE_FILE:'relative.exe'}),null);
  assert.equal(target({isPackaged:false},{},file),null);
  if(process.platform!=='win32')return;
  let setting,writes=0;
  app.getLoginItemSettings=({path})=>({openAtLogin:setting?.path===path&&setting.openAtLogin});
  app.setLoginItemSettings=s=>{setting=s;writes++};
  assert.equal(startup(app,undefined,portable).enabled,false);assert.equal(writes,0);
  assert.equal(startup(app,true,portable).enabled,true);assert.equal(setting.path,file);
  assert.equal(startup(app,false,portable).enabled,false);assert.equal(writes,2);
  assert.throws(()=>startup(app,'true',portable));
  app.getLoginItemSettings=()=>({openAtLogin:true,executableWillLaunchAtLogin:false});
  assert.equal(startup(app,true,portable).failed,true);
});
