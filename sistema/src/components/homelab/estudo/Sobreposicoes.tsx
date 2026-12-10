'use client';

// Sobreposições do estudo (desenho do Stitch "Sobreposições: conclusão e histórias"):
// painel lateral "Lições do guia" e o modal "Lição concluída" com o carimbo 完了.

import { useEffect } from 'react';
import Link from 'next/link';
import type { Estudo } from '@/types/homelab';
import { licoesDa, trilhaDe, type Licao } from './guias';
import type { Resumo } from './progresso';

export function useEsc(aberto: boolean, fechar: () => void) {
  useEffect(() => {
    if (!aberto) return;
    const f = (e: KeyboardEvent) => { if (e.key === 'Escape') fechar(); };
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  }, [aberto, fechar]);
}

export function Fundo({ onClick }: { onClick: () => void }) {
  return <div className="fixed inset-0 z-[60] bg-[#1d232b]/25 backdrop-blur-[3px] transition-opacity" onClick={onClick} aria-hidden />;
}

/** Painel "Lições do guia" (esquerda). */
export function PainelLicoes({ trilha, atual, resumo, estudo, base, fechar }: { trilha: string; atual?: string; resumo: Resumo; estudo: Estudo[]; base: string; fechar: () => void }) {
  useEsc(true, fechar);
  const t = trilhaDe(trilha)!;
  const prontas = licoesDa(trilha);
  const p = resumo.porTrilha[trilha];
  const proxima = prontas.find((l) => !resumo.concluidas.has(l.id) && l.id !== atual);
  const pct = p?.pct || 0;
  return (
    <>
      <Fundo onClick={fechar} />
      <aside className="fixed bottom-16 left-3 top-20 z-[61] flex w-[min(18rem,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-[20px] border border-[#d9d3c7] bg-[#fcf9f0]/95 shadow-[0_4px_20px_-2px_rgba(44,74,138,0.06),0_2px_6px_-1px_rgba(0,0,0,0.04)] backdrop-blur-md sm:left-6" role="dialog" aria-label="Lições do guia">
        <div className="border-b border-[#d9d3c7] bg-white/70 p-4">
          <div className="mb-1 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px] text-[#2c4a8a]">menu_book</span>
              <span className="text-xs font-bold uppercase tracking-wider text-[#5b6876]">Guia de estudos</span>
            </div>
            <button type="button" onClick={fechar} className="rounded-lg p-1 text-[#818177] hover:bg-[#f6f4ea] hover:text-[#1d232b]" aria-label="Fechar">
              <span className="material-symbols-outlined text-[18px]">close</span>
            </button>
          </div>
          <h3 className="text-sm font-bold text-[#1d232b]">Caderno: {t.nome}</h3>
          <div className="mt-2.5 flex items-center justify-between font-mono text-[11px] text-[#5b6876]">
            <span>Progresso: {p?.feitas || 0}/{p?.total || 0}</span>
            <span className="font-semibold text-[#2c4a8a]">{pct}%</span>
          </div>
          <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#eae8dd]">
            <div className="h-full rounded-full bg-gradient-to-r from-[#2c4a8a] to-[#2f7d4f]" style={{ width: `${pct}%` }} />
          </div>
        </div>
        <div className="flex-1 space-y-1.5 overflow-y-auto p-3 text-xs">
          {prontas.map((l) => {
            const n = String(l.n).padStart(2, '0');
            const feita = resumo.concluidas.has(l.id);
            if (l.id === atual) {
              return (
                <Link key={l.id} href={`${base}/guia/licao/${l.id}`} onClick={fechar} className="flex flex-col gap-1 rounded-xl border border-l-4 border-[#d9d3c7] border-l-[#c8553d] bg-white p-2.5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 font-bold text-[#1d232b]"><span className="font-mono text-[11px] text-[#c8553d]">{n}.</span><span>{l.curto}</span></div>
                    <span className="rounded bg-[#c8553d]/10 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#c8553d]">{feita ? 'Concluída' : 'Atual'}</span>
                  </div>
                  <span className="pl-5 text-[10px] text-[#5b6876]">{l.sub}</span>
                </Link>
              );
            }
            if (feita) {
              return (
                <Link key={l.id} href={`${base}/guia/licao/${l.id}`} onClick={fechar} className="flex items-center justify-between rounded-xl p-2 text-[#5b6876] transition-colors hover:bg-white/60">
                  <div className="flex items-center gap-2"><span className="font-mono text-[11px] text-[#818177]">{n}.</span><span className="line-through decoration-[#818177]/60">{l.titulo}</span></div>
                  <span className="material-symbols-outlined text-[16px] text-[#2f7d4f]">check_circle</span>
                </Link>
              );
            }
            const ehProxima = proxima?.id === l.id;
            const livre = l.n === 1 || estudo.some((e) => e.licao === l.id) || resumo.concluidas.has(prontas.find((x) => x.n === l.n - 1)?.id || '');
            if (!livre) {
              return (
                <div key={l.id} className="flex items-center justify-between rounded-xl p-2 text-[#818177] opacity-60" title="Conclua a lição anterior para liberar">
                  <div className="flex items-center gap-2"><span className="font-mono text-[11px]">{n}.</span><span>{l.titulo}</span></div>
                  <span className="material-symbols-outlined text-[14px]">lock</span>
                </div>
              );
            }
            return (
              <Link key={l.id} href={`${base}/guia/licao/${l.id}`} onClick={fechar}
                className={`flex items-center justify-between rounded-xl p-2 transition-colors ${ehProxima ? 'border border-[#2c4a8a]/20 bg-[#2c4a8a]/5 font-medium text-[#2c4a8a] hover:bg-[#2c4a8a]/10' : 'text-[#5b6876] hover:bg-white/60'}`}>
                <div className="flex items-center gap-2"><span className={`font-mono text-[11px] ${ehProxima ? 'font-bold' : 'text-[#818177]'}`}>{n}.</span><span>{l.titulo}</span></div>
                <span className="material-symbols-outlined text-[16px]">{ehProxima ? 'arrow_forward' : 'radio_button_unchecked'}</span>
              </Link>
            );
          })}
          {(t.planejadas || []).map((titulo, i) => (
            <div key={titulo} className="flex items-center justify-between rounded-xl p-2 text-[#818177] opacity-60" title="Em preparação">
              <div className="flex items-center gap-2"><span className="font-mono text-[11px]">{String(prontas.length + i + 1).padStart(2, '0')}.</span><span>{titulo}</span></div>
              <span className="material-symbols-outlined text-[14px]">edit_note</span>
            </div>
          ))}
        </div>
        <div className="flex items-center justify-between border-t border-[#d9d3c7] bg-white/50 p-3 text-[10px] text-[#5b6876]">
          <span>{prontas.length} prontas{t.planejadas?.length ? ` · ${t.planejadas.length} em preparação` : ''}</span>
          <span className="font-mono">{t.nivel}</span>
        </div>
      </aside>
    </>
  );
}

