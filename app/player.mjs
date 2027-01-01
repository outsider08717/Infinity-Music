// Loaded on the first explicit request. No second player, cover, audio element
// or lyric tree. Changes that belong only to this mode are undone on exit.
import playerSheet from './player.css' with {type:'css'};

const root=$('#app'),bar=$('#bar'),pane=$('#lvr'),queue=$('#qp');
const lyrics=$('#bly'),list=$('#bqu'),speaker=$('#bvl'),slider=$('#vsl');
const volume=$('#vol'),hint=translationHint(),strip=$('#sbtop');
let session,changing=false,translation=true;
const tr=(cn,en)=>LANG==='zh'?cn:en;
const ease='cubic-bezier(.22,.76,.15,1)';
// Resize events can arrive in bursts on Windows. Give long moves a gentler
// initial slope so the cover stays near its origin during that handoff.
const travel='cubic-bezier(.27,.17,.19,1)';
const moving=new Map();
function animate(el,keys,duration,delay=0,easing=ease){
  if(quiet.matches)return;
  moving.get(el)?.cancel();
  const a=el.animate(keys,{duration,delay,fill:'backwards',easing});
  moving.set(el,a);
  a.oncancel=a.onfinish=()=>{
    if(moving.get(el)!==a)return;
    moving.delete(el);
    if(el.id==='sb')root.classList.remove('returning');
  };
}
function show(el,dy=8,delay=35){
  // Keep heavy text surfaces out of the first native resize paint. Buttons
  // remain focusable from the moment the keyboard enters the new layout.
  const from={opacity:0,transform:'translateY('+dy+'px)'};
  const to={opacity:1,transform:'none'};
  if(el===pane||el===queue){from.visibility='hidden';to.visibility='visible'}
  animate(el,[from,to],315,delay);
}
// Sample the current presentation (including any interrupted animation) once.
// All end positions are read together before starting compositor animations.
function measure(){
  if(quiet.matches)return null;
  // The cover, metadata and both actions travel together on the same layer.
  const nodes=[$('#lvi'),$('.bcn'),$('.bm')];
  return {w:innerWidth,h:innerHeight,items:nodes.map(el=>[el,el.getBoundingClientRect()])};
}
function morph(before,entering,panels=false){
  for(const anim of moving.values())anim.cancel();
  moving.clear();
  root.classList.remove('returning');
  if(!before||quiet.matches||!LYO)return;
  const fit=Math.min(1,innerWidth/before.w,innerHeight/before.h);
  const dx=(innerWidth-before.w*fit)/2,dy=(innerHeight-before.h*fit)/2;
  const pairs=before.items.map(([el,r])=>[el,r,el.getBoundingClientRect()]);
  for(const [el,old,now] of pairs){
    if(!now.width||!old.width||!old.height||!now.height)continue;
    const art=el.id==='lvi';
    const x=old.left*fit+dx-now.left,y=old.top*fit+dy-now.top;
    const scale=fit*(art?old.width/now.width:Math.min(1.1,old.width/now.width));
    if(Math.abs(x)+Math.abs(y)<.5&&Math.abs(scale-1)<.01)continue;
    const from='translate('+x+'px,'+y+'px) scale('+scale+')';
    if(art){
      const origin=el.offsetLeft+'px '+el.offsetTop+'px';
      animate(el.parentElement,[{transformOrigin:origin,transform:from},{transformOrigin:origin,transform:'none'}],480,0,travel);
    }else{
      animate(el,[{transformOrigin:'0 0',transform:from,opacity:.24},
        {transformOrigin:'0 0',transform:'none',opacity:1}],420,15,travel);
    }
  }
  if(!root.classList.contains('solo'))show(queue.classList.contains('on')?queue:pane,panels?10:20,panels?25:70);
  if(panels)return;
  if(entering){
    show($('#playerTools'),-6);show(volume,-6);show($('.brt'));
  }else{
    show($('#expandPlayer'),-6);
    root.classList.add('returning');
    animate($('#sb'),[{transform:'translateX(-100%)',opacity:0},{transform:'none',opacity:1}],405);
  }
}
function label(el,name){
  el.title=name;el.setAttribute('aria-label',name);
}
function button(id,name,svg,action){
  const b=document.createElement('button');
  b.id=id;label(b,name);
  b.innerHTML='<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+svg+'</svg>';
  b.onclick=action;return b;
}
function updateWindow(){
  const full=!!document.fullscreenElement;
  label($('#playerWindow'),full?tr('切换到窗口播放','Play in window'):tr('全屏播放','Full-screen player'));
  $('#playerWindow').setAttribute('aria-pressed',String(full));
}
function sound(){
  const off=!A.volume||A.muted;
  if(speaker.getAttribute('aria-pressed')!==String(off)){
    speaker.setAttribute('aria-pressed',String(off));
    label(speaker,off?tr('取消静音','Unmute'):tr('静音','Mute'));
    speaker.innerHTML=off?'<svg width="21" height="21" viewBox="0 0 24 24" fill="currentColor"><path d="M2 9h4l6-4v14l-6-4H2z"/><path d="m16 10 5 5m0-5-5 5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>':ic('vol',22,1.8);
  }
  slider.setAttribute('aria-valuenow',Math.round(A.volume*100));
  if(!off)session.level=A.volume;
}
function qualityLabel(){
  const levels={standard:tr('标准','Standard'),higher:tr('较高','Higher'),exhigh:tr('极高','High'),
    lossless:tr('无损','Lossless'),hires:'Hi-Res',jyeffect:tr('高清环绕声','Surround'),sky:tr('沉浸环绕声','Spatial')};
  const name=A.src&&CUR&&scSong?.id===CUR.id&&Object.hasOwn(levels,streamLevel)?levels[streamLevel]:'';
  const badge=$('#btime i');
  badge.replaceChildren();
  if(name){badge.innerHTML=ic('wave',15,2);badge.append(name)}
  if(!A.src&&!resumeAt)$('#bpr i').style.width='0%';
  paintTime();
}
function view(mode){
  const before=measure(),queued=mode==='queue',shown=mode==='lyrics';
  const outgoing=queue.classList.contains('on')?queue:lyrics.classList.contains('on')?pane:null;
  if(queued!==queue.classList.contains('on'))qT();
  root.classList.toggle('solo',mode==='solo');
  root.classList.toggle('lineup',queued);
  lyrics.classList.toggle('on',shown);
  lyrics.setAttribute('aria-pressed',String(shown));
  list.setAttribute('aria-pressed',String(queued));
  lyricUI.wordsHidden=!shown;
  if(shown){lyricUI.reflow();wakeDisplay()}
  morph(before,true,true);
  if(outgoing)animate(outgoing,[
    {visibility:'visible',opacity:1,transform:'none',pointerEvents:'none'},
    {visibility:'visible',opacity:0,transform:'translateY(-7px)',pointerEvents:'none'}
  ],145);
}
function setTranslation(on){
  $('#lyv').classList.toggle('lytr',on);
  $('#ltrb').classList.toggle('on',on);
}
function mount(){
  document.adoptedStyleSheets.push(playerSheet);
  const tools=document.createElement('div');
  tools.id='playerTools';
  tools.append(button('playerClose',tr('退出全屏播放 (Esc)','Exit player (Esc)'),'<path d="m5 5 14 14M19 5 5 19"/>',exit),
    button('playerWindow','', '<rect x="2" y="3" width="16" height="13" rx="2"/><rect x="9" y="10" width="13" height="10" rx="1.8" fill="currentColor"/>',toggleWindow));
  const controller=new AbortController(),{signal}=controller;
  const originals=new Map();
  const bind=(el,fn,name)=>{
    originals.set(el,{click:el.onclick,title:el.getAttribute('title'),aria:el.getAttribute('aria-label')});
    el.onclick=fn;
    if(name)label(el,name);
  };
  session={controller,originals,level:A.volume||.7,volumeIcon:$('#vi'),
    keyboard:$('#expandPlayer').matches(':focus-visible'),translation:$('#lyv').classList.contains('lytr')};
  lyricUI.exitPlayer=exit;
  lyricUI.showLyrics=()=>{if(lyricUI.wordsHidden)view('lyrics')};
  setTranslation(translation);
  root.classList.add('immersive');
  $('#main').inert=true;$('#nav').inert=true;$('#user').inert=true;
  strip.append(tools);
  bind($('#t_x'),()=>document.fullscreenElement?toggleWindow():W.max?.());
  bind(lyrics,()=>view(lyrics.classList.contains('on')?'solo':'lyrics'),tr('歌词','Lyrics'));
  bind(list,()=>view(list.classList.contains('on')?'lyrics':'queue'),tr('播放队列','Queue'));
  bind(speaker,()=>{A.muted=false;volSet(A.volume?0:session.level);sound()});
  bind($('#ltrb'),e=>{
    e.stopPropagation();trT();
    translation=e.currentTarget.classList.contains('on');
    e.currentTarget.setAttribute('aria-pressed',String(translation));
  },tr('歌词翻译','Translation'));
  $('#ltrb').setAttribute('aria-pressed',String($('#ltrb').classList.contains('on')));
  lyrics.setAttribute('aria-pressed','true');
  list.setAttribute('aria-pressed','false');
  $('.brt').prepend(hint);
  volume.append(speaker);
  const output=document.createElement('button');
  output.id='vi';
  label(output,tr('音频输出','Audio output'));
  lyricUI.bindPanel(output,'outputs');
  session.volumeIcon.replaceWith(output);
  output.innerHTML='<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M5.5 17a9 9 0 1 1 13 0M8 14.5a5.6 5.6 0 1 1 8 0"/><path d="m12 13-6 8h12z" fill="currentColor" stroke-linejoin="round"/></svg>';
  $('#lva').textContent=$('#bt2').textContent;
  slider.tabIndex=0;
  slider.setAttribute('role','slider');
  slider.setAttribute('aria-label',tr('音量','Volume'));
  slider.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowDown','ArrowRight','ArrowUp','Home','End'].includes(e.key)||e.ctrlKey)return;
    e.preventDefault();e.stopPropagation();
    volSet(e.key==='Home'?0:e.key==='End'?1:A.volume+(['ArrowLeft','ArrowDown'].includes(e.key)?-.05:.05));
  },{signal});
  mediaEvents.addEventListener('volumechange',sound,{signal});
  mediaEvents.addEventListener('loadedmetadata',qualityLabel,{signal});
  mediaEvents.addEventListener('emptied',qualityLabel,{signal});
  document.addEventListener('fullscreenchange',onChange,{signal});
  sound();qualityLabel();
}
function unmount(){
  if(!session)return;
  const {controller,originals,volumeIcon,keyboard}=session;
  mcl(true);controller.abort();
  if(queue.classList.contains('on'))qT();
  if(!lyrics.classList.contains('on')&&LYO)lyrics.classList.add('on');
  for(const [el,{click,title,aria}] of originals){
    el.onclick=click;
    el.removeAttribute('aria-pressed');
    if(title===null)el.removeAttribute('title');else el.title=title;
    if(aria===null)el.removeAttribute('aria-label');else el.setAttribute('aria-label',aria);
  }
  for(const key of ['tabindex','role','aria-label','aria-valuenow'])slider.removeAttribute(key);
  clearTimeout(VOLT);volume.classList.remove('on');
  $('#vi').replaceWith(volumeIcon);
  speaker.innerHTML=ic('vol',20,1.8);
  $('.brt').append(speaker);
  hint.classList.remove('show');
  document.body.append(hint);
  $('#playerTools').remove();
  $('#lva').textContent=(CUR||Q[qi])?.ar||'';
  $('#btime i').textContent='/';
  for(const el of [bar,volume,queue,$('#sb')])el.style.transition='none';
  root.classList.remove('immersive','solo','lineup');
  document.adoptedStyleSheets=document.adoptedStyleSheets.filter(sheet=>sheet!==playerSheet);
  $('#main').inert=false;$('#nav').inert=false;$('#user').inert=false;
  setTranslation(session.translation);
  lyricUI.exitPlayer=lyricUI.showLyrics=null;
  lyricUI.wordsHidden=false;session=null;wakeDisplay();
  paintTime();
  if(LYO)lyricUI.reflow();
  // Flush the base layout before restoring the normal hover/slide transitions.
  void bar.offsetWidth;
  for(const el of [bar,volume,queue,$('#sb')])el.style.removeProperty('transition');
  if(keyboard&&LYO)$('#expandPlayer').focus({preventScroll:true});
}
// A system Escape can leave HTML full screen without clicking an app control.
function onChange(){
  if(changing||!session||document.fullscreenElement||session.windowed)return;
  const before=measure();
  unmount();morph(before,false);
}
// Commit both the layout and its inverse transforms in the FIRST resized frame.
// Electron may resolve requestFullscreen several frames later, and maximized
// or borderless windows can change state without a resize at all.
async function resizeTo(full,commit){
  changing=true;
  root.classList.add('player-sizing');
  let done=false;
  function apply(){
    if(done)return;
    done=true;
    commit();
  }
  addEventListener('resize',apply,{once:true,capture:true});
  try{
    if(full)await document.documentElement.requestFullscreen();
    else if(document.fullscreenElement)await document.exitFullscreen();
  }catch{ /* A denied system request still allows the in-window layout. */ }
  finally{
    removeEventListener('resize',apply,true);
    changing=false;
    try{apply()}finally{root.classList.remove('player-sizing')}
  }
}
async function toggleWindow(){
  if(changing||!session)return;
  mcl(true);
  const before=measure(),current=session;
  await resizeTo(!document.fullscreenElement,()=>{
    if(current!==session)return;
    if(!lyricUI.wordsHidden)lyricUI.reflow();
    morph(before,true,true);
  });
  if(current!==session)return;
  if(session.closeRequested)return exit();
  session.windowed=!document.fullscreenElement;
  updateWindow();
}
async function exit(){
  if(!session)return;
  if(!LYO){
    unmount();
    if(document.fullscreenElement)await document.exitFullscreen().catch(()=>{});
    return;
  }
  if(changing){session.closeRequested=true;return}
  const before=measure();
  await resizeTo(false,()=>{unmount();morph(before,false)});
}
export async function enter(){
  if(session||changing||!LYO)return;
  lyricUI.closeFonts();mcl();
  if(queue.classList.contains('on'))qT();
  const before=measure();
  await resizeTo(true,()=>{
    if(!LYO)return;
    mount();lyricUI.reflow();morph(before,true);
  });
  if(!session||!LYO){if(document.fullscreenElement)await document.exitFullscreen();return}
  if(session.closeRequested)return exit();
  session.windowed=!document.fullscreenElement;
  updateWindow();
  if(session.keyboard)$('#playerClose').focus({preventScroll:true});
}
