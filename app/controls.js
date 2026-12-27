// Loaded on demand. No extra window or renderer is created.
const musicControls=(()=>{
  const tr=(zh,en)=>LANG==='zh'?zh:en;
  const css=document.createElement('style');
  css.textContent=`
  .mc-dialog{position:fixed;inset:0;margin:auto;width:442px;max-width:92vw;max-height:88vh;padding:0;border:0;border-radius:21px;
    -webkit-app-region:no-drag;background:var(--q-bg);color:var(--q-fg);backdrop-filter:blur(40px) saturate(150%);
    box-shadow:0 26px 80px #0004,0 4px 12px #0001,inset 0 0 0 .5px #8885;animation:mcIn .27s var(--e)}
  .mc-dialog::backdrop{background:#0004;backdrop-filter:blur(6px);animation:mcFade .18s ease}
  .mc-dialog.leaving{opacity:0;transform:translateY(4px) scale(.98);transition:transform .14s ease,opacity .14s ease}
  .mc-dialog.leaving::backdrop{opacity:0;transition:opacity .14s}
  @keyframes mcIn{from{opacity:0;transform:translateY(7px) scale(.97)}}
  @keyframes mcFade{from{opacity:0}}
  .mc-dialog h3{font-size:18px;font-weight:650;line-height:24px;text-align:center;letter-spacing:-.25px}
  .mc-dialog button,.mc-tools button{transition:color .18s,background-color .18s,opacity .18s,transform .22s var(--e)}
  .mc-dialog button:focus-visible,.mc-tools button:focus-visible{outline:2px solid var(--acc);outline-offset:1px}
  .mc-dialog button:active,.mc-tools button:active{transform:scale(.96)}
  .mc-dialog button:disabled,.mc-tools button:disabled{opacity:.4;cursor:default}
  .mc-settings{padding:19px 26px 6px}
  .mc-done{position:absolute;top:13px;right:19px;border-radius:12px;font-size:14px;font-weight:600;padding:8px;color:var(--acc)}
  .mc-settings section{padding:21px 0}
  .mc-settings section+section,.mc-disk{border-top:1px solid #85858d40}
  .mc-settings h4,.mc-disk{display:flex;align-items:center;gap:9px}
  .mc-settings h4{font-size:15px;font-weight:600}
  .mc-settings h4 svg{color:var(--acc)}
  .mc-settings p,.mc-disk small{font-size:12.5px;opacity:.65;line-height:18px}
  .mc-settings p{margin-top:9px}
  .mc-seg{display:flex;position:relative;background:#78788021;border-radius:11px;padding:3px;margin-top:12px;isolation:isolate}
  #mc-audio{display:grid;grid-template-columns:repeat(3,1fr)}
  #mc-audio:before{display:none}
  #mc-audio [aria-pressed=true]{background:var(--btn-bg);color:var(--btn-fg)}
  .mc-seg button{flex:1;min-width:0;border-radius:8px;height:31px;font-size:13px;font-weight:500}
  .mc-seg button[aria-pressed=true]{font-weight:650}
  .mc-seg button[aria-pressed=false]:hover,.mc-done:hover{background:#80808816}
  .mc-seg:before{content:"";position:absolute;left:3px;top:3px;bottom:3px;width:calc((100% - 6px) / 4);z-index:-1;
    border-radius:8px;background:#fff;box-shadow:0 1px 4px #0002,0 0 0 .5px #0001;
    transform:translateX(calc(100% * var(--i)));transition:transform .29s var(--e)}
  @media(prefers-color-scheme:dark){.mc-seg{background:#77778038}.mc-seg:before{background:#626269}.mc-done{color:#579fff}}
  .mc-disk{justify-content:space-between;padding:15px 0;font-size:14px;font-weight:500}
  .mc-disk small{display:block;font-weight:400;font-variant-numeric:tabular-nums;margin-top:2px}
  .mc-disk button,.mc-buttons button,.mc-tools button{display:flex;align-items:center;justify-content:center;border-radius:18px;
    background:#88889222;font-weight:600;font-size:13px;gap:6px;height:34px;padding:0 15px}
  .mc-disk button:hover,.mc-buttons .stay:hover{background:#88889238}
  .mc-dialog.mc-confirm{width:360px;text-align:center;padding:24px}
  .mc-confirm .mc-symbol{width:44px;height:44px;display:grid;place-items:center;border-radius:50%;color:var(--red);background:#fa2d481a;margin:0 auto 13px}
  .mc-confirm p{font-size:14px;line-height:1.5;margin:9px 0 20px;opacity:.77;overflow-wrap:anywhere}
  .mc-buttons{display:flex;gap:10px}
  .mc-buttons button{flex:1;height:37px;font-size:14px}
  .mc-buttons .remove,.mc-tools .remove:not(:disabled){background:var(--red);color:white}
  .mc-buttons .remove:hover,.mc-tools .remove:not(:disabled):hover{background:#e42640}
  #al.selecting>.th2{display:none}
  #view.mc-editing{mask-image:linear-gradient(transparent 56px,#000 74px)}
  .mc-tools{display:flex;gap:9px;align-items:center;position:sticky;top:16px;z-index:5;margin:0 0 10px 0;padding:7px 8px 7px 16px;
    background:color-mix(in srgb,var(--c-bg) 89%,var(--c-fg) 11%);border-radius:24px;
    box-shadow:inset 0 0 0 .5px var(--line),0 5px 18px #0001;animation:mcIn .26s var(--e)}
  .mc-tools strong{margin-right:auto;display:flex;align-items:center;gap:8px;font-weight:600;font-size:14px;font-variant-numeric:tabular-nums}
  .mc-tools button{background:var(--pill);padding:0 14px}
  .mc-tools button:hover:not(:disabled){background:color-mix(in srgb,var(--c-fg) 20%,transparent)}
  .mc-tools .remove:not(:disabled):hover{background:#e42640}
  .mc-tools .cancel{background:none}
  .selecting .tr.p{cursor:pointer}
  .selecting .tr .st,.selecting .tr .mo{visibility:hidden;pointer-events:none}
  .selecting .tr .nm{display:grid;place-items:center}
  .selecting .tr .nm>*{display:none}
  .selecting .tr .nm:before,.selecting .tr .nm:after{grid-area:1/1;content:""}
  .selecting .tr .nm:before{width:18px;height:18px;border-radius:50%;box-shadow:inset 0 0 0 1.5px var(--c-sub)}
  .selecting .tr[aria-selected=true]{background:color-mix(in srgb,var(--c-fg) 11%,transparent)}
  .selecting .tr[aria-selected=true] .nm:before{box-shadow:none;background:var(--btn-bg)}
  .selecting .tr[aria-selected=true] .nm:after{width:8px;height:4px;border:solid var(--btn-fg);border-width:0 0 2px 2px;transform:translateY(-1px) rotate(-45deg)}
  @media(prefers-reduced-motion:reduce){.mc-dialog,.mc-dialog::backdrop,.mc-tools,.mc-seg:before,.mc-dialog button,.mc-tools button{animation:none;transition:none}}
  `;
  document.head.append(css);
  function modal(kind,title,html){
    const d=document.createElement('dialog');
    d.className='mc-dialog mc-'+kind;
    d.setAttribute('aria-labelledby','mc-title');
    d.innerHTML=`<h3 id="mc-title">${esc(title)}</h3>${html}`;
    $('#app').append(d);
    const close=()=>{
      if(d.classList.contains('leaving'))return;
      d.classList.add('leaving');
      const finish=()=>{d.close();d.remove()};
      if(matchMedia('(prefers-reduced-motion:reduce)').matches)finish();else setTimeout(finish,145);
    };
    d.oncancel=e=>{e.preventDefault();if(!d.busy)close()};
    d.onclick=e=>{
      if(e.target!==d||d.busy)return;
      const b=d.getBoundingClientRect();
      if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)close();
    };
    d.showModal();
    return {d,close};
  }
  function segment(id,title,labels,selected){
    return `<div role="group" aria-label="${title}" id="${id}" class="mc-seg" style="--i:${selected}">${labels.map((t,i)=>`<button aria-pressed="${i===selected}">${t}</button>`).join('')}</div>`;
  }
  function useSegment(d,id,apply){
    const group=$(id,d);
    group.onclick=e=>{
      if(e.target.tagName!=='BUTTON'||d.classList.contains('leaving'))return;
      const index=Array.prototype.indexOf.call(group.children,e.target);
      if(index<0)return;
      apply(index);
      group.style.setProperty('--i',index);
      for(const b of group.children)b.setAttribute('aria-pressed',String(b===e.target));
    };
  }
  function bytes(n){
    if(!Number.isFinite(n)||n<0)return '—';
    const i=n>=1073741824?3:n>=1048576?2:n>=1024?1:0;
    return (n/1024**i).toFixed(i?1:0)+' '+['B','KB','MB','GB'][i];
  }
  function settings(){
    if($('dialog[open]'))return;
    const audio=tr('播放音质','Audio Quality'),ttl=tr('列表缓存时间','List Cache Duration');
    const disk='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><rect x="2.5" y="12.5" width="19" height="7" rx="2.5"/><path d="M3 13.6l3.3-8A2 2 0 0 1 8.2 4.5h7.6a2 2 0 0 1 1.9 1.1l3.3 8M6.5 16h.1m3 0h.1"/></svg>';
    const {d,close}=modal('settings',tr('设置','Settings'),`
    <button class="mc-done">${tr('完成','Done')}</button>
    <section><h4>${ic('wave',20,2.1)}${audio}</h4>
    ${segment('mc-audio',audio,[tr('标准','Standard'),tr('极高','High'),tr('无损','Lossless'),'Hi-Res',tr('较高','Higher'),tr('高清环绕声','Surround'),tr('沉浸环绕声','Immersive'),tr('杜比全景声','Dolby Atmos'),tr('超清母带','Master')],QUALITY.indexOf(quality()))}
    <p>${tr('实际音质取决于曲源和会员权限。','Availability varies by song and plan.')}</p></section>
    <section><h4>${disk}${ttl}</h4>
    ${segment('mc-time',ttl,CACHE_TIMES.map(m=>m?m+tr(' 分钟',' min'):tr('关闭','Off')),CACHE_TIMES.indexOf(cacheMinutes))}
    <p>${tr('缓存歌单和搜索结果，减少重复加载。','Reuse playlists and search results for faster browsing.')}</p></section>
    <div class="mc-disk"><div>${tr('本地缓存','Local Cache')}<small aria-live="polite">…</small></div><button>${tr('清除缓存','Clear Cache')}</button></div>`);
    $('.mc-done',d).onclick=close;
    useSegment(d,'#mc-audio',i=>playbackQuality.select(QUALITY[i]));
    useSegment(d,'#mc-time',i=>{
      cacheMinutes=CACHE_TIMES[i];localStorage.cacheMinutes=cacheMinutes;
      if(!cacheMinutes)CACHE.clear();
    });
    const size=$('small',d),clear=$('.mc-disk button',d);
    let seq=0;
    async function refresh(reset){
      const id=++seq;
      if(reset){
        clear.disabled=true;
        CACHE.clear();INFLIGHT.clear();
        for(const k in PC)delete PC[k];
        size.textContent=tr('正在清除…','Clearing…');
      }
      try{
        const n=await W.cache(reset);
        if(id===seq&&d.isConnected)size.textContent=(reset?tr('已清除 · ','Cleared · '):'')+bytes(n);
      }catch{if(id===seq)size.textContent=reset?tr('清除失败，请重试','Could not clear cache. Try again.'):'—'}
      finally{if(id===seq)clear.disabled=false}
    }
    clear.onclick=()=>refresh(true);
    refresh(false);
  }
  function invalidate(id,fav){
    for(const store of [CACHE,INFLIGHT])for(const key of store.keys()){
      const u=new URL(key);
      if(u.pathname==='/user/playlist'||(fav&&u.pathname==='/likelist')||
         (u.searchParams.get('id')==id&&['/playlist/track/all','/playlist/detail'].includes(u.pathname)))store.delete(key);
    }
  }
  function edit(button){
    const page=button.closest('.pgv'),al=$('#al',page),key=al.dataset.list,info=PLC;
    const valid=()=>page.isConnected&&PLC===info&&info.owner===me?.userId&&ck&&R.cur?.t==='playlist'&&info.id==R.cur.id;
    if(!valid()||!LS[key]?.length||page.classList.contains('out'))return;
    if(al.exitEdit)return al.exitEdit();
    const selected=al.selected=new Set(),bar=document.createElement('div');
    const cancelText=tr('取消','Cancel'),removeText=tr('移除','Remove');
    bar.className='mc-tools';
    bar.innerHTML=`<strong>${ic('select',18,2)}<span aria-live="polite"></span></strong>
      <button class="all"></button><button class="cancel">${cancelText}</button>
      <button class="remove" disabled>${ic('trash',16,2)}${removeText}</button>`;
    const count=$('strong span',bar),all=$('.all',bar),remove=$('.remove',bar);
    let anchor,busy=false,visible=0,chosen=0;
    const idOf=row=>Number(row.dataset.id);
    function update(){
      const n=selected.size;
      count.textContent=tr('已选 '+n+' 首',n+' selected');
      remove.disabled=!n||busy;
      all.disabled=!visible||busy;
      const label=chosen&&chosen===visible?tr('取消全选','Deselect All'):
        $('#tq').value?tr('全选结果','Select Results'):
        al.dataset.loading||LS[key].length<info.count?tr('全选已加载','Select Loaded'):tr('全选','Select All');
      if(all.textContent!==label)all.textContent=label;
    }
    al.editRefresh=()=>{
      visible=chosen=0;
      for(const song of al.visibleSongs()){visible++;if(selected.has(+song.id))chosen++}
      for(const row of al.querySelectorAll('.tr.p')){
        if(selected.has(idOf(row)))row.setAttribute('aria-selected','true');
        else row.removeAttribute('aria-selected');
      }
      update();
    };
    function toggle(id,on){
      if(!Number.isSafeInteger(id)||id<1)return;
      if(on)selected.add(id);else selected.delete(id);
    }
    al.selectRow=(row,range)=>{
      if(busy)return;
      const id=idOf(row);
      if(range&&anchor){
        const rows=al.visibleSongs(),a=rows.findIndex(s=>s.id==anchor),b=rows.findIndex(s=>s.id==id);
        if(a>=0&&b>=0)for(let i=Math.min(a,b);i<=Math.max(a,b);i++)toggle(+rows[i].id,true);
        else toggle(id,true);
      }else toggle(id,!selected.has(id));
      anchor=id;al.editRefresh();
    };
    all.onclick=()=>{
      if(busy)return;
      const rows=al.visibleSongs(),on=rows.some(s=>!selected.has(+s.id));
      for(const song of rows)toggle(+song.id,on);
      anchor=null;al.editRefresh();
    };
    function exit(){
      if(busy)return;
      const unwind=autoScroll&&Math.abs(view.scrollTop-destination)<18;
      view.classList.remove('mc-editing');
      al.classList.remove('selecting');
      button.setAttribute('aria-pressed','false');
      for(const row of al.querySelectorAll('[aria-selected]'))row.removeAttribute('aria-selected');
      delete al.selected;delete al.selectRow;delete al.editKeys;delete al.exitEdit;delete al.editRefresh;
      bar.remove();
      if(unwind)view.scrollTo({top:origin,behavior});
    }
    $('.cancel',bar).onclick=al.exitEdit=exit;
    al.editKeys=e=>{
      if(e.target.matches?.('input,textarea'))return false;
      if(e.key==='Escape'){exit();return true}
      if(e.ctrlKey&&e.key.toLowerCase()==='a'){e.preventDefault();all.click();return true}
      return e.code==='Space'&&!!e.target.closest?.('.mc-tools,.edit-list');
    };
    function applied(){
      const {id,fav}=info;
      const old=LS[key],kept=old.filter(s=>!selected.has(+s.id));
      if(fav){
        for(const song of selected)likes.delete(song);
        if(selected.has(+Q[qi]?.id)){$('#bt1 span')?.remove();lyStar()}
      }
      const pl=PLS.find(x=>x.id==id);
      info.count=Math.max(0,info.count-selected.size);
      if(pl)pl.trackCount=info.count;
      exit();
      // Never splice the playing queue. In-flight pages are discarded if the offset changed.
      LS[key]=kept;
      if(al.dataset.loading||kept.length<info.count){draw(R.cur);return}
      al.project(true);
      playlistSummary(page,kept);
      if(!kept.length){button.parentElement.classList.remove('editable');button.remove()}
    }
    remove.onclick=()=>{
      if(!valid()||busy||!selected.size||$('dialog[open]'))return;
      const n=selected.size,name=info.fav?tr('我喜欢的音乐','Favorite Songs'):info.name;
      const title=tr('移除 '+n+' 首歌曲？','Remove '+n+(n===1?' song?':' songs?'));
      const note=info.fav?tr('这些歌曲将从「我喜欢的音乐」中移除，并同步取消网易云收藏。','This also removes the selected songs from your NetEase favorites.'):
        tr('仅从「'+name+'」中移除所选歌曲，其他歌单不受影响。','Only “'+name+'” will change. Other playlists won’t be affected.');
      const {d,close}=modal('confirm',title,`<p>${esc(note)}</p><div class="mc-buttons"><button class="stay">${cancelText}</button><button class="remove">${removeText}</button></div>`);
      d.insertAdjacentHTML('afterbegin',`<div class="mc-symbol">${ic('trash',23,1.9)}</div>`);
      $('.stay',d).onclick=close;
      const confirm=$('.remove',d);
      confirm.onclick=async()=>{
        if(!valid()||busy||d.classList.contains('leaving')||selected.size!==n)return;
        const {id,fav}=info;
        const tracks=[...selected].join(',');
        d.busy=busy=true;confirm.disabled=$('.stay',d).disabled=true;
        confirm.textContent=tr('正在移除…','Removing…');
        const answer=await accountRequest('/playlist/tracks',{op:'del',pid:id,tracks});
        busy=false;close();
        invalidate(id,fav);
        if(!valid())return;
        const result=answer?.body??answer;
        if(result?.code!==200||answer?.status>=400||answer?.code&&answer.code!==200){
          toast(result?tr('移除失败，已保留选择','Could not remove songs. Selection kept.'):
            tr('尚未确认结果，请重新打开歌单核对','No confirmation received. Reopen the playlist to check.'),3500);
          return;
        }
        applied();
        toast(tr('已移除 '+n+' 首歌曲',n+(n===1?' song removed':' songs removed')));
      };
    };
    button.setAttribute('aria-pressed','true');
    al.classList.add('selecting');
    al.prepend(bar);
    al.editRefresh();
    const view=$('#view'),top=bar.getBoundingClientRect().top,origin=view.scrollTop;
    const behavior=matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth';
    const autoScroll=top>innerHeight-400,destination=Math.min(view.scrollHeight-view.clientHeight,origin+top-76);
    view.classList.add('mc-editing');
    if(autoScroll)view.scrollTo({top:destination,behavior});
  }
  return {settings,edit};
})();

