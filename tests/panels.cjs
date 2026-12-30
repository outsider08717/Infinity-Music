// Offline interaction and regression checks. Only --routing touches actual
// output endpoints, using silent test audio. No device names are recorded.
const assert=require('node:assert/strict');

function fakeDevices(){
  const hardware=new EventTarget(),graph=playbackOutput();
  Object.defineProperty(navigator,'mediaDevices',{value:hardware});
  const device=(deviceId,label)=>({deviceId,label,kind:'audiooutput'});
  const base=[device('default','Default'),device('communications','Calls'),
    {kind:'audioinput',deviceId:'microphone',label:'never show this'}];
  const group=[device('monitor','桌面扬声器'),device('phones','蓝牙耳机'),device('usb','USB 音频接口')];
  const fixture=window.ports={group,visible:group,selected:'',enumerated:0,fail:false};
  hardware.enumerateDevices=async()=>{
    fixture.enumerated++;
    if(fixture.fail)throw Error('unavailable');
    return base.concat(fixture.visible);
  };
  Object.defineProperties(graph,{
    sinkId:{get:()=>fixture.selected},
    setSinkId:{value:async id=>{
      if(id==='broken')throw new DOMException('Unavailable','NotFoundError');
      await sleep(20);fixture.selected=id;
    }}
  });
  fixture.change=visible=>{
    fixture.visible=visible;hardware.dispatchEvent(new Event('devicechange'));
  };
}
async function routing({js,click,until,sleep,key}){
  const before=await js('A.currentTime');
  await click('#expandPlayer');await until('!!lyricUI.exitPlayer');await sleep(590);
  await click('#vi');await until("!!$('#mnu.outputs a')");
  const count=await js("$$('#mnu.outputs a').length");
  assert.equal(await js("playbackOutput() instanceof AudioContext&&playbackOutput().sinkId===''"),true);
  if(count>1){
    await sleep(445);await click('#mnu a:nth-child(2)');
    await until("!!playbackOutput().sinkId&&!!$('#mnu a:nth-child(2)[aria-checked=true]')");
    await keylessClose();
    await click('#vi');await until("!!$('#mnu a:nth-child(2)[aria-checked=true]')");
    await sleep(470);await click('#mnu a:first-child');
    await until("playbackOutput().sinkId===''&&!!$('#mnu a:first-child[aria-checked=true]')");
  }
  async function keylessClose(){await js('mcl(true)')}
  assert.ok(await js('!A.paused&&A.currentTime>'+before));
  await key('Escape');await until('!playerMenu');
  assert.ok(await js("!!document.fullscreenElement&&!!lyricUI.exitPlayer"));
  await key('Escape');await until('!document.fullscreenElement&&!lyricUI.exitPlayer');
  console.log('Output round trip OK, physical device count',count-1);
}

