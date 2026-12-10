-- 001 — Base do sistema Homelab (projeto próprio, separado do Money em dez/2026).
-- Sistema de uso pessoal: uma conta só (a do dono), cadastro fechado no painel do Supabase.

create extension if not exists pg_net;
create extension if not exists pg_cron;

-- Perfil (nome e papel). O dono é 'admin'.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  email text,
  avatar_url text,
  role text not null default 'admin',
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy profiles_ler on public.profiles for select to authenticated using (id = auth.uid());
create policy profiles_alterar on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create or replace function public.criar_perfil() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, display_name) values (new.id, new.email, split_part(new.email, '@', 1)) on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists criar_perfil on auth.users;
create trigger criar_perfil after insert on auth.users for each row execute function public.criar_perfil();

create or replace function public.is_admin() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;
-- No sistema próprio, quem está logado usa o Homelab (as políticas copiadas do Money pedem esta função).
create or replace function public.user_has_homelab_module() returns boolean language sql stable security definer set search_path = public as $$
  select auth.uid() is not null;
$$;

-- Configuração interna (ex.: app_url para as rotinas chamarem o app). Só o servidor lê.
create table if not exists public.app_config (
  chave text primary key,
  valor text,
  updated_at timestamptz not null default now()
);
alter table public.app_config enable row level security;

-- Notificações no sino e fila de e-mail/Telegram.
create table if not exists public.user_notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text, title text, body text, link text,
  read boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists user_notifications_user on public.user_notifications (user_id, created_at desc);
alter table public.user_notifications enable row level security;
create policy user_notifications_ler on public.user_notifications for select to authenticated using (user_id = auth.uid());
create policy user_notifications_alterar on public.user_notifications for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy user_notifications_apagar on public.user_notifications for delete to authenticated using (user_id = auth.uid());

create table if not exists public.notification_queue (
  id uuid primary key default gen_random_uuid(),
  type text, recipient_email text, payload jsonb,
  status text not null default 'pending',
  created_at timestamptz not null default now(),
  sent_at timestamptz, erro text, chave text,
  user_id uuid references auth.users(id) on delete cascade,
  telegram_status text, telegram_erro text
);
alter table public.notification_queue enable row level security;
create policy notification_queue_inserir on public.notification_queue for insert to authenticated with check (user_id = auth.uid());

-- Controle de API (painel de administração): liga/desliga e conta sucessos e erros por função.
create table if not exists public.api_fontes (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  tipo_dado text not null,
  ativa boolean not null default true,
  sucessos_hoje integer not null default 0,
  erros_hoje integer not null default 0,
  total_sucessos bigint not null default 0,
  total_erros bigint not null default 0,
  limite numeric,
  limite_janela text,
  atualizado_em timestamptz not null default now(),
  unique (nome, tipo_dado)
);
alter table public.api_fontes enable row level security;
create policy api_fontes_ler on public.api_fontes for select to authenticated using (public.is_admin());
create policy api_fontes_alterar on public.api_fontes for update to authenticated using (public.is_admin()) with check (public.is_admin());
insert into public.api_fontes (nome, tipo_dado) values
  ('tavily', 'homelab_coleta_precos'), ('serpapi', 'homelab_coleta_precos'), ('gemini', 'homelab_coleta_precos')
on conflict (nome, tipo_dado) do nothing;

create or replace function public.api_incrementar(p_nome text, p_tipo_dado text, p_campo text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_campo = 'sucessos_hoje' then
    update public.api_fontes set sucessos_hoje = sucessos_hoje + 1, total_sucessos = total_sucessos + 1, atualizado_em = now()
     where nome = p_nome and tipo_dado = p_tipo_dado;
  elsif p_campo = 'erros_hoje' then
    update public.api_fontes set erros_hoje = erros_hoje + 1, total_erros = total_erros + 1, atualizado_em = now()
     where nome = p_nome and tipo_dado = p_tipo_dado;
  end if;
end $$;

create or replace function public.api_zerar_contadores() returns void language sql security definer set search_path = public as $$
  update public.api_fontes set sucessos_hoje = 0, erros_hoje = 0 where sucessos_hoje <> 0 or erros_hoje <> 0;
$$;

-- IA: liga/desliga por função e registro das chamadas.
create table if not exists public.ia_funcoes (
  chave text primary key,
  modulo text, nome text, descricao text, rota text,
  provedor text not null default 'gemini',
  usa_busca boolean not null default false,
  ativa boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.ia_funcoes enable row level security;
create policy ia_funcoes_ler on public.ia_funcoes for select to authenticated using (public.is_admin());
create policy ia_funcoes_alterar on public.ia_funcoes for update to authenticated using (public.is_admin()) with check (public.is_admin());

create table if not exists public.ia_chamadas_log (
  id uuid primary key default gen_random_uuid(),
  funcao_chave text, modulo text, provedor text default 'gemini', modelo text,
  status integer, sucesso boolean not null default false, com_busca boolean not null default false,
  quota_id text, retry_segundos integer, mensagem text, duracao_ms integer,
  user_id uuid, created_at timestamptz not null default now()
);
create index if not exists ia_chamadas_log_data on public.ia_chamadas_log (created_at desc);
alter table public.ia_chamadas_log enable row level security;
create policy ia_chamadas_log_ler on public.ia_chamadas_log for select to authenticated using (public.is_admin());

-- Arquivos (fotos de produtos e figuras dos projetos).
insert into storage.buckets (id, name, public) values ('homelab', 'homelab', false) on conflict (id) do nothing;
