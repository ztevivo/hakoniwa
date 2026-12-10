-- 006 — Contas de cliente com acesso por projeto, avisos por sino + e-mail (Brevo) + Telegram,
-- uso diário das APIs (para os gráficos do painel) e histórico da coleta por loja (preço gravado/mantido).

-- ============ 1. Papéis: o dono é admin; contas novas são "cliente" ============
alter table public.profiles alter column role set default 'cliente';
-- o dono lê o perfil de todos (para dar acesso aos projetos)
drop policy if exists profiles_admin_ler on public.profiles;
create policy profiles_admin_ler on public.profiles for select to authenticated using (public.is_admin());

-- ============ 2. Acesso de clientes por projeto ============
create table if not exists public.hl_projeto_membros (
  projeto_id uuid not null references public.hl_projetos(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  papel text not null default 'leitor' check (papel in ('leitor', 'editor')),
  criado_em timestamptz not null default now(),
  primary key (projeto_id, user_id)
);
create index if not exists hl_projeto_membros_user on public.hl_projeto_membros (user_id);
alter table public.hl_projeto_membros enable row level security;
create policy hl_membros_ler on public.hl_projeto_membros for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
-- quem dá e tira acesso é só o dono (pelo painel); gravação pela rota do servidor ou por admin
create policy hl_membros_admin on public.hl_projeto_membros for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- O usuário logado participa deste projeto? (p_editar: precisa poder alterar)
create or replace function public.hl_membro(p_projeto uuid, p_editar boolean default false)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.hl_projeto_membros m
                  where m.projeto_id = p_projeto and m.user_id = auth.uid()
                    and (not p_editar or m.papel = 'editor'));
$$;
revoke execute on function public.hl_membro(uuid, boolean) from public, anon;
grant execute on function public.hl_membro(uuid, boolean) to authenticated;

drop policy if exists hl_projetos_membro_ler on public.hl_projetos;
create policy hl_projetos_membro_ler on public.hl_projetos for select to authenticated using (public.hl_membro(id));

do $$
declare t text;
begin
  foreach t in array array['hl_compras','hl_doc_secoes','hl_documentos','hl_estudo','hl_etapas','hl_etiquetas',
                           'hl_importacoes','hl_itens','hl_lembretes','hl_mao_obra','hl_necessidades','hl_precos','hl_visoes'] loop
    execute format('drop policy if exists %I on public.%I', t || '_membro_ler', t);
    execute format('create policy %I on public.%I for select to authenticated using (public.hl_membro(projeto_id))', t || '_membro_ler', t);
    execute format('drop policy if exists %I on public.%I', t || '_membro_alterar', t);
    execute format('create policy %I on public.%I for update to authenticated using (public.hl_membro(projeto_id, true)) with check (public.hl_membro(projeto_id, true))', t || '_membro_alterar', t);
  end loop;
end $$;

-- ============ 3. Avisos: sino + e-mail + Telegram ============
create table if not exists public.notif_preferencias (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email boolean not null default true,
  telegram boolean not null default true,
  updated_at timestamptz not null default now()
);
alter table public.notif_preferencias enable row level security;
create policy notif_pref_dono on public.notif_preferencias for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create table if not exists public.notif_telegram (
  user_id uuid primary key references auth.users(id) on delete cascade,
  chat_id bigint unique,
  nome_telegram text,
  ativo boolean not null default false,
  vinculado_em timestamptz,
  codigo text unique,
  codigo_expira timestamptz,
  updated_at timestamptz not null default now()
);
alter table public.notif_telegram enable row level security;
create policy notif_tg_ver on public.notif_telegram for select to authenticated using (user_id = auth.uid());

-- Código de vínculo de 15 minutos (a pessoa manda "/start <código>" ao bot).
create or replace function public.notif_telegram_codigo()
returns text language plpgsql security definer set search_path = public as $$
declare v_codigo text;
begin
  if auth.uid() is null then raise exception 'Entre de novo.'; end if;
  v_codigo := upper(substr(md5(gen_random_uuid()::text), 1, 10));
  insert into public.notif_telegram (user_id, codigo, codigo_expira, updated_at)
  values (auth.uid(), v_codigo, now() + interval '15 minutes', now())
  on conflict (user_id) do update set codigo = excluded.codigo, codigo_expira = excluded.codigo_expira, updated_at = now();
  return v_codigo;
end $$;

-- Liga/pausa o Telegram da pessoa logada (sem trocar o chat).
create or replace function public.notif_telegram_ativar(p_ativo boolean)
returns void language sql security definer set search_path = public as $$
  update public.notif_telegram set ativo = p_ativo and chat_id is not null, updated_at = now() where user_id = auth.uid();
