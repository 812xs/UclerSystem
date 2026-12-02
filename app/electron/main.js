import { app, BrowserWindow, ipcMain } from 'electron';
import { autoUpdater } from 'electron-updater';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { networkInterfaces } from 'os';
import { randomUUID } from 'crypto';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged;

autoUpdater.autoDownload = false;
autoUpdater.autoInstallOnAppQuit = true;
autoUpdater.logger = null;

const DEVICE_UUID = randomUUID();

/**
 * @returns {string}
 */
function getLocalIP() {
    const nets = networkInterfaces();
    for (const name of Object.keys(nets)) {
        for (const net of nets[name]) {
            if (net.family === 'IPv4' && !net.internal) {
                return net.address;
            }
        }
    }
    return '127.0.0.1';
}

/**
 * @returns {BrowserWindow}
 */
function createWindow() {
    const win = new BrowserWindow({
        width: 1280,
        height: 700,
        minWidth: 960,
        minHeight: 600,
        frame: false,
        titleBarStyle: 'hidden',
        backgroundColor: '#0f0f0f',
        webPreferences: {
            preload: isDev
                ? join(__dirname, 'preload.js')
                : join(app.getAppPath(), 'dist-electron', 'electron', 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false,
        },
        show: false,
    });

    if (isDev) {
        win.loadURL('http://localhost:5173');
    } else {
        const appRoot = app.getAppPath();
        win.loadFile(join(appRoot, 'dist', 'index.html'));
    }

    win.once('ready-to-show', () => {
        win.show();
        if (!isDev) {
            setTimeout(() => {
                autoUpdater.checkForUpdates().catch(() => {});
            }, 3000);
        }
    });

    return win;
}

app.whenReady().then(() => {
    const win = createWindow();

    ipcMain.on('window:minimize', () => win.minimize());
    ipcMain.on('window:maximize', () => {
        if (win.isMaximized()) win.unmaximize();
        else win.maximize();
    });
    ipcMain.on('window:close', () => win.close());

    ipcMain.handle('window:isMaximized', () => win.isMaximized());

    win.on('maximize', () => win.webContents.send('window:maximized', true));
    win.on('unmaximize', () => win.webContents.send('window:maximized', false));

    ipcMain.handle('device:getToken', () => {
        const ip = getLocalIP();
        return `DEVICE:Windows:${ip}:${DEVICE_UUID}`;
    });

    ipcMain.handle('device:getInfo', () => ({
        platform: 'Windows',
        ip: getLocalIP(),
        uuid: DEVICE_UUID,
    }));

    ipcMain.on('updater:download', () => {
        autoUpdater.downloadUpdate().catch(() => {
            if (!isDev) {
                win.webContents.send('updater:error', 'İndirme başlatılamadı.');
            }
        });
    });

    ipcMain.on('updater:install', () => {
        autoUpdater.quitAndInstall(false, true);
    });

    ipcMain.handle('updater:checkNow', async () => {
        if (isDev) return null;
        try {
            const result = await autoUpdater.checkForUpdates();
            return result?.updateInfo ?? null;
        } catch {
            return null;
        }
    });

    autoUpdater.on('update-available', (info) => {
        win.webContents.send('updater:available', {
            version: info.version,
            releaseNotes: info.releaseNotes ?? null,
        });
    });

    autoUpdater.on('update-not-available', () => {
        win.webContents.send('updater:notAvailable');
    });

    autoUpdater.on('download-progress', (progress) => {
        win.webContents.send('updater:progress', {
            percent: Math.round(progress.percent),
            transferred: progress.transferred,
            total: progress.total,
        });
    });

    autoUpdater.on('update-downloaded', (info) => {
        win.webContents.send('updater:downloaded', { version: info.version });
    });

    autoUpdater.on('error', (err) => {
        if (!isDev) {
            win.webContents.send('updater:error', 'Güncelleme sırasında bir hata oluştu.');
        }
    });
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
});
