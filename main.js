// ========================
// PROCESO PRINCIPAL DE ELECTRON - main.js
// ========================
// Convierte la aplicación web de oposiciones en una app de escritorio.
// Arranca el servidor Express interno (server.js) y muestra la interfaz
// en una ventana nativa, sin necesidad de abrir un navegador.

const { app, BrowserWindow, dialog, Menu, shell, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');
const net = require('net');
const http = require('http');
const { spawn } = require('child_process');

// ------------------------
// Rutas de datos del usuario (escribibles)
// ------------------------
// En una app empaquetada, el código va en una carpeta de solo lectura. Los
// datos que cambian (base de datos, sesiones, documentos) deben ir a una
// carpeta de datos del usuario del sistema operativo.
const DATA_DIR = app.getPath('userData');
const DOCUMENTS_DIR = path.join(DATA_DIR, 'documents');
const PROMPTS_DIR = path.join(DATA_DIR, 'prompts');
const CONFIG_PATH = path.join(DATA_DIR, 'config.json');

// Carpetas incluidas en la app (solo lectura) que se copian a la carpeta de
// datos del usuario en la primera ejecución (documentos/temas y prompts).
const SEED_DOCUMENTS_DIR = path.join(__dirname, 'documents');
const SEED_PROMPTS_DIR = path.join(__dirname, 'prompts');

let mainWindow = null;
let serverPort = null;
let serverProcess = null;

// ------------------------
// Configuración persistente (guarda la API key de Claude)
// ------------------------
function loadConfig() {
  try {
    if (fs.existsSync(CONFIG_PATH)) {
      return JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
    }
  } catch (e) {
    console.error('No se pudo leer config.json:', e);
  }
  return {};
}

function saveConfig(config) {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 2), 'utf8');
  } catch (e) {
    console.error('No se pudo guardar config.json:', e);
  }
}

// ------------------------
// Preparar carpetas y copiar documentos incluidos en la primera ejecución
// ------------------------
function seedFolder(seedDir, destDir) {
  try {
    if (!fs.existsSync(seedDir)) return;
    for (const file of fs.readdirSync(seedDir)) {
      const dest = path.join(destDir, file);
      if (!fs.existsSync(dest)) {
        fs.copyFileSync(path.join(seedDir, file), dest);
      }
    }
  } catch (e) {
    console.error('No se pudo copiar la carpeta incluida ' + seedDir + ':', e);
  }
}

function ensureDataDirs() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(DOCUMENTS_DIR, { recursive: true });
  fs.mkdirSync(PROMPTS_DIR, { recursive: true });

  // Copia inicial (no sobrescribe: respeta lo que el usuario ya haya editado)
  seedFolder(SEED_DOCUMENTS_DIR, DOCUMENTS_DIR);
  seedFolder(SEED_PROMPTS_DIR, PROMPTS_DIR);
}

// ------------------------
// Buscar un puerto libre para el servidor interno
// ------------------------
function findFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const p = srv.address().port;
      srv.close(() => resolve(p));
    });
  });
}

// ------------------------
// Esperar a que el servidor Express esté escuchando
// ------------------------
function waitForServer(port, timeoutMs = 30000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const attempt = () => {
      const req = http.get({ host: '127.0.0.1', port, path: '/', timeout: 2000 }, (res) => {
        res.destroy();
        resolve();
      });
      req.on('error', retry);
      req.on('timeout', () => { req.destroy(); retry(); });
    };
    const retry = () => {
      if (Date.now() - start > timeoutMs) {
        return reject(new Error('El servidor interno no arrancó a tiempo.'));
      }
      setTimeout(attempt, 300);
    };
    attempt();
  });
}

// ------------------------
// Pedir la API key de Claude en la primera ejecución
// ------------------------
function askForApiKey() {
  return new Promise((resolve) => {
    const win = new BrowserWindow({
      width: 560,
      height: 460,
      resizable: false,
      title: 'Configuración inicial',
      webPreferences: {
        preload: path.join(__dirname, 'preload.js'),
        contextIsolation: true,
        nodeIntegration: false
      }
    });
    win.setMenuBarVisibility(false);
    win.loadFile(path.join(__dirname, 'setup.html'));

    const handler = (event, apiKey) => {
      ipcMain.removeListener('setup:save-key', handler);
      resolve(apiKey);
      if (!win.isDestroyed()) win.close();
    };
    ipcMain.on('setup:save-key', handler);

    win.on('closed', () => {
      ipcMain.removeListener('setup:save-key', handler);
      resolve(null);
    });
  });
}

