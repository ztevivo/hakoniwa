-- 004 (02/12/2026) — Coleta do Homelab: registro de cada rodada, contador da próxima e aviso quando não grava nada.
--
-- Pedido: "testar a API; a captura só registra se o preço mudou; um contador para ver quanto tempo falta para a API rodar
-- e capturar preços; quando a API rodar e não salvar, um aviso explicando".
--
-- - hl_coleta_execucoes: uma linha por chamada da rota /api/homelab/coletar (o que procurou, achou, gravou e por que não gravou).
-- - hl_coleta_status(projeto): rotina ligada?, itens vencidos, quando o próximo item vence, última rodada.
--   O contador da tela calcula a próxima rodada (a rotina roda a cada 15 minutos) a partir disso.
-- - A regra "só grava se o preço mudou" fica na rota (compara com o último preço da mesma loja para o item).

-- Lojas que trouxeram o modelo exato na última coleta: a tela usa o último preço de cada uma delas
-- (com a regra "só grava se mudou", a loja de preço igual não ganha linha nova no dia).
alter table public.hl_itens add column if not exists coleta_lojas text[];

create table if not exists public.hl_coleta_execucoes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  iniciado_em timestamptz not null default now(),
  terminado_em timestamptz,
  status text not null check (status in ('gravou', 'sem_gravar', 'erro')),
  itens integer not null default 0,
  ofertas integer not null default 0,
  gravados integer not null default 0,
  sem_mudanca integer not null default 0,
  motivo text,
  detalhe jsonb not null default '[]'::jsonb
);
create index if not exists hl_coleta_execucoes_data on public.hl_coleta_execucoes (iniciado_em desc);
alter table public.hl_coleta_execucoes enable row level security;
drop policy if exists hl_coleta_execucoes_ler on public.hl_coleta_execucoes;
create policy hl_coleta_execucoes_ler on public.hl_coleta_execucoes for select to authenticated using (user_id = auth.uid() or public.is_admin());



-- ------------------------------------------------------------------------------------------------------------------
-- Lojas da coleta (02/12/2026). Pedido: "coletar dos sites que costumo comprar (Amazon, Mercado Livre, KaBuM, Terabyte,
-- Pichau); pode continuar coletando de outras empresas, mas quero avaliar se continuo coletando desses fornecedores".
--
-- situacao: preferida (onde costuma comprar) · avaliar (loja nova achada pela coleta: continua coletando até decidir)
--           · aceita (avaliada, continua) · bloqueada (não coleta mais; os preços antigos ficam guardados).
-- chave: nome sem acento/espaço/pontuação ("KaBuM!" → "kabum"), a mesma que a rota calcula.
create table if not exists public.hl_lojas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  chave text not null,
  nome text not null,
  situacao text not null default 'avaliar' check (situacao in ('preferida', 'avaliar', 'aceita', 'bloqueada')),
  ofertas_vistas integer not null default 0,
  ofertas_aceitas integer not null default 0,
  primeira_vez timestamptz not null default now(),
  ultima_vez timestamptz,
  exemplo jsonb,
  decidido_em timestamptz,
  unique (user_id, chave)
);
alter table public.hl_lojas enable row level security;
drop policy if exists hl_lojas_ler on public.hl_lojas;
create policy hl_lojas_ler on public.hl_lojas for select to authenticated using (user_id = auth.uid());

insert into public.hl_lojas (user_id, chave, nome, situacao, decidido_em)
select u.id, l.chave, l.nome, l.situacao, case when l.situacao = 'preferida' then now() end
  from auth.users u
 cross join (values ('amazon', 'Amazon', 'preferida'), ('mercadolivre', 'Mercado Livre', 'preferida'), ('kabum', 'KaBuM', 'preferida'),
                    ('terabyte', 'Terabyte', 'preferida'), ('pichau', 'Pichau', 'preferida'),
                    ('magalu', 'Magalu', 'avaliar'), ('casasbahia', 'Casas Bahia', 'avaliar'),
                    ('fastshop', 'Fast Shop', 'avaliar'), ('apple', 'Apple', 'avaliar')) as l(chave, nome, situacao)
on conflict (user_id, chave) do nothing;

-- Decisão do dono. Ao bloquear, a loja sai da lista "lojas da última coleta" dos itens, para deixar de contar como melhor
-- preço já (os preços gravados continuam no histórico).
create or replace function public.hl_loja_definir(p_chave text, p_situacao text)
returns void language plpgsql security definer set search_path = public as $$
declare v_nome text;
begin
  if auth.uid() is null then raise exception 'Entre no sistema.'; end if;
  if p_situacao not in ('preferida', 'avaliar', 'aceita', 'bloqueada') then raise exception 'Situação inválida.'; end if;
  update public.hl_lojas set situacao = p_situacao, decidido_em = now()
   where user_id = auth.uid() and chave = p_chave returning nome into v_nome;
  if v_nome is null then raise exception 'Loja não encontrada.'; end if;
  if p_situacao = 'bloqueada' then
    update public.hl_itens set coleta_lojas = array_remove(coleta_lojas, v_nome)
     where user_id = auth.uid() and v_nome = any(coleta_lojas);
  end if;
