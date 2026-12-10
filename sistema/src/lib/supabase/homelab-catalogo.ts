// Catálogo de produtos, associados e proposta para cliente do Homelab (10/11/2026).
// Regras de casa: nada de .select() depois de insert/update; ids gerados aqui.

import { supabase } from './client';
import { requireUserId } from './auth-helpers';
import type { Associado, EstimativaProduto, Funcao, Loja, MaoObra, Necessidade, Produto, ProdutoLoja, StatusProposta } from '@/types/homelab';

const agora = () => new Date().toISOString();
const chaveDeTexto = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);

async function gravar(tabela: string, campos: Record<string, unknown>, id?: string, extra: Record<string, unknown> = {}): Promise<string> {
  if (id) {
    const { error } = await supabase.from(tabela).update(campos).eq('id', id);
    if (error) throw error;
    return id;
  }
  const userId = await requireUserId();
  const novo = crypto.randomUUID();
  const { error } = await supabase.from(tabela).insert({ id: novo, user_id: userId, ...extra, ...campos });
  if (error) throw error;
  return novo;
}

async function apagar(tabela: string, id: string): Promise<void> {
  const { error } = await supabase.from(tabela).delete().eq('id', id);
  if (error) throw error;
}

// ---------- Catálogo ----------

export interface Catalogo {
  funcoes: Funcao[];
  produtos: Produto[];
  lojas: ProdutoLoja[];
  estimativas: EstimativaProduto[];
}

export async function carregarCatalogo(): Promise<Catalogo> {
  const userId = await requireUserId();
  const [f, p, l, e] = await Promise.all([
    supabase.from('hl_funcoes').select('*').eq('user_id', userId).order('nome'),
    supabase.from('hl_produtos').select('*').eq('user_id', userId).order('marca').order('modelo'),
    supabase.from('hl_produto_lojas').select('*').eq('user_id', userId),
    supabase.from('hl_produto_estimativa').select('*'),
  ]);
  for (const r of [f, p, l, e]) if (r.error) throw r.error;
  return {
    funcoes: (f.data as Funcao[]) || [],
    produtos: (p.data as Produto[]) || [],
    lojas: (l.data as ProdutoLoja[]) || [],
    estimativas: ((e.data as EstimativaProduto[]) || []).map((x) => ({ ...x, media: Number(x.media), minimo: Number(x.minimo), maximo: Number(x.maximo) })),
  };
}

/** Média geral do produto: média das médias por loja (cada loja pesa igual). */
export function estimativaGeral(estimativas: EstimativaProduto[], produtoId: string): number | null {
  const es = estimativas.filter((e) => e.produto_id === produtoId);
  return es.length ? Math.round((es.reduce((s, e) => s + e.media, 0) / es.length) * 100) / 100 : null;
}

export async function salvarFuncao(dados: Omit<Funcao, 'id' | 'chave'> & { chave?: string }, id?: string): Promise<string> {
  const campos = { nome: dados.nome.trim(), mundo: dados.mundo, descricao: dados.descricao, unidade: dados.unidade, updated_at: agora() };
  return gravar('hl_funcoes', id ? campos : { ...campos, chave: dados.chave || chaveDeTexto(dados.nome) }, id);
}
export const apagarFuncao = (id: string) => apagar('hl_funcoes', id);

export async function salvarProduto(dados: Omit<Produto, 'id' | 'chave' | 'foto_path'> & { chave?: string }, id?: string): Promise<string> {
  const campos = {
    funcao_id: dados.funcao_id, marca: dados.marca.trim(), modelo: dados.modelo.trim(), codigo_conferir: dados.codigo_conferir,
    especificacoes: dados.especificacoes, preco_alvo: dados.preco_alvo, obs: dados.obs, updated_at: agora(),
  };
  return gravar('hl_produtos', id ? campos : { ...campos, chave: dados.chave || chaveDeTexto(`${dados.marca} ${dados.modelo}`) }, id);
}
export const apagarProduto = (id: string) => apagar('hl_produtos', id);

export async function salvarProdutoLoja(dados: Omit<ProdutoLoja, 'id'>, id?: string): Promise<string> {
  return gravar('hl_produto_lojas', { ...dados, loja_nome: dados.loja === 'outra' ? dados.loja_nome : null, updated_at: agora() }, id);
}
export const apagarProdutoLoja = (id: string) => apagar('hl_produto_lojas', id);

/** Liga (ou desliga) um item de projeto a um produto do catálogo. */
export async function vincularItemProduto(itemId: string, produtoId: string | null): Promise<void> {
  const { error } = await supabase.from('hl_itens').update({ produto_id: produtoId, updated_at: agora() }).eq('id', itemId);
  if (error) throw error;
}

// ---------- Uso, fotos e preços do produto (telas do catálogo v2, 11/11/2026) ----------