$$;
revoke execute on function public.notif_telegram_codigo() from public, anon;
revoke execute on function public.notif_telegram_ativar(boolean) from public, anon;
grant execute on function public.notif_telegram_codigo() to authenticated;
grant execute on function public.notif_telegram_ativar(boolean) to authenticated;

-- Um aviso: vai para o sino e para a fila de e-mail/Telegram. Só o servidor chama.
create or replace function public.hl_avisar(p_user uuid, p_tipo text, p_titulo text, p_corpo text, p_link text,
                                            p_chave text default null, p_payload jsonb default '{}'::jsonb)
returns void language plpgsql security definer set search_path = public as $$
begin
  insert into public.user_notifications (user_id, type, title, body, link) values (p_user, p_tipo, p_titulo, p_corpo, p_link);
  insert into public.notification_queue (type, recipient_email, payload, user_id, chave)
  values (p_tipo, (select email from public.profiles where id = p_user),
          jsonb_build_object('titulo', p_titulo, 'mensagem', p_corpo, 'link', p_link) || coalesce(p_payload, '{}'::jsonb),
          p_user, coalesce(p_chave, p_tipo));
end $$;
revoke execute on function public.hl_avisar(uuid, text, text, text, text, text, jsonb) from public, anon, authenticated;

-- O aviso de preço-alvo que ficou só na fila também vai para o sino.
insert into public.user_notifications (user_id, type, title, body, link, created_at)
select q.user_id, 'homelab_aviso', q.payload ->> 'titulo', q.payload ->> 'mensagem', q.payload ->> 'link', q.created_at
  from public.notification_queue q
 where q.status = 'pending' and q.user_id is not null
   and not exists (select 1 from public.user_notifications n where n.user_id = q.user_id and n.title = q.payload ->> 'titulo' and n.created_at = q.created_at);

-- Agendador: a cada 5 minutos, se houver aviso na fila, chama o app para enviar.
create or replace function public.notif_disparar()
returns void language plpgsql security definer set search_path = public as $$
declare v_url text; v_segredo text;
begin
  if coalesce(auth.role(), '') in ('anon', 'authenticated') then raise exception 'Somente o agendador pode disparar.'; end if;
  if not exists (select 1 from public.notification_queue where status = 'pending') then return; end if;
  select valor into v_url from public.app_config where chave = 'app_url';
  if v_url is null then return; end if;
  select decrypted_secret into v_segredo from vault.decrypted_secrets where name = 'homelab_coleta_segredo';
  perform net.http_post(url := v_url || '/api/notificacoes/processar',
    headers := jsonb_build_object('Authorization', 'Bearer ' || v_segredo, 'Content-Type', 'application/json'),
    body := '{}'::jsonb, timeout_milliseconds := 60000);
end $$;
revoke execute on function public.notif_disparar() from public, anon, authenticated;
select cron.schedule('homelab-enviar-avisos', '*/5 * * * *', 'select public.notif_disparar()');

-- Fontes de envio aparecem no controle de API (liga/desliga e contagem).
insert into public.api_fontes (nome, tipo_dado) values ('brevo', 'notificacoes'), ('telegram', 'notificacoes')
on conflict (nome, tipo_dado) do nothing;

-- ============ 4. Uso diário das APIs ============
create table if not exists public.api_uso_diario (
  data date not null default (now() at time zone 'America/Sao_Paulo')::date,
  nome text not null,
  tipo_dado text not null,
  sucessos integer not null default 0,
  erros integer not null default 0,
  primary key (data, nome, tipo_dado)
);
alter table public.api_uso_diario enable row level security;
create policy api_uso_diario_ler on public.api_uso_diario for select to authenticated using (public.is_admin());

create or replace function public.api_incrementar(p_nome text, p_tipo_dado text, p_campo text)
returns void language plpgsql security definer set search_path = public as $$
declare v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  if p_campo = 'sucessos_hoje' then
    update public.api_fontes set sucessos_hoje = sucessos_hoje + 1, total_sucessos = total_sucessos + 1, atualizado_em = now()
     where nome = p_nome and tipo_dado = p_tipo_dado;
    insert into public.api_uso_diario (data, nome, tipo_dado, sucessos) values (v_hoje, p_nome, p_tipo_dado, 1)
    on conflict (data, nome, tipo_dado) do update set sucessos = api_uso_diario.sucessos + 1;
  elsif p_campo = 'erros_hoje' then
    update public.api_fontes set erros_hoje = erros_hoje + 1, total_erros = total_erros + 1, atualizado_em = now()
     where nome = p_nome and tipo_dado = p_tipo_dado;
    insert into public.api_uso_diario (data, nome, tipo_dado, erros) values (v_hoje, p_nome, p_tipo_dado, 1)
    on conflict (data, nome, tipo_dado) do update set erros = api_uso_diario.erros + 1;
  end if;
