'use client';

// Página pública da proposta (/p/proposta/<token>, sem login), desenho do Stitch "Proposta para o cliente
// (página pública)", 11/11/2026. O cliente vê o que vai ser feito, o investimento (recomendado ou econômico),
// escolhe onde comprar (uma loja só ou o melhor preço por item), compra pelos links com o código de rastreio
// do prestador e marca o que já comprou. Ajustes ao desenho para não inventar dados: sem nome, contato,
// WhatsApp, registro e hash do prestador, sem normas técnicas, sem prazos de frete e sem "versão homologada".

import { useEffect, useMemo, useState } from 'react';
import { cn } from '@/lib/utils';
import { carregarPropostaPublica, linkComRastreio, marcarCompradoPublico, type LojaPublica, type ProdutoPublico, type PropostaPublica as Dados } from '@/lib/supabase/homelab-catalogo';
import type { Loja, StatusProposta } from '@/types/homelab';
import { ICONE_MUNDO, NOME_LOJA, reais } from '@/components/homelab/catalogo/comum';

type Estrategia = Loja | 'melhor';
type Necessidade = Dados['necessidades'][number];
const STATUS: Record<StatusProposta, string> = { rascunho: 'Rascunho', enviado: 'Enviada para análise', aprovado: 'Aprovada p/ execução', em_compra: 'Em compra', concluido: 'Concluída' };
const ICONE_LOJA: Record<Loja, string> = { amazon: 'shopping_bag', mercadolivre: 'storefront', aliexpress: 'flight_takeoff', outra: 'store' };
const dataLonga = (iso: string | null) => (iso ? new Date(iso.length === 10 ? `${iso}T12:00:00` : iso).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' }) : '—');
const dataCurta = (iso: string) => iso.slice(0, 10).split('-').reverse().join('/');

export interface ServicosPublica { carregar: (t: string) => Promise<Dados | null>; marcar: (t: string, id: string, c: boolean) => Promise<boolean> }
const servicosReais: ServicosPublica = { carregar: carregarPropostaPublica, marcar: marcarCompradoPublico };

/** Loja escolhida para a necessidade: a da estratégia (se tiver preço) ou a de menor média. */
function lojaPara(p: ProdutoPublico | null, e: Estrategia): LojaPublica | null {
  if (!p) return null;
  const comPreco = p.lojas.filter((l) => l.media != null);
  if (e !== 'melhor') return p.lojas.find((l) => l.loja === e && l.media != null) ?? null;
  return comPreco.sort((a, b) => a.media! - b.media!)[0] ?? p.lojas.find((l) => l.link) ?? null;
}

export function PropostaPublica({ token, servicos = servicosReais }: { token: string; servicos?: ServicosPublica }) {
  const [d, setD] = useState<Dados | null | undefined>(undefined);
  const [erro, setErro] = useState<string | null>(null);
  const [faixa, setFaixa] = useState<'recomendado' | 'economico'>('recomendado');
  const [estrategia, setEstrategia] = useState<Estrategia>('melhor');
  const [aviso, setAviso] = useState<string | null>(null);

  useEffect(() => {
    servicos.carregar(token).then((x) => {
      setD(x);
      if (x && typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('imprimir') === '1') setTimeout(() => window.print(), 600);
    }).catch((e) => setErro(e instanceof Error ? e.message : 'Não deu para abrir a proposta.'));
  }, [token, servicos]);
  useEffect(() => { if (!aviso) return; const t = setTimeout(() => setAviso(null), 3000); return () => clearTimeout(t); }, [aviso]);

  const prod = (n: Necessidade) => (faixa === 'economico' ? n.economico ?? n.recomendado : n.recomendado);
  const calc = useMemo(() => {
    if (!d) return null;
    const total = (e: Estrategia) => {
      let soma = 0, disp = 0;
      for (const n of d.necessidades) { const l = lojaPara(prod(n), e); if (l?.media != null) { soma += l.media * n.qtd; disp++; } }
      return { soma: Math.round(soma * 100) / 100, disp };
    };
    const mo = d.mao_obra.reduce((s, m) => s + (m.total ?? 0), 0);
    const lojasPresentes = Array.from(new Set(d.necessidades.flatMap((n) => (prod(n)?.lojas ?? []).filter((l) => l.media != null).map((l) => l.loja))));
    const ultima = d.necessidades.flatMap((n) => (prod(n)?.lojas ?? []).map((l) => l.ultima).filter(Boolean) as string[]).sort().pop() ?? null;
    return { total, mo, lojasPresentes, ultima };
  }, [d, faixa]); // eslint-disable-line react-hooks/exhaustive-deps

  if (erro) return <Vazio titulo="Não deu para abrir a proposta" texto={erro} />;
  if (d === undefined) return <div className="min-h-screen grid place-items-center text-sm text-hl-on-surface-variant">Abrindo a proposta…</div>;
  if (d === null || !calc) return <Vazio titulo="Proposta não encontrada" texto="O link pode ter sido trocado pelo prestador. Peça o link novo." />;

  const eq = calc.total(estrategia);
  const totalGeral = Math.round((eq.soma + calc.mo) * 100) / 100;
  const n = d.necessidades.length;
  const comprados = d.necessidades.filter((x) => x.comprado).length;
  const porComodo = new Map<string, Necessidade[]>();
  for (const x of d.necessidades) { const k = x.comodo || 'Sem cômodo definido'; porComodo.set(k, [...(porComodo.get(k) || []), x]); }
  const porMundo = new Map<string, string[]>();
  for (const x of d.necessidades) if (x.mundo) porMundo.set(x.mundo, Array.from(new Set([...(porMundo.get(x.mundo) || []), x.descricao || ''])).filter(Boolean));
  const mundos = Array.from(new Set([...(d.projeto.mundos || []), ...Array.from(porMundo.keys())]));
  const nomeEstr = (e: Estrategia) => (e === 'melhor' ? 'Montar do meu jeito' : e === 'outra' ? 'Outras lojas' : `Tudo ${e === 'amazon' ? 'na' : 'no'} ${NOME_LOJA[e]}`);
  const opcoes: Estrategia[] = [...(['amazon', 'mercadolivre', 'aliexpress'] as Loja[]).filter((l) => calc.lojasPresentes.includes(l)), 'melhor'];

  const marcar = async (x: Necessidade) => {
    const novo = !x.comprado;
    setD({ ...d, necessidades: d.necessidades.map((y) => (y.id === x.id ? { ...y, comprado: novo } : y)) });
    try { const ok = await servicos.marcar(token, x.id, novo); if (!ok) throw new Error('Não deu para marcar.'); }
    catch (e) { setD({ ...d }); setAviso(e instanceof Error ? e.message : 'Não deu para marcar.'); }
  };
  const compartilhar = async () => {
    const url = window.location.href.split('?')[0];
    try { if (navigator.share) await navigator.share({ title: d.projeto.nome, url }); else { await navigator.clipboard.writeText(url); setAviso('Link copiado.'); } } catch { /* cancelado */ }
  };

  return (
    <div className="min-h-screen bg-hl-surface text-hl-on-surface pb-24 lg:pb-10 print:pb-0 print:bg-white">
      {aviso && <div role="status" className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 rounded-xl bg-hl-on-surface px-4 py-2 text-xs text-white shadow-lg print:hidden">{aviso}</div>}
      {/* topo */}
      <header className="border-b border-hl-outline-variant bg-hl-card/80 backdrop-blur print:static">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md border-2 border-hl-shu text-[10px] font-bold leading-none text-hl-shu" aria-hidden>箱<br />庭</span>
            <div className="min-w-0">
              <div className="text-sm font-bold uppercase tracking-wide text-hl-on-surface truncate">Homelab Hakoniwa</div>
              <div className="text-[11px] text-hl-on-surface-variant truncate">Proposta técnica de arquitetura & orçamento</div>
            </div>
          </div>
          <div className="flex items-center gap-2 print:hidden">
            <button type="button" onClick={() => window.print()} className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-hl-outline-variant bg-hl-card px-3 py-1.5 text-xs"><span className="material-symbols-outlined text-base" aria-hidden>print</span>Imprimir</button>
            <button type="button" onClick={compartilhar} className="inline-flex items-center gap-1.5 rounded-xl border border-hl-outline-variant bg-hl-card px-3 py-1.5 text-xs"><span className="material-symbols-outlined text-base" aria-hidden>share</span><span className="hidden sm:inline">Compartilhar link</span></button>
            <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 rounded-xl bg-hl-primary px-3 py-1.5 text-xs font-semibold text-white"><span className="material-symbols-outlined text-base" aria-hidden>picture_as_pdf</span>Baixar PDF</button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1200px] px-4 py-6 space-y-6">
        {/* abertura */}
        <section className="relative rounded-[20px] border border-hl-outline-variant bg-hl-card p-5 sm:p-7 shadow-sm flex flex-col lg:flex-row lg:items-start justify-between gap-5">
          <div className="absolute -top-px right-6 h-8 w-4 rounded-b-sm bg-hl-shu print:hidden" aria-hidden />
          <div className="space-y-3 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-hl-ok/30 bg-hl-ok-container px-2.5 py-0.5 text-[11px] text-hl-ok"><span className="material-symbols-outlined text-sm" aria-hidden>bookmark</span>Documento de leitura aberta</span>
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">{d.projeto.nome}</h1>
            <p className="text-sm text-hl-on-surface-variant">Projeto personalizado{d.projeto.cliente ? <> para <strong className="text-hl-on-surface">{d.projeto.cliente}</strong></> : ''}{d.projeto.objetivo ? <>: <em className="font-serif">{d.projeto.objetivo}</em></> : '.'}</p>
          </div>
          <dl className="rounded-xl border border-hl-outline-variant bg-hl-surface-low p-4 text-xs space-y-1.5 min-w-[240px]">
            <div className="flex justify-between gap-4"><dt className="text-hl-on-surface-variant">Data da proposta:</dt><dd className="font-semibold">{dataLonga(d.projeto.data)}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-hl-on-surface-variant">Situação:</dt><dd className={cn('font-semibold', d.projeto.status === 'aprovado' || d.projeto.status === 'concluido' ? 'text-hl-ok' : 'text-hl-on-surface')}>{STATUS[d.projeto.status]}</dd></div>
            {calc.ultima && <div className="pt-1.5 border-t border-hl-outline-variant/60 text-[10px] text-hl-on-surface-variant">Preços estimados com coletas até {dataCurta(calc.ultima)}.</div>}
          </dl>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-6">
            {/* 1 */}
            <Secao n={1} titulo="O que vamos fazer">
              {d.projeto.objetivo && <p className="rounded-xl border border-hl-outline-variant/70 bg-hl-surface-low p-4 text-sm">{d.projeto.objetivo}</p>}
              {mundos.length > 0 && (
                <div className="space-y-2">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-hl-on-surface-variant">Mundos envolvidos no projeto</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {mundos.map((m) => (
                      <div key={m} className="flex gap-3 rounded-xl border border-hl-outline-variant p-3">
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-hl-primary-container/40 text-hl-primary"><span className="material-symbols-outlined text-lg" aria-hidden>{ICONE_MUNDO[m] || 'category'}</span></span>
                        <div className="min-w-0"><div className="text-sm font-semibold">Mundo {m}</div><p className="text-[11px] text-hl-on-surface-variant">{(porMundo.get(m) || []).join(', ') || '—'}</p></div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {(d.projeto.comodos || []).length > 0 && (
                <div className="space-y-2">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-hl-on-surface-variant">Cômodos mapeados</div>
                  <div className="flex flex-wrap gap-2">{(d.projeto.comodos || []).map((c) => <span key={c} className="rounded-full border border-hl-outline-variant bg-hl-surface-low px-3 py-1 text-xs">{c}</span>)}</div>
                </div>
              )}
            </Secao>

            {/* 2 */}
            <Secao n={2} titulo="Investimento previsto" acao={
              <div className="inline-flex rounded-xl border border-hl-outline-variant bg-hl-surface-low p-1 text-[11px] print:hidden" role="radiogroup" aria-label="Opção de equipamentos">
                {(['recomendado', 'economico'] as const).map((f) => (
                  <button key={f} type="button" role="radio" aria-checked={faixa === f} onClick={() => setFaixa(f)} className={cn('rounded-lg px-3 py-1', faixa === f ? 'bg-hl-card font-semibold text-hl-shu shadow-sm' : 'text-hl-on-surface-variant')}>{f === 'recomendado' ? 'Opção recomendada' : 'Opção econômica'}</button>
                ))}
              </div>}>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Destaque rot="Equipamentos (estimativa)" v={reais(eq.soma)} sub={`${eq.disp} de ${n} ${n === 1 ? 'item com preço' : 'itens com preço'}`} />
                <Destaque rot="Mão de obra especializada" v={reais(calc.mo)} sub={d.mao_obra.length ? `${d.mao_obra.length} ${d.mao_obra.length === 1 ? 'serviço' : 'serviços'}` : 'sem serviços'} />
                <Destaque rot="Total do investimento" v={reais(totalGeral)} sub={nomeEstr(estrategia)} forte />
              </div>
              <p className="flex gap-2 rounded-xl border border-hl-outline-variant/60 bg-hl-surface-low p-3 text-[11px] text-hl-on-surface-variant"><span className="material-symbols-outlined text-base" aria-hidden>info</span><span><strong>Equipamentos:</strong> média dos preços coletados nas lojas nos últimos 90 dias; o valor final depende da loja e do dia da compra. Você pode comprar nos links sugeridos ou aproveitar ofertas que já tenha.</span></p>
            </Secao>

            {/* 3 */}
            <Secao n={3} titulo="Como você quer comprar?" sub="Escolha a estratégia que funciona melhor para você.">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 print:hidden" role="radiogroup" aria-label="Onde comprar">
                {opcoes.map((e) => {
                  const t = calc.total(e);
                  const on = estrategia === e;
                  return (
                    <button key={e} type="button" role="radio" aria-checked={on} onClick={() => setEstrategia(e)}
                      className={cn('rounded-xl border p-3 text-left transition-colors', on ? 'border-hl-primary ring-2 ring-hl-primary/20 bg-hl-primary-container/15' : 'border-hl-outline-variant hover:border-hl-primary')}>
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-1.5 text-sm font-semibold"><span className="material-symbols-outlined text-base text-hl-primary" aria-hidden>{e === 'melhor' ? 'tune' : ICONE_LOJA[e]}</span>{nomeEstr(e)}</span>
                        <span className={cn('rounded px-1.5 py-0.5 text-[10px] font-mono', e === 'melhor' ? 'bg-hl-shu-container text-hl-shu' : t.disp === n ? 'bg-hl-ok text-white' : 'bg-hl-surface-high text-hl-on-surface-variant')}>{e === 'melhor' ? 'Melhor preço misto' : `${t.disp} de ${n} disponíveis`}</span>
                      </div>
                      <div className="mt-2 flex justify-between text-xs"><span className="text-hl-on-surface-variant">{e === 'melhor' ? 'Estimativa otimizada:' : 'Estimativa total:'}</span><strong className="font-mono">{reais(t.soma)}</strong></div>
                      <div className="text-[10px] text-hl-on-surface-variant">{e === 'melhor' ? 'Cada item na loja mais barata' : t.disp < n ? `${n - t.disp} sem preço nesta loja (fora da soma)` : 'Todos os itens nesta loja'}</div>
                    </button>
                  );
                })}
              </div>
              <p className="flex gap-2 rounded-xl border border-hl-shu/30 bg-hl-shu-container/30 p-3 text-[11px] text-hl-on-surface"><span className="material-symbols-outlined text-base text-hl-shu" aria-hidden>handshake</span><span><strong>Aviso de transparência:</strong> os botões de compra usam links de associado. O prestador pode receber uma pequena comissão da loja, sem custo adicional para você.</span></p>
            </Secao>

            {/* 4 */}
            <Secao n={4} titulo="Lista detalhada de equipamentos" acao={<span className="text-[11px] text-hl-on-surface-variant">Marque o que já comprou</span>}>
              {n === 0 && <p className="text-xs text-hl-on-surface-variant">Nenhum equipamento na proposta.</p>}
              {Array.from(porComodo.entries()).map(([comodo, ns]) => (
                <div key={comodo} className="space-y-2.5">
                  <div className="flex items-center justify-between rounded-lg bg-hl-surface-low px-3 py-1.5 text-[11px]"><span className="font-semibold uppercase tracking-wide">{comodo}</span><span className="text-hl-on-surface-variant">{ns.length} {ns.length === 1 ? 'equipamento' : 'equipamentos'}</span></div>
                  {ns.map((x) => {
                    const p = prod(x);
                    const l = lojaPara(p, estrategia);
                    const link = l ? linkComRastreio(l) : null;
                    const qualquer = !link && p ? p.lojas.find((y) => y.link) : null;
                    return (
                      <article key={x.id} className={cn('flex flex-col sm:flex-row gap-3 rounded-xl border border-hl-outline-variant p-3', x.comprado && 'bg-hl-ok-container/20')}>
                        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-hl-surface-low text-hl-on-surface-variant"><span className="material-symbols-outlined" aria-hidden>{ICONE_MUNDO[x.mundo || ''] || 'devices'}</span></span>
                        <div className="flex-1 min-w-0 space-y-0.5">
                          <div className="flex flex-wrap items-center gap-2"><h3 className="text-sm font-semibold">{x.descricao || 'Equipamento'}</h3>{x.comprado && <span className="rounded bg-hl-ok-container px-1.5 text-[10px] text-hl-ok">Comprado</span>}</div>
                          <p className="text-[11px] text-hl-on-surface-variant">{p ? `${p.marca} ${p.modelo}` : 'Produto a definir'} · Qtd: {x.qtd} {x.unidade === 'kit' ? (x.qtd === 1 ? 'kit' : 'kits') : x.qtd === 1 ? 'unidade' : 'unidades'}</p>
                          <p className="text-[11px] font-mono text-hl-on-surface-variant">
                            Média estimada: <strong className="text-hl-on-surface">{reais(l?.media != null ? l.media * x.qtd : null)}</strong>{x.qtd > 1 && l?.media != null ? ` (${reais(l.media)}/un)` : ''}
                            {l?.minimo != null && l.maximo != null && l.minimo !== l.maximo ? <> · Faixa: {reais(l.minimo)} a {reais(l.maximo)}</> : null}
                          </p>
                        </div>
                        <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                          {(link || qualquer?.link) ? (
                            <a href={(link || linkComRastreio(qualquer!))!} target="_blank" rel="noreferrer sponsored" className="inline-flex items-center gap-1.5 rounded-lg bg-hl-primary px-3 py-1.5 text-xs font-semibold text-white print:hidden">
                              <span className="material-symbols-outlined text-base" aria-hidden>shopping_cart</span>Comprar {l && link ? (l.loja === 'outra' ? '' : `${l.loja === 'amazon' ? 'na' : 'no'} ${NOME_LOJA[l.loja]}`) : `${qualquer!.loja === 'amazon' ? 'na' : 'no'} ${NOME_LOJA[qualquer!.loja]}`}
                            </a>
                          ) : <span className="text-[11px] text-hl-on-surface-variant">{l ? `Melhor preço em ${l.loja === 'outra' ? (l.nome || 'outra loja') : NOME_LOJA[l.loja]}` : 'Sem link de compra'}</span>}
                          <label className="inline-flex items-center gap-1.5 text-xs text-hl-on-surface-variant cursor-pointer">
                            <input type="checkbox" checked={x.comprado} onChange={() => marcar(x)} className="rounded border-hl-outline-variant text-hl-ok focus:ring-hl-ok" />Já comprei
                          </label>
                        </div>
                      </article>
                    );
                  })}
                </div>
              ))}
            </Secao>

            {/* 5 */}
            {d.mao_obra.length > 0 && (
              <Secao n={5} titulo="Mão de obra e serviços" sub="Todas as etapas do serviço, com o que você recebe em cada uma.">
                {d.mao_obra.map((m, i) => (
                  <article key={i} className="rounded-xl border border-hl-outline-variant bg-hl-surface-low/40 p-4 space-y-1.5">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="flex items-center gap-2 text-sm font-semibold"><span className="rounded bg-hl-surface-high px-1.5 font-mono text-[11px] text-hl-on-surface-variant">{String(i + 1).padStart(2, '0')}</span>{m.servico}</h3>
                      <span className="font-mono text-sm font-bold">{reais(m.total)}</span>
                    </div>
                    {m.descricao && <p className="text-xs text-hl-on-surface-variant">{m.descricao}</p>}
                    {m.entrega && <p className="flex items-center gap-1.5 text-[11px] text-hl-primary"><span className="material-symbols-outlined text-sm" aria-hidden>description</span>Entrega: {m.entrega}</p>}
                  </article>
                ))}
              </Secao>
            )}
          </div>

          {/* resumo */}
          <aside className="lg:col-span-4 lg:sticky lg:top-4 space-y-4 print:break-inside-avoid">
            <section className="relative rounded-[20px] border border-hl-outline-variant bg-hl-card p-5 shadow-sm space-y-3 text-xs">
              <span className="absolute -top-3 right-4 grid h-12 w-12 rotate-6 place-items-center rounded-full border-2 border-hl-shu bg-hl-card text-[10px] font-bold leading-tight text-hl-shu" aria-hidden>箱庭<br />精選</span>
              <h2 className="flex items-center gap-2 text-sm font-bold"><span className="material-symbols-outlined text-hl-primary" aria-hidden>receipt_long</span>Resumo da proposta</h2>
              <div className="flex justify-between"><span className="text-hl-on-surface-variant">Estratégia:</span><span className="rounded bg-hl-primary-container/50 px-1.5 text-hl-on-primary-container">{nomeEstr(estrategia)}</span></div>
              <div className="flex justify-between"><span className="text-hl-on-surface-variant">Equipamentos ({n} {n === 1 ? 'item' : 'itens'}):</span><span className="font-mono">{reais(eq.soma)}</span></div>
              <div className="flex justify-between"><span className="text-hl-on-surface-variant">Mão de obra técnica:</span><span className="font-mono">{reais(calc.mo)}</span></div>
              <div className="flex items-baseline justify-between border-t border-hl-outline-variant pt-3"><span className="font-semibold">Total geral:</span><span className="font-mono text-xl font-bold text-hl-primary">{reais(totalGeral)}</span></div>
              <div className="space-y-1 border-t border-hl-outline-variant pt-3">
                <div className="flex justify-between"><span className="text-hl-on-surface-variant">Progresso de compras:</span><span className="text-hl-shu font-semibold">{comprados} de {n} comprados</span></div>
                <div className="h-1.5 rounded-full bg-hl-surface-high overflow-hidden"><div className="h-full bg-hl-ok" style={{ width: `${n ? (comprados / n) * 100 : 0}%` }} /></div>
              </div>
              <button type="button" onClick={() => window.print()} className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-hl-primary py-2.5 text-xs font-semibold text-white print:hidden"><span className="material-symbols-outlined text-base" aria-hidden>download</span>Baixar proposta em PDF</button>
              <p className="text-center text-[10px] text-hl-on-surface-variant">Esta página não pede nem guarda dados seus; marcar “já comprei” só avisa o prestador.</p>
            </section>
          </aside>
        </div>

        <footer className="border-t border-hl-outline-variant pt-4 text-[11px] text-hl-on-surface-variant">Proposta gerada no MochiMoney · Módulo Homelab.</footer>
      </main>

      {/* barra fixa no celular */}
      <div className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-3 border-t border-hl-outline-variant bg-hl-card px-4 py-3 shadow-[0_-4px_12px_rgba(0,0,0,0.06)] lg:hidden print:hidden">
        <div><div className="text-[10px] uppercase text-hl-on-surface-variant">Total proposta</div><div className="font-mono text-base font-bold text-hl-primary">{reais(totalGeral)}</div></div>
        <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 rounded-xl bg-hl-primary px-4 py-2 text-xs font-semibold text-white"><span className="material-symbols-outlined text-base" aria-hidden>download</span>Baixar PDF</button>
      </div>
    </div>
  );
}

function Secao({ n, titulo, sub, acao, children }: { n: number; titulo: string; sub?: string; acao?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-[20px] border border-hl-outline-variant bg-hl-card p-5 shadow-sm space-y-4 print:break-inside-avoid">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold"><span className="h-5 w-1 rounded bg-hl-primary" aria-hidden />{n}. {titulo}</h2>
          {sub && <p className="mt-0.5 text-xs text-hl-on-surface-variant">{sub}</p>}
        </div>
        {acao}
      </div>
      {children}
    </section>
  );
}

function Destaque({ rot, v, sub, forte }: { rot: string; v: string; sub: string; forte?: boolean }) {
  return (
    <div className={cn('rounded-xl border p-4', forte ? 'border-hl-primary/30 bg-hl-primary-container/30' : 'border-hl-outline-variant bg-hl-surface-low/50')}>
      <div className="text-[11px] text-hl-on-surface-variant">{rot}</div>
      <div className={cn('mt-1 font-mono text-xl font-bold', forte && 'text-hl-primary')}>{v}</div>
      <div className="text-[10px] text-hl-on-surface-variant">{sub}</div>
    </div>
  );
}

function Vazio({ titulo, texto }: { titulo: string; texto: string }) {
  return (
    <div className="min-h-screen grid place-items-center bg-hl-surface px-4">
      <div className="max-w-sm rounded-2xl border border-hl-outline-variant bg-hl-card p-6 text-center space-y-2">
        <span className="material-symbols-outlined text-3xl text-hl-on-surface-variant" aria-hidden>link_off</span>
        <h1 className="text-base font-bold text-hl-on-surface">{titulo}</h1>
        <p className="text-xs text-hl-on-surface-variant">{texto}</p>
      </div>
    </div>
  );
}
