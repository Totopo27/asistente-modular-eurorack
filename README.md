# Asistente Modular Eurorack

Aplicación local para consultar módulos, diseñar y verificar patches (sin importar el orden de las conexiones), generar diagramas interactivos de señales y documentar investigaciones artísticas.

## Cómo abrir la aplicación

1. Abre la terminal en `/Users/byron/Documents/eurorack`.
2. Ejecuta:
   ```bash
   npm run dev
   ```
3. Abre en tu navegador: `http://localhost:5173`.

## Estructura de tus datos

- `data/modules/`: una ficha `.json` por cada modelo de módulo (editable directamente desde la pestaña **Biblioteca** si necesitas corregir voltajes o notas).
- `data/rack.json`: configuración de tus 22 instancias físicas (alias, orden y estado activo/inactivo).
- `data/patches/`: patches guardados en formato `.json` y exportados automáticamente a `.md` con diagrama Mermaid.

## Comandos útiles

- `npm test`: ejecuta las pruebas del inventario, motor lógico y servidor local.
- `npm run build`: compila la aplicación para producción.
