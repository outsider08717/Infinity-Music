// Route the existing Web Audio destination. Setting a sink only on the
// HTMLAudioElement would leave the analyser graph on the default speakers.
// No capture permission, device names in storage, polling or second player.
const tr=(zh,en)=>LANG==='zh'?zh:en;
const hardware=()=>navigator.mediaDevices;
const current=()=>playbackOutput().sinkId||'';
let view,observed,switching=false,pending,revision=0;

function watch(){
  // AudioContext can suspend on an unplug even before devicechange arrives.
  const next=current()&&playbackOutput()!==A?playbackOutput():null;
  if(next===observed)return;
  observed?.removeEventListener('error',recover);
  observed=next;
  observed?.addEventListener('error',recover);
}
function recover(){
  if(current())choose('',true);
}
async function choose(id,lost=false){
  // Serialize destination changes; a rapid second selection must not be lost.
  if(switching){
    if(!lost||!pending)pending={id,lost,previous:current()};
    return;
  }
  if(id===current())return;
  switching=true;view?.busy(true);
  try{
    const output=playbackOutput(true);
    await output.setSinkId(id);
    if(output.state==='suspended'&&!A.paused)await output.resume();
    if(lost)toast(tr('设备已断开，已切换到系统默认输出','Device disconnected. Using system default.'));
  }catch{
    toast(tr('无法切换音频输出，请检查设备连接','Could not switch output. Check the connection.'));
  }finally{
    switching=false;
    view?.busy(false);
    view?.select(current());
    watch();
    if(pending){
      const next=pending;pending=null;
      if(!next.lost||current()===next.previous)choose(next.id,next.lost);
    }
  }
}
async function refresh(){
  const ticket=++revision;
  if(!hardware()?.enumerateDevices||typeof playbackOutput().setSinkId!=='function'){
    view?.message(tr('当前仅支持系统默认输出','Only system default is available'));return;
  }
  try{
    const all=await hardware().enumerateDevices();
    if(ticket!==revision)return;
    const seen=new Set(['','default','communications']);
    const list=[{id:'',name:tr('系统默认输出','System default')}];
    for(const d of all){
      if(d.kind!=='audiooutput'||!d.deviceId||seen.has(d.deviceId))continue;
      seen.add(d.deviceId);
      list.push({id:d.deviceId,name:d.label||tr('音频设备 ','Audio device ')+list.length});
    }
    if(current()&&!seen.has(current()))await choose('',true);
    if(ticket===revision)view?.render(list);
  }catch{
    if(ticket===revision)view?.message(tr('无法读取设备，请重新打开','Reopen to try loading devices again'));
  }
}
function icon(name,system){
  const body=system
    ?'<rect x="2" y="3" width="20" height="14" rx="2.8"/><path d="M12 17v4m-4 0h8"/>'
    :/head|ear|buds|pods|耳|蓝牙|bluetooth/i.test(name)
    ?'<path d="M3 15v-3a9 9 0 0 1 18 0v3"/><rect x="3" y="12" width="5" height="9" rx="2.3"/><rect x="16" y="12" width="5" height="9" rx="2.3"/>'
    :'<rect x="5.3" y="1.8" width="13.4" height="20.4" rx="2.8"/><path d="M11 6h2"/><circle cx="12" cy="14.5" r="3.5"/>';
  return '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">'+body+'</svg>';
}
export function outputs(panel,song,signal,focus){
  panel.innerHTML='<header><img alt=""><div><strong><b></b><i>E</i></strong><small></small></div><span aria-hidden="true"></span></header><section></section>';
  const list=$('section',panel),cover=$('img',panel);
  let rows=[],drag=null;
  function track(s){
    const src=$('#bi').getAttribute('src');
    cover.hidden=!src;
    if(src)cover.src=src;
    $('header b',panel).textContent=s?.name||'Infinity Music';
    $('header i',panel).hidden=!s?.ex;
    $('header small',panel).textContent=s?.ar||'';
  }
  function volume(){
    list.style.setProperty('--level',A.muted?0:A.volume);
  }
  function dragVolume(e){
    if(!e.isPrimary||e.button||switching||e.currentTarget.getAttribute('aria-checked')!=='true')return;
    const row=e.currentTarget,{left,width}=row.getBoundingClientRect();
    row.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,left,width};
  }
  list.onpointermove=e=>{
    if(!drag||e.pointerId!==drag.id)return;
    if(!(e.buttons&1)){drag=null;return}
    if(!drag.moved&&Math.abs(e.clientX-drag.x)<4)return;
    drag.moved=true;
    A.muted=false;volSet((e.clientX-drag.left)/drag.width);
  };
  list.onpointerup=list.onpointercancel=list.onlostpointercapture=()=>{drag=null};
  function busy(value){
    panel.setAttribute('aria-busy',String(value));
  }
  function select(id){
    for(const {row,device} of rows)row.setAttribute('aria-checked',String(id===device));
  }
  function message(text){
    drag=null;rows=[];
    const status=document.createElement('p');
    status.setAttribute('role','status');status.textContent=text;
    list.replaceChildren(status);
  }
  function render(devices){
    drag=null;
    const refocus=list.contains(document.activeElement);
    rows=devices.map(({id,name})=>{
      const row=document.createElement('a');
      row.tabIndex=-1;row.setAttribute('role','menuitemradio');
      row.innerHTML=icon(name,!id)+'<span></span><svg class="check" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="m4 12 6 7 10-15"/></svg>';
      $('span',row).textContent=name;
      row.title=name;
      row.onclick=()=>choose(id);
      row.onpointerdown=dragVolume;
      return {row,device:id};
    });
    select(current());
    list.replaceChildren(...rows.map(x=>x.row));
    const active=$('a[aria-checked=true]',list);
    if(focus||refocus){active?.focus({preventScroll:true});focus=null}
    if(active&&list.scrollHeight>list.clientHeight)active.scrollIntoView({block:'nearest'});
  }
  const result=view={render,track,select,busy,message};
  track(song);volume();busy(switching);
  message(tr('正在查找音频设备…','Finding audio devices…'));
  mediaEvents.addEventListener('volumechange',volume,{signal});
  hardware()?.addEventListener('devicechange',refresh,{signal});
  signal.addEventListener('abort',()=>{
    if(view===result){view=null;revision++}
  },{once:true});
  refresh();
  return result;
}
