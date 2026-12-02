import { app, BrowserWindow, ipcMain } from 'electron';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged;

/**
 * @returns {BrowserWindow}
 */
function createWindow() {
    const win = new BrowserWindow({
        width: 1280,
        height: 800,
        minWidth: 960,
        minHeight: 600,
        frame: false,
        titleBarStyle: 'hidden',
        backgroundColor: '#0f0f0f',
        webPreferences: {
            preload: join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false,
        },
        show: false,
    });

    if (isDev) {
        win.loadURL('http://localhost:5173');
    } else {
        win.loadFile(join(__dirname, '../dist/index.html'));
    }

    win.once('ready-to-show', () => win.show());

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
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
});
