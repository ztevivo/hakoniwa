// Garimpo — busca de preços e fotos na internet (out17). Só servidor (rotas /api/garimpo/*).
//
// Preços: a IA (Gemini com busca Google) lista ofertas do item em lojas brasileiras. Depois cada link
// é aberto no servidor para CONFERIR o preço na própria página (JSON-LD, metas de preço). Resultado:
//   pagina     — o preço da página bate com o da busca (±3%)
//   divergente — a página mostra outro preço (vale o da página, a busca pode estar velha)
//   sem_pagina — a loja bloqueou a leitura: fica o preço da busca, para conferir abrindo o link
// Nada vai para o histórico do item sozinho: a pessoa confere e registra.
//
// Fotos: a IA aponta páginas do produto (fabricante, lojas); o servidor abre cada página e pega a
// foto principal publicada (og:image / JSON-LD image). Links das fontes reais da busca também entram.

import type { SupabaseClient } from '@supabase/supabase-js';
import { chamarGemini, parseJsonIA } from '@/lib/ia/gemini';
import { lerNumero, similaridade } from '@/lib/busca/anuncio-ia';
import { serpImagens, serpShopping, tavilyBuscar, temSerpApi, temTavily } from '@/lib/busca/provedores-busca';

export interface ItemBusca {
  id: string;
  nome: string;
  marca: string | null;
  codigo: string | null;
  ean: string | null;
  campos: Record<string, unknown> | null;
  unidades_por_caixa?: number | null;
}

export interface OfertaWeb {
  loja: string | null;
  titulo: string | null;
  url: string | null;
  imagem: string | null;
  preco: number;
  frete: number | null;
  unidades: number;
  precoUnitario: number;
  condicao: string | null;
  confirmacao: 'pagina' | 'divergente' | 'sem_pagina';
  precoPagina: number | null;
  /** Preço "De" (riscado / de lista) lido da página, quando maior que o preço atual. */
  precoDe?: number | null;
  similaridade: number | null;
}

export interface FotoCandidata {
  imagem: string;
  pagina: string | null;
  loja: string | null;
  titulo: string | null;
}

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36';

