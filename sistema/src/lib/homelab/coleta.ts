// Homelab — regras da coleta automática de preços (nov8_v2). Funções puras, sem rede: testáveis.
//
// Regra do projeto: só vale anúncio do MODELO EXATO. O código do item (ex.: "ER706W",
// "SNV3S/2000G", "M6 12C 12G 32GB 256GB", "XNB 720 BI / 4822010") precisa aparecer no
// título ou no texto do anúncio. " / " separa códigos alternativos do mesmo produto.

const so = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');

/** Formas comuns de escrever o mesmo pedaço do código nos anúncios. */
function variantes(token: string): string[] {
  const t = so(token);
  let m = /^(\d+)c$/.exec(t);
  if (m) return [t, `${m[1]}core`, `${m[1]}nucleo`, `cpude${m[1]}`, `cpu${m[1]}`];
  m = /^(\d+)g$/.exec(t);
  if (m) return [t, `${m[1]}gpu`, `gpude${m[1]}`, `gpu${m[1]}`];
  return t ? [t] : [];
}

/** Texto em minúsculas, sem acento, para casar o código com fronteiras de palavra. */
const baixo = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/** Regex que acha o pedaço do código mesmo escrito com espaço, hífen ou barra entre as letras ("SNV3S/4000G",
 *  "XNB 720 BI"), mas só como palavra inteira: "ER706W" não casa com "ER706W-4G" (outro modelo). */
