// Exposes a minimal, safe API to the web app (used for the native PDF export).
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('desktop', {
  isDesktop: true,
  exportPdf: () => ipcRenderer.invoke('export-pdf'),
});
