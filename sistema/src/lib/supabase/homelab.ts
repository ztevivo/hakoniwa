// Homelab (nov8) — funções do cliente.
//
// Regras de casa (LICOES_APRENDIDAS.md / BUG_RLS_RETURNING.md):
//  - nada de .select() depois de insert/update/upsert: ids gerados aqui com crypto.randomUUID();
//  - item tirado da pesquisa não some (pesquisar = false); compra pode ser apagada.

import { supabase } from './client';
import { requireUserId } from './auth-helpers';
import type { Compra, DataComercial, Documento, Estudo, Lembrete, Etapa, Etiqueta, Item, Preco, Projeto, Secao, SituacaoItem, TipoProjeto, Visao } from '@/types/homelab';

export async function userHasHomelabModule(): Promise<boolean> {
  const { data, error } = await supabase.rpc('user_has_homelab_module');
  if (error) {
    console.error('Erro ao checar módulo Homelab:', error);
    return false;
  }
  return !!data;
}

// ---------- Projetos ----------

export async function listarProjetos(): Promise<Projeto[]> {
  await requireUserId();
  // Sem filtro de dono: as regras do banco mostram os projetos da pessoa e os que foram compartilhados com ela.
  const { data, error } = await supabase.from('hl_projetos').select('*').order('created_at');
  if (error) throw error;
  return (data as Projeto[]) || [];
}

export async function getProjeto(id: string): Promise<Projeto | null> {
  const { data, error } = await supabase.from('hl_projetos').select('*').eq('id', id).maybeSingle();
  if (error) throw error;
  return (data as Projeto) || null;
}

const ETAPAS_PADRAO = ['Planejamento', 'Rede', 'Estrutura', 'Energia', 'Servidores', 'Depois'];

/** Cria o projeto já com etapas-padrão (a pessoa renomeia depois). Devolve o id. */
export async function criarProjeto(dados: { nome: string; descricao?: string; tipo: TipoProjeto; cliente_nome?: string; local?: string; tensao?: string }): Promise<string> {
  const userId = await requireUserId();
  const id = crypto.randomUUID();
  const { error } = await supabase.from('hl_projetos').insert({
    id, user_id: userId, nome: dados.nome.trim(), descricao: dados.descricao?.trim() || null, tipo: dados.tipo,
    cliente_nome: dados.tipo === 'cliente' ? dados.cliente_nome?.trim() || null : null,
    local: dados.local?.trim() || null, tensao: dados.tensao?.trim() || null,
  });
  if (error) throw error;
  const { error: e2 } = await supabase.from('hl_etapas').insert(
    ETAPAS_PADRAO.map((nome, i) => ({ id: crypto.randomUUID(), user_id: userId, projeto_id: id, ordem: i + 1, nome })),
  );
  if (e2) throw e2;
  return id;
}

export async function arquivarProjeto(id: string, arquivado: boolean): Promise<void> {
  const { error } = await supabase.from('hl_projetos').update({ arquivado, updated_at: new Date().toISOString() }).eq('id', id);
  if (error) throw error;
}

/** Liga ou pausa a coleta automática de preços do projeto (pg_cron, a cada coleta_dias por item). */
export async function definirColeta(id: string, coleta_ativa: boolean): Promise<void> {
  const { error } = await supabase.from('hl_projetos').update({ coleta_ativa, updated_at: new Date().toISOString() }).eq('id', id);
  if (error) throw error;
}

// ---------- Etapas, itens, preços e compras ----------

export interface DadosProjeto {
  etapas: Etapa[];
  itens: Item[];
  precos: Preco[];
  compras: Compra[];
}

