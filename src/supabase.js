import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = "https://vckkcdvsymkjgcvvvwdu.supabase.co";

const SUPABASE_KEY = "PEGAR_AQUI_LA_CLAVE_ANON_PUBLICA";

export const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);
