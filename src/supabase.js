
import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = "https://vckkcdvsymkjgcvvvwdu.supabase.co";

// Pegá aquí tu clave pública completa que empieza con sb_publishable_
const SUPABASE_KEY = "PEGAR_TU_CLAVE_sb_publishable_AQUI";sb_publishable_3GN-XlwVLgwSuC33ndM5Ww_yALOFRMS

export const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);
