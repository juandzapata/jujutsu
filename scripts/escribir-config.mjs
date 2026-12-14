// Se ejecuta en el build de Amplify: escribe app/config.js con los valores
// públicos que Amplify entrega en cada despliegue.
import { writeFileSync } from "node:fs";

const config = {
  AMPLIFY_BACKEND_URL: process.env.AMPLIFY_BACKEND_URL || "",
  AMPLIFY_BACKEND_KEY: process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY || "",
  SUPABASE_URL: "",
  SUPABASE_ANON_KEY: "",
  PINS: {
    juan: process.env.JUJUTSU_PIN_JUAN || "0584",
    juliana: process.env.JUJUTSU_PIN_JULIANA || "0944",
  },
};

writeFileSync(
  new URL("../app/config.js", import.meta.url),
  `// Generado en el build por scripts/escribir-config.mjs\nwindow.JUJUTSU_CONFIG = ${JSON.stringify(config, null, 2)};\n`
);
console.log(config.AMPLIFY_BACKEND_URL ? `Backend: ${config.AMPLIFY_BACKEND_URL}` : "Sin backend: datos solo en el navegador");
