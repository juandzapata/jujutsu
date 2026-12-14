// Configuración de Jujutsu. En Amplify, el build reescribe este archivo
// (scripts/escribir-config.mjs). Sin backend, la app funciona en "modo de prueba":
// los datos se guardan solo en este navegador.
window.JUJUTSU_CONFIG = {
  AMPLIFY_BACKEND_URL: "",
  AMPLIFY_BACKEND_KEY: "",
  SUPABASE_URL: "",
  SUPABASE_ANON_KEY: "",
  PIN: "1234", // clave compartida (basada en confianza, vive en el cliente)
};
