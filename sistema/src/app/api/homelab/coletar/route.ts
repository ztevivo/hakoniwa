import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/busca/rota-auth';
import { abrirPagina, conferirBrutas, precoDaPagina, tituloDaPagina, urlPublica, type BrutaOferta, type ItemBusca } from '@/lib/busca/busca-web';
import { serpAmazonProduto, serpShopping, tavilyBuscar, temSerpApi, temTavily } from '@/lib/busca/provedores-busca';
import { chamarGemini, parseJsonIA } from '@/lib/ia/gemini';
import { codigoNoTexto, chaveLoja, dominiosDoItem, fmtBRLsimples, hojeBelem, lojaCurta, nomeLoja, ofertaAceitavel, acessorioDoCodigo, asinDoLink, semEstoque, type SituacaoLoja } from '@/lib/homelab/coleta';

export const maxDuration = 300; // rotina agendada: com várias buscas e a IA lenta, 60 s estourava (erros na Vercel em nov/2026)

const VERSAO = '2026-12-03-v11';
// v11: avisa queda forte (10% ou mais desde a coleta anterior) e menor preço já visto do item, num aviso só; o do alvo continua à parte.
// v10: guarda amostra dos anúncios recusados (título, loja, preço e motivo) no registro da rodada e mostra no aviso.
// v9: só grava o preço da loja quando ele mudou; registra cada rodada (hl_coleta_execucoes) e avisa no sino quando nada é gravado.
// v7: anúncio pelo ASIN não passa pelo filtro de palavras do título ("12 peças" não é peça de reposição).
// v6: Amazon Brasil pelo ASIN do anúncio já conhecido quando o Google Shopping não traz nada (itens DeskPi / Amazon Global).
// v5: código só como palavra inteira (ER706W ≠ ER706W-4G), pedaço de 1 letra não basta, acessório "para <modelo>" fora.
// v4: junta os formatos novos de resposta do Google Shopping e grava o diagnóstico no item.
// v3 (11/11/2026): primeira fonte é o Google Shopping pela SerpApi (grátis, 250 buscas/mês, chave já usada pelo Garimpo).
//     As lojas grandes bloqueiam a leitura das páginas pelo servidor; o Google Shopping entrega preço e loja prontos.
//     Tavily + IA só entram se o Google Shopping não trouxer nenhuma oferta do modelo exato.
// v2: só lojas da lista aceita (Amazon, Mercado Livre, KaBuM, Magalu, Casas Bahia, Pichau, Terabyte; Mac: Apple e Fast Shop).
const FUNCAO = 'homelab.coletar_precos';
const ROTA = '/api/homelab/coletar';
const TIPO_DADO = 'homelab_coleta_precos';
/** Itens por chamada (o pg_cron chama a cada 15 minutos enquanto houver item vencido). */
const ITENS_POR_CHAMADA = 3;
const ORCAMENTO_MS = 40_000;

type ItemHL = {
  id: string; user_id: string; projeto_id: string; item: string; modelo: string | null; codigo: string | null;
  preco_alvo: number | string | null; obs: string | null; produto_id: string | null;
};
type Achado = { loja: string; titulo: string | null; preco: number; url: string | null; codigo: string; confirmacao: string };

/**
 * Coleta automática de preços do Homelab (nov8_v2).
 * POST (pg_cron → hl_coleta_disparar, com o segredo do Vault): pega até 3 itens com a coleta vencida
 * (a cada 5 dias; nunca item comprado ou fora da pesquisa), relê os anúncios já conhecidos do item,
 * busca ofertas novas (Tavily + IA lendo os resultados) e grava em hl_precos só o modelo exato.
 * Item que chega ao preço-alvo gera aviso por e-mail (homelab.preco_alvo).
 */
