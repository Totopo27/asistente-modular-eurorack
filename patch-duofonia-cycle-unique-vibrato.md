# Patch Duofónico (1–2 Voces) con µTune en `Cycle Unique` y Vibrato Unipolar Positivo con Delay

Este documento explica cómo construir, calibrar y modificar un sistema duofónico (de 1 a 2 voces reales, con silencio automático de la voz inactiva) controlado por MIDI DIN desde una **MOTU M6** hacia un **Tubbutec µTune** en modo **`Cycle Unique`**, aplicando un **vibrato unipolar positivo simultáneo** al pitch de ambos **Moog Mother-32**, con **control maestro único de intensidad** y **opción de inicio a tiempo o retrasado (Delay)**.

> [!NOTE]
> Este diseño corrige errores detectados en la nota original *"Duofonía modular y LFO unipolar"* (del notebook *Sintetizadores y Eurorack*) y se limita estrictamente al inventario de módulos especificado. La modulación de filtros (`VCF Cutoff`) queda desactivada y documentada al final como opción tentativa.

---

## 1. Resumen de la arquitectura y correcciones respecto a la fuente original

La nota original (*"Duofonía modular y LFO unipolar"*) presentaba **tres fallos técnicos críticos** al trabajar en `Cycle Unique` con vibrato unipolar positivo, Delay e intensidad variable:

| Problema en la fuente original | Por qué falla según los manuales | Solución aplicada en este documento |
| :--- | :--- | :--- |
| **1. Offset del `A-183-2` colocado *después* del VCA del `A-147-2`** (`VCA Out → A-183-2`) | En el **Doepfer A-183-2**, la tensión de `Offset` se suma **después** del atenuador `Att.`. Mientras el Delay del `A-147-2` está en `0 V` (antes de entrar el vibrato) o cuando bajas la intensidad `Att.` hacia cero, **el `Offset` positivo fijo sigue saliendo hacia los osciladores**, desafinando las notas hacia arriba. | **Invertir el orden:** convertir el LFO bipolar (`-4 V a +4 V`) en **unipolar positivo (`0 V a +4 V`) en el `A-183-2` *antes* de entrar a `A-147-2 VCA In`**. Así, durante el Delay (`0 V`) o al atenuar la intensidad a `0%`, la salida hacia los VCO es **`0.00 V` exactos**. |
| **2. Disparo de `Delay Reset` en `Cycle Unique` usando `VC MIX` del Mother-32 A** | `VC MIX` al 50% divide la amplitud a la mitad. Si el jumper interno de Gate del **µTune** está en `0V/5V`, el escalón resultante es de solo `+2.5 V`, **insuficiente** frente al mínimo de `6 Vpp` (AC-coupled) que exige `Delay Reset` del `A-147-2`. Incluso en `0V/12V`, trabaja justo en el límite (+6 V) y desperdicia el `VC MIX` de una voz activa. | Usar la sección 1 del **Doepfer A-166 Logic** en modo **`OR`**. El `A-166` detecta cualquier Gate `> +2 V` como `HIGH` (funciona igual con µTune en 5 V o en 12 V) y entrega un pulso rectangular limpio de **`0 V / +12 V`** a `Delay Reset`. |
| **3. Suma de Pitch + Vibrato asimétrica (`A-185-2` en Voz 1 vs `Maths` en Voz 2) y falta de control maestro de intensidad** | Pasar el `1V/Oct` de la Voz 2 por `Maths CH. 2` introduce riesgo de error de tracking de octava frente al `A-185-2` (0.1% de tolerancia), ya que `Maths` no es un sumador de precisión calibrado `1V/Oct` y sus canales 2/3 pueden variar por tolerancia analógica. Además, faltaba un atenuador maestro único antes de dividir el vibrato. | Enviar el `1V/Oct` de **ambas voces directamente desde µTune** a `VCO 1V/OCT` (tracking microtonal puro de 16 bits). Usar el **`VC MIX` del tercer Mother-32** (DC-coupled) como **atenuador maestro único de intensidad**, repartido por el buffer **`A-180-3`** hacia `VCO MOD` de ambos Mother-32 *(ver nota de verificación y ruta alternativa `1V/Oct` en la Sección 8)*. |

---

## 2. Inventario de módulos y rol en el patch

| Módulo | Rol en este patch |
| :--- | :--- |
| **MOTU M6** | Envía notas MIDI desde el DAW/controlador por cable **MIDI DIN (5 pines)** (`MIDI OUT` → µTune `MIDI IN`). |
| **Tubbutec µTune** *(base, sin expander)* | Convierte MIDI DIN a **2 canales CV/Gate** en modo **`Cycle Unique`** y aplica la escala/afinación cargada. |
| **Moog Mother-32 A** *(Voz 1)* | Fuente sonora Voz 1 (`VCO 1V/OCT`, `VCO MOD`, `VCA CV` en `VCA MODE = EG`). Su `MULT` buferizado duplica `GATE-out 1`. |
| **Moog Mother-32 B** *(Voz 2)* | Fuente sonora Voz 2 (`VCO 1V/OCT`, `VCO MOD`, `VCA CV` en `VCA MODE = EG`). Su `MULT` buferizado duplica `GATE-out 2`. |
| **Moog Mother-32 C** *(3.ª unidad, sin audio)* | **Control Maestro Único de Intensidad del Vibrato** mediante su sección **`VC MIX`** (`MIX 2` → `VC MIX` out), DC-coupled. |
| **Doepfer A-141-4** *(Quad VCADSR)* | Genera las envolventes de amplitud de Voz 1 y Voz 2 (`Gate 1` / `Gate 2` independientes, parámetros A/D/S/R compartidos). |
| **Doepfer A-166** *(Dual Logic)* | Combina `GATE-out 1` y `GATE-out 2` en lógica **`OR`** (`0 V / +12 V`) para disparar el `Delay Reset` con cualquier voz. |
| **Doepfer A-147-2** *(VCDLFO)* | Genera la onda senoidal/triangular del vibrato, la envolvente lineal de `Delay` (`0 a +5 V`) y la modulación por `VCA`. |
| **Doepfer A-183-2** *(Offset / Att / Pol)* | Convierte la onda bipolar (`±4 V`) del `A-147-2` en **unipolar positiva (`0 a +4 V`)** *antes* de entrar al `VCA In` del `A-147-2`. |
| **Doepfer A-180-3** *(Dual Buffered Mult)* | Bufferiza y divide el vibrato maestro hacia ambos Mother-32 sin caída de voltaje ni carga entre entradas. |
| **Make Noise Maths** | **Herramienta de calibración y modo "a tiempo":** `CH. 2` actúa como monitor LED de `0 V` en el bus `SUM`, y `CH. 3` entrega `+5 V` fijos para anular instantáneamente el Delay si se desea inicio inmediato (`0 ms`). |
| **Doepfer A-185-2** *(Precision Adder)* | En reserva para la **Ruta Alternativa B** (`VCO 1V/OCT`) o transposición de octava por switches. |
| **Make Noise Multimod** | Reservado para la **opción tentativa de modulación de filtros** (`VCF Cutoff`, Sección 9). |

