import type { NextRequest } from 'next/server';
import { supabaseAdmin } from '@/lib/busca/rota-auth';

/** Confere o token da pessoa logada. Devolve o id e se é o dono (admin), ou null se a sessão não vale. */
export async function quemChama(req: NextRequest): Promise<{ id: string; email: string | null; admin: boolean } | null> {
  const token = req.headers.get('authorization')?.replace(/^Bearer\s+/i, '');
  if (!token) return null;
  const { data } = await supabaseAdmin.auth.getUser(token);
  if (!data.user) return null;
  const { data: perfil } = await supabaseAdmin.from('profiles').select('role').eq('id', data.user.id).maybeSingle();
  return { id: data.user.id, email: data.user.email ?? null, admin: perfil?.role === 'admin' };
}