export async function carregarDados(projetoId: string): Promise<DadosProjeto> {
  const [e, i, p, c] = await Promise.all([
    supabase.from('hl_etapas').select('*').eq('projeto_id', projetoId).order('ordem'),
    supabase.from('hl_itens').select('*').eq('projeto_id', projetoId).order('prioridade'),
    supabase.from('hl_precos').select('*').eq('projeto_id', projetoId).order('data'),
    supabase.from('hl_compras').select('*').eq('projeto_id', projetoId).order('data', { ascending: false }),
  ]);
  for (const r of [e, i, p, c]) if (r.error) throw r.error;
  const num = <T extends object>(rows: T[], campos: (keyof T)[]) =>
    rows.map((r) => {
      const o = { ...r } as Record<string, unknown>;
      for (const k of campos) if (o[k as string] != null) o[k as string] = Number(o[k as string]);
      return o as T;
    });
  return {
    etapas: (e.data as Etapa[]) || [],
    itens: num((i.data as Item[]) || [], ['preco_alvo']),
    precos: num((p.data as Preco[]) || [], ['preco_avista', 'valor_parcela', 'total_parcelado']),
    compras: num((c.data as Compra[]) || [], ['valor_pago']),
  };
}

/** Tira um item da coleta de preços (não apaga) ou devolve. */
export async function marcarPesquisa(itemId: string, pesquisar: boolean): Promise<void> {
  const { error } = await supabase.from('hl_itens')
    .update({ pesquisar, excluido_em: pesquisar ? null : new Date().toISOString(), updated_at: new Date().toISOString() })
    .eq('id', itemId);
  if (error) throw error;
}

export async function salvarItem(projetoId: string, dados: Partial<Item> & { item: string }, id?: string): Promise<string> {
  const userId = await requireUserId();
  const campos = {
    etapa_id: dados.etapa_id ?? null, item: dados.item.trim(), modelo: dados.modelo ?? null, codigo: dados.codigo ?? null,
    fase: dados.fase ?? null, qtd: dados.qtd ?? 1, preco_alvo: dados.preco_alvo ?? null, obs: dados.obs ?? null,
    prioridade: dados.prioridade ?? 0, updated_at: new Date().toISOString(),
  };
  if (id) {
    const { error } = await supabase.from('hl_itens').update(campos).eq('id', id);
    if (error) throw error;
    return id;
  }
  const novo = crypto.randomUUID();
  const chave = (dados.chave || dados.item).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 40) || novo.slice(0, 8);
  const { error } = await supabase.from('hl_itens').insert({ id: novo, user_id: userId, projeto_id: projetoId, chave: `${chave}_${novo.slice(0, 4)}`, ...campos });
  if (error) throw error;
  return novo;
}

export type DadosCompra = Omit<Compra, 'id' | 'projeto_id'>;

/** Registra (sem id) ou edita (com id) uma compra. Comprar tira o item da coleta de preços. */
export async function salvarCompra(projetoId: string, dados: DadosCompra, id?: string): Promise<string> {
  const userId = await requireUserId();
  const campos = { ...dados, updated_at: new Date().toISOString() };
  if (id) {
    const { error } = await supabase.from('hl_compras').update(campos).eq('id', id);
    if (error) throw error;
  } else {
    id = crypto.randomUUID();
    const { error } = await supabase.from('hl_compras').insert({ id, user_id: userId, projeto_id: projetoId, ...campos });
    if (error) throw error;
  }
  // Regra de 08/11/2026: item comprado não tem mais o preço coletado.
  if (dados.item_id) {
    const { error } = await supabase.from('hl_itens').update({ pesquisar: false, updated_at: new Date().toISOString() }).eq('id', dados.item_id);
    if (error) throw error;
  }
  return id;
}

/** Apaga a compra. Se o item ficar sem nenhuma compra, ele volta para a coleta de preços. */
export async function apagarCompra(compra: Pick<Compra, 'id' | 'item_id'>): Promise<void> {
  const { error } = await supabase.from('hl_compras').delete().eq('id', compra.id);
  if (error) throw error;
  if (!compra.item_id) return;
  const { count, error: e2 } = await supabase.from('hl_compras').select('id', { count: 'exact', head: true }).eq('item_id', compra.item_id);
  if (e2) throw e2;
  if (!count) {
    const { error: e3 } = await supabase.from('hl_itens').update({ pesquisar: true, excluido_em: null, updated_at: new Date().toISOString() }).eq('id', compra.item_id);
    if (e3) throw e3;
  }
}

