const { app, BrowserWindow, shell, session, Menu, ipcMain, Tray } = require('electron');
const path = require('path');

// 改名 Infinity Music 后继续沿用旧版用户数据目录（music-apple-netease），已有登录状态不丢失
try { app.setPath('userData', path.join(app.getPath('appData'), 'music-apple-netease')); } catch (e) {}

let win, tray, quitting = false, lastBounds;
const appIcon = path.join(__dirname, 'app', 'icon.ico');
const primary=app.requestSingleInstanceLock();
if (!primary) app.quit();
function showMain() {
  if (!win || quitting || win.isDestroyed()) return;
  win.setSkipTaskbar(false);
  if (win.isMinimized()) win.restore();
  win.show();
  win.focus();
}
function ensureTray() {
  if (tray && !tray.isDestroyed()) return true;
  if (process.platform !== 'win32' || quitting) return false;
  try {
    tray = new Tray(appIcon);
    tray.setToolTip('Infinity Music');
    tray.on('click', showMain);
    tray.on('right-click', () => {
      const zh = app.getLocale().startsWith('zh');
      tray.popUpContextMenu(Menu.buildFromTemplate([
        { label: zh ? '打开 Infinity Music' : 'Show Infinity Music', click: showMain },
        { type: 'separator' },
        { label: zh ? '退出' : 'Quit', click: () => {
          requestQuit('quit');
        } }
      ]));
    });
    return true;
  } catch {
    if (tray && !tray.isDestroyed()) tray.destroy();
    tray = null;
    return false;
  }
}
app.on('second-instance', showMain);
app.on('before-quit', e => {
  if (!quitting && win && !win.isDestroyed()) { e.preventDefault(); requestQuit('quit'); }
});

// ---- 内存优化：限制渲染进程数、关闭备用渲染进程、限制 V8 堆 ----
app.commandLine.appendSwitch('renderer-process-limit', '1');
app.commandLine.appendSwitch('disable-features', 'SpareRendererForSitePerProcess,CalculateNativeWinOcclusion');
app.commandLine.appendSwitch('js-flags', '--max-old-space-size=192');
app.commandLine.appendSwitch('force-gpu-mem-available-mb', '256');

app.setAppUserModelId('com.music.neteaseapple');

