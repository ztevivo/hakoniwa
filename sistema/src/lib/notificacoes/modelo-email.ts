// Modelo dos e-mails de aviso do Homelab (moldura igual à do Money: faixa azul com 箱庭, corpo branco, botão).
// Tabelas e estilos inline: funciona em Gmail, Outlook e celular.

export function esc(v: unknown): string {
  return String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

const COR = '#2c4a8a';
const F_TITULO = "'Plus Jakarta Sans',Arial,Helvetica,sans-serif";
const F_TEXTO = "'Plus Jakarta Sans',Arial,Helvetica,sans-serif";
const F_MONO = "'JetBrains Mono','Courier New',monospace";
const FONTES = '<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;700;800&family=JetBrains+Mono:wght@500;700&display=swap" rel="stylesheet">';

const paragrafos = (texto: string) => esc(texto).split(/\n{2,}/).map((p) => p.replace(/\n/g, '<br>')).join('</p><p style="margin:0 0 12px">');

/** Bloco do aviso de preço-alvo: item, código, loja, alvo e preço em destaque. */
function corpoPrecoAlvo(v: Record<string, string>): string {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6f9fc;border:1px solid #d3dded;border-radius:12px">
<tr><td style="padding:14px 16px 10px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
    <td valign="top">
      <div style="font-family:${F_MONO};font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:#5b6876">Equipamento identificado</div>
      <div style="font-family:${F_TITULO};font-size:16px;font-weight:800;color:#1d232b;margin-top:2px">${esc(v.item_nome || v.titulo)}</div>
    </td>
    ${v.codigo ? `<td valign="top" align="right" style="padding-left:8px"><span style="display:inline-block;font-size:12px;font-weight:600;background:#e4ecf7;color:${COR};border:1px solid #c5d5ec;border-radius:6px;padding:3px 8px;white-space:nowrap">${esc(v.codigo)}</span></td>` : ''}
  </tr></table>
</td></tr>
<tr><td style="padding:0 16px 14px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #e2eaf5"><tr>
    <td valign="bottom" style="padding-top:10px;font-size:13px;color:#5b6876;line-height:1.5">
      ${v.loja ? `Loja: <strong style="color:#1d232b">${esc(v.loja)}</strong><br>` : ''}${v.alvo ? `alvo ${esc(v.alvo)}` : ''}
    </td>
    <td valign="bottom" align="right" style="padding-top:10px;font-family:${F_TITULO};font-size:24px;font-weight:800;color:${COR};white-space:nowrap">${esc(v.preco)}</td>
  </tr></table>
</td></tr></table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:12px;background:#fff8f6;border:1px solid #fae2dc;border-radius:10px">
<tr><td style="padding:10px 12px;font-size:13px;font-weight:600;color:#ad412b;line-height:1.4"><span style="color:#c8553d">&#9432;</span>&nbsp; Confira o código no anúncio antes de comprar.</td></tr></table>${v.evento ? `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:10px;background:#fbf4e6;border:1px solid #efdcb5;border-radius:10px">
<tr><td style="padding:10px 12px;font-size:13px;line-height:1.45;color:#7a5512"><strong>Data comercial: ${esc(v.evento)}.</strong> ${esc(v.evento_nota || '')} Compare com o histórico de preço antes de decidir.</td></tr></table>` : ''}`;
}

export function montarEmail(o: { titulo: string; mensagem: string; link: string | null; botao: string | null; payload: Record<string, unknown> }): string {
  const v: Record<string, string> = {};
  Object.entries(o.payload).forEach(([k, x]) => { if (typeof x === 'string' || typeof x === 'number') v[k] = String(x); });
  const titulo = `<h1 style="font-family:${F_TITULO};font-weight:800;font-size:19px;line-height:1.3;margin:0 0 10px;color:#1d232b">${esc(o.titulo)}</h1>`;
  // 03/12/2026: queda forte e menor preço já visto usam o mesmo bloco de destaque, depois do título e da explicação.
  const comBloco = (o.payload.subtipo === 'homelab.queda_forte' || o.payload.subtipo === 'homelab.menor_preco') && v.preco;
  const corpo = o.payload.subtipo === 'homelab.preco_alvo' && v.preco ? corpoPrecoAlvo(v)
    : comBloco ? `${titulo}<div style="font-size:15px;line-height:1.55;color:#5b6876;margin-bottom:14px">${paragrafos(o.mensagem)}</div>${corpoPrecoAlvo(v)}`
    : `<h1 style="font-family:${F_TITULO};font-weight:800;font-size:19px;line-height:1.3;margin:0 0 10px;color:#1d232b">${esc(o.titulo)}</h1>
       <div style="font-size:15px;line-height:1.55;color:#5b6876"><p style="margin:0 0 12px">${paragrafos(o.mensagem)}</p></div>`;
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${FONTES}</head>
<body style="margin:0;padding:0;background:#f5f2ef">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f2ef;padding:24px 12px">
<tr><td align="center">
  <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;font-family:${F_TEXTO};font-weight:500;color:#1d232b;background:#ffffff;border:1px solid #d9d3c7;border-radius:16px;overflow:hidden;border-collapse:separate">
    <tr><td style="background:${COR};padding:14px 20px;border-radius:15px 15px 0 0">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
        <td style="font-family:${F_MONO};font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:rgba(255,255,255,.8)">Hakoniwa</td>
        <td align="right" style="font-size:12px;color:rgba(255,255,255,.7)">箱庭</td>
      </tr><tr>
        <td style="font-family:${F_TITULO};font-size:18px;font-weight:800;color:#ffffff;padding-top:2px">Homelab</td>
        <td align="right" style="font-size:20px;color:#ffffff;padding-top:2px">☰</td>
      </tr></table>
    </td></tr>
    <tr><td style="padding:22px 24px 8px">${corpo}</td></tr>
    ${o.botao && o.link ? `<tr><td align="center" style="padding:14px 24px 24px">
      <table role="presentation" cellpadding="0" cellspacing="0"><tr><td style="background:${COR};border-radius:999px">
        <a href="${esc(o.link)}" style="display:inline-block;padding:12px 26px;color:#ffffff;text-decoration:none;font-family:${F_TITULO};font-weight:700;font-size:14px">${esc(o.botao)}</a>
      </td></tr></table>
    </td></tr>` : '<tr><td style="padding:0 0 16px"></td></tr>'}
    <tr><td style="background:#fbf9f5;border-top:1px solid #ece7de;padding:14px 24px;font-size:11px;line-height:1.5;color:#5b6876;text-align:center;border-radius:0 0 15px 15px">Escolha por onde receber os avisos em Admin → Avisos · Homelab · enviado automaticamente, não responda este e-mail.</td></tr>
  </table>
</td></tr></table></body></html>`;
}
