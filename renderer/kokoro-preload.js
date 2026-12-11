// The only doors of the hidden voice window: text comes in, sound goes out.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('voicebox', {
  onSpeak: (fn) => ipcRenderer.on('speak', (_e, job) => fn(job)),
  onCancel: (fn) => ipcRenderer.on('cancel', (_e, id) => fn(id)),
  part: (p) => ipcRenderer.send('kokoro-part', p),
  status: (s) => ipcRenderer.send('kokoro-status', s)
});
