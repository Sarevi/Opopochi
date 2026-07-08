// Preload seguro para la pantalla de configuración inicial (setup.html).
// Expone únicamente una función para enviar la API key al proceso principal.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('opopochi', {
  saveApiKey: (apiKey) => ipcRenderer.send('setup:save-key', apiKey)
});
