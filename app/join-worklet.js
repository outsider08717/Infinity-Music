// Each input has its own sample history. The inactive input may start
// decoding a few render quanta early, but it is never mixed into the output.
// Positions here are absolute AudioContext sample frames, not wall-clock ms.
class TrackJoin extends AudioWorkletProcessor {
  constructor({processorOptions:{lane,live}}){
    super();
    const n=2**Math.ceil(Math.log2(sampleRate*.25));
    this.mask=n-1;
    this.lanes=[0,1].map(()=>({left:new Float32Array(n),right:new Float32Array(n),
      first:-1,last:-1,from:0}));
    this.reserve=Math.round(sampleRate*.036);
    this.reset(lane,live);
    this.port.onmessage=({data})=>this.command(data);
  }
  reset(lane,live){
    this.lane=lane;
    this.delay=live?0:this.reserve;
    this.port.postMessage({delay:this.delay/sampleRate});
    this.arm=null;
    this.join=null;
    this.clear(this.lanes[lane]);
    this.clear(this.lanes[1-lane]);
  }
  clear(buf){
    buf.from=currentFrame;buf.first=buf.last=buf.primed=-1;
  }
  command(m){
    if(m.type==='reset'){this.reset(m.lane,m.live);return}
    if(m.type==='primed'){
      if(this.arm?.id===m.id)this.lanes[1-this.lane].primed=currentFrame;
      return;
    }
    if(m.type==='cancel'){
      this.arm=null;
      if(!this.join)this.clear(this.lanes[1-this.lane]);
      return;
    }
    if(m.type==='arm'){
      if(this.join||this.lane!==m.lane)return;
      if(this.arm?.id!==m.id){
        this.clear(this.lanes[1-this.lane]);
        this.arm={id:m.id,sent:false};
      }
      this.arm.end=m.end;
      return;
    }
    if(m.type!=='join')return;
    if(this.lane===m.lane||this.join){this.reset(m.lane,true);return}
    const old=this.lanes[this.lane];
    // Prefer the known length, including authored silence. For a seek or
    // underrun, only correct short runs of digital padding at the boundary.
    const nominal=old.first+m.length;
    const close=Math.ceil(sampleRate*.024);
    let end=currentFrame;
    if(old.first>=0&&nominal>=old.last&&nominal<=end&&end-nominal<close)end=nominal;
    else if(old.last>=0&&end-old.last<close)end=old.last;
    this.join={at:end+this.delay,lane:m.lane};
    this.arm=null;
  }
  write(buf,stereo,n){
    const l=stereo?.[0],r=stereo?.[1]||l;
    let last=-1;
    for(let i=0;i<n;i++){
      const p=(currentFrame+i)&this.mask;
      const x=l?l[i]:0,y=r?r[i]:0;
      buf.left[p]=x;buf.right[p]=y;
      if(x!==0||y!==0)last=i;
    }
    if(last>=0){
      if(buf.first<0)buf.first=currentFrame;
      buf.last=currentFrame+last+1;
    }
  }
  process(inputs,outputs){
    const left=outputs[0][0],right=outputs[0][1],n=left.length;
    let buf=this.lanes[this.lane];
    this.write(buf,inputs[this.lane],n);
    if(this.arm||this.join){
      this.write(this.lanes[1-this.lane],inputs[1-this.lane],n);
      if(this.arm&&!this.arm.sent){
        // Refill only the reserve spent on the last decoder startup.
        const advance=Math.max(0,this.reserve+sampleRate*.012-this.delay);
        if(currentFrame+n>=this.arm.end-advance){
          this.arm.sent=true;
          this.port.postMessage(this.arm.id);
        }
      }
    }
    const change=this.join?this.join.at:Infinity;
    for(let i=0;i<n;i++){
      const out=currentFrame+i;
      if(this.join&&out>=change){
        this.lane=this.join.lane;
        buf=this.lanes[this.lane];
        // Choose a single boundary between samples. No fade, duplicate
        // tail or overlapping heads. A late source can only start now.
        // Keep a silent intro: a decoder that is already playing may be
        // producing valid zeroes before we see any non-zero block.
        let head=buf.first;
        if(buf.primed>=0&&(head<0||head-buf.primed>sampleRate*.006))head=buf.primed;
        if(head<0)head=Math.max(buf.from,out-this.reserve);
        this.delay=Math.min(this.mask-n,Math.max(0,out-head));
        this.port.postMessage({delay:this.delay/sampleRate});
        this.join=null;
      }
      const read=out-this.delay;
      if(read>=buf.from){
        left[i]=buf.left[read&this.mask];
        right[i]=buf.right[read&this.mask];
      }
    }
    return true;
  }
}
registerProcessor('track-join',TrackJoin);