---

## 3. Diagrama de flujo de señal

```mermaid
flowchart LR
    M6["MOTU M6 (MIDI OUT DIN)"] -->|MIDI DIN| UT["Tubbutec uTune (Cycle Unique)"]

    UT -->|CV-out 1| M32A_P["Mother-32 A (VCO 1V/OCT)"]
    UT -->|CV-out 2| M32B_P["Mother-32 B (VCO 1V/OCT)"]

    UT -->|GATE-out 1| MA_MULT["Mother-32 A MULT"]
    MA_MULT -->|Out 1| ADSR1["A-141-4 (Gate 1 -> Out 1)"]
    ADSR1 -->|0 a +10V| M32A_VCA["Mother-32 A (VCA CV, Modo EG)"]
    MA_MULT -->|Out 2| LOGIC["A-166 Logic (In 1)"]

    UT -->|GATE-out 2| MB_MULT["Mother-32 B MULT"]
    MB_MULT -->|Out 1| ADSR2["A-141-4 (Gate 2 -> Out 2)"]
    ADSR2 -->|0 a +10V| M32B_VCA["Mother-32 B (VCA CV, Modo EG)"]
    MB_MULT -->|Out 2| LOGIC2["A-166 Logic (In 2, In 3 libre)"]

    LOGIC -->|OR Out 0/+12V| DLY_RST["A-147-2 (Delay Reset)"]
    LOGIC2 --> DLY_RST

    LFO_SIN["A-147-2 (Sine Out ±4V)"] --> OFF["A-183-2 (Att. ~50% + Offset +2V)"]
    OFF -->|Out 1: 0 a +4V| VCA_IN["A-147-2 (VCA In, VCA Mode = VCA)"]
    OFF -->|Out 2: Monitor 0V| MATHS["Maths CH. 2 (LED SUM verde/rojo)"]

    VCA_IN -->|VCA Out: 0 a +4V c/ Delay| M32C["Mother-32 C (MIX 2 -> VC MIX)"]
    M32C -->|VC MIX Out: Intensidad Maestra| BUF["A-180-3 (In 1 Buffer)"]
    BUF -->|Out 1A| M32A_MOD["Mother-32 A (VCO MOD)"]
    BUF -->|Out 1B| M32B_MOD["Mother-32 B (VCO MOD)"]
```

---

## 4. Configuración previa de los módulos

Antes de empezar a conectar cables, deja ajustados los menús, interruptores y controles base:

### A. Tubbutec µTune
1. **Enrutamiento MIDI (`CONF → Midi Config → Note Routing`):**
   - Activa la ruta desde **`DIN`** hacia **`CV`** (en firmwares recientes aparece como `µT`).
2. **Agrupación duofónica y `Cycle Unique` (`CONF → Midi Config → Input Config`):**
   - En `Channel to edit = 1`: asigna `Midi in chan` al canal MIDI que uses (ej. **`1`**).
   - En `Channel to edit = 2`: asigna `Midi in chan` al **mismo** canal MIDI (ej. **`1`**). Al compartir canal MIDI, µTune agrupa los canales 1 y 2 como un instrumento polifónico de 2 voces.
   - En **`Assign`** (parámetro global del menú): selecciona **`Cycle Unique`** para tocar el patch *(nota: durante la afinación inicial de la Sección 5 usaremos temporalmente **`Cycle`** para alternar ambos VCOs con la misma nota).*
   - Ajusta `In bender range` según necesites (ej. `2` semitonos, o `0` si no usas pitch bend).
3. **Salidas de canal (`CONF → Channel Config`):**
   - Con `Channel to edit = ALL` (en modo `Both unplugged`, ya que no entran cables en `CV-in` ni `GATE-in`):
     - `CV-OUT`: **`Pitch`**
     - `GATE-OUT`: **`Midi Gate`**
     - `Gate-out mode`: **`Normal`** (`0 V` en reposo, `+5 V` o `+12 V` activo).
4. **Escala y mapeo (`TUNE`):**
   - La selección de escala (`.scl`) y mapeo (`Scale mapping`) se realiza en el menú **`TUNE`** (`TUN` en el manual) dentro del flujo de la Sección 5.