// ---------- Situação (mesma regra do painel de preços) ----------

export function situacao(dados: DadosProjeto): SituacaoItem[] {
  return dados.itens.map((item) => {
    const cs = dados.compras.filter((c) => c.item_id === item.id);
    const comprados = cs.reduce((s, c) => s + c.qtd, 0);
    const fechado = comprados >= item.qtd;
    const dataCompra = cs.length ? cs.map((c) => c.data).sort().pop() || null : null;
    // Item comprado não recebe preço novo: vale a última coleta até o dia da compra.
    const ps = dados.precos.filter((p) => p.item_id === item.id && p.preco_avista != null && (!fechado || !dataCompra || p.data <= dataCompra));
    const ult = ps.map((p) => p.data).sort().pop();
    // 02/12/2026: a coleta só grava o preço da loja quando ele muda. Vale o último preço de cada loja vista na última
    // coleta (coleta_lojas); sem essa lista (dados antigos ou item comprado), os preços do último dia coletado.
    const lojas = !fechado && item.coleta_lojas?.length ? new Set(item.coleta_lojas) : null;
    const candidatos = lojas
      ? Array.from(ps.filter((p) => p.loja && lojas.has(p.loja))
          .sort((a, b) => b.data.localeCompare(a.data) || (b.created_at || '').localeCompare(a.created_at || ''))
          .reduce((m, p) => (m.has(p.loja!) ? m : m.set(p.loja!, p)), new Map<string, typeof ps[number]>()).values())
      : ps.filter((p) => p.data === ult);
    const melhor = (candidatos.length ? candidatos : ps.filter((p) => p.data === ult))
      .sort((a, b) => (a.preco_avista ?? 0) - (b.preco_avista ?? 0))[0] || null;
    const acimaPct = melhor && item.preco_alvo ? (melhor.preco_avista as number) / item.preco_alvo - 1 : null;
    const status: SituacaoItem['status'] = fechado ? 'Comprado'
      : !item.pesquisar ? 'Fora da pesquisa'
      : !melhor ? 'Sem preço'
      : acimaPct == null ? 'Aguardar'
      : acimaPct <= 0 ? 'Comprar' : acimaPct <= 0.15 ? 'Perto' : 'Aguardar';
    return { item, comprados, dataCompra: fechado ? dataCompra : null, melhor, acimaPct, status };
  });
}

// ---------- Documentos (Guia) ----------

export async function listarDocumentos(projetoId: string): Promise<Documento[]> {
  const { data, error } = await supabase.from('hl_documentos').select('*').eq('projeto_id', projetoId).order('ordem');
  if (error) throw error;
  return (data as Documento[]) || [];
}

export async function listarSecoes(documentoId: string): Promise<Secao[]> {
  const { data, error } = await supabase.from('hl_doc_secoes').select('id, documento_id, ordem, titulo, conteudo_md').eq('documento_id', documentoId).order('ordem');
  if (error) throw error;
  return (data as Secao[]) || [];
}

// ---------- Visões (Rede e 3D) ----------

/** Lista as visões do projeto, sem o HTML (que é pesado). */
export async function listarVisoes(projetoId: string): Promise<Visao[]> {
  const { data, error } = await supabase.from('hl_visoes')
    .select('id, projeto_id, slug, titulo, descricao, icone, tipo, mundo, ordem, link_externo, atualizado_em')
    .eq('projeto_id', projetoId).order('ordem');
  if (error) throw error;
  return (data || []) as Visao[];
}

