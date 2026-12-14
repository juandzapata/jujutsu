---
status: direction (pre-build) — se refresca con `/impeccable document` después del primer build
direction: "La usual" (estándar de categoría, ejecutado con máxima fidelidad)
craft-bar: Splitwise, Apple Wallet, Revolut (por confirmar)
---

# Jujutsu — Guía de diseño

Una app de cuentas limpia y conocida, sin disfraz: fondo claro, un acento, números grandes y verde/rojo solo donde significan algo. La personalidad vive en la voz ("Juan le debe a Juliana") y en el acabado, no en la decoración.

## 1. Principios

1. **El saldo manda.** Es lo primero que se ve, en lenguaje humano y en un solo número.
2. **Anotar en 10 segundos.** Botón principal siempre al alcance del pulgar; el formulario abre con el monto enfocado.
3. **Familiar antes que original.** Controles estándar (botones, inputs, segmentados, hojas inferiores). Nada que haya que aprender.
4. **Calma.** Mucho aire, una sola jerarquía clara, cero ruido visual.

## 2. Color — estrategia *Restrained*

Neutros con un leve tinte verde + un acento verde esmeralda. Verde y rojo se reservan para el estado del saldo y nunca decoran.

| Token | Claro | Oscuro | Uso |
|---|---|---|---|
| `--bg` | `#F6F8F7` | `#0B110F` | Fondo de la app |
| `--surface` | `#FFFFFF` | `#131B18` | Tarjetas, hojas inferiores |
| `--border` | `#E1E6E3` | `#23302A` | Divisores, bordes de input |
| `--text` | `#0F1A16` | `#EEF5F1` | Texto principal, montos |
| `--text-muted` | `#5A6B64` | `#93A59C` | Fechas, observaciones, etiquetas |
| `--accent` | `#0A7C55` | `#3DDC97` | Botón "Anotar", foco, selección |
| `--accent-soft` | `#E2F4EB` | `#123526` | Fondo de chips/segmentado activo |
| `--positive` | = acento | = acento | "Te deben" / a paz y salvo |
| `--negative` | `#F04438` | `#F97066` | "Debes" |

Contraste mínimo AA (4.5:1 texto, 3:1 componentes). El modo oscuro sigue al sistema.

**Iniciales de persona:** avatar circular con inicial — **J** de Juliana sobre `#FCE7F3`/`#BE185D`, **J** de Juan sobre `#E0F2FE`/`#0369A1`. Es el único color "personal" y sirve para distinguir quién hizo qué en el historial.

## 3. Tipografía

