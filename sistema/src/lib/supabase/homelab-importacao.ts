// Importação por Markdown do Homelab (10/11/2026): carrega o que já existe, confere e grava em lote com progresso,
// registrando cada importação em hl_importacoes / hl_importacao_registros. Nada é apagado; "desfazer" remove só o
// que a própria importação criou.
//
// Regras de casa (homelab.ts): nada de .select() depois de insert/update; ids gerados aqui.

import { supabase } from './client';
import { requireUserId } from './auth-helpers';
import { MODELOS, type Bloco, type Tabela } from '@/lib/homelab/importacao/modelos';
import { normalizar, type ArquivoLido, type Valor } from '@/lib/homelab/importacao/ler';
import { chaveDe, conferirTabela, type ContextoConferir, type LinhaConferida, type Ref } from '@/lib/homelab/importacao/conferir';

type Row = Record<string, unknown> & { id: string };
type Existente = { id: string; valores: Record<string, Valor> };

const n = (v: unknown) => (v === undefined || v === null || v === '' ? '' : normalizar(String(v)));

// ---------- contexto (o que já existe) ----------

export interface Contexto {
  userId: string;
  projetoId: string | null;
  etapas: Map<string, string>;          // ordem → id
  itens: Map<string, Row>;              // chave normalizada → linha
  funcoes: Map<string, Row>;
  produtos: Map<string, Row>;
  itensComprados: Set<string>;          // chaves normalizadas
  existentes: Record<string, Map<string, Existente>>;
}

async function todos<T = Row>(tabela: string, filtro: (q: any) => any): Promise<T[]> { // eslint-disable-line @typescript-eslint/no-explicit-any
  const { data, error } = await filtro(supabase.from(tabela).select('*'));
  if (error) throw error;
  return (data as T[]) || [];
}