export interface UsoProduto { produto_id: string; projeto_id: string; projeto_nome: string; projeto_tipo: string; item_id: string; item_nome: string; comprado_em: string | null }
export interface UsosCatalogo { itens: UsoProduto[]; propostas: { produto_id: string; projeto_id: string; projeto_nome: string; papel: 'recomendado' | 'economico' }[] }

/** Onde cada produto aparece: itens de projetos (com a data da compra, se houver) e necessidades de propostas. */
export async function carregarUsos(): Promise<UsosCatalogo> {
  const userId = await requireUserId();
  const [it, pr, co, ne] = await Promise.all([
    supabase.from('hl_itens').select('id, projeto_id, item, produto_id').eq('user_id', userId).not('produto_id', 'is', null).is('excluido_em', null),
    supabase.from('hl_projetos').select('id, nome, tipo').eq('user_id', userId),
    supabase.from('hl_compras').select('item_id, data').eq('user_id', userId).not('item_id', 'is', null),
    supabase.from('hl_necessidades').select('projeto_id, produto_recomendado_id, produto_economico_id').eq('user_id', userId),
  ]);
  for (const r of [it, pr, co, ne]) if (r.error) throw r.error;
  const projetos = new Map(((pr.data || []) as { id: string; nome: string; tipo: string }[]).map((p) => [p.id, p]));
  const compra = new Map<string, string>();
  for (const c of (co.data || []) as { item_id: string; data: string }[]) if (!compra.has(c.item_id) || compra.get(c.item_id)! > c.data) compra.set(c.item_id, c.data);
  const itens = ((it.data || []) as { id: string; projeto_id: string; item: string; produto_id: string }[]).map((i) => ({
    produto_id: i.produto_id, projeto_id: i.projeto_id, projeto_nome: projetos.get(i.projeto_id)?.nome ?? '—', projeto_tipo: projetos.get(i.projeto_id)?.tipo ?? 'proprio',
    item_id: i.id, item_nome: i.item, comprado_em: compra.get(i.id) ?? null,
  }));
  const propostas: UsosCatalogo['propostas'] = [];
  for (const n of (ne.data || []) as { projeto_id: string; produto_recomendado_id: string | null; produto_economico_id: string | null }[]) {
    const nome = projetos.get(n.projeto_id)?.nome ?? '—';
    if (n.produto_recomendado_id) propostas.push({ produto_id: n.produto_recomendado_id, projeto_id: n.projeto_id, projeto_nome: nome, papel: 'recomendado' });
    if (n.produto_economico_id) propostas.push({ produto_id: n.produto_economico_id, projeto_id: n.projeto_id, projeto_nome: nome, papel: 'economico' });
  }
  return { itens, propostas };
}

/** Links temporários (1 h) das fotos dos produtos (bucket privado). */
export async function urlsFotosProdutos(caminhos: string[]): Promise<Record<string, string>> {
  const lista = Array.from(new Set(caminhos.filter(Boolean)));
  if (!lista.length) return {};
  const { data, error } = await supabase.storage.from('homelab').createSignedUrls(lista, 3600);
  if (error) throw error;
  const mapa: Record<string, string> = {};
  (data || []).forEach((d, i) => { if (d.signedUrl) mapa[lista[i]] = d.signedUrl; });
  return mapa;
}

/** Envia a foto do produto (JPG, PNG ou WebP, até 2 MB) e troca a anterior. */
export async function enviarFotoProduto(produto: Pick<Produto, 'id' | 'foto_path'>, arquivo: File): Promise<string> {
  if (!/^image\/(jpeg|png|webp)$/.test(arquivo.type)) throw new Error('Use uma imagem JPG, PNG ou WebP.');
  if (arquivo.size > 2 * 1024 * 1024) throw new Error('A foto pode ter até 2 MB.');
  const userId = await requireUserId();
  const ext = arquivo.type === 'image/png' ? 'png' : arquivo.type === 'image/webp' ? 'webp' : 'jpg';
  const caminho = `produtos/${userId}/${produto.id}-${Date.now()}.${ext}`;
  const { error } = await supabase.storage.from('homelab').upload(caminho, arquivo, { contentType: arquivo.type, upsert: false });
  if (error) throw error;
  const { error: e2 } = await supabase.from('hl_produtos').update({ foto_path: caminho, updated_at: agora() }).eq('id', produto.id);
  if (e2) throw e2;
  if (produto.foto_path) await supabase.storage.from('homelab').remove([produto.foto_path]);
  return caminho;
}

export async function removerFotoProduto(produto: Pick<Produto, 'id' | 'foto_path'>): Promise<void> {
  const { error } = await supabase.from('hl_produtos').update({ foto_path: null, updated_at: agora() }).eq('id', produto.id);
  if (error) throw error;
  if (produto.foto_path) await supabase.storage.from('homelab').remove([produto.foto_path]);
}

