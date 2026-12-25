const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('winapi', {
  min: () => ipcRenderer.send('win', 'min'),
  max: () => ipcRenderer.send('win', 'max'),
  close: () => ipcRenderer.send('win', 'close'),
  dlToggle: () => ipcRenderer.send('dl:toggle'),
  dlData: (d) => ipcRenderer.send('dl:data', d),
  onDlState: (cb) => ipcRenderer.on('dl:state', (e, v) => cb(v))
});
