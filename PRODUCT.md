# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

delegated: sitio estático (HTML/CSS/JS sin framework) + `supabase-js` para datos compartidos, instalable en el celular como PWA y hospedable gratis (Vercel o GitHub Pages). Elegido por ser lo más simple de mantener para dos personas.

## Users

Juliana y Juan, una pareja. Cada uno abre la app desde su celular, casi siempre justo después de que alguien pagó algo (el mercado, una cena, un domicilio, un arriendo) para dejar constancia antes de que se olvide. Ocasionalmente la abren para responder "¿quién le debe a quién y cuánto?".

## Product Purpose

Jujutsu lleva las cuentas compartidas de la pareja: registra deudas y pagos entre los dos, cada uno con una observación opcional, y muestra un saldo neto claro. Existe porque se les olvida quién le pagó qué a quién. El éxito es que registrar algo tome menos de 10 segundos y que el saldo se entienda de un vistazo.

## Positioning

No es una app de finanzas ni un Splitwise para grupos: es un cuaderno de confianza para exactamente dos personas. El nombre viene de **Ju**-liana + **Ju**-an. No hay rigor contable, aprobaciones ni disputas; cualquiera puede registrar o corregir.

## Operating Context

- Uso móvil, con una mano, a menudo en la calle o en una fila de caja.
- Ambos ven los mismos datos en tiempo real (Supabase).
- Moneda: pesos colombianos (COP), sin decimales, formato `$ 80.000`.

## Capabilities and Constraints

- **Acceso:** una clave compartida (PIN) protege el enlace; luego se elige "Soy Juliana" / "Soy Juan" y se recuerda en el dispositivo. Sin cuentas ni correos.
- **Tipos de movimiento:**
  - *Deuda directa:* "X le debe $N a Y".
  - *Gasto compartido:* "X pagó $N por los dos" → se divide 50/50 automáticamente.
  - *Pago:* "X le pagó $N a Y" (abona o salda la deuda).
- **Observación:** texto libre opcional en cada movimiento.
- **Saldo:** un único número neto ("Juan le debe $ 45.000 a Juliana" o "Están a paz y salvo").
- **Historial:** lista cronológica, editable y borrable por cualquiera de los dos.
- **Abierto:** recordatorios, categorías y exportar quedan fuera del alcance inicial.

## Brand Commitments

- Nombre: **Jujutsu**. Juego de palabras Ju + Ju; tono cálido, cómplice y ligero, en español colombiano.
- Voz: cercana, sin jerga financiera ("le debe", "pagó", "a paz y salvo").
- Preferencia visual: el estándar de la categoría ("la usual"), limpio y familiar, ejecutado con máxima calidad. Ver DESIGN.md.

## Evidence on Hand

No hay datos reales, logos ni assets. Cualquier dato de demostración debe marcarse como ejemplo.

## Product Principles

1. **Registrar primero, pensar después:** el camino más corto de la app es anotar un movimiento.
2. **Confianza sobre control:** sin validaciones punitivas ni aprobaciones.
3. **Un solo número importa:** el saldo neto siempre visible y en lenguaje humano.
4. **Para dos, no para grupos:** toda la interfaz asume exactamente a Juliana y Juan.

## Accessibility & Inclusion

Tamaños táctiles cómodos para uso con una mano, contraste AA, montos legibles a distancia de brazo.
