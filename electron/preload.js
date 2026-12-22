const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
    readData: () => ipcRenderer.invoke('data:read'),
    writeData: (db) => ipcRenderer.invoke('data:write', db),
    dataPath: () => ipcRenderer.invoke('data:path'),
    platform: process.platform
});