export async function carregarContexto(projetoId: string | null): Promise<Contexto> {
  const userId = await requireUserId();
  const [etapas, itens, compras, funcoes, produtos, lojas, etiquetas, necessidades, maoObra, precos] = await Promise.all([
    projetoId ? todos('hl_etapas', (q) => q.eq('projeto_id', projetoId)) : Promise.resolve([]),
    projetoId ? todos('hl_itens', (q) => q.eq('projeto_id', projetoId)) : Promise.resolve([]),
    projetoId ? todos('hl_compras', (q) => q.eq('projeto_id', projetoId)) : Promise.resolve([]),
    todos('hl_funcoes', (q) => q.eq('user_id', userId)),
    todos('hl_produtos', (q) => q.eq('user_id', userId)),
    todos('hl_produto_lojas', (q) => q.eq('user_id', userId)),
    projetoId ? todos('hl_etiquetas', (q) => q.eq('projeto_id', projetoId)) : Promise.resolve([]),
    projetoId ? todos('hl_necessidades', (q) => q.eq('projeto_id', projetoId)) : Promise.resolve([]),
    projetoId ? todos('hl_mao_obra', (q) => q.eq('projeto_id', projetoId)) : Promise.resolve([]),
    projetoId ? todos('hl_precos', (q) => q.eq('projeto_id', projetoId)) : Promise.resolve([]),
  ]);
  const etapaPorId = new Map(etapas.map((e) => [e.id, String(e.ordem)]));
  const itemPorId = new Map(itens.map((i) => [i.id, String(i.chave)]));
  const funcaoPorId = new Map(funcoes.map((f) => [f.id, String(f.chave)]));
  const produtoPorId = new Map(produtos.map((p) => [p.id, String(p.chave)]));
  const ctx: Contexto = {
    userId, projetoId,
    etapas: new Map(etapas.map((e) => [String(e.ordem), e.id])),
    itens: new Map(itens.map((i) => [n(i.chave), i])),
    funcoes: new Map(funcoes.map((f) => [n(f.chave), f])),
    produtos: new Map(produtos.map((p) => [n(p.chave), p])),
    itensComprados: new Set(compras.map((c) => n(itemPorId.get(String(c.item_id))))),
    existentes: {},
  };
  const indexar = (tabela: Tabela, linhas: Row[], paraCols: (r: Row) => Record<string, Valor>) => {
    const m = new Map<string, Existente>();
    for (const r of linhas) { const valores = paraCols(r); m.set(chaveDe(tabela, valores), { id: r.id, valores }); }
    ctx.existentes[tabela.id] = m;
  };
  const tab = (bloco: Bloco, id: string) => MODELOS[bloco].tabelas.find((t) => t.id === id)!;
  const v = (x: unknown) => (x === undefined ? null : (x as Valor));
  indexar(tab('etapas', 'etapas'), etapas, (r) => ({ ordem: v(r.ordem), nome: v(r.nome), descricao: v(r.descricao) }));
  indexar(tab('itens', 'itens'), itens.filter((i) => !i.excluido_em), (r) => ({
    chave: v(r.chave), item: v(r.item), modelo: v(r.modelo), codigo: v(r.codigo), etapa: etapaPorId.get(String(r.etapa_id)) ?? null,
    qtd: v(r.qtd), preco_alvo: r.preco_alvo === null ? null : Number(r.preco_alvo), mundo: v(r.mundo), produto: produtoPorId.get(String(r.produto_id)) ?? null,
    pesquisar: v(r.pesquisar), hostname: v(r.hostname), ip: v(r.ip), vlan: v(r.vlan), porta: v(r.porta), tomada: v(r.tomada), obs: v(r.obs),
  }));
  indexar(tab('compras', 'compras'), compras, (r) => ({
    item: itemPorId.get(String(r.item_id)) ?? null, data: v(r.data), loja: v(r.loja), qtd: v(r.qtd), valor_pago: r.valor_pago === null ? null : Number(r.valor_pago),
    forma_pagamento: v(r.forma_pagamento), parcelas: v(r.parcelas), vendedor: v(r.vendedor), obs: v(r.obs),
  }));
  indexar(tab('precos', 'precos'), precos, (r) => ({
    item: itemPorId.get(String(r.item_id)) ?? null, produto: produtoPorId.get(String(r.produto_id)) ?? null, loja: v(r.loja), data: v(r.data),
    preco_avista: r.preco_avista === null ? null : Number(r.preco_avista), parcelas: v(r.parcelas), valor_parcela: r.valor_parcela === null ? null : Number(r.valor_parcela),
    link: v(r.link), anuncio: v(r.anuncio), codigo_conferido: v(r.codigo_conferido),
  }));
  indexar(tab('etiquetas', 'etiquetas'), etiquetas, (r) => ({
    titulo: v(r.titulo), tipo: v(r.tipo), item: itemPorId.get(String(r.item_id)) ?? null, linha2: v(r.linha2), linha3: v(r.linha3), linha4: v(r.linha4), qr: v(r.qr), copias: v(r.copias),
  }));
  indexar(tab('catalogo', 'funcoes'), funcoes, (r) => ({ chave: v(r.chave), nome: v(r.nome), mundo: v(r.mundo), descricao: v(r.descricao), unidade: v(r.unidade) }));
  indexar(tab('catalogo', 'produtos'), produtos, (r) => ({
    chave: v(r.chave), funcao: funcaoPorId.get(String(r.funcao_id)) ?? null, marca: v(r.marca), modelo: v(r.modelo), codigo_conferir: v(r.codigo_conferir),
    preco_alvo: r.preco_alvo === null ? null : Number(r.preco_alvo), especificacoes: (r.especificacoes as Valor) ?? [], obs: v(r.obs),
  }));
  indexar(tab('catalogo', 'lojas'), lojas, (r) => ({
    produto: produtoPorId.get(String(r.produto_id)) ?? null, loja: v(r.loja), loja_nome: v(r.loja_nome), link_pesquisa: v(r.link_pesquisa), link_associado: v(r.link_associado),
  }));
  indexar(tab('proposta', 'necessidades'), necessidades, (r) => ({
    chave: v(r.chave), funcao: funcaoPorId.get(String(r.funcao_id)) ?? null, descricao: v(r.descricao), mundo: v(r.mundo), comodo: v(r.comodo), qtd: v(r.qtd),
    recomendado: produtoPorId.get(String(r.produto_recomendado_id)) ?? null, economico: produtoPorId.get(String(r.produto_economico_id)) ?? null, obs: v(r.obs),
  }));
  indexar(tab('proposta', 'mao_obra'), maoObra, (r) => ({
    chave: v(r.chave), servico: v(r.servico), descricao: v(r.descricao), entrega: v(r.entrega), cobranca: v(r.cobranca),
    valor_fechado: r.valor_fechado === null ? null : Number(r.valor_fechado), horas: r.horas === null ? null : Number(r.horas), valor_hora: r.valor_hora === null ? null : Number(r.valor_hora),
  }));
  return ctx;
}