/** Só endereços públicos http(s) — nada de localhost, IP interno ou outra porta estranha. */
export function urlPublica(u: string | null | undefined): string | null {
  if (!u || typeof u !== 'string') return null;
  try {
    const url = new URL(u.trim());
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    const h = url.hostname.toLowerCase();
    if (h === 'localhost' || h.endsWith('.local') || h.endsWith('.internal') || !h.includes('.')) return null;
    if (/^\d+\.\d+\.\d+\.\d+$/.test(h)) {
      const [a, b] = h.split('.').map(Number);
      if (a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168)) return null;
    }
    if (h.startsWith('[')) return null;
    if (url.port && !['80', '443'].includes(url.port)) return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function lojaDaUrl(u: string | null): string | null {
  if (!u) return null;
  try {
    return new URL(u).hostname.replace(/^www\./, '');
  } catch {
    return null;
  }
}

/** Abre uma página (com navegador "de verdade" no cabeçalho). null se não abrir ou não for HTML. */
export async function abrirPagina(url: string, ms = 7000): Promise<{ html: string; urlFinal: string } | null> {
  const segura = urlPublica(url);
  if (!segura) return null;
  try {
    const r = await fetch(segura, {
      signal: AbortSignal.timeout(ms),
      redirect: 'follow',
      headers: { 'User-Agent': UA, 'Accept-Language': 'pt-BR,pt;q=0.9,en;q=0.8', Accept: 'text/html,application/xhtml+xml' },
    });
    if (!r.ok || !(r.headers.get('content-type') || '').includes('html')) return null;
    const html = (await r.text()).slice(0, 1_500_000);
    return { html, urlFinal: urlPublica(r.url) || segura };
  } catch {
    return null;
  }
}

const decodificar = (s: string) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&#x2F;/gi, '/').trim();

function meta(html: string, nomes: string[]): string | null {
  for (const n of nomes) {
    const re1 = new RegExp(`<meta[^>]+(?:property|name|itemprop)=["']${n}["'][^>]*content=["']([^"']+)["']`, 'i');
    const re2 = new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]*(?:property|name|itemprop)=["']${n}["']`, 'i');
    const m = re1.exec(html) || re2.exec(html);
    if (m?.[1]) return decodificar(m[1]);
  }
  return null;
}

/** Objetos JSON-LD da página (achatados: @graph e listas). */
function jsonLd(html: string): Record<string, unknown>[] {
  const saida: Record<string, unknown>[] = [];
  const re = /<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi;
  let m: RegExpExecArray | null;
  const add = (v: unknown) => {
    if (Array.isArray(v)) v.forEach(add);
    else if (v && typeof v === 'object') {
      const o = v as Record<string, unknown>;
      saida.push(o);
      if (o['@graph']) add(o['@graph']);
    }
  };
  while ((m = re.exec(html)) && saida.length < 30) {
    try {
      add(JSON.parse(m[1].trim()));
    } catch {
      /* JSON-LD quebrado: ignora */
    }
  }
  return saida;
}

const ehProduto = (o: Record<string, unknown>) => String(o['@type'] || '').toLowerCase().includes('product');

/** Preço publicado na página (JSON-LD Product/Offer ou metas de preço), em BRL. */
export function precoDaPagina(html: string): number | null {
  for (const o of jsonLd(html).filter(ehProduto)) {
    const ofertas = Array.isArray(o.offers) ? o.offers : o.offers ? [o.offers] : [];
    for (const of of ofertas as Record<string, unknown>[]) {
      const moeda = String(of.priceCurrency || 'BRL').toUpperCase();
      if (moeda !== 'BRL') continue;
      const p = lerNumero(of.price ?? of.lowPrice);
      if (p && p > 0) return Math.round(p * 100) / 100;
    }
  }
  const moedaMeta = (meta(html, ['product:price:currency', 'og:price:currency']) || 'BRL').toUpperCase();
  if (moedaMeta !== 'BRL') return null;
  const p = lerNumero(meta(html, ['product:price:amount', 'og:price:amount', 'price']));
  return p && p > 0 ? Math.round(p * 100) / 100 : null;
}

/**
 * Preço "De" (riscado) da página, só quando dá para ler com segurança: JSON-LD com priceSpecification de lista
 * (ListPrice/StrikethroughPrice), etiqueta de preço original (og/product:original_price) ou o texto
 * "De R$ X por R$ Y". Volta nulo se não for maior que o preço atual.
 */
export function precoDeDaPagina(html: string, atual: number | null): number | null {
  const ok = (v: number | null) => (v && atual && v > atual * 1.01 && v < atual * 10 ? Math.round(v * 100) / 100 : null);
  for (const o of jsonLd(html).filter(ehProduto)) {
    const ofertas = Array.isArray(o.offers) ? o.offers : o.offers ? [o.offers] : [];
    for (const of of ofertas as Record<string, unknown>[]) {
      const specs = Array.isArray(of.priceSpecification) ? of.priceSpecification : of.priceSpecification ? [of.priceSpecification] : [];
      for (const sp of specs as Record<string, unknown>[]) {
        if (/ListPrice|StrikethroughPrice|SRP/i.test(String(sp.priceType || ''))) {
          const v = ok(lerNumero(sp.price));
          if (v) return v;
        }
      }
    }
  }
  const m = ok(lerNumero(meta(html, ['product:original_price:amount', 'og:original_price:amount', 'product:sale_price_original'])));
  if (m) return m;
  const texto = html.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');
  const r = /\bde\s*:?\s*R\$\s*([\d.]+,\d{2})\s*(?:por|\|)\s*:?\s*R\$\s*([\d.]+,\d{2})/i.exec(texto);
  if (r) {
    const de = lerNumero(r[1]); const por = lerNumero(r[2]);
    if (de && por && atual && Math.abs(por - atual) / atual <= 0.03) return ok(de);
  }
  return null;
}

/** Foto principal da página (og:image, twitter:image ou image do JSON-LD do produto). */
export function fotoDaPagina(html: string, base: string): string | null {
  const absoluta = (u: string | null) => {
    if (!u) return null;
    try {
      return urlPublica(new URL(decodificar(u), base).toString());
    } catch {
      return null;
    }
  };
  const og = absoluta(meta(html, ['og:image:secure_url', 'og:image', 'twitter:image', 'twitter:image:src']));
  if (og) return og;
  for (const o of jsonLd(html).filter(ehProduto)) {
    const img = Array.isArray(o.image) ? o.image[0] : o.image;
    const u = typeof img === 'string' ? img : img && typeof img === 'object' ? String((img as Record<string, unknown>).url || '') : '';
    const abs = absoluta(u || null);
    if (abs) return abs;
  }
  return null;
}

export function tituloDaPagina(html: string): string | null {
  return meta(html, ['og:title', 'twitter:title']) || decodificar(/<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1] || '') || null;
}

