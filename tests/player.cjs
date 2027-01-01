// Offline Electron integration test for the in-window and monitor layouts.
// Uses an isolated profile, a generated graphic and a silent WAV.
const {app,session,screen,protocol}=require('electron');
if(process.argv.includes('--artwork'))protocol.registerSchemesAsPrivileged([{scheme:'album-fixture',privileges:{standard:true,secure:true}}]);
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const output=path.join(root,'.local','player');
fs.mkdirSync(output,{recursive:true});
const profile=process.argv.includes('--reuse')?path.join(output,'profile-bench'):fs.mkdtempSync(path.join(output,'profile-'));
fs.mkdirSync(profile,{recursive:true});
app.setPath('appData',profile);
const base=process.env.PLAYER_ASAR||root;
app.setVersion(require(path.join(base,'package.json')).version);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const reduced=process.argv.includes('--reduced');
if(reduced)app.commandLine.appendSwitch('force-prefers-reduced-motion');
const transport=require(path.join(base,'desktop/netease/transport.cjs'));
require(path.join(base,'desktop/updater.cjs')).createUpdater=()=>({automatic:async()=>{},dispose(){}});
const demo={
  lrc:{lyric:'[00:00.00]Past the old station\n[00:38.00]In the blue of the night\n[01:25.00]Under a paper moon\n[01:45.00]Every little light on the water is turning gold\n[02:10.00]The city is quiet again\n[02:45.00]When the morning comes\n[03:05.00]We will be home'},
  tlyric:{lyric:'[00:00.00]经过旧车站\n[00:38.00]在深蓝的夜色里\n[01:25.00]在纸月亮下\n[01:45.00]水上的点点微光正慢慢变成金色\n[02:10.00]城市再次安静下来\n[02:45.00]清晨来临时\n[03:05.00]我们就到家了'}
};
transport.request=async uri=>({status:200,body:uri.includes('/lyric')?{code:200,...demo}:{code:200,result:[],albums:[]}});
app.whenReady().then(()=>session.defaultSession.webRequest.onBeforeRequest((d,cb)=>cb({cancel:/^https?:/.test(d.url)})));
if(process.argv.includes('--artwork'))app.whenReady().then(()=>require('./artwork.cjs').register(session.defaultSession.protocol));
async function fixture(){
  const c=document.createElement('canvas');c.width=c.height=700;
  const g=c.getContext('2d'),sky=g.createLinearGradient(0,0,460,700);
  sky.addColorStop(0,'#59647c');sky.addColorStop(.36,'#363c50');sky.addColorStop(.63,'#8e7172');sky.addColorStop(1,'#171824');
  g.fillStyle=sky;g.fillRect(0,0,700,700);
  g.fillStyle='#fff4d9';g.beginPath();g.arc(316,260,69,0,Math.PI*2);g.fill();
  for(let layer=0;layer<5;layer++){
    g.fillStyle=['#594954','#403744','#292a36','#191b22','#0c0e15'][layer];
    g.beginPath();g.moveTo(0,700);
    for(let i=0;i<=700;i++)g.lineTo(i,370+layer*52-62*Math.sin(i/116+layer*1.4)-16*Math.sin(i/47+layer)-6*Math.sin(i/9+layer*2)-3*Math.sin(i/3));
    g.lineTo(700,700);g.fill();
  }
  g.fillStyle='#ffeada';g.font='500 18px Inter';g.fillText('P A P E R   M O O N',42,54);
  g.fillText('0 7',622,54);
  const pixels=g.getImageData(0,0,700,700);
  let seed=361;
  for(let i=0;i<pixels.data.length;i+=4){
    seed=(seed*16807)%2147483647;
    const light=(seed/2147483647-.5)*22;
    for(let j=0;j<3;j++)pixels.data[i+j]+=light;
  }
  g.putImageData(pixels,0,0);
  const pic=URL.createObjectURL(await new Promise(resolve=>c.toBlob(resolve)))+'#';
  Q=[{id:1,name:'Paper Moon',ar:'Mira Reed',arid:101,al:72,aln:'Slow Horizons',pic,d:214000},
     {id:2,name:'Coastline',ar:'Mira Reed',arid:101,al:72,aln:'Slow Horizons',pic,d:199000}];
  qi=0;CUR=Q[0];ui(CUR);volSet(.86);streamLevel='lossless';
  const samples=214*8000,buf=new ArrayBuffer(44+samples*2),v=new DataView(buf);
  function put(i,s){for(const char of s)v.setUint8(i++,char.charCodeAt(0))}
  put(0,'RIFF');v.setUint32(4,36+samples*2,true);put(8,'WAVEfmt ');
  v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);
  v.setUint32(24,8000,true);v.setUint32(28,16000,true);v.setUint16(32,2,true);v.setUint16(34,16,true);
  put(36,'data');v.setUint32(40,samples*2,true);
  A.src=URL.createObjectURL(new Blob([buf],{type:'audio/wav'}));
  scLoad(CUR,0);A.currentTime=91;
  lyT();return A.play();
}
const deadline=setTimeout(()=>{console.error('timeout');app.exit(2)},85000);
app.once('browser-window-created',(_,win)=>{
  const wc=win.webContents;
  const failures=[];
  wc.on('console-message',(_,level,msg,line,file)=>{
    if(level>=3&&!/ERR_|Failed to load resource/.test(msg)){console.error(msg.slice(0,360),line,file?.slice(-55));failures.push(msg)}
  });
  const js=s=>wc.executeJavaScript(s,true);
  const until=async s=>{
    for(let i=0;i<75;i++){if(await js(s))return;await sleep(40)}
    throw Error('Timeout: '+s);
  };
  const shot=async name=>{
    await sleep(reduced?120:650);
    const img=await wc.capturePage();
    fs.writeFileSync(path.join(output,name+'.png'),img.toPNG());
    if(name==='monitor')fs.writeFileSync(path.join(output,'monitor-preview.png'),img.resize({width:1100}).toPNG());
  };
  const click=async selector=>{
    const point=await js(`(()=>{const el=$('${selector}');if(!el)throw Error('Missing ${selector} '+$('#mnu').className+' '+$('#mnu').textContent.slice(0,100));const r=el.getBoundingClientRect(),x=Math.round(r.left+r.width/2),y=Math.round(r.top+r.height/2),hit=document.elementFromPoint(x,y);if(!el.contains(hit))throw Error('${selector} covered by '+hit?.outerHTML.slice(0,110));return {x,y}})()`);
    wc.sendInputEvent({...point,type:'mouseMove'});
    for(const type of ['mouseDown','mouseUp'])wc.sendInputEvent({...point,type,button:'left',clickCount:1});
    wc.sendInputEvent({x:10,y:150,type:'mouseMove'});
    await sleep(80);
  };
  const key=async keyCode=>{for(const type of ['keyDown','keyUp'])wc.sendInputEvent({type,keyCode});await sleep(120)};
  async function edgeCases(){
    await js("A.pause();scSeek(97);true");
    const before=await js("[A.currentTime,Q[qi].id,A.volume,scSession]");
    win.maximize();await sleep(350);
    assert.equal(win.isMaximized(),true);
    await key('Tab');
    await js("$('#expandPlayer').focus();true");
    assert.ok(await js("$('#expandPlayer').matches(':focus-visible')"));
    await key('F11');await until('!!document.fullscreenElement&&!!lyricUI.exitPlayer');
    await sleep(500);
    assert.equal(await js("document.activeElement.id"),'playerClose');
    await layout();
    await key('F11');await until('!document.fullscreenElement&&!lyricUI.exitPlayer');
    await sleep(500);
    assert.equal(await js("document.activeElement.id"),'expandPlayer');
    assert.equal(win.isMaximized(),true,'maximized window must be restored');
    win.unmaximize();await sleep(320);
    await js("$('#expandPlayer').onclick()");
    await js("$('#playerWindow').onclick()");
    await until('!document.fullscreenElement');
    await sleep(520);
    for(const [w,h] of [[1550,600],[900,980],[980,980],[1250,940]]){
      win.setContentSize(w,h);win.center();await sleep(300);
      console.log('layout',await js("[innerWidth,innerHeight]"));
      await layout();
      const p=await js("(()=>{const r=id=>$(id).getBoundingClientRect();return r('#bpp').bottom<r('#lvr').top||r('#brp').right<r('#lvr').left})()");
      assert.equal(p,true,'art and lyrics collide');
    }
    await js("$('#playerClose').onclick()");
    await sleep(520);
    for(let i=0;i<6;i++){
      await js("$('#expandPlayer').onclick()");
      assert.ok(await js('!!lyricUI.exitPlayer'));
      await js("$('#bqu').click();$('#bly').click();$('#bly').click();lyricUI.exitPlayer()");
      await until("!lyricUI.exitPlayer&&!document.fullscreenElement");
    }
    await sleep(640);
    assert.deepEqual(await js("[A.currentTime,Q[qi].id,A.volume,scSession]"),before);
    assert.deepEqual(await js("[document.getAnimations().length,$$('#playerTools').length,$$('#bvl').length,$$('#expandPlayer').length,!!$('#lyv.scrub'),!!$('#app.returning'),A.paused]"),[0,0,1,1,false,false,true]);
    // A real track change through pk(), with the same silent PCM and fresh
    // per-word timestamps. The UI must show the returned quality, not a preference.
    await js(`window.testSource=A.src;
      const originalApi=api;
      api=async(route,params,...rest)=>{
        if(route==='/song/url/v1')return {data:[{url:testSource,level:'standard'}]};
        if(route==='/lyric/new'&&params.id===2)return {
          yrc:{lyric:'[0,6000](0,3000,0)星光(3000,3000,0)落下\\n[6000,2000](6000,2000,0)海岸'},
          ytlrc:{lyric:'[00:00.00]Starlight falls\\n[00:06.00]Coastline'}
        };
        return originalApi(route,params,...rest);
      };true`);
    await js("$('#expandPlayer').onclick()");
    await sleep(540);
    await click('#bnx');
    await until("qi===1&&!A.paused&&!!$('#lvr .cur.timed')");
    await js('A.pause();scSeek(2);true');
    await sleep(620);
    assert.deepEqual(await js("[$('#lvt').textContent,$('#lva').textContent,$('#lvr .cur .ltr').textContent,!!$('#lvr .cur').style.maskPosition,$('#btime i').textContent]"),
      ['Coastline','Mira Reed — Slow Horizons','Starlight falls',true,process.argv.includes('--en')?'Standard':'标准']);
    await js("lyricUI.exitPlayer()");
    await sleep(530);
    assert.deepEqual(await js("[$('#lva').textContent,$('#lvr .cur').firstChild.nodeValue,A.paused,qi]"),['Mira Reed','星光落下',true,1]);
    await js("$('#expandPlayer').onclick()");
    await js("lyT();true");
    await until("!LYO&&!lyricUI.exitPlayer&&!document.fullscreenElement");
    await sleep(850);
    assert.deepEqual(await js("[$('#lvr').childElementCount,$('#expandPlayer').checkVisibility({visibilityProperty:true}),$('#main').inert]"),[0,false,false]);
    await js("A.removeAttribute('src');A.load();Q=[];qi=-1;CUR=null;scSong=null;$('#lvi').removeAttribute('src');$('#lvt').textContent=$('#lva').textContent=$('#bt2').textContent='';lyT()");
    await sleep(600);
    await js("$('#expandPlayer').onclick()");
    await shot('empty');
    assert.ok(await js("!!$('#lvr .note')&&!$('#lvi').hasAttribute('src')"));
    assert.deepEqual(await js("[$('#btime i').textContent,$('#bpr i').style.width]"),['','0%']);
    await js("lyricUI.exitPlayer()");
    await sleep(550);
    assert.equal(failures.length,0);
    console.log('Player edge cases OK');
  }
  const layout=async()=>{
    const problems=await js(`(()=>{
      const bad=[],r=id=>$(id).getBoundingClientRect();
      for(const id of ['#expandPlayer','#bll','#bmn','#bcov','#bar .bt']){
        if(r(id).width)bad.push(id+' should be hidden');
      }
      for(const id of ['#lvi','#lvt','#lva','#lystk','#lymore','#bpr','#bsh','#bpv','#bpp','#bnx','#brp','#playerClose','#playerWindow','#bvl','#vsl','#bly','#bqu','#ltrb']){
        const b=r(id),hit=document.elementFromPoint(b.left+b.width/2,b.top+b.height/2);
        if(!b.width||!b.height||b.top<0||b.left<0||b.right>innerWidth||b.bottom>innerHeight)bad.push(id+' out of bounds');
        if(!$(id).contains(hit))bad.push(id+' covered by '+(hit?.id||hit?.className));
      }
      if(r('#lvi').bottom>r('#lvt').top||r('#lva').bottom>r('#bpr').top||r('#bpr').bottom>r('#bpp').top)bad.push('overlap');
      if(getComputedStyle($('#bly')).color===getComputedStyle($('#bqu')).color)bad.push('lyrics button has no contrast');
      return bad;
    })()`);
    assert.deepEqual(problems,[]);
  };
  async function benchmark(){
    const gpu=app.getGPUFeatureStatus();
    console.log('GPU',gpu.gpu_compositing,gpu.rasterization);
    await js(`
      window.blocked=[];
      new PerformanceObserver(list=>{
        for(const e of list.getEntries())blocked.push([Math.round(e.startTime-mark),Math.round(e.duration),Math.round(e.renderStart-e.startTime),Math.round(e.styleAndLayoutStart-e.startTime)]);
      }).observe({type:'long-animation-frame'});
      window.resizeLog=[];
      addEventListener('resize',()=>resizeLog.push([Math.round(performance.now()-mark),innerWidth,innerHeight,!!lyricUI.exitPlayer]));
    `);
    const settings=process.argv.includes('--cold')?['monitor']:process.argv.includes('--native')?['native','monitor']:['monitor','monitor','fallback','monitor'];
    for(const mode of settings){
      await js(mode==='fallback'?"document.documentElement.requestFullscreen=()=>Promise.reject(Error('fixture'));true":"delete document.documentElement.requestFullscreen");
      for(const direction of ['in','out']){
        const result=await js(`(async()=>{
          blocked.length=resizeLog.length=0;
          const times=[],positions=[];window.mark=performance.now();
          function capture(){
            times.push(performance.now()-mark);
            if(times.length<=9){
              const art=$('#lvi'),r=art.getBoundingClientRect();
              positions.push([Math.round(times.at(-1)),innerWidth,Math.round(r.x-innerWidth/2),Math.round(r.width),art.parentElement.getAnimations().length]);
            }
            if(times.at(-1)<740)requestAnimationFrame(capture)
          }
          capture();
          const trigger='${mode}'==='native'?()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen():lyricUI.exitPlayer||$('#expandPlayer').onclick;
          await trigger();
          const action=Math.round(performance.now()-mark);
          await sleep(820);
          const frames=times.slice(1).map((v,i)=>Math.round(v-times[i])),t=frames.slice().sort((a,b)=>a-b);
          return {action,resizeLog,n:t.length,median:t[t.length>>1],p95:t[Math.floor(t.length*.95)],max:t.at(-1),slow:frames.map((n,i)=>n>24?[Math.round(times[i]),n]:null).filter(Boolean),blocked,positions};
        })()`);
        console.log(mode,direction,JSON.stringify(result));
      }
    }
    console.log('end',await js("[!!lyricUI.exitPlayer,document.getAnimations().length,document.querySelectorAll('#playerTools').length,!!document.fullscreenElement]"));
  }
  async function measureMemory(){
    const native=process.argv.includes('--native');
    const enter=native?'document.documentElement.requestFullscreen()':"$('#expandPlayer').onclick()";
    const exit=native?'document.exitFullscreen()':'lyricUI.exitPlayer()';
    await js('A.pause();scSeek(94);true');
    await js(native?'trT()':'translationHint();trT()');
    async function sample(stage){
      await sleep(1050);
      const metrics=app.getAppMetrics(),mem=field=>Math.round(metrics.reduce((sum,m)=>sum+m.memory[field],0)/1024*100)/100;
      const dom=await js(`({nodes:document.querySelectorAll('*').length,animations:document.getAnimations().length,tools:$$('#playerTools').length,sheets:document.adoptedStyleSheets.length,full:!!document.fullscreenElement,paused:A.paused})`);
      assert.ok(dom.paused);
      assert.equal(dom.animations,0);
      assert.equal(dom.tools,stage==='fullscreen'&&!native?1:0);
      assert.equal(dom.sheets,dom.tools);
      assert.equal(dom.full,stage==='fullscreen');
      const byProcess=metrics.map(m=>[m.type,Math.round(m.memory.privateBytes/1024),Math.round(m.memory.workingSetSize/1024)]);
      console.log(JSON.stringify({stage,privateMiB:mem('privateBytes'),workingSetMiB:mem('workingSetSize'),byProcess,processes:metrics.length,...dom}));
      return dom.nodes;
    }
    const initial=await sample('normal');
    await js(enter);await sample('fullscreen');
    await js(exit);
    const count=await sample('exit-1');
    assert.equal(count,initial);
    if(process.argv.includes('--short'))return;
    for(let i=2;i<=12;i++){
      await js(enter);await sleep(480);
      await js(exit);await sleep(480);
      if(i===6||i===12)assert.equal(await sample('exit-'+i),count);
    }
    await sleep(2500);
    assert.equal(await sample('idle'),count);
    assert.equal(failures.length,0);
  }
  wc.once('did-finish-load',async()=>{
    try{
      win.setContentSize(1036,632);win.center();win.focus();
      await js('sessionReady.then(()=>true)');
      if(!process.argv.includes('--en'))await js("langSet('zh')");
      if(process.argv.includes('--native')&&process.argv.includes('--memory')){
        await js('('+fixture.toString()+')()');
        await until("!!$('#lvr .cur')");
        await measureMemory();clearTimeout(deadline);return app.quit();
      }
      assert.equal(await js("!!$('#expandPlayer,#lyacts,#lyhint')||performance.getEntriesByType('resource').some(r=>/player\\.(mjs|css)$/.test(r.name))"),false);
      if(process.argv.includes('--edge')){
        await js("$('#bly').dispatchEvent(new MouseEvent('mouseenter'));true");
        assert.equal(await js("!!$('#lyhint.show #ltrb')"),true);
        await js("$('#ltrb').click();true");
        assert.equal(await js("$('#lyv').classList.contains('lytr')"),true);
        await js("$('#ltrb').click();$('#bly').dispatchEvent(new MouseEvent('mouseleave'));true");
      }
      await js('('+fixture.toString()+')()');
      await until("!!$('#lvr .cur')&&!!$('#expandPlayer')");
      assert.equal(await js("!!$('#lystk svg')&&document.adoptedStyleSheets.length===0&&!performance.getEntriesByType('resource').some(r=>/player\\.(mjs|css)$/.test(r.name))"),true);
      await js("likes.add(CUR.id);lyStar()");
      assert.equal(await js("getComputedStyle($('#lystk svg')).fill!=='none'"),true);
      await js("likes.delete(CUR.id);lyStar()");
      assert.equal(await js("getComputedStyle($('#lystk svg')).fill"),'none');
      console.log('screen',screen.getPrimaryDisplay().size,'quiet',await js('quiet.matches'));
      if(process.argv.includes('--continuous')){
        await require('./continuous.cjs')({js,until,sleep});
        assert.deepEqual(failures,[]);
        clearTimeout(deadline);return app.quit();
      }
      if(process.argv.includes('--gallery')||process.argv.includes('--timing')||process.argv.includes('--panels')||process.argv.includes('--routing')||process.argv.includes('--shuffle')||process.argv.includes('--panel-bench')){
        await require('./panels.cjs')({js,click,key,until,shot,layout,win,wc,sleep,reduced,app,output});
        assert.deepEqual(failures,[]);
        clearTimeout(deadline);return app.quit();
      }
      if(process.argv.includes('--memory')){
        await measureMemory();clearTimeout(deadline);return app.quit();
      }
      if(process.argv.includes('--edge')){
        await sleep(900);await edgeCases();clearTimeout(deadline);return app.quit();
      }
      if(process.argv.includes('--artwork')||process.argv.includes('--motion')||process.argv.includes('--interactions')){
        const art=require('./artwork.cjs');
        const test=process.argv.includes('--motion')?art.benchmark:process.argv.includes('--interactions')?art.controls:art;
        await test({js,click,until,shot,layout,win,sleep,reduced,app,output});
        assert.deepEqual(failures,[]);
        clearTimeout(deadline);return app.quit();
      }
      if(process.argv.includes('--bench')){
        await sleep(850);
        await benchmark();clearTimeout(deadline);return app.quit();
      }
      await shot('normal');
      await js(`window.times=[];window.sizeEvents=[];window.mark=performance.now();
        window.trace=()=>{times.push(performance.now()-mark);if(times.at(-1)<850)requestAnimationFrame(trace)};
        addEventListener('resize',()=>sizeEvents.push([Math.round(performance.now()-mark),innerWidth,innerHeight,!!lyricUI.exitPlayer]));
        trace()`);
      await click('#expandPlayer');
      await until("!!lyricUI.exitPlayer");
      await sleep(380);
      await shot('monitor');
      console.log('full',win.isFullScreen(),await js('[innerWidth,innerHeight,!!document.fullscreenElement,A.currentTime,A.paused]'));
      console.log('entry',await js(`(()=>{const frames=times.slice(1).map((v,i)=>Math.round(v-times[i])),t=frames.slice().sort((a,b)=>a-b);return [sizeEvents,t.length,t[t.length>>1],t[Math.floor(t.length*.95)],t.at(-1),frames.map((n,i)=>n>22?[Math.round(times[i]),n]:null).filter(Boolean)]})()`));
      assert.ok(win.isFullScreen());
      await layout();
      assert.equal(await js('document.adoptedStyleSheets.length'),1);
      assert.equal(await js("$('#lyv').classList.contains('lytr')"),true);
      await click('#playerWindow');
      await until("!document.fullscreenElement");
      await shot('window');
      await layout();
      assert.equal(await js("!!lyricUI.exitPlayer"),true);
      assert.equal(await js("A.paused"),false);
      await click('#bvl');
      assert.equal(await js('A.volume'),0);
      await click('#bvl');
      assert.equal(await js('A.volume'),.86);
      await click('#vsl');
      assert.ok(Math.abs(await js('A.volume')-.5)<.015);
      await click('#bpp');
      assert.equal(await js('A.paused'),true);
      await click('#bpr');
      assert.ok(Math.abs(await js('A.currentTime')-107)<1);
      await click('#bpp');
      assert.equal(await js('A.paused'),false);
      await js('scSeek(91);volSet(.86)');
      await click('#bqu');
      await shot('queue');
      assert.equal(await js("$('#qp').classList.contains('on')"),true);
      await click('#lymore');await sleep(430);
      await click('#mnu a:last-child');await sleep(550);
      assert.equal(await js("!!$('#lytype')&&!$('#qp').classList.contains('on')&&!lyricUI.wordsHidden"),true);
      await js("$('#ly-scale').value='160';$('#lytype').oninput();true");
      await shot('fonts');
      await click('#lytype button[data-action=reset]');await key('Escape');await sleep(350);
      assert.equal(await js("!$('#lytype')&&!!lyricUI.exitPlayer"),true);
      await click('#bly');await shot('solo');
      await click('#bly');await sleep(500);
      await click('#ltrb');await sleep(380);
      assert.equal(await js("$('#lyv').classList.contains('lytr')"),false);
      await click('#ltrb');
      await js("$('#lvt').textContent='一首很长很长用来测试文字溢出的歌曲名字 / 特别现场演出版';$('#lva').textContent='特别演出嘉宾 / Paper Moon — The Night Orchestra · 2026 Remastered';true");
      win.setContentSize(900,600);
      await shot('small');
      await layout();
      await click('#playerClose');
      await shot('restored');
      assert.equal(await js('document.adoptedStyleSheets.length'),0);
      assert.equal(await js("!!lyricUI.exitPlayer"),false);
      assert.equal(await js("$('#lyv').classList.contains('lytr')"),false);
      await key('F11');
      await until("!!lyricUI.exitPlayer&&!!document.fullscreenElement");
      await sleep(530);await key('Escape');
      await until("!lyricUI.exitPlayer&&!document.fullscreenElement");
      await sleep(550);
      assert.equal(await js('LYO&&!A.paused&&A.currentTime>93'),true);
      assert.equal(await js("$('#bar .brt #bvl')!==null&&$('#lyhint').parentElement===document.body"),true);
      assert.equal(await js("$('#ttot').textContent"),'3:34');
      assert.deepEqual(await js("[!!$('#playerTools'),$('#app').className,!!$('#main').inert,!!$('#nav').inert,document.getAnimations().filter(a=>a.playState==='running').length]"),[false,'lyon',false,false,0]);
      assert.equal(failures.length,0);
      console.log('Player OK',await js('[innerWidth,innerHeight,A.currentTime]'));
      clearTimeout(deadline);app.quit();
    }catch(error){console.error(error);app.exit(1)}
  });
});
require(path.join(base,'main.js'));
