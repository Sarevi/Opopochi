# Opopochi — App de escritorio de preparación de oposiciones

Opopochi es la versión **de escritorio** de la aplicación de generación de exámenes
para oposiciones (TCAE). En lugar de abrirse como una página web en un navegador,
se ejecuta como un **programa nativo** en tu ordenador (Windows, macOS o Linux)
gracias a [Electron](https://www.electronjs.org/).

Internamente sigue usando el mismo motor que la versión web (servidor Express +
base de datos SQLite + IA de Claude), pero todo queda empaquetado en una sola
aplicación que abres con doble clic. No hay que iniciar sesión ni gestionar
usuarios: al ser una app local, entras directamente.

---

## Requisitos

- [Node.js 18 o superior](https://nodejs.org/) (solo para instalar y compilar).
- Una **API key de Claude (Anthropic)**. Consíguela gratis en
  <https://console.anthropic.com/settings/keys>. La app te la pedirá la primera
  vez que la abras y la guardará para las siguientes.

---

## Cómo ejecutarla (desarrollo)

```bash
# 1. Instalar dependencias (compila los módulos nativos para Electron)
npm install

# 2. Abrir la aplicación de escritorio
npm start
```

La primera vez, la app te pedirá tu API key de Claude. A partir de ahí se abre
directamente en su propia ventana.

> Los datos (base de datos, sesiones y documentos) se guardan en la carpeta de
> datos del usuario de tu sistema operativo, no dentro del código, para que
> puedas actualizar la app sin perder tu progreso.

---

## Cómo crear un instalable (.exe / .dmg / .AppImage)

Para generar un instalador que puedas distribuir y abrir con doble clic sin
necesidad de Node.js:

```bash
# Instalador para tu sistema actual
npm run dist

# O para un sistema concreto:
npm run dist:win     # Windows (.exe con instalador NSIS)
npm run dist:mac     # macOS (.dmg)
npm run dist:linux   # Linux (.AppImage)
```

Los archivos resultantes aparecen en la carpeta `dist/`.

> Nota: para compilar el instalador de un sistema concreto normalmente hay que
> ejecutar el comando en ese mismo sistema (los `.exe` en Windows, los `.dmg` en
> macOS, etc.).

---

## Documentos (temas)

La app incluye varios temas de ejemplo en formato `.txt`. Puedes añadir los
tuyos desde el menú **Archivo → Abrir carpeta de documentos** y copiando ahí tus
archivos `.txt` o `.pdf`. Los temas se detectan automáticamente.

---

## ¿Cómo se relaciona con la versión web?

Este proyecto reutiliza el mismo `server.js`, `database.js` y la interfaz de
`public/` de la versión web. Los únicos cambios para el escritorio son:

- `main.js`, `preload.js`, `setup.html`: capa de Electron que arranca el
  servidor interno y muestra la interfaz en una ventana nativa.
- Un **modo escritorio** (`DESKTOP_MODE`) en el servidor que elimina el registro
  y el login: la app entra siempre como un usuario local único.
- Las rutas de datos (base de datos, sesiones, documentos) son configurables
  para guardarse en una carpeta escribible del usuario.

---

## Solución de problemas

- **"Error al iniciar / módulo nativo"**: ejecuta `npm run rebuild` para
  recompilar `better-sqlite3` y `bcrypt` para tu versión de Electron.
- **Quiero cambiar la API key**: menú **Archivo → Cambiar API key de Claude…**.