/** O HTML de uma visão, só quando ela é aberta. */
export async function htmlDaVisao(id: string): Promise<string> {
  const { data, error } = await supabase.from('hl_visoes').select('html').eq('id', id).maybeSingle();
  if (error) throw error;
  return (data as { html: string } | null)?.html || '';
}

// ---------- Figuras dos documentos (bucket privado "homelab") ----------

/** URLs assinadas (1 h) das figuras "hl-img:<arquivo>" usadas nas seções; devolve arquivo → URL. */
export async function urlsDasFiguras(projetoId: string, conteudos: string[]): Promise<Record<string, string>> {
  const arquivos = new Set<string>();
  conteudos.forEach((c) => { for (const m of Array.from(c.matchAll(/\(hl-img:([^)\s]+)\)/g))) arquivos.add(m[1]); });
  if (!arquivos.size) return {};
  const lista = Array.from(arquivos);
  const { data, error } = await supabase.storage.from('homelab').createSignedUrls(lista.map((a) => `${projetoId}/${a}`), 3600);
  if (error) throw error;
  const mapa: Record<string, string> = {};
  (data || []).forEach((d, i) => { if (d.signedUrl) mapa[lista[i]] = d.signedUrl; });
  return mapa;
}

// ---------- Rede e instalação (nov10_v1) ----------

export type DadosRede = Pick<Item, 'hostname' | 'ip' | 'ip_status' | 'vlan' | 'porta' | 'tomada' | 'rede_obs' | 'sem_rede'>;

export async function salvarRede(itemId: string, d: DadosRede): Promise<void> {
  const limpo = (v: string | null) => (v && v.trim() ? v.trim() : null);
  const ip = limpo(d.ip);
  const { error } = await supabase.from('hl_itens').update({
    hostname: limpo(d.hostname), ip, ip_status: ip ? d.ip_status ?? 'definido' : null, vlan: d.vlan ?? null,
    porta: limpo(d.porta), tomada: limpo(d.tomada), rede_obs: limpo(d.rede_obs), sem_rede: d.sem_rede,
    updated_at: new Date().toISOString(),
  }).eq('id', itemId);
  if (error) throw error;
}

// ---------- Etiquetas (nov8_v6) ----------

const CAMPOS_ETIQUETA = 'id, projeto_id, item_id, tipo, titulo, linha2, linha3, linha4, qr, copias, ordem';

export async function listarEtiquetas(projetoId: string): Promise<Etiqueta[]> {
  const { data, error } = await supabase.from('hl_etiquetas').select(CAMPOS_ETIQUETA).eq('projeto_id', projetoId).order('ordem').order('created_at');
  if (error) throw error;
  return (data || []) as Etiqueta[];
}

/** Cria várias de uma vez (ids gerados aqui). Devolve as criadas, como foram enviadas. */
export async function criarEtiquetas(projetoId: string, novas: Omit<Etiqueta, 'id' | 'projeto_id'>[]): Promise<Etiqueta[]> {
  if (!novas.length) return [];
  const user_id = await requireUserId();
  const linhas = novas.map((e) => ({ ...e, id: crypto.randomUUID(), projeto_id: projetoId, user_id }));
  const { error } = await supabase.from('hl_etiquetas').insert(linhas);
  if (error) throw error;
  return linhas.map(({ user_id: _u, ...e }) => e);
}

export async function salvarEtiqueta(e: Etiqueta): Promise<void> {
  const { id, projeto_id: _p, ...campos } = e;
  const { error } = await supabase.from('hl_etiquetas').update(campos).eq('id', id);
  if (error) throw error;
}

export async function apagarEtiquetas(ids: string[]): Promise<void> {
  if (!ids.length) return;
  const { error } = await supabase.from('hl_etiquetas').delete().in('id', ids);
  if (error) throw error;
}

// ---------- Estudo do Guia (nov10) ----------

