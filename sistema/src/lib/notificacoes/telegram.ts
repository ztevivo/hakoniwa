import { createHash } from 'crypto';

// Telegram: canal de avisos do Homelab. O token fica só em TELEGRAM_BOT_TOKEN (variável da Vercel), nunca no código.

/** Token do bot, limpo de erros comuns ao colar na Vercel: espaços e quebras de linha, aspas e o prefixo "bot". */
export const tokenBot = () => (process.env.TELEGRAM_BOT_TOKEN || '')
  .replace(/\s+/g, '')
  .replace(/^['"]+|['"]+$/g, '')
  .replace(/^bot(?=\d)/i, '');

/**
 * Segredo do webhook no formato que o Telegram aceita (só A-Z, a-z, 0-9, _ e -). O valor da Vercel pode ter qualquer caractere:
 * usamos o SHA-256 dele em hexadecimal (64 caracteres), o mesmo no registro do webhook e na conferência de cada mensagem.
 */
export const segredoWebhook = () => {
  const bruto = (process.env.TELEGRAM_WEBHOOK_SECRET || '').replace(/\s+/g, '').replace(/^['"]+|['"]+$/g, '');
  return bruto ? createHash('sha256').update(bruto).digest('hex') : '';
};

/** Menu de comandos do bot (aparece no botão "Menu" do Telegram). */
export const COMANDOS_BOT = [
  { command: 'precos', description: 'Itens mais perto do preço-alvo' },
  { command: 'status', description: 'Ver se este chat recebe os avisos' },
  { command: 'parar', description: 'Pausar os avisos aqui' },
];

/** Chama um método da Bot API. Devolve { ok, result?, description? } como o Telegram. */
export async function telegram<T = unknown>(metodo: string, corpo: Record<string, unknown> = {}): Promise<{ ok: boolean; result?: T; description?: string }> {
  const token = tokenBot();
  if (!token) return { ok: false, description: 'TELEGRAM_BOT_TOKEN não configurado.' };
  try {
    const r = await fetch(`https://api.telegram.org/bot${token}/${metodo}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo), cache: 'no-store',
    });
    return await r.json();
  } catch (e) {
    return { ok: false, description: e instanceof Error ? e.message : 'Falha de rede.' };
  }
}

export const escaparHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Código de vínculo: 10 caracteres hexadecimais em maiúsculas (gerado por notif_telegram_codigo). */
export const CODIGO_VALIDO = /^[0-9A-F]{10}$/;
