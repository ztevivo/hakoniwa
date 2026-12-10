import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/busca/rota-auth';

// Quais chaves de API estão configuradas no servidor (só diz sim/não; nunca devolve o valor).
export async function GET(req: NextRequest) {
  const token = req.headers.get('authorization')?.replace(/^Bearer\s+/i, '');
  if (!token) return NextResponse.json({ ok: false }, { status: 401 });
  const { data } = await supabaseAdmin.auth.getUser(token);
  if (!data.user) return NextResponse.json({ ok: false }, { status: 401 });
  const { data: perfil } = await supabaseAdmin.from('profiles').select('role').eq('id', data.user.id).maybeSingle();
  if (perfil?.role !== 'admin') return NextResponse.json({ ok: false }, { status: 403 });
  return NextResponse.json({
    ok: true,
    chaves: {
      tavily: !!process.env.TAVILY_API_KEY,
      serpapi: !!process.env.SERPAPI_API_KEY,
      gemini: !!process.env.GEMINI_API_KEY,
      supabase_servico: !!process.env.SUPABASE_SERVICE_ROLE_KEY,
    },
  });
}