async function shuffle({js,click,until,sleep}){
  await js(`lyT();A.pause();window.silence=A.src;
    api=async (uri)=>uri==='/song/url/v1'?{data:[{url:silence,level:'lossless'}]}:{};
    LS.s=Array.from({length:12},(_,j)=>({...CUR,id:20+j,name:'Song '+(j+1)}));
    LS.q=LS.s.slice().reverse();LS.p17=LS.s.slice();
    window.pinned=(key,i)=>{const r=Math.random;try{Math.random=()=>0;pl(key,i)}finally{Math.random=r}};
    window.queueCheck=()=>[SHF,$('#bsh').classList.contains('on'),$('#bsh').getAttribute('aria-pressed'),qi,CUR===Q[qi],Q.map(s=>s.id)];
    true`);
  await sleep(730);await click('#bsh');
  const source=await js("LS.s.map(s=>s.id)");
  for(const key of ['s','q','p17']){
    const original=await js('LS.'+key+'.map(s=>s.id)');
    for(const selected of [0,6,11]){
      const [on,lit,pressed,position,correct,ids]=await js('pinned("'+key+'",'+selected+');queueCheck()');
      assert.deepEqual([on,lit,pressed,position,correct],[true,true,'true',0,true]);
      assert.equal(ids[0],original[selected]);assert.notDeepEqual(ids,original);
      assert.notEqual(ids[1],original[(selected+1)%ids.length]);
      assert.deepEqual([...ids].sort((a,b)=>a-b),source);
      assert.deepEqual(await js('LS.'+key+'.map(s=>s.id)'),original);
      await js('pk(qi+1)');
      assert.equal(await js('CUR.id'),ids[1]);
    }
  }
  assert.deepEqual(await js("shufQ();[SHF,Q.map(s=>s.id),CUR===Q[qi]]"),[false,source,true]);
  assert.deepEqual(await js("shufK('s');[SHF,qi,CUR===Q[0],RM,!!$('#bsh.on')]"),[true,0,true,1,true]);
  assert.deepEqual(await js("pinned('s',4);insertNext(LS.s[6]);[Q[1].id,LS.s.length,queueOrder().length]"),[26,12,13]);
  assert.deepEqual(await js("pk(1);shufQ();[Q[qi].id,qi,Q[qi+1].id,LS.s.length]"),[26,5,25,12]);
  await js("shufQ();LS.single=[LS.s[0]];pl('single',0);true");
  await until('!A.paused');
  assert.deepEqual(await js('queueCheck()'),[true,true,'true',0,true,[20]]);
  assert.equal(await js('scList'),0);
  assert.deepEqual(await js("appendSongs(LS.single,[LS.s[1],LS.s[2]]);[Q[qi]===CUR,Q.length,queueOrder().length]"),[true,3,3]);
  assert.deepEqual(await js("shufQ();Q.map(s=>s.id)"),[20,21,22]);
  assert.deepEqual(await js("shufQ();insertNext(LS.s[3]);appendSongs(LS.single,LS.s.slice(4,9));[Q[1].id,Q.length,LS.single.length,queueOrder().length]"),[23,9,8,9]);
  assert.deepEqual(await js("shufQ();Q.map(s=>s.id)"),[20,23,21,22,24,25,26,27,28]);
  console.log('Shuffle: 9 pinned selections + next, restored order, insert, duplicate and single-track queues OK');
}

