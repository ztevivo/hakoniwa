'use client';

// Etapas (redesenho nov8, tela E do Stitch): "caminho de pedras" com as etapas no topo e um cartão por etapa.
// A etapa atual fica aberta, com os itens em grade; a última ("Depois") fica recolhida.

import Link from 'next/link';
import { useState } from 'react';
import { useProjeto } from '@/components/homelab/ProjetoContext';
import { HCabecalho, HChip, HCodigo, HStatus, fmtBRL } from '@/components/homelab/ui';
import { ModalEtapa } from '@/components/homelab/Cadastros';
import type { Etapa } from '@/types/homelab';

const ICONES = ['router', 'shelves', 'lan', 'battery_charging_full', 'dns', 'hourglass_empty', 'memory', 'hub'];

export default function Etapas() {
  const { projeto, dados, sit, recarregar } = useProjeto();
  const [abertas, setAbertas] = useState<Record<string, boolean>>({});
  const [modal, setModal] = useState<Etapa | null | undefined>(undefined);
  if (!projeto || !dados) return null;
  const b = `/homelab/${projeto.id}`;
  const atual = dados.etapas.find((e) => sit.some((s) => s.item.etapa_id === e.id && s.status !== 'Comprado' && s.status !== 'Fora da pesquisa'));
  const ultima = dados.etapas[dados.etapas.length - 1]?.id;

  const info = dados.etapas.map((e, i) => {
    const its = sit.filter((s) => s.item.etapa_id === e.id && s.status !== 'Fora da pesquisa');
    const comprados = its.filter((s) => s.status === 'Comprado').length;
    const gasto = dados.compras.filter((c) => its.some((s) => s.item.id === c.item_id)).reduce((t, c) => t + (c.valor_pago ?? 0), 0);
    const falta = its.filter((s) => s.status !== 'Comprado').reduce((t, s) => t + (s.melhor?.preco_avista ?? 0) * (s.item.qtd - s.comprados), 0);
    const meta = its.reduce((t, s) => t + (s.item.preco_alvo ?? 0) * s.item.qtd, 0);
    return {
      e, its, comprados, gasto, falta, meta,
      pct: its.length ? Math.round((comprados / its.length) * 100) : 0,
      feita: its.length > 0 && comprados === its.length,
      agora: atual?.id === e.id,
      depois: e.id === ultima && dados.etapas.length > 1,
      icone: e.id === ultima ? 'hourglass_empty' : ICONES[i % ICONES.length],
    };
  });
  const totalPlano = info.filter((x) => !x.depois).reduce((t, x) => t + x.gasto + x.falta, 0);
  const posAtual = info.findIndex((x) => x.agora);

  return (
    <div className="pb-6 grid gap-5">
      <HCabecalho
        trilha={<><span>{projeto.nome}</span><span className="text-hl-outline-variant">·</span><span className="text-hl-primary">Cronograma</span></>}
        titulo="Etapas da montagem"
        sub={<span className="font-hl-serif italic text-[15px]">A ordem da montagem: cada etapa só depende das anteriores.</span>}
        acao={<div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-2 rounded-xl border border-hl-outline-variant bg-hl-card px-3 py-1.5 text-xs text-hl-on-surface-variant">
            <span className="h-1.5 w-1.5 rounded-full bg-hl-ok" aria-hidden />Montagem completa <b className="text-hl-on-surface">{fmtBRL(totalPlano)}</b>
          </span>
          <button type="button" onClick={() => setModal(null)} className="inline-flex items-center gap-1.5 rounded-xl bg-hl-primary px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-hl-primary-hover">
            <span className="material-symbols-outlined text-[18px]" aria-hidden>add</span>Nova etapa
          </button>
        </div>}
      />

      {/* caminho de pedras */}
      <section className="rounded-[20px] border border-hl-outline-variant bg-hl-card px-5 py-5 shadow-[0_1px_2px_rgba(29,35,43,0.04)]">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-[0.12em] text-hl-on-surface-variant">
          <span className="flex items-center gap-1.5"><span className="material-symbols-outlined text-[18px] text-hl-primary" aria-hidden>route</span>Caminho de pedras</span>
          {posAtual >= 0 && <span>Etapa atual <span className="ml-1 rounded-md bg-hl-shu px-1.5 py-0.5 font-mono text-white">{String(posAtual + 1).padStart(2, '0')} / {String(info.length).padStart(2, '0')}</span></span>}
        </div>
        <div className="-mx-5 mt-2 overflow-x-auto px-5 pt-3 pb-1 hide-scrollbar">
          <ol className="relative flex min-w-[640px] justify-between">
            <span className="absolute left-8 right-8 top-[26px] border-t-2 border-dashed border-hl-outline-variant" aria-hidden />
            {info.map((x) => (
              <li key={x.e.id} className="relative z-10 flex w-28 flex-col items-center text-center">
                <a href={`#etapa-${x.e.ordem}`} className={`grid h-[52px] w-[52px] place-items-center rounded-full border-2 font-mono text-sm font-bold transition-transform hover:scale-105 ${
                  x.feita ? 'border-hl-ok bg-hl-ok text-white' : x.agora ? 'border-hl-shu bg-hl-card text-hl-shu ring-4 ring-hl-shu-container' : x.depois ? 'border-dashed border-hl-outline-variant bg-hl-surface text-hl-on-surface-variant' : 'border-hl-outline-variant bg-hl-surface text-hl-on-surface-variant'}`}>
                  {x.feita ? <span className="material-symbols-outlined text-[22px]">check</span> : x.depois ? <span className="material-symbols-outlined text-[20px]">hourglass_empty</span> : String(x.e.ordem).padStart(2, '0')}
                </a>
                {x.agora && <span className="absolute -top-2.5 rounded bg-hl-shu px-1.5 text-[9px] font-extrabold uppercase tracking-wider text-white">Agora</span>}
                <p className={`mt-2 text-xs leading-tight ${x.agora ? 'font-extrabold text-hl-on-surface' : 'text-hl-on-surface-variant'}`}>{x.e.ordem}. {x.e.nome}</p>
                <p className={`mt-0.5 text-[11px] ${x.feita || x.agora ? 'font-bold text-hl-ok' : 'text-hl-on-surface-variant'}`}>{x.comprados}/{x.its.length} {x.its.length === 1 ? 'item' : 'itens'}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {info.map((x, i) => {
        const anterior = info[i - 1];
        const aberta = abertas[x.e.id] ?? (x.agora || (!x.depois && x.its.length <= 6));
        if (x.depois) {
          return (
            <section key={x.e.id} id={`etapa-${x.e.ordem}`} className="scroll-mt-24 rounded-[20px] border-2 border-dashed border-hl-outline-variant bg-hl-surface/60 px-5 py-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="material-symbols-outlined rounded-xl bg-hl-surface-low p-2 text-hl-on-surface-variant" aria-hidden>{x.icone}</span>
                  <div className="min-w-0">
                    <h3 className="flex flex-wrap items-center gap-2 font-extrabold">{x.e.ordem}. {x.e.nome}<HCodigo>{x.its.length} itens</HCodigo>
                      <button type="button" onClick={() => setModal(x.e)} title="Editar etapa" aria-label={`Editar etapa ${x.e.nome}`} className="grid h-7 w-7 place-items-center rounded-lg text-hl-on-surface-variant hover:bg-hl-surface-high hover:text-hl-primary">
                        <span className="material-symbols-outlined text-[16px]" aria-hidden>edit</span></button></h3>
                    {x.e.descricao && <p className="text-sm text-hl-on-surface-variant">{x.e.descricao}</p>}
                  </div>
                </div>
                <button type="button" onClick={() => setAbertas((a) => ({ ...a, [x.e.id]: !aberta }))} className="inline-flex items-center gap-1 text-sm font-bold text-hl-primary">
                  {aberta ? 'Recolher' : 'Ver os itens'}<span className="material-symbols-outlined text-[18px]" aria-hidden>{aberta ? 'expand_less' : 'expand_more'}</span>
                </button>
              </div>
              {aberta && <Chips its={x.its} b={b} />}
            </section>
          );
        }
        return (
          <section key={x.e.id} id={`etapa-${x.e.ordem}`}
            className={`scroll-mt-24 relative overflow-hidden rounded-[20px] border bg-hl-card px-5 py-5 shadow-[0_1px_2px_rgba(29,35,43,0.04)] ${x.agora ? 'border-hl-shu/40' : 'border-hl-outline-variant'}`}>
            {x.agora && <span className="absolute inset-y-0 left-0 w-1.5 bg-hl-shu" aria-hidden />}
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex min-w-0 items-start gap-3">
                <span className={`material-symbols-outlined rounded-xl border p-2 ${x.agora ? 'border-hl-shu/30 bg-hl-shu-container text-hl-shu' : x.feita ? 'border-hl-ok/30 bg-hl-ok-container text-hl-ok' : 'border-hl-outline-variant bg-hl-surface text-hl-on-surface-variant'}`} aria-hidden>{x.icone}</span>
                <div className="min-w-0">
                  <h3 className="flex flex-wrap items-center gap-2 text-lg font-extrabold">
                    {x.e.ordem}. {x.e.nome}
                    {x.agora && <span className="rounded-full bg-hl-shu px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white">Etapa atual</span>}
                    {x.feita && <HChip tom="ok" icone="check">Concluída</HChip>}
                    {!x.agora && !x.feita && <HCodigo>{x.comprados} / {x.its.length} {x.its.length === 1 ? 'item' : 'itens'}</HCodigo>}
                    {x.meta > 0 && <span className="rounded-md border border-hl-outline-variant bg-hl-surface px-2 py-0.5 text-[11px] font-medium text-hl-on-surface-variant">Meta orçamentária {fmtBRL(x.meta)}</span>}
                  </h3>
                  {x.e.descricao && <p className="mt-0.5 text-sm text-hl-on-surface-variant max-w-[80ch]">{x.e.descricao}</p>}
                </div>
              </div>
              {x.agora || x.feita ? (
                <dl className="flex gap-4 rounded-xl border border-hl-outline-variant bg-hl-surface px-3 py-2 text-sm">
                  <div><dt className="text-[10px] uppercase tracking-wider text-hl-on-surface-variant">Gasto</dt><dd className="font-extrabold">{fmtBRL(x.gasto)}</dd></div>
                  <div className="border-l border-hl-outline-variant pl-4"><dt className="text-[10px] uppercase tracking-wider text-hl-shu">Falta</dt><dd className="font-extrabold text-hl-shu">{fmtBRL(x.falta)}</dd></div>
                </dl>
              ) : anterior && !anterior.feita ? (
                <span className="inline-flex items-center gap-1 rounded-lg border border-hl-outline-variant px-2.5 py-1 text-xs text-hl-on-surface-variant">
                  <span className="material-symbols-outlined text-[15px]" aria-hidden>lock</span>Depois da etapa {anterior.e.ordem}{x.falta > 0 ? ` · falta ${fmtBRL(x.falta)}` : ''}
                </span>
              ) : null}
            </div>

            <div className="mt-4">
              {x.agora && (
                <div className="mb-1.5 flex justify-between text-xs">
                  <span className="text-hl-on-surface-variant">Progresso das compras</span>
                  <span className="font-mono font-bold text-hl-shu">{x.comprados} de {x.its.length} ({x.pct}%)</span>
                </div>
              )}
              <div className="h-1.5 overflow-hidden rounded-full bg-hl-surface-high">
                <div className={`h-full rounded-full ${x.feita ? 'bg-hl-ok' : x.agora ? 'bg-hl-shu' : 'bg-hl-primary'}`} style={{ width: `${x.pct}%` }} />
              </div>
            </div>

            {x.agora ? (
              <>
                <p className="mt-4 mb-2 font-mono text-[11px] uppercase tracking-wider text-hl-on-surface-variant">Equipamentos desta etapa</p>
                <ul className="grid gap-2 sm:grid-cols-2">
                  {x.its.map((s) => (
                    <li key={s.item.id}>
                      <Link href={`${b}/itens/${s.item.id}`} className="flex items-center gap-3 rounded-2xl border border-hl-outline-variant px-3.5 py-3 transition-colors hover:border-hl-primary hover:bg-hl-surface">
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-bold">{s.item.item}{s.item.codigo && <span className="ml-1.5 font-mono text-[11px] font-normal text-hl-on-surface-variant">[{s.item.codigo.split(' / ')[0]}]</span>}</p>
                          <p className="truncate font-mono text-[11px] text-hl-on-surface-variant">{s.item.modelo}</p>
                        </div>
                        <HStatus status={s.status} />
                      </Link>
                    </li>
                  ))}
                </ul>
                {info[i + 1] && (
                  <div className="mt-4 flex items-start gap-2.5 rounded-r-xl border-l-[3px] border-hl-shu bg-hl-shu-container/40 p-3.5 text-xs text-hl-on-surface">
                    <span className="material-symbols-outlined mt-0.5 text-[18px] text-hl-shu" aria-hidden>info</span>
                    <p><strong className="font-semibold text-hl-shu">Nota de dependência:</strong>
                      <span className="ml-1 text-hl-on-surface-variant">esta etapa é pré-requisito da etapa {info[i + 1].e.ordem} ({info[i + 1].e.nome}). Feche as compras daqui antes de avançar na montagem.</span></p>
                  </div>
                )}
              </>
            ) : aberta ? <Chips its={x.its} b={b} /> : (
              <button type="button" onClick={() => setAbertas((a) => ({ ...a, [x.e.id]: true }))} className="mt-3 text-sm font-bold text-hl-primary">Ver os {x.its.length} itens</button>
            )}
          </section>
        );
      })}

      <footer className="mt-6 flex flex-col items-center justify-between gap-2 border-t border-hl-outline-variant/60 pt-6 text-xs text-hl-on-surface-variant sm:flex-row">
        <span className="font-hl-serif italic">Caderno de Engenharia MochiMoney · {projeto.nome}</span>
        <span className="font-mono text-[11px]">{info.reduce((t, x) => t + x.comprados, 0)} / {info.reduce((t, x) => t + x.its.length, 0)} itens comprados</span>
      </footer>
      {modal !== undefined && <ModalEtapa projetoId={projeto.id} etapas={dados.etapas} etapa={modal ?? undefined} onFim={async (salvou) => { setModal(undefined); if (salvou) await recarregar(); }} />}
    </div>
  );
}

function Chips({ its, b }: { its: ReturnType<typeof useProjeto>['sit']; b: string }) {
  return (
    <ul className="mt-4 flex flex-wrap gap-2">
      {its.map((s) => (
        <li key={s.item.id}>
          <Link href={`${b}/itens/${s.item.id}`} className="inline-flex items-center gap-2 rounded-full border border-hl-outline-variant bg-hl-card py-1 pl-3 pr-1 text-[13px] hover:border-hl-primary">
            <span className={s.status === 'Comprado' ? 'text-hl-on-surface-variant' : 'font-medium'}>{s.item.item}</span>
            <HStatus status={s.status} />
          </Link>
        </li>
      ))}
    </ul>
  );
}
