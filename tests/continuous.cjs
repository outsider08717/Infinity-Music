// Run with electron tests/player.cjs --continuous. The source is local
// silent PCM. A slow URL lookup makes an accidental second fetch observable.
const assert=require('node:assert/strict');

function setup(){
  const base=api,src=A.src;
  window.flow={base,src,calls:[],delays:[],wait:260,output:playbackOutput(),
    initial:A,session:scSession,events:[],mode:'ok'};
  api=async (route,params,...args)=>{
    if(route!=='/song/url/v1')return base(route,params,...args);
    const {id,level}=params;
    const {mode}=flow;
    flow.calls.push([id,level]);
    await sleep(flow.wait);
    if(mode==='fail'||(mode==='low'&&level==='lossless'))return {data:[{}]};
    return {data:[{url:src,level}]};
  };
  mediaEvents.addEventListener('playing',()=>{
    if(flow.ended){
      flow.delays.push(performance.now()-flow.ended);
      flow.ended=0;
    }
  });
  flow.arm=()=>{
    // Listen before the synchronous handoff publishes the new active track.
    A.addEventListener('ended',e=>{flow.ended=e.timeStamp},{once:true,capture:true});
    scSeek(A.duration-1.35);
  };
  RM=0;syncRepeat();
  volSet(.38);A.muted=true;
}
module.exports=async({js,until,sleep})=>{
  await js('('+setup.toString()+')()');
  assert.equal(await js('!!upcoming'),false);
  await js("$('#expandPlayer').onclick()");
  await until('!!lyricUI.exitPlayer');
  const ready='!!upcoming?.stream&&spare.readyState>=3';
  for(let i=0;i<4;i++){
    await js('flow.arm();true');
    await until(ready);
    const next=(i+1)%2+1;
    assert.deepEqual(await js('[upcoming.song.id,spare.paused,scSong.id,A.muted,playbackOutput()===flow.output]'),[next,true,3-next,true,true]);
    await until('flow.delays.length==='+ (i+1));
    assert.deepEqual(await js('[CUR.id,scSong.id,A.volume,A.muted,scSession!==flow.session,A===flow.initial,spare.src,!!upcoming,$("#bt1").textContent.includes(CUR.name),playbackOutput()===flow.output]'),
      [next,next,.38,true,true,i%2===1,'',false,true,true]);
    await js("flow.session=scSession;RM=1;syncRepeat();true");
  }
  const stats=await js('({calls:flow.calls,delays:flow.delays})');
  console.log('Natural switches, ended to playing in ms',stats);
  assert.equal(stats.calls.length,4);
  assert.ok(stats.delays.every(t=>t<250));
  // Delayed resolution after a seek back must not fill a stale slot.
  await js('scSeek(210);true');await until('!!upcoming');
  await js('scSeek(50);true');await sleep(400);
  assert.equal(await js('!upcoming&&!spare.src'),true);
  await js("scSeek(206);true");await until(ready);
  await js("RM=2;syncRepeat();true");
  assert.equal(await js('!upcoming&&!spare.src&&A.loop'),true);
  await js('RM=1;syncRepeat();true');await until(ready);
  await js("flow.wait=50;flow.mode='low';localStorage.audioQuality='lossless';prepareNext();true");
  await until(ready);
  assert.deepEqual(await js('flow.calls.slice(-2)'),[[2,'lossless'],[2,'exhigh']]);
  await js('insertNext({...Q[1],id:99});true');await until(ready);
  assert.equal(await js('upcoming.song.id'),99);
  await js("A.pause();true");await until('!upcoming&&!spare.src');
  await js("A.play()");await until(ready);
  await js("window.manual=spare;pk(qi+1)");
  assert.deepEqual(await js("[A===manual,scSong.id,streamLevel,spare.src]"),[true,99,'exhigh','']);
  await js("flow.mode='fail';scSeek(210);true");await until('!!upcoming');await sleep(230);
  assert.equal(await js("!spare.src&&!A.paused&&scSong.id===99"),true);
  await js("flow.mode='ok';pk(qi+1)");
  assert.equal(await js('scSong.id'),2);
  await js("RM=0;syncRepeat();scSeek(213.6);true");
  await until("A.ended&&!scSession");
  assert.equal(await js("!upcoming&&!spare.src&&CUR.id===2"),true);
  console.log('Continuous playback, repeat, end of queue, fallback, insert, pause and seek OK');
};
