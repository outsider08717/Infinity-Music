// A multi-launch offline integration check using only an isolated, synthetic profile.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {spawnSync,spawn}=require('node:child_process');
const root=path.resolve(__dirname,'..');
const folder=path.join(root,'.local');
const bundle=process.env.PLAYER_ASAR||path.join(root,'dist','win-unpacked','resources','app.asar');
if(!process.versions.electron){
  fs.mkdirSync(folder,{recursive:true});
  const profile=fs.mkdtempSync(path.join(folder,'profile-'));
  for(const stage of ['seed','migrate','restore']){
    const result=spawnSync(require('electron'),[__filename,stage,profile],{stdio:'inherit',timeout:25000,windowsHide:true});
    assert.equal(result.status,0);
  }
  fs.rmSync(profile,{recursive:true,force:true,maxRetries:3});
  console.log('Isolated profile smoke passed');
}else{
  const {app,session}=require('electron');
  const [stage,profile]=process.argv.slice(-2);
  if(!path.resolve(profile).startsWith(folder+path.sep+'profile-'))throw Error('Refusing non-test profile');
  app.setPath('appData',profile);
  app.setVersion(require('../package.json').version);
  const sleep=ms=>new Promise(r=>setTimeout(r,ms));
  let second=0;
  app.on('second-instance',()=>second++);
  const timeout=setTimeout(()=>app.exit(2),18000);
  app.whenReady().then(()=>session.defaultSession.webRequest.onBeforeRequest((d,cb)=>cb({cancel:/^https?:/.test(d.url)})));
  const transport=require(path.join(bundle,'desktop/netease/transport.cjs'));
  const profileData={userId:5,nickname:'Demo',avatarUrl:''};
  transport.request=async (uri,q,cookie)=>{
    if(uri==='/api/nuser/account/get'){
      assert.equal(cookie.MUSIC_U,'test-only');
      return {status:200,body:{code:200,profile:profileData}};
    }
    if(uri==='/api/song/lyric/v1')return {status:200,body:{code:200,yrc:{lyric:'[0,1200](0,500,0)測(500,700,0)試'},ytlrc:{lyric:'[00:00.00]Test'}}};
    return {status:200,body:{code:200,albums:[],playlist:[],result:[],ids:[]}};
  };
  app.on('browser-window-created',(_,win)=>{
    if(stage==='second')return app.exit(3);
    const js=code=>win.webContents.executeJavaScript(code,true);
    win.webContents.once('did-finish-load',async()=>{
      try{
        await js('sessionReady.then(()=>true)');
        await sleep(500);
        if(stage==='seed'){
          await js("Object.assign(localStorage,{ck:'MUSIC_U=test-only; __csrf=sample',audioQuality:'lossless',cacheMinutes:'10',lang:'zh','sidebar.lists.5':'5,3,11',lyricTypography:'[120,650]'});true");
        }else{
          assert.deepEqual(await js("[!!ck,me?.userId,localStorage.getItem('ck'),quality(),cacheMinutes,LANG,localStorage['sidebar.lists.5'],localStorage.lyricTypography]"),
            [true,5,null,'lossless',10,'zh','5,3,11','[120,650]']);
          const encrypted=fs.readFileSync(path.join(profile,'music-apple-netease','music-session.bin'));
          assert.equal(encrypted.includes('test-only'),false);
          if(stage==='migrate'){
            win.setBounds({x:80,y:80,width:950,height:650});
            await js("Q=[{id:5},{id:11,name:'Test',ar:'Test',d:123000,pic:''},{id:9}];qi=1;CUR=Q[qi];HIS=[{id:12}];resumeAt=42;volSet(.45);rptT();shufQ();lyT()");
            await sleep(650);
            assert.ok(await js("document.querySelector('#lvr').textContent.includes('測試')"));
            assert.equal(await js("document.querySelector('#lvr').style.getPropertyValue('--ly-scale')"),'1.2');
            assert.equal(await js("document.querySelector('#lvr').style.getPropertyValue('--ly-weight')"),'600');
            const child=spawn(process.execPath,[__filename,'second',profile],{stdio:'ignore',windowsHide:true});
            const exit=await new Promise(resolve=>child.once('exit',resolve));
            assert.equal(exit,0);assert.equal(second,1);
          }else{
            // Queue recovery is scheduled at idle, with a 600 ms timeout, then
            // crosses IPC and reads the profile asynchronously.
            for(let round=0;round<60&&!await js("!!Q[qi]");round++)await sleep(50);
            assert.deepEqual(await js("[Q[0]?.id,HIS[0]?.id,qi,resumeAt,A.volume,A.paused]"),[11,12,0,42,.45,true]);
            assert.deepEqual(await js("[RM,A.loop,!!$('#brp.one .repeat-one'),$('#brp').getAttribute('aria-label')]"),[2,true,true,'单曲循环']);
            assert.equal(await js("SHF&&$('#bsh').getAttribute('aria-pressed')==='true'"),true);
            assert.deepEqual(await js("shufQ();[SHF,Q.map(s=>s.id),qi,CUR===Q[qi],A.paused,RM]"),[false,[5,11,9],1,true,true,2]);
            assert.equal(win.getNormalBounds().width,950);
          }
        }
        console.log(stage,'OK');
        clearTimeout(timeout);
        app.quit();
      }catch(e){console.error(e);app.exit(1)}
    });
  });
  require(path.join(bundle,'main.js'));
}