export interface PrecoProduto { id: string; data: string; loja: string; preco_avista: number; link: string | null; origem: string; evento: string | null }

/** Preços vistos do produto: os gravados direto nele e os dos itens de projeto ligados a ele. */
export async function precosDoProduto(produtoId: string): Promise<PrecoProduto[]> {
  const { data: its, error: e1 } = await supabase.from('hl_itens').select('id').eq('produto_id', produtoId);
  if (e1) throw e1;
  const ids = ((its || []) as { id: string }[]).map((i) => i.id);
  const filtro = ids.length ? `produto_id.eq.${produtoId},item_id.in.(${ids.join(',')})` : `produto_id.eq.${produtoId}`;
  const { data, error } = await supabase.from('hl_precos').select('id, data, loja, preco_avista, link, origem, evento').or(filtro).not('preco_avista', 'is', null).order('data');
  if (error) throw error;
  return ((data || []) as PrecoProduto[]).map((p) => ({ ...p, preco_avista: Number(p.preco_avista) }));
}

// ---------- Associados ----------

export async function listarAssociados(): Promise<Associado[]> {
  const userId = await requireUserId();
  const { data, error } = await supabase.from('hl_associados').select('*').eq('user_id', userId).order('loja');
  if (error) throw error;
  return (data as Associado[]) || [];
}

/** Um identificador por loja: grava por cima se a loja já tiver. */
export async function salvarAssociado(loja: Loja, identificador: string, ativo = true): Promise<string> {
  const atual = (await listarAssociados()).find((a) => a.loja === loja);
  return gravar('hl_associados', { loja, identificador: identificador.trim(), ativo }, atual?.id);
}

// ---------- Proposta (projeto de cliente) ----------

export async function listarNecessidades(projetoId: string): Promise<Necessidade[]> {
  const { data, error } = await supabase.from('hl_necessidades').select('*').eq('projeto_id', projetoId).order('ordem').order('created_at');
  if (error) throw error;
  return (data as Necessidade[]) || [];
}

export async function salvarNecessidade(projetoId: string, dados: Omit<Necessidade, 'id' | 'projeto_id' | 'chave' | 'comprado' | 'comprado_em'> & { chave?: string }, id?: string): Promise<string> {
  const campos = {
    funcao_id: dados.funcao_id, descricao: dados.descricao, mundo: dados.mundo, comodo: dados.comodo, qtd: dados.qtd,
    produto_recomendado_id: dados.produto_recomendado_id, produto_economico_id: dados.produto_economico_id, ordem: dados.ordem, obs: dados.obs, updated_at: agora(),
  };
  const chave = dados.chave || chaveDeTexto(`${dados.descricao || 'necessidade'}-${dados.comodo || ''}`) + '-' + crypto.randomUUID().slice(0, 4);
  return gravar('hl_necessidades', id ? campos : { ...campos, chave }, id, { projeto_id: projetoId });
}
export const apagarNecessidade = (id: string) => apagar('hl_necessidades', id);

export async function marcarNecessidadeComprada(id: string, comprado: boolean): Promise<void> {
  const { error } = await supabase.from('hl_necessidades').update({ comprado, comprado_em: comprado ? agora() : null, updated_at: agora() }).eq('id', id);
  if (error) throw error;
}

export async function listarMaoObra(projetoId: string): Promise<MaoObra[]> {
  const { data, error } = await supabase.from('hl_mao_obra').select('*').eq('projeto_id', projetoId).order('ordem').order('created_at');
  if (error) throw error;
  return ((data as MaoObra[]) || []).map((m) => ({ ...m, valor_fechado: m.valor_fechado === null ? null : Number(m.valor_fechado), horas: m.horas === null ? null : Number(m.horas), valor_hora: m.valor_hora === null ? null : Number(m.valor_hora) }));
}

export async function salvarMaoObra(projetoId: string, dados: Omit<MaoObra, 'id' | 'projeto_id' | 'chave'> & { chave?: string }, id?: string): Promise<string> {
  const campos = { servico: dados.servico.trim(), descricao: dados.descricao, entrega: dados.entrega, cobranca: dados.cobranca, valor_fechado: dados.valor_fechado, horas: dados.horas, valor_hora: dados.valor_hora, ordem: dados.ordem, updated_at: agora() };
  return gravar('hl_mao_obra', id ? campos : { ...campos, chave: dados.chave || chaveDeTexto(dados.servico) }, id, { projeto_id: projetoId });
}
export const apagarMaoObra = (id: string) => apagar('hl_mao_obra', id);

