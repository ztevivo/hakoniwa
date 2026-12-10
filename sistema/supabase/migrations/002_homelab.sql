-- 002 — Homelab: tabelas, regras, funções e rotina (cópia fiel do Money em 01/12/2026).

create table public.hl_associados (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  loja text not null,
  identificador text,
  ativo boolean default false not null,
  obs text,
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null
);

create table public.hl_compras (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  projeto_id uuid not null,
  item_id uuid,
  item_nome text not null,
  data date not null,
  qtd integer default 1 not null,
  loja text,
  valor_pago numeric(12,2),
  forma_pagamento text,
  parcelas integer,
  vendedor text,
  obs text,
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null
);

create table public.hl_datas_comerciais (
  id uuid default gen_random_uuid() not null,
  user_id uuid default auth.uid() not null,
  nome text not null,
  inicio date not null,
  fim date not null,
  anual boolean default false not null,
  forca text default 'media'::text not null,
  nota text,
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null
);

create table public.hl_doc_secoes (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  projeto_id uuid not null,
  documento_id uuid not null,
  ordem integer default 0 not null,
  titulo text not null,
  conteudo_md text default ''::text not null,
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null
);

create table public.hl_doc_secoes_versoes (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  secao_id uuid not null,
  documento_id uuid not null,
  titulo text not null,
  conteudo_md text,
  motivo text default 'alterada'::text not null,
  guardada_em timestamp with time zone default now() not null
);

create table public.hl_documentos (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  projeto_id uuid not null,
  slug text not null,
  titulo text not null,
  tipo text default 'guia'::text not null,
  link_externo text,
  ordem integer default 0 not null,
  atualizado_em timestamp with time zone default now() not null,
  created_at timestamp with time zone default now() not null
);

create table public.hl_estudo (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  projeto_id uuid not null,
  licao text not null,
  aberta_em timestamp with time zone default now() not null,
  concluida_em timestamp with time zone,
  quiz_ok boolean,
  created_at timestamp with time zone default now() not null,
  passos smallint[] default '{}'::smallint[] not null
);

create table public.hl_etapas (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  projeto_id uuid not null,
  ordem integer default 0 not null,
  nome text not null,
  descricao text,
  created_at timestamp with time zone default now() not null
);

create table public.hl_etiquetas (
  id uuid not null,
  user_id uuid not null,
  projeto_id uuid not null,
  item_id uuid,
  tipo text default 'equipamento'::text not null,
  titulo text not null,
  linha2 text,
  linha3 text,
  qr boolean default true not null,
  copias integer default 1 not null,
  ordem integer default 0 not null,
  created_at timestamp with time zone default now() not null,
  linha4 text,
  qr_destino text default 'item'::text not null
);

create table public.hl_funcoes (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  chave text not null,
  nome text not null,
  mundo text,
  descricao text,
  unidade text default 'unidade'::text not null,
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null
);

create table public.hl_importacao_registros (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  importacao_id uuid not null,
  tabela text not null,
  registro_id uuid not null,
  acao text not null,
  antes jsonb,
  created_at timestamp with time zone default now() not null
);

create table public.hl_importacoes (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  projeto_id uuid,
  bloco text not null,
  arquivo text,
  modelo text,
  criados integer default 0 not null,
  atualizados integer default 0 not null,
  ignorados integer default 0 not null,
  erros integer default 0 not null,
  detalhes jsonb default '{}'::jsonb not null,
  desfeita_em timestamp with time zone,
  created_at timestamp with time zone default now() not null
);

create table public.hl_itens (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  projeto_id uuid not null,
  etapa_id uuid,
  chave text not null,
  prioridade integer default 0 not null,
  item text not null,
  modelo text,
  codigo text,
  fase text,
  qtd integer default 1 not null,
  preco_alvo numeric(12,2),
  obs text,
  pesquisar boolean default true not null,
  excluido_em timestamp with time zone,
  foto_path text,
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null,
  coletado_em timestamp with time zone,
  coleta_obs text,
  hostname text,
  ip text,
  ip_status text,
  vlan smallint,
  porta text,
  tomada text,
  rede_obs text,
  sem_rede boolean default false not null,
  produto_id uuid,
  mundo text
);

create table public.hl_lembretes (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  projeto_id uuid not null,
  texto text not null,
  cor text default 'amber'::text not null,
  feito boolean default false not null,
  created_at timestamp with time zone default now() not null
);

create table public.hl_mao_obra (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  projeto_id uuid not null,
  chave text not null,
  servico text not null,
  descricao text,
  entrega text,
  cobranca text default 'fechado'::text not null,
  valor_fechado numeric(12,2),
  horas numeric(8,2),
  valor_hora numeric(12,2),
  ordem integer default 0 not null,
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null
);

create table public.hl_necessidades (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  projeto_id uuid not null,
  chave text not null,
  funcao_id uuid,
  descricao text,
  mundo text,
  comodo text,
  qtd integer default 1 not null,
  produto_recomendado_id uuid,
  produto_economico_id uuid,
  ordem integer default 0 not null,
  obs text,
  comprado boolean default false not null,
  comprado_em timestamp with time zone,
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null
);

create table public.hl_precos (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  projeto_id uuid,
  item_id uuid,
  data date not null,
  loja text not null,
  anuncio text,
  codigo_conferido text,
  preco_avista numeric(12,2),
  forma_avista text,
  parcelas integer,
  valor_parcela numeric(12,2),
  total_parcelado numeric(12,2),
  juros text,
  vendedor text,
  link text,
  created_at timestamp with time zone default now() not null,
  origem text default 'manual'::text not null,
  confirmacao text,
  produto_id uuid,
  evento text,
  evento_nota text,
  evento_forca text
);

create table public.hl_produto_lojas (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  produto_id uuid not null,
  loja text not null,
  loja_nome text,
  link_pesquisa text,
  link_associado text,
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null
);

create table public.hl_produtos (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  funcao_id uuid,
  chave text not null,
  marca text not null,
  modelo text not null,
  codigo_conferir text,
  foto_path text,
  especificacoes jsonb default '[]'::jsonb not null,
  preco_alvo numeric(12,2),
  obs text,
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null
);

create table public.hl_projetos (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  nome text not null,
  descricao text,
  tipo text default 'proprio'::text not null,
  cliente_nome text,
  local text,
  tensao text,
  arquivado boolean default false not null,
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null,
  coleta_ativa boolean default true not null,
  coleta_dias integer default 5 not null,
  estudo_meta_min integer default 120 not null,
  objetivo text,
  mundos text[] default '{}'::text[] not null,
  comodos text[] default '{}'::text[] not null,
  proposta_status text default 'rascunho'::text not null,
  proposta_token text,
  proposta_em date,
  rastreio jsonb default '{}'::jsonb not null
);

