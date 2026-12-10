import { NextRequest, NextResponse } from 'next/server';
import { COMANDOS_BOT, segredoWebhook, telegram, tokenBot } from '@/lib/notificacoes/telegram';
import { quemChama } from '@/lib/servidor/dono';

/**
 * GET  → { configurado, usuario, email, webhook, token, erro } — o @ do bot vem do Telegram (getMe); nenhuma chave volta para a tela.
 * POST (só o dono) → registra o webhook deste site no bot (setWebhook com TELEGRAM_WEBHOOK_SECRET).
 */
export async function GET() {
  const email = !!(process.env.BREVO_API_KEY && process.env.BREVO_SENDER_EMAIL);
  const webhook = !!segredoWebhook();
  if (!tokenBot()) return NextResponse.json({ configurado: false, usuario: null, email, webhook, token: false, erro: 'TELEGRAM_BOT_TOKEN não encontrado nesta publicação.' });
  const me = await telegram<{ username: string }>('getMe');
  // Situação da entrega das mensagens (dados do próprio Telegram, sem segredo): endereço registrado, fila e último erro.
  const info = me.ok ? await telegram<{ url: string; pending_update_count: number; last_error_date?: number; last_error_message?: string }>('getWebhookInfo') : null;
  const entrega = info?.ok && info.result ? {
    url: info.result.url || null, pendentes: info.result.pending_update_count,
    ultimo_erro: info.result.last_error_message ?? null,
    ultimo_erro_em: info.result.last_error_date ? new Date(info.result.last_error_date * 1000).toISOString() : null,
  } : null;
  // "erro" é a resposta do próprio Telegram (ex.: "Unauthorized" quando o token está errado); nunca contém a chave.
  return NextResponse.json({ configurado: me.ok, usuario: me.result?.username ?? null, email, webhook, token: true, formato_ok: /^\d{5,}:[A-Za-z0-9_-]{30,}$/.test(tokenBot()), segredo_ok: /^[A-Za-z0-9_-]{1,256}$/.test(segredoWebhook()), entrega, erro: me.ok ? null : me.description ?? 'O Telegram recusou.' });
}

export async function POST(req: NextRequest) {
  const quem = await quemChama(req);
  if (!quem?.admin) return NextResponse.json({ ok: false, motivo: 'Só o dono.' }, { status: 403 });
  const segredo = segredoWebhook();
  if (!tokenBot() || !segredo) return NextResponse.json({ ok: false, motivo: 'Faltam TELEGRAM_BOT_TOKEN e/ou TELEGRAM_WEBHOOK_SECRET nas variáveis da Vercel.' }, { status: 400 });
  const url = `${req.nextUrl.origin}/api/notificacoes/telegram/webhook`;
  const r = await telegram('setWebhook', { url, secret_token: segredo, allowed_updates: ['message'], drop_pending_updates: true });
  if (r.ok) await telegram('setMyCommands', { commands: COMANDOS_BOT });
  return NextResponse.json({ ok: r.ok, motivo: r.ok ? null : r.description ?? 'O Telegram recusou.' });
}