// ---------- conferir ----------

export interface Conferencia {
  bloco: Bloco;
  linhas: LinhaConferida[];
  projetoNome?: string;                 // bloco "projeto": nome do projeto (novo ou existente)
  projetoNovo?: boolean;
  documento?: { slug: string; titulo: string; tipo: string; existe: boolean };
}

export async function conferirArquivo(arq: ArquivoLido, projetoId: string | null): Promise<Conferencia> {
  const bloco = arq.bloco!;
  let alvo = projetoId;
  let projetoNome: string | undefined;
  let projetoNovo: boolean | undefined;

  if (bloco === 'projeto') {
    const pl = arq.tabelas.find((t) => t.tabela.id === 'projeto');
    projetoNome = pl?.linhas.find((l) => normalizar(l.celulas.campo || '') === 'nome')?.celulas.valor?.trim();
    const { data } = await supabase.from('hl_projetos').select('id').eq('nome', projetoNome || '').limit(1);
    alvo = (data as { id: string }[] | null)?.[0]?.id ?? null;
    projetoNovo = !alvo;
  }

  const ctx = await carregarContexto(alvo);
  const refs: Record<Ref, Set<string>> = {
    etapa: new Set(ctx.etapas.keys()), item: new Set(ctx.itens.keys()), produto: new Set(ctx.produtos.keys()), funcao: new Set(ctx.funcoes.keys()),
  };
  const cc: ContextoConferir = { existentes: Object.fromEntries(Object.entries(ctx.existentes).map(([k, m]) => [k, new Map(Array.from(m.entries()).map(([c, e]) => [c, e.valores]))])), refs };

  if (bloco === 'documento') {
    const slug = (arq.cabecalho.documento || 'guia').trim();
    const titulo = (arq.cabecalho.titulo || arq.tituloDocumento || slug).trim();
    const tipo = ['guia', 'manual', 'apoio'].includes(arq.cabecalho.tipo) ? arq.cabecalho.tipo : 'apoio';
    const { data: docs } = alvo ? await supabase.from('hl_documentos').select('id').eq('projeto_id', alvo).eq('slug', slug).limit(1) : { data: [] };
    const docId = (docs as { id: string }[] | null)?.[0]?.id;
    const secoes = docId ? await todos('hl_doc_secoes', (q) => q.eq('documento_id', docId)) : [];
    const porTitulo = new Map(secoes.map((s) => [String(s.titulo), s]));
    const linhas: LinhaConferida[] = arq.secoes.map((s, i) => {
      const atual = porTitulo.get(s.titulo);
      const mudou = atual && String(atual.conteudo_md ?? '') !== s.conteudo;
      return {
        tabela: 'secoes', numero: i + 1, chave: s.titulo, situacao: !atual ? 'novo' : mudou ? 'atualiza' : 'igual',
        valores: { titulo: s.titulo, conteudo: s.conteudo, ordem: s.ordem }, celulas: { titulo: s.titulo },
        mudancas: mudou ? [{ col: 'conteudo', rotulo: 'Conteúdo', antes: `${String(atual!.conteudo_md ?? '').length} caracteres`, depois: `${s.conteudo.length} caracteres` }] : [],
        erros: s.titulo ? [] : ['Seção sem título'], avisos: [], incluir: !atual || !!mudou,
      };
    });
    return { bloco, linhas, documento: { slug, titulo, tipo, existe: !!docId } };
  }

  const linhas: LinhaConferida[] = [];
  for (const t of arq.tabelas) {
    if (t.tabela.id === 'projeto') {
      linhas.push(...t.linhas.map((l, i): LinhaConferida => ({
        tabela: 'projeto', numero: l.numero, chave: normalizar(l.celulas.campo || ''), situacao: projetoNovo ? 'novo' : 'atualiza',
        valores: { campo: l.celulas.campo, valor: l.celulas.valor ?? '' }, celulas: l.celulas, mudancas: [], erros: projetoNome || i ? [] : ['Falta a linha "nome"'], avisos: [], incluir: true,
      })));
      continue;
    }
    const conferidas = conferirTabela(t, cc);
    // o que este arquivo cria passa a valer como referência para as tabelas seguintes (etapas → itens, funções → produtos → lojas)
    for (const l of conferidas) {
      if (l.situacao === 'erro') continue;
      if (t.tabela.id === 'etapas') refs.etapa.add(String(l.valores.ordem));
      if (t.tabela.id === 'itens') refs.item.add(n(l.valores.chave));
      if (t.tabela.id === 'funcoes') refs.funcao.add(n(l.valores.chave));
      if (t.tabela.id === 'produtos') refs.produto.add(n(l.valores.chave));
    }
    // regra de 08/11/2026: item comprado não recebe preço novo
    if (t.tabela.id === 'precos') for (const l of conferidas) {
      if (typeof l.valores.item === 'string' && ctx.itensComprados.has(n(l.valores.item)) && l.situacao !== 'erro') {
        l.erros.push('Item já comprado: não recebe preço novo (regra de 08/11/2026)'); l.situacao = 'erro'; l.incluir = false;
      }
    }
    linhas.push(...conferidas);
  }
  // As referências criadas pelo próprio arquivo podem ter sido acusadas como erro antes de a tabela anterior ser lida:
  // quando a tabela de destino vem antes no arquivo, a conferência acima já as considera.
  return { bloco, linhas, projetoNome, projetoNovo };
}

