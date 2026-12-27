const stage = (() => {
  const view=$('#lyv'), panel=$('#stagePanel'), trigger=$('#stageToggle');
  const defaults={style:'arc',display:'both',size:'medium',glow:false,shadow:true,roman:true,translation:false,tint:'cool'};
  let prefs={...defaults};
  try { Object.assign(prefs,JSON.parse(localStorage.imStage||'{}')); } catch {}
  const groups=[
    ['style','歌词样式',{classic:'经典',arc:'弧光'}],
    ['display','显示',{both:'全部',lyrics:'仅歌词',cover:'仅封面'}],
    ['tint','背景',{cool:'封面染色',soft:'柔和',dark:'深色'}],
    ['size','字号',{small:'小',medium:'中',large:'大'}]
  ];
  panel.innerHTML='<header>歌词外观<button aria-label="关闭" data-close>×</button></header>'+
    groups.map(([key,label,opts])=>'<section>'+label+'<div>'+Object.entries(opts).map(([value,name])=>
      '<button data-key="'+key+'" data-value="'+value+'">'+name+'</button>').join('')+'</div></section>').join('')+
    Object.entries({translation:'翻译',roman:'罗马音',shadow:'文字阴影',glow:'文字辉光'}).map(([key,name])=>
      '<button class="switch" data-key="'+key+'">'+name+'<i></i></button>').join('');
  function refresh(){
    view.dataset.style=prefs.style;
    view.dataset.display=prefs.display;
    view.dataset.size=prefs.size;
    view.dataset.tint=prefs.tint;
    for(const k of ['shadow','glow','roman']) view.classList.toggle('im-'+k,prefs[k]);
    view.classList.toggle('lytr',prefs.translation);
    $('#ltrb').classList.toggle('on',prefs.translation);
    $$('[data-key]',panel).forEach(b=>b.setAttribute('aria-pressed',String(prefs[b.dataset.key])===(b.dataset.value||'true')));
    localStorage.imStage=JSON.stringify(prefs);
    if(LYO) lyTick(1);
  }
  function close(){panel.hidden=true;trigger.setAttribute('aria-expanded','false')}
  trigger.onclick=()=>{if(!panel.hidden)return close();panel.hidden=false;trigger.setAttribute('aria-expanded','true')};
  document.addEventListener('pointerdown',e=>{if(!e.target.closest('#stagePanel,#stageToggle'))close()});
  window.addEventListener('keydown',e=>{
    if(!panel.hidden && e.key==='Escape'){e.stopImmediatePropagation();close();trigger.focus()}
    if(e.code==='Space' && e.target.closest('#stagePanel,#stageToggle,#quality'))e.stopImmediatePropagation();
  },true);
  function set(key,value){prefs[key]=value??!prefs[key];refresh()}
  panel.onclick=e=>{
    const b=e.target.closest('button');
    if(!b)return;
    if(b.hasAttribute('data-close'))return close();
    set(b.dataset.key,b.dataset.value);
  };
  new ResizeObserver(()=>{if(LYO)lyTick(1)}).observe($('#lvr'));
  refresh();
  return {set,close};
})();

function timedLines(raw=''){
  const list=[];
  for(const row of (raw||'').split('\n')){
    const text=row.replace(/^(?:\[\d+:\d+(?:\.\d+)?\])+/,'').trim();
    if(!text)continue;
    for(const m of row.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g))
      list.push({t:+m[1]*60+ +m[2],x:text});
  }
  return list.sort((a,b)=>a.t-b.t);
}
function lyricRows(data){
  const rows=timedLines(data.lrc?.lyric);
  for(const [key,raw] of [['y',data.tlyric?.lyric],['roman',data.romalrc?.lyric]]){
    let i=0;
    for(const part of timedLines(raw)){
      if(!rows.length)break;
      while(i+1<rows.length && Math.abs(rows[i+1].t-part.t)<Math.abs(rows[i].t-part.t))i++;
      if(Math.abs(rows[i].t-part.t)<.45)rows[i][key]=part.x;
    }
  }
  return rows;
}
