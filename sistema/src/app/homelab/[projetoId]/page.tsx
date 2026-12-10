'use client';

// Visão geral (redesenho nov8, tela V do Stitch): cartão do projeto com o anel do progresso, quatro números,
// próximas compras com a tendência do preço, itens no alvo, coleta e atalhos.

import Link from 'next/link';
import { useState } from 'react';
import { definirColeta } from '@/lib/supabase/homelab';
import { FormCompra } from '@/components/homelab/Formularios';
import { ContadorColeta } from '@/components/homelab/ContadorColeta';
import type { Item } from '@/types/homelab';
import { useProjeto } from '@/components/homelab/ProjetoContext';
import { serieMelhor } from '@/components/homelab/calc';
import { HAnel, HBotao, HCard, HChip, HNumero, HSparkline, HStatus, HTitulo, fmtBRL, fmtData } from '@/components/homelab/ui';

export default function VisaoGeral() {
  const { projeto, dados, sit, recarregar } = useProjeto();
  const [mudando, setMudando] = useState(false);
  // 12/11/2026: "Marcar como comprado" direto da Visão geral (abre o mesmo cadastro de compra da tela Compras).
  const [comprando, setComprando] = useState<Item | null>(null);
  if (!projeto || !dados) return null;
  const b = `/homelab/${projeto.id}`;

  const gasto = dados.compras.reduce((s, c) => s + (c.valor_pago ?? 0), 0);
  const pendentes = dados.compras.filter((c) => c.valor_pago == null || !c.loja).length;
  // "Falta" considera só as etapas de montagem (todas menos a última, "Depois").
  const ultima = dados.etapas[dados.etapas.length - 1]?.id;
  const plano = sit.filter((s) => s.item.etapa_id !== ultima && s.status !== 'Fora da pesquisa');
  const abertos = plano.filter((s) => s.status !== 'Comprado');
  const comprados = plano.length - abertos.length;
  const pct = plano.length ? (comprados / plano.length) * 100 : 0;
  const falta = abertos.reduce((t, s) => t + (s.melhor?.preco_avista ?? 0) * (s.item.qtd - s.comprados), 0);
  // Mesma base do "preço de hoje" (só itens com preço), para os dois números poderem ser comparados.
  const faltaAlvo = abertos.filter((s) => s.melhor?.preco_avista != null).reduce((t, s) => t + Math.min(s.melhor!.preco_avista!, s.item.preco_alvo ?? Infinity) * (s.item.qtd - s.comprados), 0);
  const alvoOk = Number.isFinite(faltaAlvo) ? faltaAlvo : 0;
  const semPreco = abertos.filter((s) => !s.melhor).length;
  const etapaAtual = dados.etapas.find((e) => sit.some((s) => s.item.etapa_id === e.id && s.status !== 'Comprado' && s.status !== 'Fora da pesquisa'));
  const daEtapa = sit.filter((s) => s.item.etapa_id === etapaAtual?.id && s.status !== 'Comprado' && s.status !== 'Fora da pesquisa');
  const proximos = daEtapa.slice(0, 6);
  // No alvo: só as etapas de montagem; as alternativas guardadas em "Depois" viram uma linha de rodapé.
  const noAlvoTodos = sit.filter((s) => s.status === 'Comprar');
  const noAlvo = noAlvoTodos.filter((s) => s.item.etapa_id !== ultima).slice(0, 5);
  const noAlvoDepois = noAlvoTodos.filter((s) => s.item.etapa_id === ultima).length;
  const noAlvoMont = noAlvoTodos.length - noAlvoDepois;
  // Data em que a coleta realmente rodou (hl_itens.coletado_em), mesmo quando o preço não mudou e nada foi gravado.
  const ultColeta = (() => { const t = dados.itens.map((i) => i.coletado_em).filter((x): x is string => !!x).sort().pop(); if (!t) return undefined; const d = new Date(t); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); })();
  // Coleta: itens na pesquisa, sem compra; a próxima é a mais atrasada + coleta_dias.
  const naColeta = sit.filter((s) => s.item.pesquisar && !s.item.excluido_em && s.comprados === 0);
  const DIA = 86_400_000;
  const proximoMarco = etapaAtual ? dados.etapas.find((e) => e.ordem > etapaAtual.ordem) : undefined;
  const proxColeta = naColeta.length
    ? Math.min(...naColeta.map((s) => (s.item.coletado_em ? new Date(s.item.coletado_em).getTime() + projeto.coleta_dias * DIA : Date.now())))
    : null;
  const ultimaObs = naColeta.filter((s) => s.item.coleta_obs && s.item.coletado_em)
    .sort((a, b2) => (b2.item.coletado_em || '').localeCompare(a.item.coletado_em || ''))[0];
  const alternarColeta = async () => {
    setMudando(true);
    try { await definirColeta(projeto.id, !projeto.coleta_ativa); await recarregar(); } finally { setMudando(false); }
  };

  const atalhos = [
    { href: `${b}/guia`, icone: 'menu_book', nome: 'Guia', sub: 'Guia e manual' },
    { href: `${b}/etapas`, icone: 'timeline', nome: 'Etapas', sub: `Etapas 1 a ${dados.etapas.length}` },
    { href: `${b}/rede`, icone: 'deployed_code', nome: 'Rede e 3D', sub: 'Mapa e racks' },
    { href: `${b}/compras`, icone: 'shopping_bag', nome: 'Compras', sub: `${sit.length} itens no projeto` },
  ];

  return (
    <div className="py-5 grid gap-5">
      {/* cartão do projeto */}
      <section className="relative rounded-[24px] border border-hl-outline-variant bg-hl-card px-6 py-7 sm:px-11 sm:py-9 shadow-[0_1px_2px_rgba(29,35,43,0.04)]">
        <span className="absolute left-10 top-0 h-2 w-8 rounded-b-[3px] bg-hl-shu" aria-hidden />
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 flex-1 max-w-[68ch]">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <h1 className="text-[40px] sm:text-[44px] font-bold tracking-[-0.03em] leading-none text-hl-on-surface">{projeto.nome}</h1>
              <span className="font-hl-serif text-[30px] leading-none text-hl-primary" aria-hidden>箱庭</span>
              <span className="-rotate-3 rounded-[5px] border-[1.5px] border-hl-shu px-2 py-[3px] text-[11px] font-semibold uppercase tracking-[0.08em] text-hl-shu">
                {projeto.arquivado ? 'Arquivado' : projeto.tipo === 'cliente' ? 'Projeto de cliente' : 'Projeto ativo'}
              </span>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-[15px] text-hl-on-surface-variant">
              <span className="inline-flex items-center gap-1.5"><span className="material-symbols-outlined text-[18px] text-hl-primary" aria-hidden>{projeto.tipo === 'cliente' ? 'person' : 'dns'}</span>{projeto.tipo === 'cliente' ? (projeto.cliente_nome || 'Cliente') : 'Meu projeto'}</span>
              {projeto.local && <><span className="text-hl-outline-variant" aria-hidden>·</span><span className="inline-flex items-center gap-1.5"><span className="material-symbols-outlined text-[18px] text-hl-primary" aria-hidden>location_on</span>{projeto.local}</span></>}
              {projeto.tensao && <><span className="text-hl-outline-variant" aria-hidden>·</span><span className="inline-flex items-center gap-1 rounded-md border border-hl-outline-variant bg-hl-surface-low px-2 py-0.5 text-[13px] font-medium text-hl-on-surface"><span className="material-symbols-outlined text-[15px] text-hl-primary" aria-hidden>bolt</span>{projeto.tensao}</span></>}
            </div>
            {projeto.descricao && <p className="mt-4 text-[16px] leading-relaxed text-hl-on-surface-variant">{projeto.descricao}</p>}
          </div>
          <div className="flex shrink-0 items-center gap-5 self-start rounded-[18px] border border-hl-outline-variant bg-[#faf7f0] px-6 py-5 lg:self-center">
            <HAnel pct={pct} tamanho={62} />
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-[0.04em] text-hl-shu">
                <span className="h-1.5 w-1.5 rounded-full bg-hl-shu" aria-hidden />
                {etapaAtual ? `Etapa atual: ${etapaAtual.ordem}. ${etapaAtual.nome}` : 'Montagem comprada'}
              </p>
              <p className="mt-1.5 text-[16px] font-semibold text-hl-on-surface">{comprados} de {plano.length} itens comprados</p>
              <p className="mt-0.5 text-[13px] text-hl-on-surface-variant">{proximoMarco ? `Próximo marco: ${proximoMarco.nome}` : etapaAtual ? `Faltam ${daEtapa.length} nesta etapa` : 'Só falta a etapa "Depois".'}</p>
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        <HNumero rotulo="Já gasto" icone="payments" valor={fmtBRL(gasto)} sub={`${dados.compras.length} compras${pendentes ? ` · ${pendentes} sem valor ou loja` : ''}`} />
        <HNumero rotulo="Falta, preço de hoje" icone="shopping_cart" valor={fmtBRL(falta)} sub={`${abertos.length} itens${semPreco ? ` · ${semPreco} sem preço` : ''}`} />
        <HNumero rotulo="Falta, no preço-alvo" icone="savings" destaque="shu" valor={fmtBRL(alvoOk)} sub={falta > alvoOk ? `economia possível de ${fmtBRL(falta - alvoOk)}` : 'Se todos chegarem ao alvo'} />
        <HNumero rotulo="Última coleta" icone="update" valor={fmtData(ultColeta)} sub={projeto.coleta_ativa
          ? (proxColeta ? `Ativa · próxima em ${proxColeta <= Date.now() ? 'breve' : fmtData(new Date(proxColeta).toISOString())}` : 'Coleta automática ativa')
          : 'Pelo navegador do computador'} />
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <HCard className="sm:px-7 sm:py-7 self-start">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-hl-outline-variant pb-5">
            <div className="min-w-0">
              <h2 className="flex items-center gap-2.5 text-[20px] font-semibold tracking-[-0.01em]">
                <span className="h-[18px] w-[5px] rounded-full bg-hl-shu" aria-hidden />
                Próximas compras{etapaAtual ? ` · Etapa ${etapaAtual.ordem}: ${etapaAtual.nome}` : ''}
              </h2>
              <p className="mt-1 text-[13.5px] text-hl-on-surface-variant">{etapaAtual?.descricao || (etapaAtual ? 'O que falta comprar na etapa atual.' : 'Todas as etapas estão compradas.')}</p>
            </div>
            {daEtapa.length > 0 && <span className="rounded-full bg-hl-surface-low px-3 py-1 text-[13px] text-hl-on-surface-variant">{proximos.length} de {daEtapa.length} {daEtapa.length === 1 ? 'item' : 'itens'}</span>}
          </div>
          {proximos.length === 0 ? <p className="pt-5 text-sm text-hl-on-surface-variant">Nada pendente nesta etapa.</p> : (
            <ul className="mt-3 grid gap-1">
              {proximos.map((s) => {
                const serie = serieMelhor(dados.precos, s.item.id);
                const caiu = serie.length > 1 && serie[serie.length - 1] < serie[0];
                const comprar = s.status === 'Comprar';
                return (
                  <li key={s.item.id}>
                    <Link href={`${b}/itens/${s.item.id}`}
                      className={`group grid grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-[minmax(0,1fr)_110px_120px_100px] items-center gap-x-5 gap-y-1 rounded-2xl border px-4 py-4 transition-colors ${comprar ? 'border-hl-outline-variant/70 bg-[#faf8f2]' : 'border-transparent hover:bg-[#faf8f2]'}`}>
                      <div className="min-w-0">
                        <p className="flex flex-wrap items-center gap-2 text-[16px] font-medium text-hl-on-surface group-hover:text-hl-primary">{s.item.item}<HStatus status={s.status} /></p>
                        <p className="mt-1 truncate font-mono text-[13px] text-hl-on-surface-variant">{s.item.modelo}</p>
                      </div>
                      <div className="hidden sm:flex flex-col items-end gap-1">
                        <span className="text-[11.5px] text-hl-on-surface-variant">{serie.length > 1 ? (caiu ? 'queda recente' : `${serie.length} coletas`) : 'sem histórico'}</span>
                        {serie.length > 1 && <HSparkline valores={serie} alvo={s.item.preco_alvo} largura={96} altura={22} />}
                      </div>
                      <div className="text-right">
                        <p className="text-[12.5px] text-hl-on-surface-variant">Melhor preço</p>
                        <p className={`text-[17px] font-semibold ${comprar ? 'text-hl-primary' : 'text-hl-on-surface'}`}>{fmtBRL(s.melhor?.preco_avista)}</p>
                        <p className="text-[12.5px] text-hl-on-surface-variant truncate">{s.melhor?.loja ?? 'sem coleta'}</p>
                        <span role="button" tabIndex={0} onClick={(e) => { e.preventDefault(); e.stopPropagation(); setComprando(s.item); }}
                          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); setComprando(s.item); } }}
                          className={`mt-1 inline-flex cursor-pointer items-center gap-1 rounded-md px-1 text-[11.5px] font-semibold hover:bg-hl-ok-container ${comprar ? 'text-hl-ok' : 'text-hl-on-surface-variant hover:text-hl-ok'}`}>
                          <span className="material-symbols-outlined text-[15px]" aria-hidden>check_box_outline_blank</span>Marcar como comprado
                        </span>
                      </div>
                      <div className="hidden sm:block text-right">
                        <p className="text-[12.5px] text-hl-on-surface-variant">Preço-alvo</p>
                        <p className="text-[15px] font-medium text-hl-primary">{fmtBRL(s.item.preco_alvo)}</p>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <span className="text-[12.5px] text-hl-on-surface-variant">{etapaAtual && daEtapa.length > 0 ? `Mostrando ${proximos.length} de ${daEtapa.length} ${daEtapa.length === 1 ? 'item' : 'itens'} da etapa ${etapaAtual.ordem}` : ''}</span>
            <Link href={`${b}/compras`} className="inline-flex items-center gap-1 text-[14px] font-medium text-hl-primary hover:underline">Ver a lista completa<span className="material-symbols-outlined text-[18px]" aria-hidden>arrow_forward</span></Link>
          </div>
        </HCard>

        <div className="grid gap-5 content-start">
          <HCard className="sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2.5 text-[17px] font-semibold"><span className="material-symbols-outlined text-[20px] text-hl-primary" aria-hidden>check_circle</span>No preço-alvo</h2>
              {noAlvoMont > 0 && <span className="rounded-md bg-hl-primary-container px-2 py-0.5 text-[12px] font-semibold text-hl-on-primary-container">{noAlvoMont} {noAlvoMont === 1 ? 'pronto' : 'prontos'}</span>}
            </div>
            <p className="mt-3 text-[13.5px] leading-snug text-hl-on-surface-variant">Itens da montagem que chegaram ao preço-alvo ou ficaram abaixo dele.</p>
            {noAlvo.length === 0 ? (
              <p className="mt-4 rounded-2xl border border-dashed border-hl-outline-variant bg-[#faf8f2] px-4 py-5 text-center text-[13.5px] text-hl-on-surface-variant">Nenhum agora. Quando o preço chegar, o item aparece aqui.</p>
            ) : (
              <ul className="mt-4 grid gap-3">
                {noAlvo.map((s) => (
                  <li key={s.item.id} className="rounded-2xl border border-hl-outline-variant bg-[#faf8f2] px-4 py-3.5">
                    <Link href={`${b}/itens/${s.item.id}`} className="block text-[14px] font-semibold text-hl-on-surface hover:text-hl-primary">{s.item.item}{s.item.codigo ? ` (${s.item.codigo.split(' / ')[0]})` : ''}</Link>
                    <p className="mt-1 flex flex-wrap items-baseline gap-x-2">
                      <span className="text-[17px] font-semibold text-hl-primary">{fmtBRL(s.melhor?.preco_avista)}</span>
                      <span className="text-[12px] text-hl-on-surface-variant line-through">alvo {fmtBRL(s.item.preco_alvo)}</span>
                    </p>
                    {(
                      <div className="mt-2 flex flex-wrap justify-end gap-2">
                        <button type="button" onClick={() => setComprando(s.item)} className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[13px] font-medium text-hl-ok hover:bg-hl-ok-container"><span className="material-symbols-outlined text-[15px]" aria-hidden>check_box_outline_blank</span>Marcar como comprado</button>
                        {s.melhor?.link && 
                        <a href={s.melhor.link} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg bg-hl-surface-low px-2.5 py-1 text-[13px] font-medium text-hl-primary hover:bg-hl-primary-container">Ir para a loja<span className="material-symbols-outlined text-[15px]" aria-hidden>open_in_new</span></a>}
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
            {(noAlvoMont > noAlvo.length || noAlvoDepois > 0) && (
              <Link href={`${b}/compras`} className="mt-3 block text-[12.5px] font-medium text-hl-primary hover:underline">
                {[noAlvoMont > noAlvo.length ? `+${noAlvoMont - noAlvo.length} na montagem` : '', noAlvoDepois ? `${noAlvoDepois} alternativas da etapa "Depois" também estão no alvo` : ''].filter(Boolean).join(' · ')}
              </Link>
            )}
          </HCard>

          <HCard className="sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2.5 text-[17px] font-semibold"><span className="material-symbols-outlined text-[20px] text-hl-primary" aria-hidden>radar</span>Coleta de preços</h2>
              <span className="rotate-2 rounded-[4px] border-[1.5px] border-hl-shu px-1.5 py-px text-[10.5px] font-semibold uppercase tracking-[0.08em] text-hl-shu">{projeto.coleta_ativa ? 'Automática' : 'Navegador'}</span>
            </div>
            <p className="mt-3 flex items-start gap-2 text-[14px] text-hl-on-surface">
              <span className={`mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full ${projeto.coleta_ativa ? 'bg-hl-ok' : 'bg-hl-primary'}`} aria-hidden />
              {projeto.coleta_ativa
                ? `Ligada · a cada ${projeto.coleta_dias} dias · pelo servidor${proxColeta ? ` · próxima ${proxColeta <= Date.now() ? 'em breve' : fmtData(new Date(proxColeta).toISOString())}` : ''}`
                : `A cada ${projeto.coleta_dias} dias · pelo navegador do computador`}
            </p>
            {projeto.coleta_ativa && <div className="mt-3"><ContadorColeta projetoId={projeto.id} /></div>}
            <div className="mt-3 rounded-2xl border border-hl-outline-variant bg-[#faf8f2] px-4 py-3">
              <p className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-hl-on-surface-variant">Última coleta · {fmtData(ultColeta)}</p>
              {ultimaObs ? (
                <p className="mt-1 text-[13.5px] text-hl-on-surface"><Link href={`${b}/itens/${ultimaObs.item.id}`} className="font-semibold hover:text-hl-primary">{ultimaObs.item.item}</Link><span className="text-hl-on-surface-variant"> · {ultimaObs.item.coleta_obs}</span></p>
              ) : <p className="mt-1 text-[13.5px] text-hl-on-surface-variant">{naColeta.length} itens acompanhados.</p>}
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Link href="/homelab/lojas" className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-bold text-hl-primary hover:bg-hl-primary-container/50">
                <span className="material-symbols-outlined text-[18px]" aria-hidden>storefront</span>Lojas da coleta
              </Link>
              <HBotao variante="texto" tamanho="sm" icone={projeto.coleta_ativa ? 'pause' : 'play_arrow'} carregando={mudando} onClick={alternarColeta}>
                {projeto.coleta_ativa ? 'Pausar a coleta do servidor' : 'Ligar a coleta do servidor'}
              </HBotao>
            </div>
          </HCard>

          <HCard className="sm:p-6">
            <h2 className="flex items-center gap-2.5 text-[17px] font-semibold"><span className="material-symbols-outlined text-[20px] text-hl-on-surface-variant" aria-hidden>grid_view</span>Atalhos</h2>
            <div className="mt-4 grid grid-cols-3 gap-2.5">
              {atalhos.slice(0, 3).map((a) => (
                <Link key={a.href} href={a.href} className="group flex flex-col items-center rounded-2xl border border-hl-outline-variant bg-[#faf8f2] px-2 py-3.5 text-center transition-colors hover:border-hl-primary">
                  <span className="material-symbols-outlined grid h-9 w-9 place-items-center rounded-lg bg-hl-surface-high text-[20px] text-hl-primary group-hover:bg-hl-primary group-hover:text-white" aria-hidden>{a.icone}</span>
                  <p className="mt-2 text-[14px] font-semibold">{a.nome}</p>
                  <p className="w-full truncate text-[11.5px] text-hl-on-surface-variant">{a.sub}</p>
                </Link>
              ))}
            </div>
          </HCard>
        </div>
      </div>
      {comprando && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4" onClick={() => setComprando(null)}>
          <div role="dialog" aria-label={`Marcar ${comprando.item} como comprado`} className="max-h-[92vh] w-full overflow-y-auto rounded-t-[20px] bg-hl-card p-5 sm:max-w-lg sm:rounded-[20px]" onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-bold text-hl-on-surface">Marcar como comprado</h2>
              <button type="button" onClick={() => setComprando(null)} aria-label="Fechar" className="material-symbols-outlined text-hl-on-surface-variant">close</button>
            </div>
            <FormCompra projetoId={projeto.id} itens={dados.itens.filter((i) => !i.excluido_em)} itemInicial={comprando}
              onFim={async (salvou) => { setComprando(null); if (salvou) await recarregar(); }} />
          </div>
        </div>
      )}
    </div>
  );
}