export const totalMaoObra = (m: MaoObra) => (m.cobranca === 'horas' ? Math.round((m.horas ?? 0) * (m.valor_hora ?? 0) * 100) / 100 : m.valor_fechado ?? 0);

/** Totais da proposta. "escolha" diz de qual loja (ou do mais barato por item) sai o preço de cada necessidade. */
export function totaisProposta(
  necessidades: Necessidade[], estimativas: EstimativaProduto[], maoObra: MaoObra[],
  escolha: Loja | 'melhor' | Record<string, Loja>, faixa: 'recomendado' | 'economico' = 'recomendado',
): { equipamentos: number; maoObra: number; total: number; semPreco: number } {
  let equipamentos = 0, semPreco = 0;
  for (const n of necessidades) {
    const produto = faixa === 'economico' ? n.produto_economico_id ?? n.produto_recomendado_id : n.produto_recomendado_id;
    const es = estimativas.filter((e) => e.produto_id === produto);
    const loja = typeof escolha === 'string' ? escolha : escolha[n.id] ?? 'melhor';
    const e = loja === 'melhor' ? [...es].sort((a, b) => a.media - b.media)[0] : es.find((x) => x.loja === loja);
    if (!e) { semPreco++; continue; }
    equipamentos += e.media * n.qtd;
  }
  const mo = maoObra.reduce((s, m) => s + totalMaoObra(m), 0);
  const r = (x: number) => Math.round(x * 100) / 100;
  return { equipamentos: r(equipamentos), maoObra: r(mo), total: r(equipamentos + mo), semPreco };
}

/** Gera (ou troca) o link público da proposta. Trocar invalida o link antigo. */
export async function gerarLinkProposta(projetoId: string): Promise<string> {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  const token = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  const { error } = await supabase.from('hl_projetos').update({ proposta_token: token, proposta_em: agora(), updated_at: agora() }).eq('id', projetoId);
  if (error) throw error;
  return token;
}

export async function definirStatusProposta(projetoId: string, status: StatusProposta): Promise<void> {
  const { error } = await supabase.from('hl_projetos').update({ proposta_status: status, updated_at: agora() }).eq('id', projetoId);
  if (error) throw error;
}

/** Códigos de associado copiados para o projeto (o link público usa este retrato). */
export async function definirRastreio(projetoId: string, rastreio: Partial<Record<Loja, string>>): Promise<void> {
  const { error } = await supabase.from('hl_projetos').update({ rastreio, updated_at: agora() }).eq('id', projetoId);
  if (error) throw error;
}

export async function salvarDadosCliente(projetoId: string, dados: { cliente_nome?: string | null; objetivo?: string | null; mundos?: string[]; comodos?: string[] }): Promise<void> {
  const { error } = await supabase.from('hl_projetos').update({ ...dados, updated_at: agora() }).eq('id', projetoId);
  if (error) throw error;
}

// ---------- Página pública (sem login) ----------

export interface LojaPublica { loja: Loja; nome: string | null; link: string | null; associado: boolean; rastreio: string | null; media: number | null; minimo: number | null; maximo: number | null; coletas: number | null; ultima: string | null }
export interface ProdutoPublico { marca: string; modelo: string; foto: string | null; especificacoes: [string, string][]; lojas: LojaPublica[] }
export interface PropostaPublica {
  projeto: { nome: string; cliente: string | null; objetivo: string | null; mundos: string[] | null; comodos: string[] | null; data: string | null; status: StatusProposta };
  necessidades: { id: string; descricao: string | null; mundo: string | null; comodo: string | null; qtd: number; unidade?: string | null; comprado: boolean; recomendado: ProdutoPublico | null; economico: ProdutoPublico | null }[];
  mao_obra: { servico: string; descricao: string | null; entrega: string | null; total: number | null }[];
}

export async function carregarPropostaPublica(token: string): Promise<PropostaPublica | null> {
  const { data, error } = await supabase.rpc('hl_proposta_publica', { p_token: token });
  if (error) throw error;
  return (data as PropostaPublica | null) ?? null;
}

export async function marcarCompradoPublico(token: string, necessidadeId: string, comprado: boolean): Promise<boolean> {
  const { data, error } = await supabase.rpc('hl_proposta_marcar', { p_token: token, p_necessidade: necessidadeId, p_comprado: comprado });
  if (error) throw error;
  return !!data;
}

/** Link final da loja com o código de associado do projeto. Amazon: tag=; Mercado Livre e AliExpress: o link de associado já vem pronto da loja. */
export function linkComRastreio(l: LojaPublica): string | null {
  if (!l.link) return null;
  if (l.associado || !l.rastreio) return l.link;
  if (l.loja === 'amazon') {
    try { const u = new URL(l.link); u.searchParams.set('tag', l.rastreio); return u.toString(); } catch { return l.link; }
  }
  return l.link;
}
