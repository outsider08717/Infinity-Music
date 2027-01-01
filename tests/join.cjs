// Run in Electron. Offline PCM markers only. The probe replaces the sound
// output with digital silence, and the test window is independently muted.
const {app,session}=require('electron');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),base=process.env.PLAYER_ASAR||root;
app.setPath('appData',fs.mkdtempSync(path.join(root,'.local','join-test-')));
app.setVersion(require(path.join(base,'package.json')).version);
const transport=require(path.join(base,'desktop/netease/transport.cjs'));
require(path.join(base,'desktop/updater.cjs')).createUpdater=()=>({automatic:async()=>{},dispose(){}});
transport.request=async()=>({status:200,body:{code:200,result:[],albums:[]}});
app.whenReady().then(()=>session.defaultSession.webRequest.onBeforeRequest((d,cb)=>cb({cancel:/^https?:/.test(d.url)})));
async function probe(){
  await sessionReady;
  const create=AudioContext.prototype.createAnalyser;
  let analyser;
  AudioContext.prototype.createAnalyser=function(){return analyser=create.call(this)};
  const graph=playbackOutput(true),rate=graph.sampleRate;
  const code=`class Boundary extends AudioWorkletProcessor{
    constructor(){super();this.id=0;this.last=-1;this.start=0;this.bad=0;this.count=0;
      this.port.onmessage=()=>this.port.postMessage({end:true,count:this.count,bad:this.bad})}
    process(inputs){
      const a=inputs[0]?.[0],b=inputs[0]?.[1];
      if(a)for(let i=0;i<a.length;i++){
        const id=Math.round(a[i]*16);
        if(!id)continue;
        const frame=currentFrame+i;
        if(id!==this.id){
          this.port.postMessage({id,gap:this.id?frame-this.last-1:0,bad:this.bad,count:this.count});
          this.count=0;
          this.start=frame;this.id=id;this.bad=0;
        }
        if(b[i]!==-((frame-this.start)%127+1)/1024)this.bad++;
        this.last=frame;this.count++;
      }
      return true;
    }
  }registerProcessor('boundary',Boundary);`;
  const moduleURL=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
  await graph.audioWorklet.addModule(moduleURL);URL.revokeObjectURL(moduleURL);
  const node=new AudioWorkletNode(graph,'boundary');
  const transitions=[];node.port.onmessage=e=>transitions.push(e.data);
  analyser.disconnect();analyser.connect(node);node.connect(graph.destination);
  const counts=[1.20,1.0157,.87,1.36,1.017,.903,1.165].map(t=>Math.round(rate*t));
  // The gaps deliberately authored into these two tails must survive.
  const rests=counts.map((_,i)=>Math.round(rate*(i===1?.01:i===4?.035:0)));
  const urls=counts.map((samples,j)=>{
    const buf=new ArrayBuffer(44+samples*4),v=new DataView(buf);
    function put(i,s){for(const c of s)v.setUint8(i++,c.charCodeAt(0))}
    put(0,'RIFF');v.setUint32(4,36+samples*4,true);put(8,'WAVEfmt ');
    v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,2,true);
    v.setUint32(24,rate,true);v.setUint32(28,rate*4,true);v.setUint16(32,4,true);v.setUint16(34,16,true);
    put(36,'data');v.setUint32(40,samples*4,true);
    const pcm=new Int16Array(buf,44);
    for(let i=0;i<samples-rests[j];i++){
      pcm[2*i]=(j+1)*2048;pcm[2*i+1]=-32*(i%127+1);
    }
    return URL.createObjectURL(new Blob([buf],{type:'audio/wav'}));
  });
  const requests=[];
  api=async(p,params)=>{
    if(p!=='/song/url/v1')return {};
    requests.push(params.id);await sleep(260);
    return {data:[{url:urls[params.id-1],level:'exhigh'}]};
  };
  Q=counts.map((n,i)=>({id:i+1,name:'Test '+i,ar:'Test',pic:'',d:n*1000/rate}));
  RM=0;syncRepeat();A.volume=1;
  await pk(0);
  for(let i=0;i<300;i++){
    await sleep(50);
    if(A.ended&&qi===Q.length-1)break;
  }
  await sleep(300);
  node.port.postMessage('summary');await sleep(100);
  return {rate,counts,rests,transitions,requests,active:!!joinNode};
}
app.once('browser-window-created',(_,win)=>{
  const wc=win.webContents;
  wc.setAudioMuted(true);
  wc.once('did-finish-load',async()=>{
    try{
      const r=await wc.executeJavaScript('('+probe.toString()+')()',true);
      console.log(JSON.stringify(r));
      assert.equal(r.active,true);
      assert.deepEqual(r.requests,[1,2,3,4,5,6,7]);
      assert.deepEqual(r.transitions.filter(x=>!x.end).map(x=>x.id),r.requests);
      assert.deepEqual(r.transitions.slice(1).map(x=>x.count),r.counts.map((n,i)=>n-r.rests[i]));
      assert.deepEqual(r.transitions.slice(1).map(x=>x.gap||0),r.rests);
      assert.ok(r.transitions.every(x=>!x.bad));
      app.exit(0);
    }catch(e){console.error(e);app.exit(1)}
  });
});
setTimeout(()=>app.exit(2),30000);
require(path.join(base,'main.js'));
