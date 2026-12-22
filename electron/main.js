const { app, BrowserWindow, ipcMain, shell } = require('electron');
const path = require('path');
const fs = require('fs');

// -------------------------------------------------------------------
// Linux: в некоторых дистрибутивах (Ubuntu 24.04+) включён AppArmor,
// который блокирует sandbox Electron. Для внутреннего офлайн-приложения
// это не критично — отключаем, чтобы приложение просто запускалось.
// -------------------------------------------------------------------
if (process.platform === 'linux') {
    app.commandLine.appendSwitch('no-sandbox');
    app.commandLine.appendSwitch('disable-gpu-sandbox');
}

// -------------------------------------------------------------------
// Поиск общего data/data.json
// Порядок:
//   1) режим разработки (npm start)
//   2) рядом с AppImage / portable exe (там лежит папка data/)
//   3) вверх по дереву от исполняемого файла
//   4) resources (внутри сборки)
//   5) userData (запасной вариант)
// -------------------------------------------------------------------
function findDataFile() {
    const candidates = [];

    if (!app.isPackaged) {
        candidates.push(path.join(__dirname, '..', 'data', 'data.json'));
    }

    // Linux AppImage: process.execPath указывает внутрь смонтированного образа,
    // а реальная папка с файлом — рядом с .AppImage
    if (process.env.APPIMAGE) {
        let dir = path.dirname(process.env.APPIMAGE);
        for (let i = 0; i < 6; i++) {
            candidates.push(path.join(dir, 'data', 'data.json'));
            const parent = path.dirname(dir);
            if (parent === dir) break;
            dir = parent;
        }
    }

    // Windows portable (electron-builder)
    if (process.env.PORTABLE_EXECUTABLE_DIR) {
        let dir = process.env.PORTABLE_EXECUTABLE_DIR;
        for (let i = 0; i < 6; i++) {
            candidates.push(path.join(dir, 'data', 'data.json'));
            const parent = path.dirname(dir);
            if (parent === dir) break;
            dir = parent;
        }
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
