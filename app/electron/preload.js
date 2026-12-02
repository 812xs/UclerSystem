import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('electronAPI', {
    minimize: () => ipcRenderer.send('window:minimize'),
    maximize: () => ipcRenderer.send('window:maximize'),
    close: () => ipcRenderer.send('window:close'),
    isMaximized: () => ipcRenderer.invoke('window:isMaximized'),
    onMaximizedChange: (callback) => {
        const handler = (_event, value) => callback(value);
        ipcRenderer.on('window:maximized', handler);
        return () => ipcRenderer.removeListener('window:maximized', handler);
    },

    device: {
        getToken: () => ipcRenderer.invoke('device:getToken'),
        getInfo: () => ipcRenderer.invoke('device:getInfo'),
    },

    updater: {
        checkNow: () => ipcRenderer.invoke('updater:checkNow'),
        download: () => ipcRenderer.send('updater:download'),
        install: () => ipcRenderer.send('updater:install'),
        onAvailable: (callback) => {
            const handler = (_event, info) => callback(info);
            ipcRenderer.on('updater:available', handler);
            return () => ipcRenderer.removeListener('updater:available', handler);
        },
        onNotAvailable: (callback) => {
            const handler = () => callback();
            ipcRenderer.on('updater:notAvailable', handler);
            return () => ipcRenderer.removeListener('updater:notAvailable', handler);
        },
        onProgress: (callback) => {
            const handler = (_event, progress) => callback(progress);
            ipcRenderer.on('updater:progress', handler);
            return () => ipcRenderer.removeListener('updater:progress', handler);
        },
        onDownloaded: (callback) => {
            const handler = (_event, info) => callback(info);
            ipcRenderer.on('updater:downloaded', handler);
            return () => ipcRenderer.removeListener('updater:downloaded', handler);
        },
        onError: (callback) => {
            const handler = (_event, message) => callback(message);
            ipcRenderer.on('updater:error', handler);
            return () => ipcRenderer.removeListener('updater:error', handler);
        },
    },
});