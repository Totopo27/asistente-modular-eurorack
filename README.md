# Asistente Modular Eurorack

Aplicación local para consultar módulos, diseñar y verificar patches (sin importar el orden de las conexiones), generar diagramas interactivos de señales y documentar investigaciones artísticas.

## Cómo abrir la aplicación

1. Con Node.js y npm instalados, abre una terminal en la carpeta del proyecto que contiene `package.json`.
2. La primera vez, instala las dependencias con `npm ci`.
3. Inicia la aplicación:
   ```bash
   npm run dev
   ```
4. Abre `http://localhost:5173` en el navegador. Si la terminal indica otro puerto, usa la dirección que aparece allí.

## Estructura de tus datos

- `data/modules/`: una ficha `.json` por cada modelo de módulo (21 modelos incluidos con **Make Noise 0-Coast** y **Korg ARP Odyssey**, editables directamente desde **Biblioteca**).
- `data/rack.json`: configuración de tus 24 instancias físicas (alias, orden y estado activo/inactivo).
- `data/patches/`: fuente estructurada `.json` de los patches guardados (desde donde el Cuaderno los carga) y su exportación legible a `.md` con diagrama Mermaid.

## Funcionalidades destacadas

- **Tema claro / oscuro:** botón en la cabecera superior para alternar entre modo oscuro y tema claro de alto contraste.
- **Guardar o duplicar sin sobrescribir:** dentro del Taller de Patches puedes actualizar el patch abierto (**Actualizar y Verificar**) o crear un archivo independiente con **Guardar como copia**.
- **Verificación pasivo vs. buferizado y polaridad LFO:** el analizador distingue los múltiples pasivos (`Doepfer A-180-2`) de los múltiples buferizados (`Doepfer A-180-3` y `[MULT, MULT 1, MULT 2]` de los `Moog Mother-32`), y recuerda comprobar polaridad/offset y salidas `Unity` vs. `Variable` al usar LFOs (`MultiMod`, `A-147-2`, `Maths`, etc.).
- **Manual completo:** consulta [GUIA_DE_USUARIO.md](./GUIA_DE_USUARIO.md).

## Comandos útiles

- `npm test`: ejecuta las pruebas del inventario, motor lógico y servidor local.
- `npm run build`: compila la aplicación para producción.
