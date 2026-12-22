const { app, BrowserWindow, ipcMain, shell } = require('electron');
const path = require('path');
const fs = require('fs');

// -------------------------------------------------------------------
// Поиск общего data/data.json
// Порядок: режим разработки -> папка рядом с исполняемым файлом (вверх по дереву)
//          -> resources -> userData (запасной вариант)
// -------------------------------------------------------------------
function findDataFile() {
    const candidates = [];

    if (!app.isPackaged) {
        candidates.push(path.join(__dirname, '..', 'data', 'data.json'));
    }

    // идём вверх от exe: .../mac/App.app/Contents/MacOS/App -> .../mac -> .../release
    let dir = path.dirname(process.execPath);
    for (let i = 0; i < 8; i++) {
        candidates.push(path.join(dir, 'data', 'data.json'));
        const parent = path.dirname(dir);
        if (parent === dir) break;
        dir = parent;
    }

    if (process.resourcesPath) {
        candidates.push(path.join(process.resourcesPath, 'data', 'data.json'));
    }

    for (const c of candidates) {
        if (fs.existsSync(c)) return c;
    }

    // запасной вариант — профиль пользователя
    const fallbackDir = app.getPath('userData');
    const fallback = path.join(fallbackDir, 'data.json');
    if (!fs.existsSync(fallback)) {
        const bundled = path.join(process.resourcesPath || __dirname, 'data', 'data.json');
        try {
            fs.mkdirSync(fallbackDir, { recursive: true });
            if (fs.existsSync(bundled)) {
                fs.copyFileSync(bundled, fallback);
            } else {
                fs.writeFileSync(fallback, JSON.stringify({ version: 1, years: {} }, null, 2));
            }
        } catch (e) {
            console.error('Не удалось создать data.json:', e);
        }
    }
    return fallback;
}

let dataFile = null;

ipcMain.handle('data:read', async () => {
    if (!dataFile) dataFile = findDataFile();
    try {
        const raw = fs.readFileSync(dataFile, 'utf-8');
        return JSON.parse(raw);
    } catch (e) {
        console.error('Ошибка чтения data.json:', e);
        return { version: 1, years: {} };
    }
});

ipcMain.handle('data:write', async (_e, db) => {
    if (!dataFile) dataFile = findDataFile();
    const dir = path.dirname(dataFile);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(dataFile, JSON.stringify(db, null, 2), 'utf-8');
    return true;
});

ipcMain.handle('data:path', async () => {
    if (!dataFile) dataFile = findDataFile();
    return dataFile;
});

function createWindow() {
    const win = new BrowserWindow({
        width: 1280,
        height: 900,
        minWidth: 900,
        minHeight: 600,
        backgroundColor: '#f0e6f2',
        title: 'Тепловая карта',
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false
        }
    });

    win.setMenuBarVisibility(false);
    win.loadFile(path.join(__dirname, '..', 'index.html'));

    // внешние ссылки — в системный браузер
    win.webContents.setWindowOpenHandler(({ url }) => {
        shell.openExternal(url);
        return { action: 'deny' };
    });
}

app.whenReady().then(() => {
    dataFile = findDataFile();
    createWindow();

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
});