### B. Moog Mother-32 A (Voz 1) y Mother-32 B (Voz 2)
- **`FREQUENCY` y teclado integrado (`KB`)**: coloca **`FREQUENCY`** totalmente **`Full CCW`**, selecciona **`Octave / Location = 1`** y pulsa la **tecla más grave (`Step 1` / `C`)** en Modo `Keyboard` para bajar el rango base antes de calibrar en la Sección 5 *(no los vuelvas a mover después de calibrar)*.
- **`VCA MODE`**: **`EG`** en ambos. *(Crítico: nunca en `ON`, o la voz inactiva quedará sonando continuamente como drone).*
- **`GATE` (jack)**: **Vacío** en ambos (las envolventes vendrán del `A-141-4` por `VCA CV`).
- **`VCO MOD SOURCE`**: **`EG/VCO MOD`** (arriba).
- **`VCO MOD DESTINATION`**: **`FREQ`** (arriba).
- **`VCO MOD AMOUNT`**: **`Full CW`** (máximo horario) en ambos. *(La profundidad real se controlará desde el `VC MIX` del Mother-32 C).*
- **`VCF MOD AMOUNT`**: **`0` (Full CCW)** en ambos (filtros sin modulación por ahora).
- **`GLIDE`**: **`0` (Full CCW)** inicialmente para verificar tracking limpio.

### C. Moog Mother-32 C (Control Maestro de Vibrato)
- No conectes su salida de audio (`VCA`/`AUDIO`) a tu mezclador o interfaz.
- Deja **`MIX 1`** y **`VC MIX CTRL`** vacíos (`MIX 1` queda normalizado a `0 V`).
- Coloca la perilla **`VC MIX`** en **`Full CCW`** (`0%`, sin vibrato) antes de calibrar afinación.

### D. Doepfer A-147-2 (VCDLFO)
- **`VCA Mode` (switch)**: **`VCA`** *(no `Pol.`)*.
- **`CV Mode` (switch)**: indiferente si `LFO CV` está vacío (déjalo en `Att.`).
- **`Rate`**: aprox. entre **10:00 y 12:00** (velocidad típica de vibrato, ~4–7 Hz; puedes bajarlo mucho durante la calibración para ver el LED con calma).
- **`Delay`**: **`Full CW`** para prueba inicial (a tiempo, ~5 ms) o hacia **`CCW`** para probar el retardo.

### E. Doepfer A-183-2 (Offset / Attenuator / Polarizer)
- **Switch de modo**: **`Att.`** (atenuador unipolar).
- **Perilla `Att.`**: aprox. **`12:00`** (50%).
- **Perilla `Offset`**: **`0` (Full CCW)** para iniciar la calibración.
- *(Nota técnica interna: tanto con el jumper `JP3` de fábrica en `0...+5V` como en `-5...+5V`, puedes generar `+2 V` sin problema).*

### F. Doepfer A-141-4 (Quad VCADSR) y Make Noise Maths
- **`A-141-4`**: Ajusta `Attack`, `Decay`, `Sustain` y `Release` a gusto (ej. `A` al mínimo, `D` 11:00, `S` 2:00, `R` 10:00). Deja `CVA/CVD/CVS/CVR` al centro (`12:00`) y sus jacks vacíos.
- **`Maths`**: Todas las perillas atenuverter (`CH. 1`, `CH. 2`, `CH. 3`, `CH. 4`) exactamente en **`12:00`** (cero), botones `Cycle` apagados, `Rise`/`Fall` en `Full CCW`.

---

## 5. Calibración y puesta a punto inicial de los VCOs con µTune (antes de cablear el patch)

> [!IMPORTANT]
> Realiza este procedimiento **antes de conectar los cables de envolventes, lógica y vibrato** de la Sección 6. Deja encendidos ambos Mother-32 **al menos 15 minutos** antes de calibrar para que sus VCOs analógicos alcancen estabilidad térmica.

### Paso 1: Calibrar el tracking `1V/Oct` de cada VCO (`TOOL → VCO calibration`)
El **Tubbutec µTune** incluye una herramienta de calibración manual en 11 puntos (`0 V` a `10 V`) dentro de **`TOOL` → `VCO calibration` → `Manual VCO calibration`**. Al emitir voltajes exclusivamente positivos (`0 V a +10 V`), conviene desplazar ambos Mother-32 hacia su registro más grave para aprovechar todo su rango útil de 10 octavas (`8 Hz a 8 kHz`):

1. **Prepara el punto base más grave en Mother-32 A y B** *(sin cables conectados aún)*:
   - Coloca **`FREQUENCY`** totalmente en **`Full CCW`** (mínimo antihorario, algo más de `-1` octava respecto al centro).
   - Selecciona la **`Octave / Location = 1`** con las flechas izquierda/derecha del Mother-32 y pulsa la **tecla más grave (`Step 1` / `C` inferior)** del teclado integrado en Modo `Keyboard` (`KB` suma ~`-4 V` respecto a `Octave 5`, por lo que `KB + FREQUENCY Full CCW` ronda `-5 V` y centra la ventana `0..+10 V` del µTune alrededor de `C4` en `+5 V`).
2. **Conecta únicamente los cables de calibración** *(puedes calibrar un VCO por turno o ambos usando los dos canales)*:
   - **Mother-32 A:** **`VCO SAW` → `µTune GATE-in 1`** y **`µTune CV-out 1` → `Mother-32 A VCO 1V/OCT`**.
   - **Mother-32 B:** **`VCO SAW` → `µTune GATE-in 2`** y **`µTune CV-out 2` → `Mother-32 B VCO 1V/OCT`**.
   - *(El µTune acepta `VCO SAW` o `VCO PULSE` en `GATE-in` sin problema, ya que detecta la frecuencia de cualquier onda básica con un solo cruce por cero por periodo).*
3. **Ejecuta `Manual VCO calibration` para cada canal:**
   - Entra en **`TOOL` → `VCO calibration` → `Manual VCO calibration`**, selecciona el canal (`1` para Mother-32 A, luego repite en canal `2` para Mother-32 B).
   - Selecciona **`0V`** y pulsa **Enter**: el µTune envía `0 V` y registra la frecuencia detectada en la esquina superior izquierda (si en algún ejemplar de Mother-32 `0 V` con `Octave 1` + `Full CCW` resultara demasiado sub-audio para estabilizar la lectura, sube un poco a `Octave 2` o ajusta ligeramente `FREQUENCY`).
   - Recorre los puntos **`1V` a `10V`**: en cada paso el µTune muestra la diferencia en Hz respecto a la octava esperada; gira la perilla hasta dejar esa diferencia en **`0 Hz`** (o lo más cerca posible dentro de la estabilidad analógica).
   - **Guarda ambos archivos de calibración** en la tarjeta SD del µTune (las calibraciones son independientes del canal y podrás recargarlas en futuras sesiones sin repetir los 11 puntos).