create table public.hl_visoes (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  projeto_id uuid not null,
  slug text not null,
  titulo text not null,
  descricao text,
  icone text default 'view_in_ar'::text not null,
  tipo text default '3d'::text not null,
  mundo text,
  ordem integer default 0 not null,
  html text not null,
  link_externo text,
  atualizado_em timestamp with time zone default now() not null,
  created_at timestamp with time zone default now() not null
);

alter table public.hl_associados add constraint hl_associados_loja_check CHECK ((loja = ANY (ARRAY['amazon'::text, 'mercadolivre'::text, 'aliexpress'::text])));
alter table public.hl_associados add constraint hl_associados_pkey PRIMARY KEY (id);
alter table public.hl_associados add constraint hl_associados_user_id_loja_key UNIQUE (user_id, loja);
alter table public.hl_compras add constraint hl_compras_pkey PRIMARY KEY (id);
alter table public.hl_compras add constraint hl_compras_qtd_check CHECK ((qtd > 0));
alter table public.hl_datas_comerciais add constraint hl_datas_comerciais_check CHECK ((fim >= inicio));
alter table public.hl_datas_comerciais add constraint hl_datas_comerciais_forca_check CHECK ((forca = ANY (ARRAY['forte'::text, 'media'::text, 'fraca'::text])));
alter table public.hl_datas_comerciais add constraint hl_datas_comerciais_nome_check CHECK (((length(TRIM(BOTH FROM nome)) >= 1) AND (length(TRIM(BOTH FROM nome)) <= 80)));
alter table public.hl_datas_comerciais add constraint hl_datas_comerciais_pkey PRIMARY KEY (id);
alter table public.hl_doc_secoes add constraint hl_doc_secoes_pkey PRIMARY KEY (id);
alter table public.hl_doc_secoes_versoes add constraint hl_doc_secoes_versoes_motivo_check CHECK ((motivo = ANY (ARRAY['alterada'::text, 'removida'::text])));
alter table public.hl_doc_secoes_versoes add constraint hl_doc_secoes_versoes_pkey PRIMARY KEY (id);
alter table public.hl_documentos add constraint hl_documentos_pkey PRIMARY KEY (id);
alter table public.hl_documentos add constraint hl_documentos_projeto_id_slug_key UNIQUE (projeto_id, slug);
alter table public.hl_documentos add constraint hl_documentos_tipo_check CHECK ((tipo = ANY (ARRAY['guia'::text, 'apoio'::text, 'manual'::text])));
alter table public.hl_estudo add constraint hl_estudo_pkey PRIMARY KEY (id);
alter table public.hl_estudo add constraint hl_estudo_projeto_id_licao_key UNIQUE (projeto_id, licao);
alter table public.hl_etapas add constraint hl_etapas_pkey PRIMARY KEY (id);
alter table public.hl_etiquetas add constraint hl_etiquetas_copias_check CHECK (((copias >= 1) AND (copias <= 50)));
alter table public.hl_etiquetas add constraint hl_etiquetas_pkey PRIMARY KEY (id);
alter table public.hl_etiquetas add constraint hl_etiquetas_qr_destino_check CHECK ((qr_destino = ANY (ARRAY['item'::text, 'glossario'::text])));
alter table public.hl_etiquetas add constraint hl_etiquetas_tipo_check CHECK ((tipo = ANY (ARRAY['equipamento'::text, 'cabo'::text, 'porta'::text, 'livre'::text])));
alter table public.hl_funcoes add constraint hl_funcoes_pkey PRIMARY KEY (id);
alter table public.hl_funcoes add constraint hl_funcoes_user_id_chave_key UNIQUE (user_id, chave);
alter table public.hl_importacao_registros add constraint hl_importacao_registros_acao_check CHECK ((acao = ANY (ARRAY['criado'::text, 'atualizado'::text])));
alter table public.hl_importacao_registros add constraint hl_importacao_registros_pkey PRIMARY KEY (id);
alter table public.hl_importacoes add constraint hl_importacoes_pkey PRIMARY KEY (id);
alter table public.hl_itens add constraint hl_itens_ip_status_check CHECK ((ip_status = ANY (ARRAY['definido'::text, 'proposto'::text])));
alter table public.hl_itens add constraint hl_itens_pkey PRIMARY KEY (id);
alter table public.hl_itens add constraint hl_itens_projeto_id_chave_key UNIQUE (projeto_id, chave);
alter table public.hl_itens add constraint hl_itens_qtd_check CHECK ((qtd > 0));
alter table public.hl_itens add constraint hl_itens_vlan_check CHECK (((vlan >= 1) AND (vlan <= 4094)));
alter table public.hl_lembretes add constraint hl_lembretes_cor_check CHECK ((cor = ANY (ARRAY['amber'::text, 'matcha'::text, 'indigo'::text, 'hanko'::text])));
alter table public.hl_lembretes add constraint hl_lembretes_pkey PRIMARY KEY (id);
alter table public.hl_mao_obra add constraint hl_mao_obra_cobranca_check CHECK ((cobranca = ANY (ARRAY['fechado'::text, 'horas'::text])));
alter table public.hl_mao_obra add constraint hl_mao_obra_pkey PRIMARY KEY (id);
alter table public.hl_mao_obra add constraint hl_mao_obra_projeto_id_chave_key UNIQUE (projeto_id, chave);
alter table public.hl_necessidades add constraint hl_necessidades_pkey PRIMARY KEY (id);
alter table public.hl_necessidades add constraint hl_necessidades_projeto_id_chave_key UNIQUE (projeto_id, chave);
alter table public.hl_necessidades add constraint hl_necessidades_qtd_check CHECK ((qtd > 0));
alter table public.hl_precos add constraint hl_precos_evento_forca_check CHECK ((evento_forca = ANY (ARRAY['forte'::text, 'media'::text, 'fraca'::text])));
alter table public.hl_precos add constraint hl_precos_origem_check CHECK ((origem = ANY (ARRAY['manual'::text, 'importado'::text, 'automatico'::text, 'navegador'::text])));
alter table public.hl_precos add constraint hl_precos_pkey PRIMARY KEY (id);
alter table public.hl_precos add constraint hl_precos_vinculo_check CHECK (((item_id IS NOT NULL) OR (produto_id IS NOT NULL)));
alter table public.hl_produto_lojas add constraint hl_produto_lojas_loja_check CHECK ((loja = ANY (ARRAY['amazon'::text, 'mercadolivre'::text, 'aliexpress'::text, 'outra'::text])));
alter table public.hl_produto_lojas add constraint hl_produto_lojas_pkey PRIMARY KEY (id);
alter table public.hl_produto_lojas add constraint hl_produto_lojas_produto_id_loja_loja_nome_key UNIQUE NULLS NOT DISTINCT (produto_id, loja, loja_nome);
alter table public.hl_produtos add constraint hl_produtos_pkey PRIMARY KEY (id);
alter table public.hl_produtos add constraint hl_produtos_user_id_chave_key UNIQUE (user_id, chave);
alter table public.hl_projetos add constraint hl_projetos_coleta_dias_check CHECK (((coleta_dias >= 1) AND (coleta_dias <= 60)));
alter table public.hl_projetos add constraint hl_projetos_estudo_meta_min_check CHECK (((estudo_meta_min >= 15) AND (estudo_meta_min <= 1200)));
alter table public.hl_projetos add constraint hl_projetos_pkey PRIMARY KEY (id);
alter table public.hl_projetos add constraint hl_projetos_proposta_status_check CHECK ((proposta_status = ANY (ARRAY['rascunho'::text, 'enviado'::text, 'aprovado'::text, 'em_compra'::text, 'concluido'::text])));
alter table public.hl_projetos add constraint hl_projetos_proposta_token_key UNIQUE (proposta_token);
alter table public.hl_projetos add constraint hl_projetos_tipo_check CHECK ((tipo = ANY (ARRAY['proprio'::text, 'cliente'::text])));
alter table public.hl_visoes add constraint hl_visoes_pkey PRIMARY KEY (id);
alter table public.hl_visoes add constraint hl_visoes_projeto_id_slug_key UNIQUE (projeto_id, slug);
alter table public.hl_visoes add constraint hl_visoes_tipo_check CHECK ((tipo = ANY (ARRAY['rede'::text, '3d'::text, 'outro'::text])));
alter table public.hl_associados add constraint hl_associados_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.hl_compras add constraint hl_compras_item_id_fkey FOREIGN KEY (item_id) REFERENCES hl_itens(id) ON DELETE SET NULL;
alter table public.hl_compras add constraint hl_compras_projeto_id_fkey FOREIGN KEY (projeto_id) REFERENCES hl_projetos(id) ON DELETE CASCADE;
alter table public.hl_compras add constraint hl_compras_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.hl_datas_comerciais add constraint hl_datas_comerciais_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.hl_doc_secoes add constraint hl_doc_secoes_documento_id_fkey FOREIGN KEY (documento_id) REFERENCES hl_documentos(id) ON DELETE CASCADE;
alter table public.hl_doc_secoes add constraint hl_doc_secoes_projeto_id_fkey FOREIGN KEY (projeto_id) REFERENCES hl_projetos(id) ON DELETE CASCADE;
alter table public.hl_doc_secoes add constraint hl_doc_secoes_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.hl_doc_secoes_versoes add constraint hl_doc_secoes_versoes_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.hl_documentos add constraint hl_documentos_projeto_id_fkey FOREIGN KEY (projeto_id) REFERENCES hl_projetos(id) ON DELETE CASCADE;
alter table public.hl_documentos add constraint hl_documentos_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.hl_estudo add constraint hl_estudo_projeto_id_fkey FOREIGN KEY (projeto_id) REFERENCES hl_projetos(id) ON DELETE CASCADE;
alter table public.hl_estudo add constraint hl_estudo_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.hl_etapas add constraint hl_etapas_projeto_id_fkey FOREIGN KEY (projeto_id) REFERENCES hl_projetos(id) ON DELETE CASCADE;
alter table public.hl_etapas add constraint hl_etapas_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.hl_etiquetas add constraint hl_etiquetas_item_id_fkey FOREIGN KEY (item_id) REFERENCES hl_itens(id) ON DELETE SET NULL;
alter table public.hl_etiquetas add constraint hl_etiquetas_projeto_id_fkey FOREIGN KEY (projeto_id) REFERENCES hl_projetos(id) ON DELETE CASCADE;
alter table public.hl_etiquetas add constraint hl_etiquetas_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.hl_funcoes add constraint hl_funcoes_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.hl_importacao_registros add constraint hl_importacao_registros_importacao_id_fkey FOREIGN KEY (importacao_id) REFERENCES hl_importacoes(id) ON DELETE CASCADE;
alter table public.hl_importacao_registros add constraint hl_importacao_registros_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.hl_importacoes add constraint hl_importacoes_projeto_id_fkey FOREIGN KEY (projeto_id) REFERENCES hl_projetos(id) ON DELETE SET NULL;
alter table public.hl_importacoes add constraint hl_importacoes_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.hl_itens add constraint hl_itens_etapa_id_fkey FOREIGN KEY (etapa_id) REFERENCES hl_etapas(id) ON DELETE SET NULL;
alter table public.hl_itens add constraint hl_itens_produto_id_fkey FOREIGN KEY (produto_id) REFERENCES hl_produtos(id) ON DELETE SET NULL;
alter table public.hl_itens add constraint hl_itens_projeto_id_fkey FOREIGN KEY (projeto_id) REFERENCES hl_projetos(id) ON DELETE CASCADE;
alter table public.hl_itens add constraint hl_itens_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.hl_lembretes add constraint hl_lembretes_projeto_id_fkey FOREIGN KEY (projeto_id) REFERENCES hl_projetos(id) ON DELETE CASCADE;
alter table public.hl_lembretes add constraint hl_lembretes_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.hl_mao_obra add constraint hl_mao_obra_projeto_id_fkey FOREIGN KEY (projeto_id) REFERENCES hl_projetos(id) ON DELETE CASCADE;
alter table public.hl_mao_obra add constraint hl_mao_obra_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.hl_necessidades add constraint hl_necessidades_funcao_id_fkey FOREIGN KEY (funcao_id) REFERENCES hl_funcoes(id) ON DELETE SET NULL;
alter table public.hl_necessidades add constraint hl_necessidades_produto_economico_id_fkey FOREIGN KEY (produto_economico_id) REFERENCES hl_produtos(id) ON DELETE SET NULL;
alter table public.hl_necessidades add constraint hl_necessidades_produto_recomendado_id_fkey FOREIGN KEY (produto_recomendado_id) REFERENCES hl_produtos(id) ON DELETE SET NULL;
alter table public.hl_necessidades add constraint hl_necessidades_projeto_id_fkey FOREIGN KEY (projeto_id) REFERENCES hl_projetos(id) ON DELETE CASCADE;
alter table public.hl_necessidades add constraint hl_necessidades_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.hl_precos add constraint hl_precos_item_id_fkey FOREIGN KEY (item_id) REFERENCES hl_itens(id) ON DELETE CASCADE;
alter table public.hl_precos add constraint hl_precos_produto_id_fkey FOREIGN KEY (produto_id) REFERENCES hl_produtos(id) ON DELETE SET NULL;
alter table public.hl_precos add constraint hl_precos_projeto_id_fkey FOREIGN KEY (projeto_id) REFERENCES hl_projetos(id) ON DELETE CASCADE;
alter table public.hl_precos add constraint hl_precos_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.hl_produto_lojas add constraint hl_produto_lojas_produto_id_fkey FOREIGN KEY (produto_id) REFERENCES hl_produtos(id) ON DELETE CASCADE;
alter table public.hl_produto_lojas add constraint hl_produto_lojas_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.hl_produtos add constraint hl_produtos_funcao_id_fkey FOREIGN KEY (funcao_id) REFERENCES hl_funcoes(id) ON DELETE SET NULL;
alter table public.hl_produtos add constraint hl_produtos_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.hl_projetos add constraint hl_projetos_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.hl_visoes add constraint hl_visoes_projeto_id_fkey FOREIGN KEY (projeto_id) REFERENCES hl_projetos(id) ON DELETE CASCADE;
alter table public.hl_visoes add constraint hl_visoes_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
CREATE INDEX hl_compras_projeto_idx ON public.hl_compras USING btree (projeto_id, data DESC);
CREATE INDEX hl_datas_comerciais_user ON public.hl_datas_comerciais USING btree (user_id, inicio);
CREATE INDEX hl_doc_secoes_doc_idx ON public.hl_doc_secoes USING btree (documento_id, ordem);
CREATE INDEX hl_doc_secoes_versoes_idx ON public.hl_doc_secoes_versoes USING btree (secao_id, guardada_em DESC);
CREATE INDEX hl_estudo_projeto_idx ON public.hl_estudo USING btree (projeto_id);
CREATE INDEX hl_etapas_projeto_idx ON public.hl_etapas USING btree (projeto_id, ordem);
CREATE INDEX hl_etiquetas_projeto_idx ON public.hl_etiquetas USING btree (projeto_id, ordem);
CREATE INDEX hl_importacao_registros_idx ON public.hl_importacao_registros USING btree (importacao_id);
CREATE INDEX hl_importacoes_projeto_idx ON public.hl_importacoes USING btree (projeto_id, created_at DESC);
CREATE INDEX hl_itens_produto_idx ON public.hl_itens USING btree (produto_id);
CREATE INDEX hl_itens_projeto_idx ON public.hl_itens USING btree (projeto_id, prioridade);
CREATE INDEX hl_lembretes_projeto_idx ON public.hl_lembretes USING btree (projeto_id, created_at);
CREATE INDEX hl_necessidades_projeto_idx ON public.hl_necessidades USING btree (projeto_id, ordem);
CREATE INDEX hl_precos_item_idx ON public.hl_precos USING btree (item_id, data DESC);
CREATE INDEX hl_precos_produto_idx ON public.hl_precos USING btree (produto_id);
CREATE INDEX hl_produto_lojas_produto_idx ON public.hl_produto_lojas USING btree (produto_id);
CREATE INDEX hl_produtos_funcao_idx ON public.hl_produtos USING btree (funcao_id);
CREATE INDEX hl_projetos_user_idx ON public.hl_projetos USING btree (user_id);
CREATE INDEX hl_visoes_projeto_idx ON public.hl_visoes USING btree (projeto_id, ordem);
alter table public.hl_associados enable row level security;
alter table public.hl_compras enable row level security;
alter table public.hl_datas_comerciais enable row level security;
alter table public.hl_doc_secoes enable row level security;
alter table public.hl_doc_secoes_versoes enable row level security;
alter table public.hl_documentos enable row level security;
alter table public.hl_estudo enable row level security;
alter table public.hl_etapas enable row level security;
alter table public.hl_etiquetas enable row level security;
alter table public.hl_funcoes enable row level security;
alter table public.hl_importacao_registros enable row level security;
alter table public.hl_importacoes enable row level security;
alter table public.hl_itens enable row level security;
alter table public.hl_lembretes enable row level security;
alter table public.hl_mao_obra enable row level security;
alter table public.hl_necessidades enable row level security;
alter table public.hl_precos enable row level security;
alter table public.hl_produto_lojas enable row level security;
alter table public.hl_produtos enable row level security;
alter table public.hl_projetos enable row level security;
alter table public.hl_visoes enable row level security;
create policy hl_associados_alterar on public.hl_associados as permissive for update to authenticated using ((user_id = auth.uid())) with check ((user_id = auth.uid()));
create policy hl_associados_apagar on public.hl_associados as permissive for delete to authenticated using ((user_id = auth.uid()));
create policy hl_associados_inserir on public.hl_associados as permissive for insert to authenticated with check (((user_id = auth.uid()) AND user_has_homelab_module()));
create policy hl_associados_ler on public.hl_associados as permissive for select to authenticated using (((user_id = auth.uid()) OR is_admin()));
create policy hl_compras_alterar on public.hl_compras as permissive for update to authenticated using ((user_id = auth.uid())) with check ((user_id = auth.uid()));
create policy hl_compras_apagar on public.hl_compras as permissive for delete to authenticated using ((user_id = auth.uid()));
create policy hl_compras_inserir on public.hl_compras as permissive for insert to authenticated with check (((user_id = auth.uid()) AND user_has_homelab_module()));
create policy hl_compras_ler on public.hl_compras as permissive for select to authenticated using (((user_id = auth.uid()) OR is_admin()));
create policy hl_datas_comerciais_dono on public.hl_datas_comerciais as permissive for all to authenticated using ((user_id = auth.uid())) with check ((user_id = auth.uid()));
create policy hl_doc_secoes_alterar on public.hl_doc_secoes as permissive for update to authenticated using ((user_id = auth.uid())) with check ((user_id = auth.uid()));
create policy hl_doc_secoes_apagar on public.hl_doc_secoes as permissive for delete to authenticated using ((user_id = auth.uid()));
create policy hl_doc_secoes_inserir on public.hl_doc_secoes as permissive for insert to authenticated with check (((user_id = auth.uid()) AND user_has_homelab_module()));
create policy hl_doc_secoes_ler on public.hl_doc_secoes as permissive for select to authenticated using (((user_id = auth.uid()) OR is_admin()));
create policy hl_doc_secoes_versoes_alterar on public.hl_doc_secoes_versoes as permissive for update to authenticated using ((user_id = auth.uid())) with check ((user_id = auth.uid()));
create policy hl_doc_secoes_versoes_apagar on public.hl_doc_secoes_versoes as permissive for delete to authenticated using ((user_id = auth.uid()));
create policy hl_doc_secoes_versoes_inserir on public.hl_doc_secoes_versoes as permissive for insert to authenticated with check (((user_id = auth.uid()) AND user_has_homelab_module()));
create policy hl_doc_secoes_versoes_ler on public.hl_doc_secoes_versoes as permissive for select to authenticated using (((user_id = auth.uid()) OR is_admin()));
create policy hl_documentos_alterar on public.hl_documentos as permissive for update to authenticated using ((user_id = auth.uid())) with check ((user_id = auth.uid()));
create policy hl_documentos_apagar on public.hl_documentos as permissive for delete to authenticated using ((user_id = auth.uid()));
create policy hl_documentos_inserir on public.hl_documentos as permissive for insert to authenticated with check (((user_id = auth.uid()) AND user_has_homelab_module()));
create policy hl_documentos_ler on public.hl_documentos as permissive for select to authenticated using (((user_id = auth.uid()) OR is_admin()));
create policy hl_estudo_alterar on public.hl_estudo as permissive for update to authenticated using ((user_id = auth.uid())) with check ((user_id = auth.uid()));
create policy hl_estudo_apagar on public.hl_estudo as permissive for delete to authenticated using ((user_id = auth.uid()));
create policy hl_estudo_inserir on public.hl_estudo as permissive for insert to authenticated with check (((user_id = auth.uid()) AND user_has_homelab_module()));
create policy hl_estudo_ler on public.hl_estudo as permissive for select to authenticated using (((user_id = auth.uid()) OR is_admin()));
create policy hl_etapas_alterar on public.hl_etapas as permissive for update to authenticated using ((user_id = auth.uid())) with check ((user_id = auth.uid()));
create policy hl_etapas_apagar on public.hl_etapas as permissive for delete to authenticated using ((user_id = auth.uid()));
create policy hl_etapas_inserir on public.hl_etapas as permissive for insert to authenticated with check (((user_id = auth.uid()) AND user_has_homelab_module()));
create policy hl_etapas_ler on public.hl_etapas as permissive for select to authenticated using (((user_id = auth.uid()) OR is_admin()));
create policy hl_etiquetas_alterar on public.hl_etiquetas as permissive for update to authenticated using ((user_id = auth.uid())) with check ((user_id = auth.uid()));
create policy hl_etiquetas_apagar on public.hl_etiquetas as permissive for delete to authenticated using ((user_id = auth.uid()));
create policy hl_etiquetas_inserir on public.hl_etiquetas as permissive for insert to authenticated with check (((user_id = auth.uid()) AND user_has_homelab_module()));
create policy hl_etiquetas_ler on public.hl_etiquetas as permissive for select to authenticated using (((user_id = auth.uid()) OR is_admin()));
create policy hl_funcoes_alterar on public.hl_funcoes as permissive for update to authenticated using ((user_id = auth.uid())) with check ((user_id = auth.uid()));
create policy hl_funcoes_apagar on public.hl_funcoes as permissive for delete to authenticated using ((user_id = auth.uid()));
create policy hl_funcoes_inserir on public.hl_funcoes as permissive for insert to authenticated with check (((user_id = auth.uid()) AND user_has_homelab_module()));
create policy hl_funcoes_ler on public.hl_funcoes as permissive for select to authenticated using (((user_id = auth.uid()) OR is_admin()));
create policy hl_importacao_registros_alterar on public.hl_importacao_registros as permissive for update to authenticated using ((user_id = auth.uid())) with check ((user_id = auth.uid()));
create policy hl_importacao_registros_apagar on public.hl_importacao_registros as permissive for delete to authenticated using ((user_id = auth.uid()));
create policy hl_importacao_registros_inserir on public.hl_importacao_registros as permissive for insert to authenticated with check (((user_id = auth.uid()) AND user_has_homelab_module()));
create policy hl_importacao_registros_ler on public.hl_importacao_registros as permissive for select to authenticated using (((user_id = auth.uid()) OR is_admin()));
create policy hl_importacoes_alterar on public.hl_importacoes as permissive for update to authenticated using ((user_id = auth.uid())) with check ((user_id = auth.uid()));
create policy hl_importacoes_apagar on public.hl_importacoes as permissive for delete to authenticated using ((user_id = auth.uid()));
create policy hl_importacoes_inserir on public.hl_importacoes as permissive for insert to authenticated with check (((user_id = auth.uid()) AND user_has_homelab_module()));
create policy hl_importacoes_ler on public.hl_importacoes as permissive for select to authenticated using (((user_id = auth.uid()) OR is_admin()));
create policy hl_itens_alterar on public.hl_itens as permissive for update to authenticated using ((user_id = auth.uid())) with check ((user_id = auth.uid()));
create policy hl_itens_apagar on public.hl_itens as permissive for delete to authenticated using ((user_id = auth.uid()));
create policy hl_itens_inserir on public.hl_itens as permissive for insert to authenticated with check (((user_id = auth.uid()) AND user_has_homelab_module()));
create policy hl_itens_ler on public.hl_itens as permissive for select to authenticated using (((user_id = auth.uid()) OR is_admin()));
create policy hl_lembretes_alterar on public.hl_lembretes as permissive for update to authenticated using ((user_id = auth.uid())) with check ((user_id = auth.uid()));
create policy hl_lembretes_apagar on public.hl_lembretes as permissive for delete to authenticated using ((user_id = auth.uid()));
create policy hl_lembretes_inserir on public.hl_lembretes as permissive for insert to authenticated with check (((user_id = auth.uid()) AND user_has_homelab_module()));
create policy hl_lembretes_ler on public.hl_lembretes as permissive for select to authenticated using (((user_id = auth.uid()) OR is_admin()));
create policy hl_mao_obra_alterar on public.hl_mao_obra as permissive for update to authenticated using ((user_id = auth.uid())) with check ((user_id = auth.uid()));
create policy hl_mao_obra_apagar on public.hl_mao_obra as permissive for delete to authenticated using ((user_id = auth.uid()));
create policy hl_mao_obra_inserir on public.hl_mao_obra as permissive for insert to authenticated with check (((user_id = auth.uid()) AND user_has_homelab_module()));
create policy hl_mao_obra_ler on public.hl_mao_obra as permissive for select to authenticated using (((user_id = auth.uid()) OR is_admin()));
create policy hl_necessidades_alterar on public.hl_necessidades as permissive for update to authenticated using ((user_id = auth.uid())) with check ((user_id = auth.uid()));
create policy hl_necessidades_apagar on public.hl_necessidades as permissive for delete to authenticated using ((user_id = auth.uid()));
create policy hl_necessidades_inserir on public.hl_necessidades as permissive for insert to authenticated with check (((user_id = auth.uid()) AND user_has_homelab_module()));
create policy hl_necessidades_ler on public.hl_necessidades as permissive for select to authenticated using (((user_id = auth.uid()) OR is_admin()));
create policy hl_precos_alterar on public.hl_precos as permissive for update to authenticated using ((user_id = auth.uid())) with check ((user_id = auth.uid()));
create policy hl_precos_apagar on public.hl_precos as permissive for delete to authenticated using ((user_id = auth.uid()));
create policy hl_precos_inserir on public.hl_precos as permissive for insert to authenticated with check (((user_id = auth.uid()) AND user_has_homelab_module()));
create policy hl_precos_ler on public.hl_precos as permissive for select to authenticated using (((user_id = auth.uid()) OR is_admin()));
create policy hl_produto_lojas_alterar on public.hl_produto_lojas as permissive for update to authenticated using ((user_id = auth.uid())) with check ((user_id = auth.uid()));
create policy hl_produto_lojas_apagar on public.hl_produto_lojas as permissive for delete to authenticated using ((user_id = auth.uid()));
create policy hl_produto_lojas_inserir on public.hl_produto_lojas as permissive for insert to authenticated with check (((user_id = auth.uid()) AND user_has_homelab_module()));
create policy hl_produto_lojas_ler on public.hl_produto_lojas as permissive for select to authenticated using (((user_id = auth.uid()) OR is_admin()));
create policy hl_produtos_alterar on public.hl_produtos as permissive for update to authenticated using ((user_id = auth.uid())) with check ((user_id = auth.uid()));
create policy hl_produtos_apagar on public.hl_produtos as permissive for delete to authenticated using ((user_id = auth.uid()));
create policy hl_produtos_inserir on public.hl_produtos as permissive for insert to authenticated with check (((user_id = auth.uid()) AND user_has_homelab_module()));
create policy hl_produtos_ler on public.hl_produtos as permissive for select to authenticated using (((user_id = auth.uid()) OR is_admin()));
create policy hl_projetos_alterar on public.hl_projetos as permissive for update to authenticated using ((user_id = auth.uid())) with check ((user_id = auth.uid()));
create policy hl_projetos_apagar on public.hl_projetos as permissive for delete to authenticated using ((user_id = auth.uid()));
create policy hl_projetos_inserir on public.hl_projetos as permissive for insert to authenticated with check (((user_id = auth.uid()) AND user_has_homelab_module()));
create policy hl_projetos_ler on public.hl_projetos as permissive for select to authenticated using (((user_id = auth.uid()) OR is_admin()));
create policy hl_visoes_alterar on public.hl_visoes as permissive for update to authenticated using ((user_id = auth.uid())) with check ((user_id = auth.uid()));
create policy hl_visoes_apagar on public.hl_visoes as permissive for delete to authenticated using ((user_id = auth.uid()));
create policy hl_visoes_inserir on public.hl_visoes as permissive for insert to authenticated with check (((user_id = auth.uid()) AND user_has_homelab_module()));
create policy hl_visoes_ler on public.hl_visoes as permissive for select to authenticated using (((user_id = auth.uid()) OR is_admin()));

