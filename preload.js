const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('fox', {
  setIgnoreMouse: (ignore) => ipcRenderer.send('set-ignore-mouse', ignore),
  focus: () => ipcRenderer.send('focus-window'),
  blur: () => ipcRenderer.send('blur-window'),
  getConfig: () => ipcRenderer.invoke('get-config'),
  getState: () => ipcRenderer.invoke('get-state'),
  setState: (patch) => ipcRenderer.send('set-state', patch),
  chat: (text, ctx) => ipcRenderer.invoke('chat', text, ctx),
  customFox: () => ipcRenderer.invoke('custom-fox'),
  feltPack: () => ipcRenderer.invoke('felt-pack'),
  discoMusic: () => ipcRenderer.invoke('disco-music'),
  battleMusic: () => ipcRenderer.invoke('battle-music'),
  contextMenu: () => ipcRenderer.send('context-menu'),
  openApp: (name) => ipcRenderer.send('open-app', name),
  openPrivacy: () => ipcRenderer.send('open-privacy'),
  setApiKey: (key) => ipcRenderer.invoke('set-api-key', key),
  hasApiKey: () => ipcRenderer.invoke('has-api-key'),
  openKeyPage: () => ipcRenderer.send('open-key-page'),
  installUpdate: () => ipcRenderer.invoke('install-update'),
  elevenSetKey: (k) => ipcRenderer.invoke('eleven-set-key', k),
  elevenVoices: () => ipcRenderer.invoke('eleven-voices'),
  elevenSpeak: (text, voiceId) => ipcRenderer.invoke('eleven-speak', text, voiceId),
  elevenPick: (id, name, who) => ipcRenderer.invoke('eleven-pick', id, name, who),
  openElevenKeys: () => ipcRenderer.send('open-eleven-keys'),
  assistantGet: () => ipcRenderer.invoke('assistant-get'),
  assistantAction: (action, arg) => ipcRenderer.invoke('assistant-action', action, arg),
  copyText: (t) => ipcRenderer.send('copy-text', t),
  saveText: (title, t) => ipcRenderer.invoke('save-text', title, t),
  logError: (msg) => ipcRenderer.send('log-error', String(msg).slice(0, 2000)),
  desktopIcons: () => ipcRenderer.invoke('desktop-icons'),
  setHeight: (h) => ipcRenderer.send('set-height', h),
  getPrefs: () => ipcRenderer.invoke('get-prefs'),
  prefAction: (a, arg) => ipcRenderer.invoke('pref-action', a, arg),
  on: (channel, fn) => {
    if (['command', 'power', 'config', 'notify', 'update', 'reminder', 'assistant-changed'].includes(channel)) ipcRenderer.on(channel, (_e, data) => fn(data));
  }
});