// ------------------------
// Arrancar el servidor Express interno
// ------------------------
// El servidor se lanza como PROCESO HIJO con el Node del sistema (no dentro de
// Electron). Así los módulos nativos (better-sqlite3) usan los binarios ya
// preparados para Node y NO hace falta recompilar nada para Electron.
async function startInternalServer(apiKey) {
  serverPort = await findFreePort();

  const env = Object.assign({}, process.env, {
    ANTHROPIC_API_KEY: apiKey,
    DESKTOP_MODE: '1',
    PORT: String(serverPort),
    NODE_ENV: 'development', // cookies sobre http://localhost (no HTTPS)
    SESSION_SECRET: process.env.SESSION_SECRET || 'opopochi-desktop-local-secret',
    ADMIN_PASSWORD: process.env.ADMIN_PASSWORD || 'opopochi-admin-local',
    OPO_DATA_DIR: DATA_DIR,
    OPO_DB_PATH: path.join(DATA_DIR, 'oposiciones.db'),
    OPO_DOCUMENTS_DIR: DOCUMENTS_DIR,
    OPO_PROMPTS_DIR: PROMPTS_DIR
  });

  const serverPath = path.join(__dirname, 'server.js');

  // shell:true → cmd/sh resuelve "node" desde el PATH (encuentra node.exe en
  // Windows). Se entrecomilla la ruta por si contiene espacios.
  serverProcess = spawn(`node "${serverPath}"`, {
    cwd: __dirname,
    env,
    shell: true,
    windowsHide: true,
    stdio: ['ignore', 'pipe', 'pipe']
  });

  serverProcess.stdout.on('data', (d) => console.log('[server]', d.toString().trim()));
  serverProcess.stderr.on('data', (d) => console.error('[server]', d.toString().trim()));

  serverProcess.on('error', (err) => {
    dialog.showErrorBox(
      'No se pudo iniciar el servidor',
      'No se encontró "node" en el sistema o no se pudo ejecutar el servidor.\n\n' +
      'Asegúrate de tener instalado Node.js (https://nodejs.org) y vuelve a abrir la app.\n\n' +
      'Detalle técnico: ' + err.message
    );
  });

  await waitForServer(serverPort);
}

function stopInternalServer() {
  if (serverProcess && !serverProcess.killed) {
    try { serverProcess.kill(); } catch (e) {}
    serverProcess = null;
  }
}

// ------------------------
// Crear la ventana principal de la app
// ------------------------
function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 900,
    minHeight: 600,
    title: 'Opopochi — Preparación de oposiciones',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  mainWindow.loadURL(`http://127.0.0.1:${serverPort}/`);

  // Abrir enlaces externos en el navegador del sistema, no dentro de la app
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http://127.0.0.1') || url.startsWith('http://localhost')) {
      return { action: 'allow' };
    }
    shell.openExternal(url);
    return { action: 'deny' };
  });

  mainWindow.on('closed', () => { mainWindow = null; });
}

// ------------------------
// Menú de la aplicación
// ------------------------
function buildMenu() {
  const template = [
    {
      label: 'Archivo',
      submenu: [
        {
          label: 'Abrir carpeta de temas (documentos)',
          click: () => shell.openPath(DOCUMENTS_DIR)
        },
        {
          label: 'Abrir carpeta de prompts',
          click: () => shell.openPath(PROMPTS_DIR)
        },
        {
          label: 'Recargar temas y prompts (reiniciar)',
          click: () => { app.relaunch(); app.exit(0); }
        },
        { type: 'separator' },
        {
          label: 'Cambiar API key de Claude…',
          click: async () => {
            const key = await askForApiKey();
            if (key) {
              const config = loadConfig();
              config.apiKey = key;
              saveConfig(config);
              dialog.showMessageBox({
                type: 'info',
                message: 'API key actualizada',
                detail: 'Reinicia la aplicación para aplicar el cambio.'
              });
            }
          }
        },
        { type: 'separator' },
        { role: 'quit', label: 'Salir' }
      ]
    },
    {
      label: 'Ver',
      submenu: [
        { role: 'reload', label: 'Recargar' },
        { role: 'toggleDevTools', label: 'Herramientas de desarrollo' },
        { type: 'separator' },
        { role: 'resetZoom', label: 'Zoom normal' },
        { role: 'zoomIn', label: 'Acercar' },
        { role: 'zoomOut', label: 'Alejar' },
        { type: 'separator' },
        { role: 'togglefullscreen', label: 'Pantalla completa' }
      ]
    },
    {
      label: 'Ayuda',
      submenu: [
        {
          label: 'Administración (avanzado)',
          click: () => {
            if (mainWindow) mainWindow.loadURL(`http://127.0.0.1:${serverPort}/admin.html`);
          }
        },
        {
          label: 'Volver a la aplicación',
          click: () => {
            if (mainWindow) mainWindow.loadURL(`http://127.0.0.1:${serverPort}/`);
          }
        }
      ]
    }
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

// ------------------------
// Ciclo de vida de la aplicación
// ------------------------
async function bootstrap() {
  ensureDataDirs();

  // Obtener API key: de la config guardada o del entorno
  const config = loadConfig();
  let apiKey = config.apiKey || process.env.ANTHROPIC_API_KEY;

  if (!apiKey) {
    apiKey = await askForApiKey();
    if (!apiKey) {
      dialog.showErrorBox(
        'Falta la API key',
        'La aplicación necesita una API key de Claude (Anthropic) para funcionar.\n\n' +
        'Consíguela en https://console.anthropic.com/settings/keys y vuelve a abrir la app.'
      );
      app.quit();
      return;
    }
    config.apiKey = apiKey;
    saveConfig(config);
  }

  try {
    await startInternalServer(apiKey);
  } catch (e) {
    dialog.showErrorBox('Error al iniciar', 'No se pudo arrancar el servidor interno.\n\n' + e.message);
    app.quit();
    return;
  }

  buildMenu();
  createMainWindow();
}

app.whenReady().then(bootstrap);

app.on('window-all-closed', () => {
  // En macOS es habitual mantener la app abierta hasta Cmd+Q
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0 && serverPort) createMainWindow();
});

// Cerrar el servidor interno al salir de la aplicación
app.on('before-quit', stopInternalServer);
app.on('will-quit', stopInternalServer);
process.on('exit', stopInternalServer);