create or replace view public.hl_produto_estimativa with (security_invoker = true) as  WITH coletas AS (
         SELECT COALESCE(p.produto_id, i.produto_id) AS produto_id,
                CASE
                    WHEN p.loja ~~* '%amazon%'::text THEN 'amazon'::text
                    WHEN p.loja ~~* '%mercado%livre%'::text THEN 'mercadolivre'::text
                    WHEN p.loja ~~* '%aliexpress%'::text THEN 'aliexpress'::text
                    ELSE 'outra'::text
                END AS loja,
            p.preco_avista,
            p.data
           FROM hl_precos p
             LEFT JOIN hl_itens i ON i.id = p.item_id
          WHERE p.preco_avista IS NOT NULL AND p.data >= (CURRENT_DATE - 90)
        )
 SELECT produto_id,
    loja,
    round(avg(preco_avista), 2) AS media,
    min(preco_avista) AS minimo,
    max(preco_avista) AS maximo,
    count(*)::integer AS coletas,
    max(data) AS ultima
   FROM coletas
  WHERE produto_id IS NOT NULL
  GROUP BY produto_id, loja;

CREATE OR REPLACE FUNCTION public.hl_coleta_conferir(p_segredo text)
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if coalesce(auth.role(), '') in ('anon', 'authenticated') then return false; end if;
  return exists (select 1 from vault.decrypted_secrets where name = 'homelab_coleta_segredo' and decrypted_secret = p_segredo);
