// electron tests/liked-lists.cjs — synthetic metadata and artwork, no external requests.
const {app,nativeTheme,session}=require('electron');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),base=process.env.PLAYER_ASAR||root;
fs.mkdirSync(path.join(root,'.local'),{recursive:true});
app.setPath('appData',fs.mkdtempSync(path.join(root,'.local','liked-')));
app.setVersion(require(path.join(base,'package.json')).version);
nativeTheme.themeSource='light';
require(path.join(base,'desktop/updater.cjs')).createUpdater=()=>({automatic:async()=>{},dispose(){}});
require(path.join(base,'desktop/netease/transport.cjs')).request=async()=>({status:200,body:{code:200,result:[],albums:[]}});
app.whenReady().then(()=>session.defaultSession.webRequest.onBeforeRequest((d,cb)=>cb({cancel:/^https?:/.test(d.url)})));
async function fixture(){
  const art=async(i)=>{
    const c=document.createElement('canvas');c.width=c.height=420;
    const g=c.getContext('2d'),sky=g.createLinearGradient(0,0,40,370);
    const [top,low,sun,mount]=[
      ['#3b6589','#ffb990','#fff6d1','#172f44'],['#513675','#efa686','#ffd8b0','#2c1f47'],
      ['#ddb0a2','#d96b58','#fff2bd','#392236'],['#113448','#5b988e','#cdf7ec','#102637'],
      ['#734851','#f6bd86','#fffeda','#6a3032'],['#191944','#6775c5','#ddd6fc','#1b2c45']
    ][i];
    sky.addColorStop(0,top);sky.addColorStop(1,low);g.fillStyle=sky;g.fillRect(0,0,420,420);
    g.fillStyle=sun;g.beginPath();g.arc(100+i*41,140+24*(i%3),40+20*(i%4),0,2*Math.PI);g.fill();
    for(let j=0;j<5;j++){
      g.fillStyle=mount;g.globalAlpha=.3+j*.15;g.beginPath();g.moveTo(0,420);
      for(let x=0;x<=420;x+=2)g.lineTo(x,236+j*32+40*Math.cos(i*7+x/59+j)+7*Math.sin(x/20+i)+2*Math.cos(x/5+i));
      g.lineTo(420,420);g.fill();
    }
    return URL.createObjectURL(await new Promise(resolve=>c.toBlob(resolve)))+'#';
  };
  const pics=window.pics=await Promise.all(Array.from({length:6},(_,i)=>art(i)));
  const other={id:12,specialType:5,creator:{nickname:'山野',userId:8},name:'我喜欢的音乐',coverImgUrl:pics[5],trackCount:68};
  const own={...other,id:11,userId:7,creator:{nickname:'清晨',userId:7},trackCount:1};
  const normal={...other,id:13,specialType:0,userId:9,name:'日落之前',coverImgUrl:pics[1],trackCount:31};
  const partner={...other,id:14,creator:null,userId:10,trackCount:52};
  const embedded={...other,id:15,userId:11,creator:{nickname:'月屿'},tracks:[{al:{picUrl:pics[3]}}],trackCount:21};
  const library=[own,other,normal,partner,embedded,{...normal,id:16,name:'暖色胶片',coverImgUrl:pics[4]},
    {...normal,id:17,name:'夜航随想',coverImgUrl:pics[5]}];
  window.lookup=[];
  api=async (route,params)=>{
    if(route==='/user/playlist')return {playlist:library};
    if(route==='/playlist/detail'){
      const p=library.find(x=>x.id===params.id);
      return {playlist:p===partner?{...partner,creator:{nickname:'听风',userId:10}}:p};
    }
    if(route==='/playlist/track/all'){
      lookup.push([params.id,params.limit]);
      await sleep(120);
      const url=params.id===12?pics[0]:pics[2];
      const s={id:90,name:'回声',ar:[{name:'清晨'}],al:{name:'山海',picUrl:url},dt:160000};
      return params.limit===1?{songs:[s]}:{songs:[nm(s)]};
    }
    return {};
  };
  ck=true;me={userId:7,nickname:'清晨',avatarUrl:pics[0]};
  langSet('zh');userRow();await loadPls();buildNav();nv('plists');
  CUR={id:90,pic:pics[0],name:'回声',ar:'清晨',aln:'山海',d:160000};ui(CUR);
}
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const timer=setTimeout(()=>app.exit(2),20000);
app.once('browser-window-created',(_,win)=>{
  const web=win.webContents,js=code=>web.executeJavaScript(code,true);
  const until=async code=>{
    for(let i=0;i<70;i++){if(await js(code))return;await sleep(50)}
    throw Error('Timeout '+code);
  };
  web.once('did-finish-load',async()=>{
    try{
      win.setContentSize(1090,920);
      await js('sessionReady.then(()=>true)');await sleep(380);
      await js('('+fixture.toString()+')()');
      await until("$$('[data-heart]').length===6&&PLS[1].firstCover===pics[0]&&PLS[3].firstCover===pics[2]");
      await sleep(530);
      assert.deepEqual(await js("lookup.filter(([id])=>[12,14,15].includes(+id)).sort()"),[[12,1],[14,1]]);
      assert.deepEqual(await js("$$('#ct .hc .t').map(e=>e.textContent)"),['我喜欢的音乐','山野喜欢的音乐','日落之前','听风喜欢的音乐','月屿喜欢的音乐','暖色胶片','夜航随想']);
      assert.deepEqual(await js("$$('[data-heart]').map(el=>{const i={12:0,14:2,15:3}[el.dataset.heart],im=$('img',el);return im.src.startsWith(pics[i])&&im.naturalWidth>0})"),Array(6).fill(true));
      fs.writeFileSync(path.join(root,'.local','lists252.png'),(await web.capturePage()).toPNG());
      await js("$('.grid [data-heart]').click()");
      await until("!!$('#al')&&PLC.id===12");
      assert.deepEqual(await js("[$('#at').textContent,$('#pc img').src.startsWith(pics[0]),!!$('.edit-list')]"),['山野喜欢的音乐',true,false]);
      await js("$('.ni[data-k=fav]').click()");
      await until("!!$('#al')&&PLC.id===11");
      assert.ok(await js("PLC.fav&&!!$('#pc svg')&&!!$('.edit-list')"));
      assert.ok(await js(`(async()=>{
        const foreign={id:23,specialType:5,subscribed:true,creator:{nickname:'小雨'},coverImgUrl:'placeholder'};
        if(!otherLikes(foreign)||!ownLikes({...foreign,userId:7}))return false;
        const noType={...foreign,specialType:undefined,name:'小雨喜欢的音乐'};
        if(!otherLikes(noType)||otherLikes({...noType,specialType:0})||otherLikes({...noType,name:'小雨喜欢的音乐 2'}))return false;
        api=async()=>({});
        await loadHeart(foreign);
        if(foreign.coverImgUrl!=='placeholder')return false;
        api=async()=>({songs:[{al:{picUrl:'stale'}}]});
        const race=loadHeart(foreign);PLS=[];me={userId:12};await race;
        return foreign.coverImgUrl==='placeholder';
      })()`));
      console.log('Owned, followed, missing owner, embedded cover, first-song requests, detail, unavailable and account change OK');
      clearTimeout(timer);app.exit(0);
    }catch(e){console.error(e);app.exit(1)}
  });
});
require(path.join(base,'main.js'));
