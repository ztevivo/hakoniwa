// Provedores de busca na internet do Garimpo (out17) — só servidor.
//   Tavily  (TAVILY_API_KEY):  principal. Grátis: 1.000 créditos/mês (busca básica = 1 crédito).
//   SerpApi (SERPAPI_API_KEY): segunda opção — Google Shopping (preços) e Google Imagens (fotos), Brasil.
//                              Grátis: 250 buscas/mês, por isso só entra quando o Tavily traz pouco.
// Cada chamada fica no log do Admin (ia_chamadas_log), separada por função e provedor.
// As chaves ficam só nas variáveis de ambiente do servidor (Vercel); nunca no código nem no banco.

import type { SupabaseClient } from '@supabase/supabase-js';
import { funcaoIAAtiva } from '@/lib/ia/gemini';

type Op = { admin: SupabaseClient; userId: string | null; empresaId: string | null; funcao: string };

export const temTavily = () => !!process.env.TAVILY_API_KEY;
export const temSerpApi = () => !!process.env.SERPAPI_API_KEY;

/** Função do Garimpo → tipo de dado no Controle de API do Admin (api_fontes). */
const TIPO_DADO: Record<string, string> = {
  'garimpo.buscar_precos': 'garimpo_busca_precos',
  'garimpo.buscar_fotos': 'garimpo_busca_fotos',
  'garimpo.monitorar_precos': 'garimpo_monitor_precos',
  'fichario.novidades': 'fichario_novidades',
  'homelab.coletar_precos': 'homelab_coleta_precos',
};
const tipoDado = (funcao: string) => TIPO_DADO[funcao] || 'garimpo_busca_precos';

/** Fonte desligada no Controle de API? (sem cadastro = liberada) */
export async function fonteAtiva(admin: SupabaseClient, nome: 'tavily' | 'serpapi', funcao: string): Promise<boolean> {
  const { data, error } = await admin.from('api_fontes').select('ativa').eq('nome', nome).eq('tipo_dado', tipoDado(funcao)).maybeSingle();
  if (error || !data) return true;
  return (data as { ativa: boolean }).ativa;
}

async function contar(op: Op, nome: 'tavily' | 'serpapi', sucesso: boolean) {
  try {
    await op.admin.rpc('api_incrementar', { p_nome: nome, p_tipo_dado: tipoDado(op.funcao), p_campo: sucesso ? 'sucessos_hoje' : 'erros_hoje' });
  } catch (e) {
    console.error('Contador do Controle de API não atualizado:', e);
  }
}

async function registrar(op: Op, provedor: 'tavily' | 'serpapi', modelo: string, status: number, inicio: number, mensagem: string | null) {
  await contar(op, provedor, status === 200);
  try {
    await op.admin.from('ia_chamadas_log').insert([{
      id: crypto.randomUUID(), funcao_chave: op.funcao, modulo: op.funcao.split('.')[0] || 'garimpo', provedor, modelo,
      status, sucesso: status === 200, com_busca: true, mensagem: mensagem ? mensagem.slice(0, 3000) : null,
      duracao_ms: Date.now() - inicio, user_id: op.userId,
    }]);
  } catch (e) {
    console.error('Log da busca não gravado:', e);
  }
}

function explicar(provedor: string, status: number, corpo: string): string {
  if (status === 401 || status === 403) return `${provedor}: chave inválida ou sem permissão.`;
  if (status === 429 || status === 432 || /limit|quota|credits|exceeded|run out/i.test(corpo)) return `${provedor}: créditos grátis do mês acabaram.`;
  return `${provedor} não respondeu (código ${status}).`;
}

// ---------------- Tavily ----------------

export async function tavilyBuscar(op: Op, consulta: string, o: { imagens: boolean; max: number; noticias?: boolean; dias?: number; dominios?: string[] }):
  Promise<{ ok: true; resultados: { titulo: string; url: string; conteudo: string }[]; imagens: string[] } | { ok: false; motivo: string }> {
  if (!(await funcaoIAAtiva(op.admin, op.funcao))) return { ok: false, motivo: 'Esta função está desligada no painel do administrador.' };
  if (!(await fonteAtiva(op.admin, 'tavily', op.funcao))) return { ok: false, motivo: 'Tavily está desligado no Controle de API.' };
  const inicio = Date.now();
  try {
    const r = await fetch('https://api.tavily.com/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.TAVILY_API_KEY}` },
      body: JSON.stringify(o.noticias
        ? { query: consulta, search_depth: 'basic', topic: 'news', days: o.dias || 7, max_results: o.max, include_images: false }
        : { query: consulta, search_depth: 'basic', topic: 'general', country: 'brazil', max_results: o.max, include_images: o.imagens, ...(o.dominios?.length ? { include_domains: o.dominios } : {}) }),
      signal: AbortSignal.timeout(20000),
    });
    const texto = await r.text();
    if (!r.ok) {
      await registrar(op, 'tavily', 'search', r.status, inicio, texto);
      return { ok: false, motivo: explicar('Tavily', r.status, texto) };
    }
    await registrar(op, 'tavily', 'search', 200, inicio, null);
    const j = JSON.parse(texto) as { results?: { title?: string; url?: string; content?: string }[]; images?: (string | { url?: string })[] };
    return {
      ok: true,
      resultados: (j.results || []).filter((x) => x.url).map((x) => ({ titulo: x.title || '', url: x.url!, conteudo: x.content || '' })),
      imagens: (j.images || []).map((x) => (typeof x === 'string' ? x : x.url || '')).filter((u) => /^https?:\/\//.test(u)),
    };
  } catch (e) {
    await registrar(op, 'tavily', 'search', 0, inicio, String(e));
    return { ok: false, motivo: 'Tavily não respondeu a tempo.' };
  }
}