/** Modal "Lição concluída". */
export function ModalConcluida({ licao, resumo, proxima, base, fechar }: { licao: Licao; resumo: Resumo; proxima: Licao | null; base: string; fechar: () => void }) {
  useEsc(true, fechar);
  const t = trilhaDe(licao.trilha)!;
  const p = resumo.porTrilha[licao.trilha];
  const pctAntes = p.total ? Math.round(((p.feitas - 1) / p.total) * 100) : 0;
  const pct = p.pct;
  return (
    <>
      <Fundo onClick={fechar} />
      <div className="pointer-events-none fixed inset-0 z-[61] flex items-center justify-center p-4">
        <div className="pointer-events-auto relative flex w-full max-w-[540px] flex-col overflow-hidden rounded-[20px] border border-[#d9d3c7] bg-white p-7 shadow-[0_24px_48px_-12px_rgba(29,35,43,0.18),0_4px_16px_rgba(44,74,138,0.08)]" role="dialog" aria-modal aria-label="Lição concluída">
          <div className="absolute left-0 right-0 top-0 h-1.5 bg-gradient-to-r from-[#2c4a8a] via-[#c8553d] to-[#2f7d4f]" />
          <div className="pointer-events-none absolute right-14 top-5 -rotate-12 select-none">
            <div className="hl-hanko flex h-16 w-16 flex-col items-center justify-center rounded-full opacity-85">
              <span className="font-hl-serif text-sm font-bold leading-none tracking-widest text-[#c8553d]">完</span>
              <span className="mt-0.5 font-hl-serif text-sm font-bold leading-none tracking-widest text-[#c8553d]">了</span>
              <span className="mt-0.5 font-mono text-[7px] font-bold uppercase tracking-tighter text-[#c8553d]">KANRYŌ</span>
            </div>
          </div>
          <button type="button" onClick={fechar} className="absolute right-4 top-4 rounded-lg p-1.5 text-[#818177] transition-colors hover:bg-[#f6f4ea] hover:text-[#1d232b]" aria-label="Fechar">
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
          <div className="mb-2 flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full border border-[#2f7d4f]/20 bg-[#2f7d4f]/10 px-2.5 py-0.5 font-mono text-xs font-semibold text-[#2f7d4f]">
              <span className="material-symbols-outlined text-[13px]">verified</span>
              Lição {String(licao.n).padStart(2, '0')} de {String(p.total).padStart(2, '0')}
            </span>
            <span className="font-mono text-xs text-[#818177]">{t.nome}</span>
          </div>
          <h2 className="pr-20 text-xl font-extrabold tracking-tight text-[#1d232b]">Lição {licao.n} concluída: {licao.curto}</h2>
          <p className="mt-0.5 text-xs font-medium text-[#5b6876]">{licao.sub}.</p>
          <div className="mt-4 flex items-start gap-3 rounded-xl border border-[#d9d3c7] bg-[#fcf9f0] p-3.5">
            <div className="mt-0.5 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-[#2c4a8a]/10 text-[#2c4a8a]">
              <span className="material-symbols-outlined text-[18px]">lightbulb</span>
            </div>
            <div>
              <h4 className="text-xs font-bold text-[#1d232b]">Conceito fixado com sucesso:</h4>
              <p className="mt-0.5 text-xs leading-relaxed text-[#5b6876]">{licao.fixado}</p>
            </div>
          </div>
          <div className="mt-4">
            <span className="mb-2 block font-mono text-[11px] font-semibold uppercase tracking-wider text-[#818177]">Conhecimentos validados</span>
            <div className="flex flex-wrap gap-2">
              {licao.conceitos.map((c, i) => (
                <span key={c} className="inline-flex items-center gap-1.5 rounded-lg border border-[#d9d3c7] bg-white px-3 py-1 font-mono text-xs text-[#1d232b] shadow-sm">
                  <span className={`h-1.5 w-1.5 rounded-full ${['bg-[#2c4a8a]', 'bg-[#2f7d4f]', 'bg-[#c8553d]'][i % 3]}`} />{c}
                </span>
              ))}
            </div>
          </div>
          <div className="mt-5 space-y-3 rounded-xl border border-[#d9d3c7] bg-white p-3">
            <div>
              <div className="mb-1 flex items-center justify-between font-mono text-xs">
                <span className="font-medium text-[#5b6876]">{t.nome} · {p.feitas} de {p.total} lições</span>
                <span className="font-bold text-[#2c4a8a]">{pct}%</span>
              </div>
              <div className="flex h-2 w-full overflow-hidden rounded-full bg-[#eae8dd]">
                <div className="h-full bg-[#2c4a8a]" style={{ width: `${Math.max(0, pctAntes)}%` }} />
                <div className="h-full bg-[#2f7d4f]" style={{ width: `${Math.max(0, pct - pctAntes)}%` }} />
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
              <div className="flex items-center gap-1.5 rounded-lg bg-[#c8553d]/10 px-2.5 py-1 font-bold text-[#c8553d]">
                <span>🔥</span><span>{resumo.sequencia} {resumo.sequencia === 1 ? 'dia' : 'dias seguidos'} de estudo</span>
              </div>
              <div className="flex items-center gap-1.5 rounded-lg bg-[#2c4a8a]/10 px-2.5 py-1 font-mono font-bold text-[#2c4a8a]">
                <span className="material-symbols-outlined text-[15px]">military_tech</span><span>+50 XP de laboratório</span>
              </div>
            </div>
          </div>
          <div className="mt-6 flex items-center justify-between gap-3">
            <button type="button" onClick={fechar} className="flex-1 rounded-xl border border-[#d9d3c7] px-4 py-2.5 text-center text-xs font-bold text-[#5b6876] transition-all hover:bg-[#f6f4ea] hover:text-[#1d232b] active:scale-[0.98]">
              Rever a lição
            </button>
            {proxima ? (
              <Link href={`${base}/guia/licao/${proxima.id}`} onClick={fechar} className="flex flex-[1.6] items-center justify-center gap-1.5 rounded-xl bg-[#2c4a8a] px-4 py-2.5 text-xs font-bold tracking-tight text-white shadow-md transition-all hover:bg-[#233b6e] active:scale-[0.98]">
                <span>Próxima lição: {proxima.curto}</span><span className="material-symbols-outlined text-[16px]">chevron_right</span>
              </Link>
            ) : (
              <Link href={`${base}/guia`} onClick={fechar} className="flex flex-[1.6] items-center justify-center gap-1.5 rounded-xl bg-[#2c4a8a] px-4 py-2.5 text-xs font-bold tracking-tight text-white shadow-md transition-all hover:bg-[#233b6e] active:scale-[0.98]">
                <span>Voltar à estante</span><span className="material-symbols-outlined text-[16px]">chevron_right</span>
              </Link>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
