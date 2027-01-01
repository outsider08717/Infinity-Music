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
  .mc-settings{overflow:auto;overscroll-behavior:contain}
  .mc-dialog{outline:none}
  .mc-open,.mc-tip,.mc-community{padding:0}
  @media(max-height:685px){
    .mc-settings section{padding:12px 0}
    .mc-settings .mc-disk{padding:10px 0}
    .mc-general .mc-row{min-height:45px}
    .mc-general .mc-seg,.mc-settings .mc-general p{margin-top:8px}
  }
  .mc-qr{text-align:center;padding:18px 0 13px}
  .mc-qr img{display:block;margin:auto;width:318px;height:auto;
    border-radius:16px;box-shadow:0 3px 14px #0001,inset 0 0 0 .5px var(--line);-webkit-user-drag:none}
  @media(max-height:635px){.mc-qr img{width:296px}}
  .mc-qr p{margin-top:14px;font-size:13px}
  .mc-dialog.mc-feedback{padding:24px 26px 18px;width:396px;border-radius:25px}
  .mc-feedback h3{font-size:19px;line-height:25px}
  .mc-group{text-align:center;display:flex;align-items:center;flex-direction:column;padding-top:18px}
  .mc-group p{font-size:13.5px;line-height:1.6;opacity:.8;text-wrap:balance;margin:0 0 17px}
  .mc-group-code{position:relative;overflow:hidden;flex:none;width:clamp(208px,37vh,246px);aspect-ratio:1;
    border-radius:21px;background:#26252a;box-shadow:0 3px 13px #0001}
  /* Frame the 964px square around the code in the supplied 1279 × 2275 JPEG. */
  .mc-group-code img{display:block;position:absolute;top:-82.21%;left:-16.34%;width:132.68%;height:auto;-webkit-user-drag:none}
  .mc-group-code:after{content:"";position:absolute;inset:0;border-radius:inherit;box-shadow:inset 0 0 0 1px #ffffff0d}
  .mc-group-code span{height:100%;color:#fff;display:grid;place-items:center;font-size:14px}
  .mc-group-number{display:flex;align-items:center;justify-content:center;gap:10px;height:43px;padding:0 16px;
    border-radius:23px;background:var(--pill);margin:14px 0;white-space:nowrap}
  .mc-group-number:hover{background:color-mix(in srgb,currentColor 13%,transparent)}
  .mc-group-number span{font-size:13px;opacity:.74;font-weight:550}
  .mc-group-number strong{font-size:20px;font-weight:670;letter-spacing:.45px;font-variant-numeric:tabular-nums}
  .mc-group-number svg{color:var(--acc)}
  .mc-group footer{align-self:stretch;display:flex;justify-content:space-between;align-items:center;
    border-top:1px solid #85858d40;padding-top:14px;gap:12px}
  .mc-group footer label{display:flex;align-items:center;gap:8px;font-size:13px;cursor:pointer}
  .mc-group input{width:17px;height:17px;cursor:pointer;accent-color:var(--acc);color-scheme:light dark}
  @media(forced-colors:none){
    .mc-group input{appearance:none;display:grid;place-items:center;border-radius:5px;background:var(--pill);
      box-shadow:inset 0 0 0 1px #88889080}
    .mc-group input:checked{background:var(--acc);box-shadow:none}
    .mc-group input:after{content:"";width:8px;height:4px;border:solid white;border-width:0 0 2px 2px;
      transform:translateY(-1px) rotate(-45deg) scale(.4);opacity:0}
    .mc-group input:checked:after{transform:translateY(-1px) rotate(-45deg);opacity:1}
    .mc-group input:focus-visible{outline:2px solid var(--acc);outline-offset:2px}
  }
  @media(prefers-reduced-motion:no-preference){
    .mc-group input{transition:background-color .16s}
    .mc-group input:after{transition:opacity .14s,transform .23s var(--e)}
  }
  .mc-group footer button{background:var(--btn-bg);color:var(--btn-fg);padding:0 22px}
  .mc-feedback .mc-away{top:17px;right:17px}
  .mc-settings .mc-group{padding:24px 0 12px}
  .mc-settings .mc-group footer{justify-content:center;padding:16px 0 6px}
  @media(max-height:685px){
    .mc-group,.mc-settings .mc-group{padding-top:15px}
    .mc-group-number{margin:12px 0}
  }
  .mc-dialog.mc-invite{width:358px;padding:28px;text-align:center;border-radius:26px}
  .mc-invite h3{font-size:20px;letter-spacing:-.45px}
  .mc-invite p{font-size:14px;line-height:1.55;opacity:.78;margin:9px 0 21px;text-wrap:balance}
  .mc-invite small{display:block;font-size:12px;margin:14px 0 -6px;opacity:.72}
  .mc-away{position:absolute;top:14px;right:14px;display:grid;place-items:center;
    width:27px;height:27px;border-radius:50%;padding:0;background:var(--pill);color:var(--c-sub)}
  .mc-away:hover{color:inherit}
  .mc-mark{position:relative;width:66px;height:66px;margin:0 auto 19px}
  .mc-mark img{display:block;border-radius:15px;-webkit-user-drag:none}
  .mc-mark span{display:grid;place-items:center;position:absolute;right:-9px;bottom:-5px;
    width:31px;height:31px;border-radius:50%;background:var(--c-bg);color:#ffae0b;
    box-shadow:0 2px 8px #0002,inset 0 0 0 .5px var(--line)}
  .mc-invite .mc-action{display:flex;justify-content:center;align-items:center;gap:7px;width:100%;height:40px;border-radius:21px;font-size:14px}
  .mc-invite .mc-project{background:var(--btn-bg);color:var(--btn-fg);margin-bottom:9px}
  .mc-invite .mc-action:hover{filter:none;opacity:.84}
  @keyframes mcShine{
    0%{opacity:0;transform:scale(.6) rotate(-22deg)}
    56%{opacity:1;transform:scale(1.14) rotate(7deg)}
    81%{transform:scale(.975) rotate(-2deg)}
    100%{transform:none}
  }
  @media(prefers-reduced-motion:no-preference){
    .mc-mark span{animation:mcShine .48s .1s ease-out backwards}
    .mc-mark svg,.mc-tip svg:first-child{transition:transform .36s cubic-bezier(.25,1.55,.43,1),color .18s}
    .mc-invite:has(.mc-project:is(:hover,:focus-visible)) .mc-mark svg{transform:rotate(14deg) scale(1.12)}
    .mc-dialog .mc-tip:hover svg:first-child{transform:scale(1.13);color:var(--red)}
  }
  .mc-settings .mc-product{flex-direction:column;text-align:center;gap:9px;padding:20px 0 22px}
  .mc-settings .mc-product img{width:68px;height:68px}
  .mc-release .mc-product{padding-right:10px}
  .mc-release article:focus{outline:none}
  .mc-dialog .mc-back{border-radius:12px}
  .mc-acts .mc-action:focus-visible,.mc-action:focus-visible{outline-offset:2px}
  .mc-check .mc-refresh{color:var(--acc);font-size:13px;flex:none;display:grid;place-items:center;width:32px;height:32px;border-radius:18px}
  .mc-refresh:hover{background:var(--pill)}
  .mc-back{position:absolute;left:16px;top:13px;display:flex;align-items:center;gap:1px;padding:8px 6px;font-size:14px;font-weight:550;color:var(--acc)}
  .mc-dialog [hidden]{display:none!important}
  .mc-row{display:flex;align-items:center;gap:10px;min-height:51px;width:100%;font-size:14px;font-weight:500;text-align:left}
  .mc-row>svg:first-child{color:var(--acc)}
  .mc-row>span:first-of-type{flex:1}
  .mc-settings .mc-row,.mc-check{border-top:1px solid #85858d40}
  .mc-row small,.mc-check small,.mc-release small,.mc-product small{font-size:12.5px;font-weight:400;color:inherit;opacity:.63;font-variant-numeric:tabular-nums}
  .mc-row small{display:block;margin-top:2px}
  .mc-row>svg:last-child{opacity:.43}
  .mc-row:hover>svg:last-child{opacity:.9}
  .mc-dialog .mc-switch{width:38px;height:23px;flex:none;position:relative;border-radius:15px;background:#87878d52;
    transition:background-color .2s ease,opacity .16s;cursor:pointer}
  .mc-switch:before{content:"";position:absolute;top:2px;left:2px;border-radius:50%;background:#fff;height:19px;width:19px;
    box-shadow:0 1px 3px #0003,0 0 0 .5px #0001;transition:transform .27s var(--e)}
  .mc-switch[aria-checked=true]{background:var(--acc)}
  .mc-switch[aria-checked=true]:before{transform:translateX(15px)}
  .mc-switch:active:before{transform:scale(.92)}
  .mc-switch[aria-checked=true]:active:before{transform:translateX(15px) scale(.92)}
  .mc-switch.loading{visibility:hidden}
  .mc-dialog .mc-error{color:var(--red);opacity:1}
  .mc-product{display:flex;align-items:center;gap:14px;padding:24px 0 20px}
  .mc-product strong{font-size:18px;font-weight:650;letter-spacing:-.45px;display:block;line-height:1.4}
  .mc-product small{display:block;margin-top:3px}
  .mc-product img{display:block;width:58px;height:58px;border-radius:13px}
  .mc-dialog select{font:inherit;font-weight:450;color:inherit;border:0;outline-color:var(--acc);background:transparent;max-width:56%;cursor:pointer;color-scheme:light dark}
  .mc-check{display:flex;gap:10px;align-items:center;justify-content:space-between;min-height:72px}
  .mc-check small{line-height:18px;white-space:pre-line}
  .mc-action{padding:0 16px;height:33px;border-radius:18px;font-size:13px;font-weight:600;white-space:nowrap;background:#88889222}
  .mc-action.primary{background:var(--acc);color:#fff}
  .mc-action:hover{filter:brightness(.94)}
  .mc-action.minor{background:none;color:var(--acc);padding:0 5px;margin-right:auto}
  .mc-dialog.mc-release{width:448px;padding:24px 26px 22px;overflow:auto}
  .mc-release h3{font-size:20px;letter-spacing:-.45px;text-align:left}
  .mc-release .mc-product{padding:0 0 20px}
  .mc-release .mc-product strong{font-size:17px}
  .mc-release .mc-product img{width:62px;height:62px}
  .mc-release .mc-product small{font-size:13px;margin-top:5px}
  .mc-meta{display:flex;justify-content:space-between;border-top:1px solid #85858d40;padding:16px 0 10px}
  .mc-notes{white-space:pre-line;line-height:1.65;font-size:14px;max-height:34vh;overflow:auto;overscroll-behavior:contain;overflow-wrap:anywhere}
  .mc-release .mc-message{font-size:13px;line-height:1.55;margin:14px 0 0;opacity:.76}
  .mc-acts{display:flex;align-items:center;justify-content:flex-end;gap:9px;margin-top:22px}
  .mc-progress{padding:6px 0 0;display:grid;gap:10px;font-variant-numeric:tabular-nums}
  .mc-track{height:5px;background:var(--line);border-radius:4px;overflow:hidden}
  .mc-track i{display:block;height:100%;background:var(--acc);transform:scaleX(0);transform-origin:left;transition:transform .2s linear}
  .mc-progress div:not(.mc-track){display:flex;align-items:center;justify-content:space-between}
  .mc-progress b{font-size:14px;font-weight:600}
  @keyframes mcSlide{from{opacity:0;transform:translateX(var(--slide,10px))}}
  @media(prefers-reduced-motion:no-preference){.mc-pane:not([hidden]){animation:mcSlide .26s var(--e)}}
  @media(prefers-reduced-motion:reduce){.mc-switch:before,.mc-track i,.mc-dialog .mc-switch{transition:none}}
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
      const finish=()=>{d.close();d.remove();d.cleanup?.()};
      if(matchMedia('(prefers-reduced-motion:reduce)').matches)finish();else setTimeout(finish,145);
    };
    d.dismiss=close;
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
  function invite(){
    if($('dialog[open]'))return false;
    const dismiss=tr('关闭且不再提示','Close and don’t show again');
    const {d,close}=modal('invite',tr('喜欢 Infinity Music 吗？','Enjoying Infinity Music?'),`
      <button class="mc-away" title="${dismiss}" aria-label="${dismiss}">${ic('x',16,2.4)}</button>
      <p id="mc-why">${tr('这是一款免费开源的音乐播放器。<br>如果喜欢，欢迎在 GitHub 送我们一颗星。','This player is free and open source.<br>If you like it, give us a star on GitHub.')}</p>
      <button class="mc-action mc-project">${tr('前往 GitHub','Open GitHub')}
        <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12l8-8M4 4h8v8"/></svg>
      </button>
      <button class="mc-action mc-continue" autofocus>${tr('继续扫码登录','Continue with QR Code')}</button>
      <small>${tr('可直接登录，此提示仅显示一次','No star required. We’ll only ask once.')}</small>`);
    d.insertAdjacentHTML('afterbegin',`<div class="mc-mark" aria-hidden="true"><img src="icon.ico" width="66" height="66" alt=""><span>${ic('star',21)}</span></div>`);
    d.setAttribute('aria-describedby','mc-why');
    // The invitation is local. No GitHub sign-in, checks or background polling.
    try{localStorage.starInviteSeen='1'}catch{}
    $('.mc-away',d).onclick=close;
    $('.mc-project',d).onclick=()=>{
      if(d.classList.contains('leaving'))return;
      $('.mc-continue',d).focus({preventScroll:true});
      window.open('https://github.com/outsider08717/Infinity-Music','_blank','noopener,noreferrer');
    };
    return new Promise(resolve=>{
      let proceed=false;
      d.cleanup=()=>resolve(proceed);
      $('.mc-continue',d).onclick=()=>{
        if(d.classList.contains('leaving'))return;
        proceed=true;close();
      };
    });
  }
  const groupNumber='305652111';
  const groupTitle=()=>tr('QQ 反馈群','QQ Feedback Group');
  function groupContent(pane,close){
    const copy=tr('复制 QQ 群号','Copy QQ group number');
    const number=tr('QQ 群号','Group ID');
    pane.innerHTML=`
      <div class="mc-group-code"><img alt="${tr('用 QQ 扫码加入反馈群','Scan in QQ to join the feedback group')}"></div>
      <button class="mc-group-number" title="${copy}" aria-label="${copy} ${groupNumber}">
        <span role="status">${number}</span><strong>${groupNumber}</strong>
        <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.9"><rect x="8" y="8" width="13" height="13" rx="3"/><path d="M15.5 5A2.5 2.5 0 0 0 13 2.5H5A2.5 2.5 0 0 0 2.5 5v8A2.5 2.5 0 0 0 5 15.5"/></svg>
      </button>
      <p>${tr('用 QQ 扫码加群，及时收到新版本通知。<br>欢迎反馈 Bug、建议新功能，<br>和我们一起把 Infinity Music 做得更好。','Scan in QQ for release announcements.<br>Report bugs and suggest new features<br>to help make Infinity Music better.')}</p>
      <footer><label><input type="checkbox">${tr('登录时不再显示','Don’t show at sign-in')}</label>
        ${close?'<button class="mc-action">'+tr('知道了','Got it')+'</button>':''}
      </footer>`;
    const code=$('img',pane),hidden=$('input',pane),button=$('.mc-group-number',pane);
    code.onerror=()=>{
      const message=document.createElement('span');
      message.textContent=tr('请在 QQ 中搜索下方群号','Search for the group ID in QQ');
      code.replaceWith(message);
    };
    code.src='qq-group.jpg';
    hidden.checked=localStorage.hideFeedbackGroup==='1';
    hidden.onchange=()=>localStorage.hideFeedbackGroup=hidden.checked?'1':'0';
    button.onclick=async()=>{
      const label=$('span',button);
      try{
        await navigator.clipboard.writeText(groupNumber);
        label.textContent=tr('已复制','Copied');
      }catch{
        label.textContent=tr('请手动复制','Copy manually');
        const range=document.createRange(),selection=getSelection();
        const digits=$('strong',button);digits.style.userSelect='text';
        range.selectNodeContents(digits);selection.removeAllRanges();selection.addRange(range);
      }
    };
    if(close)$('footer button',pane).onclick=close;
  }
  function feedback(){
    if(localStorage.hideFeedbackGroup==='1'||$('dialog[open]')||$('#shd.on'))return;
    const {d,close}=modal('feedback',tr('Infinity Music 反馈群','Infinity Music on QQ'),`
      <button class="mc-away" aria-label="${tr('关闭','Close')}">${ic('x',16,2.4)}</button>
      <div class="mc-group"></div>`);
    $('.mc-away',d).onclick=close;
    groupContent($('.mc-group',d),close);
    $('footer button',d).focus({preventScroll:true});
  }
  function settings(){
    if($('dialog[open]'))return;
    const audio=tr('播放音质','Audio Quality'),ttl=tr('列表缓存时间','List Cache Duration');
    const disk='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><rect x="2.5" y="12.5" width="19" height="7" rx="2.5"/><path d="M3 13.6l3.3-8A2 2 0 0 1 8.2 4.5h7.6a2 2 0 0 1 1.9 1.1l3.3 8M6.5 16h.1m3 0h.1"/></svg>';
    const {d,close}=modal('settings',tr('设置','Settings'),`
    <button class="mc-done">${tr('完成','Done')}</button>
    <div class="mc-pane mc-general" style="--slide:-10px"><section><h4>${ic('wave',20,2.1)}${audio}</h4>
    ${segment('mc-audio',audio,[tr('标准','Standard'),tr('极高','High'),tr('无损','Lossless'),'Hi-Res'],QUALITY.indexOf(quality()))}
    <p>${tr('下一首生效，实际音质取决于曲源和会员权限。','Applies to the next song. Availability varies by song and plan.')}</p></section>
    <section><h4>${disk}${ttl}</h4>
    ${segment('mc-time',ttl,CACHE_TIMES.map(m=>m?m+tr(' 分钟',' min'):tr('关闭','Off')),CACHE_TIMES.indexOf(cacheMinutes))}
    <p>${tr('缓存歌单和搜索结果，减少重复加载。','Reuse playlists and search results for faster browsing.')}</p></section>
    <div class="mc-disk"><div>${tr('本地缓存','Local Cache')}<small aria-live="polite">…</small></div><button>${tr('清除缓存','Clear Cache')}</button></div>
    <div class="mc-row"><svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" fill="none"><path d="M12 3v9m-5.6-6.1a8.5 8.5 0 1 0 11.2 0"/></svg>
      <span id="startup-label">${tr('开机自启','Launch at Login')}<small role="status"></small></span>${toggle('startup')}</div>
    <button class="mc-row mc-open"><svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M20 8a8.5 8.5 0 1 0 .4 7M20 3v5h-5M12 16V8m-3 3 3-3 3 3"/></svg>
      <span>${tr('软件更新','Software Update')}</span><small></small>${ic('chev',14,2.3)}</button>
    <button class="mc-row mc-community"><svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round" fill="none" aria-hidden="true"><path d="M3 11.5C3 6.8 7 3 12 3s9 3.8 9 8.5-4 8.5-9 8.5a10 10 0 0 1-4.1-.9L3 21l1.4-4.8A8.2 8.2 0 0 1 3 11.5Z"/><path d="M8 11.6h.2m3.7 0h.2m3.7 0h.2" stroke-width="2.3"/></svg>
      <span>${groupTitle()}</span><small>${groupNumber}</small>${ic('chev',14,2.3)}</button>
    <button class="mc-row mc-tip"><svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" fill="none" aria-hidden="true"><path d="M12 20.5C9.5 18.6 2.5 14 2.5 8.9A5.25 5.25 0 0 1 12 5.8a5.25 5.25 0 0 1 9.5 3.1c0 5.1-7 9.7-9.5 11.6Z"/></svg>
      <span>${tr('赞赏作者','Support the Developer')}</span><small>${tr('微信支付','WeChat Pay')}</small>${ic('chev',14,2.3)}</button></div>
    <button class="mc-back" hidden>${ic('chevl',15,2.2)}${tr('设置','Settings')}</button>
    <div class="mc-pane mc-update" hidden></div><div class="mc-pane mc-group" hidden></div><div class="mc-pane mc-qr" hidden></div>`);
    bindSettings(d,close);
    $('.mc-done',d).onclick=close;
    useSegment(d,'#mc-audio',i=>{localStorage.audioQuality=QUALITY[i];prepareNext()});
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
  const toggle=id=>`<button id="${id}" class="mc-switch loading" role="switch" aria-checked="false" aria-labelledby="${id}-label" disabled></button>`;
  let settingsDialog,releaseDialog,lastState;
  function setToggle(button,on){
    button.setAttribute('aria-checked',String(!!on));
    button.classList.remove('loading');button.disabled=false;
  }
  function bindSettings(d,close){
    settingsDialog=d;
    d.cleanup=()=>{if(settingsDialog===d)settingsDialog=null};
    const startup=$('#startup',d),label=$('#startup-label small',d);
    async function loginItem(enabled){
      if(startup.busy)return;
      startup.busy=true;
      const old=startup.getAttribute('aria-checked')==='true';
      if(enabled!==undefined)setToggle(startup,enabled);
      try{
        const result=await W.startup(enabled);
        setToggle(startup,result.enabled);startup.disabled=!result.supported;
        label.textContent=!result.supported?tr('仅在打包的 Windows 版本中可用','Available in the packaged Windows app'):
          result.failed?tr('未能更改，请检查 Windows 启动设置','Check Windows startup settings'):'';
      }catch{setToggle(startup,old);label.textContent=tr('无法读取或更改启动设置','Could not access Windows startup settings')}
      finally{startup.busy=false}
    }
    startup.onclick=()=>loginItem(startup.getAttribute('aria-checked')!=='true');
    loginItem();
    const open=$('.mc-open',d),pane=$('.mc-update',d),general=$('.mc-general',d),header=$('h3',d);
    const load=()=>W.update('state').then(update).catch(()=>{$('small',open).textContent=tr('暂时不可用','Unavailable')});
    load();
    const tip=$('.mc-tip',d),qr=$('.mc-qr',d),back=$('.mc-back',d);
    const community=$('.mc-community',d),group=$('.mc-group',d);
    function showPane(target,button){
      d.style.minHeight='min(88vh,'+d.clientHeight+'px)';
      back.hidden=false;target.hidden=false;general.hidden=true;
      header.textContent=$('span',button).textContent;
      d.scrollTop=0;back.focus({preventScroll:true});
    }
    back.onclick=()=>{
      const trigger=!group.hidden?community:qr.hidden?open:tip;
      back.hidden=true;pane.hidden=true;qr.hidden=true;qr.replaceChildren();
      group.hidden=true;group.replaceChildren();
      general.hidden=false;header.textContent=tr('设置','Settings');
      d.style.minHeight='';d.scrollTop=0;trigger.focus({preventScroll:true});
    };
    community.onclick=()=>{
      groupContent(group);
      showPane(group,community);
    };
    tip.onclick=()=>{
      qr.innerHTML=`<img width="828" height="1124" alt="${tr('作者的微信收款码','Developer’s WeChat Pay code')}">
        <p>${tr('用微信扫一扫，感谢你的支持！','Scan with WeChat. Thank you for your support!')}</p>`;
      const code=$('img',qr);
      code.onerror=()=>{
        if(!code.isConnected)return;
        code.remove();$('p',qr).textContent=tr('收款码加载失败，请重新打开。','Could not load the code. Please try again.');
      };
      code.src='wechat-pay.jpg';
      showPane(qr,tip);
    };
    open.onclick=()=>{
      if(!pane.childElementCount){
        const row=(id,text)=>`<div class="mc-row"><span id="${id}-label">${text}</span>${toggle(id)}</div>`;
        pane.innerHTML=`
        <div class="mc-product"><img src="icon.ico" alt=""><div><strong>Infinity Music</strong><small></small></div></div>
        ${row('automatic',tr('自动检查更新','Check Automatically'))}
        ${row('autoDownload',tr('自动下载更新','Download Automatically'))}
        <label class="mc-row"><span>${tr('更新来源','Update Source')}</span><select></select></label>
        <div class="mc-row"><span>${tr('上次检查','Last Checked')}</span><small class="mc-date"></small></div>
        <div class="mc-check"><small style="margin-right:auto" role="status"></small><button hidden class="mc-refresh" aria-label="${tr('重新检查','Check Again')}" title="${tr('重新检查','Check Again')}">${$('.mc-open svg',d).outerHTML}</button><button class="mc-action primary"></button></div>`;
        const save=async(key,value)=>{
          try{update(await W.update('set',{key,value}))}
          catch{if(lastState)update(lastState);$('.mc-check small',pane).textContent=tr('设置保存失败，请重试','Could not save settings')}
        };
        for(const b of $$('.mc-switch',pane))b.onclick=()=>{
          const next=b.getAttribute('aria-checked')!=='true';setToggle(b,next);save(b.id,next);
        };
        $('select',pane).onchange=e=>save('source',e.target.value);
        $('.mc-refresh',pane).onclick=()=>W.update('check').catch(()=>{});
        $('.mc-check .primary',pane).onclick=()=>{
          if(lastState?.version&&!['rate','check'].includes(lastState.error))showUpdate(null,lastState);
          else W.update('check').catch(()=>{$('.mc-check small',pane).textContent=tr('暂时无法检查更新，请稍后重试。','Unable to check for updates. Try again later.')});
        };
      }
      showPane(pane,open);
      if(lastState)update(lastState);else load();
    };
    d.oncancel=e=>{e.preventDefault();if(general.hidden)back.click();else close()};
  }
  function update(s){
    const progressOnly=s.phase==='downloading'&&lastState?.phase==='downloading'&&
      lastState.automatic===s.automatic&&lastState.autoDownload===s.autoDownload&&lastState.source===s.source;
    lastState=s;
    const d=settingsDialog;
    if(progressOnly&&(!d?.isConnected||$('.mc-update',d).hidden||releaseDialog?.isConnected)){
      if(releaseDialog?.isConnected)renderRelease(releaseDialog,s);
      return;
    }
    if(d?.isConnected){
      const pane=$('.mc-update',d);
      $('.mc-open small',d).textContent=s.version?tr('新版本 ','New ')+s.version:s.current;
      if(pane.childElementCount){
        $('.mc-product small',pane).textContent=tr('版本 ','Version ')+s.current+' · '+(s.kind==='portable'?tr('便携版','Portable'):tr('安装版','Setup'));
        for(const b of $$('.mc-switch',pane))setToggle(b,s[b.id]);
        const select=$('select',pane);
        if(!select.length){
          select.add(new Option(tr('自动选择','Automatic'),'auto'));
          for(const source of s.sources)select.add(new Option(source.name,source.id));
        }
        select.value=s.source;
        $('.mc-date',pane).textContent=s.checked?new Date(s.checked).toLocaleString(LANG==='zh'?'zh-CN':'en-US',{dateStyle:'medium',timeStyle:'short'}):tr('尚未检查','Never');
        const check=$('.mc-check .primary',pane),status=$('.mc-check small',pane);
        const failed=['rate','check'].includes(s.error);
        const text={
          latest:tr('Infinity Music 已是最新版本。','Infinity Music is up to date.'),
          checking:tr('正在检查更新…','Checking for updates…'),
          ready:tr('更新已准备就绪','Update ready'),
          downloading:tr('正在下载 ','Downloading ')+Math.floor(100*s.bytes/s.size)+'%',
          verifying:tr('正在校验…','Verifying…')
        };
        status.textContent=failed?(s.error==='rate'?tr('检查次数已达上限，请稍后重试。','Rate limit reached. Try again later.'):tr('暂时无法检查更新，请稍后重试。','Unable to check for updates. Try again later.')):
          text[s.phase]||(s.version?tr('发现新版本 ','Update available ')+s.version:tr('仅在你确认后安装。','Install only with your approval.'));
        $('.mc-refresh',pane).hidden=!s.version||failed||['downloading','verifying','checking','installing'].includes(s.phase);
        check.disabled=s.phase==='checking'||s.phase==='installing';
        check.textContent=s.version&&!failed?tr('查看更新','View Update'):tr('检查更新','Check for Updates');
      }
    }
    if(releaseDialog?.isConnected)renderRelease(releaseDialog,s);
  }
  function showUpdate(_,s){
    if(!s?.version)return;
    update(s);
    if(releaseDialog?.isConnected)return;
    const other=$('dialog[open]');
    if(other&&other!==settingsDialog){
      other.addEventListener('close',()=>showUpdate(null,lastState),{once:true});return;
    }
    const {d,close}=modal('release',tr('发现新版本','Update Available'),'<article></article>');
    releaseDialog=d;d.cleanup=()=>{if(releaseDialog===d)releaseDialog=null};
    $('h3',d).id='mc-update-title';d.setAttribute('aria-labelledby','mc-update-title');
    d.closePanel=close;
    renderRelease(d,s);
  }
  function renderRelease(d,s){
    const body=$('article',d);
    if(!s.version){d.closePanel();return}
    const active=['downloading','verifying','installing'].includes(s.phase);
    const done=s.phase==='ready'||s.phase==='manual',failed=s.phase==='failed';
    const buttons=(action,text,variant='')=>`<button class="mc-action ${variant}" data-act="${action}">${text}</button>`;
    if(body.dataset.phase!==s.phase||body.dataset.version!==s.version){
      body.dataset.phase=s.phase;body.dataset.version=s.version;
      const title=done?tr('更新已准备就绪','Update Ready'):active?(s.phase==='installing'?tr('正在准备重启','Preparing to Restart'):tr('正在下载更新','Downloading Update')):
        failed?tr('下载未完成','Download Incomplete'):tr('发现新版本','Update Available');
      let actions='',message='';
      if(active){
        if(s.phase!=='installing')actions=buttons('cancel',tr('取消下载','Cancel Download'),'minor')+buttons('hide',tr('后台下载','Continue in Background'),'primary');
      }else if(done){
        const manual=!s.trusted||s.phase==='manual';
        if(manual)message=s.trusted?tr('无法安全替换当前程序，请打开文件夹手动更新。','Automatic replacement is unavailable. Update manually from the folder.'):
          tr('文件完整性校验通过。尚未验证发布者，请核对来源后手动安装。','File integrity verified. The publisher is unverified. Check the source before installing manually.');
        actions=buttons('later',tr('稍后安装','Later'))+(manual?buttons('folder',tr('打开文件夹','Show in Folder'),'primary'):buttons('install',tr('重启并更新','Restart and Update'),'primary'));
      }else{
        if(failed)message=s.error==='integrity'?tr('文件校验失败，已阻止安装。请重新下载。','Verification failed. Installation blocked. Download again.'):
          tr('可用线路均未完成下载。请检查网络后重试。','All available sources failed. Check your connection and retry.');
        actions=buttons('skip',tr('跳过此版本','Skip This Version'),'minor')+buttons('later',tr('稍后提醒','Remind Me Later'))+
          buttons('download',failed?tr('重试','Retry'):s.phase==='cancelled'?tr('继续下载','Resume'):tr('立即更新','Update Now'),'primary');
      }
      $('h3',d).hidden=true;$('h3',d).textContent=title;
      const date=Number.isFinite(Date.parse(s.date))?new Date(s.date).toLocaleDateString(LANG==='zh'?'zh-CN':'en-US',{dateStyle:'long'}):'';
      body.innerHTML=`<div class="mc-product"><img src="icon.ico" alt=""><div><strong>${title}</strong><small>Infinity Music　${esc(s.current)} → ${esc(s.version)}</small></div></div>
        ${active?`<div class="mc-progress"><div><b></b><small class="mc-speed"></small></div><div class="mc-track" role="progressbar" aria-label="${title}" aria-valuemin="0" aria-valuemax="100"><i></i></div><div><small class="mc-size"></small><small class="mc-eta"></small></div></div>`:
        `<small class="mc-meta"><span>${date}</span><span>${esc(s.from)} · ${bytes(s.size)}</span></small><div class="mc-notes" tabindex="0"></div>`}
        ${message?`<p class="mc-message" role="status">${message}</p>`:''}
        <div class="mc-acts">${actions}</div>`;
      if(!active)$('.mc-notes',body).textContent=s.notes||tr('此版本没有附加说明。','No additional release notes.');
      d.busy=s.phase==='installing';
      body.onclick=e=>{
        const action=e.target.dataset.act;
        if(!action||d.busy)return;
        if(action!=='hide')W.update(action).catch(()=>toast(tr('操作失败，请重试','Please try again')));
        if(['skip','later','hide'].includes(action))d.closePanel();
      };
      body.getAnimations().forEach(a=>a.cancel());
      const nextHeight=d.offsetHeight;
      if(d.lastHeight&&!quiet.matches&&d.lastHeight!==nextHeight){
        const scale=Math.max(.9,Math.min(1.1,d.lastHeight/nextHeight));
        d.animate([{transform:'scaleY('+scale+')'},{transform:'none'}],{duration:230,easing:'cubic-bezier(.32,.72,0,1)'});
      }
      d.lastHeight=nextHeight;
      if(!quiet.matches)body.animate([{opacity:.3,transform:'translateY(3px)'},{opacity:1,transform:'none'}],{duration:210,easing:'cubic-bezier(.32,.72,0,1)'});
    }
    if(active){
      const ratio=Math.max(0,Math.min(1,s.bytes/s.size)),pct=Math.floor(100*ratio);
      $('.mc-track i',body).style.transform='scaleX('+ratio+')';
      $('.mc-track',body).setAttribute('aria-valuenow',pct);
      $('.mc-progress b',body).textContent=s.phase==='verifying'?tr('正在校验文件…','Verifying file…'):pct+'%';
      $('.mc-size',body).textContent=bytes(s.bytes)+' / '+bytes(s.size);
      $('.mc-speed',body).textContent=s.speed>0?bytes(s.speed)+'/s':'';
      const seconds=Math.ceil((s.size-s.bytes)/s.speed);
      $('.mc-eta',body).textContent=s.speed>0&&seconds>0&&seconds<86400&&s.bytes>2*s.speed?tr('约剩 ','About ')+fmt(seconds)+tr('',' left'):'';
    }
  }
  return {settings,invite,feedback,edit,update,showUpdate};
})();

