'use strict';
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  window: {
    minimize: () => ipcRenderer.send('window:minimize'),
    maximize: () => ipcRenderer.send('window:maximize'),
    close: () => ipcRenderer.send('window:close'),
    isMaximized: () => ipcRenderer.invoke('window:isMaximized'),
    onMaximizeChange: (cb) => {
      const h = (_e, v) => cb(v);
      ipcRenderer.on('window:maximized', h);
      return () => ipcRenderer.removeListener('window:maximized', h);
    },
  },
  device: { info: () => ipcRenderer.invoke('device:info') },
  secure: {
    get: (k) => ipcRenderer.invoke('secure:get', k),
    set: (k, v) => ipcRenderer.invoke('secure:set', k, v),
    delete: (k) => ipcRenderer.invoke('secure:delete', k),
  },
  updater: {
    check: () => ipcRenderer.invoke('update:check'),
    download: () => ipcRenderer.invoke('update:download'),
    install: () => ipcRenderer.invoke('update:install'),
    onStatus: (cb) => {
      const h = (_e, v) => cb(v);
      ipcRenderer.on('update:status', h);
      return () => ipcRenderer.removeListener('update:status', h);
    },
  },
  saveFile: (opts) => ipcRenderer.invoke('file:save', opts),
  share: {
    status: () => ipcRenderer.invoke('share:status'),
    rescan: () => ipcRenderer.invoke('share:rescan'),
    search: (q) => ipcRenderer.invoke('share:search', q),
    read: (rel) => ipcRenderer.invoke('share:read', rel),
    chooseRoot: () => ipcRenderer.invoke('share:chooseRoot'),
    onStatus: (cb) => {
      const h = (_e, v) => cb(v);
      ipcRenderer.on('share:status', h);
      return () => ipcRenderer.removeListener('share:status', h);
    },
  },
});