end $$;
revoke execute on function public.api_incrementar(text, text, text) from public, anon, authenticated;

-- Histórico de antes desta tabela: vem do registro de chamadas.
insert into public.api_uso_diario (data, nome, tipo_dado, sucessos, erros)
select (created_at at time zone 'America/Sao_Paulo')::date, provedor, 'homelab_coleta_precos',
       count(*) filter (where sucesso), count(*) filter (where not sucesso)
  from public.ia_chamadas_log where provedor is not null
 group by 1, 2
on conflict (data, nome, tipo_dado) do nothing;

-- ============ 5. Histórico da coleta por loja ============
-- Cada oferta aceita vira uma linha: "gravado" (preço novo/mudou) ou "mantido" (igual ao último dessa loja).
create table if not exists public.hl_coleta_registros (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  projeto_id uuid references public.hl_projetos(id) on delete cascade,
  item_id uuid not null references public.hl_itens(id) on delete cascade,
  loja text not null,
  preco numeric not null,
  preco_anterior numeric,
  anterior_em date,
  situacao text not null check (situacao in ('gravado', 'mantido')),
  motivo text,
  link text,
  fonte text,
  criado_em timestamptz not null default now()
);
create index if not exists hl_coleta_registros_item on public.hl_coleta_registros (item_id, criado_em desc);
alter table public.hl_coleta_registros enable row level security;
create policy hl_coleta_registros_ler on public.hl_coleta_registros for select to authenticated
  using (user_id = auth.uid() or public.is_admin() or public.hl_membro(projeto_id));

-- ============ 6. Painel do dono: números por dia ============
create or replace function public.admin_painel(p_dias integer default 30)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_ini date := (now() at time zone 'America/Sao_Paulo')::date - (greatest(p_dias, 1) - 1);
begin
  if not public.is_admin() then raise exception 'Só o dono.'; end if;
  return jsonb_build_object(
    'inicio', v_ini,
    'uso', (select coalesce(jsonb_agg(jsonb_build_object('data', data, 'nome', nome, 'tipo', tipo_dado, 'sucessos', sucessos, 'erros', erros) order by data), '[]')
              from public.api_uso_diario where data >= v_ini),
    'uso_mensal', (select coalesce(jsonb_agg(jsonb_build_object('data', data, 'nome', nome, 'sucessos', sucessos, 'erros', erros)), '[]')
              from public.api_uso_diario where data >= (date_trunc('month', now()) - interval '11 months')::date),
    'rodadas', (select coalesce(jsonb_agg(x order by x.data), '[]') from (
        select (iniciado_em at time zone 'America/Sao_Paulo')::date as data, count(*) as total,
               count(*) filter (where status = 'gravou') as gravou,
               count(*) filter (where status = 'sem_gravar') as sem_gravar,
               count(*) filter (where status not in ('gravou', 'sem_gravar')) as erro,
               coalesce(sum(gravados), 0) as precos, coalesce(sum(sem_mudanca), 0) as mantidos
          from public.hl_coleta_execucoes where iniciado_em >= v_ini group by 1) x),
    'envios', (select coalesce(jsonb_agg(x order by x.data), '[]') from (
        select (created_at at time zone 'America/Sao_Paulo')::date as data,
               count(*) filter (where status = 'sent') as email_ok,
               count(*) filter (where status = 'failed') as email_erro,
               count(*) filter (where telegram_status = 'sent') as tg_ok,
               count(*) filter (where telegram_status = 'failed') as tg_erro,
               count(*) filter (where status = 'pending') as pendentes
          from public.notification_queue where created_at >= v_ini group by 1) x),
    'erros_app', (select coalesce(jsonb_agg(x order by x.data), '[]') from (
        select (created_at at time zone 'America/Sao_Paulo')::date as data, count(*) as total
          from public.app_erros where created_at >= v_ini group by 1) x),
    'falhas_api', (select coalesce(jsonb_agg(x), '[]') from (
        select created_at, provedor, funcao_chave, status, mensagem from public.ia_chamadas_log
         where not sucesso order by created_at desc limit 15) x),
    'ultimos_envios', (select coalesce(jsonb_agg(x), '[]') from (
        select created_at, type, payload ->> 'titulo' as titulo, status, erro, telegram_status, telegram_erro, sent_at
          from public.notification_queue order by created_at desc limit 15) x),
    'fila_pendente', (select count(*) from public.notification_queue where status = 'pending')
  );
end $$;
revoke execute on function public.admin_painel(integer) from public, anon;
grant execute on function public.admin_painel(integer) to authenticated;
