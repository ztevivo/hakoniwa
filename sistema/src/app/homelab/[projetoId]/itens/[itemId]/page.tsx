'use client';

// Item (Stitch: docs/stitch-telas/homelab-redesign/html/item.html, copiado classe a classe).
// Cartão do item com a fita do número, aviso, ações; quatro números; gráfico do preço à vista por loja com
// período, legenda e resumo (menor preço, variação, tendência até o alvo); registro das coletas com filtro por
// loja; compras do item e a nota da coleta. Dados inventados do desenho (preços, lojas) não entram.

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useProjeto } from '@/components/homelab/ProjetoContext';
import { FormCompra, FormItem } from '@/components/homelab/Formularios';
import { ModalPreco } from '@/components/homelab/Cadastros';
import { marcarPesquisa } from '@/lib/supabase/homelab';
import type { Preco, StatusItem } from '@/types/homelab';
import { HVazio, fmtBRL, fmtData } from '@/components/homelab/ui';
import { RedeInstalacao } from '@/components/homelab/RedeInstalacao';
import { HistoricoColeta } from '@/components/homelab/HistoricoColeta';

const CORES = ['#1e293b', '#f97316', '#eab308', '#06b6d4', '#2c4a8a', '#b23a73', '#2f7d4f', '#6b4fb8', '#0f5c6e'];
const DIA = 86_400_000;

function ChipStatus({ status }: { status: StatusItem }) {
  if (status === 'Comprado') return <span className="inline-flex items-center gap-1 rounded-full bg-[#2c4a8a] px-3 py-1 text-xs font-semibold text-white"><span className="material-symbols-outlined text-[14px]">check</span>Comprado</span>;
  const tom = status === 'Comprar' ? 'text-[#2f7d4f] ring-[#2f7d4f]/40' : status === 'Perto' ? 'text-[#9c5700] ring-[#e09838]/40' : status === 'Aguardar' ? 'text-[#ad412b] ring-[#ad412b]/30' : 'text-[#65655c] ring-[#bbbaaf]/60';
  const ponto = status === 'Comprar' ? 'bg-[#2f7d4f]' : status === 'Perto' ? 'bg-[#d97706] animate-pulse' : status === 'Aguardar' ? 'bg-[#c8553d]' : 'bg-[#818177]';
  return <span className={`inline-flex items-center gap-1.5 rounded-full bg-[#f6f4ea] px-3 py-1 text-xs font-semibold ring-1 ${tom}`}><span className={`h-2 w-2 rounded-full ${ponto}`} />{status}</span>;
}

/** Tendência do melhor preço (mínimos quadrados, R$/dia) e dias até o alvo, se estiver caindo. */
function tendencia(serie: { t: number; v: number }[], alvo: number | null) {
  if (serie.length < 2) return null;
  const n = serie.length, mt = serie.reduce((a, p) => a + p.t, 0) / n, mv = serie.reduce((a, p) => a + p.v, 0) / n;
  const num = serie.reduce((a, p) => a + (p.t - mt) * (p.v - mv), 0), den = serie.reduce((a, p) => a + (p.t - mt) ** 2, 0);
  const porDia = den ? (num / den) * DIA : 0;
  const atual = serie[n - 1].v;
  if (alvo != null && atual <= alvo) return { porDia, texto: 'Já está no alvo' };
  if (alvo == null) return { porDia, texto: porDia < 0 ? 'Em queda' : 'Sem queda' };
  if (porDia >= -0.01) return { porDia, texto: 'Sem tendência de queda' };
  const dias = Math.ceil((atual - alvo) / -porDia);
  return { porDia, texto: dias > 180 ? 'Longe, pela tendência atual' : `Pela tendência, em ~${dias} dias` };
}