end $function$
;


CREATE OR REPLACE FUNCTION public.hl_coleta_disparar()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_url text;
  v_segredo text;
begin
  if coalesce(auth.role(), '') in ('anon', 'authenticated') then raise exception 'Somente o agendador pode disparar a coleta.'; end if;
  if not public.hl_coleta_tem_pendente() then return; end if;
  if not exists (select 1 from public.api_fontes
                  where tipo_dado = 'homelab_coleta_precos' and nome in ('serpapi', 'tavily') and ativa) then return; end if;
  select valor into v_url from public.app_config where chave = 'app_url';
  if v_url is null then return; end if;
  select decrypted_secret into v_segredo from vault.decrypted_secrets where name = 'homelab_coleta_segredo';
  perform net.http_post(
    url := v_url || '/api/homelab/coletar',
    headers := jsonb_build_object('Authorization', 'Bearer ' || v_segredo, 'Content-Type', 'application/json'),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000
  );
end $function$
;


CREATE OR REPLACE FUNCTION public.hl_coleta_itens(p_limite integer DEFAULT 3)
 RETURNS SETOF hl_itens
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select i.*
    from public.hl_itens i
    join public.hl_projetos p on p.id = i.projeto_id
   where p.coleta_ativa and not p.arquivado
     and i.pesquisar and i.excluido_em is null
     and not exists (select 1 from public.hl_compras c where c.item_id = i.id)
     and (i.coletado_em is null or i.coletado_em < now() - make_interval(days => p.coleta_dias))
   order by i.coletado_em nulls first
   limit greatest(1, least(coalesce(p_limite, 3), 10));
