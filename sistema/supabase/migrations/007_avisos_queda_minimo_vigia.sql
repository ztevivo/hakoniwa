-- 007 (dez03): avisos de queda forte e de menor preço (feitos na rota da coleta), vigia da coleta parada e resumo de preços
-- para o comando /precos do bot do Telegram.

-- 1) Resumo de preços de um usuário (projetos dele e os compartilhados com ele): para cada item em pesquisa e ainda não comprado,
--    o melhor preço atual (o último registro de cada loja; a coleta só grava quando o preço muda) e a distância até o alvo.
--    Só o servidor chama (webhook do bot, com a chave de serviço).
create or replace function public.hl_precos_resumo(p_user uuid, p_limite integer default 8)
returns table (item_id uuid, projeto text, item text, preco numeric, loja text, data date, alvo numeric, dif_pct numeric, link text, total_itens integer)
language sql stable security definer set search_path to 'public' as $$
  with itens as (
    select i.id, i.item, coalesce(i.modelo, i.item) as nome, i.preco_alvo, p.nome as projeto
      from public.hl_itens i join public.hl_projetos p on p.id = i.projeto_id
     where not p.arquivado and i.excluido_em is null and i.pesquisar
       and not exists (select 1 from public.hl_compras c where c.item_id = i.id)
       and (p.user_id = p_user or exists (select 1 from public.hl_projeto_membros m where m.projeto_id = p.id and m.user_id = p_user))
  ),
  ultimo_por_loja as (
    select distinct on (pr.item_id, pr.loja) pr.item_id, pr.loja, pr.preco_avista, pr.data, pr.link
      from public.hl_precos pr join itens on itens.id = pr.item_id
     where pr.preco_avista is not null and pr.preco_avista > 0
     order by pr.item_id, pr.loja, pr.data desc, pr.created_at desc
  ),
  melhor as (
    select distinct on (u.item_id) u.* from ultimo_por_loja u order by u.item_id, u.preco_avista, u.data desc
  )
  select itens.id, itens.projeto, itens.nome, m.preco_avista, m.loja, m.data, itens.preco_alvo,
         case when itens.preco_alvo > 0 and m.preco_avista is not null
              then round((m.preco_avista - itens.preco_alvo) / itens.preco_alvo * 100, 1) end,
         m.link, (count(*) over ())::integer
    from itens left join melhor m on m.item_id = itens.id
   order by (itens.preco_alvo is null or m.preco_avista is null),
            case when itens.preco_alvo > 0 and m.preco_avista is not null then (m.preco_avista - itens.preco_alvo) / itens.preco_alvo end,
            itens.nome
   limit greatest(1, least(coalesce(p_limite, 8), 20));
$$;
revoke execute on function public.hl_precos_resumo(uuid, integer) from public, anon, authenticated;

-- 2) Vigia da coleta: de hora em hora procura item com a coleta vencida há mais de 24 h (a rotina roda a cada 15 min e pega
--    3 itens por vez; um item atrasado um dia inteiro quer dizer que a coleta parou). Avisa o dono no máximo uma vez a cada
--    24 h, já dizendo a causa provável.
create or replace function public.hl_coleta_vigia()
returns integer language plpgsql security definer set search_path to 'public' as $$
declare
  r record; v_causa text; v_ultima record; v_cron text; v_avisos integer := 0;
begin
  if coalesce(auth.role(), '') in ('anon', 'authenticated') then raise exception 'Somente o agendador pode rodar a vigia.'; end if;
  for r in
    select p.user_id, count(*) as atrasados, min(coalesce(i.coletado_em + make_interval(days => p.coleta_dias), i.created_at)) as vencido_desde,
           (array_agg(i.item order by i.coletado_em nulls first))[1:3] as exemplos
      from public.hl_itens i join public.hl_projetos p on p.id = i.projeto_id
     where p.coleta_ativa and not p.arquivado and i.pesquisar and i.excluido_em is null
       and not exists (select 1 from public.hl_compras c where c.item_id = i.id)
       and coalesce(i.coletado_em + make_interval(days => p.coleta_dias), i.created_at) < now() - interval '24 hours'
     group by p.user_id
  loop
    -- já avisou nas últimas 24 h? então espera.
    if exists (select 1 from public.user_notifications n where n.user_id = r.user_id and n.type = 'homelab_coleta_parada'
                and n.created_at > now() - interval '24 hours') then continue; end if;

    select e.iniciado_em, e.status, e.motivo into v_ultima
      from public.hl_coleta_execucoes e where e.user_id = r.user_id order by e.iniciado_em desc limit 1;
    select d.status || coalesce(': ' || left(d.return_message, 200), '') into v_cron
      from cron.job_run_details d join cron.job j on j.jobid = d.jobid
     where j.jobname = 'homelab-coleta-precos' order by d.start_time desc limit 1;

    v_causa := case
      when not exists (select 1 from cron.job where jobname = 'homelab-coleta-precos' and active)
        then 'a rotina agendada da coleta está desligada no banco.'
      when not exists (select 1 from public.api_fontes where tipo_dado = 'homelab_coleta_precos' and nome in ('serpapi', 'tavily') and ativa)
        then 'as fontes de busca (SerpApi e Tavily) estão desligadas em Admin → Controle de API.'
      when not exists (select 1 from public.app_config where chave = 'app_url' and coalesce(valor, '') <> '')
        then 'falta o endereço do site (app_url) na configuração do banco.'
      when v_cron like 'failed%'
        then 'a última execução da rotina falhou no banco (' || v_cron || ').'
      when v_ultima.status = 'erro'
        then 'a última rodada deu erro: ' || left(coalesce(v_ultima.motivo, 'sem detalhe'), 300)
      when v_ultima.iniciado_em is null or v_ultima.iniciado_em < now() - interval '24 hours'
        then 'o site não registrou nenhuma rodada nas últimas 24 h (a chamada ao site pode estar falhando: publicação, segredo ou tempo limite).'
      else 'as rodadas acontecem, mas não dão conta dos itens vencidos (muitos itens ou rodadas interrompidas).'
    end;

    perform public.hl_avisar(r.user_id, 'homelab_coleta_parada', 'A coleta de preços parou',
      r.atrasados || case when r.atrasados = 1 then ' item está' else ' itens estão' end
        || ' com a coleta atrasada há mais de 24 h (desde ' || to_char(r.vencido_desde at time zone 'America/Sao_Paulo', 'DD/MM HH24:MI') || '): '
        || array_to_string(r.exemplos, ', ') || case when r.atrasados > 3 then '…' else '' end || '.'
        || E'\nCausa provável: ' || v_causa
        || case when v_ultima.iniciado_em is not null
                then E'\nÚltima rodada: ' || to_char(v_ultima.iniciado_em at time zone 'America/Sao_Paulo', 'DD/MM HH24:MI') || ' (' || v_ultima.status || ').'
                else '' end,
      '/admin', 'homelab.coleta_parada', jsonb_build_object('botao', 'Abrir o painel'));
    v_avisos := v_avisos + 1;
  end loop;
  return v_avisos;
end $$;
revoke execute on function public.hl_coleta_vigia() from public, anon, authenticated;

select cron.unschedule('homelab-vigia-coleta') where exists (select 1 from cron.job where jobname = 'homelab-vigia-coleta');
select cron.schedule('homelab-vigia-coleta', '17 * * * *', 'select public.hl_coleta_vigia()');
