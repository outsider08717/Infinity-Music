// Start the asar in Electron with an isolated profile. Optional OLD_ASAR points at a local baseline.
const {app,BrowserWindow,session,safeStorage}=require('electron');
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const filename=process.env.OLD_ASAR||process.env.PLAYER_ASAR||path.join(root,'dist','win-unpacked','resources','app.asar');
const bench=process.argv.includes('--bench');
const old=!!process.env.OLD_ASAR;
const online=process.argv.includes('--online');
const file=key=>path.join(filename,key);
const profile=process.env.TEST_PROFILE||fs.mkdtempSync(path.join(root,'.local','pack-'));
if(!path.resolve(profile).startsWith(path.join(root,'.local')+path.sep))throw Error('Use an isolated profile');
app.setPath('appData',profile);
app.setVersion(require(file('package.json')).version);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let remote=0;
const https=require('node:https');
const get=https.get,request=https.request;
https.get=function(url,...args){
  if(String(url).includes('onrender.com')){remote++;throw Error('Blocked legacy host')}
  return get.call(this,url,...args);
};
https.request=function(options,...args){
  if(!online&&String(options?.hostname).endsWith('music.163.com'))throw Error('Offline benchmark');
  return request.call(this,options,...args);
};
app.whenReady().then(()=>{
  session.defaultSession.webRequest.onBeforeRequest((d,cb)=>{
    if(d.url.includes('onrender.com')){remote++;return cb({cancel:true})}
    cb({cancel:!online&&d.url.startsWith('https:')});
  });
});
let timeout=setTimeout(()=>{console.error('timeout');app.exit(1)},25000);
app.on('browser-window-created',(_,win)=>{
  if(bench){win.setOpacity(0);win.setSkipTaskbar(true)}
  const wc=win.webContents;
  const js=code=>wc.executeJavaScript(code,true);
  wc.once('did-finish-load',async()=>{
    try{
      const loaded=performance.now()-start;
      await sleep(1500);
      const metrics=app.getAppMetrics();
      const fp=await js("performance.getEntriesByType('paint').find(p=>p.name==='first-contentful-paint')?.startTime");
      const mem=metrics.reduce((n,m)=>n+m.memory.privateBytes/1024,0);
      const ws=metrics.reduce((n,m)=>n+m.memory.workingSetSize/1024,0);
      console.log(JSON.stringify({version:app.getVersion(),load:Math.round(loaded),fp,mem,ws,processes:metrics.length,remote}));
      if(!old){
        assert.equal(remote,0);
        assert.ok(safeStorage.isEncryptionAvailable());
        assert.equal((await js("W.update('state')")).current,require('../package.json').version);
        if(!bench){
          const result=await js("W.music('/unrecognized').then(x=>x.code)");
          assert.equal(result,400);
          if(online){
            const checks=await js("(async()=>{const key=(await api('/login/qr/key')).data.unikey;const qr=await api('/login/qr/create',{key});const query=await api('/cloudsearch',{keywords:'piano',type:1,limit:2});const list=(await api('/personalized',{limit:2})).result;const songs=(await api('/playlist/track/all',{id:list[0].id,limit:2})).songs;return [qr.data.qrimg.startsWith('data:image/'),query.result.songs.length,songs.length,(await W.update('check')).phase]})()");
            console.log('Real metadata + local QR + GitHub',checks);
            assert.deepEqual(checks,[true,2,2,'latest']);
          }
          const login=require(file('desktop/startup.cjs'));
          const actual=login.startup(app,undefined,{file:path.join(root,'dist','Infinity-Music-'+app.getVersion()+'-Portable.exe'),kind:'portable'});
          console.log('Windows getLoginItemSettings (read only)',actual);
          const v=require(file('desktop/netease/vault.cjs')).vault(profile,safeStorage);
          await v.load('MUSIC_U=demo%3D; __csrf=test');
          assert.equal((await v.load()).cookie.MUSIC_U,'demo=');await v.clear();
          // Silent, synthetic PCM to drive the real audio element. Never submit a record.
          await js("(()=>{const samples=8*8000,buf=new ArrayBuffer(44+samples*2),v=new DataView(buf);function put(i,s){for(const c of s)v.setUint8(i++,c.charCodeAt(0))}put(0,'RIFF');v.setUint32(4,36+samples*2,true);put(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,8000,true);v.setUint32(28,16000,true);v.setUint16(32,2,true);v.setUint16(34,16,true);put(36,'data');v.setUint32(40,samples*2,true);A.src=URL.createObjectURL(new Blob([buf],{type:'audio/wav'}));scLoad({id:1,d:8000},0);return A.play()})()");
          await sleep(1200);await js('A.pause()');await sleep(350);
          const first=await js('scSeconds');await js('scSeek(5);A.play()');await sleep(1100);await js('A.pause()');await sleep(80);
          const second=await js('scSeconds');
          console.log('real silent PCM clock',first,second);
          assert.ok(first>0.6&&first<2&&second>first+.5&&second<3.5);
          await js("controls('settings')");
          const frames=await js("(async()=>{const frames=[];let last;for(let i=0;i<70;i++){const t=await new Promise(requestAnimationFrame);if(last)frames.push(t-last);last=t;if(i%15===1)$('#automatic')?.click();if(i===3)$('.mc-open').click()}return frames.sort((a,b)=>a-b)})()");
          console.log('frame intervals (ms, median/p95/max)',frames[34],frames[65],frames.at(-1));
        }
      }
      clearTimeout(timeout);app.quit();
    }catch(e){console.error(e);app.exit(1)}
  });
});
const start=performance.now();
require(file('main.js'));
