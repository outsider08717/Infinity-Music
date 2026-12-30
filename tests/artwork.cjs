// Run with electron tests/player.cjs --artwork [--reduced] [--en].
// Draw local covers once. No tracks or network access are needed.
const assert=require('node:assert/strict');
async function pictures(){
  const c=document.createElement('canvas');
  c.width=c.height=600;
  const g=c.getContext('2d');
  async function url(){
    return URL.createObjectURL(await new Promise(r=>c.toBlob(r)))+'#';
  }
  const covers=['Amber Dunes','Tidal Glass'];
  for(let i=0;i<2;i++){
    const sky=g.createLinearGradient(0,10,410,490);
    const tones=i?['#0d3544','#288b9d','#8fcbcc','#e1f5d3']:['#622421','#bb4928','#ffa647','#ffdf8e'];
    tones.forEach((v,j)=>sky.addColorStop(j/3,v));
    g.fillStyle=sky;g.fillRect(0,0,600,600);
    g.fillStyle=i?'#eeffe0':'#fff0bc';
    g.beginPath();g.arc(i?210:352,261,i?73:118,0,Math.PI*2);g.fill();
    const layers=i?['#458ca1','#256880','#124255','#0a2638']:['#de6123','#b23a1c','#712021','#300e1c'];
    for(let j=0;j<4;j++){
      g.fillStyle=layers[j];g.beginPath();g.moveTo(0,600);
      for(let x=0;x<=600;x++){
        g.lineTo(x,298+j*70+58*Math.sin(x/146+j*1.46)+20*Math.sin(x/62-j*.8)+(i?3*Math.sin(x/6)+1.5*Math.cos(x*2):0));
      }
      g.lineTo(600,600);g.fill();
    }
    g.fillStyle='#fff7de';g.font='500 17px Inter';
    g.fillText(i?'T I D A L   G L A S S':'A M B E R   D U N E S',35,53);
    g.fillText(i?'0 9':'0 8',529,53);
    let seed=49;
    const bits=g.getImageData(0,0,600,600);
    for(let j=0;j<bits.data.length;j+=4){
      seed=(seed*16807)%2147483647;
      const light=(seed/2147483647-.5)*21;
      for(let k=0;k<3;k++)bits.data[j+k]+=light;
    }
    g.putImageData(bits,0,0);
    Q[i]={...Q[i],pic:await url(),name:covers[i],aln:'Far From Here'};
  }
  for(const color of ['#fff','#000','#b57a5b']){
    g.fillStyle=color;g.fillRect(0,0,600,600);
    if(color==='#b57a5b'){
      g.fillStyle='#fafafa';g.fillRect(0,0,600,600);
      ['#5f3523','#b36d3c','#e4c1a3','#703623'].forEach((col,i)=>{
        g.fillStyle=col;g.fillRect(15+i%2*292,15+(i>>1)*292,277,277);
      });
    }
    Q.push({...Q[0],id:Q.length+1,pic:await url()});
  }
  Q.push({...Q[0],id:6,pic:''});
  window.selectFixture=(i)=>{
    qi=i;CUR=Q[i];ui(CUR);scLoad(CUR,0);
  };
  window.sampleCover=(x=16,y=12,sel='#lb0')=>Array.from($(sel).getContext('2d').getImageData(x,y,1,1).data);
  window.fadingCover=()=>$('#lb1')?.getAnimations().find(a=>a.effect.getKeyframes().some(k=>'opacity' in k));
}
function centered(){
  const r=$('#brp svg').getBoundingClientRect(),one=$('#brp .repeat-one').getBoundingClientRect();
  return {
    dx:Math.abs(r.left+r.width/2-one.left-one.width/2)/r.width,
    dy:Math.abs(r.top+r.height/2-one.top-one.height/2)/r.height,
    h:one.height,repeat:RM,loop:A.loop,hasSup:!!$('#brp sup')
  };
}
async function pressCheck(){
  const el=$('#brp');
  const pose=()=>parseFloat(getComputedStyle(el).scale)||1;
  press(el);
  if(quiet.matches)return {none:!el._press&&!down};
  const held=el._press;
  held.pause();held.currentTime=32;
  const start=pose();
  release();
  const lift=pose();
  el._press.pause();el._press.currentTime=69;
  const tail=pose();
  press(el);
  const next=pose();
  release(true);
  for(let i=0;i<14;i++){press(el);release()}
  await el._press.finished;
  await new Promise(requestAnimationFrame);
  return {start,lift,tail,next,stop:pose(),running:!!el._press};
}
module.exports=async({js,click,until,shot,layout,win,sleep,reduced,app})=>{
  const check=async()=>{
    const n=await js('('+centered.toString()+')()');
    console.log('Repeat',n);
    assert.ok(n.dx<.035&&n.dy<.02&&n.h>4&&n.repeat===2&&n.loop&&!n.hasSup);
  };
  const choose=async i=>{
    await js('selectFixture('+i+');true');
    if(i!==5)await until("$('#lvi').complete&&$('#lvi').naturalWidth>0&&$('#bi').complete");
    await until("!fadingCover()");
  };
  await until("!!$('#lb0')&&$('#lvi').complete&&$('#bi').complete");
  await js('('+pictures.toString()+')()');
  const initial=await js('sampleCover()');
  await choose(0);
  await click('#brp');await check();
  const press=await js('('+pressCheck.toString()+')()');
  console.log('Press',press);
  if(reduced)assert.ok(press.none);
  else{
    assert.ok(press.start<.99&&press.start>.91&&Math.abs(press.start-press.lift)<.0005);
    assert.ok(Math.abs(press.tail-press.next)<.0005&&press.stop===1&&!press.running);
  }
  const hot=await js('sampleCover()');
  assert.ok(hot[0]>hot[2]+45&&hot[3]===255);
  if(!reduced){
    await until("!$('#toast').classList.contains('on')");
    await shot('artwork-normal');
  }
  await js("$('#expandPlayer').onclick()");
  await until("!!lyricUI.exitPlayer");
  await js("if(document.fullscreenElement)$('#playerWindow').onclick();true");
  await until("!document.fullscreenElement");
  win.setContentSize(1320,842);win.center();
  await sleep(540);await layout();await check();
  assert.deepEqual(await js('sampleCover()'),hot);
  if(!reduced)await shot('artwork-warm');
  await choose(1);
  const cold=await js('sampleCover()');
  assert.ok(cold[2]>cold[0]+32&&cold[3]===255);
  if(!reduced)await shot('artwork-cool');
  console.log('Cover samples',JSON.stringify({initial,hot,cold}));
  if(!reduced){
    await js('selectFixture(0);true');
    await until("!!fadingCover()");
    const frozen=await js(`(()=>{
      const fade=fadingCover();fade.pause();fade.currentTime=214;
      const p=fade.effect.getComputedTiming().progress,a=sampleCover(),b=sampleCover(16,12,'#lb1');
      return a.map((v,i)=>Math.round(v+(b[i]-v)*p));
    })()`);
    await js('selectFixture(4);true');
    await until("!!fadingCover()&&fadingCover().playState==='running'");
    const after=await js('sampleCover()');
    console.log('Interrupted frame',frozen,after);
    assert.ok(after.every((v,i)=>Math.abs(v-frozen[i])<=2));
    await until("!fadingCover()");
  }else{
    await js('selectFixture(4);true');
    await until("$('#lvi').complete");
    assert.equal(await js("!!fadingCover()"),false);
  }
  const rust=await js("[sampleCover(4,4),sampleCover(24,5),sampleCover(4,24),sampleCover(24,24)]");
  assert.ok(rust.every(c=>c[0]>c[2]+20)&&rust[1][0]>rust[0][0]+8&&rust[2][1]>rust[3][1]+18);
  console.log('Bordered cover',JSON.stringify(rust));
  for(const i of [2,3,5]){
    await choose(i);
    const p=await js('sampleCover(24,12)');
    assert.ok(Math.max(...p.slice(0,3))<133&&p[3]===255);
    console.log(['white','black','','missing'][i-2],p);
  }
  await js("for(const i of [1,0,4,3,0,4,2,0,1])selectFixture(i);true");
  await until("$('#lvi').complete&&!fadingCover()");
  await sleep(160);
  assert.deepEqual(await js("sampleCover()"),cold);
  assert.deepEqual(await js(`(()=>{
    const glyph=$('#brp svg');
    rptT();const ok=!RA&&!A.loop&&getComputedStyle($('#brp .repeat-one')).display==='none';
    rptT();return [ok,RA,A.loop,RM,glyph===$('#brp svg'),!!fadingCover(),document.querySelectorAll('#lyv canvas').length];
  })()`),[true,true,false,1,true,false,1]);
  assert.equal(await js("performance.getEntriesByType('resource').filter(r=>r.name.includes('64y64')).length"),0);
  // The actual CDN is cross-origin. Simulate delayed and missing resources
  // locally. A tainted canvas can be composited but cannot be read in JS.
  const wc=win.webContents,scheme='album-fixture';
  const chooseURL=kind=>js("Q[1].pic='album-fixture://covers/"+kind+"';selectFixture(1);true");
  const screenPixel=async()=>{
    const b=(await wc.capturePage({x:490,y:52,width:2,height:2})).toBitmap();
    return [b[2],b[1],b[0]];
  };
  await chooseURL('slow');await sleep(50);await chooseURL('large');
  await until("$('#lvi').complete&&$('#bi').complete&&!fadingCover()");
  assert.ok(await js("$('#lvi').naturalWidth>0"),'Cover response missing '+JSON.stringify(seen));
  await sleep(640);
  const green=await screenPixel();
  assert.ok(green[1]>green[0]+35&&green[1]>green[2]+20,JSON.stringify(green));
  await chooseURL('broken');
  await until("$('#lvi').complete&&!$('#lvi').naturalWidth&&$('#bi').complete&&!fadingCover()");
  await sleep(100);
  const neutral=await screenPixel();
  assert.ok(Math.max(...neutral)-Math.min(...neutral)<15,JSON.stringify(neutral));
  console.log('Delayed / failed covers',green,neutral);
  wc.session.protocol.unhandle(scheme);
  await js("lyricUI.exitPlayer()");
  await sleep(550);
  await js("lyT();A.pause();true");
  await sleep(690);
  assert.deepEqual(await js("[!!$('#lb0'),!!$('#lb1'),!!$('#brp')._press]"),[false,false,false]);
  console.log('Artwork OK');
};


