'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useProjeto } from '@/components/homelab/ProjetoContext';
import { htmlDaVisao, listarVisoes } from '@/lib/supabase/homelab';
import type { Visao } from '@/types/homelab';
import { HCarregando, HErro, HVazio, fmtData } from '@/components/homelab/ui';

// Rede e 3D (nov8_v4; desenho: Stitch html/rede-3d.html): as visões do projeto (mapa animado da rede, modelos 3D) ficam no banco, por projeto,
// e rodam aqui dentro num quadro isolado (iframe com sandbox, sem acesso ao app nem à sessão).

export default function RedePagina() {
  return <Suspense fallback={<HCarregando />}><Rede /></Suspense>;
}

function Rede() {
  const { projeto } = useProjeto();
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [visoes, setVisoes] = useState<Visao[] | null>(null);
  const [html, setHtml] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const quadro = useRef<HTMLDivElement>(null);
  const [recarga, setRecarga] = useState(0);

  useEffect(() => {
    if (!projeto) return;
    listarVisoes(projeto.id).then(setVisoes).catch((e) => setErro(e.message));
  }, [projeto]);

  const atual = visoes?.find((v) => v.slug === params.get('v')) || visoes?.[0];

  useEffect(() => {
    if (!atual) return;
    setHtml(null);
    htmlDaVisao(atual.id).then(setHtml).catch((e) => setErro(e.message));
  }, [atual]);

  const escolher = (slug: string) => router.replace(`${pathname}?v=${slug}`, { scroll: false });
  const telaCheia = () => { quadro.current?.requestFullscreen?.().catch(() => undefined); };
  const novaAba = () => {
    if (!html) return;
    const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
    window.open(url, '_blank', 'noopener');
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  };

  if (erro) return <div className="py-6"><HErro mensagem={erro} /></div>;
  if (!visoes) return <HCarregando />;

  const ROTULO: Record<Visao['tipo'], string> = { rede: 'Rede', '3d': '3D', outro: 'Visão' };
  const META: Record<Visao['tipo'], string> = { rede: 'Fluxo 2D interativo', '3d': 'Modelo 3D · arraste para girar', outro: 'Página interativa' };

  return (
    <main className="w-full pb-24 pt-[18px]">
      {/* trilha */}
      <div className="mb-5 flex min-h-[30px] flex-wrap items-center gap-2 font-mono text-xs tracking-wider text-[#65655c]">
        <span className="inline-flex items-center gap-1 rounded border border-dashed border-[#ad412b]/35 bg-[#fe7d62]/20 px-2 py-0.5 font-sans font-bold tracking-normal text-[#ad412b]">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#ad412b]" />箱庭 {projeto?.nome.toUpperCase()}
        </span>
        <span className="text-[#bbbaaf]">/</span><span className="uppercase">Infraestrutura e modelagem</span>
        <span className="text-[#bbbaaf]">/</span><span className="font-medium uppercase tracking-tight text-[#2c4a8a]">Visualização espacial</span>
      </div>
      <div className="mb-7">
        <h1 className="flex items-center gap-3 text-2xl font-bold tracking-tight text-[#1d232b] sm:text-3xl">Rede e modelos 3D</h1>
        <p className="mt-1 text-sm text-[#65655c] sm:text-base">Outras formas de ver o projeto. Arraste para girar; role para aproximar.</p>
      </div>

      {/* Mundo Rede (nov10): as histórias da casa, passo a passo */}
      <Link href={`${pathname}/mundo`} className="group mb-6 flex flex-wrap items-center justify-between gap-4 rounded-[20px] border border-[#d9d3c7] bg-white p-4 shadow-sm transition hover:border-[#2c4a8a]/40 sm:p-5">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#2c4a8a]/10 text-[#2c4a8a]"><span className="material-symbols-outlined text-[24px]">account_tree</span></div>
          <div>
            <div className="flex items-baseline gap-2"><h2 className="text-base font-bold text-[#1d232b] group-hover:text-[#2c4a8a]">Mundo Rede · histórias da casa</h2><span className="text-lg font-light text-[#2c4a8a]/60">網</span></div>
            <p className="text-xs text-[#65655c]">O caminho real dos pacotes: a TV abrindo um filme, a fibra caindo, a visita barrada, a falta de luz. Com o raio-x de cada aparelho.</p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#2c4a8a] px-4 py-2 text-xs font-semibold text-white shadow-sm">Abrir o Mundo Rede<span className="material-symbols-outlined text-[16px]">chevron_right</span></span>
      </Link>

      {visoes.length === 0 ? (
        <HVazio icone="view_in_ar" titulo="Este projeto ainda não tem mapas nem modelos 3D" texto="Quando o projeto ganhar um mapa da rede ou um modelo 3D, ele aparece aqui." />
      ) : (
        <div className="flex flex-col items-start gap-6 lg:flex-row">
          {/* ESQUERDA: cartões das visões */}
          <section aria-label="Seletor de vistas" className="flex w-full flex-shrink-0 flex-col gap-3 lg:w-[22rem] xl:w-96" role="tablist">
            {visoes.map((v) => {
              const sel = v.id === atual?.id;
              return sel ? (
                <article key={v.id} role="tab" aria-selected className="relative cursor-pointer overflow-hidden rounded-[20px] border-2 border-[#2c4a8a] bg-[#edf2fa] p-4 shadow-sm transition-all duration-150">
                  <div className="absolute -right-7 -top-7 flex h-14 w-14 rotate-45 items-end justify-center bg-[#2c4a8a] pb-1 shadow-sm">
                    <span className="material-symbols-outlined -rotate-45 text-[12px] text-white" style={{ fontVariationSettings: "'FILL' 1" }}>check</span>
                  </div>
                  <div className="flex items-start gap-3.5">
                    <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-[#2c4a8a] text-white shadow-sm"><span className="material-symbols-outlined text-[22px]">{v.icone}</span></div>
                    <div className="min-w-0 flex-1">
                      <div className="mb-1 flex items-center justify-between gap-2 pr-4">
                        <h2 className="truncate text-sm font-bold text-[#1d232b]">{v.titulo}</h2>
                        <span className="rounded bg-[#2c4a8a] px-2 py-0.5 text-[10px] font-bold tracking-wide text-white">{v.mundo || ROTULO[v.tipo]}</span>
                      </div>
                      {v.descricao && <p className="text-xs leading-relaxed text-[#1d232b]">{v.descricao}</p>}
                      <div className="mt-3 flex items-center justify-between border-t border-[#2c4a8a]/15 pt-2.5">
                        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#2c4a8a]"><span className="h-2 w-2 animate-pulse rounded-full bg-[#2f7d4f]" /><span>Visualização ativa</span></div>
                        <span className="font-mono text-[10px] font-bold uppercase text-[#65655c]">{v.slug}</span>
                      </div>
                    </div>
                  </div>
                </article>
              ) : (
                <article key={v.id} role="tab" aria-selected={false} tabIndex={0} onClick={() => escolher(v.slug)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') escolher(v.slug); }}
                  className="group cursor-pointer rounded-[20px] border border-[#d9d3c7] bg-white p-4 shadow-sm transition-all duration-150 hover:border-[#2c4a8a]/40 hover:bg-[#fcf9f0]">
                  <div className="flex items-start gap-3.5">
                    <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-[#f6f4ea] text-[#65655c] transition-colors group-hover:text-[#2c4a8a]"><span className="material-symbols-outlined text-[22px]">{v.icone}</span></div>
                    <div className="min-w-0 flex-1">
                      <div className="mb-1 flex items-center justify-between gap-2">
                        <h2 className="truncate text-sm font-bold text-[#1d232b]">{v.titulo}</h2>
                        <span className="rounded bg-[#dce2f9] px-2 py-0.5 text-[10px] font-semibold text-[#383f51]">{v.mundo || ROTULO[v.tipo]}</span>
                      </div>
                      {v.descricao && <p className="line-clamp-2 text-xs leading-relaxed text-[#65655c]">{v.descricao}</p>}
                      <div className="mt-2.5 flex items-center gap-1.5 text-[11px] font-medium text-[#65655c]/80"><span className="h-1.5 w-1.5 rounded-full bg-[#bbbaaf]" /><span>{META[v.tipo]}</span></div>
                    </div>
                  </div>
                </article>
              );
            })}
            <div className="mt-2 flex items-start gap-2.5 rounded-2xl border border-[#d9d3c7] bg-[#f6f4ea] p-3.5 text-xs text-[#65655c]">
              <span className="material-symbols-outlined flex-shrink-0 text-[18px] text-[#ad412b]">lightbulb</span>
              <div className="space-y-1">
                <span className="block font-bold text-[#1d232b]">Nota de engenharia</span>
                <p className="text-[11px] leading-relaxed">Cada visão roda num quadro isolado, sem acesso ao app. Elas vêm do repositório (pasta <span className="font-mono">visoes</span> do projeto) e são trocadas a cada atualização.</p>
              </div>
            </div>
          </section>

          {/* DIREITA: palco */}
          {atual && (
            <section aria-label="Palco de visualização" className="flex w-full min-w-0 flex-1 flex-col gap-3">
              <div ref={quadro} className="relative h-[520px] w-full select-none overflow-hidden rounded-[20px] border border-[#212f42] bg-[#0f1720] shadow-md sm:h-[580px]"
                style={{ backgroundSize: '32px 32px', backgroundImage: 'linear-gradient(to right, rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.04) 1px, transparent 1px)' }}>
                {html === null ? (
                  <div className="absolute inset-0 grid place-items-center text-sm text-white/60"><span className="flex items-center gap-2"><span className="material-symbols-outlined animate-spin">progress_activity</span>Carregando…</span></div>
                ) : (
                  <iframe key={`${atual.id}-${recarga}`} title={atual.titulo} srcDoc={html} className="absolute inset-0 h-full w-full border-0"
                    sandbox="allow-scripts allow-pointer-lock allow-popups" allow="fullscreen" loading="lazy" />
                )}
                {/* barra de cima, flutuante */}
                <div className="pointer-events-none absolute inset-x-4 top-4 z-20 flex items-center justify-between sm:inset-x-6">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-700/60 bg-slate-900/80 px-2.5 py-1 font-mono text-[11px] font-medium tracking-wide text-slate-100 shadow-lg backdrop-blur-md">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /><span>{atual.tipo === '3d' ? 'RENDER: 3D INTERATIVO' : atual.tipo === 'rede' ? 'MAPA: PASSO A PASSO' : 'VISÃO INTERATIVA'}</span>
                    </span>
                  </div>
                  <div className="pointer-events-auto flex items-center gap-1.5 rounded-xl border border-slate-700/60 bg-slate-900/80 p-1 shadow-lg backdrop-blur-md">
                    <button type="button" title="Recomeçar a visão" onClick={() => setRecarga((n) => n + 1)} className="flex items-center gap-1 rounded-lg p-1.5 text-xs text-slate-300 transition-colors hover:bg-white/10 hover:text-white"><span className="material-symbols-outlined text-[18px]">center_focus_strong</span></button>
                    <button type="button" title="Nova aba" onClick={novaAba} disabled={!html} className="flex items-center gap-1 rounded-lg p-1.5 text-xs text-slate-300 transition-colors hover:bg-white/10 hover:text-white"><span className="material-symbols-outlined text-[18px]">open_in_new</span></button>
                    <button type="button" title="Tela cheia" onClick={telaCheia} disabled={!html} className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-200 transition-colors hover:bg-white/10 hover:text-white"><span className="material-symbols-outlined text-[18px]">fullscreen</span><span className="hidden text-[11px] sm:inline">Tela cheia</span></button>
                  </div>
                </div>
                {/* legenda flutuante */}
                <div className="pointer-events-none absolute bottom-4 left-4 z-20 w-fit sm:bottom-6 sm:left-6">
                  <div className="flex items-center gap-3 rounded-xl border border-slate-700 bg-slate-900/85 px-3 py-2 text-xs shadow-md backdrop-blur-md">
                    <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
                    <div><span className="block font-semibold text-slate-200">{atual.titulo}</span><span className="font-mono text-[10px] text-slate-400">atualizado em {fmtData(atual.atualizado_em)}</span></div>
                  </div>
                </div>
              </div>
              <div className="flex flex-col items-center justify-between gap-4 rounded-2xl border border-[#d9d3c7] bg-white p-4 shadow-sm md:flex-row">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="mr-1 text-xs font-bold text-[#1d232b]">Legenda de hardware:</span>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-900"><span className="h-2 w-2 rounded-full bg-[#2c4a8a]" />Rede</span>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-900"><span className="h-2 w-2 rounded-full bg-[#2f7d4f]" />Armazenamento</span>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-900"><span className="h-2 w-2 rounded-full bg-[#c48824]" />Computação</span>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-900"><span className="h-2 w-2 rounded-full bg-[#ad412b]" />Energia</span>
                </div>
                <div className="flex items-center gap-2 text-xs font-medium text-[#65655c]">
                  <span className="material-symbols-outlined flex-shrink-0 text-[18px] text-[#2c4a8a]">mouse</span>
                  <span className="text-[11px] leading-tight"><strong className="font-semibold text-[#1d232b]">Dica:</strong> arraste para girar, role para aproximar; botão direito desloca.</span>
                </div>
              </div>
            </section>
          )}
        </div>
      )}
    </main>
  );
}