$function$
;


CREATE OR REPLACE FUNCTION public.hl_coleta_tem_pendente()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select exists (select 1 from public.hl_coleta_itens(1));
$function$
;


CREATE OR REPLACE FUNCTION public.hl_doc_secoes_guardar_versao()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if tg_op = 'DELETE' then
    insert into public.hl_doc_secoes_versoes (user_id, secao_id, documento_id, titulo, conteudo_md, motivo)
    values (old.user_id, old.id, old.documento_id, old.titulo, old.conteudo_md, 'removida');
    return old;
  end if;
  if new.conteudo_md is distinct from old.conteudo_md or new.titulo is distinct from old.titulo then
    insert into public.hl_doc_secoes_versoes (user_id, secao_id, documento_id, titulo, conteudo_md, motivo)
    values (old.user_id, old.id, old.documento_id, old.titulo, old.conteudo_md, 'alterada');
  end if;
  return new;
end $function$
;


CREATE OR REPLACE FUNCTION public.hl_evento_comercial(p_data date)
 RETURNS TABLE(evento text, nota text, forca text)
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
declare
  y int := extract(year from p_data)::int;
  nov1 date := make_date(y, 11, 1);
  bf date;
  cyber date;
  maes date;
  pais date;
  d int := extract(day from p_data)::int;
  m int := extract(month from p_data)::int;
  br text := to_char(p_data, 'DD/MM');
