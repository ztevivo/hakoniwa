import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/busca/rota-auth';
import { CODIGO_VALIDO, COMANDOS_BOT, escaparHtml, segredoWebhook, telegram } from '@/lib/notificacoes/telegram';
import { fmtBRLsimples } from '@/lib/homelab/coleta';

type Atualizacao = { message?: { text?: string; chat: { id: number; type: string }; from?: { first_name?: string; username?: string } } };

const AJUDA = 'Comandos: /precos itens mais perto do preço-alvo · /status mostra se este chat está ligado · /parar deixa de receber aqui · /start &lt;código&gt; liga este chat à sua conta do Homelab.';

/** Webhook do bot: o Telegram chama a cada mensagem. Só aceita o cabeçalho secreto TELEGRAM_WEBHOOK_SECRET. */
export async function POST(req: NextRequest) {
  const segredo = segredoWebhook();
  if (!segredo || req.headers.get('x-telegram-bot-api-secret-token') !== segredo) return NextResponse.json({ ok: false }, { status: 401 });
  let upd: Atualizacao;
  try { upd = await req.json(); } catch { return NextResponse.json({ ok: true }); }
  const msg = upd.message;
  if (!msg?.text || msg.chat.type !== 'private') return NextResponse.json({ ok: true });
  const chatId = msg.chat.id;
  const [cmd, arg] = msg.text.trim().split(/\s+/, 2);
  const responder = (texto: string) => telegram('sendMessage', { chat_id: chatId, text: texto, parse_mode: 'HTML', disable_web_page_preview: true });

  if (cmd === '/start' || cmd === '/status') await telegram('setMyCommands', { commands: COMANDOS_BOT });

  if (cmd === '/start' && arg) {
    const codigo = arg.toUpperCase();
    if (!CODIGO_VALIDO.test(codigo)) { await responder('Código inválido. Gere um novo em Admin → Avisos → Telegram.'); return NextResponse.json({ ok: true }); }
    const { data: linha } = await supabaseAdmin.from('notif_telegram').select('user_id, codigo_expira').eq('codigo', codigo).maybeSingle();
    if (!linha || !linha.codigo_expira || new Date(linha.codigo_expira).getTime() < Date.now()) {
      await responder('Este código expirou ou não existe. Gere um novo (vale 15 minutos).');
      return NextResponse.json({ ok: true });
    }
    await supabaseAdmin.from('notif_telegram').update({ chat_id: null, ativo: false, updated_at: new Date().toISOString() }).eq('chat_id', chatId).neq('user_id', linha.user_id);
    const nome = msg.from?.username ? `@${msg.from.username}` : msg.from?.first_name || null;
    const { error } = await supabaseAdmin.from('notif_telegram').update({
      chat_id: chatId, nome_telegram: nome, ativo: true, vinculado_em: new Date().toISOString(), codigo: null, codigo_expira: null, updated_at: new Date().toISOString(),
    }).eq('user_id', linha.user_id);
    await responder(error ? 'Não consegui ligar agora. Tente de novo em instantes.' : `✅ Pronto${nome ? `, ${escaparHtml(nome)}` : ''}! Este chat vai receber os avisos do Homelab.\n\n${AJUDA}`);
    return NextResponse.json({ ok: true });
  }

  const { data: atual } = await supabaseAdmin.from('notif_telegram').select('user_id, ativo').eq('chat_id', chatId).maybeSingle();
  if (cmd === '/precos' || cmd === '/preços') {
    if (!atual) { await responder('Este chat não está ligado a nenhuma conta. Gere o código em Admin → Avisos → Telegram.'); return NextResponse.json({ ok: true }); }
    const texto = await resumoPrecos(atual.user_id);
    const site = (process.env.APP_URL || req.nextUrl.origin).replace(/\/$/, '');
    await telegram('sendMessage', {
      chat_id: chatId, text: texto, parse_mode: 'HTML', disable_web_page_preview: true,
      ...(/^https:\/\//.test(site) ? { reply_markup: { inline_keyboard: [[{ text: 'Abrir as compras', url: `${site}/homelab` }]] } } : {}),
    });
    return NextResponse.json({ ok: true });
  }
  if (cmd === '/parar') {
    if (atual) await supabaseAdmin.from('notif_telegram').update({ ativo: false, updated_at: new Date().toISOString() }).eq('chat_id', chatId);
    await responder(atual ? 'Pausado. Para voltar a receber, ligue o Telegram no painel do Homelab.' : 'Este chat não está ligado a nenhuma conta.');
  } else if (cmd === '/status') {
    await responder(!atual ? 'Este chat não está ligado a nenhuma conta.' : atual.ativo ? 'Ligado: os avisos chegam aqui.' : 'Ligado à conta, mas pausado.');
  } else {
    await responder(atual ? AJUDA : `Olá! Para receber os avisos do Homelab aqui, gere o código no painel e mande /start &lt;código&gt;.\n\n${AJUDA}`);
  }
  return NextResponse.json({ ok: true });
}

type LinhaResumo = { item: string; preco: number | string | null; loja: string | null; data: string | null; alvo: number | string | null; dif_pct: number | string | null; total_itens: number };

/** /precos: os itens mais perto do preço-alvo, com o melhor preço atual (último registro de cada loja). */
async function resumoPrecos(userId: string): Promise<string> {
  const { data, error } = await supabaseAdmin.rpc('hl_precos_resumo', { p_user: userId, p_limite: 8 });
  if (error) return 'Não consegui ler os preços agora. Tente de novo em instantes.';
  const linhas = (data || []) as LinhaResumo[];
  if (!linhas.length) return 'Nenhum item em pesquisa de preço (ou todos já foram comprados).';
  const dBR = (d: string) => d.split('-').reverse().slice(0, 2).join('/');
  const itens = linhas.map((l, i) => {
    const nome = escaparHtml(l.item.length > 60 ? `${l.item.slice(0, 58)}…` : l.item);
    if (l.preco === null) return `${i + 1}. ${nome}\n    sem preço coletado ainda`;
    const preco = Number(l.preco);
    const onde = [l.loja, l.data ? dBR(l.data) : null].filter(Boolean).join(', ');
    let alvo = 'sem preço-alvo';
    if (l.alvo !== null && l.dif_pct !== null) {
      const d = Number(l.dif_pct);
      alvo = d <= 0 ? `✅ ${Math.abs(d).toLocaleString('pt-BR')}% abaixo do alvo ${fmtBRLsimples(Number(l.alvo))}`
        : `faltam ${fmtBRLsimples(preco - Number(l.alvo))} (${d.toLocaleString('pt-BR')}% acima do alvo)`;
    }
    return `${i + 1}. ${nome}\n    <b>${fmtBRLsimples(preco)}</b>${onde ? ` · ${escaparHtml(onde)}` : ''}\n    ${alvo}`;
  });
  const total = linhas[0].total_itens;
  return `<b>Preços mais perto do alvo</b> (${linhas.length} de ${total} ${total === 1 ? 'item' : 'itens'} em pesquisa)\n\n${itens.join('\n\n')}\n\n<i>Melhor preço atual de cada item (último registro de cada loja). Confira o código no anúncio antes de comprar.</i>`;
}