export function descreverItem(item: ItemBusca): string {
  const campos = Object.entries(item.campos || {})
    .filter(([, v]) => v !== null && v !== '' && typeof v !== 'object')
    .slice(0, 12)
    .map(([k, v]) => `${k}: ${v}`)
    .join('; ');
  return [
    `Nome: ${item.nome}`,
    item.marca ? `Marca: ${item.marca}` : '',
    item.codigo ? `Código/número: ${item.codigo}` : '',
    item.ean ? `EAN/código de barras: ${item.ean}` : '',
    campos ? `Características: ${campos}` : '',
    item.unidades_por_caixa && item.unidades_por_caixa > 1 ? `Vendido também em caixa com ${item.unidades_por_caixa} unidades` : '',
  ].filter(Boolean).join('\n');
}

/** Links reais das fontes da busca (o Google devolve um endereço de redirecionamento): segue até a página final. */
async function resolverFontes(fontes: { titulo: string; url: string }[], max = 6): Promise<string[]> {
  const urls = await Promise.all(
    fontes.slice(0, max).map(async (f) => {
      const u = urlPublica(f.url);
      if (!u) return null;
      try {
        const r = await fetch(u, { method: 'GET', redirect: 'follow', signal: AbortSignal.timeout(5000), headers: { 'User-Agent': UA } });
        return urlPublica(r.url);
      } catch {
        return null;
      }
    }),
  );
  return Array.from(new Set(urls.filter((u): u is string => !!u && !u.includes('vertexaisearch'))));
}

type OpBusca = { admin: SupabaseClient; userId: string | null; empresaId: string; funcao: string; rota: string; permitirSerp?: boolean };

export type BrutaOferta = { loja?: unknown; titulo?: unknown; preco?: unknown; unidades?: unknown; frete?: unknown; condicao?: unknown; url?: unknown };

/** Ofertas lidas (IA ou provedor) → abre cada link e confere o preço na página da loja. */
export async function conferirBrutas(brutas: BrutaOferta[], item: ItemBusca): Promise<(OfertaWeb | null)[]> {
  const ofertas = await Promise.all(
    brutas.map(async (b): Promise<OfertaWeb | null> => {
      const preco = lerNumero(b.preco);
      if (!preco || preco <= 0) return null;
      const unidades = Math.max(1, Math.round(lerNumero(b.unidades) || 1));
      const frete = (() => { const f = lerNumero(b.frete); return f !== null && f >= 0 ? Math.round(f * 100) / 100 : null; })();
      let url = urlPublica(typeof b.url === 'string' ? b.url : null);
      let titulo = typeof b.titulo === 'string' && b.titulo.trim() ? b.titulo.trim().slice(0, 300) : null;
      let imagem: string | null = null;
      let precoPagina: number | null = null;
      let precoDe: number | null = null;
      let confirmacao: OfertaWeb['confirmacao'] = 'sem_pagina';
      if (url) {
        const pg = await abrirPagina(url);
        if (pg) {
          url = pg.urlFinal;
          precoPagina = precoDaPagina(pg.html);
          precoDe = precoDeDaPagina(pg.html, precoPagina);
          imagem = fotoDaPagina(pg.html, pg.urlFinal);
          titulo = tituloDaPagina(pg.html)?.slice(0, 300) || titulo;
          if (precoPagina) confirmacao = Math.abs(precoPagina - preco) / preco <= 0.03 ? 'pagina' : 'divergente';
        }
      }
      const valor = confirmacao === 'divergente' && precoPagina ? precoPagina : Math.round(preco * 100) / 100;
      const sim = titulo ? similaridade(titulo, item.nome, [item.ean]) : null;
      return {
        loja: (typeof b.loja === 'string' && b.loja.trim() ? b.loja.trim().slice(0, 120) : null) || lojaDaUrl(url),
        titulo,
        url,
        imagem,
        preco: valor,
        frete,
        unidades,
        precoUnitario: Math.round(((valor + (frete || 0)) / unidades) * 100) / 100,
        condicao: typeof b.condicao === 'string' ? b.condicao.toLowerCase().slice(0, 20) : null,
        confirmacao,
        precoPagina,
        precoDe,
        similaridade: sim,
      };
    }),
  );
  return ofertas;
}