// ---------- gravar ----------

/** Evento de cada linha gravada (para o registro em tempo real da etapa 5). */
export interface EventoGravacao { tabela: string; chave: string; numero: number; acao: 'criado' | 'atualizado' | 'falha' | 'projeto'; mensagem?: string }

export interface ResultadoGravacao { importacaoId: string; criados: number; atualizados: number; ignorados: number; erros: number; falhas: string[] }

const TABELA_DB: Record<string, string> = {
  etapas: 'hl_etapas', itens: 'hl_itens', compras: 'hl_compras', precos: 'hl_precos', etiquetas: 'hl_etiquetas',
  funcoes: 'hl_funcoes', produtos: 'hl_produtos', lojas: 'hl_produto_lojas', necessidades: 'hl_necessidades', mao_obra: 'hl_mao_obra', secoes: 'hl_doc_secoes',
};

/** Converte os valores da linha (colunas do modelo) para as colunas do banco; refs viram ids. */
function paraBanco(tabela: string, v: Record<string, Valor>, ctx: Contexto, criando: boolean): Record<string, unknown> {
  const d: Record<string, unknown> = {};
  const set = (col: string, db = col) => { if (v[col] !== undefined) d[db] = v[col]; };
  const ref = (col: string, mapa: Map<string, Row>, db: string) => { if (typeof v[col] === 'string') d[db] = mapa.get(n(v[col]))?.id ?? null; };
  switch (tabela) {
    case 'etapas': set('ordem'); set('nome'); set('descricao'); break;
    case 'itens':
      ['chave', 'item', 'modelo', 'codigo', 'qtd', 'preco_alvo', 'mundo', 'pesquisar', 'hostname', 'ip', 'vlan', 'porta', 'tomada', 'obs'].forEach((c) => set(c));
      if (v.etapa !== undefined) d.etapa_id = ctx.etapas.get(String(v.etapa)) ?? null;
      ref('produto', ctx.produtos, 'produto_id');
      if (criando && d.qtd === undefined) d.qtd = 1;
      break;
    case 'compras': {
      const item = typeof v.item === 'string' ? ctx.itens.get(n(v.item)) : undefined;
      if (item) { d.item_id = item.id; d.item_nome = `${item.item}${item.modelo ? ` (${item.modelo})` : ''}`; }
      ['data', 'loja', 'qtd', 'valor_pago', 'forma_pagamento', 'parcelas', 'vendedor', 'obs'].forEach((c) => set(c));
      if (criando && d.qtd === undefined) d.qtd = 1;
      break;
    }
    case 'precos':
      ref('item', ctx.itens, 'item_id'); ref('produto', ctx.produtos, 'produto_id');
      ['loja', 'data', 'preco_avista', 'parcelas', 'valor_parcela', 'link', 'anuncio', 'codigo_conferido'].forEach((c) => set(c));
      if (criando) d.origem = 'importado';
      break;
    case 'etiquetas':
      ['titulo', 'tipo', 'linha2', 'linha3', 'linha4', 'qr', 'copias'].forEach((c) => set(c)); ref('item', ctx.itens, 'item_id'); break;
    case 'funcoes': ['chave', 'nome', 'mundo', 'descricao', 'unidade'].forEach((c) => set(c)); break;
    case 'produtos': ['chave', 'marca', 'modelo', 'codigo_conferir', 'preco_alvo', 'especificacoes', 'obs'].forEach((c) => set(c)); ref('funcao', ctx.funcoes, 'funcao_id'); break;
    case 'lojas': ['loja', 'loja_nome', 'link_pesquisa', 'link_associado'].forEach((c) => set(c)); ref('produto', ctx.produtos, 'produto_id'); break;
    case 'necessidades':
      ['chave', 'descricao', 'mundo', 'comodo', 'qtd', 'obs'].forEach((c) => set(c));
      ref('funcao', ctx.funcoes, 'funcao_id'); ref('recomendado', ctx.produtos, 'produto_recomendado_id'); ref('economico', ctx.produtos, 'produto_economico_id');
      break;
    case 'mao_obra': ['chave', 'servico', 'descricao', 'entrega', 'cobranca', 'valor_fechado', 'horas', 'valor_hora'].forEach((c) => set(c)); break;
  }
  return d;
}

