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

- [Node.js 18 o superior](https://nodejs.org/) (solo para instalar y ejecutar).
- Una **API key de Claude (Anthropic)**. Consíguela gratis en
  <https://console.anthropic.com/settings/keys>. La app te la pedirá la primera
  vez que la abras y la guardará para las siguientes.

> No necesitas Python ni compiladores de C++: la base de datos usa un motor
> SQLite en WebAssembly que viene incluido en el paquete, así que `npm install`
> no compila nada.

---

## Cómo ejecutarla (desarrollo)

```bash
# 1. Instalar dependencias (no requiere compilar nada)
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

## Temas (contenido de estudio)

Los temas se detectan **automáticamente** a partir de los archivos que haya en
la carpeta de temas: cada `.txt` o `.pdf` se convierte en un tema.

- **Añadir un tema:** menú **Archivo → Abrir carpeta de temas (documentos)**,
  copia ahí tu archivo (p. ej. `Tema 1 - Anatomia.txt`) y reinicia la app.
- **Quitar un tema:** borra su archivo de esa carpeta y reinicia.
- **Recargar sin cerrar a mano:** menú **Archivo → Recargar temas y prompts**.

El nombre del archivo se usa como título del tema. Si quieres títulos
personalizados, crea un `temas.json` en esa carpeta (hay un `temas.json.ejemplo`
que puedes copiar). Todo esto está explicado en el `LEEME.md` de la carpeta.

> Formatos: `.txt` (recomendado) y `.pdf` (mejor si es PDF de texto, no una
> imagen escaneada).

## Prompts (cómo se generan las preguntas)

Las instrucciones que recibe la IA para crear las preguntas están en archivos
de texto editables, dentro de la carpeta de prompts (menú **Archivo → Abrir
carpeta de prompts**):

- `simple.txt` — preguntas fáciles (60%)
- `media.txt` — dificultad media (30%)
- `elaborada.txt` — preguntas difíciles (10%)

Puedes reescribirlos con el Bloc de notas y reiniciar la app. **Conserva los
marcadores** `{{CHUNK_1}}`, `{{CHUNK_2}}`, `{{DIVERSITY_ANGLE}}` y
`{{RECENT_QUESTIONS}}`, y la línea final del formato JSON. Todo está detallado
en el `LEEME.md` de esa carpeta.

> Los temas y los prompts se guardan en tu carpeta de datos de usuario, así que
> tus cambios no se pierden al actualizar la aplicación.

---

## ¿Cómo se relaciona con la versión web?

Este proyecto reutiliza el mismo `server.js`, `database.js` y la interfaz de
`public/` de la versión web. Los únicos cambios para el escritorio son:

- `main.js`, `preload.js`, `setup.html`: capa de Electron que arranca el
  servidor interno (como proceso hijo con el Node del sistema) y muestra la
  interfaz en una ventana nativa.
- Un **modo escritorio** (`DESKTOP_MODE`) en el servidor que elimina el registro
  y el login: la app entra siempre como un usuario local único.
- La base de datos usa un motor **SQLite en WebAssembly** (`node-sqlite3-wasm`)
  mediante un pequeño adaptador (`lib/better-sqlite3-compat.js`), en lugar de un
  módulo nativo, para que no haga falta compilar nada al instalar.
- Las rutas de datos (base de datos y documentos) son configurables para
  guardarse en una carpeta escribible del usuario.

---

## Solución de problemas

- **`npm install` falla mencionando Python o Visual Studio**: no debería
  ocurrir (ya no se compila nada). Asegúrate de haber descargado la versión más
  reciente del proyecto y borra la carpeta `node_modules` antes de reintentar.
- **`electron` no se reconoce al hacer `npm start`**: significa que `npm install`
  no terminó del todo. Vuelve a ejecutar `npm install` y revisa que acabe sin
  errores.
- **Quiero cambiar la API key**: menú **Archivo → Cambiar API key de Claude…**.
