const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('electronAPI', {
  fetchCookie: () => ipcRenderer.invoke('fetch-cookie'),
  switchAccount: (data) => ipcRenderer.invoke('switch-account', data),
  checkConnection: () => ipcRenderer.invoke('check-connection'),
  getCookie: () => ipcRenderer.invoke('get-cookie'),
  getCookieScript: () => ipcRenderer.invoke('get-cookie-script'),
  toggleDevTools: () => ipcRenderer.invoke('toggle-devtools'),
  pasteCookie: () => ipcRenderer.invoke('paste-cookie'),
  onDebugLog: (callback) => ipcRenderer.on('debug-log', (event, data) => callback(data))
})
