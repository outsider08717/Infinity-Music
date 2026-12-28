// Loaded only on first interaction with a playlist. Nothing ticks while idle.
const style=document.createElement('style');
style.textContent=`
  #nav.reordering{overflow-anchor:none;cursor:grabbing}
  #nav.reordering .ni{cursor:grabbing}
  #nav.reordering .ni:not(.on,.lifted):hover{background:transparent}
  #nav .lifted{position:relative;z-index:1;color:var(--s-fg);
    background:color-mix(in srgb,var(--sb-bg) 90%,var(--s-fg));
    box-shadow:0 7px 18px #0002,0 2px 4px #0001,inset 0 0 0 1px #ffffff47}
  #nav.reordering #pins:not(.c){overflow:visible}
`;
document.head.append(style);

export function hold(row,e){
  const nav=row.closest('#nav'),parent=row.parentElement;
  const rows=Array.from(parent.querySelectorAll(':scope > .ni[data-playlist]'));
  if(rows.length<2)return;
  const uid=me.userId,from=rows.indexOf(row),last=rows.length-1,id=e.pointerId;
  const ctrl=new AbortController(),opts={signal:ctrl.signal,capture:true};
  let active=false,to=from,height,origin,top,bottom,minScroll,maxScroll,y=e.clientY,frame=0,time=0;
  const cancel=sidebarCancel=()=>finish(false);
  const timer=setTimeout(()=>{
    if(!row.isConnected||me?.userId!==uid)return cancel();
    release(true);
    row._press?.cancel();row._press=null;
    try{row.setPointerCapture(id)}catch{return cancel()}
    active=true;
    const box=nav.getBoundingClientRect();
    top=box.top;bottom=box.bottom;height=row.offsetHeight;
    origin=nav.scrollTop+e.clientY;
    minScroll=Math.floor(rows[0].getBoundingClientRect().top-top+nav.scrollTop)-8;
    maxScroll=Math.ceil(rows[last].getBoundingClientRect().bottom-bottom+nav.scrollTop)+8;
    nav.classList.add('reordering');
    row.classList.add('lifted');
    if(!quiet.matches){
      for(const item of rows)if(item!==row)item.style.transition='translate .24s var(--e)';
      row.animate({scale:[.966,1.035]},{duration:285,easing:spring,id:'reorder'});
    }
    row.style.scale='1.035';
  },Math.max(0,315-(performance.now()-e.timeStamp)));

  // A single animation frame handles both direct tracking and edge scrolling.
  function update(now){
    frame=0;
    const speed=Math.min(1,Math.max(0,(y-bottom+42)/42))-Math.min(1,Math.max(0,(top+42-y)/42));
    const old=nav.scrollTop;
    if(!ctrl.signal.aborted&&(speed<0&&old>minScroll||speed>0&&old<maxScroll)){
      const step=Math.max(1,speed*speed*.52*Math.min(32,now-time));
      nav.scrollTop=speed<0?Math.max(minScroll,old-step):Math.min(maxScroll,old+step);
      if(nav.scrollTop!==old)queue();
    }
    time=now;
    const dy=Math.min((last-from)*height,Math.max(-from*height,y+nav.scrollTop-origin));
    row.style.translate='0 '+dy+'px';
    const next=from+Math.round(dy/height);
    if(to===next)return;
    to=next;
    rows.forEach((item,i)=>{
      if(i===from)return;
      const dir=i>from&&i<=to?-1:i<from&&i>=to?1:0;
      item.style.translate=dir?'0 '+dir*height+'px':'';
    });
  }
  function queue(){if(!frame)frame=requestAnimationFrame(update)}

  function finish(save){
    if(ctrl.signal.aborted)return;
    clearTimeout(timer);ctrl.abort();sidebarCancel=null;
    if(!active)return;
    cancelAnimationFrame(frame);
    if(save)update(performance.now());
    if(row.hasPointerCapture(id))row.releasePointerCapture(id);
    const tops=quiet.matches?null:rows.map(item=>item.getBoundingClientRect().top);
    const scale=Number(getComputedStyle(row).scale)||1;
    nav.classList.remove('reordering');
    row.classList.remove('lifted');
    for(const item of rows){
      item.style.transition='';item.style.translate='';item.style.scale='';
    }
    for(const a of parent.getAnimations({subtree:true}))if(a.id==='reorder')a.cancel();
    if(save&&to!==from&&me?.userId===uid){
      const ids=rows.map(item=>item.dataset.playlist);
      ids.splice(to,0,ids.splice(from,1)[0]);
      parent.insertBefore(row,to<from?rows[to]:rows[to].nextSibling);
      localStorage.setItem('sidebar.'+(parent===nav?'lists':'pins')+'.'+uid,ids.join(','));
    }
    if(tops){
      const dy=rows.map((item,i)=>tops[i]-item.getBoundingClientRect().top);
      rows.forEach((item,i)=>{
        if(item!==row&&Math.abs(dy[i])<.1)return;
        const lifted=item===row?scale:1;
        item.animate({translate:['0 '+(dy[i]+(lifted-1)*height/2)+'px','0 0'],scale:[lifted,1]},
          {duration:320,easing:spring,id:'reorder'});
      });
    }
    // A released hold must never open the playlist underneath the pointer.
    const guard=new AbortController();
    const end=()=>guard.abort();
    addEventListener('click',ev=>{
      if(ev.pointerId===id){ev.preventDefault();ev.stopImmediatePropagation();end()}
    },{capture:true,signal:guard.signal});
    addEventListener('pointerdown',end,{capture:true,once:true});
  }
  addEventListener('pointermove',ev=>{
    if(ev.pointerId!==id)return;
    y=ev.clientY;
    if(active)queue();
    else if(Math.hypot(ev.clientX-e.clientX,y-e.clientY)>7)cancel();
  },opts);
  addEventListener('pointerup',ev=>{if(ev.pointerId===id){y=ev.clientY;finish(true)}},opts);
  addEventListener('pointercancel',ev=>{if(ev.pointerId===id)cancel()},opts);
  addEventListener('blur',cancel,opts);
  addEventListener('resize',cancel,opts);
  addEventListener('keydown',ev=>{
    if(ev.key==='Escape'){ev.stopImmediatePropagation();ev.preventDefault();cancel()}
  },opts);
  row.addEventListener('lostpointercapture',cancel,opts);
  nav.addEventListener('scroll',()=>{if(active)queue();else cancel()},opts);
}