/** Só Gemini com busca Google (exige faturamento na chave). */
async function buscarOfertasGemini(op: OpBusca, item: ItemBusca): Promise<{ ok: true; ofertas: OfertaWeb[]; aviso: string | null } | { ok: false; motivo: string; status: number }> {
  const prompt = `Você ajuda uma loja brasileira de colecionáveis (Funko, figuras, cards, mangás, games, blind boxes) a pesquisar PREÇOS DE COMPRA.
Pesquise na internet ofertas À VENDA AGORA no Brasil do produto abaixo — Mercado Livre, Amazon.com.br, Shopee, Magalu, Americanas, lojas especializadas e distribuidores.

PRODUTO
${descreverItem(item)}

REGRAS
- Só ofertas do MESMO produto (mesmo número/edição/versão). Produto parecido, outra versão, acessório ou "compatível" NÃO entra.
- "preco": valor em R$ do anúncio (à vista, preço atual — não o riscado). Número com ponto decimal.
- "unidades": quantas unidades o preço cobre (1 se for unidade; 6 se for caixa com 6; kit com 3 = 3).
- "frete": valor se aparecer (grátis = 0), senão null.
- "condicao": "novo", "usado" ou null.
- "url": o link da página do produto exatamente como aparece na busca. Se não tiver o link, null. NUNCA invente link.
- Não invente preço. Se não achar nada confiável, devolva a lista vazia.
- No máximo 8 ofertas, da mais barata para a mais cara.

Responda SOMENTE com JSON válido, sem texto antes ou depois:
{"ofertas":[{"loja":"...","titulo":"...","preco":0,"unidades":1,"frete":null,"condicao":"novo","url":"https://..."}],"observacoes":"..."}`;

  const r = await chamarGemini({
    admin: op.admin, funcao: op.funcao, userId: op.userId, empresaId: op.empresaId, rota: op.rota,
    tipoDado: 'garimpo_busca_web', parts: [{ text: prompt }], comBusca: true,
  });
  if (!r.ok) return { ok: false, motivo: r.motivo, status: r.status };

  type Bruta = BrutaOferta;
  const json = parseJsonIA<{ ofertas?: Bruta[]; observacoes?: string }>(r.texto);
  const brutas = Array.isArray(json?.ofertas) ? json!.ofertas!.slice(0, 8) : [];
  const ofertas = await conferirBrutas(brutas, item);
  const lista = ofertas.filter((o): o is OfertaWeb => !!o).sort((a, b) => a.precoUnitario - b.precoUnitario);
  const aviso = lista.length === 0
    ? 'A busca não achou oferta confiável deste item agora. Tente de novo mais tarde ou complete o nome/características do item.'
    : r.semBusca
      ? 'A busca Google da IA atingiu o limite de hoje: estes preços vieram sem pesquisa nova — confira tudo antes de registrar.'
      : (typeof json?.observacoes === 'string' && json.observacoes.trim() ? json.observacoes.trim().slice(0, 400) : null);
  return { ok: true, ofertas: lista, aviso };
}

