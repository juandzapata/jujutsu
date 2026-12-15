// Se ejecuta en el build de Amplify: escribe app/config.js con los valores
// públicos que Amplify entrega en cada despliegue.
import { copyFileSync, readFileSync, writeFileSync } from "node:fs";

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

// Cada despliegue publica los archivos con un nombre nuevo (app.<versión>.js),
// así ni el navegador ni la CDN pueden servir una copia vieja.
const dir = new URL("../app/", import.meta.url);
const commit = /^[0-9a-f]{7,}$/i.test(process.env.AWS_COMMIT_ID || "") ? process.env.AWS_COMMIT_ID.slice(0, 7) + "-" : "";
const version = commit + Date.now().toString(36);
let html = readFileSync(new URL("index.html", dir), "utf8");
for (const file of ["styles.css", "config.js", "app.js"]) {
  const [name, ext] = file.split(".");
  const versioned = `${name}.${version}.${ext}`;
  copyFileSync(new URL(file, dir), new URL(versioned, dir));
  html = html.replace(new RegExp(`${name}\\.${ext}\\?v=[\\w-]+`, "g"), versioned);
}
writeFileSync(new URL("index.html", dir), html);
console.log(`Versión de archivos: ${version}`);
