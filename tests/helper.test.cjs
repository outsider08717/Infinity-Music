const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const {hash}=require('../desktop/download.cjs');
const {setTimeout:delay}=require('node:timers/promises');

test('Windows helper launches only the test fixture, retains backup and rolls back on launch failure',{skip:process.platform!=='win32'},async t=>{
  await fs.mkdir('.local',{recursive:true});
  const dir=await fs.mkdtemp(path.resolve('.local','中文 更新测试 '));
  t.after(()=>fs.rm(dir,{recursive:true,force:true,maxRetries:4,retryDelay:120}));
  const csc=path.join(process.env.SystemRoot,'Microsoft.NET','Framework64','v4.0.30319','csc.exe');
  const compile=async(name,src)=>{
    const cs=path.join(dir,name+'.cs'),exe=path.join(dir,name+'.exe');
    await fs.writeFile(cs,src);
    execFileSync(csc,['/nologo','/codepage:65001','/out:'+exe,cs],{windowsHide:true});
    return exe;
  };
  const helper=await compile('Update',await fs.readFile('scripts/InfinityUpdate.cs','utf8'));
  const fixture=await compile('Fixture','using System; using System.IO; class Fixture { static void Main(){File.WriteAllText("ran.txt",Environment.CommandLine);} }');
  const portable=path.join(dir,'我的 播放器.exe'),old='original',marker=path.join(dir,'ran.txt');
  await fs.writeFile(portable,old);
  const expected=await hash(fixture);
  for(const kind of ['portable','setup']){
    execFileSync(helper,['2147483646',kind,fixture,portable,expected,String((await fs.stat(fixture)).size)],{cwd:dir,windowsHide:true,timeout:15000});
    let text;
    for(let j=0;j<30&&!text;j++){
      await delay(100);
      text=await fs.readFile(marker,'utf8').catch(()=>'');
    }
    assert.ok(text);
    if(kind==='portable'){
      assert.equal(await hash(portable),expected);
      const backup=(await fs.readdir(dir)).find(f=>f.endsWith('.bak'));
      assert.equal(await fs.readFile(path.join(dir,backup),'utf8'),old);
    }else assert.ok(text.includes('--updated --force-run /S /D='+dir));
    await fs.unlink(marker);
  }
  // Invoke the same replace method directly to suppress its user-facing error message.
  const harness=await compile('Rollback',[
    'using System; using System.Reflection; class Rollback { static int Main(string[] a){',
    'var method=Assembly.LoadFile(a[0]).GetType("InfinityUpdate").GetMethod("Replace",BindingFlags.NonPublic | BindingFlags.Static);',
    'try{ method.Invoke(null,new object[]{a[1],a[2],a[3],Int64.Parse(a[4])}); return 1; }',
    'catch(TargetInvocationException e){return e.InnerException is System.ComponentModel.Win32Exception?0:2;} } }'
  ].join('\n'));
  const bad=path.join(dir,'nonexecutable.txt');
  await fs.writeFile(bad,'invalid test bytes');
  execFileSync(harness,[helper,bad,portable,await hash(bad),String((await fs.stat(bad)).size)],{cwd:dir,windowsHide:true,timeout:15000});
  assert.equal(await hash(portable),expected);
});