/** Só Gemini com busca Google (exige faturamento na chave). */
async function buscarFotosGemini(op: OpBusca, item: ItemBusca): Promise<{ ok: true; fotos: FotoCandidata[] } | { ok: false; motivo: string; status: number }> {
  const prompt = `Pesquise na internet páginas do produto abaixo que tenham FOTO do produto: site do fabricante, lojas oficiais, Amazon, Mercado Livre, lojas especializadas.

PRODUTO
${descreverItem(item)}

Só páginas do MESMO produto (mesmo número/edição/versão). Devolva os links exatamente como aparecem na busca — nunca invente link.
Responda SOMENTE com JSON válido:
{"paginas":[{"url":"https://...","loja":"...","titulo":"..."}]}`;

  const r = await chamarGemini({
    admin: op.admin, funcao: op.funcao, userId: op.userId, empresaId: op.empresaId, rota: op.rota,
    tipoDado: 'garimpo_busca_web', parts: [{ text: prompt }], comBusca: true, permitirSemBusca: false,
  });
  if (!r.ok) return { ok: false, motivo: r.motivo, status: r.status };
  const json = parseJsonIA<{ paginas?: { url?: unknown; loja?: unknown; titulo?: unknown }[] }>(r.texto);
  const daIA = (Array.isArray(json?.paginas) ? json!.paginas! : [])
    .map((p) => urlPublica(typeof p.url === 'string' ? p.url : null))
    .filter((u): u is string => !!u);
  const dasFontes = await resolverFontes(r.grounding);
  const paginas = Array.from(new Set([...daIA, ...dasFontes])).slice(0, 10);

  const achadas = await Promise.all(
    paginas.map(async (url): Promise<FotoCandidata | null> => {
      const pg = await abrirPagina(url, 6000);
      if (!pg) return null;
      const imagem = fotoDaPagina(pg.html, pg.urlFinal);
      if (!imagem) return null;
      const titulo = tituloDaPagina(pg.html);
      if (titulo && similaridade(titulo, item.nome, [item.ean]) < 0.3) return null;
      return { imagem, pagina: pg.urlFinal, loja: lojaDaUrl(pg.urlFinal), titulo: titulo?.slice(0, 200) || null };
    }),
  );
  const vistas = new Set<string>();
  const fotos = achadas.filter((f): f is FotoCandidata => {
    if (!f || vistas.has(f.imagem)) return false;
    vistas.add(f.imagem);
    return true;
  });
  return { ok: true, fotos: fotos.slice(0, 8) };
}