async function panels({js,click,key,until,sleep,win,shot,layout,reduced,wc}){
  const open=async (selector,kind)=>{
    await click(selector);await until("!!$('#mnu.player-menu.on."+kind+"')");
    await sleep(reduced?50:440);
    const bounds=await js(`(()=>{const m=$('#mnu'),r=m.getBoundingClientRect();return r.x>=0&&r.y>=0&&r.bottom<=innerHeight&&r.right<=innerWidth&&m.scrollWidth===m.clientWidth})()`);
    assert.equal(bounds,true,kind+' bounds');
    if(kind!=='outputs')assert.equal(await js("$('#mnu').getBoundingClientRect().bottom<=$('#lvt').getBoundingClientRect().top"),true);
  };
  const close=async()=>{
    await key('Escape');
    await until("!playerMenu&&!menuOrigin&&!$('#mnu').childElementCount");
  };
  win.setContentSize(1280,812);win.center();
  await js('('+fakeDevices.toString()+')()');
  await js('('+require('./artwork.cjs').pictures.toString()+')()');
  await js('selectFixture(0);volSet(.26);true');
  await until("$('#lvi').complete&&$('#bi').complete&&!!$('#lb0')");await sleep(900);
  assert.equal(await js("performance.getEntriesByType('resource').some(r=>/panels\\.(mjs|css)|output\\.mjs/.test(r.name))"),false);
  await open('#lva','links');
  assert.deepEqual(await js("$$('#mnu small').map(x=>x.textContent)"),['Far From Here','Mira Reed']);
  await shot('links-normal');await close();
  assert.equal(await js("document.activeElement.id"),'lva');
  await key('Enter');await until("!!$('#mnu.links.on a:focus')");
  await key('Down');assert.ok(await js("!!$('#mnu a:nth-child(2):focus')"));
  await close();
  await click('#expandPlayer');await until('!!lyricUI.exitPlayer');await sleep(600);
  await layout();
  await shot('release-full');
  await click('#playerWindow');await until('!document.fullscreenElement');await sleep(600);
  await open('#lva','links');await shot('links-window');
  await open('#lymore','more');
  assert.equal(await js("$$('#mnu a').length"),8);
  await shot('more-window');await close();
  assert.equal(await js('ports.enumerated'),0);
  await open('#vi','outputs');
  assert.equal(await js("$$('#mnu a').length"),4);
  await click('#mnu a:nth-child(2)');
  await until("ports.selected==='monitor'&&!!$('#mnu a:nth-child(2)[aria-checked=true]')");
  await shot('outputs-window');
  await js("selectFixture(1);true");
  assert.equal(await js("$('#mnu header b').textContent"),'Tidal Glass');
  await sleep(850);await shot('outputs-blue');
  const point=await js(`(()=>{const r=$('#mnu a:nth-child(2)').getBoundingClientRect();return {x:Math.round(r.left+20),y:Math.round(r.top+18),to:Math.round(r.left+r.width*.72)}})()`);
  wc.sendInputEvent({type:'mouseDown',x:point.x,y:point.y,button:'left',clickCount:1});
  wc.sendInputEvent({type:'mouseMove',x:point.to,y:point.y,modifiers:['leftButtonDown']});
  wc.sendInputEvent({type:'mouseUp',x:point.to,y:point.y,button:'left',clickCount:1});
  await until('Math.abs(A.volume-.72)<.012');
  await close();
  assert.equal(await js('!!lyricUI.exitPlayer'),true);
  await js("ports.change(ports.group.slice(1));playbackOutput().dispatchEvent(new Event('error'));true");
  await until("ports.selected===''");
  const n=await js('ports.enumerated');
  await js("ports.change([...ports.group,{kind:'audiooutput',deviceId:'broken',label:'<img id=unsafe>失效设备'}])");await sleep(80);
  assert.equal(await js('ports.enumerated'),n);
  await open('#vi','outputs');
  assert.equal(await js("!!$('#unsafe')"),false);
  await js("$('#mnu a:nth-child(2)').click();$('#mnu a:nth-child(3)').click();true");
  await until("ports.selected==='phones'&&!!$('#mnu a:nth-child(3)[aria-checked=true]')");
  await js("$('#mnu a:nth-child(2)').click();playbackOutput().dispatchEvent(new Event('error'));true");
  await until("ports.selected==='monitor'");await sleep(80);
  assert.equal(await js("ports.selected"),'monitor');
  await js("ports.change(ports.visible.filter(x=>x.deviceId!=='monitor'))");
  await until("ports.selected===''&&!!$('#mnu a:first-child[aria-checked=true]')");
  await click('#mnu a:last-child');
  assert.equal(await js("!!$('#mnu a:first-child[aria-checked=true]')&&ports.selected===''"),true);
  await close();
  await js("ports.fail=true");await open('#vi','outputs');
  assert.ok(await js("!!$('#mnu p[role=status]')"));
  await close();await js('ports.fail=false');
  await js("Object.assign(CUR,{ar:'Mira Reed / Guest',arids:[101,103]});ui(CUR);true");
  await open('#lva','links');
  assert.deepEqual(await js("$$('#mnu small').map(x=>x.textContent)"),['Far From Here','Mira Reed','Guest']);
  await js('selectFixture(0);true');await until('!playerMenu');
  await js("window.targets=[];window.realGo=go;go=r=>targets.push(r);true");
  await open('#lva','links');await click('#mnu a:first-child');
  await js('selectFixture(1);true');await open('#lva','links');await click('#mnu a:last-child');
  assert.deepEqual(await js('targets'),[{t:'album',id:72},{t:'artist',id:103}]);
  await js("go=realGo;true");
  win.setContentSize(900,600);await sleep(460);
  await open('#lymore','more');
  await click('#bpp');await until('!playerMenu');
  await open('#vi','outputs');
  await key('F11');await until('!lyricUI.exitPlayer&&!playerMenu');
  assert.deepEqual(await js("[document.adoptedStyleSheets.length,$('#vi').tagName,$('#mnu').children.length,!!menuOrigin]"),[0,'SPAN',0,false]);
  await sleep(490);
  await open('#lva','links');await click('#mnu a:last-child');
  await until("R.cur?.t==='artist'&&R.cur.id===103&&!LYO");
  console.log('Panels OK: both layouts, controls, routing, disconnect, failures, keyboard, credits, navigation');
}
async function timing({js,until,sleep,reduced}){
  await js("$('#expandPlayer').onclick()");
  await until('!!lyricUI.exitPlayer');
  await sleep(700);
  await js(`window.displayTicks=0;window.baseTick=lyricUI.tick;
    lyricUI.tick=()=>{displayTicks++;return baseTick()};
    window.transitions={};
    new MutationObserver(()=>{
      const active=$('#lvr .cur'),lead=$('#lvr .approach');
      if(lead?.textContent.includes('paper moon'))transitions.lead??=A.currentTime;
      if(active?.textContent.includes('paper moon'))transitions.on??=A.currentTime;
    }).observe($('#lvr'),{subtree:true,attributes:true,attributeFilter:['class']});
    scSeek(82.7);true`);
  await until("!A.seeking&&$('#lvr .cur')?.textContent.includes('blue')");
  await sleep(340);
  const at=await js('displayTicks');
  await sleep(645);assert.equal(await js('displayTicks'),at);
  await until('!!transitions.on');
  const result=await js("transitions");
  assert.ok(Math.abs(result.on-85)<.055,JSON.stringify(result));
  if(!reduced)assert.ok(result.lead>=84.86&&result.lead<84.98,JSON.stringify(result));
  await js(`api=async()=>({yrc:{lyric:'[90000,2900](90000,1800,0)Silver (91800,1100,0)wind\\n[100000,1700](100000,1700,0)Nightfall'}});
    qi=1;CUR=Q[qi];scLoad(CUR,0);ui(CUR);scSeek(90.2);true`);
  await until("!!$('#lvr .cur.timed')");
  const start=await js("$('#lvr .cur').style.maskPosition");
  await sleep(270);
  const end=await js("$('#lvr .cur').style.maskPosition");
  if(!reduced)assert.notEqual(start,end);
  await js("scSeek(93.7);true");
  await until("!!$('#lvr .cur.rest')");
  const initial=await js("$('#lvr .cur.rest i').style.opacity");
  await sleep(175);
  if(!reduced)assert.notEqual(await js("$('#lvr .cur.rest i').style.opacity"),initial);
  await js("scSeek(100.1);true");
  await until("$('#lvr .cur')?.textContent.includes('Nightfall')");
  await js("A.pause();true");
  console.log('Lyrics OK: idle, line entry relative to 85 s cue, word mask, rest and seek',result);
}
async function measure(){
  const frame=[],open=[],long=[],gaps=[];
  let phase='',start=performance.now();
  const observer=new PerformanceObserver(list=>{
    for(const e of list.getEntries())long.push({at:Math.round(e.startTime-start),duration:Math.round(e.duration),
      render:Math.round(e.renderStart-e.startTime),layout:Math.round(e.styleAndLayoutStart-e.startTime),
      js:e.scripts.map(s=>[s.sourceFunctionName,Math.round(s.duration)])});
  });
  observer.observe({type:'long-animation-frame'});
  const timing=a=>{
    a.sort((x,y)=>x-y);
    const pct=p=>+a[Math.floor(p*(a.length-1))].toFixed(2);
    return {n:a.length,median:pct(.5),p95:pct(.95),p99:pct(.99),max:pct(1)};
  };
  let prev,done=false;
  function watch(){
    const t=performance.now();
    if(prev)frame.push(t-prev);
    if(prev&&t-prev>17)gaps.push([phase,Math.round(t-start),Math.round(t-prev)]);
    prev=t;
    if(!done)requestAnimationFrame(watch);
  }
  requestAnimationFrame(watch);
  for(let j=0;j<18;j++){
    const b=$(['#lva','#lymore','#vi'][j%3]);
    const mark=performance.now();
    phase=j+' '+b.id;
    b.click();
    while(!$('#mnu.player-menu.on'))await new Promise(requestAnimationFrame);
    open.push(performance.now()-mark);
    await sleep(j<6?64:455);phase+=' close';mcl();await sleep(j<6?60:175);
  }
  done=true;observer.disconnect();
  return {frame:timing(frame),openToFrame:timing(open),over17:frame.filter(t=>t>17).length,over33:frame.filter(t=>t>33).length,long,gaps};
}
async function benchmark({js,until,sleep,win,app}){
  const mem=()=>{
    const entries=app.getAppMetrics();
    const size=k=>+(entries.reduce((n,m)=>n+m.memory[k],0)/1024).toFixed(2);
    return {private:size('privateBytes'),workingSet:size('workingSetSize')};
  };
  await js('('+fakeDevices.toString()+')()');
  await js("$('#expandPlayer').onclick()");
  await until("!!lyricUI.exitPlayer");
  await sleep(800);
  await js("scSeek(46);true");
  const before=mem();
  const tracer=process.argv.includes('--trace-panels')&&require('electron').contentTracing;
  if(tracer)await tracer.startRecording({included_categories:['devtools.timeline','blink.user_timing','toplevel','v8','cc','gpu','viz'],trace_buffer_size_in_kb:128000});
  const result=await js('('+measure.toString()+')()');
  if(tracer)await tracer.stopRecording(require('node:path').join(__dirname,'..','.local','player','panels-trace.json'));
  await sleep(450);
  const after=mem();
  assert.ok(await js("!playerMenu&&!menuOrigin&&document.adoptedStyleSheets.length===1&&!$('#mnu').childElementCount"));
  await js("A.pause();true");
  await sleep(700);
  const mark=await js("document.querySelectorAll('*').length");
  for(let i=0;i<4;i++){
    await js(`(async()=>{for(let j=0;j<24;j++){
      $(['#lva','#lymore','#vi'][j%3]).click();
      await sleep(16);
      mcl(j%2===1);
    }})()`);
    await sleep(320);
    assert.deepEqual(await js("[document.querySelectorAll('*').length,document.adoptedStyleSheets.length,document.getAnimations().length,!!playerMenu,!!menuOrigin]"),[mark,1,0,false,false]);
  }
  console.log(JSON.stringify({before,result,after,after96:mem(),nodes:mark}));
  await js('lyricUI.exitPlayer()');
}
async function gallery({win,js,click,until,shot,sleep}){
  win.setContentSize(1280,812);win.center();
  await js('('+fakeDevices.toString()+')()');
  await js('window.paper=Q[0];true');
  await js('('+require('./artwork.cjs').pictures.toString()+')()');
  await js("selectFixture(1);volSet(.26);true");
  await sleep(950);
  await click('#expandPlayer');await until('!!lyricUI.exitPlayer');await sleep(600);
  await click('#playerWindow');await until('!document.fullscreenElement');await sleep(620);
  await click('#bly');await sleep(600);
  await click('#vi');await until("!!$('#mnu a:nth-child(2)')");await sleep(470);
  await click('#mnu a:nth-child(2)');await until("ports.selected==='monitor'");
  await shot('outputs-solo');
  await js("mcl(true);true");
  await js(`LS.demo=[paper,Q[1],Q[0],{...paper,id:4,name:'Westbound'},
    {...Q[1],id:5,name:'The Blue Hour'},{...Q[0],id:6,name:'Afterglow'}];
    const originalRandom=Math.random;
    try{Math.random=()=>.27;Q=LS.demo;qi=1;CUR=Q[qi];shufQ()}finally{Math.random=originalRandom}
    QN='Slow Horizons';ui(CUR);true`);
  await click('#bqu');await sleep(620);
  assert.ok(await js("SHF&&!!$('#bsh.on')&&!!$('#qp.on')&&Q[qi]===CUR"));
  await shot('release-shuffle');
  await click('#bly');await sleep(480);await click('#brp');await sleep(2300);
  await shot('release-repeat');
  await js("A.pause();lyricUI.exitPlayer()");
}
module.exports=async ctx=>{
  if(process.argv.includes('--gallery'))return gallery(ctx);
  if(process.argv.includes('--timing'))return timing(ctx);
  if(process.argv.includes('--routing'))return routing(ctx);
  if(process.argv.includes('--shuffle'))return shuffle(ctx);
  if(process.argv.includes('--panel-bench'))return benchmark(ctx);
  return panels(ctx);
};
