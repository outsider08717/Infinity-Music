const { app, BrowserWindow, shell, session, Menu, ipcMain, Tray } = require('electron');
const path = require('path');

// 改名 Infinity Music 后继续沿用旧版用户数据目录（music-apple-netease），已有登录状态不丢失
try { app.setPath('userData', path.join(app.getPath('appData'), 'music-apple-netease')); } catch (e) {}

let win, tray, quitting = false;
const appIcon = path.join(__dirname, 'app', 'icon.ico');
if (!app.requestSingleInstanceLock()) app.quit();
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
          quitting = true;
          // Use the existing close path so the last listening record can finish.
          if (win && !win.isDestroyed()) win.close(); else app.quit();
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
app.on('before-quit', () => { quitting = true; });

// ---- 内存优化：限制渲染进程数、关闭备用渲染进程、限制 V8 堆 ----
app.commandLine.appendSwitch('renderer-process-limit', '1');
app.commandLine.appendSwitch('disable-features', 'SpareRendererForSitePerProcess,CalculateNativeWinOcclusion');
app.commandLine.appendSwitch('js-flags', '--max-old-space-size=192');
app.commandLine.appendSwitch('force-gpu-mem-available-mb', '256');

app.setAppUserModelId('com.music.neteaseapple');

function create() {
  Menu.setApplicationMenu(null);
  win = new BrowserWindow({
    width: 1080, height: 734, useContentSize: true,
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
  win.webContents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('file:')) { e.preventDefault(); shell.openExternal(url); } });
  win.webContents.once('did-finish-load', ensureTray);
  win.on('session-end', () => { quitting = true; });
  win.on('close', e => {
    if (quitting || !ensureTray()) return;
    e.preventDefault();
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
let dlCfg = { size: 26, tr: true };
let dlLast = null;

function sendDlCfg() { if (dl && !dl.isDestroyed()) dl.webContents.send('dl:cfg', dlCfg); }

function openDl() {
  if (dl && !dl.isDestroyed()) { dl.show(); dl.focus(); return; }
  const { screen } = require('electron');
  const area = screen.getPrimaryDisplay().workArea;
  const W = 880, H = 190;
  dl = new BrowserWindow({
    width: W, height: H,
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
  dl.loadFile(path.join(__dirname, 'app', 'desklyrics.html'));
  dl.once('ready-to-show', () => dl.show());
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

ipcMain.on('dl:toggle', () => {
  if (dl && !dl.isDestroyed()) dl.close();
  else openDl();
});
ipcMain.on('dl:data', (e, d) => {
  dlLast = d;
  if (dl && !dl.isDestroyed()) dl.webContents.send('dl:data', d);
});
ipcMain.on('dl:drag', (e, dx, dy) => {
  if (!dl || dl.isDestroyed()) return;
  const [x, y] = dl.getPosition();
  dl.setPosition(x + (dx | 0), y + (dy | 0));
});
ipcMain.on('dl:cmd', (e, c) => {
  if (c === 'close') { if (dl) dl.close(); return; }
  if (c === 'tr') dlCfg.tr = !dlCfg.tr;
  else if (c === 'big') dlCfg.size = Math.min(44, dlCfg.size + 4);
  else if (c === 'small') dlCfg.size = Math.max(16, dlCfg.size - 4);
  sendDlCfg();
});
ipcMain.on('dl:ready', () => {
  if (!dl || dl.isDestroyed()) return;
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


// ---- 启动即预热网易云 API（Render 免费实例冷启动约 30-60s）----
const API_HOST = 'https://neteaseapienhanced.onrender.com';
let pendingPlays = 0;
ipcMain.handle('listen', async (e, rec, ck) => {
  if (!win || win.isDestroyed() || e.sender !== win.webContents || e.senderFrame !== e.sender.mainFrame) return false;
  pendingPlays++;
  try {
    return await require('./app/listen.cjs')(API_HOST, rec, ck);
  } catch {
    return false;
  } finally {
    if (!--pendingPlays && win.isDestroyed()) app.quit();
  }
});
let warmBusy = false;
function warmApi(label) {
  if (warmBusy) return;
  warmBusy = true;
  const done = () => { warmBusy = false; };
  try {
    const https = require('https');
    const req = https.get(API_HOST + '/search/hot', { timeout: 120000 }, (res) => {
      res.resume();
      console.log('[warm] ' + label + ' ' + res.statusCode);
      done();
    });
    req.on('error', (e) => { console.log('[warm] ' + label + ' err ' + e.message); done(); });
    req.setTimeout(120000, () => { req.destroy(); done(); });
  } catch (e) { done(); }
}
warmApi('boot');
setTimeout(() => warmApi('retry'), 6000);

// ---- 持续保活：应用运行期间定时请求，保持 Render 实例不休眠 ----
// Render 免费实例约 15 分钟无请求就会休眠；这里每 4 分钟唤醒一次。
const KEEP_MS = Number(process.env.MUSIC_KEEP_MS) > 0 ? Number(process.env.MUSIC_KEEP_MS) : 4 * 60 * 1000;
let keepTimer = setInterval(() => warmApi('keepalive'), KEEP_MS);
app.on('will-quit', () => { if (keepTimer) { clearInterval(keepTimer); keepTimer = null; } });

app.whenReady().then(() => {
  // 给网易云接口和图片加跨域头：页面可以请求 API、读取封面像素取主色
  session.defaultSession.webRequest.onHeadersReceived((d, cb) => {
    if (/music\.126\.net|onrender\.com|163\.com/.test(d.url)) {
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
app.on('window-all-closed', () => {
  if (!pendingPlays) return app.quit();
  // 窗口立即关闭，仅为正在提交的记录保留一个有上限的发送时间。
  setTimeout(() => { if (!BrowserWindow.getAllWindows().length) app.quit(); }, 4000).unref();
});