begin
  bf := nov1 + ((4 - extract(dow from nov1)::int + 7) % 7) + 21 + 1;
  cyber := bf + 3;
  maes := make_date(y, 5, 1) + ((7 - extract(dow from make_date(y, 5, 1))::int) % 7) + 7;
  pais := make_date(y, 8, 1) + ((7 - extract(dow from make_date(y, 8, 1))::int) % 7) + 7;

  if p_data = bf then
    return query select 'Black Friday'::text, ('Dia da Black Friday (' || br || '): muitas lojas baixam preços por 1 ou poucos dias. O preço pode voltar a subir depois.')::text, 'forte'::text; return;
  elsif p_data = cyber then
    return query select 'Cyber Monday'::text, ('Segunda depois da Black Friday (' || br || '), com promoções principalmente online.')::text, 'forte'::text; return;
  elsif m = 11 and d = 11 then
    return query select '11.11'::text, 'Dia 11 do 11 (Dia dos Solteiros): grande data de promoções em lojas online, principalmente AliExpress e marketplaces.'::text, 'forte'::text; return;
  elsif p_data between bf - 4 and bf + 2 then
    return query select 'Semana da Black Friday'::text, ('Semana da Black Friday (a sexta é ' || to_char(bf, 'DD/MM') || '): promoções concentradas nesses dias.')::text, 'forte'::text; return;
  elsif d = m then
    return query select ('Data dupla ' || lpad(d::text, 2, '0') || '.' || lpad(m::text, 2, '0'))::text,
      'Dia e mês iguais: várias lojas online fazem promoções relâmpago nessas datas.'::text, 'media'::text; return;
  elsif m = 3 and d between 12 and 18 then
    return query select 'Semana do Consumidor'::text, '15 de março é o Dia do Consumidor; lojas fazem promoções na semana.'::text, 'media'::text; return;
  elsif p_data between maes - 14 and maes then
    return query select 'Dia das Mães'::text, ('Período de promoções antes do Dia das Mães (' || to_char(maes, 'DD/MM') || ').')::text, 'media'::text; return;
  elsif p_data between pais - 14 and pais then
    return query select 'Dia dos Pais'::text, ('Período de promoções antes do Dia dos Pais (' || to_char(pais, 'DD/MM') || '), forte em eletrônicos.')::text, 'media'::text; return;
  elsif p_data between make_date(y, 9, 28) and make_date(y, 10, 12) then
    return query select 'Dia das Crianças'::text, 'Período de promoções antes do Dia das Crianças (12/10).'::text, 'fraca'::text; return;
  elsif m = 12 and d <= 24 then
    return query select 'Natal'::text, 'Compras de Natal: a procura sobe e os preços podem cair em promoções ou subir com a demanda.'::text, 'fraca'::text; return;
  elsif m = 11 then
    return query select 'Esquenta Black Friday'::text, ('Novembro: muitas lojas fazem "esquenta" da Black Friday (' || to_char(bf, 'DD/MM') || '). Cuidado com preço aumentado antes do desconto.')::text, 'fraca'::text; return;
  end if;
  return;
