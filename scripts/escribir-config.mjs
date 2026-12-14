// Se ejecuta en el build de Amplify: escribe app/config.js con los valores
// públicos que Amplify entrega en cada despliegue.
import { readFileSync, writeFileSync } from "node:fs";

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

// Cada despliegue cambia la versión de los archivos para que el navegador no use una copia vieja.
const index = new URL("../app/index.html", import.meta.url);
const version = (process.env.AWS_COMMIT_ID || Date.now().toString(36)).slice(0, 10);
writeFileSync(index, readFileSync(index, "utf8").replace(/\?v=[\w-]+/g, `?v=${version}`));
console.log(`Versión de archivos: ${version}`);
