// Configuración de Jujutsu.
// Sin SUPABASE_URL / SUPABASE_ANON_KEY la app funciona en "modo de prueba":
// los datos se guardan solo en este navegador.
window.JUJUTSU_CONFIG = {
  SUPABASE_URL: "",
  SUPABASE_ANON_KEY: "",
  PIN: "1234", // clave compartida (basada en confianza, vive en el cliente)
};
