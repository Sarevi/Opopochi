# Prompts de generación de preguntas

Estos archivos son las **instrucciones que recibe la IA de Claude** para
generar las preguntas. Puedes editarlos con cualquier editor de texto
(Bloc de notas, TextEdit, etc.). Los cambios se aplican al reiniciar la app.

## Archivos

- `simple.txt` — preguntas fáciles (60% de las generadas).
- `media.txt` — preguntas de dificultad media (30%).
- `elaborada.txt` — preguntas difíciles (10%).

## Marcadores obligatorios

Dentro de cada prompt hay unos marcadores entre llaves dobles que la
aplicación sustituye automáticamente. **No los borres**; colócalos donde
tenga sentido:

| Marcador | Se sustituye por… |
|----------|-------------------|
| `{{CHUNK_1}}` | Un fragmento del temario |
| `{{CHUNK_2}}` | Otro fragmento del temario |
| `{{DIVERSITY_ANGLE}}` | Un "ángulo" para variar las preguntas (opcional) |
| `{{RECENT_QUESTIONS}}` | Preguntas recientes a evitar repetir (opcional) |

Como mínimo, un prompt debería incluir `{{CHUNK_1}}` y `{{CHUNK_2}}`.

## Formato de salida (importante)

La aplicación espera que la IA responda en **JSON** con esta estructura, así
que conserva la línea final de cada prompt que lo indica:

```
{"questions":[{"question":"","options":["A) ","B) ","C) ","D) "],"correct":0,"explanation":"","difficulty":"media","page_reference":""}]}
```

- `correct` es el índice (0–3) de la opción correcta.
- `difficulty` debe ser `"simple"`, `"media"` o `"elaborada"` según el archivo.

## Consejo

Si algo deja de funcionar tras editar un prompt, borra el archivo y vuelve a
abrir la app: se regenerará con un prompt básico por defecto, o restaura la
versión original desde el proyecto.