end $function$
;
grant execute on function public.hl_evento_comercial(p_data date) to authenticated;
grant execute on function public.hl_evento_comercial(p_data date) to anon;

CREATE OR REPLACE FUNCTION public.hl_evento_comercial_de(p_data date, p_user uuid)
 RETURNS TABLE(evento text, nota text, forca text)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare r record;
begin
  if p_user is not null then
    select c.nome, c.nota, c.forca into r from public.hl_datas_comerciais c
     where c.user_id = p_user and (
       (not c.anual and p_data between c.inicio and c.fim)
       or (c.anual and to_char(p_data, 'MMDD') between to_char(c.inicio, 'MMDD') and to_char(c.fim, 'MMDD')))
     order by case c.forca when 'forte' then 1 when 'media' then 2 else 3 end, c.inicio desc limit 1;
    if found then
      return query select r.nome::text, coalesce(r.nota, 'Data comercial cadastrada por você.')::text, r.forca::text; return;
    end if;
  end if;
  return query select * from public.hl_evento_comercial(p_data);
end $function$
;


CREATE OR REPLACE FUNCTION public.hl_precos_marcar_evento()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare r record;
begin
  if new.data is null then return new; end if;
  if tg_op = 'UPDATE' and new.data is not distinct from old.data then return new; end if;
  select * into r from public.hl_evento_comercial_de(new.data, new.user_id);
  new.evento := r.evento; new.evento_nota := r.nota; new.evento_forca := r.forca;
  return new;
end $function$
;


CREATE OR REPLACE FUNCTION public.hl_precos_remarcar_eventos()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare n integer;
begin
  if auth.uid() is null then raise exception 'sem login'; end if;
  update public.hl_precos p set evento = e.evento, evento_nota = e.nota, evento_forca = e.forca
    from (select x.id, (public.hl_evento_comercial_de(x.data, x.user_id)).* from public.hl_precos x where x.user_id = auth.uid() and x.data is not null) e
   where e.id = p.id and (p.evento is distinct from e.evento or p.evento_nota is distinct from e.nota or p.evento_forca is distinct from e.forca);
  get diagnostics n = row_count;
  return n;
end $function$
;
grant execute on function public.hl_precos_remarcar_eventos() to authenticated;

CREATE OR REPLACE FUNCTION public.hl_produto_publico(p_produto uuid, p_rastreio jsonb)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select case when p.id is null then null else jsonb_build_object(
    'marca', p.marca, 'modelo', p.modelo, 'foto', p.foto_path, 'especificacoes', p.especificacoes,
    'lojas', coalesce((
      select jsonb_agg(jsonb_build_object(
        'loja', x.loja, 'nome', l.loja_nome, 'link', coalesce(l.link_associado, l.link_pesquisa),
        'associado', l.link_associado is not null, 'rastreio', p_rastreio ->> x.loja,
        'media', e.media, 'minimo', e.minimo, 'maximo', e.maximo, 'coletas', e.coletas, 'ultima', e.ultima) order by x.loja)
      from (select loja from public.hl_produto_lojas where produto_id = p.id
            union select loja from public.hl_produto_estimativa where produto_id = p.id) x
      left join lateral (select * from public.hl_produto_lojas l0 where l0.produto_id = p.id and l0.loja = x.loja order by l0.created_at limit 1) l on true
      left join public.hl_produto_estimativa e on e.produto_id = p.id and e.loja = x.loja), '[]'::jsonb)
  ) end
  from (select 1) x left join public.hl_produtos p on p.id = p_produto;
