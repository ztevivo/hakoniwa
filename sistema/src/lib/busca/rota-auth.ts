// Cliente do Supabase com a chave de serviço (só no servidor: rotas /api).
// Criado só na primeira chamada, para o build não exigir a chave.
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { SUPABASE_URL } from '@/lib/supabase/client';

let cliente: SupabaseClient | null = null;

function obter(): SupabaseClient {
  if (!cliente) {
    const chave = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!chave) throw new Error('SUPABASE_SERVICE_ROLE_KEY não configurada no Vercel.');
    cliente = createClient(SUPABASE_URL, chave, { auth: { persistSession: false } });
  }
  return cliente;
}

export const supabaseAdmin = new Proxy({} as SupabaseClient, {
  get: (_alvo, prop) => {
    const c = obter();
    const v = (c as unknown as Record<string | symbol, unknown>)[prop];
    return typeof v === 'function' ? (v as (...a: unknown[]) => unknown).bind(c) : v;
  },
});