4. **Paso crítico al terminar de calibrar:**
   - **Desconecta `VCO SAW` de `GATE-in 1` y `GATE-in 2`.** El µTune usa detección automática de cables (*plug-in detection*): mientras haya algo conectado en `GATE-in`, muestra `'g'` bajo el canal y cambia al perfil `GATE-IN plugged in`, desactivando tu configuración MIDI de `Both unplugged`.
   - **Deja intactos `FREQUENCY` y el teclado integrado** de ambos Mother-32: cualquier movimiento posterior suma un nuevo offset interno a `VCO 1V/OCT` y desplaza la calibración. *(Al apagar y volver a encender en otra sesión, confirma que siguen en `Octave 1` + `Step 1` y `FREQUENCY Full CCW`).*

### Paso 2: Cargar afinación y mapeo en el menú `TUNE` (`TUN`)
Una vez linealizados los VCOs, debes definir tanto el **sistema de afinación** como el **mapeo de teclado** dentro del menú **`TUNE`** del µTune (`TUN` en el manual):
- **Sistema de afinación (`.scl`):** entra en **`TUNE → Load scale`** y carga desde la tarjeta SD el archivo Scala `.scl` que desees usar (temperamento igual 12-TET o escala microtonal).
- **Mapeo (`Scale mapping`):** entra en **`TUNE → Scale mapping`** para definir **`Mdl note`** (nota central invariante, p. ej. `60 C5`), **`Mdl volt`** (voltaje correspondiente, p. ej. `5.00 V`), **`Ref note`** (`69 A5`) y **`Ref pitch`** (`440.0 Hz`), o abre un mapeo guardado (`Open`).
  *(Nota técnica: el µTune v2.06 **no carga archivos `.kbm` directamente**; sus parámetros se configuran desde `Scale mapping` interno. Dejaremos los detalles completos sobre creación y equivalencia de `.scl` y `.kbm` para un tutorial aparte dedicado).*

### Paso 3: Verificación temporal de afinación en modo **`Cycle`** (antes de pasar a `Cycle Unique`)
Para igualar ambos Mother-32 tocando desde un controlador MIDI o DAW:
1. Mantén **`CV-out 1` → `Mother-32 A VCO 1V/OCT`** y **`CV-out 2` → `Mother-32 B VCO 1V/OCT`** conectados (con los VCA audibles momentáneamente o monitoreando cada salida `VCO`/`VCF` en el mezclador).
2. En **`CONF → Midi Config → Input Config`**, cambia temporalmente **`Assign`** de `Cycle Unique` a **`Cycle`**.
   - *Por qué:* en **`Cycle Unique`**, pulsar repetidamente la misma nota MIDI siempre dispara la misma voz; en **`Cycle`**, cada pulsación de la **misma nota** alterna **`Voz 1 → Voz 2 → Voz 1 → Voz 2`**, permitiéndote comparar ambos VCOs exactamente a la misma altura de referencia.
3. Pulsa repetidamente una nota de referencia (ej. `C4` o `A4`) y confirma que ambas voces coinciden en tono con tu escala cargada en `TUNE` (ajusta `Mdl volt` en `TUNE → Scale mapping` o la sintonía fina necesaria si hay un ligero corrimiento de octava).
4. **Al terminar, regresa `Assign` a **`Cycle Unique`** y baja los VCA/volumen al punto de partida de la Sección 4.**

---

## 6. Tabla de cableado paso a paso

