'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useProjeto } from '@/components/homelab/ProjetoContext';
import { FormCompra, FormItem } from '@/components/homelab/Formularios';
import { ModalPreco } from '@/components/homelab/Cadastros';
import { apagarCompra, marcarPesquisa } from '@/lib/supabase/homelab';
import type { Compra, Item } from '@/types/homelab';
import { HBotao, HCard, HChip, HCodigo, HErro, HNumero, HStatus, classeInput, fmtBRL, fmtData } from '@/components/homelab/ui';
import type { SituacaoItem } from '@/types/homelab';

export default function ComprasEPrecos() {
  const { projeto, dados, sit, recarregar } = useProjeto();
  const [aba, setAba] = useState<string>('todas');
  const [form, setForm] = useState<{ tipo: 'compra'; compra?: Compra; item?: Item } | { tipo: 'item'; item?: Item } | null>(null);
  const [confirmar, setConfirmar] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [verFora, setVerFora] = useState(false);
  const [precoDe, setPrecoDe] = useState<Item | null | undefined>(undefined);
  const [filtro, setFiltro] = useState('');
  const [quais, setQuais] = useState<'todos' | 'pendentes' | 'comprados'>('todos');
  if (!projeto || !dados) return null;
  const b = `/homelab/${projeto.id}`;

  const fim = async (salvou: boolean) => { setForm(null); if (salvou) await recarregar(); };
  const acao = async (fn: () => Promise<void>) => {
    setErro(null);
    try { await fn(); await recarregar(); } catch (e) { setErro(e instanceof Error ? e.message : 'Não deu para salvar.'); }
  };

  const etapaDe = (id: string | null) => dados.etapas.find((e) => e.id === id);
  const daEtapaAtiva = sit.filter((s) => s.status !== 'Fora da pesquisa' && (aba === 'todas' || s.item.etapa_id === aba));
  const termo = filtro.trim().toLowerCase();
  const ordemEtapa = (id: string | null) => dados.etapas.find((e) => e.id === id)?.ordem ?? 99;
  const ativos = daEtapaAtiva.slice().sort((a, b2) => ordemEtapa(a.item.etapa_id) - ordemEtapa(b2.item.etapa_id) || a.item.prioridade - b2.item.prioridade).filter((s) => (quais === 'todos' || (quais === 'comprados') === (s.status === 'Comprado'))
    && (!termo || [s.item.item, s.item.modelo, s.item.codigo].some((x) => x?.toLowerCase().includes(termo))));
  const nComprados = daEtapaAtiva.filter((s) => s.status === 'Comprado').length;
  const contar = (id: string) => sit.filter((s) => s.status !== 'Fora da pesquisa' && (id === 'todas' || s.item.etapa_id === id)).length;
  const etapaAba = aba === 'todas' ? null : etapaDe(aba);
  // Data em que a coleta realmente rodou (hl_itens.coletado_em), mesmo quando o preço não mudou e nada foi gravado.
  const ultimaColeta = (() => { const t = dados.itens.map((i) => i.coletado_em).filter((x): x is string => !!x).sort().pop(); if (!t) return undefined; const d = new Date(t); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); })();
  const noAlvo = sit.filter((s) => s.status === 'Comprar' && s.item.etapa_id !== dados.etapas[dados.etapas.length - 1]?.id);
  const fora = sit.filter((s) => s.status === 'Fora da pesquisa');
  const gasto = dados.compras.reduce((t, c) => t + (c.valor_pago ?? 0), 0);
  const daAba = sit.filter((s) => aba === 'todas' || s.item.etapa_id === aba);
  const ultimaEtapa = dados.etapas[dados.etapas.length - 1]?.id;
  // Em "Todas", a falta é da montagem (sem a etapa "Depois"), igual à Visão geral.
  const faltaAba = daAba.filter((s) => (aba !== 'todas' || s.item.etapa_id !== ultimaEtapa) && s.status !== 'Comprado' && s.status !== 'Fora da pesquisa').reduce((t, s) => t + (s.melhor?.preco_avista ?? 0) * (s.item.qtd - s.comprados), 0);
  const itensVivos = dados.itens.filter((i) => !i.excluido_em);

  const diferenca = (s: SituacaoItem) => {
    if (s.item.preco_alvo == null) return null;
    if (s.status === 'Comprado') {
      const c = dados.compras.find((x) => x.item_id === s.item.id && x.valor_pago != null);
      if (!c || c.valor_pago == null) return null;
      const d = c.valor_pago / (c.qtd || 1) - s.item.preco_alvo;
      return <span className={d <= 0 ? 'text-hl-ok' : 'text-hl-shu'}>{d <= 0 ? `${fmtBRL(-d)} abaixo do alvo` : `${fmtBRL(d)} acima do alvo`}</span>;
    }
    if (!s.melhor?.preco_avista) return null;
    const d = s.melhor.preco_avista - s.item.preco_alvo;
    return d <= 0 ? <span className="text-hl-ok">no alvo</span> : <span className="text-hl-shu">+{fmtBRL(d)} do alvo</span>;
  };

  return (
    <div className="pb-6 grid gap-5">
      {/* cabeçalho (Stitch html/compras.html) */}
      <div className="pt-[18px]">
        <div className="mb-1.5 flex min-h-[30px] flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[#5b6876]">
          <span className="hl-hanko px-1 text-[10px] font-bold leading-tight">箱庭</span>
          <span>{projeto.nome} · Infraestrutura e aquisições</span>
          <span className="text-[#d9d3c7]">•</span>
          <span className="font-bold text-[#2c4a8a]">{aba === 'todas' ? 'Todas as etapas' : `Etapa ${etapaAba?.ordem} · ${etapaAba?.nome}`}</span>
        </div>
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="flex items-center gap-3 text-2xl font-bold tracking-tight text-[#1d232b] sm:text-3xl">
              Compras e preços
              <span className="rounded-md border border-[#d9d3c7] bg-[#f0eee4] px-2 py-0.5 text-xs font-medium normal-case text-[#5b6876]">BRL (R$)</span>
            </h1>
            <p className="mt-1 max-w-2xl text-sm font-normal leading-relaxed text-[#5b6876]">Menor preço à vista da última coleta comparado com o preço-alvo, etapa por etapa. Item comprado sai da coleta.</p>
          </div>
          <div className="flex shrink-0 items-center gap-2.5">
            <button type="button" onClick={() => setForm({ tipo: 'item' })} className="inline-flex items-center gap-1.5 rounded-xl border border-[#d9d3c7] bg-white px-3.5 py-2 text-xs font-semibold text-[#1d232b] shadow-sm transition-all hover:border-[#bbbaaf] hover:bg-[#f6f3ec] active:scale-[0.98]">
              <span className="material-symbols-outlined text-[18px]">add</span><span>Novo item</span>
            </button>
            <button type="button" onClick={() => setPrecoDe(null)} className="inline-flex items-center gap-1.5 rounded-xl border border-[#d9d3c7] bg-white px-3.5 py-2 text-xs font-semibold text-[#ad412b] shadow-sm transition-all hover:border-[#bbbaaf] hover:bg-[#f6f3ec] active:scale-[0.98]">
              <span className="material-symbols-outlined text-[18px]">sell</span><span>Registrar preço visto</span>
            </button>
            <button type="button" onClick={() => setForm({ tipo: 'compra' })} className="inline-flex items-center gap-1.5 rounded-xl bg-[#2c4a8a] px-4 py-2 text-xs font-semibold text-white shadow-sm transition-all hover:bg-[#395697] active:scale-[0.98]">
              <span className="material-symbols-outlined text-[18px]">receipt_long</span><span>Registrar compra</span>
            </button>
          </div>
        </div>
      </div>

      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        <HNumero rotulo="Já gasto" icone="account_balance_wallet" valor={fmtBRL(gasto)} sub={`${dados.compras.length} compras registradas`} />
        <HNumero rotulo={aba === 'todas' ? 'Falta na montagem' : 'Falta nesta etapa'} icone="shopping_cart" valor={fmtBRL(faltaAba)} sub="Pelo menor preço de hoje" />
        <HNumero rotulo={aba === 'todas' ? 'Itens' : 'Itens na etapa'} icone="inventory_2" valor={daAba.length} sub={`${daAba.filter((s) => s.status === 'Comprado').length} comprados`} />
        <HNumero rotulo="No preço-alvo" icone="local_offer" destaque={noAlvo.length ? 'shu' : undefined} valor={noAlvo.length} sub={noAlvo.length ? noAlvo.slice(0, 2).map((s) => s.item.item).join(', ') : 'Nenhum da montagem agora'} />
      </div>

      {erro && <HErro mensagem={erro} />}

      <div className="-mx-4 overflow-x-auto px-4 hide-scrollbar lg:mx-0 lg:overflow-visible lg:px-0">
        <div className="flex w-max gap-2 lg:w-auto lg:flex-wrap" role="group" aria-label="Etapa">
          {[{ id: 'todas', rotulo: 'Todas' }, ...dados.etapas.map((e) => ({ id: e.id, rotulo: `${e.ordem}. ${e.nome}` }))].map((t) => (
            <button key={t.id} type="button" onClick={() => setAba(t.id)} aria-pressed={aba === t.id}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1 text-[13px] font-medium transition-colors ${aba === t.id ? 'border-hl-primary bg-hl-primary text-white shadow-sm' : 'border-hl-outline-variant bg-hl-card text-hl-on-surface-variant hover:border-hl-primary hover:text-hl-on-surface'}`}>
              {t.rotulo}
              <span className={`rounded-full px-1.5 text-[11px] ${aba === t.id ? 'bg-white/20' : 'bg-hl-surface-low'}`}>{contar(t.id)}</span>
            </button>
          ))}
        </div>
      </div>

      {form && (
        <HCard className="border-hl-primary/40">
          {form.tipo === 'compra'
            ? <FormCompra projetoId={projeto.id} itens={itensVivos} compra={form.compra} itemInicial={form.item} onFim={fim} />
            : <FormItem projetoId={projeto.id} etapas={dados.etapas} item={form.item} onFim={fim} />}
        </HCard>
      )}

      <section className="overflow-hidden rounded-[20px] border border-hl-outline-variant bg-hl-card shadow-[0_1px_2px_rgba(29,35,43,0.04)]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hl-outline-variant px-5 py-4">
          <h2 className="flex items-center gap-2.5 text-[18px] font-semibold">
            <span className="h-3 w-3 rounded-[3px] bg-hl-primary" aria-hidden />
            {etapaAba ? `Etapa ${etapaAba.ordem}: ${etapaAba.nome}` : 'Todas as etapas'}
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <label className="relative">
              <span className="material-symbols-outlined pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[18px] text-hl-on-surface-variant" aria-hidden>search</span>
              <input value={filtro} onChange={(e) => setFiltro(e.target.value)} placeholder="Filtrar por nome ou modelo" aria-label="Filtrar itens" className={`${classeInput} w-56 py-1.5 pl-8`} />
            </label>
            <div className="inline-flex rounded-xl border border-hl-outline-variant bg-hl-surface-low p-0.5 text-xs font-bold" role="group" aria-label="Mostrar">
              {([['todos', 'Todos', daEtapaAtiva.length], ['pendentes', 'Pendentes', daEtapaAtiva.length - nComprados], ['comprados', 'Comprados', nComprados]] as const).map(([k, r, n]) => (
                <button key={k} type="button" aria-pressed={quais === k} onClick={() => setQuais(k)}
                  className={`rounded-lg px-2.5 py-1 ${quais === k ? 'bg-hl-card text-hl-on-surface shadow-sm' : 'text-hl-on-surface-variant'}`}>{r} ({n})</button>
              ))}
            </div>
          </div>
        </div>

        <div className="hidden lg:grid grid-cols-[40px_minmax(0,1fr)_150px_150px_120px_168px] gap-3 border-b border-hl-outline-variant bg-hl-surface px-5 py-2.5 text-[11.5px] font-semibold uppercase tracking-[0.06em] text-hl-on-surface-variant">
          <span>#</span><span>Item e modelo exato</span><span>À vista (coleta)</span><span>Alvo</span><span>Situação</span><span className="text-right">Ações</span>
        </div>
        <ul>
          {ativos.map((s) => {
            const comprado = s.status === 'Comprado';
            const e = etapaDe(s.item.etapa_id);
            return (
              <li key={s.item.id} className={`grid grid-cols-[minmax(0,1fr)_auto] lg:grid-cols-[36px_minmax(0,1fr)_140px_150px_118px_196px] items-center gap-x-3 gap-y-2 border-b border-hl-outline-variant/70 px-5 py-3.5 last:border-b-0 ${s.status === 'Comprar' ? 'bg-hl-ok-container/30' : ''}`}>
                <span className="hidden lg:block font-mono text-xs text-hl-on-surface-variant">{s.item.prioridade >= 99 ? '—' : String(s.item.prioridade).padStart(2, '0')}</span>
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2">
                    <Link href={`${b}/itens/${s.item.id}`} className={`text-[15px] font-semibold hover:text-hl-primary ${comprado ? 'text-hl-on-surface-variant' : 'text-hl-on-surface'}`}>{s.item.item}</Link>
                    {s.item.codigo && <HCodigo>{s.item.codigo.split(' / ')[0]}</HCodigo>}
                    {s.item.qtd > 1 && <HChip>{s.item.qtd} un.</HChip>}
                  </p>
                  <p className="mt-0.5 text-xs text-hl-on-surface-variant truncate">{s.item.modelo}</p>
                  {aba === 'todas' && e && <p className="mt-0.5 text-[11.5px] font-medium text-hl-primary/80">Etapa {e.ordem} · {e.nome}</p>}
                </div>
                <div className="lg:hidden justify-self-end"><HStatus status={s.status} /></div>
                <div className="text-sm">
                  <p className={`text-[15px] font-semibold ${s.status === 'Comprar' ? 'text-hl-ok' : 'text-hl-on-surface'}`}>{fmtBRL(s.melhor?.preco_avista)}</p>
                  <p className="text-[11px] text-hl-on-surface-variant">{s.melhor ? `${s.melhor.loja} · ${fmtData(s.melhor.data).slice(0, 5)}` : 'sem coleta'}</p>
                </div>
                <div className="text-sm text-right lg:text-left">
                  <p className="text-[14px] text-hl-on-surface-variant">{fmtBRL(s.item.preco_alvo)}</p>
                  <p className="text-[11.5px] font-medium">{diferenca(s)}</p>
                </div>
                <div className="hidden lg:block">
                  <HStatus status={s.status} />
                  {comprado && s.dataCompra && <p className="mt-1 text-[11px] text-hl-on-surface-variant">em {fmtData(s.dataCompra)}</p>}
                </div>
                <div className="col-span-2 lg:col-span-1 flex items-center justify-end gap-1">
                  {comprado ? <span className="text-xs text-hl-on-surface-variant">No inventário</span> : <>
                    {/* ações em ícones do mesmo tamanho, sempre na mesma posição */}
                    <button type="button" onClick={() => setForm({ tipo: 'compra', item: s.item })} title="Comprei (registrar a compra)" aria-label="Comprei"
                      className="grid h-8 w-8 place-items-center rounded-lg bg-hl-primary text-white shadow-sm transition-colors hover:bg-hl-primary-hover active:scale-[0.97]"><span className="material-symbols-outlined text-[18px]">shopping_bag</span></button>
                    {s.melhor?.link
                      ? <a href={s.melhor.link} target="_blank" rel="noreferrer" title={`Abrir o anúncio (${s.melhor.loja})`} aria-label="Abrir o anúncio" className="grid h-8 w-8 place-items-center rounded-lg text-hl-on-surface-variant hover:bg-hl-surface-low hover:text-hl-primary"><span className="material-symbols-outlined text-[18px]">open_in_new</span></a>
                      : <span className="grid h-8 w-8 place-items-center text-hl-outline-variant" title="Sem anúncio coletado" aria-hidden><span className="material-symbols-outlined text-[18px]">link_off</span></span>}
                    {confirmar === `x-${s.item.id}`
                      ? <HBotao tamanho="sm" variante="perigo" onClick={() => { setConfirmar(null); acao(() => marcarPesquisa(s.item.id, false)); }}>Confirmar</HBotao>
                      : <button type="button" title="Tirar da pesquisa de preços" onClick={() => setConfirmar(`x-${s.item.id}`)} className="grid h-8 w-8 place-items-center rounded-lg text-hl-on-surface-variant hover:bg-hl-erro-container hover:text-hl-erro"><span className="material-symbols-outlined text-[18px]">delete</span></button>}
                  </>}
                </div>
              </li>
            );
          })}
          {ativos.length === 0 && <li className="px-5 py-8 text-center text-sm text-hl-on-surface-variant">{termo ? 'Nada com esse filtro.' : 'Nenhum item aqui.'}</li>}
        </ul>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-hl-outline-variant bg-hl-surface px-5 py-2.5 text-xs text-hl-on-surface-variant">
          <span className="flex items-center gap-1.5"><span className="material-symbols-outlined text-[16px]" aria-hidden>info</span>Verde: no alvo. Amarelo: até 15% acima. Vermelho: mais longe.</span>
          
        </div>
        {verFora && fora.length > 0 && (
          <ul className="border-t border-hl-outline-variant">
            {fora.map((s) => (
              <li key={s.item.id} className="flex items-center gap-3 border-b border-hl-outline-variant/70 px-5 py-2.5 last:border-b-0">
                <div className="min-w-0 flex-1"><p className="font-bold text-hl-on-surface-variant">{s.item.item}</p><p className="text-xs text-hl-on-surface-variant truncate">{s.item.modelo}</p></div>
                <HBotao tamanho="sm" variante="contornado" icone="undo" onClick={() => acao(() => marcarPesquisa(s.item.id, true))}>Voltar para a pesquisa</HBotao>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="mb-2 overflow-hidden rounded-[20px] border border-[#d9d3c7] bg-white shadow-sm">
        <div className="flex items-center justify-between gap-3 border-b border-[#d9d3c7] bg-[#fcfaf6]/60 px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="material-symbols-outlined text-lg text-[#2c4a8a]">receipt_long</span>
            <div>
              <h3 className="text-sm font-bold text-[#1d232b]">Registro de compras</h3>
              <p className="mt-0.5 text-xs text-[#5b6876]">O que já foi comprado no projeto. Editar abre o formulário; excluir pede um segundo clique.</p>
            </div>
          </div>
          <span className="rounded-full border border-[#d9d3c7] bg-[#f0eee4] px-3 py-1 text-xs font-semibold tabular-nums text-[#2c4a8a]">{dados.compras.length} {dados.compras.length === 1 ? 'registro' : 'registros'} · Total {fmtBRL(gasto)}</span>
        </div>
        {dados.compras.length === 0 ? <p className="px-5 py-5 text-sm text-[#5b6876]">Nenhuma compra ainda. Use o botão da sacola (Comprei) na lista acima.</p> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#d9d3c7] bg-[#fcfaf6]/30 text-[10px] font-semibold uppercase tracking-wider text-[#5b6876]">
                  <th className="w-28 px-4 py-2.5">Data</th><th className="px-4 py-2.5">Item adquirido</th><th className="px-4 py-2.5">Loja</th>
                  <th className="px-4 py-2.5">Valor pago</th><th className="px-4 py-2.5">Pagamento</th><th className="px-4 py-2.5 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#d9d3c7]/60">
                {dados.compras.map((c) => {
                  const it = dados.itens.find((i) => i.id === c.item_id);
                  const forma = (c.forma_pagamento || '').toLowerCase();
                  return (
                    <tr key={c.id} className="transition-colors hover:bg-[#fcfaf6]/40">
                      <td className="px-4 py-3 font-mono text-xs text-[#5b6876]">{fmtData(c.data)}</td>
                      <td className="px-4 py-3">
                        <div className="text-xs font-bold text-[#1d232b]">{c.item_nome}{c.qtd > 1 && <span className="font-normal text-[#5b6876]"> · {c.qtd} un.</span>}</div>
                        <div className="text-[11px] text-[#5b6876]">{it?.modelo || c.obs || ''}</div>
                      </td>
                      <td className="px-4 py-3">{c.loja ? <span className="font-medium text-[#1d232b]">{c.loja}</span>
                        : <span className="inline-flex items-center gap-1 rounded border border-[#c8553d]/20 bg-[#c8553d]/10 px-2 py-0.5 text-[10px] font-bold text-[#c8553d]"><span className="material-symbols-outlined text-[12px]">warning</span>falta loja</span>}</td>
                      <td className="px-4 py-3 font-bold tabular-nums text-[#1d232b]">{c.valor_pago == null
                        ? <span className="inline-flex items-center gap-1 rounded border border-[#c8553d]/20 bg-[#c8553d]/10 px-2 py-0.5 text-[10px] font-bold text-[#c8553d]"><span className="material-symbols-outlined text-[12px]">warning</span>falta valor</span>
                        : fmtBRL(c.valor_pago)}</td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#5b6876]">
                          <span className={`material-symbols-outlined text-xs ${forma.includes('pix') ? 'text-[#2c4a8a]' : ''}`}>{forma.includes('pix') ? 'qr_code_2' : forma.includes('boleto') ? 'receipt' : 'credit_card'}</span>
                          {c.forma_pagamento || '—'}{c.parcelas ? ` ${c.parcelas}x` : ''}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button type="button" className="text-xs font-medium text-[#2c4a8a] hover:underline" onClick={() => setForm({ tipo: 'compra', compra: c })}>Editar</button>
                          <span className="text-[#d9d3c7]">·</span>
                          {confirmar === c.id
                            ? <button type="button" className="text-xs font-bold text-[#c8553d]" onClick={() => { setConfirmar(null); acao(() => apagarCompra(c)); }}>Confirmar</button>
                            : <button type="button" className="text-xs font-medium text-[#5b6876] hover:text-[#c8553d]" onClick={() => setConfirmar(c.id)}>Excluir</button>}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="flex flex-col justify-between gap-3 px-1 pt-1 text-xs text-[#5b6876] sm:flex-row sm:items-center">
        {fora.length > 0 ? (
          <button type="button" onClick={() => setVerFora((v) => !v)} className="group inline-flex items-center gap-1.5 font-medium text-[#2c4a8a] hover:underline">
            <span>{verFora ? 'Esconder' : 'Ver'} fora da pesquisa ({fora.length})</span>
            <span className="material-symbols-outlined text-sm transition-transform group-hover:translate-x-0.5">{verFora ? 'expand_less' : 'arrow_forward'}</span>
          </button>
        ) : <span />}
        <div className="flex items-center gap-2">
          <span className={`h-2 w-2 rounded-full ${projeto.coleta_ativa ? 'animate-pulse bg-[#2f7d4f]' : 'bg-[#2c4a8a]'}`} />
          <span>{ultimaColeta ? `Última coleta em ${fmtData(ultimaColeta)}` : 'Ainda sem coleta'} · {projeto.coleta_ativa ? 'coleta automática do servidor' : 'pelo navegador do computador'}</span>
        </div>
      </div>
      {precoDe !== undefined && (
        <ModalPreco projetoId={projeto.id} itens={dados.itens} compradosIds={new Set(sit.filter((x) => x.status === 'Comprado').map((x) => x.item.id))}
          itemInicial={precoDe ?? undefined} onFim={async (salvou) => { setPrecoDe(undefined); if (salvou) await recarregar(); }} />
      )}
    </div>
  );
}
