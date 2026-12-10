// Homelab (nov8) — tipos das tabelas hl_* (ver supabase/migrations/nov8_v1_homelab_fundacao.sql).

export type TipoProjeto = 'proprio' | 'cliente';

export interface Projeto {
  id: string;
  user_id: string;
  nome: string;
  descricao: string | null;
  tipo: TipoProjeto;
  cliente_nome: string | null;
  local: string | null;
  tensao: string | null;
  arquivado: boolean;
  /** Coleta automática de preços (pg_cron) ligada e de quantos em quantos dias por item. */
  coleta_ativa: boolean;
  coleta_dias: number;
  /** Meta semanal de estudo do Guia, em minutos (soma da duração das lições concluídas na semana). */
  estudo_meta_min?: number;
  /** Proposta para cliente (nov10_v5) */
  objetivo?: string | null;
  mundos?: string[] | null;
  comodos?: string[] | null;
  proposta_status?: StatusProposta;
  proposta_token?: string | null;
  proposta_em?: string | null;
  rastreio?: Record<string, string> | null;
  created_at: string;
  updated_at: string;
}

export interface Etapa {
  id: string;
  projeto_id: string;
  ordem: number;
  nome: string;
  descricao: string | null;
}

export interface Item {
  id: string;
  projeto_id: string;
  etapa_id: string | null;
  chave: string;
  prioridade: number;
  item: string;
  modelo: string | null;
  codigo: string | null;
  fase: string | null;
  qtd: number;
  preco_alvo: number | null;
  obs: string | null;
  pesquisar: boolean;
  excluido_em: string | null;
  foto_path: string | null;
  /** Última tentativa da coleta automática e o resultado dela. */
  coletado_em: string | null;
  coleta_obs: string | null;
  /** Lojas que trouxeram o modelo exato na última coleta (02/12/2026). */
  coleta_lojas?: string[] | null;
  /** Rede e instalação (nov10_v1). */
  hostname: string | null;
  ip: string | null;
  /** 'definido' = decidido; 'proposto' = sugestão do plano, a confirmar. */
  ip_status: 'definido' | 'proposto' | null;
  vlan: number | null;
  porta: string | null;
  tomada: string | null;
  rede_obs: string | null;
  sem_rede: boolean;
  /** Produto do catálogo que este item usa (nov10_v5) e o mundo do item (nov10_v6). */
  produto_id?: string | null;
  mundo?: string | null;
}

export interface Preco {
  id: string;
  item_id: string;
  data: string;
  loja: string;
  anuncio: string | null;
  codigo_conferido: string | null;
  preco_avista: number | null;
  forma_avista: string | null;
  parcelas: number | null;
  valor_parcela: number | null;
  total_parcelado: number | null;
  juros: string | null;
  vendedor: string | null;
  link: string | null;
  origem: 'manual' | 'importado' | 'automatico' | 'navegador';
  created_at?: string;
  /** pagina = preço conferido na página da loja; divergente = a página mostrava outro; sem_pagina = loja não abriu. */
  confirmacao: string | null;
  /** Preço visto direto para um produto do catálogo (sem item de projeto). */
  produto_id?: string | null;
  /** Data comercial do dia da coleta (gatilho no banco, nov11_v4 / nov12_v1). */
  evento?: string | null;
  evento_nota?: string | null;
  evento_forca?: 'forte' | 'media' | 'fraca' | null;
}

export interface DataComercial {
  id: string;
  nome: string;
  inicio: string;
  fim: string;
  anual: boolean;
  forca: 'forte' | 'media' | 'fraca';
  nota: string | null;
}

export interface Compra {
  id: string;
  projeto_id: string;
  item_id: string | null;
  item_nome: string;
  data: string;
  qtd: number;
  loja: string | null;
  valor_pago: number | null;
  forma_pagamento: string | null;
  parcelas: number | null;
  vendedor: string | null;
  obs: string | null;
}

export type TipoDocumento = 'guia' | 'apoio' | 'manual';

export interface Documento {
  id: string;
  projeto_id: string;
  slug: string;
  titulo: string;
  tipo: TipoDocumento;
  link_externo: string | null;
  ordem: number;
  atualizado_em: string;
}

export interface Secao {
  id: string;
  documento_id: string;
  ordem: number;
  titulo: string;
  conteudo_md: string;
}

/** Situação de um item: calculada no app a partir de preços e compras. */
export type StatusItem = 'Comprado' | 'Comprar' | 'Perto' | 'Aguardar' | 'Sem preço' | 'Fora da pesquisa';