export async function listarEstudo(projetoId: string): Promise<Estudo[]> {
  const { data, error } = await supabase.from('hl_estudo').select('id, projeto_id, licao, aberta_em, concluida_em, quiz_ok, passos').eq('projeto_id', projetoId);
  if (error) throw error;
  return (data as Estudo[]) || [];
}

/** Marca a lição como aberta agora (cria a linha na primeira vez). Devolve a linha atualizada. */
export async function abrirLicao(projetoId: string, licao: string, atual?: Estudo | null): Promise<Estudo> {
  const agora = new Date().toISOString();
  if (atual) {
    const { error } = await supabase.from('hl_estudo').update({ aberta_em: agora }).eq('id', atual.id);
    if (error) throw error;
    return { ...atual, aberta_em: agora };
  }
  const user_id = await requireUserId();
  const linha: Estudo = { id: crypto.randomUUID(), projeto_id: projetoId, licao, aberta_em: agora, concluida_em: null, quiz_ok: null };
  const { error } = await supabase.from('hl_estudo').insert({ ...linha, user_id });
  if (error) throw error;
  return linha;
}

export async function concluirLicao(e: Estudo, quizOk: boolean | null): Promise<Estudo> {
  const concluida_em = e.concluida_em || new Date().toISOString();
  const quiz_ok = e.quiz_ok ?? quizOk;
  const { error } = await supabase.from('hl_estudo').update({ concluida_em, quiz_ok }).eq('id', e.id);
  if (error) throw error;
  return { ...e, concluida_em, quiz_ok };
}

export async function salvarPassos(e: Estudo, passos: number[]): Promise<Estudo> {
  const { error } = await supabase.from('hl_estudo').update({ passos }).eq('id', e.id);
  if (error) throw error;
  return { ...e, passos };
}

export async function salvarMetaEstudo(projetoId: string, minutos: number): Promise<void> {
  const { error } = await supabase.from('hl_projetos').update({ estudo_meta_min: minutos, updated_at: new Date().toISOString() }).eq('id', projetoId);
  if (error) throw error;
}

export async function listarLembretes(projetoId: string): Promise<Lembrete[]> {
  const { data, error } = await supabase.from('hl_lembretes').select('id, projeto_id, texto, cor, feito, created_at').eq('projeto_id', projetoId).order('created_at');
  if (error) throw error;
  return (data as Lembrete[]) || [];
}

export async function criarLembrete(projetoId: string, texto: string, cor: Lembrete['cor']): Promise<Lembrete> {
  const user_id = await requireUserId();
  const l: Lembrete = { id: crypto.randomUUID(), projeto_id: projetoId, texto: texto.trim(), cor, feito: false, created_at: new Date().toISOString() };
  const { error } = await supabase.from('hl_lembretes').insert({ ...l, user_id });
  if (error) throw error;
  return l;
}

export async function alternarLembrete(id: string, feito: boolean): Promise<void> {
  const { error } = await supabase.from('hl_lembretes').update({ feito }).eq('id', id);
  if (error) throw error;
}

export async function apagarLembrete(id: string): Promise<void> {
  const { error } = await supabase.from('hl_lembretes').delete().eq('id', id);
  if (error) throw error;
}

// ---------- Cadastro manual que faltava (10/11/2026): nova etapa, preço visto, nova seção ----------

/** Nova ordem 1..N quando a etapa `id` vai para a posição `ordem`: ela entra ali e as seguintes descem uma posição.
 *  Função pura (usada pelo salvarEtapa e pela dica do formulário). Devolve só as etapas cuja ordem muda. */