export async function POST(req: NextRequest) {
  const segredo = req.headers.get('authorization')?.replace(/^Bearer\s+/i, '') || '';
  const { data: ok } = await supabaseAdmin.rpc('hl_coleta_conferir', { p_segredo: segredo });
  if (!ok) return NextResponse.json({ ok: false }, { status: 401 });
  const inicio = Date.now();

  // Modo "identificar": lê título, preço e estoque de anúncios da Amazon pelo ASIN, sem gravar nada
  // (para descobrir de qual item é cada link colado pelo usuário).
  const corpo = await req.json().catch(() => ({})) as { identificar?: unknown };
  if (Array.isArray(corpo.identificar)) {
    const asins = corpo.identificar.filter((a): a is string => typeof a === 'string' && /^[A-Z0-9]{10}$/i.test(a)).slice(0, 5);
    const r = await Promise.all(asins.map(async (asin) => {
      const a = await serpAmazonProduto({ admin: supabaseAdmin, userId: null, empresaId: null, funcao: FUNCAO }, asin);
      return a.ok ? { asin, ...a.produto } : { asin, erro: a.motivo };
    }));
    return NextResponse.json({ ok: true, versao: VERSAO, identificados: r });
  }

  const iniciadoEm = new Date(inicio).toISOString();
  const { data, error } = await supabaseAdmin.rpc('hl_coleta_itens', { p_limite: ITENS_POR_CHAMADA });
  if (error) {
    await registrarRodada(null, iniciadoEm, [], `Não consegui ler os itens da coleta: ${error.message}`);
    return NextResponse.json({ ok: false, motivo: error.message, versao: VERSAO }, { status: 500 });
  }
  const itens = (data || []) as ItemHL[];
  const feitos: ResultadoItem[] = [];

  for (const it of itens) {
    if (Date.now() - inicio > ORCAMENTO_MS) break;
    try {
      feitos.push({ id: it.id, item: it.item, projeto_id: it.projeto_id, ...(await coletarItem(it)) });
    } catch (e) {
      const obs = `${hojeBelem().split('-').reverse().join('/')}: erro na coleta (${String(e).slice(0, 120)})`;
      await supabaseAdmin.from('hl_itens').update({ coletado_em: new Date().toISOString(), coleta_obs: obs }).eq('id', it.id);
      feitos.push({ id: it.id, item: it.item, projeto_id: it.projeto_id, achados: 0, gravados: 0, semMudanca: 0, obs, erro: true });
    }
  }
  if (itens.length) await registrarRodada(itens[0].user_id, iniciadoEm, feitos, null);
  return NextResponse.json({ ok: true, versao: VERSAO, itens: feitos });
}

type Recusa = { loja: string | null; titulo: string | null; preco: number | null; motivo: string };
type ResultadoItem = { id: string; item: string; projeto_id: string; achados: number; gravados: number; semMudanca: number; obs: string; erro?: boolean; lojasNovas?: string[]; recusas?: Recusa[] };

/** Por que um item não gravou preço, em linguagem simples. */
function motivoItem(r: ResultadoItem): string {
  if (r.erro) return r.obs.replace(/^\d{2}\/\d{2}\/\d{4}: /, '');
  if (r.achados > 0 && r.semMudanca === r.achados) return `preço igual ao último registro em ${r.achados === 1 ? 'a loja encontrada' : `todas as ${r.achados} lojas`} (só grava quando muda)`;
  return r.obs.replace(/^\d{2}\/\d{2}\/\d{4}: /, '');
}

/** Registra a rodada (hl_coleta_execucoes) e, se nada foi gravado, avisa no sino explicando o motivo de cada item. */
/** Aviso em todos os canais: sino agora; e-mail (Brevo) e Telegram pela fila (rota /api/notificacoes/processar). */
async function avisar(userId: string, tipo: string, titulo: string, corpo: string, link: string, payload: Record<string, unknown> = {}, chave?: string) {
  const { error } = await supabaseAdmin.rpc('hl_avisar', { p_user: userId, p_tipo: tipo, p_titulo: titulo, p_corpo: corpo, p_link: link, p_chave: chave ?? tipo, p_payload: payload });
  if (error) console.error('Aviso do Homelab não registrado:', error.message);
}

