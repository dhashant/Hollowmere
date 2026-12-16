const { app, BrowserWindow, dialog } = require('electron');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

app.setName('Hollowmere');

let mainWindow;

app.whenReady().then(() => {
  const index = path.join(__dirname, '..', 'dist', 'index.html');
  const origin = pathToFileURL(index).href;
  const window = new BrowserWindow({
    width: 1280,
    height: 720,
    minWidth: 844,
    minHeight: 390,
    backgroundColor: '#1e2a24',
    autoHideMenuBar: true,
    webPreferences: { nodeIntegration: false, contextIsolation: true, sandbox: true },
  });
  mainWindow = window;
  window.on('closed', () => { mainWindow = null; });
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  window.webContents.on('will-navigate', (event, url) => {
    if (url !== origin) event.preventDefault();
  });
  window.loadFile(index).catch((err) => {
    console.error('Could not open Hollowmere', err);
    dialog.showErrorBox('Hollowmere could not start', 'The game files could not be opened. Please reinstall Hollowmere.');
    app.quit();
  });
}).catch((err) => {
  console.error('Hollowmere could not start', err);
  dialog.showErrorBox('Hollowmere could not start', 'The application could not start. Please reinstall Hollowmere.');
  app.quit();
});

app.on('window-all-closed', () => app.quit());
