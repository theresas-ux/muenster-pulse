// Smoke test for the desktop build: opens every page offline in a hidden Electron window,
// collects console errors and saves screenshots. Run: npx electron scripts/desktop-smoke-test.cjs <outDir>
const { app, BrowserWindow, session } = require('electron');
const path = require('node:path');
const fs = require('node:fs');

const OUT = process.argv[2] || path.join(__dirname, '..', 'release', 'smoke');
const ROUTES = ['/', '/overview', '/channels', '/channels/instagram', '/channels/trends', '/insights', '/compare', '/forecast', '/recommendations', '/report', '/methodology'];

app.whenReady().then(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  session.defaultSession.enableNetworkEmulation({ offline: true });
  const win = new BrowserWindow({ width: 1440, height: 900, show: false,
    webPreferences: { preload: path.join(__dirname, '..', 'electron', 'preload.cjs'), contextIsolation: true, sandbox: true } });
  const errors = [];
  win.webContents.on('console-message', (_e, level, msg) => { if (level >= 3) errors.push(msg); });
  win.webContents.on('did-fail-load', (_e, code, desc, url) => errors.push(`load failed ${code} ${desc} ${url}`));
  await win.loadFile(path.join(__dirname, '..', 'dist-desktop', 'index.html'));
  const results = [];
  for (const r of ROUTES) {
    await win.webContents.executeJavaScript(`location.hash = ${JSON.stringify('#' + r)}`);
    await new Promise((res) => setTimeout(res, 2500));
    const info = await win.webContents.executeJavaScript(`({
      h1: document.querySelector('h1')?.innerText.slice(0, 60),
      charts: document.querySelectorAll('svg.recharts-surface').length,
      text: document.body.innerText.length,
      photo: getComputedStyle(document.querySelector('.hero-photo')).backgroundImage.includes('prinzipalmarkt'),
      offlineMap: !!document.querySelector('[aria-label^="Map: counting point"]'),
      desktopApi: !!window.desktop?.isDesktop,
    })`);
    results.push({ route: r, ...info });
    const img = await win.webContents.capturePage();
    fs.writeFileSync(path.join(OUT, (r === '/' ? 'start' : r.slice(1).replace(/\//g, '-')) + '.png'), img.toPNG());
  }
  // photo actually loaded?
  const photoOk = await win.webContents.executeJavaScript(`new Promise((r) => { const i = new Image(); i.onload = () => r(i.naturalWidth); i.onerror = () => r(0); i.src = './prinzipalmarkt.jpg'; })`);
  console.log(JSON.stringify({ results, photoWidth: photoOk, errors: [...new Set(errors)].slice(0, 10) }, null, 1));
  app.quit();
});
