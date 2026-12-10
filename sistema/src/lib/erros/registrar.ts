// Registro de erros de tela (aparecem no painel de administração, aba Saúde).
import { supabase } from '@/lib/supabase/client';

export async function registrarErro(e: { origem: string; mensagem: string; detalhe?: string | null; contexto?: Record<string, unknown> | null }) {
  try {
    await supabase.from('app_erros').insert([{
      origem: e.origem, mensagem: e.mensagem.slice(0, 500), detalhe: e.detalhe?.slice(0, 4000) ?? null,
      contexto: e.contexto ?? null, rota: typeof window !== 'undefined' ? window.location.pathname : null,
    }]);
  } catch { /* sem registro, segue */ }
}