export default function DetalheItem() {
  const { itemId } = useParams<{ itemId: string }>();
  const { projeto, dados, sit, recarregar } = useProjeto();
  const [form, setForm] = useState<'item' | 'compra' | 'preco' | null>(null);
  const [periodo, setPeriodo] = useState<30 | 60 | 0>(0);
  const [lojaFiltro, setLojaFiltro] = useState<string | null>(null);
  const s = sit.find((x) => x.item.id === itemId);
  const precosItem = useMemo(() => (dados && s ? dados.precos.filter((p) => p.item_id === s.item.id && p.preco_avista != null) : []), [dados, s]);

  if (!projeto || !dados) return null;
  if (!s) return <div className="py-6"><HVazio icone="search_off" titulo="Item não encontrado" /></div>;
  const it = s.item;
  const b = `/homelab/${projeto.id}`;
  const etapa = dados.etapas.find((e) => e.id === it.etapa_id);
  const compras = dados.compras.filter((c) => c.item_id === it.id);
  const fim = async (salvou: boolean) => { setForm(null); if (salvou) await recarregar(); };
  const lojas = Array.from(new Set(precosItem.map((p) => p.loja)));
  const cor = (l: string) => CORES[lojas.indexOf(l) % CORES.length];

  // Período do gráfico (a partir da coleta mais recente).
  const ultimaData = precosItem.map((p) => p.data).sort().pop();
  const corte = periodo && ultimaData ? new Date(new Date(ultimaData).getTime() - periodo * DIA).toISOString().slice(0, 10) : '';
  const noPeriodo = precosItem.filter((p) => !corte || p.data >= corte);
  const datas = Array.from(new Set(noPeriodo.map((p) => p.data))).sort();
  const melhorPorData = datas.map((d) => ({ d, t: new Date(d).getTime(), v: Math.min(...noPeriodo.filter((p) => p.data === d).map((p) => p.preco_avista as number)) }));
  const menor = noPeriodo.reduce<Preco | null>((m, p) => (!m || (p.preco_avista as number) < (m.preco_avista as number) ? p : m), null);
  const variacao = melhorPorData.length > 1 ? ((melhorPorData[melhorPorData.length - 1].v - melhorPorData[0].v) / melhorPorData[0].v) * 100 : null;
  const tend = tendencia(melhorPorData, it.preco_alvo);
  const difAlvo = s.melhor?.preco_avista != null && it.preco_alvo != null ? s.melhor.preco_avista - it.preco_alvo : null;
  const linhas = [...precosItem].filter((p) => !lojaFiltro || p.loja === lojaFiltro).sort((a, c) => c.data.localeCompare(a.data) || (a.preco_avista as number) - (c.preco_avista as number));

  // Geometria do gráfico (mesma caixa do desenho: 760 × 260).
  const W = 760, H = 260, L = 64, R = 20, T = 20, B = 35;
  const vals = noPeriodo.map((p) => p.preco_avista as number).concat(it.preco_alvo != null ? [it.preco_alvo] : []);
  let vmin = vals.length ? Math.min(...vals) : 0, vmax = vals.length ? Math.max(...vals) : 1;
  if (vmin === vmax) { vmin *= 0.9; vmax *= 1.1; }
  const folga = (vmax - vmin) * 0.12; vmin -= folga; vmax += folga;
  const x = (d: string) => (datas.length <= 1 ? (L + W - R) / 2 : L + ((W - L - R) * datas.indexOf(d)) / (datas.length - 1));
  const y = (v: number) => T + (H - T - B) * (1 - (v - vmin) / (vmax - vmin));
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => vmin + (vmax - vmin) * f);
  const ultimoMelhor = melhorPorData[melhorPorData.length - 1];
  const pontoDestaque = ultimoMelhor ? noPeriodo.find((p) => p.data === ultimoMelhor.d && p.preco_avista === ultimoMelhor.v) : null;

  return (
    <main className="flex flex-1 flex-col gap-6 pb-12 pt-6">
      {/* 1. trilha */}
      <section className="flex min-h-[30px] flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <Link href={`${b}/compras`} className="flex items-center gap-1 font-medium text-[#5b6876] transition-colors hover:text-[#2c4a8a]">
            <span className="material-symbols-outlined text-[16px]">inventory_2</span>Compras e preços
          </Link>
          <span className="text-[#bbbaaf]">›</span>
          <span className="font-semibold text-[#2c4a8a]">{it.item}</span>
        </div>
        <div className="hidden items-center gap-2.5 md:flex">
          <span className="rounded border border-[#d9d3c7] bg-[#f0eee4] px-2 py-0.5 font-mono text-[11px] text-[#5b6876]">ETAPA {String(etapa?.ordem ?? 0).padStart(2, '0')} // ITEM {String(it.prioridade >= 99 ? 0 : it.prioridade).padStart(2, '0')}</span>
        </div>
      </section>

      {/* 2. cartão do item */}
      <article className="relative overflow-hidden rounded-[20px] border border-[#d9d3c7] bg-white p-6 shadow-sm sm:p-7">
        <div className="absolute -top-1 right-12 flex h-12 w-8 items-end justify-center rounded-b-sm bg-[#c8553d] pb-1 shadow-sm">
          <span className="font-hl-serif text-[10px] italic text-white">{String(it.prioridade >= 99 ? 0 : it.prioridade).padStart(2, '0')}</span>
        </div>
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-3xl space-y-3 pr-10">
            <div className="flex flex-wrap items-baseline gap-3">
              <h1 className="text-2xl font-extrabold tracking-tight text-[#1d232b] sm:text-3xl">{it.item}</h1>
              {it.modelo && <span className="font-hl-serif text-base italic text-[#5b6876]">{it.modelo}</span>}
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              {it.codigo && (
                <span className="flex items-center gap-1.5 rounded-md border border-[#d9d3c7] bg-[#f0eee4] px-2.5 py-1 font-mono text-xs font-semibold text-[#1d232b]">
                  <span className="material-symbols-outlined text-[14px] text-[#2c4a8a]">qr_code_2</span>Código para conferir: {it.codigo}
                </span>
              )}
              <ChipStatus status={s.status} />
              {etapa && <span className="rounded-full border border-[#d9d3c7] bg-[#f6f4ea] px-3 py-1 text-xs font-medium text-[#5b6876]">{etapa.nome}</span>}
              {!it.pesquisar && <span className="rounded-full border border-[#d9d3c7] bg-[#f6f4ea] px-3 py-1 text-xs font-medium text-[#5b6876]">Fora da pesquisa</span>}
            </div>
            {it.obs && (
              <div className="mt-4 flex items-start gap-3 rounded-xl border border-[#fed7aa] bg-[#fff7ed] p-3.5 text-[#1d232b] sm:p-4">
                <span className="material-symbols-outlined mt-0.5 shrink-0 text-[20px] text-[#ea580c]">error_outline</span>
                <div className="text-xs leading-relaxed"><strong className="font-semibold text-[#9a3412]">Confira:</strong> {it.obs}</div>
              </div>
            )}
          </div>
          <div className="flex shrink-0 flex-row items-stretch gap-2.5 pt-2 lg:flex-col lg:pt-0">
            {s.status !== 'Comprado' && (
              <button type="button" onClick={() => setForm('compra')} className="flex items-center justify-center gap-2 rounded-xl bg-[#2c4a8a] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition-colors hover:bg-[#395697] active:scale-[0.98]">
                <span className="material-symbols-outlined text-[18px]">check_circle</span>Comprei
              </button>
            )}
            {s.status !== 'Comprado' && (
              <button type="button" onClick={() => setForm('preco')} className="flex items-center justify-center gap-2 rounded-xl border border-[#d9d3c7] bg-white px-4 py-2.5 text-xs font-semibold text-[#ad412b] transition-colors hover:bg-[#f6f4ea] active:scale-[0.98]">
                <span className="material-symbols-outlined text-[18px]">sell</span>Registrar preço
              </button>
            )}
            <button type="button" onClick={() => setForm('item')} className="flex items-center justify-center gap-2 rounded-xl border border-[#d9d3c7] bg-white px-4 py-2.5 text-xs font-semibold text-[#1d232b] transition-colors hover:bg-[#f6f4ea] active:scale-[0.98]">
              <span className="material-symbols-outlined text-[18px] text-[#5b6876]">edit</span>Editar item
            </button>
            {s.status !== 'Comprado' && (
              <button type="button" onClick={async () => { await marcarPesquisa(it.id, !it.pesquisar); await recarregar(); }}
                className="flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium text-[#ad412b] transition-colors hover:bg-[#fff0ed]">
                <span className="material-symbols-outlined text-[16px]">{it.pesquisar ? 'visibility_off' : 'visibility'}</span>{it.pesquisar ? 'Tirar da pesquisa' : 'Voltar para a pesquisa'}
              </button>
            )}
          </div>
        </div>
        {form === 'preco' && <ModalPreco projetoId={projeto.id} itens={dados.itens} compradosIds={new Set(sit.filter((x) => x.status === 'Comprado').map((x) => x.item.id))} itemInicial={it} onFim={fim} />}
        {form && form !== 'preco' && <div className="mt-5 border-t border-[#d9d3c7]/60 pt-5">{form === 'item'
          ? <FormItem projetoId={projeto.id} etapas={dados.etapas} item={it} onFim={fim} />
          : <FormCompra projetoId={projeto.id} itens={dados.itens.filter((i) => !i.excluido_em)} itemInicial={it} onFim={fim} />}</div>}
      </article>

      {/* 3. quatro números */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative overflow-hidden rounded-[20px] border border-[#d9d3c7] bg-white p-4 sm:p-5">
          <div className="mb-2 flex items-center justify-between text-xs text-[#5b6876]"><span className="font-medium">Etapa do projeto</span><span className="material-symbols-outlined text-[18px] text-[#2c4a8a]">layers</span></div>
          <div className="mb-1 text-xl font-bold text-[#1d232b]">{etapa ? `${etapa.ordem}. ${etapa.nome}` : '—'}</div>
          <div className="flex items-center gap-1 text-[11px] text-[#5b6876]"><span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#2c4a8a]" /><span className="truncate">{etapa?.descricao || 'Sem descrição'}</span></div>
        </div>
        <div className="relative overflow-hidden rounded-[20px] border border-[#d9d3c7] bg-white p-4 sm:p-5">
          <div className="mb-2 flex items-center justify-between text-xs text-[#5b6876]"><span className="font-medium">Quantidade</span><span className="material-symbols-outlined text-[18px] text-[#2c4a8a]">tag</span></div>
          <div className="mb-1 text-xl font-bold tabular-nums text-[#1d232b]">{it.qtd} {it.qtd === 1 ? 'unidade' : 'unidades'}</div>
          <div className="flex items-center gap-1 text-[11px] text-[#5b6876]"><span className="h-1.5 w-1.5 rounded-full bg-[#818177]" />{s.comprados} {s.comprados === 1 ? 'comprado' : 'comprados'} · {Math.max(0, it.qtd - s.comprados)} {it.qtd - s.comprados === 1 ? 'restante' : 'restantes'}</div>
        </div>
        <div className="relative overflow-hidden rounded-[20px] border border-[#d9d3c7] bg-white p-4 sm:p-5">
          <div className="mb-2 flex items-center justify-between text-xs text-[#5b6876]"><span className="font-medium">Preço-alvo</span><span className="hl-hanko rounded px-1 text-[9px] font-bold leading-none">定価</span></div>
          <div className="mb-1 text-2xl font-extrabold tabular-nums text-[#ad412b]">{fmtBRL(it.preco_alvo)}</div>
          <div className="flex items-center gap-1 text-[11px] text-[#5b6876]"><span className="material-symbols-outlined text-[13px] text-[#ad412b]">tune</span>“Perto” vai até 15% acima do alvo</div>
        </div>
        <div className="relative overflow-hidden rounded-[20px] border-2 border-[#2c4a8a]/30 bg-gradient-to-br from-white to-[#f6f7fb] p-4 sm:p-5">
          <div className="mb-2 flex items-center justify-between text-xs"><span className="font-semibold text-[#2c4a8a]">{s.status === 'Comprado' ? 'Última coleta' : 'Melhor hoje'}</span>
            {s.melhor && <span className="rounded px-2 py-0.5 font-mono text-[10px] font-bold" style={{ background: `${cor(s.melhor.loja)}1a`, color: cor(s.melhor.loja) }}>{s.melhor.loja}</span>}
          </div>
          <div className="mb-1 text-2xl font-extrabold tabular-nums text-[#1d232b]">{fmtBRL(s.melhor?.preco_avista)}</div>
          <div className="flex items-center gap-1 text-[11px] tabular-nums text-[#5b6876]">
            {difAlvo == null ? 'sem coleta' : difAlvo <= 0 ? <><span className="font-medium text-[#2f7d4f]">{fmtBRL(-difAlvo)} abaixo do alvo</span> (à vista)</> : <><span className="font-medium text-[#b45309]">+{fmtBRL(difAlvo)} do alvo</span> (à vista)</>}
          </div>
        </div>
      </section>

      {/* 3b. rede e instalação (Stitch nov10) */}
      <RedeInstalacao item={it} itens={dados.itens} projeto={projeto} aoSalvar={recarregar} />

      {/* 4. gráfico */}
      <section className="hl-pautado rounded-[20px] border border-[#d9d3c7] bg-white p-6 shadow-sm sm:p-7">
        <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-[#1d232b] sm:text-xl">Preço à vista por loja</h2>
              <span className="rounded bg-[#f6f4ea] px-2 py-0.5 font-mono text-xs text-[#5b6876]">{datas.length} {datas.length === 1 ? 'coleta' : 'coletas'}</span>
              <a href={`/homelab/${projeto.id}/datas?item=${it.id}`} className="inline-flex items-center gap-1 rounded-lg border border-[#d9d3c7] px-2 py-0.5 text-xs font-medium text-[#c8553d] hover:bg-[#fdf2f0]"><span className="material-symbols-outlined text-[14px]" aria-hidden>event</span>Datas comerciais</a>
            </div>
            <p className="mt-0.5 text-xs text-[#5b6876]">
              {datas.length ? `Histórico de ${datas.length} ${datas.length === 1 ? 'coleta' : 'coletas'} entre ${fmtData(datas[0]).slice(0, 5)} e ${fmtData(datas[datas.length - 1]).slice(0, 5)}` : 'Nenhuma coleta no período'}
              {s.status === 'Comprado' ? ' · comprado: o preço não é mais coletado' : ''}
            </p>
          </div>
          <div className="flex items-center gap-1.5 self-start rounded-xl border border-[#d9d3c7] bg-[#f0eee4] p-1 md:self-auto">
            {([[30, 'Últimos 30 dias'], [60, '60 dias'], [0, 'Tudo']] as const).map(([v, r]) => (
              <button key={v} type="button" onClick={() => setPeriodo(v)} className={`rounded-lg px-3 py-1 text-xs transition-colors ${periodo === v ? 'bg-white font-semibold text-[#2c4a8a] shadow-sm' : 'font-medium text-[#5b6876] hover:text-[#1d232b]'}`}>{r}</button>
            ))}
          </div>
        </div>
        <div className="mb-5 flex flex-wrap items-center gap-3 text-xs sm:gap-4">
          {lojas.map((l) => <div key={l} className="flex items-center gap-1.5 font-medium text-[#1d232b]"><span className="h-3 w-3 rounded-full" style={{ background: cor(l) }} />{l}</div>)}
          {it.preco_alvo != null && (
            <div className="ml-auto flex items-center gap-2">
              <span className="h-0.5 w-5 border-t-2 border-dashed border-[#ad412b]" />
              <span className="hl-hanko rounded bg-white px-1.5 py-0.5 text-[10px] font-bold">Alvo: {fmtBRL(it.preco_alvo)}</span>
            </div>
          )}
        </div>
        <div className="relative h-72 w-full rounded-xl border border-[#d9d3c7] bg-white/80 p-2 sm:h-80">
          {noPeriodo.length === 0 ? <div className="grid h-full place-items-center text-sm text-[#5b6876]">Sem preços coletados neste período.</div> : (
            <svg className="h-full w-full overflow-visible" preserveAspectRatio="none" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Preço à vista por loja">
              <defs><linearGradient id="alvoBrilho" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#ad412b" stopOpacity="0.12" /><stop offset="100%" stopColor="#ad412b" stopOpacity="0" /></linearGradient></defs>
              {ticks.map((t, i) => (
                <g key={i}>
                  <line stroke="#eae8dd" strokeWidth="1" x1={L} x2={W - R} y1={y(t)} y2={y(t)} vectorEffect="non-scaling-stroke" />
                  <text x={8} y={y(t) + 4} fill="#818177" fontFamily="JetBrains Mono, Menlo, monospace" fontSize="10">{fmtBRL(t).replace(/,\d\d$/, '')}</text>
                </g>
              ))}
              {it.preco_alvo != null && (
                <g>
                  <rect fill="url(#alvoBrilho)" x={L} y={y(it.preco_alvo)} width={W - L - R} height={Math.max(0, H - B - y(it.preco_alvo))} />
                  <line stroke="#ad412b" strokeDasharray="6 4" strokeWidth="1.8" x1={L} x2={W - R} y1={y(it.preco_alvo)} y2={y(it.preco_alvo)} vectorEffect="non-scaling-stroke" />
                </g>
              )}
              {datas.map((d) => <line key={d} stroke="#f0eee4" strokeDasharray="2 3" strokeWidth="1" x1={x(d)} x2={x(d)} y1={T} y2={H - B} vectorEffect="non-scaling-stroke" />)}
              {lojas.map((l) => {
                const pts = noPeriodo.filter((p) => p.loja === l).sort((a, c) => a.data.localeCompare(c.data));
                return (
                  <g key={l}>
                    {pts.length > 1 && <polyline fill="none" points={pts.map((p) => `${x(p.data)},${y(p.preco_avista as number)}`).join(' ')} stroke={cor(l)} strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />}
                    {pts.map((p) => <circle key={p.id} cx={x(p.data)} cy={y(p.preco_avista as number)} r={pontoDestaque?.id === p.id ? 6 : 3.5} fill={cor(l)} stroke="#fff" strokeWidth={pontoDestaque?.id === p.id ? 2 : 1.5}><title>{`${l} · ${fmtData(p.data)} · ${fmtBRL(p.preco_avista)}`}</title></circle>)}
                  </g>
                );
              })}
              {pontoDestaque && (() => {
                const px = x(pontoDestaque.data), py = y(pontoDestaque.preco_avista as number);
                const tx = Math.min(W - R - 116, Math.max(L, px - 120)), ty = py + 12 > H - B - 36 ? py - 48 : py + 12;
                return (
                  <g transform={`translate(${tx}, ${ty})`}>
                    <rect fill="#1e232b" height="34" opacity="0.95" rx="6" width="116" />
                    <text fill="#fff" fontFamily="Plus Jakarta Sans, sans-serif" fontSize="9" fontWeight="600" x="8" y="15">{pontoDestaque.loja} · {fmtData(pontoDestaque.data).slice(0, 5)}</text>
                    <text fill={cor(pontoDestaque.loja) === '#1e293b' || cor(pontoDestaque.loja) === '#2c4a8a' ? '#9bb7ff' : cor(pontoDestaque.loja)} fontFamily="JetBrains Mono, Menlo, monospace" fontSize="10" fontWeight="bold" x="8" y="27">{fmtBRL(pontoDestaque.preco_avista)}</text>
                  </g>
                );
              })()}
              {datas.map((d, i) => <text key={d} x={x(d) - 14} y={H - 14} fill="#5b6876" fontFamily="JetBrains Mono, Menlo, monospace" fontSize="10" fontWeight={i === datas.length - 1 ? 'bold' : undefined}>{fmtData(d).slice(0, 5)}</text>)}
            </svg>
          )}
        </div>
        <div className="mt-4 grid grid-cols-1 gap-3 border-t border-[#d9d3c7]/60 pt-5 text-xs sm:grid-cols-3">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px] text-[#2f7d4f]">trending_down</span>
            <div><span className="block text-[10px] text-[#5b6876]">Menor preço registrado</span><strong className="font-mono font-semibold text-[#1d232b]">{menor ? `${fmtBRL(menor.preco_avista)} (${menor.loja})` : '—'}</strong></div>
          </div>
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px] text-[#2c4a8a]">percent</span>
            <div><span className="block text-[10px] text-[#5b6876]">Variação no período</span><strong className="font-mono font-semibold text-[#1d232b]">{variacao == null ? '—' : `${variacao > 0 ? '+' : ''}${variacao.toFixed(2).replace('.', ',')}% desde a 1ª coleta`}</strong></div>
          </div>
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px] text-[#ad412b]">event_available</span>
            <div><span className="block text-[10px] text-[#5b6876]">Previsão para atingir o alvo</span><strong className="font-medium text-[#1d232b]">{tend?.texto ?? 'Poucas coletas para prever'}</strong></div>
          </div>
        </div>
      </section>

      {/* 5 e 6. registro das coletas + compras */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <section className="flex flex-col rounded-[20px] border border-[#d9d3c7] bg-white p-6 shadow-sm lg:col-span-8">
          <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-bold text-[#1d232b]">Registro das coletas</h2>
              <p className="text-xs text-[#5b6876]">{precosItem.length} {precosItem.length === 1 ? 'preço registrado' : 'preços registrados'}{it.coleta_obs ? ` · ${it.coleta_obs}` : ''}</p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <button type="button" onClick={() => setLojaFiltro(null)} className={`rounded-md border px-2.5 py-1 ${lojaFiltro == null ? 'border-[#d9d3c7] bg-[#f0eee4] font-semibold text-[#2c4a8a]' : 'border-[#d9d3c7]/60 bg-white text-[#5b6876] hover:text-[#1d232b]'}`}>Todas ({precosItem.length})</button>
              {lojas.map((l) => (
                <button key={l} type="button" onClick={() => setLojaFiltro(l)} className={`rounded-md border px-2.5 py-1 ${lojaFiltro === l ? 'border-[#d9d3c7] bg-[#f0eee4] font-semibold text-[#2c4a8a]' : 'border-[#d9d3c7]/60 bg-white text-[#5b6876] hover:text-[#1d232b]'}`}>{l}</button>
              ))}
            </div>
          </div>
          {linhas.length === 0 ? <p className="py-6 text-center text-sm text-[#5b6876]">Nenhum anúncio do modelo exato registrado.</p> : (
            <div className="-mx-6 overflow-x-auto sm:mx-0">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#d9d3c7] bg-[#fcf9f0] text-[11px] font-semibold text-[#5b6876]">
                    <th className="px-4 py-2.5 font-mono">Data</th><th className="px-4 py-2.5">Loja</th><th className="px-4 py-2.5">À vista</th>
                    <th className="px-4 py-2.5">Parcelado</th><th className="hidden px-4 py-2.5 md:table-cell">Vendedor</th><th className="px-4 py-2.5 text-right">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#d9d3c7]/50">
                  {linhas.map((p, i) => (
                    <tr key={p.id} className={`transition-colors hover:bg-[#fcf9f0] ${p.id === menor?.id ? 'bg-[#fffdfa]' : i % 2 ? 'bg-[#fcfbf7]' : ''}`}>
                      <td className="px-4 py-3 font-mono tabular-nums text-[#5b6876]">{fmtData(p.data)}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5 font-medium text-[#1d232b]">
                          <span>{p.loja}</span>
                          {p.origem && p.origem !== 'manual' && <span className="rounded bg-[#f0eee4] px-1.5 font-mono text-[9px] text-[#5b6876]" title={p.codigo_conferido || undefined}>{p.origem === 'automatico' ? 'auto' : p.origem}</span>}
                        </div>
                      </td>
                      <td className={`px-4 py-3 font-mono tabular-nums ${p.id === menor?.id ? 'font-bold text-[#2c4a8a]' : 'text-[#1d232b]'}`}>
                        {fmtBRL(p.preco_avista)} {p.forma_avista && <span className="text-[10px] font-normal text-[#5b6876]">({p.forma_avista})</span>}
                      </td>
                      <td className="px-4 py-3 font-mono tabular-nums text-[#5b6876]">{p.parcelas ? `${p.parcelas}x ${fmtBRL(p.valor_parcela)}` : '—'}{p.juros ? ` · ${p.juros}` : ''}</td>
                      <td className="hidden px-4 py-3 text-[#5b6876] md:table-cell">{p.vendedor || '—'}</td>
                      <td className="px-4 py-3 text-right">
                        {p.link ? <a href={p.link} target="_blank" rel="noreferrer" title={`Abrir anúncio (${p.loja})`} className="inline-flex items-center justify-center rounded-lg p-1.5 text-[#5b6876] transition-colors hover:bg-[#f6f4ea] hover:text-[#2c4a8a]"><span className="material-symbols-outlined text-[18px]">open_in_new</span></a> : <span className="text-[#bbbaaf]">—</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <aside className="flex flex-col justify-between rounded-[20px] border border-[#d9d3c7] bg-white p-6 shadow-sm lg:col-span-4">
          <div>
            <div className="mb-5 flex items-center justify-between border-b border-[#d9d3c7]/60 pb-3">
              <h3 className="flex items-center gap-2 text-base font-bold text-[#1d232b]"><span className="material-symbols-outlined text-[20px] text-[#2c4a8a]">shopping_bag</span>Compras deste item</h3>
              <span className="hl-hanko rounded px-1.5 text-[9px] font-bold">購買</span>
            </div>
            {compras.length === 0 ? (
              <div className="flex flex-col items-center px-4 py-8 text-center">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-[#d9d3c7] bg-[#f6f4ea]"><span className="material-symbols-outlined text-[32px] text-[#5b6876]">receipt_long</span></div>
                <h4 className="mb-1 text-sm font-semibold text-[#1d232b]">Nenhuma compra registrada ainda</h4>
                <p className="mb-5 max-w-xs text-xs leading-relaxed text-[#5b6876]">Clique em <strong className="font-semibold text-[#2c4a8a]">“Comprei”</strong> no topo da página quando fizer o pedido, para guardar a data e o valor pago.</p>
                <button type="button" onClick={() => setForm('compra')} className="inline-flex items-center gap-2 rounded-xl border border-[#d9d3c7] bg-[#f0eee4] px-4 py-2 text-xs font-semibold text-[#2c4a8a] transition-colors hover:bg-[#f6f4ea]">
                  <span className="material-symbols-outlined text-[16px]">add_circle</span>Registrar manualmente
                </button>
              </div>
            ) : (
              <ul className="space-y-2.5">
                {compras.map((c) => (
                  <li key={c.id} className="rounded-xl border border-[#d9d3c7] bg-[#fcf9f0] px-3.5 py-3 text-xs">
                    <div className="flex items-center justify-between"><span className="font-mono text-[#5b6876]">{fmtData(c.data)}</span><span className="font-mono text-sm font-bold text-[#1d232b]">{fmtBRL(c.valor_pago)}</span></div>
                    <div className="mt-1 flex items-center justify-between text-[#5b6876]"><span>{c.loja || 'loja a preencher'}{c.qtd > 1 ? ` · ${c.qtd} un.` : ''}</span><span>{c.forma_pagamento || ''}{c.parcelas ? ` · ${c.parcelas}x` : ''}</span></div>
                  </li>
                ))}
              </ul>
            )}
          </div>
          {(it.coleta_obs || it.coletado_em) && (
            <div className="mt-6 rounded-xl border border-[#d9d3c7] bg-[#fcf9f0] p-3.5">
              <div className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-[#1d232b]"><span className="material-symbols-outlined text-[16px] text-[#ad412b]">tune</span>Nota da coleta</div>
              <p className="font-hl-serif text-[11px] italic leading-relaxed text-[#5b6876]">“{it.coleta_obs || 'Coletado'}”{it.coletado_em ? ` — ${fmtData(it.coletado_em)}` : ''}</p>
            </div>
          )}
          <HistoricoColeta itemId={it.id} />
        </aside>
      </div>
    </main>
  );
}
