const test=require('node:test');
const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const path=require('node:path');
const fs=require('node:fs/promises');
const {Readable}=require('node:stream');
const {github,lookup,filename,notes,allowed,verifyManifest,sources,parseManifest}=require('../desktop/release.cjs');
const {download,matches}=require('../desktop/download.cjs');
const {createUpdater}=require('../desktop/updater.cjs');
const {generateKeyPairSync}=crypto;
const pair=generateKeyPairSync('ed25519');
const config={publicKey:pair.publicKey.export({type:'spki',format:'pem'}),sources:[{id:'mirror',base:'https://mirror.invalid/product/',name:'Test'}]};
const mirror=sources(config)[1];
const data=Buffer.from('fixture-only-12345');
const sha256=crypto.createHash('sha256').update(data).digest('hex');
function doc(version='2.5.1',source=github){
  const files={};
  for(const kind of ['setup','portable']){
    const name=filename(version,kind);
    files[kind]={name,url:source.base+'v'+version+'/'+name,size:data.length,sha256};
  }
  const body={version,publishedAt:'2026-01-01T00:00:00Z',releaseNotes:'changes',platform:'win32',arch:'x64',files};
  return {...body,signature:crypto.sign(null,Buffer.from(JSON.stringify(body)),pair.privateKey).toString('base64')};
}
function gh(version='2.5.1'){
  const d=doc(version);
  return {tag_name:'v'+version,name:version,body:'## Changes\n- Change\n## 下载 Windows 版\nSHA256\nQQ 群 123',published_at:d.publishedAt,
    assets:[...Object.values(d.files).map(f=>({name:f.name,browser_download_url:f.url,size:f.size,digest:'sha256:'+f.sha256})),
      {name:'latest.json',browser_download_url:github.base+'v'+version+'/latest.json'}]};
}
async function tmp(t){
  await fs.mkdir('.local',{recursive:true});
  const dir=await fs.mkdtemp(path.resolve('.local','update-'));
  t.after(()=>fs.rm(dir,{recursive:true,force:true}));
  return dir;
}
const entry=()=>({version:'2.5.1',source:github,file:doc().files.portable});
function response(chunk,offset=0,headers={}){
  const res=Readable.from([chunk]);
  res.statusCode=offset?206:200;
  res.headers={'content-range':'bytes '+offset+'-'+(data.length-1)+'/'+data.length,...headers};
  return res;
}
test('SemVer, no downgrades, stable releases only, correct package variant',async()=>{
  for(const [current,want] of [['2.4.9',true],['2.4.57-preview.3',true],['2.4.57',false],['2.5.0',false]]){
    const result=await lookup(github,{},'portable',current,async()=>gh('2.4.57'));
    assert.equal(!!result,want);if(want)assert.match(result.file.name,/Portable\.exe$/);
  }
  for(const extra of [{draft:true},{prerelease:true},{tag_name:'v2.6.0-rc.1'},{tag_name:'v02.4.1'}])
    assert.equal(await lookup(github,{},'setup','2.4.9',async()=>({...gh(),...extra})),null);
  const bare=JSON.parse(JSON.stringify(gh()).replaceAll('v2.5.1','2.5.1'));
  assert.match((await lookup(github,{},'setup','2.4.9',async()=>bare)).file.name,/Setup\.exe$/);
});
test('plain release notes and strict URLs, redirects and digest',async()=>{
  assert.equal(notes(gh().body),'Changes\nChange');
  assert.equal(notes('<script>alert(1)</script>\n- **Fix**\n## Feedback\nQQ 群\nhttps://example.org'),'Fix');
  for(const u of ['http://github.com/','https://fake-github.com/','https://github.com/unrelated','https://github.com@other.invalid/',
    github.base+'%2e%2e/bad','https://release-assets.githubusercontent.com.other.invalid/file'])assert.equal(allowed(u,github,true),false);
  assert.equal(allowed('https://release-assets.githubusercontent.com/test',github,true),true);
  assert.equal(allowed('https://unknown.invalid/test',mirror,true),false);
  const release=gh();release.assets[0].digest='sha256:bad';
  await assert.rejects(lookup(github,{},'setup','2.5.0',async()=>release));
});
test('pinned Ed25519 manifest binds bytes, version, platform, name and URLs',async()=>{
  const signed=doc();
  assert.equal(verifyManifest(signed,config.publicKey),true);
  const bad=structuredClone(signed);bad.files.setup.size++;
  assert.equal(verifyManifest(bad,config.publicKey),false);
  assert.throws(()=>parseManifest(bad,github,config.publicKey,'setup'));
  assert.throws(()=>parseManifest(signed,mirror,config.publicKey,'portable'));
  const get=async url=>url===github.index?gh():signed;
  assert.equal((await lookup(github,config,'setup','2.5.0',get)).trusted,true);
  assert.equal((await lookup(github,{},'setup','2.5.0',get)).trusted,false);
  await assert.rejects(lookup(github,config,'setup','2.5.0',async url=>url===github.index?gh():bad));
  assert.throws(()=>sources({sources:config.sources,publicKey:''}));
});
test('interrupted download resumes at exact offset and existing verified file is reused',async t=>{
  const dir=await tmp(t),signal=new AbortController().signal,r=entry(),count=[];
  await assert.rejects(download(dir,r,signal,()=>{},async()=>response(data.subarray(0,5))));
  const file=await download(dir,r,signal,n=>count.push(n),async(_,__,{range})=>{
    assert.equal(range,5);return response(data.subarray(range),range);
  });
  assert.ok(await matches(file,r.file,signal));assert.equal(count.at(-1),data.length);
  assert.equal(await download(dir,r,signal,()=>{},()=>assert.fail()),file);
  await fs.writeFile(file,'tampered');
  assert.equal(await matches(file,r.file,signal),false);
});
test('cancel, restart without Range, invalid suffix, bad checksum and cross-version isolation',async t=>{
  const dir=await tmp(t),ctrl=new AbortController(),r=entry();
  const go=(fn,progress=()=>{})=>download(dir,r,new AbortController().signal,progress,fn);
  await assert.rejects(download(dir,r,ctrl.signal,()=>ctrl.abort(),async()=>response(data)));
  await assert.rejects(go(async()=>response(Buffer.alloc(data.length))),/integrity/);
  await assert.rejects(go(async()=>response(data.subarray(0,4))));
  await assert.rejects(go(async()=>response(data.subarray(4),4,{'content-range':'bytes 0-5/6'})),/range/);
  await assert.rejects(go(async()=>response(data.subarray(0,7))));
  const next={...r,version:'2.5.2',file:doc('2.5.2').files.portable};
  await download(dir,next,ctrl2(),()=>{},async(_,__,opt)=>{assert.equal(opt.range,0);return response(data)});
  const file=await go(async(_,__,opt)=>{assert.equal(opt.range,7);return response(data)});
  assert.deepEqual(await fs.readFile(file),data);
  function ctrl2(){return new AbortController().signal}
});
async function harness(t,{signed=false,version='2.5.1',kind='portable',fail=false,badInstall=false}={}){
  const dir=await tmp(t),events=[],calls=[];
  const h={date:1789000000000,version,fail,events,calls,restarts:0,installed:0};
  const io={
    async json(url,source){
      calls.push(source.id);
      if(h.fail==='all'||h.fail===source.id)throw Error('offline');
      return url===github.index?gh(h.version):doc(h.version,source);
    },
    async download(_,candidate,signal,progress){
      progress(3,9);progress(data.length,0,true);
      assert.equal(signal.aborted,false);
      return path.join(dir,candidate.file.name);
    },
    async matches(){return !badInstall}
  };
  const opts={app:{getPath:()=>dir,getVersion:()=>'2.5.0'},install:{kind,file:'test.exe'},shell:{showItemInFolder(){}},
    notify:s=>events.push(s),now:()=>h.date,config:signed?config:{sources:[]},io,
    apply:async(file,r,install)=>{
      assert.equal(install.kind,kind);assert.ok(file.endsWith(filename(h.version,kind)));assert.ok(r.trusted);
      return ()=>h.installed++;
    },restart:async run=>{h.restarts++;await run()}};
  h.start=()=>{h.service=createUpdater(opts);h.cmd=h.service.command};
  h.start();t.after(()=>h.service.dispose());return h;
}
test('24h gate, skip persists across restart, new version restores reminder, later and disable',async t=>{
  const h=await harness(t);
  await h.service.automatic();await h.service.automatic();assert.equal(h.calls.length,1);
  assert.equal(h.events.at(-1).prompt,true);
  await h.cmd('skip');h.service.dispose();h.start();
  h.date+=86400001;await h.service.automatic();
  assert.equal(h.events.at(-1).prompt,false);
  h.version='2.5.2';h.date+=86400001;await h.service.automatic();assert.equal(h.events.at(-1).prompt,true);
  await h.cmd('later');h.date+=4*3600000+1;const count=h.calls.length;
  await h.service.automatic();assert.equal(h.events.at(-1).prompt,true);assert.equal(h.calls.length,count);
  await h.cmd('set',{key:'automatic',value:false});h.date+=86400001;await h.service.automatic();
  assert.equal(h.calls.length,count);await h.cmd('check');assert.equal(h.calls.length,count+1);
});
test('no dialog on automatic failure, reconnect and both directions of failover',async t=>{
  const h=await harness(t,{signed:true,fail:'all'});
  await h.service.automatic();assert.ok(h.events.every(s=>!s.prompt));assert.equal(h.events.at(-1).error,'check');
  h.date+=61000;h.fail='github';await h.service.automatic(true);assert.equal(h.events.at(-1).from,'Test');
  await h.cmd('set',{key:'source',value:'mirror'});h.fail='mirror';
  assert.equal((await h.cmd('check')).from,'GitHub');
  await assert.rejects(h.cmd('set',{key:'source',value:'external'}));
});
test('unsigned file and post-download substitution both block execution',async t=>{
  for(const opts of [{signed:false},{signed:true,badInstall:true}]){
    const h=await harness(t,opts);await h.cmd('check');await h.cmd('download');await h.cmd('install');
    assert.equal(h.restarts,0);assert.equal(h.installed,0);
  }
});
test('signed release survives restart with a reminder and no extra API request',async t=>{
  const h=await harness(t,{signed:true});
  await h.service.automatic();await h.cmd('later');
  const count=h.calls.length;
  h.service.dispose();h.start();h.date+=4*3600000+1;
  await h.service.automatic();
  assert.equal(h.events.at(-1).prompt,true);
  assert.equal(h.events.at(-1).trusted,true);
  assert.equal(h.calls.length,count);
});
test('generate and verify actual manifest bytes with a transient test key only',async t=>{
  const dir=await tmp(t),{version}=require('../package.json');
  const cfg=require('../desktop/update-sources.json');
  const previous=cfg.publicKey;
  t.after(()=>cfg.publicKey=previous);
  cfg.publicKey=config.publicKey;
  for(const kind of ['setup','portable'])await fs.writeFile(path.join(dir,filename(version,kind)),data);
  const key=pair.privateKey.export({type:'pkcs8',format:'pem'});
  for(const source of [github,mirror]){
    const d=await require('../scripts/manifest.cjs').manifest({dir,base:source.base,key});
    const parsed=JSON.parse(await fs.readFile(path.join(dir,'latest.json'),'utf8'));
    assert.deepEqual(parsed,d);
    assert.equal(parseManifest(parsed,source,cfg.publicKey,'setup').file.sha256,sha256);
    assert.equal((await fs.readFile(path.join(dir,'SHA256SUMS.txt'),'utf8')).trim().split('\n').length,2);
  }
});
for(const kind of ['setup','portable'])test(kind+' requires an explicit restart after automatic download',async t=>{
  const h=await harness(t,{signed:true,kind});
  await h.cmd('set',{key:'autoDownload',value:true});
  await h.service.automatic();assert.equal(h.events.at(-1).phase,'ready');assert.equal(h.restarts,0);
  await h.cmd('install');assert.equal(h.installed,1);
});
