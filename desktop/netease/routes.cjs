// Parameter/response adapters based on the MIT api-enhanced 4.41.1 modules.
// Each handler chooses its own URI, mode and allowed fields, never a caller-supplied URL.
function id(value) {
  if(!/^[1-9]\d{0,15}$/.test(String(value))||!Number.isSafeInteger(+value))throw Error('Invalid ID');
  return +value;
}
function list(value,limit=1000){
  if(typeof value!=='string'||value.length>180000)throw Error('Invalid list');
  const ids=value.split(',');
  if(ids.length>limit)throw Error('Too many IDs');
  return ids.map(id);
}
function one(value,values){
  if(!values.includes(value))throw Error('Invalid option');
  return value;
}
const limit=(v,n=800)=>Math.min(id(v||30),n);
const page=q=>({limit:limit(q.limit),offset:0,total:true});
const songs=ids=>({c:JSON.stringify(ids.map(id=>({id})))});
const search=q=>{
  if(typeof q.keywords!=='string'||!q.keywords.trim()||q.keywords.length>512)throw Error('Invalid search');
  return {s:q.keywords,type:one(q.type,[1,10,100,1000]),...page(q)};
};
const web=(uri,params=()=>({}))=>(q,post)=>post(typeof uri==='function'?uri(q):uri,params(q),'web');
const pc=(uri,params)=>(q,post)=>post(uri,params(q),'pc');
const byId=q=>({id:id(q.id)});
// trackIds contains the full order. Do not request the 100000 expanded song objects.
const playlist=q=>({id:id(q.id),n:1,s:0});
const routes={
  '/user/account':web('/api/nuser/account/get'),
  '/user/playlist':web('/api/user/playlist',q=>({uid:id(q.uid),...page(q),includeVideo:true})),
  '/user/playlist/create':pc('/api/user/playlist/create',q=>({userId:id(q.uid),...page(q),isWebview:'true',includeRedHeart:'true',includeTop:'true'})),
  '/user/record':web('/api/v1/play/record',q=>({uid:id(q.uid),type:one(q.type,[0,1])})),
  '/record/recent/song':web('/api/play-record/song/list',q=>({limit:limit(q.limit)})),
  '/music/first/listen/info':pc('/api/content/activity/music/first/listen/info',q=>({songId:id(q.id)})),
  '/recommend/songs':web('/api/v3/discovery/recommend/songs'),
  '/album/newest':web('/api/discovery/newAlbum'),
  '/album/sublist':web('/api/album/sublist',page),
  '/album':web(q=>'/api/v1/album/'+id(q.id)),
  '/album/sub':web(q=>'/api/album/'+(one(q.t,[1,2])===1?'sub':'unsub'),byId),
  '/artist/detail':pc('/api/artist/head/info/get',byId),
  '/artist/sublist':web('/api/artist/sublist',page),
  '/artist/album':web(q=>'/api/artist/albums/'+id(q.id),page),
  '/artist/mv':web('/api/artist/mvs',q=>({...page(q),artistId:id(q.id)})),
  '/artist/top/song':web('/api/artist/top/song',byId),
  '/simi/artist':web('/api/discovery/simiArtist',q=>({artistid:id(q.id)})),
  '/mv/url':web('/api/song/enhance/play/mv/url',q=>({...byId(q),r:1080})),
  '/cloudsearch':pc('/api/cloudsearch/pc',search),
  '/search':pc('/api/search/get',search),
  '/likelist':pc('/api/song/like/get',q=>({uid:id(q.uid)})),
  '/like':web('/api/radio/like',q=>({alg:'itembased',trackId:id(q.id),like:one(q.like,[true,false]),time:'3'})),
  '/personalized':web('/api/personalized/playlist',q=>({limit:limit(q.limit),total:true,n:1000})),
  '/personalized/newsong':web('/api/personalized/newsong',q=>({type:'recommend',limit:limit(q.limit),areaId:0})),
  '/top/playlist':web('/api/playlist/list',q=>({...page(q),cat:'全部',order:'hot'})),
  '/toplist/detail':web('/api/toplist/detail'),
  '/playlist/detail':pc('/api/v6/playlist/detail',playlist),
  '/playlist/track/all':async(q,post)=>{
    const offset=q.offset?id(q.offset):0,n=limit(q.limit);
    const data=await post('/api/v6/playlist/detail',playlist(q));
    const tracks=data.playlist?.trackIds;
    if(!Array.isArray(tracks))return data;
    const ids=tracks.slice(offset,offset+n).map(t=>id(t.id));
    return ids.length?post('/api/v3/song/detail',songs(ids)):{code:200,songs:[]};
  },
  '/playlist/tracks':async(q,post)=>{
    const body=await post('/api/playlist/manipulate/tracks',{
      op:one(q.op,['add','del']),pid:id(q.pid),trackIds:JSON.stringify(list(q.tracks,10000).map(String)),imme:'true'
    });
    return {body,status:body.code===200?200:400};
  },
  '/song/detail':web('/api/v3/song/detail',q=>songs(list(q.ids))),
  '/song/url/v1':pc('/api/song/enhance/player/url/v1',q=>({
    ids:JSON.stringify([id(q.id)]),level:one(q.level,['standard','exhigh','lossless','hires']),encodeType:'flac'
  })),
  '/lyric':pc('/api/song/lyric',q=>({...byId(q),tv:-1,lv:-1,rv:-1,kv:-1,_nmclfl:1})),
  '/lyric/new':pc('/api/song/lyric/v1',q=>({...byId(q),cp:false,tv:0,lv:0,rv:0,kv:0,yv:0,ytv:0,yrv:0}))
};
module.exports={routes,id};