end $$;
revoke execute on function public.hl_loja_definir(text, text) from public, anon;
grant execute on function public.hl_loja_definir(text, text) to authenticated;

-- Usada pela rota (chave de serviço): soma o que cada loja trouxe na coleta e cria as lojas novas como 'avaliar'.
-- p_lojas: [{"chave":"...","nome":"...","vistas":3,"aceitas":1,"exemplo":{...}|null}]. Devolve os nomes das lojas novas.
create or replace function public.hl_lojas_registrar(p_user uuid, p_lojas jsonb)
returns text[] language plpgsql security definer set search_path = public as $$
declare v_novas text[];
begin
  if coalesce(auth.role(), '') in ('anon', 'authenticated') then raise exception 'Somente a coleta do servidor.'; end if;
  with dados as (
    select x.chave, x.nome, coalesce(x.vistas, 0) as vistas, coalesce(x.aceitas, 0) as aceitas, x.exemplo
      from jsonb_to_recordset(p_lojas) as x(chave text, nome text, vistas integer, aceitas integer, exemplo jsonb)
     where coalesce(x.chave, '') <> ''
  ), novas as (
    insert into public.hl_lojas (user_id, chave, nome, situacao, ofertas_vistas, ofertas_aceitas, ultima_vez, exemplo)
    select p_user, d.chave, left(d.nome, 80), 'avaliar', d.vistas, d.aceitas, now(), d.exemplo from dados d
    on conflict (user_id, chave) do update
       set ofertas_vistas = hl_lojas.ofertas_vistas + excluded.ofertas_vistas,
           ofertas_aceitas = hl_lojas.ofertas_aceitas + excluded.ofertas_aceitas,
           ultima_vez = now(),
           exemplo = coalesce(excluded.exemplo, hl_lojas.exemplo)
    returning nome, (xmax = 0) as inserida
  )
  select coalesce(array_agg(nome) filter (where inserida), '{}') into v_novas from novas;
  return v_novas;
end $$;
revoke execute on function public.hl_lojas_registrar(uuid, jsonb) from public, anon, authenticated;

create or replace function public.hl_coleta_status(p_projeto uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_proj record; v_prox record; v_pend integer; v_ult record; v_rotina boolean; v_fontes boolean; v_agenda text;
begin
  select id, user_id, coleta_ativa, coleta_dias, arquivado into v_proj from public.hl_projetos where id = p_projeto;
  if v_proj.id is null or (v_proj.user_id <> coalesce(auth.uid(), v_proj.user_id) and not public.is_admin()) then raise exception 'Projeto não encontrado.'; end if;

  select active, schedule into v_rotina, v_agenda from cron.job where jobname = 'homelab-coleta-precos';
  select exists (select 1 from public.api_fontes where tipo_dado = 'homelab_coleta_precos' and nome in ('serpapi', 'tavily') and ativa) into v_fontes;

  -- Mesmo critério de hl_coleta_itens (pesquisar, não excluído, sem compra), restrito ao projeto.
  select i.id, i.item, coalesce(i.coletado_em + make_interval(days => v_proj.coleta_dias), now()) as vence
    into v_prox
    from public.hl_itens i
   where i.projeto_id = p_projeto and i.pesquisar and i.excluido_em is null
     and not exists (select 1 from public.hl_compras c where c.item_id = i.id)
   order by i.coletado_em nulls first limit 1;

  select count(*) into v_pend from public.hl_itens i
   where i.projeto_id = p_projeto and i.pesquisar and i.excluido_em is null
     and not exists (select 1 from public.hl_compras c where c.item_id = i.id)
     and (i.coletado_em is null or i.coletado_em < now() - make_interval(days => v_proj.coleta_dias));

  select * into v_ult from public.hl_coleta_execucoes where user_id = v_proj.user_id order by iniciado_em desc limit 1;

  return jsonb_build_object(
    'agora', now(),
    'rotina_ativa', coalesce(v_rotina, false),
    'agenda', v_agenda,
    'projeto_ativo', v_proj.coleta_ativa and not v_proj.arquivado,
    'fontes_ativas', v_fontes,
    'coleta_dias', v_proj.coleta_dias,
    'pendentes', v_pend,
    'proximo_item', case when v_prox.id is null then null else jsonb_build_object('id', v_prox.id, 'item', v_prox.item, 'vence', v_prox.vence) end,
    'ultima', case when v_ult.id is null then null else to_jsonb(v_ult) end,
    'lojas_avaliar', (select count(*) from public.hl_lojas where user_id = v_proj.user_id and situacao = 'avaliar')
  );
end $$;
revoke execute on function public.hl_coleta_status(uuid) from public, anon;
grant execute on function public.hl_coleta_status(uuid) to authenticated;