$function$
;
grant execute on function public.hl_produto_publico(p_produto uuid, p_rastreio jsonb) to authenticated;
grant execute on function public.hl_produto_publico(p_produto uuid, p_rastreio jsonb) to anon;

CREATE OR REPLACE FUNCTION public.hl_proposta_marcar(p_token text, p_necessidade uuid, p_comprado boolean)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_n integer;
begin
  update public.hl_necessidades n set comprado = p_comprado, comprado_em = case when p_comprado then now() else null end, updated_at = now()
  from public.hl_projetos pr
  where n.id = p_necessidade and n.projeto_id = pr.id and pr.proposta_token = p_token and length(p_token) >= 24 and pr.arquivado = false;
  get diagnostics v_n = row_count;
  return v_n > 0;
end $function$
;
grant execute on function public.hl_proposta_marcar(p_token text, p_necessidade uuid, p_comprado boolean) to authenticated;
grant execute on function public.hl_proposta_marcar(p_token text, p_necessidade uuid, p_comprado boolean) to anon;

CREATE OR REPLACE FUNCTION public.hl_proposta_publica(p_token text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select jsonb_build_object(
    'projeto', jsonb_build_object('nome', pr.nome, 'cliente', pr.cliente_nome, 'objetivo', pr.objetivo,
                                  'mundos', pr.mundos, 'comodos', pr.comodos, 'data', pr.proposta_em, 'status', pr.proposta_status),
    'necessidades', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', n.id, 'descricao', coalesce(f.nome, n.descricao), 'mundo', coalesce(n.mundo, f.mundo), 'comodo', n.comodo, 'qtd', n.qtd,
        'unidade', f.unidade, 'comprado', n.comprado,
        'recomendado', public.hl_produto_publico(n.produto_recomendado_id, pr.rastreio),
        'economico', public.hl_produto_publico(n.produto_economico_id, pr.rastreio)
      ) order by n.ordem, n.created_at)
      from public.hl_necessidades n left join public.hl_funcoes f on f.id = n.funcao_id
      where n.projeto_id = pr.id), '[]'::jsonb),
    'mao_obra', coalesce((
      select jsonb_agg(jsonb_build_object('servico', m.servico, 'descricao', m.descricao, 'entrega', m.entrega,
        'total', case when m.cobranca = 'horas' then round(coalesce(m.horas, 0) * coalesce(m.valor_hora, 0), 2) else m.valor_fechado end)
        order by m.ordem, m.created_at)
      from public.hl_mao_obra m where m.projeto_id = pr.id), '[]'::jsonb)
  )
  from public.hl_projetos pr
  where pr.proposta_token = p_token and pr.proposta_token is not null and length(p_token) >= 24 and pr.arquivado = false;
$function$
;
grant execute on function public.hl_proposta_publica(p_token text) to authenticated;
grant execute on function public.hl_proposta_publica(p_token text) to anon;

CREATE TRIGGER hl_doc_secoes_versao BEFORE DELETE OR UPDATE ON public.hl_doc_secoes FOR EACH ROW EXECUTE FUNCTION hl_doc_secoes_guardar_versao();
CREATE TRIGGER hl_precos_evento BEFORE INSERT OR UPDATE OF data ON public.hl_precos FOR EACH ROW EXECUTE FUNCTION hl_precos_marcar_evento();

-- Fotos: figuras dos projetos (pasta = id do projeto) e fotos de produtos (produtos/<usuário>/...).
create policy homelab_ler_figuras on storage.objects for select to authenticated
  using (bucket_id = 'homelab' and exists (select 1 from public.hl_projetos p where p.id::text = (storage.foldername(objects.name))[1] and (p.user_id = auth.uid() or public.is_admin())));
create policy homelab_produtos_ler on storage.objects for select to authenticated
  using (bucket_id = 'homelab' and (storage.foldername(name))[1] = 'produtos' and (storage.foldername(name))[2] = auth.uid()::text);
create policy homelab_produtos_enviar on storage.objects for insert to authenticated
  with check (bucket_id = 'homelab' and (storage.foldername(name))[1] = 'produtos' and (storage.foldername(name))[2] = auth.uid()::text);
create policy homelab_produtos_trocar on storage.objects for update to authenticated
  using (bucket_id = 'homelab' and (storage.foldername(name))[1] = 'produtos' and (storage.foldername(name))[2] = auth.uid()::text);
create policy homelab_produtos_apagar on storage.objects for delete to authenticated
  using (bucket_id = 'homelab' and (storage.foldername(name))[1] = 'produtos' and (storage.foldername(name))[2] = auth.uid()::text);

-- Segredo das rotinas (o app confere com hl_coleta_conferir) e rotinas agendadas.
select vault.create_secret(encode(extensions.gen_random_bytes(24), 'hex'), 'homelab_coleta_segredo')
 where not exists (select 1 from vault.secrets where name = 'homelab_coleta_segredo');
-- Coleta de preços a cada 15 min: criada DESLIGADA; liga na troca (o Money continua coletando até lá).
select cron.alter_job(cron.schedule('homelab-coleta-precos', '*/15 * * * *', 'select public.hl_coleta_disparar();'), active := false);

select cron.schedule('zerar-contadores-api', '0 3 * * *', 'select public.api_zerar_contadores();');
select cron.schedule('limpar-execucoes-cron', '0 4 * * *', $$delete from cron.job_run_details where start_time < now() - interval '3 days'$$);

-- Funções internas: só o servidor e as rotinas chamam (o Supabase libera novas funções para anon/authenticated por padrão).
revoke execute on function public.hl_coleta_conferir(text) from public, anon, authenticated;
revoke execute on function public.hl_coleta_disparar() from public, anon, authenticated;
revoke execute on function public.hl_coleta_itens(integer) from public, anon, authenticated;
revoke execute on function public.hl_coleta_tem_pendente() from public, anon, authenticated;
revoke execute on function public.hl_doc_secoes_guardar_versao() from public, anon, authenticated;
revoke execute on function public.hl_evento_comercial_de(date, uuid) from public, anon, authenticated;
revoke execute on function public.hl_precos_marcar_evento() from public, anon, authenticated;
revoke execute on function public.hl_precos_remarcar_eventos() from public, anon;
revoke execute on function public.api_incrementar(text, text, text) from public, anon, authenticated;
revoke execute on function public.api_zerar_contadores() from public, anon, authenticated;
revoke execute on function public.criar_perfil() from public, anon, authenticated;