async function registrarRodada(userId: string | null, iniciadoEm: string, feitos: ResultadoItem[], falha: string | null) {
  const gravados = feitos.reduce((t, f) => t + f.gravados, 0);
  const status = falha ? 'erro' : gravados > 0 ? 'gravou' : 'sem_gravar';
  const semGravar = feitos.filter((f) => f.gravados === 0);
  const motivo = falha
    ?? (gravados > 0 ? null : semGravar.map((f) => `${f.item}: ${motivoItem(f)}`).join(' | ').slice(0, 1500));
  try {
    await supabaseAdmin.from('hl_coleta_execucoes').insert({
      user_id: userId, iniciado_em: iniciadoEm, terminado_em: new Date().toISOString(), status,
      itens: feitos.length, ofertas: feitos.reduce((t, f) => t + f.achados, 0), gravados,
      sem_mudanca: feitos.reduce((t, f) => t + f.semMudanca, 0), motivo,
      detalhe: feitos.map((f) => ({ item: f.item, item_id: f.id, achados: f.achados, gravados: f.gravados, sem_mudanca: f.semMudanca, obs: f.obs, erro: !!f.erro, recusas: f.recusas || [] })),
    });
    const novas = Array.from(new Set(feitos.flatMap((f) => f.lojasNovas || [])));
    if (novas.length && userId) {
      await avisar(userId, 'homelab_loja_nova',
        novas.length === 1 ? `Loja nova na coleta: ${novas[0]}` : `${novas.length} lojas novas na coleta`,
        `A coleta achou o modelo exato em ${novas.join(', ')}. Ela continua coletando dessas lojas até você decidir: avalie em "Lojas da coleta".`,
        '/homelab/lojas', { botao: 'Avaliar lojas' });
    }
    if (status !== 'gravou' && userId) {
      const projeto = feitos[0]?.projeto_id;
      const corpo = falha
        ? `A coleta automática rodou, mas falhou: ${falha}`
        : `A coleta automática rodou para ${feitos.length} ${feitos.length === 1 ? 'item' : 'itens'} e não gravou nenhum preço.\n`
          + semGravar.map((f) => `• ${f.item}: ${motivoItem(f)}`).join('\n');
      await avisar(userId, 'homelab_coleta',
        falha ? 'Coleta de preços falhou' : 'Coleta rodou e não salvou preço',
        corpo.slice(0, 2000), projeto ? `/homelab/${projeto}` : '/homelab', { botao: 'Ver o projeto' });
    }
  } catch (e) {
    console.error('Registro da rodada da coleta do Homelab falhou:', e);
  }
}