const DE_PROJETO = new Set(['etapas', 'itens', 'compras', 'precos', 'etiquetas', 'necessidades', 'mao_obra']);
const ORDEM_TABELAS = ['projeto', 'etapas', 'funcoes', 'produtos', 'lojas', 'itens', 'compras', 'precos', 'etiquetas', 'necessidades', 'mao_obra', 'secoes'];

export async function gravarImportacao(
  conf: Conferencia, projetoId: string | null, arquivo: string, onProgresso?: (feitos: number, total: number, evento?: EventoGravacao) => void,
): Promise<ResultadoGravacao> {
  const userId = await requireUserId();
  const agora = () => new Date().toISOString();
  const incluidas = conf.linhas.filter((l) => l.incluir && (l.situacao === 'novo' || l.situacao === 'atualiza'));
  const total = incluidas.length;
  let feitos = 0;
  const falhas: string[] = [];
  let criados = 0, atualizados = 0;

  // projeto (bloco "projeto"): cria ou completa
  let alvo = projetoId;
  if (conf.bloco === 'projeto') {
    const campos = Object.fromEntries(conf.linhas.filter((l) => l.tabela === 'projeto').map((l) => [normalizar(String(l.valores.campo)), String(l.valores.valor ?? '').trim()]));
    const lista = (s?: string) => (s ? s.split(/[;,]/).map((x) => x.trim()).filter(Boolean) : undefined);
    const dados: Record<string, unknown> = {};
    const put = (k: string, val: unknown) => { if (val !== undefined && val !== '') dados[k] = val; };
    put('descricao', campos.descricao); put('local', campos.local); put('tensao', campos.tensao); put('objetivo', campos.objetivo);
    put('cliente_nome', campos.cliente); put('mundos', lista(campos.mundos)); put('comodos', lista(campos.comodos));
    if (campos.tipo && ['proprio', 'cliente'].includes(normalizar(campos.tipo))) dados.tipo = normalizar(campos.tipo);
    if (conf.projetoNovo) {
      alvo = crypto.randomUUID();
      const { error } = await supabase.from('hl_projetos').insert({ id: alvo, user_id: userId, nome: conf.projetoNome, tipo: 'proprio', ...dados });
      if (error) throw error;
    } else {
      const { data } = await supabase.from('hl_projetos').select('id').eq('nome', conf.projetoNome || '').limit(1);
      alvo = (data as { id: string }[] | null)?.[0]?.id ?? null;
      if (alvo && Object.keys(dados).length) await supabase.from('hl_projetos').update({ ...dados, updated_at: agora() }).eq('id', alvo);
    }
  }

  const importacaoId = crypto.randomUUID();
  {
    const { error } = await supabase.from('hl_importacoes').insert({
      id: importacaoId, user_id: userId, projeto_id: alvo, bloco: conf.bloco, arquivo, modelo: `homelab/${conf.bloco} v${MODELOS[conf.bloco].versao}`,
    });
    if (error) throw error;
  }
  const registros: { id: string; user_id: string; importacao_id: string; tabela: string; registro_id: string; acao: string; antes: unknown }[] = [];

  // documento: cria o documento se precisar
  let docId: string | null = null;
  if (conf.bloco === 'documento' && conf.documento && alvo) {
    const { data } = await supabase.from('hl_documentos').select('id').eq('projeto_id', alvo).eq('slug', conf.documento.slug).limit(1);
    docId = (data as { id: string }[] | null)?.[0]?.id ?? null;
    if (!docId) {
      docId = crypto.randomUUID();
      const { error } = await supabase.from('hl_documentos').insert({ id: docId, user_id: userId, projeto_id: alvo, slug: conf.documento.slug, titulo: conf.documento.titulo, tipo: conf.documento.tipo });
      if (error) throw error;
      registros.push({ id: crypto.randomUUID(), user_id: userId, importacao_id: importacaoId, tabela: 'hl_documentos', registro_id: docId, acao: 'criado', antes: null });
    }
  }

  // contexto fresco do projeto alvo (ids das etapas/itens/produtos criados nesta mesma gravação entram conforme avança)
  const ctx = await carregarContexto(alvo);
  const proximas = [...incluidas].sort((a, b) => ORDEM_TABELAS.indexOf(a.tabela) - ORDEM_TABELAS.indexOf(b.tabela));

  for (const l of proximas) {
    let evento: EventoGravacao = { tabela: l.tabela, chave: l.chave, numero: l.numero, acao: 'falha' };
    try {
      if (l.tabela === 'projeto') { feitos++; onProgresso?.(feitos, total, { tabela: 'projeto', chave: String(l.valores.campo ?? ''), numero: l.numero, acao: 'projeto' }); continue; }
      const db = TABELA_DB[l.tabela];
      if (l.tabela === 'secoes') {
        const { data } = await supabase.from('hl_doc_secoes').select('id, conteudo_md').eq('documento_id', docId).eq('titulo', String(l.valores.titulo)).limit(1);
        const atual = (data as { id: string; conteudo_md: string }[] | null)?.[0];
        if (atual) {
          const { error } = await supabase.from('hl_doc_secoes').update({ conteudo_md: l.valores.conteudo, updated_at: agora() }).eq('id', atual.id);
          if (error) throw error;
          registros.push({ id: crypto.randomUUID(), user_id: userId, importacao_id: importacaoId, tabela: db, registro_id: atual.id, acao: 'atualizado', antes: { tamanho: atual.conteudo_md?.length ?? 0 } });
          atualizados++; evento = { ...evento, acao: 'atualizado' };
        } else {
          const { count } = await supabase.from('hl_doc_secoes').select('id', { count: 'exact', head: true }).eq('documento_id', docId);
          const id = crypto.randomUUID();
          const { error } = await supabase.from('hl_doc_secoes').insert({ id, user_id: userId, projeto_id: alvo, documento_id: docId, ordem: (count ?? 0), titulo: l.valores.titulo, conteudo_md: l.valores.conteudo });
          if (error) throw error;
          registros.push({ id: crypto.randomUUID(), user_id: userId, importacao_id: importacaoId, tabela: db, registro_id: id, acao: 'criado', antes: null });
          criados++; evento = { ...evento, acao: 'criado' };
        }
      } else {
        const existente = ctx.existentes[l.tabela]?.get(l.chave);
        const dados = paraBanco(l.tabela, l.valores, ctx, !existente);
        if (existente) {
          const { error } = await supabase.from(db).update({ ...dados, ...(l.tabela === 'etapas' || l.tabela === 'etiquetas' || l.tabela === 'precos' || l.tabela === 'compras' ? {} : { updated_at: agora() }) }).eq('id', existente.id);
          if (error) throw error;
          registros.push({ id: crypto.randomUUID(), user_id: userId, importacao_id: importacaoId, tabela: db, registro_id: existente.id, acao: 'atualizado', antes: Object.fromEntries(l.mudancas.map((m) => [m.col, m.antes ?? null])) });
          atualizados++; evento = { ...evento, acao: 'atualizado', mensagem: l.mudancas.map((m) => m.rotulo).join(', ') };
        } else {
          const id = crypto.randomUUID();
          const base: Record<string, unknown> = { id, user_id: userId };
          if (DE_PROJETO.has(l.tabela)) base.projeto_id = alvo;
          if (l.tabela === 'precos' && !dados.item_id) base.projeto_id = null;
          const { error } = await supabase.from(db).insert({ ...base, ...dados });
          if (error) throw error;
          registros.push({ id: crypto.randomUUID(), user_id: userId, importacao_id: importacaoId, tabela: db, registro_id: id, acao: 'criado', antes: null });
          criados++; evento = { ...evento, acao: 'criado' };
          // o que acabou de ser criado vira referência para as próximas linhas
          const row = { id, ...dados } as Row;
          if (l.tabela === 'etapas') ctx.etapas.set(String(dados.ordem), id);
          if (l.tabela === 'itens') ctx.itens.set(n(dados.chave), row);
          if (l.tabela === 'funcoes') ctx.funcoes.set(n(dados.chave), row);
          if (l.tabela === 'produtos') ctx.produtos.set(n(dados.chave), row);
        }
        // regra de 08/11/2026: comprar tira o item da coleta
        if (l.tabela === 'compras' && dados.item_id) await supabase.from('hl_itens').update({ pesquisar: false, updated_at: agora() }).eq('id', dados.item_id as string);
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      falhas.push(`Linha ${l.numero} (${l.chave}): ${msg}`);
      evento = { ...evento, acao: 'falha', mensagem: msg };
    }
    feitos++;
    onProgresso?.(feitos, total, evento);
  }

  if (registros.length) {
    for (let i = 0; i < registros.length; i += 200) {
      const { error } = await supabase.from('hl_importacao_registros').insert(registros.slice(i, i + 200));
      if (error) falhas.push(`Histórico: ${error.message}`);
    }
  }
  const ignorados = conf.linhas.filter((l) => l.situacao === 'igual' || (!l.incluir && l.situacao !== 'erro')).length;
  const erros = conf.linhas.filter((l) => l.situacao === 'erro').length + falhas.length;
  await supabase.from('hl_importacoes').update({ criados, atualizados, ignorados, erros, detalhes: { falhas } }).eq('id', importacaoId);
  return { importacaoId, criados, atualizados, ignorados, erros, falhas };
}

// ---------- histórico ----------

export interface Importacao {
  id: string; projeto_id: string | null; bloco: Bloco; arquivo: string | null; modelo: string | null;
  criados: number; atualizados: number; ignorados: number; erros: number; desfeita_em: string | null; created_at: string;
  detalhes: { falhas?: string[] } | null;
}

export async function listarImportacoes(projetoId: string | null, limite = 30): Promise<Importacao[]> {
  const userId = await requireUserId();
  let q = supabase.from('hl_importacoes').select('*').eq('user_id', userId).order('created_at', { ascending: false }).limit(limite);
  if (projetoId) q = q.or(`projeto_id.eq.${projetoId},projeto_id.is.null`);
  const { data, error } = await q;
  if (error) throw error;
  return (data as Importacao[]) || [];
}

/** Desfaz uma importação: remove só os registros que ela criou (os atualizados ficam como estão) e marca a data. */
export async function desfazerImportacao(id: string): Promise<number> {
  const { data, error } = await supabase.from('hl_importacao_registros').select('tabela, registro_id').eq('importacao_id', id).eq('acao', 'criado');
  if (error) throw error;
  const criados = (data as { tabela: string; registro_id: string }[]) || [];
  // ordem inversa das dependências: filhos antes dos pais
  const ordem = ['hl_doc_secoes', 'hl_mao_obra', 'hl_necessidades', 'hl_etiquetas', 'hl_precos', 'hl_compras', 'hl_itens', 'hl_produto_lojas', 'hl_produtos', 'hl_funcoes', 'hl_etapas', 'hl_documentos'];
  let removidos = 0;
  for (const tabela of ordem) {
    const ids = criados.filter((c) => c.tabela === tabela).map((c) => c.registro_id);
    for (let i = 0; i < ids.length; i += 100) {
      const { error: e } = await supabase.from(tabela).delete().in('id', ids.slice(i, i + 100));
      if (e) throw e;
      removidos += ids.slice(i, i + 100).length;
    }
  }
  const { error: e2 } = await supabase.from('hl_importacoes').update({ desfeita_em: new Date().toISOString() }).eq('id', id);
  if (e2) throw e2;
  return removidos;
}

/** Quantos registros cada bloco já tem (os números dos cartões da tela Importar). */
export async function contarBlocos(projetoId: string): Promise<Partial<Record<Bloco, number>>> {
  const userId = await requireUserId();
  const conta = async (tabela: string, filtro: (q: any) => any) => { // eslint-disable-line @typescript-eslint/no-explicit-any
    const { count } = await filtro(supabase.from(tabela).select('id', { count: 'exact', head: true }));
    return count ?? 0;
  };
  const [etapas, itens, compras, precos, documento, etiquetas, catalogo, proposta] = await Promise.all([
    conta('hl_etapas', (q) => q.eq('projeto_id', projetoId)),
    conta('hl_itens', (q) => q.eq('projeto_id', projetoId).is('excluido_em', null)),
    conta('hl_compras', (q) => q.eq('projeto_id', projetoId)),
    conta('hl_precos', (q) => q.eq('projeto_id', projetoId)),
    conta('hl_documentos', (q) => q.eq('projeto_id', projetoId)),
    conta('hl_etiquetas', (q) => q.eq('projeto_id', projetoId)),
    conta('hl_produtos', (q) => q.eq('user_id', userId)),
    conta('hl_necessidades', (q) => q.eq('projeto_id', projetoId)),
  ]);
  return { etapas, itens, compras, precos, documento, etiquetas, catalogo, proposta };
}
