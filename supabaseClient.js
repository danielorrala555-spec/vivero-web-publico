// Completar únicamente después de crear el proyecto independiente del vivero.
// Nunca copiar aquí la URL ni la clave del proyecto Akita Elite.
const VIVERO_SUPABASE_URL = "https://zzivyyolvhfbpsvwyput.supabase.co";
const VIVERO_SUPABASE_ANON_KEY = "sb_publishable_kWuFg4KneTaM0oAY1fRK8g_Cl5avIDV";
const MODO_DEMO = false;
const supabaseClient = crearDemoLocal(
 window.supabase.createClient(VIVERO_SUPABASE_URL,VIVERO_SUPABASE_ANON_KEY,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false,storageKey:'vivero-publico-lector'}}),
 window.supabase.createClient(VIVERO_SUPABASE_URL,VIVERO_SUPABASE_ANON_KEY,{auth:{storageKey:'vivero-publico-auth',detectSessionInUrl:false}})
);
