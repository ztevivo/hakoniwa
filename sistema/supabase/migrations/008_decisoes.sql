-- 008 (09/12/2026, dez09-v2): tela "Decisões e mudanças".
-- Cada decisão ou mudança do projeto fica registrada no próprio sistema (data, o que mudou, por quê, o que foi
-- afetado e quem lançou: o dono pela tela ou o Claude). Antes o registro só existia no arquivo do repositório.

create table if not exists public.hl_decisoes (
  id uuid default gen_random_uuid() not null primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  projeto_id uuid not null references public.hl_projetos(id) on delete cascade,
  data date default current_date not null,
  titulo text not null,
  o_que_mudou text,
  porque text,
  afetados text,
  origem text default 'manual'::text not null,
  publicacao text,
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null,
  constraint hl_decisoes_origem_check check (origem = any (array['manual'::text, 'claude'::text])),
  constraint hl_decisoes_titulo_check check (length(btrim(titulo)) > 0)
);

create index if not exists hl_decisoes_projeto_idx on public.hl_decisoes using btree (projeto_id, data desc, created_at desc);

alter table public.hl_decisoes enable row level security;

create policy hl_decisoes_ler on public.hl_decisoes for select to authenticated using ((user_id = auth.uid()) or is_admin());
create policy hl_decisoes_inserir on public.hl_decisoes for insert to authenticated with check ((user_id = auth.uid()) and user_has_homelab_module());
create policy hl_decisoes_alterar on public.hl_decisoes for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy hl_decisoes_apagar on public.hl_decisoes for delete to authenticated using (user_id = auth.uid());
-- membros do projeto (clientes) leem e, se editores, alteram — igual às outras tabelas hl_ (006)
create policy hl_decisoes_membro_ler on public.hl_decisoes for select to authenticated using (public.hl_membro(projeto_id));
create policy hl_decisoes_membro_alterar on public.hl_decisoes for update to authenticated
  using (public.hl_membro(projeto_id, true)) with check (public.hl_membro(projeto_id, true));