/** Baixa uma imagem pública (até 8 MB). */
export async function baixarImagem(url: string): Promise<{ bytes: ArrayBuffer; tipo: string; extensao: string } | null> {
  const segura = urlPublica(url);
  if (!segura) return null;
  try {
    const r = await fetch(segura, { signal: AbortSignal.timeout(12000), redirect: 'follow', headers: { 'User-Agent': UA, Accept: 'image/*' } });
    const tipo = (r.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    if (!r.ok || !tipo.startsWith('image/') || tipo === 'image/svg+xml') return null;
    const bytes = await r.arrayBuffer();
    if (bytes.byteLength < 2000 || bytes.byteLength > 8 * 1024 * 1024) return null;
    const extensao = ({ 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'image/avif': 'avif' } as Record<string, string>)[tipo] || 'jpg';
    return { bytes, tipo, extensao };
  } catch {
    return null;
  }
}

/** Foto principal de cada página (sem IA). */
export async function fotosDasPaginas(urls: string[], item: ItemBusca, exigirParecido = true): Promise<FotoCandidata[]> {
  const achadas = await Promise.all(urls.slice(0, 10).map(async (url): Promise<FotoCandidata | null> => {
    const pg = await abrirPagina(url, 7000);
    if (!pg) return null;
    const imagem = fotoDaPagina(pg.html, pg.urlFinal);
    if (!imagem) return null;
    const titulo = tituloDaPagina(pg.html);
    if (exigirParecido && titulo && similaridade(titulo, item.nome, [item.ean]) < 0.3) return null;
    return { imagem, pagina: pg.urlFinal, loja: lojaDaUrl(pg.urlFinal), titulo: titulo?.slice(0, 200) || null };
  }));
  const vistas = new Set<string>();
  return achadas.filter((f): f is FotoCandidata => {
    if (!f || vistas.has(f.imagem)) return false;
    vistas.add(f.imagem);
    return true;
  });
}

/** Preço publicado em cada página (sem IA). Só entram páginas que mostram o preço em R$. */
export async function ofertasDasPaginas(urls: string[], item: ItemBusca): Promise<OfertaWeb[]> {
  const res = await Promise.all(urls.slice(0, 8).map(async (url): Promise<OfertaWeb | null> => {
    const pg = await abrirPagina(url, 7000);
    if (!pg) return null;
    const preco = precoDaPagina(pg.html);
    if (!preco) return null;
    const titulo = tituloDaPagina(pg.html)?.slice(0, 300) || null;
    return {
      loja: lojaDaUrl(pg.urlFinal), titulo, url: pg.urlFinal, imagem: fotoDaPagina(pg.html, pg.urlFinal),
      preco, frete: null, unidades: 1, precoUnitario: preco, condicao: null, confirmacao: 'pagina', precoPagina: preco,
      precoDe: precoDeDaPagina(pg.html, preco),
      similaridade: titulo ? similaridade(titulo, item.nome, [item.ean]) : null,
    };
  }));
  return res.filter((o): o is OfertaWeb => !!o);
}


// ---------- Orquestração: Tavily → SerpApi → (Gemini com busca, se não houver provedor) ----------

type Resultado<T> = { ok: true; aviso: string | null } & T | { ok: false; motivo: string; status: number };

/** Ofertas do item na internet. Tavily acha as páginas e a IA (sem busca) lê os preços; se vier pouco, o
 *  Google Shopping (SerpApi) completa. Cada link é conferido na página da loja. */
export async function buscarOfertasWeb(op: OpBusca, item: ItemBusca): Promise<Resultado<{ ofertas: OfertaWeb[] }>> {
  if (!temTavily() && !temSerpApi()) return buscarOfertasGemini(op, item);
  const fontes: string[] = [];
  const motivos: string[] = [];
  let ofertas: OfertaWeb[] = [];

  if (temTavily()) {
    const t = await tavilyBuscar(op, `${[item.nome, item.marca].filter(Boolean).join(' ')} preço comprar`, { imagens: false, max: 8 });
    if (!t.ok) motivos.push(t.motivo);
    else if (t.resultados.length) {
      const extraidas = await extrairOfertasDosResultados(op, item, t.resultados);
      if (extraidas.ok) { ofertas = extraidas.ofertas; fontes.push('Tavily'); } else motivos.push(extraidas.motivo);
    }
  }
  if (ofertas.length < 2 && temSerpApi() && op.permitirSerp !== false) {
    const g = await serpShopping(op, [item.nome, item.marca].filter(Boolean).join(' '));
    if (!g.ok) motivos.push(g.motivo);
    else {
      const novas = (await conferirBrutas(g.ofertas, item)).filter((o): o is OfertaWeb => !!o);
      const urls = new Set(ofertas.map((o) => o.url));
      ofertas = ofertas.concat(novas.filter((o) => !urls.has(o.url)));
      if (novas.length) fontes.push('Google Shopping (SerpApi)');
    }
  }
  if (!ofertas.length && motivos.length && !fontes.length) return { ok: false, motivo: motivos.join(' · '), status: 502 };
  ofertas.sort((a, b) => a.precoUnitario - b.precoUnitario);
  const aviso = ofertas.length
    ? `Fonte: ${fontes.join(' + ')}.${motivos.length ? ` (${motivos[0]})` : ''}`
    : 'A busca não achou oferta confiável deste item agora. Confira o nome/características do item ou cole um link.';
  return { ok: true, ofertas: ofertas.slice(0, 12), aviso };
}

/** A IA (sem busca) lê o texto das páginas que o provedor achou e devolve as ofertas. Só links da lista. */
async function extrairOfertasDosResultados(op: OpBusca, item: ItemBusca, resultados: { titulo: string; url: string; conteudo: string }[]): Promise<{ ok: true; ofertas: OfertaWeb[] } | { ok: false; motivo: string }> {
  const lista = resultados.slice(0, 8).map((r, i) => `[${i + 1}] ${r.titulo}\nURL: ${r.url}\n${r.conteudo.slice(0, 1500)}`).join('\n\n');
  const prompt = `Você ajuda uma loja brasileira de colecionáveis a ler PREÇOS DE COMPRA em resultados de busca.

PRODUTO PROCURADO
${descreverItem(item)}

RESULTADOS DA BUSCA (texto das páginas)
${lista}

REGRAS
- Só ofertas do MESMO produto (mesmo número/edição/versão), à venda, em R$. Parecido, outra versão ou acessório NÃO entra.
- "preco": preço atual em R$ que aparece no texto (não o riscado). Se o texto não mostra preço, NÃO inclua.
- "unidades": quantas unidades o preço cobre (1, ou 6 para caixa com 6…).
- "url": copie exatamente a URL do resultado de onde tirou o preço. Nunca invente.
- Não invente nada. Lista vazia se nada servir.

Responda SOMENTE JSON: {"ofertas":[{"loja":"...","titulo":"...","preco":0,"unidades":1,"frete":null,"condicao":"novo","url":"https://..."}]}`;
  const r = await chamarGemini({ admin: op.admin, funcao: op.funcao, userId: op.userId, empresaId: op.empresaId, rota: op.rota, tipoDado: 'garimpo_busca_web', parts: [{ text: prompt }], json: true });
  if (!r.ok) return { ok: false, motivo: r.motivo };
  const json = parseJsonIA<{ ofertas?: BrutaOferta[] }>(r.texto);
  const permitidas = new Set(resultados.map((x) => x.url));
  const brutas = (Array.isArray(json?.ofertas) ? json!.ofertas! : []).filter((b) => typeof b.url === 'string' && permitidas.has(b.url)).slice(0, 8);
  const ofertas = (await conferirBrutas(brutas, item)).filter((o): o is OfertaWeb => !!o);
  return { ok: true, ofertas };
}

/** Fotos do item: imagens e páginas que o Tavily acha; se vier pouco, Google Imagens (SerpApi). */
export async function buscarFotosWeb(op: OpBusca, item: ItemBusca): Promise<Resultado<{ fotos: FotoCandidata[] }>> {
  if (!temTavily() && !temSerpApi()) {
    const g = await buscarFotosGemini(op, item);
    return g.ok ? { ok: true, fotos: g.fotos, aviso: null } : g;
  }
  const consulta = [item.nome, item.marca].filter(Boolean).join(' ');
  const motivos: string[] = [];
  let fotos: FotoCandidata[] = [];
  if (temTavily()) {
    const t = await tavilyBuscar(op, consulta, { imagens: true, max: 6 });
    if (!t.ok) motivos.push(t.motivo);
    else {
      const daPagina = await fotosDasPaginas(t.resultados.map((r) => r.url), item);
      const soltas: FotoCandidata[] = t.imagens.map((u) => ({ imagem: u, pagina: null, loja: lojaDaUrl(u), titulo: null }));
      fotos = [...daPagina, ...soltas];
    }
  }
  if (fotos.length < 3 && temSerpApi()) {
    const g = await serpImagens(op, consulta);
    if (!g.ok) motivos.push(g.motivo); else fotos = fotos.concat(g.fotos);
  }
  const vistas = new Set<string>();
  fotos = fotos.filter((f) => (vistas.has(f.imagem) ? false : (vistas.add(f.imagem), true))).slice(0, 12);
  if (!fotos.length && motivos.length) return { ok: false, motivo: motivos.join(' · '), status: 502 };
  return { ok: true, fotos, aviso: motivos.length ? motivos[0] : null };
}
