# Carpeta de temas

Cada archivo `.txt` o `.pdf` que pongas en esta carpeta se convierte
automáticamente en un **tema** dentro de la aplicación.

## Añadir un tema

1. Copia aquí tu archivo, por ejemplo `Tema 26.pdf`.
2. Cierra y vuelve a abrir la aplicación (o menú Archivo → Recargar).
3. El tema aparecerá con el nombre del archivo.

> El nombre del archivo (sin la extensión) se usa **tal cual** como título del
> tema. Por ejemplo, `TEMA_26.pdf` se mostrará como `TEMA_26`. Usa el nombre
> que quieras ver en la app, por ejemplo `Tema 26 - Resoluciones judiciales.pdf`.
> Si prefieres un título distinto al nombre del archivo, usa `temas.json`.

## Quitar un tema

Borra su archivo de esta carpeta y reinicia la aplicación.

## Formatos admitidos

- `.txt` (texto plano, **recomendado**: es lo más fiable).
- `.pdf` (se extrae el texto automáticamente; funciona mejor con PDFs
  de texto, no escaneados como imagen).

## Personalizar títulos (opcional)

Si quieres un título distinto al nombre del archivo, crea un archivo
`temas.json` en esta carpeta. Tienes un ejemplo en `temas.json.ejemplo`:
cópialo como `temas.json` y edítalo.

```json
{
  "Tema 1 - Anatomia.txt": {
    "title": "Tema 1 · Anatomía y fisiología",
    "description": "Aparato locomotor, sistemas y órganos"
  }
}
```

La clave puede ser el nombre del archivo (como en el ejemplo) o el
identificador interno del tema.
