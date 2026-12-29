const {vault,parse}=require('./vault.cjs');
const {routes,id}=require('./routes.cjs');
const request=(...args)=>require('./transport.cjs').request(...args);

function createMusic({dir,safeStorage,send=request,debug=false}) {
  const store=vault(dir,safeStorage);
  let cookie={},uid=0,ready,revision=0,challenge='',qrCookies={},save=Promise.resolve(),qrRevision=0;
  const pending=new Set();
  let reporter;
  const playlists=new Map();
  // The list page asks for metadata and the first 800 songs concurrently.
  // Share only the in-flight response, never retain a second copy of the track list.
  function fetchPlaylist(data,session,signal){
    const key=data.id;
    if(playlists.has(key))return playlists.get(key);
    const loading=send('/api/v6/playlist/detail',data,session,'pc',signal).finally(()=>{
      if(playlists.get(key)===loading)playlists.delete(key);
    });
    playlists.set(key,loading);
    return loading;
  }
  const credentials=()=>cookie.MUSIC_U ? {cookie,uid} : null;
  const persist=fn=>save=save.catch(()=>{}).then(fn);
  function initialize(legacy){
    if(!ready)ready=store.load(legacy).then(result=>{
      cookie=result.cookie;
      return {signed:!!cookie.MUSIC_U,stored:result.stored};
    });
    return ready.then(status=>({signed:!!cookie.MUSIC_U,stored:status.stored&&!!cookie.MUSIC_U}));
  }
  function abort(){
    for(const controller of pending)controller.abort();
    pending.clear();
    playlists.clear();
  }
  async function logout(){
    revision++;qrRevision++;challenge='';cookie={};uid=0;qrCookies={};abort();
    await persist(()=>store.clear());
    return true;
  }
  async function call(route,q={}){
    if(!ready)initialize();
    await ready;
    const start=revision;
    if(route==='/logout')return logout();
    if(route==='/login/qr/cancel'){qrRevision++;challenge='';qrCookies={};return {}}
    if(!q||typeof q!=='object'||typeof route!=='string')return {};
    const ctrl=new AbortController();
    pending.add(ctrl);
    const deadline=setTimeout(()=>ctrl.abort(),16000);
    try {
      if(route==='/login/qr/key'){
        const attempt=++qrRevision;challenge='';
        const result=await send('/api/login/qrcode/unikey',{type:3},{},'pc',ctrl.signal);
        if(start!==revision||attempt!==qrRevision||!result.body.unikey)return {};
        challenge=result.body.unikey;qrCookies=parse(result.cookies);
        return {code:200,data:{unikey:challenge}};
      }
      if(route==='/login/qr/create'||route==='/login/qr/check'){
        if(!challenge||challenge!==q.key)return {code:800};
        if(route==='/login/qr/create'){
          const qr=require('qrcode-generator')(0,'M');
          qr.addData('https://music.163.com/login?codekey='+encodeURIComponent(challenge));
          qr.make();
          return {code:200,data:{qrimg:qr.createDataURL(6,24)}};
        }
        const result=await send('/api/login/qrcode/client/login',{key:q.key,type:3},qrCookies,'pc',ctrl.signal);
        if(start!==revision||q.key!==challenge)return {code:800};
        if(result.body.code!==803)return {code:result.body.code};
        const next={...qrCookies,...parse(result.cookies)};
        if(!next.MUSIC_U)return {code:800};
        challenge='';qrCookies={};uid=0;cookie=next;revision++;playlists.clear();
        const stored=await persist(()=>store.save(next)).then(()=>true,()=>false);
        ready=Promise.resolve({stored});
        return {code:803,stored};
      }
      if(!Object.hasOwn(routes,route))return {code:400};
      const session=cookie;
      const post=async(uri,data,mode='pc')=>{
        const {body,status}=await (uri==='/api/v6/playlist/detail'?
          fetchPlaylist(data,session,ctrl.signal):send(uri,data,session,mode,ctrl.signal));
        if(start!==revision||ctrl.signal.aborted)throw Error('Session changed');
        if(status!==200)return {code:status};
        delete body.cookie;delete body.cookies;
        return body;
      };
      let response=await routes[route](q,post);
      if(route==='/playlist/detail'&&response.playlist){
        const {id,name,coverImgUrl,userId,creator,specialType,trackCount}=response.playlist;
        return {code:response.code,playlist:{id,name,coverImgUrl,userId,specialType,trackCount,
          creator:{userId:creator?.userId,nickname:creator?.nickname}}};
      }
      if((route==='/playlist/track/all'||route==='/song/detail')&&Array.isArray(response.songs)){
        const songs=response.songs.map(({id,name,ar,al,cd,dt,mark})=>({
          id,name,cd,dt,mark,ar:ar?.map(({id,name})=>({id,name})),
          al:al&&{id:al.id,name:al.name,picUrl:al.picUrl}
        }));
        return {code:response.code,songs};
      }
      if(route==='/user/account'&&session.MUSIC_U&&start===revision){
        if(!response.profile&&[200,301,401].includes(response.code)){
          const refresh=await send('/api/login/token/refresh',{},session,'pc',ctrl.signal);
          if(start!==revision)return {};
          if(refresh.body.code===200){
            Object.assign(session,parse(refresh.cookies));
            await persist(()=>store.save(session)).catch(()=>{});
            response=await routes[route](q,post);
          } else if(![301,401].includes(refresh.body.code))return {};
        }
        if(response.profile)uid=id(response.profile.userId);
        else if([200,301,401].includes(response.code))await logout();
      }
      return response;
    } finally {clearTimeout(deadline);pending.delete(ctrl)}
  }
  return {initialize,call,abort,listen:rec=>{
    reporter??=require('../../app/listen.cjs')(send,debug);
    return reporter(rec,credentials);
  }};
}
module.exports={createMusic};
