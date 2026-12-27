const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('winapi', {
  min: () => ipcRenderer.send('win', 'min'),
  max: () => ipcRenderer.send('win', 'max'),
  close: () => ipcRenderer.send('win', 'close'),
  cache: (clear = false) => ipcRenderer.invoke('http-cache', clear === true),
  listen: (rec, ck) => ipcRenderer.invoke('listen', rec, ck),
  dlToggle: () => ipcRenderer.send('dl:toggle'),
  dlData: (d) => ipcRenderer.send('dl:data', d),
  onDlState: (cb) => ipcRenderer.on('dl:state', (e, v) => cb(v))
});