export interface SituacaoItem {
  item: Item;
  comprados: number;
  dataCompra: string | null;
  melhor: Preco | null;          // menor preço à vista da coleta mais recente (até a compra)
  acimaPct: number | null;       // quanto o melhor preço está acima do alvo (0,10 = 10%)
  status: StatusItem;
}

/** Visão do projeto (mapa animado da rede, modelo 3D…): página HTML completa, mostrada num quadro isolado. */
export interface Visao {
  id: string;
  projeto_id: string;
  slug: string;
  titulo: string;
  descricao: string | null;
  icone: string;
  tipo: 'rede' | '3d' | 'outro';
  mundo: string | null;
  ordem: number;
  link_externo: string | null;
  atualizado_em: string;
}

/** Etiqueta do projeto (nov8_v6): equipamento, cabo (bandeira), porta de patch panel ou livre. */
export type TipoEtiqueta = 'equipamento' | 'cabo' | 'porta' | 'livre';
export interface Etiqueta {
  id: string;
  projeto_id: string;
  item_id: string | null;
  tipo: TipoEtiqueta;
  titulo: string;
  linha2: string | null;
  linha3: string | null;
  linha4: string | null;
  qr: boolean;
  /** nov12_v4: o QR abre a página do item (padrão) ou a ficha do nome no glossário japonês (pública). */
  qr_destino?: 'item' | 'glossario';
  copias: number;
  ordem: number;
}

/** Estudo do Guia (nov10): uma linha por lição aberta. O conteúdo das lições fica no código. */
export interface Estudo {
  id: string;
  projeto_id: string;
  licao: string;
  aberta_em: string;
  concluida_em: string | null;
  quiz_ok: boolean | null;
  /** passos da aba "Na prática" marcados como feitos (índices a partir de 0) */
  passos?: number[];
}

/** Lembretes do laboratório (cartão da Estante de guias). */
export interface Lembrete {
  id: string;
  projeto_id: string;
  texto: string;
  cor: 'amber' | 'matcha' | 'indigo' | 'hanko';
  feito: boolean;
  created_at: string;
}

// ---------- Catálogo e propostas (nov10_v5) ----------

export type StatusProposta = 'rascunho' | 'enviado' | 'aprovado' | 'em_compra' | 'concluido';
export type Loja = 'amazon' | 'mercadolivre' | 'aliexpress' | 'outra';

/** Função do catálogo: o que o equipamento faz (ex.: roteador com firewall e VLAN). Agrupa produtos equivalentes. */
export interface Funcao {
  id: string;
  chave: string;
  nome: string;
  mundo: string | null;
  descricao: string | null;
  unidade: string | null;
}

/** Produto do catálogo: marca + modelo que cumpre uma função. */
export interface Produto {
  id: string;
  funcao_id: string | null;
  chave: string;
  marca: string;
  modelo: string;
  codigo_conferir: string | null;
  foto_path: string | null;
  especificacoes: [string, string][];
  preco_alvo: number | null;
  obs: string | null;
}

export interface ProdutoLoja {
  id: string;
  produto_id: string;
  loja: Loja;
  loja_nome: string | null;
  link_pesquisa: string | null;
  link_associado: string | null;
}

/** Identificador de associado por loja (Amazon tracking ID, etiqueta do Mercado Livre…). */
export interface Associado {
  id: string;
  loja: Loja;
  identificador: string;
  ativo: boolean;
}

/** Estimativa (view hl_produto_estimativa): média dos preços vistos nos últimos 90 dias, por loja. */
export interface EstimativaProduto {
  produto_id: string;
  loja: Loja;
  media: number;
  minimo: number;
  maximo: number;
  coletas: number;
  ultima: string;
}

export interface Necessidade {
  id: string;
  projeto_id: string;
  chave: string;
  funcao_id: string | null;
  descricao: string | null;
  mundo: string | null;
  comodo: string | null;
  qtd: number;
  produto_recomendado_id: string | null;
  produto_economico_id: string | null;
  ordem: number;
  obs: string | null;
  comprado: boolean;
  comprado_em: string | null;
}

export interface MaoObra {
  id: string;
  projeto_id: string;
  chave: string;
  servico: string;
  descricao: string | null;
  entrega: string | null;
  cobranca: 'fechado' | 'horas';
  valor_fechado: number | null;
  horas: number | null;
  valor_hora: number | null;
  ordem: number;
}