export function renumerarEtapas(etapas: { id: string; ordem: number }[], id: string, ordem: number): { id: string; ordem: number }[] {
  const outras = etapas.filter((e) => e.id !== id).sort((a, b) => a.ordem - b.ordem);
  const pos = Math.min(Math.max(ordem, 1), outras.length + 1) - 1;
  const lista = [...outras.slice(0, pos).map((e) => e.id), id, ...outras.slice(pos).map((e) => e.id)];
  const antes = new Map(etapas.map((e) => [e.id, e.ordem]));
  return lista.map((x, i) => ({ id: x, ordem: i + 1 })).filter((x) => antes.get(x.id) !== x.ordem);
}

/** Cria ou edita uma etapa. Regra de 09/12/2026: se a ordem já estiver ocupada, a etapa entra nessa posição e
 *  as seguintes descem uma posição (o projeto fica sempre numerado 1, 2, 3… sem buracos). */
export async function salvarEtapa(projetoId: string, dados: { ordem: number; nome: string; descricao?: string | null }, id?: string): Promise<string> {
  const { data: atuais, error: e0 } = await supabase.from('hl_etapas').select('id, ordem').eq('projeto_id', projetoId);
  if (e0) throw e0;
  const alvo = id ?? crypto.randomUUID();
  const novas = renumerarEtapas(atuais ?? [], alvo, dados.ordem);
  const ordemFinal = novas.find((x) => x.id === alvo)?.ordem ?? (atuais ?? []).find((x) => x.id === alvo)?.ordem ?? dados.ordem;
  const campos = { ordem: ordemFinal, nome: dados.nome.trim(), descricao: dados.descricao ?? null };
  if (id) {
    const { error } = await supabase.from('hl_etapas').update(campos).eq('id', id);
    if (error) throw error;
  } else {
    const userId = await requireUserId();
    const { error } = await supabase.from('hl_etapas').insert({ id: alvo, user_id: userId, projeto_id: projetoId, ...campos });
    if (error) throw error;
  }
  for (const x of novas.filter((x) => x.id !== alvo)) {
    const { error } = await supabase.from('hl_etapas').update({ ordem: x.ordem }).eq('id', x.id);
    if (error) throw error;
  }
  return alvo;
}

// ---------- Decisões e mudanças (09/12/2026, dez09-v2): o registro do projeto feito pela tela ----------

export interface Decisao {
  id: string; projeto_id: string; data: string; titulo: string;
  o_que_mudou: string | null; porque: string | null; afetados: string | null;
  origem: 'manual' | 'claude'; publicacao: string | null; created_at: string; updated_at: string;
}
export type DadosDecisao = Pick<Decisao, 'data' | 'titulo' | 'o_que_mudou' | 'porque' | 'afetados' | 'origem' | 'publicacao'>;

export async function listarDecisoes(projetoId: string): Promise<Decisao[]> {
  const { data, error } = await supabase.from('hl_decisoes').select('*').eq('projeto_id', projetoId)
    .order('data', { ascending: false }).order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as Decisao[];
}

export async function salvarDecisao(projetoId: string, dados: DadosDecisao, id?: string): Promise<string> {
  const campos = { ...dados, titulo: dados.titulo.trim() };
  if (id) {
    const { error } = await supabase.from('hl_decisoes').update({ ...campos, updated_at: new Date().toISOString() }).eq('id', id);
    if (error) throw error;
    return id;
  }
  const userId = await requireUserId();
  const novo = crypto.randomUUID();
  const { error } = await supabase.from('hl_decisoes').insert({ id: novo, user_id: userId, projeto_id: projetoId, ...campos });
  if (error) throw error;
  return novo;
}

export async function apagarDecisao(id: string): Promise<void> {
  const { error } = await supabase.from('hl_decisoes').delete().eq('id', id);
  if (error) throw error;
}

export type DadosPreco = Pick<Preco, 'data' | 'loja' | 'preco_avista'> & Partial<Pick<Preco, 'anuncio' | 'codigo_conferido' | 'forma_avista' | 'parcelas' | 'valor_parcela' | 'total_parcelado' | 'juros' | 'vendedor' | 'link'>>;

