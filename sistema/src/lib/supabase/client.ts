import { createClient } from '@supabase/supabase-js';

// Endereço e chave pública do seu projeto Supabase, vindos das variáveis de ambiente (veja .env.example).
// Sem elas, aponta para o Supabase local (`supabase start`), só para o build não quebrar.
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || 'http://127.0.0.1:54321';
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'defina-NEXT_PUBLIC_SUPABASE_ANON_KEY';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
