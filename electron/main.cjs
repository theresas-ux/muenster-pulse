// Münster Pulse desktop app (Electron). Loads the same React build as the website, from disk, fully offline.
const { app, BrowserWindow, Menu, dialog, shell, ipcMain } = require('electron');
const path = require('node:path');
const fs = require('node:fs');

const INDEX = path.join(__dirname, '..', 'dist-desktop', 'index.html');
let win;

function go(route) {
  win?.webContents.executeJavaScript(`location.hash = ${JSON.stringify('#' + route)}`);
}

async function exportPdf() {
  if (!win) return { ok: false };
  const { canceled, filePath } = await dialog.showSaveDialog(win, {
    title: 'Export report as PDF',
    defaultPath: path.join(app.getPath('documents'), `Muenster-Pulse-report-${new Date().toISOString().slice(0, 10)}.pdf`),
    filters: [{ name: 'PDF', extensions: ['pdf'] }],
  });
  if (canceled || !filePath) return { ok: false, canceled: true };
  const pdf = await win.webContents.printToPDF({ pageSize: 'A4', printBackground: true, margins: { marginType: 'default' } });
  fs.writeFileSync(filePath, pdf);
  shell.showItemInFolder(filePath);
  return { ok: true, filePath };
}

function buildMenu() {
  const nav = [
    ['Start page', '/'], ['Overview', '/overview'], ['Channels', '/channels'], ['Insights', '/insights'], ['Compare', '/compare'],
    ['Forecast', '/forecast'], ['Recommendations', '/recommendations'], ['Report', '/report'], ['Data sources & methodology', '/methodology'],
  ];
  return Menu.buildFromTemplate([
    { label: 'File', submenu: [
      { label: 'Export current page as PDF…', accelerator: 'CmdOrCtrl+P', click: exportPdf },
      { type: 'separator' },
      { role: 'quit', label: 'Exit' },
    ] },
    { label: 'Go to', submenu: nav.map(([label, route], i) => ({ label, accelerator: i < 9 ? `CmdOrCtrl+${i + 1}` : undefined, click: () => go(route) })) },
    { label: 'View', submenu: [
      { role: 'reload' }, { type: 'separator' },
      { role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' }, { type: 'separator' },
      { role: 'togglefullscreen' },
      ...(app.isPackaged ? [] : [{ role: 'toggleDevTools' }]),
    ] },
    { label: 'Help', submenu: [
      { label: 'About Münster Pulse', click: () => dialog.showMessageBox(win, {
        type: 'info', title: 'About Münster Pulse',
        message: `Münster Pulse ${app.getVersion()}`,
        detail: 'Demo dashboard: pedestrian footfall on Ludgeristraße (real data) compared with Google Trends, weather (real) and simulated media mentions.\n\nWorks fully offline. Header photo: Prinzipalmarkt, Dietmar Rabich, Wikimedia Commons, CC BY-SA 4.0.',
      }) },
    ] },
  ]);
}

function createWindow() {
  win = new BrowserWindow({
    width: 1440, height: 900, minWidth: 900, minHeight: 600,
    title: 'Münster Pulse', backgroundColor: '#FDFDFD', show: false,
    icon: path.join(__dirname, '..', 'build', 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  win.once('ready-to-show', () => win.show());
  // links to external sites (photo credit, OpenStreetMap) open in the default browser
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('file:')) { e.preventDefault(); if (/^https?:/.test(url)) shell.openExternal(url); } });
  win.loadFile(INDEX);
}

ipcMain.handle('export-pdf', exportPdf);

app.whenReady().then(() => {
  Menu.setApplicationMenu(buildMenu());
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