**Display — [Gabarito](https://fonts.google.com/specimen/Gabarito)** (600–800) para el logo, los títulos, el saldo, el monto y el teclado numérico.

**Texto — fuente del sistema** (rápida, nativa en cada celular) para todo lo demás:

```css
font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
font-variant-numeric: tabular-nums; /* en todos los montos */
```

| Rol | Tamaño / alto de línea | Peso |
|---|---|---|
| Monto al anotar (Gabarito) | 88 → 36, se ajusta al ancho | 800 |
| Saldo (Gabarito) | 52 / 56 | 800 |
| Título de sección (Gabarito) | 22 / 28 | 700 |
| Monto en lista | 17 / 22 | 600 |
| Cuerpo | 16 / 24 | 400 |
| Secundario (fecha, observación) | 14 / 20 | 400 |
| Etiqueta / overline | 12 / 16 | 600, mayúsculas, +0.04em |

Montos siempre como `$ 45.000` (COP, separador de miles con punto, sin decimales).

## 4. Espaciado, forma y elevación

- Escala de 4 px: `4 · 8 · 12 · 16 · 24 · 32 · 48`.
- Márgenes de pantalla: 16 px; entre secciones: 24–32 px.
- Radios: `8` inputs, `12` filas/chips, `20` tarjeta de saldo y hojas inferiores, `999` botón flotante y avatares.
- Sombras: solo dos — `0 1px 2px rgb(16 24 40 / .06)` (tarjetas) y `0 8px 24px rgb(16 24 40 / .12)` (hoja inferior, botón flotante).
- Áreas táctiles ≥ 44 × 44 px.

## 5. Componentes

**Tarjeta de saldo** — superficie blanca, radio 20, padding 24. Etiqueta `SALDO`, luego frase + número: "Juan le debe a Juliana / **$ 45.000**" con el número en `--negative` o `--positive` según la perspectiva de quien mira ("Debes" / "Te deben"). Si es cero: "Están a paz y salvo ✓" en `--positive`. Debajo, botón secundario "Saldar" que precarga un pago por el total.

**Botón "Anotar"** — primario, `--accent`, texto blanco, alto 52, ancho completo fijo abajo (zona del pulgar) o FAB redondo de 56 px.

**Hoja "Anotar movimiento"** (bottom sheet):
1. Control segmentado: `Gasto compartido · Deuda · Pago`.
2. Monto grande (input numérico, 32 px, enfocado al abrir).
3. Frase autocompletada según el tipo, con los nombres como selectores: "**Juliana** pagó por los dos" / "**Juan** le debe a **Juliana**" / "**Juan** le pagó a **Juliana**". Para gasto compartido, ayuda: "Cada uno: $ 45.000".
4. Observación (opcional, una línea, placeholder "¿De qué fue? ej. mercado").
5. Fecha (hoy por defecto, editable).
6. Botón "Guardar".

**Fila de historial** — avatar de quien registró · descripción ("Mercado" o tipo) · observación en `--text-muted` · monto a la derecha. Agrupado por día ("Hoy", "Ayer", "12 dic"). Tocar abre la misma hoja en modo edición con "Eliminar" en rojo al final.

**Pantalla de entrada** — logo "Jujutsu" + input PIN de 4–6 dígitos → luego dos botones grandes "Soy Juliana" / "Soy Juan". Se recuerda en el dispositivo.

**Estados**
- *Vacío:* "Aún no hay cuentas. Anota el primer gasto." + botón.
- *Cargando:* esqueletos grises de la tarjeta y 3 filas.
- *Sin conexión / error:* banda superior discreta "No se pudo guardar. Reintentar".
- *Guardado:* toast inferior 2 s "Anotado ✓" con "Deshacer".

## 6. Movimiento

Sutil y funcional: hoja inferior entra con 250 ms `cubic-bezier(.2,.8,.2,1)`; el número del saldo cuenta hasta su nuevo valor en 400 ms; filas nuevas aparecen con fade + 8 px. Respetar `prefers-reduced-motion`.

## 7. Voz y textos

Español colombiano, cercano, sin jerga contable.

| Sí | No |
|---|---|
| "Juan le debe a Juliana" | "Balance deudor" |
| "Anotar" | "Crear transacción" |
| "A paz y salvo" | "Saldo: 0" |
| "¿De qué fue?" | "Descripción" |

## 8. Pantallas (v1)

1. **Entrada** (PIN → ¿quién eres?).
2. **Inicio**: tarjeta de saldo + historial + botón "Anotar".
3. **Hoja Anotar/Editar**.

Nada más en la v1.

## 9. Logo

Dos anillos entrelazados: Juliana y Juan, unidos. Arriba pasa el anillo verde, abajo el claro, con un aire parejo en cada cruce. Se construyen con geometría (sin fuentes), así que se ven nítidos a cualquier tamaño.

| Uso | Archivo | Colores |
|---|---|---|
| Favicon (cambia con el tema del sistema) | `app/icons/icon.svg`, `favicon-32.png` | Oscuro: fondo `#0B110F`, anillos `#EEF5F1` + `#3DDC97`. Claro: fondo `#FFFFFF`, anillos `#0F1A16` + `#0A7C55` |
| Pantalla de inicio iPhone / Android | `apple-touch-icon.png`, `icon-192/512.png`, `icon-maskable-512.png` | Versión oscura |
| Dentro de la app (entrada y barra superior) | símbolo `#logo` en `index.html` | `--text` + `--accent`, sigue el tema |
| Uso externo | `brand/jujutsu-icon-{oscuro,claro,adaptable}.svg` y PNG 1024 | — |

Junto al nombre, la marca va a la izquierda de la palabra "Jujutsu" (Gabarito 800, con "jutsu" en el acento).
