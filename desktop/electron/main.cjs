'use strict';
const { app, BrowserWindow, ipcMain, safeStorage, dialog, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { createShare } = require('./share.cjs');

const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged;
const DEV_URL = 'http://localhost:5173';
let win = null;

// ---- Otomatik güncelleme (GitHub Releases + electron-updater) ----
const sendUpdate = (payload) => { if (win && !win.isDestroyed()) win.webContents.send('update:status', payload); };
function setupUpdater() {
  if (!app.isPackaged) return null;
  const { autoUpdater } = require('electron-updater');
  autoUpdater.autoDownload = false;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.logger = null;
  autoUpdater.on('update-available', (i) => sendUpdate({ state: 'available', version: i.version }));
  autoUpdater.on('update-not-available', () => sendUpdate({ state: 'none' }));
  autoUpdater.on('download-progress', (p) => sendUpdate({ state: 'downloading', percent: Math.round(p.percent || 0) }));
  autoUpdater.on('update-downloaded', (i) => sendUpdate({ state: 'ready', version: i.version }));
  autoUpdater.on('error', (e) => sendUpdate({ state: 'error', message: String((e && e.message) || e).slice(0, 160) }));
  return autoUpdater;
}

const storePath = () => path.join(app.getPath('userData'), 'secure-store.json');

function readStore() {
  try { return JSON.parse(fs.readFileSync(storePath(), 'utf8')); } catch { return {}; }
}
function writeStore(obj) {
  fs.mkdirSync(path.dirname(storePath()), { recursive: true });
  fs.writeFileSync(storePath(), JSON.stringify(obj));
}

function createWindow() {
  win = new BrowserWindow({
    width: 1360, height: 820, minWidth: 1024, minHeight: 640,
    frame: false, backgroundColor: '#F5F9FF', show: false,
    icon: path.join(__dirname, '..', 'build', 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true, nodeIntegration: false, sandbox: true,
    },
  });
  if (isDev && process.env.NODE_ENV === 'development') win.loadURL(DEV_URL);
  else win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));

  win.once('ready-to-show', () => win.show());
  const sendMax = () => win && !win.isDestroyed() && win.webContents.send('window:maximized', win.isMaximized());
  win.on('maximize', sendMax);
  win.on('unmaximize', sendMax);
  // Dış bağlantılar sistem tarayıcısında açılır; uygulama içinde gezinme engellenir.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https:\/\//.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith(DEV_URL) && !url.startsWith('file://')) e.preventDefault();
  });
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) app.quit();
else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.whenReady().then(() => {
    createWindow();
    const updater = setupUpdater();
    const check = () => updater && updater.checkForUpdates().catch(() => {});
    if (updater) { setTimeout(check, 4000); setInterval(check, 30 * 60 * 1000); }
    ipcMain.handle('update:check', () => { check(); return !!updater; });
    ipcMain.handle('update:download', () => { if (updater) updater.downloadUpdate().catch(() => {}); return !!updater; });
    ipcMain.handle('update:install', () => { if (updater) updater.quitAndInstall(false, true); return !!updater; });

    ipcMain.on('window:minimize', () => win && win.minimize());
    ipcMain.on('window:maximize', () => { if (!win) return; win.isMaximized() ? win.unmaximize() : win.maximize(); });
    ipcMain.on('window:close', () => win && win.close());
    ipcMain.handle('window:isMaximized', () => !!win && win.isMaximized());

    ipcMain.handle('device:info', () => ({
      platform: 'Windows',
      hostname: String(os.hostname()).replace(/[^A-Za-z0-9_.-]/g, '-').slice(0, 40) || 'PC',
      version: app.getVersion(),
    }));

    // Gizli veri (cihaz sırrı) işletim sistemi anahtarlığı ile şifrelenir (safeStorage).
    ipcMain.handle('secure:get', (_e, key) => {
      const enc = readStore()[key];
      if (!enc || !safeStorage.isEncryptionAvailable()) return null;
      try { return safeStorage.decryptString(Buffer.from(enc, 'base64')); } catch { return null; }
    });
    ipcMain.handle('secure:set', (_e, key, value) => {
      if (!safeStorage.isEncryptionAvailable()) return false;
      const s = readStore();
      s[key] = safeStorage.encryptString(String(value)).toString('base64');
      writeStore(s);
      return true;
    });
    ipcMain.handle('secure:delete', (_e, key) => {
      const s = readStore(); delete s[key]; writeStore(s); return true;
    });

    // Kaydetme penceresi: PNG (base64) veya metin (CSV)
    ipcMain.handle('file:save', async (_e, { defaultName, base64, text, filters }) => {
      const r = await dialog.showSaveDialog(win, {
        defaultPath: path.join(app.getPath('downloads'), String(defaultName || 'dosya').replace(/[\\/:*?"<>|]/g, '_')),
        filters: Array.isArray(filters) ? filters : undefined,
      });
      if (r.canceled || !r.filePath) return { ok: false };
      if (typeof base64 === 'string') fs.writeFileSync(r.filePath, Buffer.from(base64, 'base64'));
      else fs.writeFileSync(r.filePath, String(text ?? ''), 'utf8');
      return { ok: true, path: r.filePath };
    });

    // Ortak alan (teknik resimler)
    const share = createShare({
      dir: app.getPath('userData'),
      notify: (s) => { if (win && !win.isDestroyed()) win.webContents.send('share:status', s); },
    });
    share.start(); // uygulama açılır açılmaz arka planda okunmaya başlar
    app.on('before-quit', () => share.close());
    ipcMain.handle('share:status', () => share.status());
    ipcMain.handle('share:rescan', () => share.rescan());
    ipcMain.handle('share:search', (_e, q) => share.search(String(q || '').slice(0, 300)));
    ipcMain.handle('share:read', (_e, rel) => share.read(rel));
    ipcMain.handle('share:chooseRoot', async () => {
      const r = await dialog.showOpenDialog(win, { properties: ['openDirectory'], title: 'Teknik resim klasörünü seçin' });
      return r.canceled || !r.filePaths[0] ? share.status() : share.setRoot(r.filePaths[0]);
    });

    app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
  });
  app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
}
