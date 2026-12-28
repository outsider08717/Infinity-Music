(()=>{
'use strict';
// Milliseconds throughout. Keep one raw string per line. Only the focused line
// needs word boundaries, and an LRC line never receives made-up timings.
const stamp=/\((\d+),(\d+)(?:,\s*-?\d+)?\)/g;
function lrc(input){
  if(typeof input!=='string')return [];
  const result=[],offset=Number(input.match(/\[offset:\s*([+-]?\d+)\]/i)?.[1])||0;
  for(const row of input.split(/\r?\n/)){
    const parts=row.match(/^(?:\[\d{1,3}:\d{1,2}(?:[.:]\d+)?\])+/);
    if(!parts)continue;
    const text=row.slice(parts[0].length).trim();
    if(!text)continue;
    for(const m of parts[0].matchAll(/\[(\d+):(\d+)(?:[.:](\d+))?\]/g)){
      const start=+m[1]*60000+ +m[2]*1000+Number(((m[3]||'')+'000').slice(0,3));
      result.push({t:Math.max(0,start-offset),text});
    }
  }
  return result.sort((a,b)=>a.t-b.t);
}
function yrc(input){
  if(typeof input!=='string')return [];
  const rows=[];
  for(const line of input.split(/\r?\n/)){
    const m=/^\[(\d+),(\d+)\](.+)$/.exec(line.trim());
    if(!m)continue;
    const t=+m[1],raw=m[3],text=raw.replace(stamp,'').trim();
    if(!text||!Number.isSafeInteger(t))continue;
    rows.push({t,end:t+(+m[2]),text,raw});
  }
  return rows.sort((a,b)=>a.t-b.t);
}
function words(row){
  if(!row.raw)return [];
  const raw=row.raw,items=[];
  let last,base=0;
  function emit(until){
    if(!last)return;
    const text=raw.slice(last.index+last[0].length,until);
    if(!text)return;
    const t=Math.max(row.t,base+Number(last[1]));
    const prev=items[items.length-1];
    if(prev&&t<=prev.t){
      prev.text+=text;
      prev.end=Math.max(prev.end,t+Number(last[2]));
    }else items.push({text,t,end:t+Number(last[2])});
  }
  for(const m of raw.matchAll(stamp)){
    if(!last){
      if(raw.slice(0,m.index).trim())return [];
      // Some providers use positions relative to the start of this line.
      if(+m[1]<row.t && (+m[1]===0|| +m[1]<row.t-180))base=row.t;
    }
    emit(m.index);last=m;
  }
  emit(raw.length);
  if(!items.length||items[0].t>row.end+1500)return [];
  for(let i=0;i<items.length;i++){
    const v=items[i],end=items[i+1]?.t||Math.max(row.end,v.t+1);
    v.end=v.end>v.t?Math.min(end,v.end):end;
  }
  return items;
}
function indexAt(rows,ms){
  let l=0,r=rows.length;
  while(l<r){const m=(l+r)>>>1;if(rows[m].t<=ms)l=m+1;else r=m}
  return l-1;
}
function parse(data){
  const main=yrc(data?.yrc?.lyric),timed=!!main.length;
  const rows=timed?main:lrc(data?.lrc?.lyric);
  const sub=data?.ytlrc?.lyric;
  let tr=timed&&sub?lrc(sub):[];
  if(!tr.length&&timed)tr=yrc(sub);
  if(!tr.length)tr=lrc(data?.tlyric?.lyric);
  if(tr.length){
    // Pair each translation once with the closest start, not rounded seconds.
    for(const x of tr){
      let k=indexAt(rows,x.t);
      if(k<0||(k+1<rows.length&&x.t-rows[k].t>rows[k+1].t-x.t))k++;
      const row=rows[k];
      if(row&&Math.abs(row.t-x.t)<=650&&row.text!==x.text&&(!row.tr||row.t===x.t))row.tr=x.text;
    }
  }
  return rows;
}

const pane=$('#lvr'),stage=$('#lyv');
let rows=[],focused=-1,clock=-1;
let songId=null,epoch=0,loading=false,painted=false,visible=false,clean=0,loadedAt=0;
let returnTo=0,drag,desktop=null,desktopIdx=-2;
function span(cls,text){
  const node=document.createElement('span');
  node.className=cls;node.textContent=text;
  return node;
}
// Set scrollTop once, then let the compositor settle the visible lines at
// fractional positions. Adjacent rows follow with a small, bounded delay.
const motion=new Map();
let upcoming=null;
function clearLead(){
  if(upcoming)upcoming.classList.remove('approach');
  upcoming=null;
}
function stopGlide(hold=false){
  clearLead();
  if(!motion.size)return;
  const current=motion.get(pane.children[Math.max(0,focused)]);
  if(hold&&current)pane.scrollTop-=current.dy*(1-(current.a.effect.getComputedTiming().progress??1));
  for(const {a} of motion.values())a.cancel();
  motion.clear();
}
function align(jump,index=focused){
  if(!painted||!visible||stage.classList.contains('scrub'))return;
  const list=pane.children,k=Math.max(0,index),el=list[k];
  if(!el)return;
  clearLead();
  if(index>focused&&!jump){
    upcoming=el;el.classList.add('approach');
  }
  arrived=index;
  const height=pane.clientHeight,start=pane.scrollTop;
  const target=el.offsetTop-height*.374;
  if(Math.abs(target-start)<1&&!jump)return;
  pane.scrollTop=target;
  const end=pane.scrollTop,delta=end-start;
  if(jump||quiet.matches||Math.abs(delta)<1||Math.abs(delta)>height*1.25){
    stopGlide();return;
  }
  const duration=Math.min(545,415+Math.abs(delta)*.66);
  const moves=[],top=Math.min(start,end),bottom=Math.max(start,end)+height;
  for(let j=k;j>=0;j--){
    const line=list[j];
    if(line.offsetTop+line.offsetHeight<top)break;
    moves.push([line,j]);
  }
  for(let j=k+1;j<list.length;j++){
    const line=list[j];
    if(line.offsetTop>bottom)break;
    moves.push([line,j]);
  }
  for(const [line,j] of moves){
    const prev=motion.get(line);
    let dy=delta;
    if(prev){
      dy+=prev.dy*(1-(prev.a.effect.getComputedTiming().progress??1));
      prev.a.cancel();
    }
    const delay=Math.min(3,Math.max(0,(j-k)*Math.sign(delta)))*22;
    glide(line,dy,duration,delay);
  }
}
function glide(line,dy,duration,delay){
    const a=line.animate([{transform:'translateY('+dy+'px)'},{transform:'translateY(0)'}],
      {duration,delay,fill:'backwards',easing:'cubic-bezier(.235,.08,.155,1)'});
    motion.set(line,{a,dy});
    a.onfinish=()=>{if(motion.get(line)?.a===a)motion.delete(line)};
}
function reset(){
  if(previewRows)commitType();
  stopGlide();clearTimeout(returnTo);drag=null;
  stage.classList.remove('scrub');
  ink=null;fading=null;clock=-1;arrived=-1;focused=-1;painted=false;frameAt=-1;
  pane.replaceChildren();
}


function message(text){
  reset();
  const e=document.createElement('div');
  e.className='ll2 note';e.textContent=text;
  pane.append(e);pane.scrollTop=0;
}
const hasHangul=/[\u1100-\u11ff\u3130-\u318f\ua960-\ua97f\uac00-\ud7ff\uffa0-\uffdc]/;
function draw(){
  reset();
  if(!rows.length)return message('暂无歌词');
  const frag=document.createDocumentFragment();
  for(const row of rows){
    const e=document.createElement('div');
    e.className='ll2';
    if(row.rest){
      e.classList.add('rest');e.setAttribute('aria-label','间奏');
      e.append(document.createElement('i'),document.createElement('i'),document.createElement('i'));
    }else{
      if(/^[\s\d\p{P}]*[\u0590-\u08FF]/u.test(row.text))e.dir='rtl';
      if(hasHangul.test(row.text))e.lang='ko';
      if(e.lang==='ko'||/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(row.text))e.classList.add('cjk');
      e.append(row.text);
      if(row.tr){
        const tr=span('ltr',row.tr);tr.dir='auto';
        if(hasHangul.test(row.tr))tr.lang='ko';
        else if(e.lang==='ko')tr.lang=document.documentElement.lang;
        e.append(tr);
      }
    }
    frag.append(e);
  }
  pane.append(frag);
  painted=true;
  tick(true);
}
// Every line keeps its original text node. Measure the shaped glyphs just once
// on focus (also after font loading or resizing), and move one alpha mask.
// The top strip preserves completed wraps, the middle strip sweeps this wrap,
// the bottom strip leaves translations alone. No replacement glyphs or shadows.
let ink=null,arrived=-1,fading=null;
function erase(el){
  el.classList.remove('timed');
  el.style.removeProperty('mask-size');
  el.style.removeProperty('mask-position');
}
function measure(el,row,limit){
  const ws=words(row);
  if(!ws.length||el.firstChild?.nodeType!==3)return null;
  const node=el.firstChild,rect=el.getBoundingClientRect(),cs=getComputedStyle(el);
  const width=parseFloat(cs.width),height=parseFloat(cs.height);
  if(!width||!height)return null;
  const zoom=rect.width/width,lh=parseFloat(cs.lineHeight),pad=parseFloat(cs.paddingTop);
  const rtl=el.dir==='rtl',em=parseFloat(cs.fontSize),r=document.createRange();
  const track=[];
  let offset=0;
  for(const word of ws){
    // Match the trimmed line, leaving ligatures and inter-word spacing intact.
    const text=word.text.trim();
    if(!text)continue;
    const start=node.data.indexOf(text,offset);
    if(start<0)return null;
    offset=start+text.length;
    r.setStart(node,start);r.setEnd(node,offset);
    const spans=r.getClientRects();
    let pixels=0;
    for(const b of spans)pixels+=b.width;
    if(!pixels)continue;
    let t=word.t;
    for(const b of spans){
      if(b.width<.1)continue;
      const y=pad+Math.max(0,Math.round((((b.top+b.bottom)/2-rect.top)/zoom-pad)/lh-.5))*lh;
      const x=rtl?(rect.right-b.right)/zoom:(b.left-rect.left)/zoom;
      const end=t+(word.end-word.t)*b.width/pixels;
      if(t>=limit)break;
      const prev=track[track.length-1];
      const last=x+b.width/zoom;
      if(prev&&prev.y===y&&(x<prev.a||(Math.abs(prev.b-last)<.03&&x<prev.b-.1))){
        // A split grapheme or a bidi run can return overlapping visual rects.
        prev.b=Math.max(prev.b,last);prev.end=Math.min(end,limit);
      }else track.push({t,end:Math.min(end,limit),y,a:x,b:last,l:0,r:0});
      t=end;
    }
  }
  if(!track.length)return null;
  // Join adjacent word boundaries in the whitespace. Match velocity on both
  // sides of each shared boundary to avoid a hard stop at each syllable.
  const feather=em*.28;
  for(let k=0;k<track.length;k++){
    const a=track[k],b=track[k+1],prev=track[k-1];
    if(!prev||prev.y!==a.y)a.a-=feather;
    if(!b||b.y!==a.y)a.b+=feather;
    else if(b.t-a.end<70){
      a.end=b.t;
      a.b=b.a=Math.max(a.a,(a.b+b.a)*.5);
    }else{
      const margin=Math.max(0,Math.min(feather,(b.a-a.b)*.5));
      a.b+=margin;b.a=Math.max(a.b,b.a-margin);
    }
    if(!b)a.end=Math.max(a.t+1,a.end-Math.min(27,(a.end-a.t)*.09));
    const dt=Math.max(1,a.end-a.t);
    a.speed=Math.max(0,(a.b-a.a)/dt);
    if(!prev||prev.y!==a.y)a.l=a.speed;
    else if(prev.end===a.t){
      a.l=prev.r=2*prev.speed*a.speed/(prev.speed+a.speed||1);
    }
    if(!b||b.y!==a.y)a.r=a.speed;
  }
  const half=Math.ceil(width+em*2);
  const foot=el.lastElementChild?.offsetTop||Math.ceil(height);
  el.style.maskSize='100% 100%,'+(half*2)+'px '+lh+'px,100% 100%,100% 100%';
  return {el,track,width,height,half,rtl,foot,x:NaN,y:NaN};
}
function sweep(ms){
  if(focused<0||ms===clock)return;
  clock=ms;
  const row=rows[focused];
  if(row.rest){
    const dots=pane.children[focused].children;
    const p=Math.min(1,Math.max(0,(ms-row.t)/(row.end-row.t)));
    for(let j=0;j<3;j++){
      const glow=quiet.matches?1:.5+.5*Math.cos((p*3-j*.18)*Math.PI*2);
      dots[j].style.opacity=.36+glow*.62;
      dots[j].style.scale=quiet.matches?1:.86+.24*glow;
    }
    return;
  }
  if(!ink)return;
  const {track,el,width,height,half,rtl,foot}=ink;
  const item=track[Math.max(0,indexAt(track,ms))];
  const dt=Math.max(1,item.end-item.t);
  const u=quiet.matches?Number(ms>=item.t):Math.max(0,Math.min(1,(ms-item.t)/dt));
  // Monotone cubic Hermite interpolation, evaluated against the audio clock.
  let x=item.a+(item.b-item.a)*u*u*(3-2*u)+dt*u*(1-u)*((1-u)*item.l-u*item.r);
  if(rtl)x=width-x;
  if(x===ink.x&&item.y===ink.y)return;
  ink.x=x;ink.y=item.y;
  el.style.maskPosition='0 '+(item.y-height)+'px,'+(x-half).toFixed(3)+'px '+item.y+'px,0 '+foot+'px,0 0';
}
function retime(){
  const row=rows[focused],el=pane.children[focused];
  if(!row||!el)return;
  ink=row.raw?measure(el,row,rows[focused+1]?.t??Infinity):null;
  if(ink)el.classList.add('timed');
  else if(el.classList.contains('timed'))erase(el);
  clock=-1;
}
function focus(index,jump){
  clearLead();
  const prev=focused,list=pane.children,old=list[prev],el=list[index];
  if(fading){erase(fading);fading=null}
  if(old){
    old.classList.remove('cur');
    if(rows[prev].rest)for(const dot of old.children)dot.removeAttribute('style');
    if(ink){
      if(quiet.matches||jump||stage.classList.contains('scrub'))erase(old);
      else fading=old;
    }
  }
  for(const k of [prev-1,prev+1])list[k]?.classList.remove('near');
  focused=index;ink=null;clock=-1;
  if(el){
    el.classList.add('cur');
    list[index-1]?.classList.add('near');
    list[index+1]?.classList.add('near');
    retime();
  }
  if(arrived!==index||jump)align(jump,index);
}
// A partial line can leave during a seek. Keep its exact edge until it fades.
pane.addEventListener('transitionend',e=>{
  if(e.target===fading&&e.propertyName==='opacity'){erase(fading);fading=null}
});
// Audio positions can arrive in blocks. Use the existing display tick to
// smooth timing jitter within 10 ms. Seeks and discontinuities go straight
// to the new audio position, and no timer runs while playback is paused.
let frameAt=-1,frameMs=0;
function reading(at){
  const raw=(scSong&&scSong.id!==songId?0:A.currentTime*1000)||0;
  if(at==null||A.seeking||!visible||document.hidden||quiet.matches){
    frameAt=-1;return raw;
  }
  const dt=at-frameAt;
  let ms=raw;
  if(frameAt>=0&&dt>=0&&dt<68){
    const predicted=frameMs+dt*A.playbackRate;
    const error=predicted-raw;
    if(Math.abs(error)<38)ms=Math.min(raw+10,Math.max(frameMs,raw-10,raw+error*Math.exp(-dt/78)));
  }
  frameAt=at;frameMs=ms;
  return ms;
}

function tick(jump=false,at){
  if(!rows.length||(!visible&&!window.__dlOn))return;
  const ms=reading(at);
  const i=indexAt(rows,ms);
  if(visible&&painted&&!document.hidden){
    if(i!==focused)focus(i,jump);
    else if(i<0&&clock<0){align(true);clock=0}
    else if(jump)align(true);
    sweep(ms);
    const next=rows[i+1];
    if(upcoming&&(A.paused||A.seeking||!next||next.t-ms>120))align(false,i);
    if(!quiet.matches&&!A.paused&&!A.seeking&&next&&arrived!==i+1&&next.t-ms<=105&&i>=0){
      align(false,i+1);
    }
  }
  if(window.__dlOn&&desktop){
    const line=(rows[i]?.rest?i-1:i);
    const j=rows[line]?.number??-1;
    if(j!==desktopIdx){
      desktopIdx=j;desktop.i=j;W.dlData?.(desktop);
    }
  }
}
function prepareDesktop(){
  const lines=[],tr=[];
  for(const row of rows)if(!row.rest){row.number=lines.length;lines.push(row.text);tr.push(row.tr||'')}
  desktop={key:songId,lines,tr};desktopIdx=-2;
  if(!lines.length)W.dlData?.({...desktop,i:-1});
}
function addRests(data){
  const out=[];
  let end=0;
  for(const r of data){
    if(Number.isFinite(end)&&r.t-end>=5500)out.push({t:end+400,end:r.t,rest:true});
    out.push(r);
    end=r.end>r.t?r.end:undefined;
  }
  return out;
}
async function load(id,first){
  const token=++epoch;
  songId=id;loading=true;rows=[];desktop=null;
  reset();
  if(!id){loading=false;if(visible)message('未在播放');return}
  // Deduplicate in-flight reads without accumulating full YRC payloads in CACHE.
  const response=await (first||api('/lyric/new',{id},null,false));
  if(token!==epoch)return;
  let data=parse(response);
  if(!data.length){
    data=parse(await api('/lyric',{id},null,false));
    if(token!==epoch)return;
  }
  loading=false;
  rows=addRests(data);
  loadedAt=Date.now();
  if(window.__dlOn)prepareDesktop();
  if(visible)draw();
  else tick(true);
}
function forget(){
  if(visible||window.__dlOn)return;
  epoch++;songId=null;rows=[];loading=false;
}
function update(initial,first){
  clearTimeout(clean);
  const id=(CUR||Q[qi])?.id;
  visible=LYO;
  if(!window.__dlOn)desktop=null;
  if(!visible){
    clearTimeout(returnTo);stopGlide();
    // Release the DOM after the fade. Only the current track can be reopened
    // from the parsed rows, subject to the user's cache preference.
    clean=setTimeout(()=>{
      if(visible)return;
      reset();
      if(!cacheMinutes||loading||!rows.length)forget();
    },quiet.matches?0:565);
    if(!window.__dlOn)return;
  }
  if(songId!==id||(!loading&&(!rows.length||(!painted&&!desktop&&Date.now()-loadedAt>=cacheMinutes*60000))))return load(id,id===initial?first:null);
  if(loading)return;
  if(window.__dlOn&&!desktop)prepareDesktop();
  if(visible&&!painted)draw();
  else tick(true);
}

function resume(){
  clearTimeout(returnTo);
  stage.classList.remove('scrub');tick();align(false);
}
function browse(){
  stopGlide(true);stage.classList.add('scrub');clearTimeout(returnTo);
  returnTo=setTimeout(resume,2600);
}
pane.addEventListener('wheel',browse,{passive:true});
pane.addEventListener('scroll',()=>{if(stage.classList.contains('scrub')&&!drag)browse()},{passive:true});
pane.addEventListener('pointerdown',e=>{
  if(e.button||!e.isPrimary)return;
  stopGlide(true);
  drag={id:e.pointerId,y:e.clientY,scroll:pane.scrollTop,moved:false};
});
pane.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const dy=drag.y-e.clientY;
  if(!drag.moved&&Math.abs(dy)<5)return;
  if(!drag.moved){
    drag.moved=true;pane.setPointerCapture(e.pointerId);release(true);browse();
  }
  clearTimeout(returnTo);
  pane.scrollTop=drag.scroll+dy;
});
function endDrag(e){
  if(drag?.id!==e.pointerId)return;
  if(drag.moved||e.type==='pointercancel')browse();
  else if(!pane.contains(e.target))resume();
  drag=null;
}
addEventListener('pointerup',endDrag);
addEventListener('pointercancel',endDrag);
pane.addEventListener('click',e=>{
  const el=e.target.closest('.ll2');
  if(!el||!painted)return;
  const item=rows[Array.prototype.indexOf.call(pane.children,el)];
  if(!item||item.rest||scSong&&songId!==scSong.id)return;
  scSeek(item.t*.001);resume();
});
// Pin the same row before changing text metrics. A translation can add hundreds
// of pixels above it. A normal playback glide would wrongly animate that distance.
function relayout(change,animate){
  if(!visible||!painted){change?.();return}
  const list=pane.children,h=pane.clientHeight,scroll=pane.scrollTop;
  const browsing=stage.classList.contains('scrub');
  let k=Math.max(0,arrived>=0?arrived:focused);
  if(browsing){
    let lo=0,hi=list.length;
    const point=scroll+h*.374;
    while(lo<hi){
      const m=(lo+hi)>>>1;
      if(list[m].offsetTop<=point)lo=m+1;else hi=m;
    }
    k=Math.max(0,lo-1);
  }
  const anchor=list[k];
  if(!anchor){change?.();return}
  const aim=browsing?anchor.offsetTop-scroll:h*.374;
  const flip=animate&&!quiet.matches;
  let prior;
  if(flip){
    prior=[];
    const rect=pane.getBoundingClientRect(),zoom=rect.height/h;
    // Also capture neighbours moving into view when translations collapse.
    const count=Math.ceil(h/42)+2;
    for(let j=Math.max(0,k-count);j<=Math.min(k+count,list.length-1);j++){
      const line=list[j];
      prior.push({line,top:(line.getBoundingClientRect().top-rect.top)/zoom});
    }
    for(const {a} of motion.values())a.cancel();
    motion.clear();
  }
  change?.();
  pane.scrollTop=anchor.offsetTop-aim;
  if(browsing&&drag)drag.scroll+=pane.scrollTop-scroll;
  if(flip){
    const now=pane.scrollTop,show=stage.classList.contains('lytr');
    for(const p of prior){
      const y=p.line.offsetTop-now;
      p.dy=p.top-y;
      p.visible=Math.min(y,p.top)<h&&Math.max(y,p.top)+p.line.offsetHeight>0;
    }
    for(const {line,dy,visible} of prior){
      if(!visible)continue;
      if(Math.abs(dy)>1)glide(line,dy,320,0);
      if(show)line.querySelector('.ltr')?.animate(
        [{opacity:0,transform:'translateY(-5px)'},{opacity:1,transform:'none'}],
        {duration:225,delay:45,fill:'backwards',easing:'ease-out'});
    }
  }
  retime();
  tick();
}
function reflow(){relayout(null,false)}