async function coletarItem(it: ItemHL): Promise<{ achados: number; gravados: number; semMudanca: number; obs: string; lojasNovas: string[]; recusas: Recusa[] }> {
  // Lojas do dono (hl_lojas): só a bloqueada fica de fora. Loja nova entra como "avaliar" e continua sendo coletada.
  const { data: lojasDb } = await supabaseAdmin.from('hl_lojas').select('chave, situacao').eq('user_id', it.user_id);
  const situacaoDe = new Map(((lojasDb || []) as { chave: string; situacao: SituacaoLoja }[]).map((l) => [l.chave, l.situacao]));
  const bloqueada = (nome: string) => situacaoDe.get(chaveLoja(nome)) === 'bloqueada';
  const vistas = new Map<string, { chave: string; nome: string; vistas: number; aceitas: number; exemplo: Record<string, unknown> | null }>();
  const contar = (nome: string, aceita: boolean, ex?: { titulo: string | null; preco: number; url: string | null }) => {
    const chave = chaveLoja(nome);
    if (!chave) return;
    const v = vistas.get(chave) || { chave, nome, vistas: 0, aceitas: 0, exemplo: null };
    v.vistas++;
    if (aceita) { v.aceitas++; if (ex) v.exemplo = { item: it.item, titulo: ex.titulo, preco: ex.preco, url: ex.url, data: hojeBelem() }; }
    vistas.set(chave, v);
  };
  const alvo = it.preco_alvo === null || it.preco_alvo === '' ? null : Number(it.preco_alvo);
  const hoje = hojeBelem();
  const diaBR = hoje.split('-').reverse().join('/');
  const achados: Achado[] = [];
  const avisos: string[] = [];
  const ehMac = /mac ?mini/i.test(`${it.item} ${it.modelo || ''}`);
  // Amostra de anúncios recusados (até 6), para o aviso explicar por que nada foi aproveitado.
  const recusas: { loja: string | null; titulo: string | null; preco: number | null; motivo: string }[] = [];
  const recusar = (r: typeof recusas[number]) => { if (recusas.length < 6) recusas.push({ ...r, titulo: r.titulo?.slice(0, 140) ?? null }); };

  // 1) Anúncios que o item já teve: relê o preço na página (sem custo de busca).
  const { data: antigos } = await supabaseAdmin.from('hl_precos').select('link, preco_avista, data')
    .eq('item_id', it.id).not('link', 'is', null).order('data', { ascending: false }).limit(30);
  const links = Array.from(new Set(((antigos || []) as { link: string }[]).map((x) => urlPublica(x.link)).filter((u): u is string => !!u && !/(^|\.)google\./.test(new URL(u).hostname)))).slice(0, 6);
  const relidos = await Promise.all(links.map(async (url) => {
    const pg = await abrirPagina(url, 7000);
    if (!pg) return null;
    const preco = precoDaPagina(pg.html);
    const titulo = tituloDaPagina(pg.html);
    const nomePg = nomeLoja(null, pg.urlFinal);
    if (!preco || !titulo || !nomePg || bloqueada(nomePg)) return null;
    const codigo = codigoNoTexto(it.codigo, titulo);
    if (!codigo) return null;
    return { loja: nomePg, titulo: titulo.slice(0, 300), preco, url: pg.urlFinal, codigo: `${codigo} no título`, confirmacao: 'pagina' } as Achado;
  }));
  relidos.forEach((a) => { if (a && ofertaAceitavel({ titulo: a.titulo, preco: a.preco, condicao: null }, alvo)) achados.push(a); });

  // 2) Google Shopping (SerpApi): preço e loja já prontos, sem abrir a página da loja.
  let doShopping = 0;
  let shopping = '';
  if (temSerpApi()) {
    // Nome do modelo (sem o que vem entre parênteses) + o código, se ele ainda não estiver no nome.
    // 02/12/2026: tira da busca o que as lojas não escrevem ("12C/12G" = núcleos de CPU/GPU) e a pontuação; o filtro
    // do código continua exigindo o modelo exato (Mac mini M6: 40 resultados, nenhum do modelo, com "12C/12G" na busca).
    const base = (it.modelo || it.item).split('(')[0].replace(/memória unificada,?/i, '')
      .replace(/\b\d+\s*C\s*\/\s*\d+\s*G\b/gi, ' ').replace(/[,;]/g, ' ').replace(/\s+/g, ' ').trim();
    const cod = it.codigo?.split(/\s+\/\s+/)[0]?.trim();
    const consulta = (cod && !codigoNoTexto(cod, base) ? `${base} ${cod}` : base).slice(0, 100);
    const s = await serpShopping({ admin: supabaseAdmin, userId: it.user_id, empresaId: null, funcao: FUNCAO }, consulta, 40);
    if (!s.ok) avisos.push(s.motivo);
    else {
      let foraDaLista = 0, semCodigo = 0, fora = 0;
      const lojasVistas = new Set<string>();
      for (const o of s.ofertas) {
        const loja = nomeLoja(o.loja, o.url);
        if (!loja) { semCodigo++; recusar({ loja: null, titulo: o.titulo, preco: o.preco, motivo: 'loja não identificada' }); continue; }
        if (bloqueada(loja)) { foraDaLista++; lojasVistas.add(loja); continue; }
        const codigo = o.titulo ? codigoNoTexto(it.codigo, o.titulo) : null;
        if (!codigo) { semCodigo++; contar(loja, false); recusar({ loja, titulo: o.titulo, preco: o.preco, motivo: `sem o código ${it.codigo || ''}`.trim() }); continue; }
        if (acessorioDoCodigo(o.titulo, codigo) || !ofertaAceitavel({ titulo: o.titulo, preco: o.preco, condicao: o.condicao }, alvo)) { fora++; contar(loja, false); recusar({ loja, titulo: o.titulo, preco: o.preco, motivo: 'usado, acessório ou preço fora da faixa do alvo' }); continue; }
        achados.push({ loja, titulo: o.titulo, preco: o.preco, url: o.url, codigo: `${codigo} no anúncio`, confirmacao: 'google_shopping' });
        contar(loja, true, o);
        doShopping++;
      }
      // Diagnóstico curto no item: quantos resultados e por que ficaram de fora.
      shopping = `Google Shopping: ${s.ofertas.length} resultado(s), ${doShopping} aceito(s)`
        + (foraDaLista ? `, ${foraDaLista} de loja bloqueada${lojasVistas.size ? ` (${Array.from(lojasVistas).slice(0, 4).join(', ')})` : ''}` : '')
        + (semCodigo ? `, ${semCodigo} sem o código exato` : '') + (fora ? `, ${fora} usado/acessório/preço fora` : '');
    }
  } else avisos.push('Google Shopping sem chave da SerpApi no servidor.');

  // 2b) Amazon pelo ASIN: quando o Google Shopping não trouxe nenhuma oferta aceita e o item já tem anúncio
  //     conhecido na Amazon Brasil (link /dp/ASIN de um preço anterior ou da loja do produto no catálogo).
  //     O ASIN é o próprio anúncio já conferido, então vale como "modelo exato" (ex.: DeskPi, que vem da Amazon Global
  //     e não aparece no Google Shopping nem traz o código DP-xxxx no título).
  if (temSerpApi() && doShopping === 0) {
    const { data: lj } = await supabaseAdmin.from('hl_produto_lojas').select('link_pesquisa, link_associado, produto_id')
      .eq('loja', 'amazon').eq('produto_id', it.produto_id ?? '00000000-0000-0000-0000-000000000000');
    const candidatos = [
      ...((antigos || []) as { link: string }[]).map((x) => x.link),
      ...((lj || []) as { link_pesquisa: string | null; link_associado: string | null }[]).flatMap((x) => [x.link_pesquisa, x.link_associado]),
    ];
    const asins = Array.from(new Set(candidatos.map(asinDoLink).filter((a): a is string => !!a))).slice(0, 2);
    for (const asin of asins) {
      const a = await serpAmazonProduto({ admin: supabaseAdmin, userId: it.user_id, empresaId: null, funcao: FUNCAO }, asin);
      if (!a.ok) { avisos.push(a.motivo); continue; }
      const { titulo, preco, estoque, url } = a.produto;
      // O anúncio do ASIN já foi conferido: o filtro de palavras do título (usado, peças, suporte…) não se aplica;
      // vale só o estoque e o preço dentro da realidade.
      if (!preco || semEstoque(estoque) || !ofertaAceitavel({ titulo: null, preco, condicao: null }, alvo)) {
        recusar({ loja: 'Amazon', titulo: titulo || `ASIN ${asin}`, preco: preco ?? null, motivo: !preco ? 'sem preço na página' : semEstoque(estoque) ? `sem estoque (${estoque})` : 'preço fora da faixa do alvo' });
        continue;
      }
      if (bloqueada('Amazon')) continue;
      achados.push({ loja: 'Amazon', titulo: titulo?.slice(0, 300) || null, preco, url, codigo: `ASIN ${asin}`, confirmacao: 'amazon_asin' });
      contar('Amazon', true, { titulo: titulo || null, preco, url });
      doShopping++;
    }
    if (asins.length) shopping += `${shopping ? '; ' : ''}Amazon pelo ASIN: ${asins.join(', ')}`;
  }

  // 3) Reserva: Tavily acha páginas, a IA lê os preços, cada link é aberto para conferir.
  if (doShopping > 0) { /* o Google Shopping já trouxe o modelo exato: poupa Tavily e Gemini */ }
  else if (temTavily()) {
    const consulta = `${it.modelo || it.item} preço`;
    const t = await tavilyBuscar({ admin: supabaseAdmin, userId: it.user_id, empresaId: null, funcao: FUNCAO }, consulta, { imagens: false, max: 8, dominios: dominiosDoItem(ehMac).filter((d) => !bloqueada(nomeLoja(null, `https://${d}`) || d)) });
    if (!t.ok) avisos.push(t.motivo);
    else if (t.resultados.length) {
      const brutas = await lerOfertas(it, t.resultados);
      if (!brutas.ok) avisos.push(brutas.motivo);
      else {
        const textoDe = new Map(t.resultados.map((r) => [r.url, `${r.titulo} ${r.conteudo}`]));
        const busca: ItemBusca = { id: it.id, nome: it.modelo || it.item, marca: null, codigo: it.codigo, ean: null, campos: null };
        const conferidas = await conferirBrutas(brutas.ofertas, busca);
        conferidas.forEach((o, i) => {
          if (!o) return;
          const urlBusca = typeof brutas.ofertas[i].url === 'string' ? (brutas.ofertas[i].url as string) : '';
          const codigo = codigoNoTexto(it.codigo, `${o.titulo || ''} ${textoDe.get(urlBusca) || ''}`);
          const lojaT = nomeLoja(o.loja, o.url) || lojaCurta(o.loja, o.url);
          if (!codigo || acessorioDoCodigo(o.titulo, codigo) || bloqueada(lojaT) || !ofertaAceitavel({ titulo: o.titulo, preco: o.preco, condicao: o.condicao }, alvo)) return;
          contar(lojaT, true, o);
          achados.push({ loja: lojaT, titulo: o.titulo, preco: o.preco, url: o.url, codigo: `${codigo} no anúncio`, confirmacao: o.confirmacao });
        });
      }
    }
  } else avisos.push('Busca na internet sem chave do Tavily no servidor.');

  // 4) Uma linha por loja, a mais barata.
  const porLoja = new Map<string, Achado>();
  achados.forEach((a) => { const atual = porLoja.get(a.loja); if (!atual || a.preco < atual.preco) porLoja.set(a.loja, a); });
  const finais = Array.from(porLoja.values()).sort((a, b) => a.preco - b.preco).slice(0, 6);

  // Melhor preço da coleta anterior (para avisar só quando o item ENTRA no alvo).
  const { data: ultimaData } = await supabaseAdmin.from('hl_precos').select('data').eq('item_id', it.id).order('data', { ascending: false }).limit(1);
  const dataAnterior = (ultimaData?.[0] as { data: string } | undefined)?.data;
  let melhorAnterior: number | null = null;
  if (dataAnterior && dataAnterior !== hoje) {
    const { data: ant } = await supabaseAdmin.from('hl_precos').select('preco_avista').eq('item_id', it.id).eq('data', dataAnterior).not('preco_avista', 'is', null);
    const vals = ((ant || []) as { preco_avista: number }[]).map((x) => Number(x.preco_avista)).filter((v) => v > 0);
    melhorAnterior = vals.length ? Math.min(...vals) : null;
  }

  // 03/12/2026: menor preço já registrado do item (antes de gravar os desta rodada), para o aviso de "menor preço já visto".
  const { data: minRow } = await supabaseAdmin.from('hl_precos').select('preco_avista, data, loja').eq('item_id', it.id)
    .not('preco_avista', 'is', null).gt('preco_avista', 0).order('preco_avista', { ascending: true }).limit(1);
  const minimoAntes = (minRow?.[0] as { preco_avista: number | string; data: string; loja: string } | undefined) || null;

  // 02/12/2026: só grava o preço da loja se ele MUDOU desde o último registro dessa loja para o item
  // (igual = nada novo para guardar; a coleta continua contando como feita).
  const { data: ultimosLoja } = await supabaseAdmin.from('hl_precos').select('loja, preco_avista, data, created_at')
    .eq('item_id', it.id).in('loja', finais.map((a) => a.loja)).order('data', { ascending: false }).order('created_at', { ascending: false });
  const ultimoDaLoja = new Map<string, { preco: number; data: string }>();
  ((ultimosLoja || []) as { loja: string; preco_avista: number | string | null; data: string }[]).forEach((x) => {
    if (!ultimoDaLoja.has(x.loja) && x.preco_avista != null) ultimoDaLoja.set(x.loja, { preco: Number(x.preco_avista), data: x.data });
  });
  const mudaram = finais.filter((a) => { const u = ultimoDaLoja.get(a.loja); return u === undefined || Math.round(u.preco * 100) !== Math.round(a.preco * 100); });
  const semMudanca = finais.length - mudaram.length;

  if (mudaram.length) {
    const linhas = mudaram.map((a) => ({
      id: crypto.randomUUID(), user_id: it.user_id, projeto_id: it.projeto_id, item_id: it.id, data: hoje,
      loja: a.loja, anuncio: a.titulo, codigo_conferido: a.codigo, preco_avista: a.preco,
      forma_avista: a.confirmacao === 'google_shopping' ? 'Preço do Google Shopping (conferir na loja antes de comprar)'
        : a.confirmacao === 'amazon_asin' ? 'Preço da página da Amazon pelo ASIN (SerpApi)'
        : a.confirmacao === 'sem_pagina' ? 'Preço da busca (loja não abriu)' : 'Preço da página da loja',
      link: a.url, origem: 'automatico', confirmacao: a.confirmacao,
    }));
    const { error } = await supabaseAdmin.from('hl_precos').insert(linhas);
    if (error) throw new Error(error.message);
  }

  // 03/12/2026: histórico da coleta por loja — "preço mantido em R$ X (registrado em DD/MM) porque não mudou".
  if (finais.length) {
    const dBR = (d: string) => d.split('-').reverse().slice(0, 2).join('/');
    const registros = finais.map((a) => {
      const u = ultimoDaLoja.get(a.loja);
      const mudou = mudaram.includes(a);
      return {
        user_id: it.user_id, projeto_id: it.projeto_id, item_id: it.id, loja: a.loja, preco: a.preco,
        preco_anterior: u?.preco ?? null, anterior_em: u?.data ?? null, situacao: mudou ? 'gravado' : 'mantido',
        motivo: !u ? 'primeiro preço desta loja para o item'
          : mudou ? `mudou de ${fmtBRLsimples(u.preco)} (${dBR(u.data)}) para ${fmtBRLsimples(a.preco)}`
          : `igual ao último registro desta loja (${fmtBRLsimples(u.preco)} em ${dBR(u.data)}); não grava preço repetido`,
        link: a.url, fonte: a.confirmacao,
      };
    });
    const { error: eReg } = await supabaseAdmin.from('hl_coleta_registros').insert(registros);
    if (eReg) console.error('Histórico da coleta não gravado:', eReg.message);
  }

  const melhor = finais[0];
  // Data comercial do dia (Black Friday, 11.11, datas duplas… e as que o usuário cadastrou): o preço pode ter sido
  // influenciado por ela.
  const { data: ev } = await supabaseAdmin.rpc('hl_evento_comercial_de', { p_data: hoje, p_user: it.user_id });
  const evento = ((ev || []) as { evento: string; nota: string; forca: string }[])[0] || null;
  const gravacao = melhor
    ? (mudaram.length === 0 ? '; preço igual ao último registro, nada gravado'
      : semMudanca ? `; ${mudaram.length} gravado(s), ${semMudanca} sem mudança` : '')
    : '';
  const obs = (melhor
    ? `${diaBR}: ${finais.length} ${finais.length === 1 ? 'oferta' : 'ofertas'} do modelo exato; melhor ${fmtBRLsimples(melhor.preco)} (${melhor.loja})${gravacao}`
    : `${diaBR}: nenhum anúncio do modelo exato${avisos.length ? ` (${avisos[0]})` : ''}`) + (shopping ? `. ${shopping}` : '')
    + (melhor && evento ? `. Data comercial: ${evento.evento}` : '');
  await supabaseAdmin.from('hl_itens').update({
    coletado_em: new Date().toISOString(), coleta_obs: obs.slice(0, 400),
    // Só troca a lista quando achou oferta: sem oferta, continua valendo o último preço conhecido.
    ...(finais.length ? { coleta_lojas: finais.map((a) => a.loja) } : {}),
  }).eq('id', it.id);

  const entrouNoAlvo = !!(melhor && alvo && melhor.preco <= alvo && !(melhorAnterior !== null && melhorAnterior <= alvo));
  if (entrouNoAlvo) await avisarAlvo(it, melhor, alvo!, evento);
  else if (melhor) {
    // 03/12/2026: queda forte desde a coleta anterior e/ou menor preço já visto. Um aviso só; não repete no mesmo dia
    // (melhorAnterior só existe quando a coleta anterior foi em outro dia) e não repete o mesmo mínimo (o preço já fica gravado).
    const queda = melhorAnterior !== null && melhor.preco <= melhorAnterior * (1 - QUEDA_FORTE);
    const minimoAnterior = minimoAntes ? Number(minimoAntes.preco_avista) : null;
    const minimo = minimoAnterior !== null && Math.round(melhor.preco * 100) < Math.round(minimoAnterior * 100);
    if (queda || minimo) await avisarQueda(it, melhor, { queda, minimo, melhorAnterior, minimoAnterior, minimoEm: minimoAntes?.data ?? null, alvo, evento });
  }
  let lojasNovas: string[] = [];
  if (vistas.size) {
    const { data: novas } = await supabaseAdmin.rpc('hl_lojas_registrar', { p_user: it.user_id, p_lojas: Array.from(vistas.values()) });
    lojasNovas = (novas as string[] | null) || [];
  }
  return { achados: finais.length, gravados: mudaram.length, semMudanca, obs, lojasNovas, recusas: finais.length ? [] : recusas };
}