/** Registra um preço visto à mão, para um item do projeto ou para um produto do catálogo.
 *  Regra de 08/11/2026: item já comprado não recebe preço novo. */
export async function registrarPrecoVisto(alvo: { projetoId: string; itemId: string } | { produtoId: string }, dados: DadosPreco): Promise<string> {
  const userId = await requireUserId();
  if ('itemId' in alvo) {
    const { count, error: e } = await supabase.from('hl_compras').select('id', { count: 'exact', head: true }).eq('item_id', alvo.itemId);
    if (e) throw e;
    if (count) throw new Error('Este item já foi comprado: não recebe preço novo.');
  }
  const id = crypto.randomUUID();
  const vinculo = 'itemId' in alvo ? { projeto_id: alvo.projetoId, item_id: alvo.itemId } : { projeto_id: null, item_id: null, produto_id: alvo.produtoId };
  const { error } = await supabase.from('hl_precos').insert({ id, user_id: userId, ...vinculo, ...dados, origem: 'manual' });
  if (error) throw error;
  return id;
}

/** Cria ou edita uma seção de documento. Editar guarda a versão anterior (gatilho hl_doc_secoes_versao). */
export async function salvarSecao(projetoId: string, documentoId: string, dados: { titulo: string; conteudo_md: string; ordem?: number }, id?: string): Promise<string> {
  if (id) {
    const { error } = await supabase.from('hl_doc_secoes').update({ titulo: dados.titulo.trim(), conteudo_md: dados.conteudo_md, ...(dados.ordem !== undefined ? { ordem: dados.ordem } : {}), updated_at: new Date().toISOString() }).eq('id', id);
    if (error) throw error;
    return id;
  }
  const userId = await requireUserId();
  let ordem = dados.ordem;
  if (ordem === undefined) {
    const { count, error: e } = await supabase.from('hl_doc_secoes').select('id', { count: 'exact', head: true }).eq('documento_id', documentoId);
    if (e) throw e;
    ordem = count ?? 0;
  }
  const novo = crypto.randomUUID();
  const { error } = await supabase.from('hl_doc_secoes').insert({ id: novo, user_id: userId, projeto_id: projetoId, documento_id: documentoId, ordem, titulo: dados.titulo.trim(), conteudo_md: dados.conteudo_md });
  if (error) throw error;
  return novo;
}

/** Versões anteriores de uma seção (só somam: nada se perde ao editar ou reimportar). */
export async function listarVersoesSecao(secaoId: string): Promise<{ id: string; titulo: string; conteudo_md: string; motivo: string; guardada_em: string }[]> {
  const { data, error } = await supabase.from('hl_doc_secoes_versoes').select('id, titulo, conteudo_md, motivo, guardada_em').eq('secao_id', secaoId).order('guardada_em', { ascending: false });
  if (error) throw error;
  return data || [];
}

/** Seção nova numa posição do documento (11/11/2026, modal "Nova seção do documento"): as seções da posição em diante
 *  descem uma casa. Mudar só a ordem não gera versão (o gatilho guarda versão quando muda título ou conteúdo). */
export async function inserirSecaoEm(projetoId: string, documentoId: string, dados: { titulo: string; conteudo_md: string }, posicao: number): Promise<string> {
  const { data, error } = await supabase.from('hl_doc_secoes').select('id, ordem').eq('documento_id', documentoId).order('ordem');
  if (error) throw error;
  const lista = (data as { id: string; ordem: number }[]) || [];
  const pos = Math.max(0, Math.min(posicao, lista.length));
  // renumera 0..n-1 deixando o buraco na posição escolhida (de trás para frente)
  for (let i = lista.length - 1; i >= 0; i--) {
    const nova = i >= pos ? i + 1 : i;
    if (lista[i].ordem !== nova) {
      const { error: e } = await supabase.from('hl_doc_secoes').update({ ordem: nova }).eq('id', lista[i].id);
      if (e) throw e;
    }
  }
  return salvarSecao(projetoId, documentoId, { ...dados, ordem: pos });
}

