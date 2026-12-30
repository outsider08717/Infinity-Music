// One anchored surface for the playback page. No secondary BrowserWindow,
// global blur, per-frame layout, or device enumeration for a song menu.
import sheet from './panels.css' with {type:'css'};
import {outputs} from './output.mjs';

const links={
  albn:'<rect x="4.5" y="7.5" width="15" height="15" rx="2.6"/><path d="M6.5 4.6h11M8.5 1.8h7"/>',
  mic:'<path d="m14.5 5.5 4 4M12 7.5l4.5 4.5L5 21l-2-2zM12 15.25V22m-9-2-1 1"/><path d="M14.25 5.25a4 4 0 0 1 5.66 5.66z" fill="currentColor"/>'
};
function destinations(song){
  const rows=[],names=(song.ar||'').split(' / '),ids=song.arids||[song.arid];
  if(song.al)rows.push({i:'albn',t:'Go to Album',sub:song.aln,fn:()=>go({t:'album',id:song.al})});
  ids.forEach((id,i)=>{
    if(id&&ids.indexOf(id)===i)rows.push({i:'mic',t:'Go to Artist',sub:names[i],fn:()=>go({t:'artist',id})});
  });
  return rows;
}
function renderActions(panel,song,compact){
  const items=destinations(song);
  if(!compact){
    if(items.length)items.push({sep:1});
    items.push(...songCommands(song),{sep:1},fontItem());
  }
  for(const item of items){
    if(item.sep){panel.append(document.createElement('hr'));continue}
    const el=document.createElement('a'),label=document.createElement('div');
    el.tabIndex=-1;el.setAttribute('role','menuitem');
    el.innerHTML=links[item.i]?'<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round">'+links[item.i]+'</svg>':ic(item.i,19,1.65);
    label.textContent=LANG==='zh'?langTr(item.t):item.t;
    if(item.sub){
      el.className='two';
      const sub=document.createElement('small');
      sub.textContent=item.sub;label.append(sub);
      el.title=item.sub;
    }
    el.append(label);
    el.onclick=()=>{mcl();item.fn()};
    panel.append(el);
  }
}
function place(panel,anchor,kind){
  const b=anchor.getBoundingClientRect(),audio=kind==='outputs',byline=kind==='links';
  const ceiling=audio?0:Math.min(b.top,$('#lvt').getBoundingClientRect().top)-9;
  if(!audio)panel.style.maxHeight=Math.max(132,ceiling-9)+'px';
  const width=panel.offsetWidth,height=panel.offsetHeight;
  if(!audio&&panel.scrollHeight>height)panel.style.overflowY='auto';
  const clamp=(x,size,max)=>Math.max(9,Math.min(x,max-size-9));
  const x=audio?innerWidth-width-14:byline?b.left-25:b.right-width+8;
  const y=audio?b.bottom+10:ceiling-height;
  const left=clamp(x,width,innerWidth),top=clamp(y,height,innerHeight);
  panel.style.left=left+'px';panel.style.top=top+'px';
  panel.style.transformOrigin=(b.left+(byline?34:b.width/2)-left)+'px '+(b.top+b.height/2-top)+'px';
}
function entrance(panel){
  // Measured against the supplied slow-motion frames. Most of the travel
  // finishes in 170ms. Only the last 1.6% is a damped return.
  if(quiet.matches)return;
  return panel.animate([
    {transform:'scale(.43)',opacity:0,offset:0},
    {transform:'scale(.59)',opacity:.21,offset:.105},
    {transform:'scale(.8)',opacity:.52,offset:.25},
    {transform:'scale(.922)',opacity:.81,offset:.33},
    {transform:'scale(.984)',opacity:.974,offset:.42},
    {transform:'scale(1.016)',opacity:1,offset:.58},
    {transform:'scale(1.006)',opacity:1,offset:.77},
    {transform:'none',opacity:1}
  ],{duration:410});
}
export function open(anchor,kind,keyboard){
  const panel=$('#mnu'),song=CUR||Q[qi];
  const events=new AbortController(),{signal}=events;
  let anim,device;
  function dispose(){
    if(playerMenu!==state)return;
    anim?.cancel();playerMenu=null;
    panel.className='';panel.replaceChildren();panel.removeAttribute('style');
    panel.removeAttribute('role');panel.removeAttribute('aria-label');panel.removeAttribute('aria-busy');
    document.adoptedStyleSheets=document.adoptedStyleSheets.filter(s=>s!==sheet);
  }
  function close(immediate){
    if(signal.aborted){if(immediate)dispose();return}
    events.abort();
    if(immediate||quiet.matches){dispose();return}
    // If a second tap arrives during expansion, collapse from its live pose.
    let from={transform:'none',opacity:1};
    if(anim?.playState==='running'){
      const live=getComputedStyle(panel);
      from={transform:live.transform,opacity:live.opacity};
    }
    anim?.cancel();
    panel.classList.remove('on');
    anim=panel.animate([from,{transform:'scale(.51)',opacity:0}],{duration:137,easing:'cubic-bezier(.33,.02,.5,1)'});
    anim.onfinish=dispose;
  }
  const state=playerMenu={close,track(s){
    if(signal.aborted)return;
    if(device)device.track(s);
    else if(song!==s)mcl(true);
  }};
  document.adoptedStyleSheets.push(sheet);
  MF=[];panel.replaceChildren();panel.removeAttribute('style');
  panel.className='player-menu '+kind+' on';
  panel.setAttribute('role','menu');
  panel.setAttribute('aria-label',anchor.getAttribute('aria-label')||anchor.title);
  const items=()=>$$('a:not([aria-disabled=true])',panel);
  function focusFirst(){
    const first=$('a[aria-checked=true]',panel)||items()[0];
    first?.focus({preventScroll:true});
  }
  if(kind==='outputs')device=outputs(panel,song,signal,keyboard?focusFirst:null);
  else renderActions(panel,song,kind==='links');
  place(panel,anchor,kind);
  anim=entrance(panel);
  if(keyboard)focusFirst();
  function onKey(e){
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    const key=e.key;
    if(key==='Tab'){anchor.focus({preventScroll:true});mcl();return}
    if(!['ArrowDown','ArrowUp','Home','End','Enter',' ','Escape'].includes(key))return;
    e.stopPropagation();e.preventDefault();
    if(key==='Escape'){
      if(!e.repeat){mcl();anchor.focus({preventScroll:true})}
      return;
    }
    const list=items(),i=list.indexOf(document.activeElement);
    if(key==='Enter'||key===' '){
      if(i<0)focusFirst();else if(!e.repeat)list[i].click();
      return;
    }
    const n=list.length;
    if(!n)return;
    const to=key==='Home'?0:key==='End'?n-1:key==='ArrowUp'?(i<=0?n-1:i-1):(i+1)%n;
    list[to].focus({preventScroll:true});
    list[to].scrollIntoView({block:'nearest'});
  }
  if(document.fullscreenElement&&navigator.keyboard?.lock){
    navigator.keyboard.lock(['Escape']).catch(()=>{});
    signal.addEventListener('abort',()=>navigator.keyboard.unlock(),{once:true});
  }
  window.addEventListener('keydown',onKey,{capture:true,signal});
  window.addEventListener('resize',()=>mcl(true),{signal});
  window.addEventListener('blur',()=>mcl(true),{signal});
}