> *(Si dejaste conectados `µTune CV-out 1/2 → VCO 1V/OCT` desde la Sección 5, solo confírmalos en los pasos #2 y #3 y asegúrate de que `GATE-in 1/2` estén vacíos).*

### Bloque 1: MIDI, Pitch y Envolventes Duofónicas (1–2 Voces)

| # | Origen | Destino | Propósito |
| :---: | :--- | :--- | :--- |
| 1 | **MOTU M6** `MIDI OUT` (DIN 5 pines) | **µTune** `MIDI IN` (DIN) | Envío de notas MIDI hacia el asignador `Cycle Unique`. |
| 2 | **µTune** `CV-out 1` | **Mother-32 A** `VCO 1V/OCT` | Pitch `1V/Oct` directo y calibrado para Voz 1. |
| 3 | **µTune** `CV-out 2` | **Mother-32 B** `VCO 1V/OCT` | Pitch `1V/Oct` directo y calibrado para Voz 2. |
| 4 | **µTune** `GATE-out 1` | **Mother-32 A** `MULT` (entrada) | Duplica Gate de Voz 1 hacia envolvente y lógica `OR`. |
| 5 | **Mother-32 A** `MULT 1` | **A-141-4** `Gate 1` | Dispara envolvente de amplitud de Voz 1. |
| 6 | **A-141-4** `Out 1` | **Mother-32 A** `VCA CV` | Abre el VCA de Voz 1 (`0 a +10 V`, dentro del rango `EG` de 0 a +8 V). |
| 7 | **µTune** `GATE-out 2` | **Mother-32 B** `MULT` (entrada) | Duplica Gate de Voz 2 hacia envolvente y lógica `OR`. |
| 8 | **Mother-32 B** `MULT 1` | **A-141-4** `Gate 2` | Dispara envolvente de amplitud de Voz 2 (interrumpe normalización interna en `JP7`). |
| 9 | **A-141-4** `Out 2` | **Mother-32 B** `VCA CV` | Abre el VCA de Voz 2 cuando suena 2.ª voz. |

### Bloque 2: Disparo unificado de Delay (`Cycle Unique` → `Delay Reset`)

| # | Origen | Destino | Propósito |
| :---: | :--- | :--- | :--- |
| 10 | **Mother-32 A** `MULT 2` | **A-166** (Sección 1) `Input 1` | Gate de Voz 1 entra a la compuerta lógica `OR`. |
| 11 | **Mother-32 B** `MULT 2` | **A-166** (Sección 1) `Input 2` | Gate de Voz 2 entra a la compuerta lógica `OR`. *(Dejar `Input 3` vacío).* |
| 12 | **A-166** (Sección 1) `OR` Out | **A-147-2** `Delay Reset` | Entrega `0 V / +12 V` de flanco rápido cuando cualquier voz se activa. |

> [!TIP]
> **¿Por qué dejar `A-166 Input 3` vacío?** En el Doepfer A-166, `Input 3` está normalizado a `Input 2`. Por tabla de verdad, `Gate 1 OR Gate 2 OR Gate 2 = Gate 1 OR Gate 2`. Además, el `A-166` acepta Gates de `+5 V` o `+12 V` por igual y siempre entrega `+12 V` (`>= 10 V`), cumpliendo sobradamente los `>= 6 Vpp` de `Delay Reset`.

### Bloque 3: Vibrato Unipolar Positivo + Delay + Control Maestro

| # | Origen | Destino | Propósito |
| :---: | :--- | :--- | :--- |
| 13 | **A-147-2** `Sine` Out *(o `Tri`)* | **A-183-2** `In` | Lleva la onda bipolar (`-4 V a +4 V`) al desplazador antes del VCA. |
| 14 | **A-183-2** `Out 1` | **A-147-2** `VCA In` | Sustituye el triángulo bipolar normalizado por la onda unipolar positiva (`0 a +4 V`). |
| 15 | **A-183-2** `Out 2` *(salida paralela)* | **Maths** `CH. 2 Signal Input` | Monitor visual del nivel `0 V` mediante LEDs del bus `SUM` (ver calibración). |
| 16 | **A-147-2** `VCA Out` | **Mother-32 C** `MIX 2` | Entrega el vibrato unipolar con su envolvente de Delay hacia el atenuador maestro. |
| 17 | **Mother-32 C** `VC MIX` Out | **A-180-3** `In 1` | Envía la intensidad maestra del vibrato al multiplicador bufferizado. |
| 18 | **A-180-3** `Out 1A` | **Mother-32 A** `VCO MOD` | Aplica el vibrato positivo a la Voz 1. |
| 19 | **A-180-3** `Out 1B` | **Mother-32 B** `VCO MOD` | Aplica exactamente el mismo vibrato positivo a la Voz 2. |

---

## 7. Puesta a punto del vibrato y alternancia de modos

### Paso 1: Calibrar el valle exacto de `0 V` en el `A-183-2` (sin osciloscopio)
1. Asegúrate de que **`VC MIX` del Mother-32 C** esté en **`Full CCW`** (0% de vibrato) mientras calibras el LFO.
2. En **Maths**, pon el atenuverter de **`CH. 2`** en **`Full CW`** y confirma que **`CH. 1`**, **`CH. 3`** y **`CH. 4`** están exactamente en **`12:00`** (sin cables en sus `Variable Out`).
3. Baja temporalmente el **`Rate` del A-147-2** para que oscile lento (~0.5 Hz, 1 ciclo cada 2 segundos).
4. Con la perilla `Att.` del `A-183-2` alrededor de las **`12:00`** (50%, reduciendo `±4 V` a `±2 V`), observa los **LEDs del bus `SUM` de Maths**:
   - Si el **LED rojo** (negativo) parpadea, el valle sigue por debajo de `0 V`.
   - Sube lentamente la perilla **`Offset`** del `A-183-2` hasta el punto exacto donde el **LED rojo se apague por completo en todo el ciclo** y el **LED verde** (positivo) llegue a apagarse suavemente justo en el valle antes de volver a brillar.
   - En ese punto, la señal es exactamente **`0.00 V` a `+4.00 V`**. Ya puedes subir el `Rate` del `A-147-2` a velocidad musical de vibrato (~5 Hz).
   *(Opcional: una vez calibrado, puedes desconectar el cable #15 de `A-183-2 Out 2 → Maths CH. 2` si necesitas Maths libre, o dejarlo conectado como indicador permanente).*

### Paso 2: Verificación rápida de `VCO MOD` (prueba de DC-coupling y simetría)
El manual del Mother-32 indica que `VCO MOD` sustituye la normalización del `EG` interno, pero no documenta explícitamente el rango de voltaje ni el acoplamiento DC de ese jack. Haz esta prueba de 10 segundos:
1. Mantén una sola nota sostenida, pon `A-147-2 Rate` muy lento (~0.2 Hz) y `Delay` en `Full CW`.
2. Sube despacio **`VC MIX` del Mother-32 C** (ej. a las `10:00` u `11:00`).
3. **Qué debes escuchar:**
   - El pitch parte de la afinación base, **sube por encima de la nota** y **regresa exactamente a la afinación base** sin caer nunca por debajo de ella. Esto confirma que `VCO MOD` es *DC-coupled* y respeta la polaridad positiva.
   - Compara ambas voces tocando la misma nota primero en Voz 1 y luego forzando Voz 2 *(o cambiando un momento a `Cycle` si quieres alternarlas con la misma tecla)*: si por tolerancia de fábrica uno de los potenciómetros `VCO MOD AMOUNT` vibra apenas más ancho que el otro, reduce ligeramente `VCO MOD AMOUNT` de la voz más profunda hasta igualarlas. **A partir de ahí no vuelvas a tocarlos:** controla la intensidad global exclusivamente con **`VC MIX` del Mother-32 C**.
4. *(Si en tu unidad específica notaras que `VCO MOD` recorta graves o comprime la onda positiva hacia abajo por acoplamiento AC, pasa directamente a la **Ruta Alternativa B** de la Sección 8).*

### Paso 3: Alternar el vibrato "A tiempo" vs "Retrasado"
- **Modo Retrasado (Delay activo):**
  1. **Requisito indispensable (`Delay Reset`):** El retardo del `A-147-2` **solo se dispara si su entrada `Delay Reset` recibe un Gate en cada nota**. Verifica que tengas conectado el **Bloque 2** completo:
     - `µTune GATE-out 1` → `Mother-32 A MULT` → **`MULT 2` → `A-166 Input 1`**
     - `µTune GATE-out 2` → `Mother-32 B MULT` → **`MULT 2` → `A-166 Input 2`** *(con `Input 3` vacío)*
     - **`A-166 OR Out` → `A-147-2 Delay Reset`** *(entrega un pulso limpio `0 V / +12 V` cuando suena cualquiera de las dos voces)*.
     - *(Sin este cable en `Delay Reset`, la rampa interna `Delay Out` sube una sola vez a `+5 V` y queda abierta permanentemente, por lo que mover la perilla `Delay` hacia `CCW` no generará ningún retardo).*
  2. Deja **`A-147-2 VCA CV`** libre (normalizado a `Delay Out`) y gira la perilla **`Delay`** hacia la izquierda (`CCW`) para ajustar cuánto tarda el vibrato en entrar suavemente tras cada flanco en `Delay Reset`.
- **Modo A Tiempo (dos formas de hacerlo):**
  1. **Con la perilla:** Gira **`Delay`** a **`Full CW`** (~5 ms, entrada inmediata sin clics).
  2. **Instantáneo sin perder tu posición de `Delay` (`0 ms` reales):** Deja `Maths CH. 3 Signal Input` vacío, gira **`Maths CH. 3`** a **`Full CW`** (`+5 V` constantes) y conecta **`Maths CH. 3 Variable Out` → `A-147-2 VCA CV`**. Con ese cable conectado, el `VCA` ignora `Delay Out` y queda abierto al 100% (`0 ms` de retardo, vibrato a tiempo). Desconecta ese cable en `VCA CV` para volver al instante al retardo gobernado por `Delay Reset` y tu perilla `Delay`.

---

## 8. Guía de edición y modificación del patch

Adapta el comportamiento del sistema según tu estilo de interpretación:

### 1. Comportamiento del `Delay Reset` en `Cycle Unique` (Legato vs Staccato)
- Con `A-166` en **`OR`**:
  - Al tocar notas separadas (o acordes atacados desde el silencio), `OR Out` pasa de `0 V → +12 V` y **siempre reinicia el Delay**.
  - Si mantienes una nota sostenida (Voz 1 = HIGH) y añades una 2.ª nota encima (Voz 2 sube a HIGH), `OR Out` ya está en `+12 V`, así que **el vibrato en curso continúa sin cortarse** ni reiniciar de golpe el vibrato de la nota que ya estaba sonando.
  - Si quieres que el vibrato se reinicie en **cada** ataque, suelta brevemente la tecla anterior o toca los acordes articulados. *(Nota: no uses `XOR` del A-166 para `Delay Reset`, porque al soltar una de dos notas ligadas pasa de `0 → +12 V` y reiniciaría el Delay al soltar la tecla; además `Input 3` normalizado a `Input 2` altera el `XOR` de 2 entradas).*

### 2. Cambiar la forma de onda del vibrato (o ahorrar el `A-183-2`)
- **Senoidal suave (por defecto):** `A-147-2 Sine → A-183-2 → VCA In`. Ideal para vibrato vocal/cuerda.
- **Triangular lineal:** Cambia el cable #13 de `Sine` a `Tri` en el `A-147-2`.
- **Diente de sierra ascendente nativa (`0 a +8 V`):** La salida **`Saw`** del `A-147-2` ya es exclusivamente positiva de fábrica (`0 V a +8 V`). Si buscas un efecto de subida rítmica/rampa, puedes conectar `A-147-2 Saw` directamente a `VCA In` (sin usar el `A-183-2`), manteniendo `VC MIX` bajo.

### 3. Controlar la intensidad del vibrato por pedal, envolvente o MIDI CC
- Como el **`VC MIX CTRL`** del Mother-32 C está libre:
  - **Con rueda de modulación / CC MIDI desde µTune:** En µTune puedes dedicar el canal 1 a Pitch si solo usaras una voz, o usar la envolvente del propio Mother-32 C / un pedal externo entrando en `Mother-32 C VC MIX CTRL` (con `VC MIX` perilla en `Full CCW`). Al subir el voltaje en `VC MIX CTRL` (`0 a +5 V`), aumenta dinámicamente la profundidad del vibrato.

### 4. Usar envolventes independientes internas de los Mother-32 (prescindiendo del `A-141-4`)
- Si prefieres envolventes distintas para Voz 1 y Voz 2 (o ahorrar espacio/cables):
  - Conecta `Mother-32 A MULT 1 → Mother-32 A GATE` y `Mother-32 B MULT 1 → Mother-32 B GATE`.
  - Mantén **`VCA MODE = EG`** y deja `VCA CV` vacío en ambos.
  - *Tradeoff:* pierdes el Sustain continuo del ADSR y tendrás que igualar manualmente Attack/Decay en dos paneles distintos.

### 5. Ruta Alternativa B: Sumar el vibrato directamente en `VCO 1V/OCT` (si no quieres usar `VCO MOD`)
Si por cualquier motivo prefieres inyectar Pitch + Vibrato directamente en **`VCO 1V/OCT`** (entrada 100% garantizada *DC-coupled* y `1V/Oct`):
1. Desconecta los cables de `A-180-3 Out 1A/1B` de `VCO MOD` (y pon `VCO MOD AMOUNT` en `0` en ambos Mother-32).
2. **Voz 1 (precisión 0.1% con `A-185-2`):**
   - `µTune CV-out 1` → **`A-185-2 Input 2`** (switch en **`+`** derecha).
   - `A-180-3 Out 1A` (vibrato maestro) → **`A-185-2 Input 3`** (switch en **`+`** derecha).
   - **CRÍTICO:** Pon los switches de **`Input 1` e `Input 4` en el centro (`0`)** para evitar que sumen su normalización interna de `+1 V` por entrada vacía.
   - `A-185-2 Out (+)` → **`Mother-32 A VCO 1V/OCT`**.
3. **Voz 2 (suma en `Maths`):**
   - `µTune CV-out 2` → **`Maths CH. 2 Signal Input`** (atenuverter en **`Full CW`**).
   - `A-180-3 Out 1B` (vibrato maestro) → **`Maths CH. 3 Signal Input`** (atenuverter en **`Full CW`**).
   - Deja `CH. 1` y `CH. 4` en **`12:00`** (sin cables en sus `Variable Out`). *(En esta ruta ya no puedes usar `CH. 2` como monitor ni `CH. 3` como `+5 V` fijo en el bus `SUM`).*
   - **`Maths SUM Out`** → **`Mother-32 B VCO 1V/OCT`**.
4. **Advertencia de calibración de octava en Ruta B:** El atenuverter `CH. 2` de Maths no está calibrado de fábrica al 0.1% como el `A-185-2`. Con `VC MIX` en `0%`, toca `C2` y luego `C5` en la Voz 2 y ajusta milimétricamente el atenuverter `CH. 2` de Maths (muy cerca de `Full CW`) hasta que el intervalo de 3 octavas quede afinado exactamente igual que la Voz 1, o usa la función *VCO Calibration* de µTune en el canal 2.

### 6. Interpretación en vivo con `Make Noise PrssPnt` (a explorar a futuro)
El **`Make Noise PrssPnt`** permite convertir la intensidad y el retardo del vibrato en un gesto manual expresivo en tiempo real sin soltar el teclado con la otra mano:
- **Vibrato expresivo al tacto (`Smooth Touch Function Out`, `~0 a +8 V`):** Conecta **`PrssPnt Smooth Touch Out` → `Mother-32 C VC MIX CTRL`** (dejando `VC MIX` en `Full CCW`). Al apoyar el dedo en la placa de cobre, el vibrato entra y sale con la envolvente suavizada definida por **`Slew`** y **`Sensitivity`**, dosificando la profundidad según cuánta superficie de dedo presiones.
- **Interruptor táctil ON/OFF en vivo (`Toggled Gate Out`, `0 V / +10 V`):**
  - *Modo conmutador de vibrato:* conecta `Toggled Gate Out → Mother-32 C VC MIX CTRL` (con `VC MIX` en `Full CCW` y ajustando `Slew`/`Sensitivity` si usas `Smooth Touch`, o pasando `Toggled Gate Out` por un atenuador como `A-135-2` / `Maths CH. 3` a `+5 V` hacia `Mother-32 C VC MIX CTRL`) para activar o desactivar el vibrato con toques rápidos sucesivos.
  - *Modo "A tiempo" vs "Delay" sin mover perillas:* pasa **`Toggled Gate Out`** atenuado a **`+5 V`** (por `A-135-2` o `Maths`) hacia **`A-147-2 VCA CV`** para alternar con un toque entre el retardo configurado (`0 V` en `Toggled`) e inicio inmediato al 100% (`+5 V`).
- **Aceleración orgánica o apertura de filtro (`Pressure Out`, `~0 a +10 V`):** Envía `Pressure Out → A-147-2 LFO CV` (`CV Mode = Att.`, perilla `LFO CV` baja) para que apretar más el dedo acelere ligeramente el vibrato igual que en un instrumento de cuerda o viento.
- **Disparo manual de `Delay Reset` en notas ligadas (`Touch Gate Out`, `0 V / +10 V`):** Conecta `Touch Gate Out → A-166 Input 3` *(aprovechando la 3.ª entrada de la compuerta `OR`)*; así puedes forzar un nuevo ciclo de retardo del vibrato con el dedo incluso mientras mantienes notas ligadas en `Cycle Unique`.

### 7. Mejoras arquitectónicas con `Doepfer A-135-2` (Quad VCA / Voltage Controlled Mixer)
Al contar con 4 VCAs lineales **acoplados en CC (`DC-coupled`)** con salidas individuales (`Out 1–4`) y suma selectiva (`Mix Selected` / `Mix All`), el `A-135-2` mejora el patch en tres frentes:
1. **Liberar por completo el `Mother-32 C`:** Actualmente el 3.er Mother-32 se dedica únicamente a atenuar el vibrato en `VC MIX`. Puedes enviar **`A-147-2 VCA Out` → `A-135-2 Audio/Signal In 1` → `Out 1` → `A-180-3 In 1`**: con `Level 1` regulas la intensidad maestra manualmente y con `CV 1` (`0 a +5 V`) la modulas con `PrssPnt`, un pedal o `Maths`, recuperando `Mother-32 C` para una 3.ª voz, secuenciador o modulación extra.
2. **Escalar voltajes de control con seguridad (`PrssPnt` / envolventes):** Permite atenuar exactamente el rango `0 a +8/+10 V` de `PrssPnt` o de envolventes hacia destinos que esperan `0 a +5 V` (`A-147-2 VCA CV`, `VC MIX CTRL`), además de abrir el camino a macros multiparamétricas usando `Mix Selected` (recuerda que enchufar `Out 1..4` retira ese canal de `Mix Selected`, aunque `Mix All` sigue sumando los 4).
3. **Control dinámico independiente por voz (vibrato o filtros):** Pasa las copias de `A-180-3 Out 1A/1B` (vibrato) o `MultiMod Out 1/2` (filtros) por dos canales del `A-135-2` para tener profundidad independiente o modulada por velocidad/aftertouch en cada Mother-32.

### 8. Mejoras arquitectónicas con `Doepfer A-180-2` (Dual Passive Multiple, 2×4 jacks)
El `A-180-2` ofrece dos regletas pasivas independientes de 4 jacks sin consumo de energía ni carga activa, ideal para liberar los múltiples buferizados (`A-180-3` y `MULT` de los Mother-32):
1. **Macros gestuales desde `PrssPnt` en vivo:** Usa el **Grupo 1** del `A-180-2` para repartir `PrssPnt Pressure Out` o `Smooth Touch Out` hacia 2 o 3 destinos a la vez (por ejemplo: `A-147-2 LFO CV`, `Mother-32 C VC MIX CTRL` y filtro), logrando que un solo gesto táctil intensifique, acelere el vibrato y abra el timbre simultáneamente.
2. **Distribución limpia de Gates, Triggers y Clocks:** Usa el **Grupo 2** del `A-180-2` para multiplicar señales digitales (`0/+5 V` o `0/+12 V`) —como `PrssPnt Touch Gate Out`, salidas del `A-166` hacia `A-147-2 Delay Reset` + `LFO Reset` (sincronizar fase del LFO en cada ataque), o un clock maestro hacia `MultiMod TEMPO IN`— dejando los **múltiples buferizados** (`A-180-3` y `MULT` de los Mother-32) estrictamente reservados para señales sensibles a caída de voltaje (**Pitch `1V/Oct`**, **vibrato compartido en `VCO MOD`** o **salidas directas de VCO**).
*(Precaución pasiva: conecta siempre **1 sola salida** y hasta 3 entradas por grupo en el `A-180-2`, y evita usarlo para dividir `1V/Oct` o salidas de VCO).*

---

## 9. Opción tentativa futura: Modulación conjunta de filtros (`VCF Cutoff`)

> [!IMPORTANT]
> **Estado: Tentativa (no conectar hasta validar el vibrato).** Según lo solicitado, los filtros permanecen sin modular en el patch base.

Una vez validado el vibrato duofónico, puedes usar directamente el LFO interno de **`Make Noise MultiMod`** junto con los atenuadores **`VC MIX`** libres de **`Mother-32 A`** y **`Mother-32 B`** para modular ambos filtros (`VCF CUTOFF`) **sin consumir ningún canal de `Make Noise Maths`** (dejando `Maths` totalmente libre para otras modulaciones):

1. **Configuración previa del `MultiMod` (LFO interno, `Signal IN` vacío):**
   - Mantén **`RESET` + pulsa `SHAPE`** (Appendix C, firmware ≥ 0.7.1) para seleccionar el modo **Azul (`0–5 V` unipolar positivo)** *(el filtro solo abre por encima de tu perilla `CUTOFF`; usa **Púrpura `±5 V` bipolar** si prefieres que también cierre por debajo)*.
   - Ajusta **`Time`** para la velocidad del barrido y **`Shape`** para la forma de onda.
   - **`Spread`** en **`12:00`** (`1x`, misma velocidad en todas las salidas) y **`Phase`** en **`Full CCW`** para movimiento idéntico entre voces (o ligeramente horario `CW` para desfasar Voz 1 y Voz 2).
2. **Atenuación inicial en cada Mother-32:**
   - Deja **`MIX 1` vacío** (`0 V` normalizados) y coloca **`VC MIX` en `Full CCW` (`0%`)** tanto en Mother-32 A como en Mother-32 B antes de conectar.
3. **Cableado de filtros (4 cables):**
   - **`MultiMod Channel 1 Out`** → **`Mother-32 A MIX 2`**
   - **`Mother-32 A VC MIX Out`** → **`Mother-32 A VCF CUTOFF`**
   - **`MultiMod Channel 2 Out`** → **`Mother-32 B MIX 2`**
   - **`Mother-32 B VC MIX Out`** → **`Mother-32 B VCF CUTOFF`**
4. **Ajuste de profundidad:** Sube lentamente las perillas **`VC MIX`** de Mother-32 A y B desde `Full CCW` para dosificar exactamente cuánto modula el LFO el corte de cada filtro (`VCF CUTOFF`, rango `±5 V`), manteniendo **`Maths`** disponible para otras funciones.

---

## 10. Checklist rápido y solución de problemas (Troubleshooting)

- [ ] **¿Suena una nota fija de fondo cuando toco 1 sola voz?**
  Revisa que **`VCA MODE`** esté en **`EG`** (no en `ON`) en **ambos** Mother-32, y que el jack `GATE` de los Mother-32 esté vacío.
- [ ] **¿Las notas suenan desafinadas hacia arriba cuando subo el vibrato o durante el Delay?**
  El `Offset` del `A-183-2` está muy alto. Baja `VC MIX` del Mother-32 C a `0%`, revisa el paso de calibración en `Maths CH. 2` y ajusta el `Offset` del `A-183-2` hasta que el LED rojo de `SUM` nunca encienda y el verde toque el apagado (`0 V`) en el valle.
- [ ] **¿El vibrato sube y también baja de la nota en lugar de ser solo positivo?**
  Confirma que el `A-183-2` está conectado **antes** de `A-147-2 VCA In` (cable #14 enchufado), que `A-147-2 VCA Mode` está en **`VCA`** (no `Pol.`), y realiza la prueba lenta de `VCO MOD` (Sección 7, Paso 2). Si `VCO MOD` acoplara en AC en tu unidad, cambia a la Ruta Alternativa B (`VCO 1V/OCT`).
- [ ] **¿Solo una voz dispara el retardo del vibrato?**
  Verifica en `µTune` que los canales 1 y 2 compartan el mismo `Midi in chan` con `Assign = Cycle Unique`, y comprueba que tanto `GATE-out 1` como `GATE-out 2` lleguen a `A-166 Input 1` e `Input 2` con `Input 3` vacío y `OR Out` conectado a `A-147-2 Delay Reset`.
- [ ] **¿El vibrato nunca entra (se queda mudo aunque suba `VC MIX`)?**
  Revisa que `A-147-2 VCA Mode` esté en `VCA`, que `Delay` no esté en `Full CCW` (donde tarda hasta 2 minutos en subir!), y que si conectaste `Maths CH. 3` a `VCA CV` para modo a tiempo, la perilla `CH. 3` esté en **`Full CW`** (`+5 V`) y no en `12:00` (`0 V`).
