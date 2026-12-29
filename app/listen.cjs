// Submit one genuine play per playback session. No credentials cross the renderer bridge.
module.exports=function reporter(send,debug=false,wait=ms=>new Promise(r=>setTimeout(r,ms))){
  const seen=new Set();
  const log=(rec,status,details={})=>{
    if(debug)console.info('[listen]',{seconds:rec.time,reason:rec.reason,status,...details});
  };
  return async function report(rec,credentials){
    const login=credentials();
    if(!login||!login.uid||login.uid!==rec?.uid||!login.cookie.MUSIC_U||
       !Number.isSafeInteger(rec.id)||rec.id<=0||!Number.isSafeInteger(rec.time)||rec.time<5||
       !Number.isSafeInteger(rec.total)||rec.total<5||!/^\d{1,16}$/.test(rec.sourceid)||
       !/^[0-9a-f-]{36}$/.test(rec.session)||
       !['next','playlist','ended','loop','quit','update','logout','error'].includes(rec.reason))return false;
    const key=login.uid+':'+rec.session;
    if(seen.has(key)){log(rec,'duplicate');return false}
    seen.add(key);
    if(seen.size>256)seen.delete(seen.values().next().value);
    const list=rec.source==='list',sourceId=list?String(rec.sourceid):String(rec.id);
    const common={id:rec.id,type:'song',mainsite:'1',mainsiteWeb:'1',content:list?'id='+sourceId:''};
    const play={...common,sourceId,source:list?'list':'song',download:0,wifi:0,
      time:Math.min(rec.time,rec.total),end:['ended','loop'].includes(rec.reason)?'playend':'interrupt'};
    // One request for both events, so a startplay failure can't cause a second play.
    const payload={logs:JSON.stringify([{action:'startplay',json:common},{action:'play',json:play}])};
    for(let attempt=0;attempt<2;attempt++){
      if(credentials()?.cookie!==login.cookie)return false;
      let retry=false;
      try {
        const {status,body}=await send('/api/feedback/weblog',payload,login.cookie,attempt?'pc':'log',AbortSignal.timeout(3200));
        const business=body?.details?.play||body;
        const ok=status===200&&body?.code===200&&business?.code===200&&business.success!==false&&
          (business.data==null||business.data==='success'||business.data===true);
        log(rec,ok?'accepted':'unconfirmed',{http:status,code:Number(business?.code)||0,retry:!!attempt});
        if(ok)return true;
        retry=status===503||(status===200&&[500,502,503,504].includes(business?.code));
      }catch(err){
        // Retry only failures known to precede delivery. A lost reply isn't an explicit rejection.
        retry=['ENOTFOUND','EAI_AGAIN','ECONNREFUSED','ENETUNREACH','EHOSTUNREACH'].includes(err.code);
        log(rec,'network',{retry:!!attempt});
      }
      if(!retry||attempt)return false;
      await wait(650);
    }
    return false;
  };
};
