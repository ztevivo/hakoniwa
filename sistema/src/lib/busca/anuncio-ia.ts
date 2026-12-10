// Apoio puro da leitura de anúncio por IA (rota /api/garimpo/ler-anuncio):
// texto da página, número em formato BR, casamento do título com o catálogo e do estado.

export interface ResultadoLerAnuncio {
  titulo: string | null;
  preco: number | null;
  /** Etapa 6: preço riscado ("De") quando o anúncio mostra. */
  preco_de: number | null;
  /** Etapa 6: cupom, Pix, frete grátis ou relâmpago, quando o anúncio mostra. */
  condicao: 'cupom' | 'pix' | 'frete_gratis' | 'relampago' | null;
  condicao_nota: string | null;
  frete: number | null;
  moeda: 'BRL' | 'USD' | 'JPY' | 'CNY' | 'EUR';
  plataforma: string;
  qtd_disponivel: number | null;
  vendedor: string | null;
  url: string | null;
  /** Estado como a IA leu ("lacrado", "usado", "caixa danificada"...). */
  estado_sugerido: string | null;
  /** Estado da empresa que casou com o texto. */
  estado_sugerido_id: string | null;
  /** Melhor item do catálogo (score ≥ 0,5). */
  item_sugerido_id: string | null;
  itens_candidatos: { id: string; nome: string; score: number }[];
  /** Confiança por campo (verde/âmbar/vermelho na tela). */
  confianca: Partial<Record<'titulo' | 'preco' | 'frete' | 'moeda' | 'qtd_disponivel' | 'vendedor' | 'estado', 'alta' | 'media' | 'baixa'>>;
  observacoes: string | null;
  /** De onde veio o conteúdo lido. */
  fonte: 'imagem' | 'pagina' | 'texto_url' | 'texto';
}

export const semAcento = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

const PARADAS = new Set(['de', 'da', 'do', 'das', 'dos', 'e', 'com', 'the', 'of', 'a', 'o', 'em', 'para', 'por', 'novo', 'original', 'pronta', 'entrega', 'frete', 'gratis']);

export function tokens(s: string): string[] {
  return semAcento(s).replace(/[^a-z0-9#/ ]+/g, ' ').replace(/#/g, ' ').split(/\s+/)
    .filter((t) => t.length > 1 || /\d/.test(t)).filter((t) => !PARADAS.has(t));
}

/**
 * Semelhança 0–1 entre o título do anúncio e o nome do item: cobertura dos tokens do
 * item no título (o título de marketplace costuma ter palavras a mais), com bônus quando
 * os números (ex.: #73, 199/165) batem e penalidade quando o número do item não aparece.
 */
export function similaridade(tituloAnuncio: string, nomeItem: string, extras: (string | null | undefined)[] = []): number {
  const ta = new Set(tokens(tituloAnuncio));
  const ti = Array.from(new Set(tokens(nomeItem)));
  if (!ta.size || !ti.length) return 0;
  const comuns = ti.filter((t) => ta.has(t)).length;
  let score = comuns / ti.length;
  const numsItem = ti.filter((t) => /\d/.test(t));
  if (numsItem.length) {
    const batem = numsItem.filter((t) => ta.has(t)).length;
    score = score * 0.7 + (batem / numsItem.length) * 0.3;
    if (batem === 0) score *= 0.6;
  }
  for (const e of extras) {
    if (e && /^\d{8,14}$/.test(e) && tituloAnuncio.includes(e)) score = Math.max(score, 0.99); // EAN no texto
  }
  return Math.round(Math.min(1, score) * 100) / 100;
}

export function sugerirItens<T extends { id: string; nome: string; ean?: string | null; codigo?: string | null }>(titulo: string, itens: T[], quantos = 3): { id: string; nome: string; score: number }[] {
  return itens
    .map((i) => ({ id: i.id, nome: i.nome, score: similaridade(titulo, i.nome, [i.ean]) }))
    .filter((x) => x.score >= 0.3)
    .sort((a, b) => b.score - a.score)
    .slice(0, quantos);
}

/** Casa o estado lido pela IA com os estados da empresa (nome ou sigla). */
export function casarEstado<T extends { id: string; nome: string; sigla?: string | null }>(texto: string | null | undefined, estados: T[]): T | null {
  if (!texto) return null;
  const t = semAcento(texto).trim();
  const exato = estados.find((e) => semAcento(e.nome) === t || (e.sigla && semAcento(e.sigla) === t));
  if (exato) return exato;
  const sinonimos: [RegExp, string][] = [
    [/lacrad|sealed|novo|new|nib|mint in box|misb/, 'lacrado'],
    [/caixa (danificada|amassada)|box damage|damaged box/, 'caixa danificada'],
    [/loose|sem caixa|out of box|oob/, 'sem caixa'],
    [/cib|completo/, 'completo'],
    [/graduad|psa|bgs|cgc/, 'graduado'],
    [/usad|used|seminovo/, 'usado'],
  ];
  for (const [re, alvo] of sinonimos) {
    if (re.test(t)) {
      const e = estados.find((x) => semAcento(x.nome).startsWith(alvo));
      if (e) return e;
    }
  }
  return estados.find((e) => t.includes(semAcento(e.nome)) || semAcento(e.nome).includes(t)) || null;
}

/** "R$ 1.234,56" / "1,234.56" / "96" → número. */
export function lerNumero(v: unknown): number | null {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  if (typeof v !== 'string') return null;
  let s = v.replace(/[^\d.,-]/g, '');
  if (!s) return null;
  const ultVirg = s.lastIndexOf(',');
  const ultPonto = s.lastIndexOf('.');
  if (ultVirg > ultPonto) s = s.replace(/\./g, '').replace(',', '.');
  else s = s.replace(/,/g, '');
  const n = parseFloat(s);
  return Number.isFinite(n) ? n : null;
}

/** Texto útil de uma página HTML (título, metas og:/price e o corpo sem scripts), limitado. */
export function textoDaPagina(html: string, limite = 15000): string {
  const metas: string[] = [];
  const reMeta = /<meta[^>]+(?:property|name|itemprop)=["']([^"']+)["'][^>]*content=["']([^"']*)["'][^>]*>/gi;
  let m: RegExpExecArray | null;
  while ((m = reMeta.exec(html)) && metas.length < 40) {
    if (/title|price|currency|description|availability|brand|seller/i.test(m[1])) metas.push(`${m[1]}: ${m[2]}`);
  }
  const ld: string[] = [];
  const reLd = /<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi;
  while ((m = reLd.exec(html)) && ld.length < 5) ld.push(m[1].trim().slice(0, 3000));
  const titulo = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1]?.trim() || '';
  const corpo = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
  return [`TÍTULO: ${titulo}`, metas.join('\n'), ld.length ? `JSON-LD:\n${ld.join('\n')}` : '', `TEXTO: ${corpo}`]
    .filter(Boolean).join('\n').slice(0, limite);
}

/** Texto legível a partir da própria URL (slug) quando a página não abre. */
export function textoDaUrl(url: string): string {
  try {
    const u = new URL(/^https?:\/\//i.test(url) ? url : `https://${url}`);
    return `${u.hostname} ${decodeURIComponent(u.pathname).replace(/[-_/]+/g, ' ')}`.replace(/\s+/g, ' ').trim();
  } catch {
    return url;
  }
}