/** A IA lê o texto dos resultados e devolve as ofertas. Só links da lista; nunca inventa. */
async function lerOfertas(it: ItemHL, resultados: { titulo: string; url: string; conteudo: string }[]): Promise<{ ok: true; ofertas: BrutaOferta[] } | { ok: false; motivo: string }> {
  const lista = resultados.slice(0, 8).map((r, i) => `[${i + 1}] ${r.titulo}\nURL: ${r.url}\n${r.conteudo.slice(0, 1500)}`).join('\n\n');
  const prompt = `Você confere PREÇOS DE COMPRA de equipamentos de um homelab (rede, servidores, nobreak) em lojas do Brasil.

PRODUTO PROCURADO (modelo exato)
Item: ${it.item}
Modelo: ${it.modelo || '—'}
Código do modelo: ${it.codigo || '—'}
${it.obs ? `Atenção: ${it.obs.slice(0, 400)}` : ''}

RESULTADOS DA BUSCA (texto das páginas)
${lista}

REGRAS
- Só ofertas do MESMO modelo, novo, à venda, em R$. Outra versão, outra capacidade/memória, kit diferente, usado, recondicionado ou acessório NÃO entra.
- "preco": preço atual em R$ que aparece no texto (à vista; não o riscado nem a parcela). Se o texto não mostra preço, NÃO inclua.
- "url": copie exatamente a URL do resultado de onde tirou o preço. Nunca invente.
- Não invente nada. Lista vazia se nada servir.

Responda SOMENTE JSON: {"ofertas":[{"loja":"...","titulo":"...","preco":0,"unidades":1,"frete":null,"condicao":"novo","url":"https://..."}]}`;
  const r = await chamarGemini({ admin: supabaseAdmin, funcao: FUNCAO, userId: it.user_id, empresaId: null, rota: ROTA, tipoDado: TIPO_DADO, parts: [{ text: prompt }], json: true });
  if (!r.ok) return { ok: false, motivo: r.motivo };
  const json = parseJsonIA<{ ofertas?: BrutaOferta[] }>(r.texto);
  const permitidas = new Set(resultados.map((x) => x.url));
  const ofertas = (Array.isArray(json?.ofertas) ? json!.ofertas! : []).filter((b) => typeof b.url === 'string' && permitidas.has(b.url)).slice(0, 8);
  return { ok: true, ofertas };
}