// ---------- Datas comerciais cadastradas (nov12_v1, 12/11/2026) ----------

export async function listarDatasComerciais(): Promise<DataComercial[]> {
  const { data, error } = await supabase.from('hl_datas_comerciais').select('id, nome, inicio, fim, anual, forca, nota').order('inicio');
  if (error) throw error;
  return (data as DataComercial[]) || [];
}

/** Cria ou altera a data e remarca os preços já coletados. Devolve quantos preços mudaram de evento. */
export async function salvarDataComercial(dados: Omit<DataComercial, 'id'>, id?: string): Promise<number> {
  const linha = { nome: dados.nome.trim(), inicio: dados.inicio, fim: dados.fim, anual: dados.anual, forca: dados.forca, nota: dados.nota?.trim() || null };
  if (id) {
    const { error } = await supabase.from('hl_datas_comerciais').update({ ...linha, updated_at: new Date().toISOString() }).eq('id', id);
    if (error) throw error;
  } else {
    const userId = await requireUserId();
    const { error } = await supabase.from('hl_datas_comerciais').insert({ id: crypto.randomUUID(), user_id: userId, ...linha });
    if (error) throw error;
  }
  return remarcarEventosPrecos();
}

export async function apagarDataComercial(id: string): Promise<number> {
  const { error } = await supabase.from('hl_datas_comerciais').delete().eq('id', id);
  if (error) throw error;
  return remarcarEventosPrecos();
}

export async function remarcarEventosPrecos(): Promise<number> {
  const { data, error } = await supabase.rpc('hl_precos_remarcar_eventos');
  if (error) throw error;
  return Number(data) || 0;
}

// ---------- Coleta automática: contador e última rodada (02/12/2026) ----------

export type RodadaColeta = {
  id: string; iniciado_em: string; terminado_em: string | null; status: 'gravou' | 'sem_gravar' | 'erro';
  itens: number; ofertas: number; gravados: number; sem_mudanca: number; motivo: string | null;
  detalhe: { item: string; item_id: string; achados: number; gravados: number; sem_mudanca: number; obs: string; erro: boolean;
    recusas?: { loja: string | null; titulo: string | null; preco: number | null; motivo: string }[] }[];
};
export type StatusColeta = {
  agora: string; rotina_ativa: boolean; agenda: string | null; projeto_ativo: boolean; fontes_ativas: boolean;
  coleta_dias: number; pendentes: number;
  proximo_item: { id: string; item: string; vence: string } | null;
  ultima: RodadaColeta | null;
  lojas_avaliar: number;
};

export async function obterStatusColeta(projetoId: string): Promise<StatusColeta> {
  const { data, error } = await supabase.rpc('hl_coleta_status', { p_projeto: projetoId });
  if (error) throw error;
  return data as StatusColeta;
}

// ---------- Lojas da coleta (02/12/2026) ----------

export type SituacaoLoja = 'preferida' | 'avaliar' | 'aceita' | 'bloqueada';
export type LojaColeta = {
  id: string; chave: string; nome: string; situacao: SituacaoLoja;
  ofertas_vistas: number; ofertas_aceitas: number; primeira_vez: string; ultima_vez: string | null; decidido_em: string | null;
  exemplo: { item?: string; titulo?: string | null; preco?: number; url?: string | null; data?: string } | null;
};

export async function listarLojasColeta(): Promise<LojaColeta[]> {
  const { data, error } = await supabase.from('hl_lojas').select('*').order('nome');
  if (error) throw error;
  return (data as LojaColeta[]) || [];
}

export async function definirSituacaoLoja(chave: string, situacao: SituacaoLoja): Promise<void> {
  const { error } = await supabase.rpc('hl_loja_definir', { p_chave: chave, p_situacao: situacao });
  if (error) throw error;
}
