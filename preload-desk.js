const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('dlapi', {
  onData: (cb) => ipcRenderer.on('dl:data', (e, d) => cb(d)),
  onCfg: (cb) => ipcRenderer.on('dl:cfg', (e, c) => cb(c)),
  ready: () => ipcRenderer.send('dl:ready'),
  cmd: (c) => ipcRenderer.send('dl:cmd', c),
  drag: (dx, dy) => ipcRenderer.send('dl:drag', dx, dy)
});