// Keep the panel over the artwork at every window size. Only create it on demand.
const typeKey='lyricTypography';
let panel=null,scale=100,weight=700,previewRows=null;
function writeType(style,size,bold){
  style.setProperty('--ly-scale',size/100);
  // Inter has four static weights. The CJK fonts have only regular and
  // bold. Blend the in-between steps optically, leaving 700 untouched.
  const base=Math.min(700,Math.floor(bold/100)*100);
  style.setProperty('--ly-weight',base);
  const heavy=.034*Math.pow(Math.max(0,bold-700)/200,1.55);
  style.setProperty('--ly-stroke',(bold>=700?heavy:.0049*Math.pow((bold-base)/100,1.55))+'em');
  style.setProperty('--ly-east',bold<700?400:700);
  style.setProperty('--ly-east-stroke',(bold>=700?heavy:.024*Math.pow((bold-400)/300,1.55))+'em');
}
function commitType(){
  writeType(pane.style,scale,weight);
  if(!previewRows)return;
  for(const line of previewRows){
    line.style.removeProperty('--ly-scale');
    line.style.removeProperty('--ly-weight');
    line.style.removeProperty('--ly-stroke');
    line.style.removeProperty('--ly-east');
    line.style.removeProperty('--ly-east-stroke');
  }
  previewRows=null;
}
// Keep continuous slider work proportional to the viewport. On release, apply
// the final metrics to the entire track before the next paint.
function previewType(size,bold){
  const radius=Math.ceil(pane.clientHeight/46)+3;
  scale=size;weight=bold;
  if(!painted||rows.length<=2*radius||stage.classList.contains('scrub'))return commitType();
  const list=pane.children,center=Math.max(0,focused);
  if(!previewRows)previewRows=new Set();
  for(let i=Math.max(0,center-radius);i<=Math.min(list.length-1,center+radius);i++){
    previewRows.add(list[i]);
    writeType(list[i].style,size,bold);
  }
}
try{
  const [s,w]=JSON.parse(localStorage.getItem(typeKey)||'[]');
  if(Number.isInteger(s)&&s>=75&&s<=160&&Number.isInteger(w)&&w>=400&&w<=900){
    scale=s;weight=w;commitType();
  }
}catch{}
function saveType(){
  if(previewRows)relayout(commitType,false);
  try{
    if(scale===100&&weight===700)localStorage.removeItem(typeKey);
    else localStorage.setItem(typeKey,JSON.stringify([scale,weight]));
  }catch{}
}
function outsideType(e){
  if(!panel||panel.contains(e.target))return;
  closeFonts();
}
function closeFonts(){
  if(!panel)return false;
  const el=panel;
  panel=null;
  saveType();
  document.removeEventListener('pointerdown',outsideType,true);
  if(el.contains(document.activeElement))$('#lymore').focus({preventScroll:true});
  el.inert=true;el.removeAttribute('id');
  if(quiet.matches||!LYO)el.remove();
  else{
    const exit=el.animate([{opacity:1,transform:'none'},{opacity:0,transform:'translateY(5px) scale(.97)'}],
      {duration:145,easing:'ease-in',fill:'forwards'});
    exit.onfinish=exit.oncancel=()=>el.remove();
  }
  return true;
}
function fonts(){
  if(!LYO||panel)return;
  const cn=LANG==='zh',title=cn?'字体设置':'Font Settings';
  const el=panel=document.createElement('section');
  el.className='ly-type';el.id='lytype';el.setAttribute('role','dialog');
  el.setAttribute('aria-label',title);
  el.innerHTML=`<header><button type="button" data-action="reset">${cn?'还原':'Reset'}</button>
    <h3>${title}</h3><button type="button" data-action="done">${cn?'完成':'Done'}</button></header>
    <label for="ly-scale">${cn?'字号':'Size'}<output for="ly-scale"></output></label>
    <input type="range" id="ly-scale" min="75" max="160" step="1" value="${scale}">
    <label for="ly-weight">${cn?'粗细':'Weight'}<output for="ly-weight"></output></label>
    <input type="range" id="ly-weight" min="400" max="900" step="10" value="${weight}">`;
  const [size,bold]=el.querySelectorAll('input');
  const reset=el.querySelector('button');
  function render(input,unit){
    const text=input.value+unit;
    input.previousElementSibling.lastElementChild.textContent=text;
    input.setAttribute('aria-valuetext',text);
    input.style.setProperty('--fill',(input.value-input.min)/(input.max-input.min)*100+'%');
  }
  function show(){
    render(size,'%');render(bold,'');
    reset.disabled=scale===100&&weight===700;
  }
  el.oninput=()=>{
    if(scale===size.valueAsNumber&&weight===bold.valueAsNumber)return;
    relayout(()=>previewType(size.valueAsNumber,bold.valueAsNumber),false);
    show();
  };
  el.onchange=saveType;
  el.onpointercancel=saveType;
  reset.onclick=()=>{size.value=100;bold.value=700;el.oninput();saveType()};
  el.querySelector('[data-action=done]').onclick=closeFonts;
  show();$('.lvl',stage).append(el);
  document.addEventListener('pointerdown',outsideType,true);
  if(!quiet.matches)el.animate([{opacity:0,transform:'translateY(9px) scale(.94)'},{opacity:1,transform:'none'}],
    {duration:285,easing:'cubic-bezier(.22,.88,.28,1.08)'});
}
addEventListener('resize',reflow);
document.fonts.addEventListener('loadingdone',reflow);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopGlide();else if(visible){reflow();tick(true)}});
A.addEventListener('timeupdate',()=>{
  if(!visible||document.hidden||A.paused||A.readyState<=2||frameAt<0)tick();
});
for(const type of ['pause','seeking','seeked','loadedmetadata','ended'])A.addEventListener(type,()=>tick());
quiet.addEventListener('change',()=>{stopGlide();clock=-1;tick(true)});
lyricUI={update,tick:()=>tick(false,document.timeline.currentTime),reflow,forget,fonts,closeFonts,translate:change=>relayout(change,true)};

