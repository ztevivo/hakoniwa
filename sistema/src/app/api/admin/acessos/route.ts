import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/busca/rota-auth';
import { quemChama } from '@/lib/servidor/dono';

/**
 * Acesso de clientes aos projetos (só o dono).
 * GET    → contas (sem o dono) e quem acessa cada projeto.
 * POST   { email, projeto_id, papel } → cria a conta do cliente (convite por e-mail para definir a senha) se ainda
 *        não existe, como "cliente", e dá acesso ao projeto.
 * DELETE { user_id, projeto_id } → tira o acesso ao projeto (a conta continua existindo).
 */
async function exigirDono(req: NextRequest) {
  const quem = await quemChama(req);
  return quem?.admin ? quem : null;
}

export async function GET(req: NextRequest) {
  if (!(await exigirDono(req))) return NextResponse.json({ ok: false }, { status: 403 });
  const [{ data: perfis }, { data: membros }] = await Promise.all([
    supabaseAdmin.from('profiles').select('id, email, display_name, role, created_at').order('created_at'),
    supabaseAdmin.from('hl_projeto_membros').select('projeto_id, user_id, papel, criado_em'),
  ]);
  return NextResponse.json({ ok: true, perfis: perfis || [], membros: membros || [] });
}

export async function POST(req: NextRequest) {
  const dono = await exigirDono(req);
  if (!dono) return NextResponse.json({ ok: false }, { status: 403 });
  const corpo = await req.json().catch(() => ({})) as { email?: string; projeto_id?: string; papel?: string };
  const email = (corpo.email || '').trim().toLowerCase();
  const papel = corpo.papel === 'editor' ? 'editor' : 'leitor';
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || !corpo.projeto_id) return NextResponse.json({ ok: false, motivo: 'Informe um e-mail válido e o projeto.' }, { status: 400 });
  const { data: projeto } = await supabaseAdmin.from('hl_projetos').select('id, user_id').eq('id', corpo.projeto_id).maybeSingle();
  if (!projeto || projeto.user_id !== dono.id) return NextResponse.json({ ok: false, motivo: 'Projeto não encontrado.' }, { status: 404 });

  let { data: perfil } = await supabaseAdmin.from('profiles').select('id, role').eq('email', email).maybeSingle();
  let convidado = false;
  if (!perfil) {
    const { data, error } = await supabaseAdmin.auth.admin.inviteUserByEmail(email, { redirectTo: `${req.nextUrl.origin}/reset-password` });
    if (error || !data.user) return NextResponse.json({ ok: false, motivo: `Não consegui criar a conta: ${error?.message || 'erro desconhecido'}` }, { status: 400 });
    await supabaseAdmin.from('profiles').upsert({ id: data.user.id, email, display_name: email.split('@')[0], role: 'cliente' }, { onConflict: 'id' });
    perfil = { id: data.user.id, role: 'cliente' };
    convidado = true;
  }
  if (perfil.id === dono.id) return NextResponse.json({ ok: false, motivo: 'Esse e-mail é o seu.' }, { status: 400 });
  const { error } = await supabaseAdmin.from('hl_projeto_membros').upsert({ projeto_id: projeto.id, user_id: perfil.id, papel }, { onConflict: 'projeto_id,user_id' });
  if (error) return NextResponse.json({ ok: false, motivo: error.message }, { status: 400 });
  return NextResponse.json({ ok: true, convidado });
}

export async function DELETE(req: NextRequest) {
  if (!(await exigirDono(req))) return NextResponse.json({ ok: false }, { status: 403 });
  const corpo = await req.json().catch(() => ({})) as { user_id?: string; projeto_id?: string };
  if (!corpo.user_id || !corpo.projeto_id) return NextResponse.json({ ok: false }, { status: 400 });
  const { error } = await supabaseAdmin.from('hl_projeto_membros').delete().eq('projeto_id', corpo.projeto_id).eq('user_id', corpo.user_id);
  return NextResponse.json({ ok: !error, motivo: error?.message ?? null });
}