// Both the previous Fullscreen build and the current build can run this.
// Keep exactly the same window, song metadata and sequence in each build.
async function measureFrames(){
  const frames=[],times=[],long=[];
  const obs=new PerformanceObserver(list=>{
    for(const entry of list.getEntries())long.push(Math.round(entry.duration));
  });
  obs.observe({type:'long-animation-frame'});
  const start=performance.now();
  let count=0,prev,done=false;
  function frame(){
    const now=performance.now();
    if(prev)frames.push(now-prev);
    prev=now;
    if(!done)requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  for(let i=0;i<22;i++){
    const mark=performance.now();
    press($('#bnx'),true);transport('bnx');
    selectFixture((i+1)%2);
    times.push(performance.now()-mark);count++;
    await sleep(i<18?122:840);
  }
  const elapsed=performance.now()-start;
  done=true;obs.disconnect();
  const metrics=a=>{
    a.sort((x,y)=>x-y);
    const pct=t=>+a[Math.floor((a.length-1)*t)].toFixed(2);
    return {n:a.length,p50:pct(.5),p95:pct(.95),p99:pct(.99),max:pct(1)};
  };
  return {count,ms:Math.round(elapsed),frames:metrics(frames),sync:metrics(times),over17:frames.filter(t=>t>17).length,
    over33:frames.filter(t=>t>33).length,long,rest:document.getAnimations().length,
    coverNodes:document.querySelectorAll('#lb0,#lb1').length};
}
module.exports.pictures=pictures;
module.exports.benchmark=async({js,app,until,sleep})=>{
  await js('('+pictures.toString()+')()');
  const memory=()=>{
    const all=app.getAppMetrics();
    const mib=(type)=>+(all.reduce((n,p)=>n+p.memory[type],0)/1024).toFixed(2);
    return {private:mib('privateBytes'),ws:mib('workingSetSize')};
  };
  await js("$('#expandPlayer').onclick()");
  await until("!!lyricUI.exitPlayer");
  await sleep(940);
  await js('selectFixture(1);true');
  await sleep(1100);
  await js('selectFixture(0);true');
  await sleep(1100);
  const start=memory(),data=await js('('+measureFrames.toString()+')()');
  const finish=memory();
  await js("A.pause();true");
  await sleep(1450);
  console.log(JSON.stringify({start,data,finish,paused:memory(),idle:await js("document.getAnimations().length")}));
  assert.ok(data.coverNodes===1||data.coverNodes===2);
  await js("lyricUI.exitPlayer()");
  await sleep(520);
};


// Exercise real input routing, including the click immediately after a drag.
module.exports.controls=async({js,win,click,until,sleep,reduced})=>{
  const drag=async(selector,from,to)=>{
    const box=await js("(()=>{const r=$('"+selector+"').getBoundingClientRect();return [r.x,r.y,r.width,r.height]})()");
    const [x,y,w,h]=box;
    const send=(type,t)=>win.webContents.sendInputEvent({
      type,x:Math.round(x+w*t),y:Math.round(y+h*.5),button:'left',clickCount:1,
      modifiers:type==='mouseMove'?['leftButtonDown']:[]
    });
    send('mouseDown',from);
    for(let i=1;i<=7;i++){send('mouseMove',from+(to-from)*i/7);await sleep(11)}
    send('mouseUp',to);
    await sleep(45);
  };
  await sleep(860);
  await js("A.pause();true");
  await drag('#bpr',.1,.68);
  assert.ok(await js('!window.DRAGP&&Math.abs(A.currentTime/A.duration-.68)<.015'));
  await js("$('#expandPlayer').onclick()");
  await until("!!lyricUI.exitPlayer");
  await sleep(540);
  await drag('#vsl',.83,.31);
  assert.ok(await js('!VOLD&&Math.abs(A.volume-.31)<.015'));
  await drag('#bpr',.67,.39);
  assert.ok(await js('!window.DRAGP&&Math.abs(A.currentTime/A.duration-.39)<.015'));
  await click('#bpp');
  await until('!A.paused');
  await click('#bly');
  assert.ok(await js('lyricUI.wordsHidden'));
  await js('scSeek(120);true');
  await click('#bly');
  await until("$('#lvr .cur')?.textContent.includes('Every little')");
  await js("lyricUI.exitPlayer()");
  await sleep(620);
  await js("lyT();true");
  await sleep(720);
  await js(`(()=>{
    window.clicks=0;
    const item=()=>'<div class="hc" onclick="window.clicks++" style="height:160px;background:var(--pill)"></div>';
    const list=Array.from({length:12},item).join('');
    return swap('<div class="pgv"><div class="hsx" id="dragFixture">'+list+'</div></div>').then(()=>true);
  })()`);
  await sleep(550);
  await drag('#dragFixture',.74,.28);
  assert.ok(await js("!window.clicks&&$('#dragFixture').scrollLeft>115"));
  await click('#brp');
  assert.equal(await js("RM"),2);
  await until("!$('#dragFixture').classList.contains('dragging')");
  await js(`(()=>{
    Q=Array.from({length:350},(_,i)=>({...CUR,id:i+1,name:'Test '+i,pic:CUR.pic}));
    $('#dragFixture').insertAdjacentHTML('afterend','<div id="largeList"></div>');
    $('#largeList').innerHTML=Array.from({length:3200},(_,i)=>'<div class="tr" data-id="'+(i%1600+1)+'"><div class="tt">Home</div></div>').join('');
    window.testEl=document.createElement('button');
    testEl.textContent='Home';testEl.title='Search';$('#view').firstElementChild.prepend(testEl);
    qi=117;markNow();
  })()`);
  await sleep(280);
  const perf=await js(`(()=>{
    const start=performance.now();
    for(let i=0;i<60;i++){qi=i;markNow()}
    const ms=performance.now()-start;
    return {ms:+ms.toFixed(1),selected:$$('.tr.now').map(n=>+n.dataset.id),
      name:$('#largeList .tt').textContent,button:testEl.textContent,title:testEl.title};
  })()`);
  console.log('3200 rows',perf);
  assert.deepEqual(perf.selected,[60,60]);
  assert.equal(perf.name,'Home');
  assert.equal(perf.button,process.argv.includes('--en')?'Home':'首页');
  assert.equal(perf.title,process.argv.includes('--en')?'Search':'搜索');
  await js("langSet('en');true");
  assert.deepEqual(await js("[testEl.textContent,testEl.title]"),['Home','Search']);
  await js("langSet('zh');true");
  assert.deepEqual(await js("[testEl.textContent,testEl.title]"),['首页','搜索']);
  await js("qT();true");
  await sleep(680);
  assert.equal(await js("$$('#qp .qr').length"),291);
  const top=await js("$('#qp').scrollTop=480;$('#qp').scrollTop");
  assert.equal(top,480);
  await js("qT();true");await sleep(750);
  assert.equal(await js("$('#qp').childElementCount"),0);
  await js("qT();true");await sleep(700);
  assert.equal(await js("$('#qp').scrollTop"),top);
  await js("qT();true");
  await js(`(async()=>{
    await Promise.all(['Home','Albums','Search'].map(t=>swap('<div class="pgv"><h1 class="pt">'+t+'</h1></div>')));
    return true;
  })()`);
  await sleep(reduced?140:560);
  assert.deepEqual(await js("[$('#view .pt').textContent,getComputedStyle($('#view .pgv')).opacity]"),['搜索','1']);
  assert.equal(await js("!!$('#bll i').style.transform&&!$('#bll i').style.height"),true);
  await js("A.pause();true");
  console.log('Interaction checks OK');
};


// These non-network URLs must be registered before the test renderer starts.
const seen=[];
module.exports.register=transport=>{
  transport.handle('album-fixture',async({url})=>{
    seen.push(url);
    if(url.includes('slow'))await new Promise(r=>setTimeout(r,560));
    if(url.includes('broken')||url.includes('large')&&url.includes('100y100'))return new Response(null,{status:404});
    const fill=url.includes('slow')?'#e23225':'#24c882';
    return new Response('<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect width="100" height="100" fill="'+fill+'"/></svg>',{
      headers:{'Content-Type':'image/svg+xml'}
    });
  });
};
