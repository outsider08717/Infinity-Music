// Isolated desktop-lyric and playback IPC test. All text is synthetic, audio is silent.
const {app,session,ipcMain}=require('electron');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),base=process.env.PLAYER_ASAR||root;
const tmp=path.join(root,'.local');
fs.mkdirSync(tmp,{recursive:true});
app.setPath('appData',fs.mkdtempSync(path.join(tmp,'desk-')));
app.setVersion(require(path.join(base,'package.json')).version);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const en=process.argv.includes('--en');
if(process.argv.includes('--reduced'))app.commandLine.appendSwitch('force-prefers-reduced-motion');
const transport=require(path.join(base,'desktop/netease/transport.cjs'));
require(path.join(base,'desktop/updater.cjs')).createUpdater=()=>({automatic:async()=>{},dispose(){}});
transport.request=async uri=>({status:200,body:{code:200,result:[],albums:[]}});
app.whenReady().then(()=>session.defaultSession.webRequest.onBeforeRequest((d,cb)=>cb({cancel:/^https?:/.test(d.url)})));
async function fixture(){
  await sessionReady;
  const samples=180*8000,buf=new ArrayBuffer(44+samples*2),v=new DataView(buf);
  function put(i,s){for(const ch of s)v.setUint8(i++,ch.charCodeAt(0))}
  put(0,'RIFF');v.setUint32(4,36+samples*2,true);put(8,'WAVEfmt ');
  v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);
  v.setUint32(24,8000,true);v.setUint32(28,16000,true);v.setUint16(32,2,true);v.setUint16(34,16,true);
  put(36,'data');v.setUint32(40,samples*2,true);
  const src=URL.createObjectURL(new Blob([buf],{type:'audio/wav'}));
  Q=['Dawn','Echo','Sea'].map((name,i)=>({id:i+1,name,ar:'Music Player',d:180000,pic:''}));
  api=async(route,q)=>{
    if(route==='/song/url/v1')return {data:[{url:src,level:'exhigh'}]};
    if(route==='/lyric/new'&&q.id!==3)return {
      lrc:{lyric:'[00:00.00]Over the hills\n[00:07.00]Into the amber light\n[01:20.00]A silver ribbon on the sea'},
      tlyric:{lyric:'[00:00.00]越过山丘\n[00:07.00]走进琥珀色的微光里\n[01:20.00]海面上，一条银色的丝带'}
    };
    return {};
  };
  await pk(0);
  scSeek(14);
  W.dlToggle();
}
const until=async(fn,msg)=>{
  for(let i=0;i<120;i++){if(await fn())return;await sleep(42)}
  throw Error('Timeout '+msg);
};
let main,desk;
const errors=[],payloads=[];
ipcMain.on('dl:data',(_,d)=>payloads.push(d));
const failsafe=setTimeout(()=>{console.error('Timeout');app.exit(2)},25000);
app.on('browser-window-created',(_,win)=>{
  const wc=win.webContents;
  wc.on('console-message',(_,level,msg)=>{if(level>=3&&!/ERR_|Failed to load resource/.test(msg))errors.push(msg.slice(0,200))});
  if(main){desk=win;return}
  main=win;
  const js=s=>wc.executeJavaScript(s,true);
  const dl=s=>desk.webContents.executeJavaScript(s,true);
  const check=s=>until(()=>dl(s),s);
  const click=async(target)=>{
    const pt=typeof target==='string'?await dl(`(()=>{const el=document.querySelector('${target}');const r=el.getBoundingClientRect();const x=Math.round(r.left+r.width/2),y=Math.round(r.top+r.height/2);const at=document.elementFromPoint(x,y);if(!el.contains(at))throw Error('covered '+el.outerHTML.slice(0,50)+' '+x+','+y+' by '+at.outerHTML.slice(0,100));return {x,y}})()`):target;
    for(const type of ['mouseMove','mouseDown','mouseUp'])desk.webContents.sendInputEvent({type,...pt,button:'left',clickCount:1});
    await sleep(110);
  };
  wc.once('did-finish-load',async()=>{
    try{
      await js('sessionReady.then(()=>true)');
      if(!en)await js("langSet('zh')");
      await js('('+fixture.toString()+')()');
      await until(()=>desk?.isVisible(),'desktop window');
      await check("!!document.querySelector('.cur')");
      await sleep(650);
      assert.equal(await dl('transport.inert&&hud.inert'),true);
      await click({x:55,y:100});
      assert.equal(await dl('transport.inert'),true);
      await click('.cur .lyric');
      await check("!transport.inert&&document.querySelector('#toggle.playing')!==null");
      await sleep(520);
      await dl("document.querySelector(':focus')?.blur()");
      fs.writeFileSync(path.join(tmp,en?'desk252-en.png':'desk252.png'),(await desk.webContents.capturePage()).toPNG());
      assert.equal(await dl("document.querySelector('#toggle').title"),en?'Pause':'暂停');
      await click('#toggle');
      await check("!document.querySelector('#toggle.playing')");
      assert.equal(await js('A.paused'),true);
      await click('#toggle');
      await check("!!document.querySelector('#toggle.playing')");
      assert.equal(await js('A.paused'),false);
      await click('#next');
      await until(()=>js('qi===1&&!A.paused'),'next');
      await js("scSeek(21);true");
      await check("songKey===2&&idx===1");
      assert.ok(payloads.some(d=>d.i===1&&!d.lines));
      await click('#previous');
      await until(()=>js('qi===0&&!A.paused'),'previous');
      await click('#previous');
      await check("document.querySelector('#empty')?.textContent==='Sea'");
      await click('#next');
      await check("songKey===1&&!!document.querySelector('.cur')");
      await click('#hBg');
      await check('size===30');
      await click('#hSm');
      await check('size===26');
      await click('#hTr');
      await check('!showTr');
      await click('#hTr');
      await check('showTr');
      const [x,y]=desk.getPosition();
      // Electron's synthetic mouse input has no absolute screen coordinates.
      await dl(`(()=>{for(const [type,screenX,screenY] of [['pointerdown',72,88],['pointermove',88,74],['pointerup',88,74]]){
        document.body.dispatchEvent(new PointerEvent(type,{screenX,screenY,pointerId:31,button:0,bubbles:true,isPrimary:true}))
      }})()`);
      await until(()=>desk.getPosition()[0]>x && desk.getPosition()[1]<y,'drag');
      assert.equal(await dl('transport.inert'),false);
      await click({x:72,y:100});
      await check('transport.inert&&hud.inert');
      desk.setContentSize(370,180);
      await sleep(550);
      await click('.cur .lyric');
      await check("!transport.inert");
      await sleep(320);
      assert.equal(await dl('transport.getBoundingClientRect().right < hud.getBoundingClientRect().left'),true);
      desk.focus();
      await sleep(100);
      main.focus();
      await check('transport.inert&&hud.inert');
      desk.focus();
      await sleep(400);
      await click('.cur .lyric');
      await check("!transport.inert");
      await click('#hCl');
      await until(()=>js('!window.__dlOn'),'close');
      assert.deepEqual(errors,[]);
      console.log('Desk OK: text, blank, play/pause, previous/next, no lyrics, compact IPC, font, translations, drag, resize, blur and close');
      clearTimeout(failsafe);app.exit(0);
    }catch(e){console.error(e,errors);app.exit(1)}
  });
});
require(path.join(base,'main.js'));
