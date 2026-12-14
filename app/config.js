// Configuración de Jujutsu. En Amplify, el build reescribe este archivo
// (scripts/escribir-config.mjs). Sin backend, la app funciona en "modo de prueba":
// los datos se guardan solo en este navegador.
window.JUJUTSU_CONFIG = {
  AMPLIFY_BACKEND_URL: "",
  AMPLIFY_BACKEND_KEY: "",
  SUPABASE_URL: "",
  SUPABASE_ANON_KEY: "",
  // Cada clave entra a un perfil (basado en confianza: las claves viven en el cliente).
  PINS: { juan: "0584", juliana: "0944" },
};
