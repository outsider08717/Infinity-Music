// Isolated Electron test. Nothing is written to the real profile or Windows Run key.
const {app,nativeTheme,BrowserWindow}=require('electron');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const base=fs.mkdtempSync(path.join(root,'.local','smoke-'));
app.setPath('appData',base);
app.setVersion(require('../package.json').version);
const zh=!process.argv.includes('--en');
const offline=!process.argv.includes('--online');
nativeTheme.themeSource=process.argv.includes('--dark')?'dark':'light';
const start=performance.now();
const fail=[];
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const startup=require('../desktop/startup.cjs');
let enabled=false;
const fakeApp={getLoginItemSettings(){return {openAtLogin:enabled}},setLoginItemSettings(s){enabled=s.openAtLogin}};
const toggle=startup.startup;
startup.startup=(_,v)=>toggle(fakeApp,v,{file:'C:\\音乐 测试\\Infinity Music.exe',kind:'portable'});
if(offline){
  const transport=require('../desktop/netease/transport.cjs');
  transport.request=async(uri,params)=>{
    if(uri==='/api/login/qrcode/unikey')return {status:200,body:{code:200,unikey:'test-fixture-key'}};
    if(uri==='/api/login/qrcode/client/login')return {status:200,body:{code:801}};
    return {status:200,body:{code:200,albums:[],result:[]}};
  };
}
const deadline=setTimeout(()=>{console.error('Timeout');app.exit(1)},25000);
app.on('browser-window-created',(_,win)=>{
  const wc=win.webContents;
  wc.on('console-message',(_,level,msg)=>{if(level>=3&&!/Failed to load resource|ERR_|DevTools/.test(msg)){fail.push(msg);console.error(msg.slice(0,180))}});
  wc.once('did-finish-load',async()=>{
    const js=code=>wc.executeJavaScript(code,true);
    const shot=async tag=>{
      await js("(async()=>{const d=[...document.querySelectorAll('dialog[open]')].at(-1);await Promise.allSettled(d.getAnimations({subtree:true}).map(a=>a.finished));await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));if(getComputedStyle(d).opacity!=='1')throw Error('Dialog still hidden')})()");
      await sleep(140);
      const img=await wc.capturePage();
      fs.writeFileSync(path.join(root,'.local',tag+'-'+(zh?'zh':'en')+'-'+nativeTheme.themeSource+'.png'),img.toPNG());
    };
    try{
      console.log('load',Math.round(performance.now()-start),'ms');
      if(process.argv.includes('--small'))win.setContentSize(900,600);
      await js("sessionReady.then(()=>true)");
      if(zh)await js("langSet('zh')");
      if(!offline)await sleep(1300);
      await js("controls('settings')");
      await js("document.activeElement.blur()");
      await shot('settings');
      const metrics=await js("(()=>{const d=$('dialog');return [d.clientHeight,d.scrollHeight,d.clientWidth,d.scrollWidth,$('#startup').disabled,$('#startup').getAttribute('aria-checked')]})()");
      console.log('settings',metrics);
      assert.equal(metrics[2],metrics[3]);
      assert.equal(metrics[4],false);
      assert.equal(metrics[5],'false');
      const time=await js("(async()=>{const t=performance.now();$('#startup').click();await new Promise(r=>requestAnimationFrame(r));return [$('#startup').getAttribute('aria-checked'),performance.now()-t]})()");
      assert.equal(time[0],'true');console.log('switch',time);
      await sleep(100);
      await js("$('#startup').click();$('.mc-open').click();document.activeElement.blur()");
      await shot('updates');
      assert.equal(enabled,false);
      const fake={current:'2.5.0',version:'2.5.1',kind:'portable',from:'GitHub',size:99652332,date:'2026-10-05T00:00:00Z',
        notes:zh?'优化长歌单滚动时的播放响应。\n修复关闭桌面歌词后字体设置未保存的问题。':'Improved playback when scrolling long playlists.\nFixed a problem with desktop lyrics preferences.',
        automatic:true,autoDownload:false,source:'auto',checked:0,sources:[{id:'github',name:'GitHub'}],phase:'available',bytes:0,speed:0};
      await js('musicControls.showUpdate(null,'+JSON.stringify(fake)+')');
      await shot('release');
      await js('musicControls.update('+JSON.stringify({...fake,phase:'downloading',bytes:41220000,speed:2640000})+')');
      await shot('download');
      await js('musicControls.update('+JSON.stringify({...fake,phase:'ready',bytes:fake.size,trusted:false})+')');
      assert.equal(await js("!!document.querySelector('[data-act=install]')"),false);
      await js("document.querySelector('.mc-release').dismiss()");
      await sleep(180);
      await js("$('.mc-back').click();$('.mc-done').click()");
      await sleep(180);
      assert.equal(await js("document.querySelectorAll('dialog').length"),0);
      await js('login();true');await sleep(offline?300:1500);
      assert.equal(await js("$('#qr').src.startsWith('data:image/')"),true);
      await js("$('#shd').click()");
      assert.equal(fail.length,0);
      console.log('Smoke OK',zh?'zh':'en',nativeTheme.themeSource);
      clearTimeout(deadline);
      app.quit();
    }catch(e){console.error(e);app.exit(1)}
  });
});
require('../main.js');