/** Queda considerada forte: 10% ou mais abaixo do melhor preço da coleta anterior. */
const QUEDA_FORTE = 0.10;

async function avisarQueda(it: ItemHL, melhor: Achado, d: {
  queda: boolean; minimo: boolean; melhorAnterior: number | null; minimoAnterior: number | null; minimoEm: string | null;
  alvo: number | null; evento: { evento: string; nota: string } | null;
}) {
  const nome = it.modelo || it.item;
  const pct = d.melhorAnterior ? Math.round((1 - melhor.preco / d.melhorAnterior) * 100) : null;
  const titulo = d.queda && d.minimo ? `${it.item}: caiu ${pct}% e é o menor preço já visto`
    : d.queda ? `${it.item}: caiu ${pct}%` : `${it.item}: menor preço já visto`;
  const dBR = (x: string) => x.split('-').reverse().join('/');
  const partes = [
    `${nome}: ${fmtBRLsimples(melhor.preco)} na ${melhor.loja}.`,
    d.queda && d.melhorAnterior ? `Na coleta anterior o melhor era ${fmtBRLsimples(d.melhorAnterior)}.` : '',
    d.minimo && d.minimoAnterior ? `O menor registrado até hoje era ${fmtBRLsimples(d.minimoAnterior)}${d.minimoEm ? ` (${dBR(d.minimoEm)})` : ''}.` : '',
    d.alvo ? `Seu alvo é ${fmtBRLsimples(d.alvo)} (faltam ${fmtBRLsimples(Math.max(0, melhor.preco - d.alvo))}).` : 'O item não tem preço-alvo.',
    d.evento ? `Data comercial: ${d.evento.evento}.` : '',
    `Confira o código ${it.codigo || ''} no anúncio antes de comprar.`.replace('  ', ' '),
  ].filter(Boolean);
  try {
    await avisar(it.user_id, 'homelab_queda', titulo, partes.join(' '), `/homelab/${it.projeto_id}/itens/${it.id}`, {
      subtipo: d.minimo ? 'homelab.menor_preco' : 'homelab.queda_forte',
      item_nome: nome, preco: fmtBRLsimples(melhor.preco), loja: melhor.loja,
      ...(d.alvo ? { alvo: `R$ ${fmtBRLsimples(d.alvo).replace(/^R\$\s?/, '')}` } : {}),
      codigo: it.codigo || '', evento: d.evento?.evento || '', evento_nota: d.evento?.nota || '', botao: 'Ver o item',
    }, d.minimo ? 'homelab.menor_preco' : 'homelab.queda_forte');
  } catch (e) {
    console.error('Aviso de queda/menor preço do Homelab não enfileirado:', e);
  }
}

async function avisarAlvo(it: ItemHL, melhor: Achado, alvo: number, evento: { evento: string; nota: string } | null) {
  try {
    await avisar(it.user_id, 'homelab_aviso', `${it.item} no preço-alvo`,
      `${it.modelo || it.item}: ${fmtBRLsimples(melhor.preco)} na ${melhor.loja} (alvo ${fmtBRLsimples(alvo)}). Confira o código ${it.codigo || ''} no anúncio antes de comprar.`,
      `/homelab/${it.projeto_id}/itens/${it.id}`, {
        subtipo: 'homelab.preco_alvo',
        // Campos do bloco de destaque do e-mail do Homelab.
        item_nome: it.modelo || it.item, preco: fmtBRLsimples(melhor.preco), loja: melhor.loja, alvo: `R$ ${fmtBRLsimples(alvo).replace(/^R\$\s?/, '')}`,
        codigo: it.codigo || '',
        evento: evento?.evento || '', evento_nota: evento?.nota || '',
        botao: 'Ver o item',
      }, 'homelab.preco_alvo');
  } catch (e) {
    console.error('Aviso de preço-alvo do Homelab não enfileirado:', e);
  }
}
