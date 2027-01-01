// Isolated Electron test. Nothing is written to the real profile or Windows Run key.
const {app,nativeTheme,BrowserWindow}=require('electron');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const source=process.env.PLAYER_ASAR||root;
const base=fs.mkdtempSync(path.join(root,'.local','smoke-'));
app.setPath('appData',base);
app.setVersion(require(path.join(source,'package.json')).version);
const zh=!process.argv.includes('--en');
const offline=!process.argv.includes('--online');
nativeTheme.themeSource=process.argv.includes('--dark')?'dark':'light';
const start=performance.now();
const fail=[];
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const startup=require(path.join(source,'desktop/startup.cjs'));
let enabled=false;
const fakeApp={getLoginItemSettings(){return {openAtLogin:enabled}},setLoginItemSettings(s){enabled=s.openAtLogin}};
const toggle=startup.startup;
startup.startup=(_,v)=>toggle(fakeApp,v,{file:'C:\\音乐 测试\\Infinity Music.exe',kind:'portable'});
if(offline){
  const transport=require(path.join(source,'desktop/netease/transport.cjs'));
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
      assert.equal(metrics[0],metrics[1]);
      assert.equal(metrics[2],metrics[3]);
      assert.equal(metrics[4],false);
      assert.equal(metrics[5],'false');
      assert.equal(await js("!!$('.mc-general button.mc-tip:last-child')&&!$('.mc-qr img')&&!performance.getEntriesByType('resource').some(e=>e.name.endsWith('/wechat-pay.jpg'))"),true);
      assert.equal(await js("!!$('.mc-community + .mc-tip')&&!$('.mc-group img')&&!performance.getEntriesByType('resource').some(e=>e.name.endsWith('/qq-group.jpg'))"),true);
      await js("$('.mc-tip').click();document.activeElement.blur();$('.mc-qr img').decode()");
      await shot('support');
      assert.deepEqual(await js("(()=>{const i=$('.mc-qr img'),d=$('.mc-settings');return [i.naturalWidth,i.naturalHeight,d.scrollHeight===d.clientHeight,d.scrollWidth===d.clientWidth]})()"),[828,1124,true,true]);
      assert.equal(await js("$('.mc-settings').dispatchEvent(new Event('cancel',{cancelable:true}));!$('.mc-qr img')&&document.activeElement===$('.mc-tip')"),true);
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
      let opened;
      wc.setWindowOpenHandler(({url})=>{opened=url;return {action:'deny'}});
      await js("login();login();true");
      assert.equal(await js("$$('.mc-invite').length===1&&document.activeElement===$('.mc-continue')&&!$('#qr')"),true);
      await shot('invite');
      await js("$('.mc-invite').dispatchEvent(new Event('cancel',{cancelable:true}));true");
      await sleep(200);
      assert.equal(await js("!$('#qr')&&!$('dialog')&&localStorage.starInviteSeen==='1'"),true);
      await js("localStorage.removeItem('starInviteSeen');login();true");
      await js("document.activeElement.click();true");await sleep(offline?470:1800);
      assert.equal(opened,undefined);
      assert.equal(await js("!$('dialog')&&localStorage.starInviteSeen==='1'&&$('#qr').src.startsWith('data:image/')"),true);
      await js("$('#shd').click();localStorage.removeItem('starInviteSeen');login();true");
      await js("$('.mc-project').click();true");
      assert.equal(opened,'https://github.com/outsider08717/Infinity-Music');
      assert.equal(await js("!$('#shd.on #qr')&&localStorage.starInviteSeen==='1'"),true);
      await js("$('.mc-continue').click();true");await sleep(offline?470:1800);
      assert.equal(await js("!$('dialog')&&$('#shd.on #qr').src.startsWith('data:image/')"),true);
      await js("$('#shd').click()");
      await js('login();true');await sleep(offline?300:1500);
      assert.equal(await js("!$('dialog')&&$('#shd').classList.contains('on')&&$('#qr').src.startsWith('data:image/')"),true);
      if(offline){
        // Complete a synthetic login. Stub the clipboard to leave real user data intact.
        await js(`(()=>{
          const baseApi=api;
          api=(route,...rest)=>route==='/login/qr/check'?Promise.resolve({code:803,stored:true}):baseApi(route,...rest);
          boot=async()=>{};
          Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.copiedGroup=text}}});
          return true;
        })()`);
        for(let i=0;i<65&&!await js("!!$('.mc-feedback')");i++)await sleep(50);
        assert.equal(await js("!!$('.mc-feedback')&&!$('#shd.on')&&!$('.mc-invite')"),true);
        await js("offerFeedback();document.activeElement.blur();$('.mc-group img').decode()");
        await shot('qq');
        assert.deepEqual(await js("(()=>{const d=$('.mc-feedback'),im=$('.mc-group img');return [im.naturalWidth,im.naturalHeight,d.clientHeight===d.scrollHeight,d.clientWidth===d.scrollWidth,$$('dialog').length,$('.mc-group strong').textContent]})()"),[1279,2275,true,true,1,'305652111']);
        await js("$('.mc-group-number').click();$('.mc-group input').click();true");
        assert.deepEqual(await js("[copiedGroup,localStorage.hideFeedbackGroup]"),['305652111','1']);
        await js("$('.mc-feedback footer button').click()");await sleep(190);
        await js("controls('feedback')");
        assert.equal(await js("!!$('dialog')"),false);
        await js("controls('settings')");
        await js("$('.mc-community').click();document.activeElement.blur();$('.mc-group img').decode()");
        await shot('qq-settings');
        assert.equal(await js("$('.mc-group input').checked&&$('.mc-settings').scrollHeight===$('.mc-settings').clientHeight"),true);
        await js("$('.mc-group input').click();$('.mc-back').click()");
        assert.equal(await js("!$('.mc-group img')&&document.activeElement===$('.mc-community')&&localStorage.hideFeedbackGroup==='0'"),true);
        await js("$('.mc-done').click()");await sleep(190);
        await js("controls('feedback')");
        assert.equal(await js("!!$('.mc-feedback')"),true);
        await js("$('.mc-away').click()");
      }else await js("$('#shd').click()");
      assert.equal(fail.length,0);
      console.log('Smoke OK',zh?'zh':'en',nativeTheme.themeSource);
      clearTimeout(deadline);
      app.quit();
    }catch(e){console.error(e);app.exit(1)}
  });
});
require(path.join(source,'main.js'));