// ---------------- SerpApi ----------------

async function serp(op: Op, params: Record<string, string>): Promise<{ ok: true; j: Record<string, unknown> } | { ok: false; motivo: string }> {
  if (!(await funcaoIAAtiva(op.admin, op.funcao))) return { ok: false, motivo: 'Esta função está desligada no painel do administrador.' };
  if (!(await fonteAtiva(op.admin, 'serpapi', op.funcao))) return { ok: false, motivo: 'SerpApi está desligada no Controle de API.' };
  const inicio = Date.now();
  // Motores do Google levam país e idioma; os da Amazon usam amazon_domain.
  const google: Record<string, string> = params.engine.startsWith('amazon') ? {} : { gl: 'br', hl: 'pt-br', google_domain: 'google.com.br' };
  const qs = new URLSearchParams({ ...params, ...google, api_key: process.env.SERPAPI_API_KEY || '' });
  try {
    const r = await fetch(`https://serpapi.com/search.json?${qs.toString()}`, { signal: AbortSignal.timeout(20000) });
    const texto = await r.text();
    const j = (() => { try { return JSON.parse(texto) as Record<string, unknown>; } catch { return {}; } })();
    if (!r.ok || typeof j.error === 'string') {
      const msg = typeof j.error === 'string' ? j.error : texto;
      await registrar(op, 'serpapi', params.engine, r.status || 400, inicio, msg);
      // "Google hasn't returned any results" não é erro de conta: só não achou.
      if (/hasn't returned any results/i.test(msg)) return { ok: true, j: {} };
      return { ok: false, motivo: explicar('SerpApi', r.status, msg) };
    }
    await registrar(op, 'serpapi', params.engine, 200, inicio, null);
    return { ok: true, j };
  } catch (e) {
    await registrar(op, 'serpapi', params.engine, 0, inicio, String(e));
    return { ok: false, motivo: 'SerpApi não respondeu a tempo.' };
  }
}

/** Google Shopping no Brasil → ofertas no formato bruto (loja, título, preço, link). */
export async function serpShopping(op: Op, consulta: string, max = 8):
  Promise<{ ok: true; ofertas: { loja: string | null; titulo: string | null; preco: number; unidades: number; frete: null; condicao: string | null; url: string | null }[] } | { ok: false; motivo: string }> {
  const r = await serp(op, { engine: 'google_shopping', q: consulta });
  if (!r.ok) return r;
  type L = { title?: string; source?: string; extracted_price?: number; link?: string; product_link?: string; second_hand_condition?: string };
  // O Google muda o desenho da página: os resultados podem vir em shopping_results, inline_shopping_results ou
  // agrupados em categorized_shopping_results[].shopping_results. Junta tudo.
  const cats = ((r.j.categorized_shopping_results || []) as { shopping_results?: L[] }[]).flatMap((c) => c.shopping_results || []);
  const todos = [...((r.j.shopping_results || []) as L[]), ...((r.j.inline_shopping_results || []) as L[]), ...cats];
  const lista = todos.filter((x) => typeof x.extracted_price === 'number' && x.extracted_price > 0).slice(0, max);
  return {
    ok: true,
    ofertas: lista.map((x) => ({
      loja: x.source || null, titulo: x.title || null, preco: x.extracted_price!, unidades: 1, frete: null,
      condicao: x.second_hand_condition ? 'usado' : null, url: x.link || x.product_link || null,
    })),
  };
}

/** Página do produto na Amazon Brasil pelo ASIN (o código do anúncio, ex.: B0G2KXDJYM). Inclui os itens da
 *  Amazon Global vendidos na Amazon.com.br. Devolve o preço de compra nova; null se indisponível. */
export async function serpAmazonProduto(op: Op, asin: string):
  Promise<{ ok: true; produto: { titulo: string | null; preco: number | null; estoque: string | null; url: string } } | { ok: false; motivo: string }> {
  const r = await serp(op, { engine: 'amazon_product', asin, amazon_domain: 'amazon.com.br' });
  if (!r.ok) return r;
  type P = { title?: string; extracted_price?: number; stock?: string; link_clean?: string };
  const p = (r.j.product_results || {}) as P;
  const novo = ((r.j.purchase_options || {}) as { buy_new?: { extracted_price?: number; stock?: string } }).buy_new;
  const preco = typeof novo?.extracted_price === 'number' && novo.extracted_price > 0 ? novo.extracted_price
    : typeof p.extracted_price === 'number' && p.extracted_price > 0 ? p.extracted_price : null;
  return { ok: true, produto: { titulo: p.title || null, preco, estoque: novo?.stock || p.stock || null, url: p.link_clean || `https://www.amazon.com.br/dp/${asin}` } };
}

/** Google Imagens no Brasil → fotos (imagem original + página de onde veio). */
export async function serpImagens(op: Op, consulta: string):
  Promise<{ ok: true; fotos: { imagem: string; pagina: string | null; loja: string | null; titulo: string | null }[] } | { ok: false; motivo: string }> {
  const r = await serp(op, { engine: 'google_images', q: consulta });
  if (!r.ok) return r;
  type L = { original?: string; link?: string; source?: string; title?: string };
  const lista = ((r.j.images_results || []) as L[]).filter((x) => x.original && /^https?:\/\//.test(x.original)).slice(0, 10);
  return { ok: true, fotos: lista.map((x) => ({ imagem: x.original!, pagina: x.link || null, loja: x.source || null, titulo: x.title || null })) };
}
