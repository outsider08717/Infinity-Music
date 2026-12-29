const path=require('node:path');
function target(app,env=process.env,exe=process.execPath){
  if(!app.isPackaged)return null;
  const portable=env.PORTABLE_EXECUTABLE_FILE;
  const file=portable||exe;
  if(!path.win32.isAbsolute(file)||!file.toLowerCase().endsWith('.exe')||/["\r\n]/.test(file))return null;
  if(portable&&(!env.PORTABLE_EXECUTABLE_DIR||path.win32.dirname(file).toLowerCase()!==env.PORTABLE_EXECUTABLE_DIR.toLowerCase()))return null;
  return {file,kind:portable?'portable':'setup'};
}
function startup(app,enabled,install=target(app)){
  if(!install||process.platform!=='win32')return {supported:false,enabled:false};
  const options={path:install.file,args:[]};
  const name='Infinity Music';
  const read=()=>{
    const status=app.getLoginItemSettings(options);
    const item=status.launchItems?.find(i=>i.name===name&&i.path?.toLowerCase()===install.file.toLowerCase());
    return item?item.enabled:!!(status.openAtLogin&&status.executableWillLaunchAtLogin!==false);
  };
  if(enabled!==undefined){
    if(typeof enabled!=='boolean')throw Error('Invalid preference');
    app.setLoginItemSettings({...options,name,openAtLogin:enabled,enabled});
  }
  const actual=read();
  return {supported:true,enabled:actual,failed:enabled!==undefined&&actual!==enabled};
}
module.exports={startup,target};
