# Carpeta de temas

Cada archivo `.txt` o `.pdf` que pongas en esta carpeta se convierte
automáticamente en un **tema** dentro de la aplicación.

## Añadir un tema

1. Copia aquí tu archivo, por ejemplo `Tema 1 - Anatomia.txt`.
2. Cierra y vuelve a abrir la aplicación.
3. El tema aparecerá con el nombre del archivo.

> El nombre del archivo se usa como título del tema. Usa nombres claros,
> por ejemplo `Tema 3 - Higiene del paciente.txt`.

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