function casa(pedaco: string, texto: string, estrito = true): number {
  const chars = so(pedaco).split('');
  if (!chars.length) return -1;
  const corpo = chars.map((c) => c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('[^a-z0-9]{0,2}');
  const re = new RegExp(`(?<![a-z0-9])${corpo}${estrito ? '(?![a-z0-9]|-[a-z0-9])' : ''}`);
  const m = re.exec(baixo(texto));
  return m ? m.index : -1;
}

/** Devolve o código achado no texto (para gravar em "código conferido") ou null. */
export function codigoNoTexto(codigo: string | null, texto: string): string | null {
  if (!codigo) return null;
  const alvo = so(texto);
  for (const alt of codigo.split(/\s+\/\s+/)) {
    const tokens = alt.trim().split(/\s+/).filter((x) => so(x));
    if (!tokens.length) continue;
    // Chip sem "Pro" no código não aceita anúncio de chip Pro (M4 24 GB ≠ M4 Pro 24 GB).
    const chip = tokens.map(so).find((x) => /^m\d$/.test(x));
    if (chip && !tokens.some((x) => so(x) === 'pro') && alvo.includes(`${chip}pro`)) continue;
    // 1) o código inteiro, como palavra
    if (casa(alt, texto) >= 0) return alt.trim();
    // 2) cada pedaço como palavra (aceita as formas comuns: "12C" = "CPU de 12 núcleos"). Pedaço de 1 letra
    //    ("(C)" em "LCD (C)") é fraco demais: aí só vale o código inteiro.
    if (tokens.some((tk) => so(tk).length < 2)) continue;
    if (tokens.every((tk) => variantes(tk).some((v, i) => casa(v, texto, i === 0) >= 0))) return alt.trim();
  }
  return null;
}

/** "Suporte para Starlink Mini", "Kit de cabo para ER706W": o código aparece depois de "para" → é acessório. */
export function acessorioDoCodigo(titulo: string | null, codigoAchado: string | null): boolean {
  if (!titulo || !codigoAchado) return false;
  const t = baixo(titulo);
  const pos = casa(codigoAchado.split(/\s+/)[0], titulo, false);
  const para = t.search(/\b(para|p\/|compativel com|for)\s/);
  return para >= 0 && pos > para;
}

const RUIM = /\b(usado|usada|seminovo|seminova|recondicionad|vitrine|open ?box|defeito|pe[çc]as?\b|capa|case para|pel[íi]cula|suporte|mount|montagem|adaptador|bolsa|extensor|carregador)\b/i;

/** Descarta usado, acessório e preço fora da realidade (menos da metade ou mais de 4× o alvo). */
export function ofertaAceitavel(o: { titulo: string | null; preco: number; condicao: string | null }, alvo: number | null): boolean {
  if (!(o.preco > 0)) return false;
  if (o.condicao && o.condicao !== 'novo') return false;
  if (o.titulo && RUIM.test(o.titulo)) return false;
  if (alvo && alvo > 0 && (o.preco < alvo * 0.5 || o.preco > alvo * 4)) return false;
  return true;
}

/** Lojas aceitas (mesma lista da coleta antiga): grandes, com nota fiscal e garantia. Fora delas, nada é gravado. */
export const LOJAS_ACEITAS: { nome: string; dominio: string; soMac?: boolean; semMac?: boolean }[] = [
  { nome: 'Amazon', dominio: 'amazon.com.br' },
  { nome: 'Mercado Livre', dominio: 'mercadolivre.com.br' },
  { nome: 'KaBuM', dominio: 'kabum.com.br' },
  { nome: 'Magalu', dominio: 'magazineluiza.com.br' },
  { nome: 'Casas Bahia', dominio: 'casasbahia.com.br' },
  { nome: 'Pichau', dominio: 'pichau.com.br', semMac: true },
  { nome: 'Terabyte', dominio: 'terabyteshop.com.br', semMac: true },
  { nome: 'Fast Shop', dominio: 'fastshop.com.br', soMac: true },
  { nome: 'Apple', dominio: 'apple.com', soMac: true },
];

/** Domínios da busca para o item (Mac mini tem Apple e Fast Shop; os outros têm Pichau e Terabyte). */
export function dominiosDoItem(ehMac: boolean): string[] {
  return LOJAS_ACEITAS.filter((l) => (ehMac ? !l.semMac : !l.soMac)).map((l) => l.dominio);
}

/** A loja do link está na lista aceita? */
export function lojaAceita(url: string | null, ehMac: boolean): boolean {
  if (!url) return false;
  let host = '';
  try { host = new URL(url).hostname.toLowerCase(); } catch { return false; }
  return dominiosDoItem(ehMac).some((d) => host === d || host.endsWith(`.${d}`));
}

/** Google Shopping (SerpApi) diz a loja pelo nome ("Amazon.com.br", "KaBuM!", "Magazine Luiza"…), não pelo link
 *  (o link costuma ser do próprio Google). Devolve o nome da lista aceita ou null. */
export function lojaAceitaPorNome(fonte: string | null, ehMac: boolean): string | null {
  if (!fonte) return null;
  const f = so(fonte);
  const mapa: [RegExp, string][] = [
    [/^amazon/, 'Amazon'], [/mercadoli[vb]re/, 'Mercado Livre'], [/^kabum/, 'KaBuM'], [/magazineluiza|^magalu/, 'Magalu'],
    [/casasbahia/, 'Casas Bahia'], [/^pichau/, 'Pichau'], [/^terabyte/, 'Terabyte'], [/^fastshop/, 'Fast Shop'], [/^apple(store)?(combr)?$/, 'Apple'],
  ];
  const nome = mapa.find(([re]) => re.test(f))?.[1];
  if (!nome) return null;
  const loja = LOJAS_ACEITAS.find((l) => l.nome === nome)!;
  return (ehMac ? !loja.semMac : !loja.soMac) ? nome : null;
}

/** Nome curto da loja a partir do endereço. */
export function lojaCurta(loja: string | null, url: string | null): string {
  const conhecidas: [RegExp, string][] = [
    [/amazon\./, 'Amazon'], [/mercadolivre|mercadolibre/, 'Mercado Livre'], [/kabum/, 'KaBuM'], [/magazineluiza|magalu/, 'Magalu'],
    [/pichau/, 'Pichau'], [/terabyte/, 'Terabyte'], [/americanas/, 'Americanas'], [/casasbahia/, 'Casas Bahia'],
    [/shopee/, 'Shopee'], [/aliexpress/, 'AliExpress'], [/apple\.com/, 'Apple'], [/fastshop/, 'Fast Shop'], [/carrefour/, 'Carrefour'],
  ];
  const u = (url || '').toLowerCase();
  for (const [re, nome] of conhecidas) if (re.test(u)) return nome;
  if (loja && loja.trim()) return loja.trim().slice(0, 60);
  try { return new URL(url || '').hostname.replace(/^www\./, ''); } catch { return 'Loja'; }
}

/** ASIN de um link da Amazon (…/dp/B0G2KXDJYM, …/gp/product/…). */
export function asinDoLink(url: string | null): string | null {
  if (!url || !/amazon\./i.test(url)) return null;
  const m = /\/(?:dp|gp\/product|gp\/aw\/d)\/([A-Z0-9]{10})(?:[/?#]|$)/i.exec(url);
  return m ? m[1].toUpperCase() : null;
}

/** "Indisponível", "Currently unavailable": sem estoque não vira preço. */
export const semEstoque = (estoque: string | null) => !!estoque && /indispon|unavailable|esgotad|out of stock/i.test(estoque);

export const hojeBelem = () => new Date(Date.now() - 3 * 3600_000).toISOString().slice(0, 10);
export const fmtBRLsimples = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

// ---------- Lojas da coleta (02/12/2026) ----------
// A lista de lojas fica no banco (hl_lojas): preferida, avaliar, aceita ou bloqueada. Só a bloqueada fica de fora;
// loja nova achada pela coleta entra como "avaliar" e continua sendo coletada até o dono decidir.

const LOJAS_CONHECIDAS: [RegExp, string][] = [
  [/amazon/, 'Amazon'], [/mercadoli[vb]re/, 'Mercado Livre'], [/kabum/, 'KaBuM'], [/magazineluiza|^magalu/, 'Magalu'],
  [/casasbahia/, 'Casas Bahia'], [/pichau/, 'Pichau'], [/terabyte/, 'Terabyte'], [/fastshop/, 'Fast Shop'],
  [/^apple(store)?(combr|com)?$/, 'Apple'], [/americanas/, 'Americanas'], [/shopee/, 'Shopee'], [/aliexpress/, 'AliExpress'],
  [/carrefour/, 'Carrefour'], [/submarino/, 'Submarino'], [/pontofrio|^ponto(combr)?$/, 'Ponto'], [/girafa/, 'Girafa'],
];

/** Nome da loja a partir do nome que a busca informa ("KaBuM!", "Amazon.com.br - Seller") ou do endereço. */
export function nomeLoja(fonte: string | null, url: string | null): string | null {
  let host = '';
  try { host = url ? new URL(url).hostname.toLowerCase().replace(/^www\./, '') : ''; } catch { host = ''; }
  if (/(^|\.)google\./.test(host)) host = '';
  const f = so(fonte || '');
  const h = so(host.replace(/\.(com|net|org)(\.br)?$|\.br$/, ''));
  for (const [re, nome] of LOJAS_CONHECIDAS) if ((f && re.test(f)) || (h && re.test(h))) return nome;
  const limpo = (fonte || '').trim().replace(/\s+-\s+.*$/, '').replace(/\s+/g, ' ');
  if (limpo) return limpo.slice(0, 60);
  return host || null;
}

/** Chave da loja no banco: o nome sem acento, espaço nem pontuação. */
export const chaveLoja = (nome: string) => so(nome).slice(0, 60);

export type SituacaoLoja = 'preferida' | 'avaliar' | 'aceita' | 'bloqueada';
