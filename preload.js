const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('winapi', {
  min: () => ipcRenderer.send('win', 'min'),
  max: () => ipcRenderer.send('win', 'max'),
  close: () => ipcRenderer.send('win', 'close'),
  cache: (clear = false) => ipcRenderer.invoke('http-cache', clear === true),
  session: legacy => ipcRenderer.invoke('session', legacy),
  music: (route, params) => ipcRenderer.invoke('music', route, params),
  listen: rec => ipcRenderer.invoke('listen', rec),
  startup: enabled => ipcRenderer.invoke('startup', enabled),
  update: (action, value) => ipcRenderer.invoke('update', action, value),
  onUpdate: cb => ipcRenderer.on('update:state', (_, state) => cb(state)),
  restore: uid => ipcRenderer.invoke('restore', uid),
  onQuit: cb => ipcRenderer.on('prepare-quit', (_, reason) => cb(reason)),
  finishQuit: state => ipcRenderer.invoke('finish-quit', state),
  dlToggle: () => ipcRenderer.send('dl:toggle'),
  dlData: (d) => ipcRenderer.send('dl:data', d),
  dlPlayback: (playing,lang) => ipcRenderer.send('dl:playback', playing, lang),
  onDlControl: cb => ipcRenderer.on('dl:control', (_, action) => cb(action)),
  onDlState: (cb) => ipcRenderer.on('dl:state', (e, v) => cb(v))
});
