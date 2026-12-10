-- 003 — Painel de administração do Homelab: erros de tela e consultas do painel (só o dono).

create table if not exists public.app_erros (
  id uuid primary key default gen_random_uuid(),
  origem text, mensagem text, detalhe text, contexto jsonb, rota text,
  user_id uuid default auth.uid(),
  created_at timestamptz not null default now()
);
create index if not exists app_erros_data on public.app_erros (created_at desc);
alter table public.app_erros enable row level security;
create policy app_erros_inserir on public.app_erros for insert to authenticated with check (true);
create policy app_erros_ler on public.app_erros for select to authenticated using (public.is_admin());
create policy app_erros_apagar on public.app_erros for delete to authenticated using (public.is_admin());

-- Rotinas agendadas: situação e última execução.
create or replace function public.admin_rotinas()
returns table (nome text, agenda text, ativa boolean, ultima_em timestamptz, ultima_status text, ultima_msg text, falhas_24h integer)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Só o dono.'; end if;
  return query
  select j.jobname::text, j.schedule::text, j.active,
         d.start_time, d.status::text, left(d.return_message, 200)::text,
         (select count(*)::int from cron.job_run_details x where x.jobid = j.jobid and x.start_time > now() - interval '24 hours' and x.status <> 'succeeded')
    from cron.job j
    left join lateral (select * from cron.job_run_details r where r.jobid = j.jobid order by r.start_time desc limit 1) d on true
   order by j.jobname;
end $$;

create or replace function public.admin_rotina_ativar(p_nome text, p_ativa boolean)
returns void language plpgsql security definer set search_path = public as $$
declare v_id bigint;
begin
  if not public.is_admin() then raise exception 'Só o dono.'; end if;
  select jobid into v_id from cron.job where jobname = p_nome;
  if v_id is null then raise exception 'Rotina não encontrada.'; end if;
  perform cron.alter_job(v_id, active := p_ativa);
end $$;

-- Saúde: tamanho do banco e dos arquivos, contagens.
create or replace function public.admin_saude()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Só o dono.'; end if;
  return jsonb_build_object(
    'banco_bytes', pg_database_size(current_database()),
    'arquivos_bytes', (select coalesce(sum((metadata ->> 'size')::bigint), 0) from storage.objects),
    'arquivos', (select count(*) from storage.objects),
    'projetos', (select count(*) from public.hl_projetos),
    'itens', (select count(*) from public.hl_itens),
    'precos', (select count(*) from public.hl_precos),
    'erros_7d', (select count(*) from public.app_erros where created_at > now() - interval '7 days'),
    'app_url', (select valor from public.app_config where chave = 'app_url')
  );
end $$;

revoke execute on function public.admin_rotinas() from public, anon;
revoke execute on function public.admin_rotina_ativar(text, boolean) from public, anon;
revoke execute on function public.admin_saude() from public, anon;
grant execute on function public.admin_rotinas() to authenticated;
grant execute on function public.admin_rotina_ativar(text, boolean) to authenticated;
grant execute on function public.admin_saude() to authenticated;
