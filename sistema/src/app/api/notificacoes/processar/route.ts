import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/busca/rota-auth';
import { montarEmail } from '@/lib/notificacoes/modelo-email';
import { escaparHtml, telegram, tokenBot } from '@/lib/notificacoes/telegram';
import { quemChama } from '@/lib/servidor/dono';

export const maxDuration = 60;

type Linha = { id: string; type: string | null; recipient_email: string | null; payload: Record<string, unknown> | null; user_id: string | null };

const TIPO = 'notificacoes';
const contar = (nome: string, ok: boolean) => supabaseAdmin.rpc('api_incrementar', { p_nome: nome, p_tipo_dado: TIPO, p_campo: ok ? 'sucessos_hoje' : 'erros_hoje' });

/**
 * Envia os avisos da fila (notification_queue) por e-mail (Brevo) e Telegram. O sino já recebeu na hora (hl_avisar).
 * Chamada pelo pg_cron (notif_disparar, a cada 5 min, com o segredo do Vault) ou pelo dono no painel (botão "Enviar agora").
 * Se nenhum canal estiver configurado, não mexe na fila (os avisos esperam até as chaves serem colocadas na Vercel).
 */
export async function POST(req: NextRequest) {
  const segredo = req.headers.get('authorization')?.replace(/^Bearer\s+/i, '') || '';
  const { data: okCron } = await supabaseAdmin.rpc('hl_coleta_conferir', { p_segredo: segredo });
  if (!okCron) {
    const quem = await quemChama(req);
    if (!quem?.admin) return NextResponse.json({ ok: false }, { status: 401 });
    // Botão "Enviar aviso de teste" do painel: cria um aviso para o dono e já processa a fila.
    const corpo = await req.json().catch(() => ({})) as { teste?: boolean };
    if (corpo.teste) {
      await supabaseAdmin.rpc('hl_avisar', {
        p_user: quem.id, p_tipo: 'homelab_teste', p_titulo: 'Aviso de teste do Homelab',
        p_corpo: 'Se você recebeu esta mensagem, este canal de avisos está funcionando.', p_link: '/admin', p_chave: 'homelab.teste',
        p_payload: { botao: 'Abrir o painel' },
      });
    }
  }

  const brevoKey = process.env.BREVO_API_KEY || '';
  const remetente = process.env.BREVO_SENDER_EMAIL || '';
  const nomeRemetente = process.env.BREVO_SENDER_NAME || 'Homelab';
  const appUrl = (process.env.APP_URL || req.nextUrl.origin).replace(/\/$/, '');
  const temEmail = !!(brevoKey && remetente);
  const temTelegram = !!tokenBot();
  if (!temEmail && !temTelegram) return NextResponse.json({ ok: true, enviados: 0, motivo: 'Nenhum canal configurado (BREVO_API_KEY/BREVO_SENDER_EMAIL ou TELEGRAM_BOT_TOKEN).' });

  const { data: fontes } = await supabaseAdmin.from('api_fontes').select('nome, ativa').eq('tipo_dado', TIPO);
  const ligada = (n: string) => (fontes || []).find((f) => f.nome === n)?.ativa !== false;

  const { data: fila } = await supabaseAdmin.from('notification_queue').select('id, type, recipient_email, payload, user_id')
    .eq('status', 'pending').order('created_at').limit(20);
  const linhas = (fila || []) as Linha[];
  let enviados = 0;

  for (const l of linhas) {
    const p = l.payload || {};
    const titulo = String(p.titulo || 'Aviso do Homelab');
    const mensagem = String(p.mensagem || '');
    const linkRel = typeof p.link === 'string' ? p.link : '';
    const link = linkRel ? (/^https?:\/\//.test(linkRel) ? linkRel : `${appUrl}${linkRel}`) : null;
    const botao = typeof p.botao === 'string' && p.botao ? p.botao : 'Abrir no Homelab';

    const { data: pref } = l.user_id
      ? await supabaseAdmin.from('notif_preferencias').select('email, telegram').eq('user_id', l.user_id).maybeSingle()
      : { data: null };
    const querEmail = pref?.email !== false;
    const querTelegram = pref?.telegram !== false;

    // ---- e-mail (Brevo)
    let status = 'desligado'; let erro: string | null = null;
    if (querEmail && l.recipient_email) {
      if (!temEmail) status = 'sem_config';
      else if (!ligada('brevo')) status = 'desligado';
      else {
        try {
          const r = await fetch('https://api.brevo.com/v3/smtp/email', {
            method: 'POST', headers: { 'api-key': brevoKey, 'Content-Type': 'application/json', accept: 'application/json' },
            body: JSON.stringify({
              sender: { email: remetente, name: nomeRemetente }, to: [{ email: l.recipient_email }],
              subject: titulo, htmlContent: montarEmail({ titulo, mensagem, link, botao, payload: p }),
            }),
          });
          if (r.ok) { status = 'sent'; enviados++; } else { status = 'failed'; erro = `Brevo ${r.status}: ${(await r.text()).slice(0, 300)}`; }
        } catch (e) { status = 'failed'; erro = e instanceof Error ? e.message : 'Falha de rede'; }
        await contar('brevo', status === 'sent');
      }
    }

    // ---- Telegram
    let tgStatus = 'desligado'; let tgErro: string | null = null;
    if (querTelegram && l.user_id) {
      const { data: tg } = await supabaseAdmin.from('notif_telegram').select('chat_id, ativo').eq('user_id', l.user_id).maybeSingle();
      if (!tg?.chat_id || !tg.ativo) tgStatus = 'sem_vinculo';
      else if (!temTelegram) tgStatus = 'sem_config';
      else if (!ligada('telegram')) tgStatus = 'desligado';
      else {
        const texto = `<b>${escaparHtml(titulo)}</b>\n${escaparHtml(mensagem).slice(0, 3500)}`;
        const r = await telegram('sendMessage', {
          chat_id: tg.chat_id, text: texto, parse_mode: 'HTML', disable_web_page_preview: true,
          ...(link && /^https:\/\//.test(link) ? { reply_markup: { inline_keyboard: [[{ text: botao, url: link }]] } } : {}),
        });
        tgStatus = r.ok ? 'sent' : 'failed'; tgErro = r.ok ? null : (r.description || 'Telegram recusou').slice(0, 300);
        if (r.ok) enviados++;
        await contar('telegram', r.ok);
      }
    }

    await supabaseAdmin.from('notification_queue').update({
      status, erro, telegram_status: tgStatus, telegram_erro: tgErro,
      sent_at: status === 'sent' || tgStatus === 'sent' ? new Date().toISOString() : null,
    }).eq('id', l.id);
  }

  return NextResponse.json({ ok: true, processados: linhas.length, enviados });
}