const style=document.createElement('style');
style.textContent=`.ly-type{position:absolute;right:12px;top:132px;width:288px;border-radius:20px;padding:11px 20px 14px;
  -webkit-app-region:no-drag;transform-origin:88% 100%;background:var(--q-bg);color:var(--q-fg);
  backdrop-filter:blur(32px) saturate(155%);box-shadow:0 16px 46px #0004,0 3px 8px #0001,inset 0 0 0 .6px #9995}
.ly-type header{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;margin:0 -8px 11px}
.ly-type h3{font-size:16px;line-height:22px;letter-spacing:-.2px;font-weight:650}
.ly-type button{padding:7px 8px;border-radius:10px;color:var(--acc);font-size:13px;justify-self:start;transition:background-color .16s,opacity .16s}
.ly-type button:last-child{justify-self:end;font-weight:600}
.ly-type button:disabled{opacity:.38;color:inherit;cursor:default}
.ly-type button:not(:disabled):hover{background:#80808819}
.ly-type label{font-size:14px;font-weight:550;display:flex;justify-content:space-between;align-items:center}
.ly-type output{font-size:13px;font-weight:500;font-variant-numeric:tabular-nums;opacity:.68}
.ly-type input{display:block;appearance:none;background:none;cursor:pointer;width:100%;height:27px;touch-action:none;--track:rgba(125,125,135,.26)}
.ly-type input+label{margin-top:10px}
.ly-type input::-webkit-slider-runnable-track{height:5px;border-radius:5px;background:linear-gradient(90deg,var(--acc) var(--fill),var(--track) var(--fill))}
.ly-type input::-webkit-slider-thumb{appearance:none;width:19px;height:19px;margin-top:-7px;border-radius:50%;background:#fff;box-shadow:0 1px 4px #0003,0 .4px 1px #0002,inset 0 0 0 .4px #0001}
.ly-type :focus-visible{outline:2px solid var(--acc);outline-offset:2px;border-radius:10px}
@media(prefers-color-scheme:dark){.ly-type button{color:#65a6ff}}
@media(prefers-reduced-motion:no-preference){
  .ly-type input::-webkit-slider-thumb{transition:transform .24s cubic-bezier(.3,1.5,.48,1)}
  .ly-type input:active::-webkit-slider-thumb{transform:scale(1.14)}
}
#lvr{position:relative;overflow-anchor:none;overscroll-behavior:contain;flex:1;min-width:0;height:100%;overflow-y:auto;overflow-x:hidden;padding:0 10px;scrollbar-width:none;scroll-behavior:auto;
  mask-image:linear-gradient(transparent,#000 14%,#000 83%,transparent)}
#lvr::before,#lvr::after{content:'';display:block;height:45%}
#lvr::after{height:68%}
#lvr .ll2{position:relative;line-height:1.34;letter-spacing:-.3px;
  font-size:calc(clamp(24px,2.4vw,40px) * var(--ly-scale,1));font-weight:var(--ly-weight,700);
  overflow-wrap:break-word;cursor:pointer;padding:12px 0;color:#fff;-webkit-text-stroke:var(--ly-stroke,0px) currentColor;
  opacity:.29;filter:blur(.125em);transition:opacity .375s ease-out,filter .4s cubic-bezier(.22,.55,.24,1)}
#lvr .ll2.near{opacity:.35;filter:blur(.073em)}
#lvr .ll2.approach{filter:none;transition:filter .116s ease-out}
#lvr .ll2.cur,#lvr .ll2.note{opacity:1;filter:none}
#lvr .ll2.note{opacity:.78;cursor:default}
#lvr .ll2[dir=rtl]{text-align:right;--scan:to left}
#lvr .ll2.timed{
  mask-image:linear-gradient(#000 0 0),
    linear-gradient(var(--scan,to right),#000 calc(50% - .28em),#000e calc(50% - .15em),#0002 calc(50% + .15em),transparent calc(50% + .28em)),
    linear-gradient(#000 0 0),linear-gradient(#0006 0 0);
  mask-repeat:no-repeat;
}
#lvr .ll2.cur.timed{transition:filter .18s ease-out}
#lvr .ll2.cjk{font-weight:var(--ly-east,700);-webkit-text-stroke-width:var(--ly-east-stroke,0px)}
#lyv.lytr #lvr .ll2{letter-spacing:0}
#lvr .ltr{display:none;font-size:.6em;font-weight:500;color:rgba(255,255,255,.72);margin-top:6px;line-height:1.35;-webkit-text-stroke:0;word-break:normal}
#lyv.lytr #lvr .ltr{display:block}
#lvr .ll2[lang=ko],#lvr .ltr[lang=ko]{font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text","SF Pro Display","Helvetica Neue",Inter,"PingFang SC","Hiragino Sans GB","PingFang HK","HarmonyOS Sans SC","MiSans VF","Microsoft YaHei UI","Microsoft YaHei","Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",sans-serif;word-break:keep-all;overflow-wrap:anywhere}
#lvr .rest{display:flex;align-items:center;gap:.28em;cursor:default;height:1.8em}
#lvr .rest i{display:block;width:.29em;height:.29em;border-radius:50%;background:currentColor}
#lyv.scrub #lvr .ll2{filter:none;opacity:.78;mask-image:none}
#lyv.scrub #lvr .ll2:is(.cur,:hover){opacity:1}
#lyv.scrub #lvr{cursor:grab}
#lyv.scrub #lvr:active,#lyv.scrub #lvr:active .ll2{cursor:grabbing}
#lyv .lvl b,#lyv .lvl span{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;overflow-wrap:anywhere}
@media(max-height:675px){
 #lyv .lvl b,#lyv .lvl span{-webkit-line-clamp:1}
}
@media(prefers-reduced-motion:reduce){
 #lyv.lytr #lvr .ltr,#lvr .ll2,#lvr .ll2.cur.timed{transition:none;animation:none}
}
`;
document.head.append(style);
})();
