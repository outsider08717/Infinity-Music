// Keep the user's preference separate from the level delivered for this track.
const playbackQuality = (() => {
  const levels = new Map([
    ['standard','标准'], ['higher','较高'], ['exhigh','极高'], ['lossless','无损'],
    ['hires','Hi-Res'], ['jyeffect','高清环绕声'], ['sky','沉浸环绕声'],
    ['dolby','杜比全景声'], ['jymaster','超清母带']
  ]);
  let preferred = quality();
  let serial = 0, current = null, pending = false;
  const button = $('#quality');
  function paint() {
    const actual = current && (levels.get(current.level) || (current.br ? Math.round(current.br/1000)+' kbps' : '未知'));
    button.textContent = pending ? '…' : actual || '音质';
    button.title = '首选：'+levels.get(preferred)+(actual ? ' · 当前：'+actual+(current.freeTrialInfo?'（试听）':'') : '');
  }
  button.onclick = e => {
    e.stopPropagation();
    const r = button.getBoundingClientRect();
    menu([{t:'播放音质', sub:button.title, fn:()=>{}}, {sep:true},
      ...Array.from(levels, ([level,name])=>({
        t:name, i:level===preferred?'ok':'', sub:level===current?.level?'当前播放':'',
        fn:()=>select(level)
      }))],r.right-200,r.top-420);
  };
  function select(level) {
    preferred = localStorage.audioQuality = level;
    paint();
    if (CUR && CUR===Q[qi]) return load(CUR,scList,true);
  }
  async function load(song, source, switching=false) {
    const token = ++serial;
    const resume = switching && current?.song===song && !A.error;
    if (!switching) current=null;
    pending=true;
    paint();
    const request = async level => (await api('/song/url/v1',{id:song.id,level})).data?.[0];
    let item = await request(preferred);
    if (token!==serial) return;
    if (!item?.url && !resume && preferred!=='standard') item=await request(preferred==='exhigh'?'standard':'exhigh');
    if (token!==serial) return;
    pending=false;
    paint();
    if (Q[qi]!==song) return;
    if (!item?.url || (resume && !current.freeTrialInfo && item.freeTrialInfo)) {
      return toast(resume?'该音质不可用，继续原音质':'无法播放：请检查网络、登录状态或歌曲权限');
    }
    const url=item.url.replace(/^http:/,'https:');
    const previous=current;
    const time=resume ? A.currentTime : 0, play=!resume || !A.paused;
    if (!resume) scLoad(song,source);
    function apply(data,rollback=false) {
      current=data;
      paint();
      A.onerror=()=>{
        if(current!==data) return;
        if(resume && !rollback) {
          toast('该音源无法解码，已恢复原音质');
          apply(previous,true);
        } else toast('音源加载失败，请尝试其他音质');
      };
      A.src=data.url;
      if(time>0) A.currentTime=time;
      if(play) A.play().catch(err=>{
        if(current===data && err.name==='NotAllowedError') toast('请点击播放继续');
      });
    }
    if (!resume || previous.url!==url) apply({...item,url,song});
    if(item.level && item.level!==preferred) toast('该曲目实际返回：'+(levels.get(item.level)||item.level));
    else if(item.freeTrialInfo) toast('当前为试听片段');
  }
  paint();
  return {load,select};
})();