function create() {
  Menu.setApplicationMenu(null);
  let bounds={width:1080,height:734};
  if(lastBounds){
    const {screen}=require('electron');
    const area=screen.getDisplayMatching(lastBounds).workArea;
    const {x,y,width,height}=lastBounds;
    if(x+width>area.x+80&&x<area.x+area.width-80&&y>=area.y&&y<area.y+area.height-60)bounds=lastBounds;
  }
  win = new BrowserWindow({
    ...bounds, useContentSize: true,
    minWidth: 900, minHeight: 600,
    frame: false,                 // 无边框：左上角的红黄绿按钮由页面自己绘制
    title: 'Infinity Music', backgroundColor: '#ffffff',
    icon: appIcon,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true, spellcheck: false, backgroundThrottling: true,
      autoplayPolicy: 'no-user-gesture-required'
    }
  });
  const external = url => { if (/^https:\/\//i.test(url)) shell.openExternal(url).catch(()=>{}); };
  win.webContents.setWindowOpenHandler(({ url }) => { external(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { e.preventDefault(); external(url); });
  win.webContents.once('did-finish-load', () => {
    ensureTray();
    autoTimer = setTimeout(() => updates().automatic().catch(()=>{}), 10000);
  });
  win.on('session-end', () => { quitting = true; });
  win.on('close', e => {
    if (quitting) return;
    e.preventDefault();
    if (!ensureTray()) return requestQuit('quit');
    win.setSkipTaskbar(true);
    win.hide();
  });
  win.loadFile(path.join(__dirname, 'app', 'index.html'));
  win.on('closed', () => {
    if (tray && !tray.isDestroyed()) tray.destroy();
    tray = null;
    if (dl && !dl.isDestroyed()) dl.close();
  });
}


// ---------------- 桌面歌词 ----------------
let dl = null;
let dlCfg = { size: 26, tr: true, playing: false, lang: 'zh' };
let dlLast = null;
const dlURL = require('node:url').pathToFileURL(path.join(__dirname,'app','desklyrics.html')).href;

function fromWindow(e, window, url) {
  return window && !window.isDestroyed() && e.sender === window.webContents &&
    e.senderFrame === e.sender.mainFrame && e.senderFrame?.url === url;
}

function sendDlCfg() { if (dl && !dl.isDestroyed()) dl.webContents.send('dl:cfg', dlCfg); }

function openDl() {
  if (dl && !dl.isDestroyed()) { dl.show(); dl.focus(); return; }
  const { screen } = require('electron');
  const area = screen.getPrimaryDisplay().workArea;
  const W = 880, H = 190;
  dl = new BrowserWindow({
    width: W, height: H, minWidth: 330, minHeight: 154,
    x: Math.round(area.x + (area.width - W) / 2),
    y: area.y + area.height - H - 26,
    frame: false, transparent: true, hasShadow: false,
    resizable: true, movable: true, minimizable: false, maximizable: false,
    fullscreenable: false, skipTaskbar: true, alwaysOnTop: true, show: false,
    title: 'Desktop Lyrics',
    webPreferences: {
      preload: path.join(__dirname, 'preload-desk.js'),
      contextIsolation: true, spellcheck: false, backgroundThrottling: true
    }
  });
  dl.setAlwaysOnTop(true, 'screen-saver');
  dl.webContents.setWindowOpenHandler(() => ({action:'deny'}));
  dl.webContents.on('will-navigate', e => e.preventDefault());
  dl.loadFile(path.join(__dirname, 'app', 'desklyrics.html'));
  dl.once('ready-to-show', () => dl?.show());
  dl.on('closed', () => {
    dlLast = null;
    dl = null;
    if (win && !win.isDestroyed()) win.webContents.send('dl:state', false);
  });
  dl.webContents.on('context-menu', () => {
    const M = Menu.buildFromTemplate([
      { label: '字号', submenu: [
        { label: '小', type: 'radio', checked: dlCfg.size === 20, click: () => { dlCfg.size = 20; sendDlCfg(); } },
        { label: '中', type: 'radio', checked: dlCfg.size === 26, click: () => { dlCfg.size = 26; sendDlCfg(); } },
        { label: '大', type: 'radio', checked: dlCfg.size === 34, click: () => { dlCfg.size = 34; sendDlCfg(); } }
      ]},
      { label: '显示翻译', type: 'checkbox', checked: dlCfg.tr, click: (mi) => { dlCfg.tr = mi.checked; sendDlCfg(); } },
      { type: 'separator' },
      { label: '关闭桌面歌词', click: () => { if (dl) dl.close(); } }
    ]);
    M.popup({ window: dl });
  });
  if (win && !win.isDestroyed()) win.webContents.send('dl:state', true);
}

ipcMain.on('dl:toggle', e => {
  if (!fromWindow(e, win, pageURL)) return;
  if (dl && !dl.isDestroyed()) dl.close();
  else openDl();
});
ipcMain.on('dl:playback', (e, playing, lang) => {
  if (!fromWindow(e, win, pageURL) || !dl || typeof playing !== 'boolean') return;
  dlCfg.playing = playing;
  dlCfg.lang = lang === 'en' ? 'en' : 'zh';
  sendDlCfg();
});
ipcMain.on('dl:data', (e, d) => {
  if (!fromWindow(e, win, pageURL) || !dl || dl.isDestroyed()) return;
  if (Array.isArray(d.lines)) dlLast = d;
  else if (dlLast?.key === d.key) dlLast.i = d.i;
  else return;
  dl.webContents.send('dl:data', d);
});
ipcMain.on('dl:drag', (e, dx, dy) => {
  if (!fromWindow(e, dl, dlURL)) return;
  const [x, y] = dl.getPosition();
  dl.setPosition(x + (dx | 0), y + (dy | 0));
});
ipcMain.on('dl:cmd', (e, c) => {
  if (!fromWindow(e, dl, dlURL)) return;
  if (c === 'previous' || c === 'toggle' || c === 'next') {
    if (win && !win.isDestroyed()) win.webContents.send('dl:control', c);
    return;
  }
  if (c === 'close') { if (dl) dl.close(); return; }
  if (c === 'tr') dlCfg.tr = !dlCfg.tr;
  else if (c === 'big') dlCfg.size = Math.min(44, dlCfg.size + 4);
  else if (c === 'small') dlCfg.size = Math.max(16, dlCfg.size - 4);
  sendDlCfg();
});
ipcMain.on('dl:ready', e => {
  if (!fromWindow(e, dl, dlURL)) return;
  dl.webContents.send('dl:cfg', dlCfg);
  if (dlLast) dl.webContents.send('dl:data', dlLast);
});

ipcMain.on('win', (e, a) => {
  if (!win) return;
  if (a === 'min') win.minimize();
  else if (a === 'close') win.close();
  else if (a === 'max') win.isMaximized() ? win.unmaximize() : win.maximize();
});

ipcMain.handle('http-cache', async (e, clear) => {
  if (!win || win.isDestroyed() || e.sender !== win.webContents || e.senderFrame !== e.sender.mainFrame) return;
  const ses = e.sender.session;
  if (clear === true) await ses.clearCache();
  return ses.getCacheSize();
});


// Only the packaged main document may use privileged services.
const pageURL = require('node:url').pathToFileURL(path.join(__dirname,'app','index.html')).href;
const userData = app.getPath('userData');
const boundsFile=path.join(userData,'main-window.json');
const boundsReady=primary&&require('node:fs/promises').readFile(boundsFile,'utf8').then(text=>{
  try{
    const {x,y,width,height}=JSON.parse(text);
    if([x,y,width,height].every(Number.isInteger)&&width>=900&&height>=600&&width<=16384&&height<=16384)
      lastBounds={x,y,width,height};
  }catch{}
}).catch(()=>{});
let music,updater,playback,autoTimer,closing;
const pendingPlays = new Set();
function handle(channel,fn) {
  ipcMain.handle(channel,async(e,...args)=>{
    if(!fromWindow(e,win,pageURL))throw Error('Untrusted document');
    return fn(...args);
  });
}
function service(){
  return music??=require('./desktop/netease/service.cjs').createMusic({
    dir:userData,safeStorage:require('electron').safeStorage,debug:!app.isPackaged
  });
}
function savedPlayback(){return playback??=require('./desktop/playback.cjs').playback(userData)}
function updates() {
  return updater??=require('./desktop/updater.cjs').createUpdater({
    app,shell,install:require('./desktop/startup.cjs').target(app),
    notify:state=>{if(win&&!win.isDestroyed())win.webContents.send('update:state',state)},
    restart:run=>requestQuit('update',run)
  });
}
handle('startup',enabled=>require('./desktop/startup.cjs').startup(app,enabled));
handle('update',(action,value)=>updates().command(action,value));
handle('session',legacy=>service().initialize(typeof legacy==='string'?legacy.slice(0,32768):''));
handle('music',async(route,params)=>{
  try {return await service().call(route,params)} catch {return {}}
});
handle('restore',uid=>savedPlayback().restore(uid));
handle('listen',async rec=>{
  const request=service().listen(rec);
  pendingPlays.add(request);
  try{return await request}catch{return false}finally{pendingPlays.delete(request)}
});
function requestQuit(reason,run){
  if(quitting||closing){if(run)throw Error('Already closing');return}
  if(!win||win.isDestroyed()){quitting=true;return app.quit()}
  if(reason!=='update')win.hide();
  return new Promise((resolve,reject)=>{
    const cancel=()=>{clearTimeout(closing.timer);closing=null;reject(Error('Unable to prepare update'))};
    closing={reason,run,cancel,resolve,timer:setTimeout(run?cancel:finishQuit,8000)};
    win.webContents.send('prepare-quit',reason);
  });
}
function finishQuit(){
  if(quitting)return;
  quitting=true;
  if(closing)clearTimeout(closing.timer);
  app.quit();
}
handle('finish-quit',async state=>{
  if(!closing||closing.saving)return;
  const job=closing;
  job.saving=true;
  const [saved]=await Promise.allSettled([savedPlayback().save(state),
    require('node:fs/promises').writeFile(boundsFile,JSON.stringify(win.getNormalBounds())),...pendingPlays]);
  if(closing!==job)return;
  clearTimeout(job.timer);
  if(job.run){
    if(saved.status==='rejected')return job.cancel();
    try{await job.run()}catch{return job.cancel()}
  }
  job.resolve();
  finishQuit();
});
app.on('will-quit',()=>{clearTimeout(autoTimer);updater?.dispose();music?.abort()});

if(primary)Promise.all([app.whenReady(),boundsReady]).then(() => {
  // 仅为网易云封面和音频提供跨域头。
  session.defaultSession.webRequest.onHeadersReceived((d, cb) => {
    if (/^https:\/\/(?:[\w-]+\.)*(?:music\.126\.net|music\.163\.com)\//i.test(d.url)) {
      const h = {};
      for (const k in d.responseHeaders) if (k.toLowerCase() !== 'access-control-allow-origin') h[k] = d.responseHeaders[k];
      h['Access-Control-Allow-Origin'] = ['*'];
      return cb({ responseHeaders: h });
    }
    cb({ responseHeaders: d.responseHeaders });
  });
  create();
  app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) create(); });
});
app.on('window-all-closed',finishQuit);
