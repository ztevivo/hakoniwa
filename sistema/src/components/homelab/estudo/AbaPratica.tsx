'use client';

// Aba "Na prática" da lição: a configuração real, passo a passo, com a cena mostrando onde se mexe.
// Desenho: docs/stitch-telas/homelab-redesign/html/licao-na-pratica.html (Drive: HOMELAB > Tela Stitch > trilhas).

import { IconeSoftware, temMarca } from '../IconeSoftware';
import type { Licao, Pratica } from './guias';
import { CenaIsometrica } from './cena';

export function AbaPratica({ licao, p, atual, setAtual, feitos, marcar }: {
  licao: Licao; p: Pratica; atual: number; setAtual: (i: number) => void; feitos: number[]; marcar: (i: number) => void;
}) {
  const st = p.passos[atual];
  const total = p.passos.length;
  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
      {/* Coluna esquerda: cena + antes/depois */}
      <section className="space-y-6 lg:col-span-7">
        <div className="relative overflow-hidden rounded-[20px] border border-[#d9d3c7] bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#eae8dd] pb-4">
            <div className="flex items-center gap-2.5">
              <span className="rounded-md border border-[#c8553d]/20 bg-[#fdf2f0] px-2.5 py-1 font-mono text-xs font-bold tracking-wide text-[#c8553d]">CENA · PASSO {atual + 1} DE {total}</span>
              <div className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#2f7d4f]" /><span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#5b6876]">Sincronizada com o passo</span></div>
            </div>
            <div className="rounded border border-[#d9d3c7] bg-[#f6f4ea] px-2 py-0.5 font-mono text-[10px] text-[#818177]">{licao.curto.toUpperCase()}</div>
          </div>
          <div className="relative mt-3 flex aspect-[16/11] w-full items-center justify-center overflow-hidden rounded-xl border border-[#d9d3c7]/60 bg-gradient-to-b from-[#fcf9f0] to-[#f6f3ec]">
            <div className="pointer-events-none absolute inset-0 opacity-40" style={{ backgroundImage: 'radial-gradient(#818177 0.75px, transparent 0.75px)', backgroundSize: '16px 16px' }} />
            <div className="h-full w-full px-2 pb-12 pt-2">
              <CenaIsometrica cena={licao.cena} ativo={st.foco?.no || null} onNo={() => undefined} etiquetas tags zoom={1} giro={0} foco={st.foco || null} />
            </div>
            <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between rounded-lg border border-[#d9d3c7] bg-white/95 px-3 py-1.5 text-xs shadow-sm">
              <span className="flex items-center gap-1.5 font-mono text-[11px] font-semibold text-[#2c4a8a]"><span className="material-symbols-outlined text-sm text-[#c8553d]">device_hub</span>Passo {atual + 1}: {st.titulo}</span>
              <div className="flex items-center gap-1.5 text-[#5b6876]">
                <button type="button" onClick={() => setAtual(Math.max(0, atual - 1))} disabled={atual === 0} className="rounded p-1 transition-colors hover:bg-[#f6f4ea] hover:text-[#1d232b] disabled:opacity-30" title="Passo anterior"><span className="material-symbols-outlined text-base">chevron_left</span></button>
                <button type="button" onClick={() => setAtual(Math.min(total - 1, atual + 1))} disabled={atual === total - 1} className="rounded p-1 transition-colors hover:bg-[#f6f4ea] hover:text-[#1d232b] disabled:opacity-30" title="Próximo passo"><span className="material-symbols-outlined text-base">chevron_right</span></button>
                <button type="button" onClick={() => setAtual(0)} className="rounded p-1 transition-colors hover:bg-[#f6f4ea] hover:text-[#1d232b]" title="Voltar ao primeiro passo"><span className="material-symbols-outlined text-base">restart_alt</span></button>
              </div>
            </div>
          </div>
        </div>
        <div className="rounded-[20px] border border-[#d9d3c7] bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-4 flex items-center gap-2"><span className="material-symbols-outlined text-[#2c4a8a]">sync_alt</span><h2 className="text-sm font-bold uppercase tracking-tight text-[#1d232b]">O que muda na rede depois deste passo</h2></div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-[#d9d3c7] bg-[#fcf9f0] p-4">
              <div className="mb-2 flex items-center justify-between"><span className="rounded-full bg-[#eae8dd] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#65655c]">Antes do passo</span><span className="material-symbols-outlined text-sm text-[#818177]">history</span></div>
              <p className="text-xs leading-relaxed text-[#5b6876]">{st.antes}</p>
            </div>
            <div className="rounded-xl border border-[#2f7d4f]/30 bg-[#e8f5ec]/50 p-4">
              <div className="mb-2 flex items-center justify-between"><span className="rounded-full bg-[#2f7d4f] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white">Depois do passo</span><span className="material-symbols-outlined text-sm text-[#2f7d4f]">verified</span></div>
              <p className="text-xs leading-relaxed text-[#1d232b]">{st.depois}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Coluna direita: roteiro */}
      <section className="space-y-6 lg:col-span-5">
        <div className="rounded-[20px] border border-[#d9d3c7] bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5 flex items-center justify-between border-b border-[#eae8dd] pb-3">
            <h2 className="font-mono text-xs font-extrabold uppercase tracking-wider text-[#5b6876]">Roteiro de configuração // {total} passos</h2>
            <span className="rounded bg-[#dce2f9] px-2 py-0.5 text-xs font-semibold text-[#2c4a8a]">{feitos.length} de {total} feitos</span>
          </div>
          <div className="relative space-y-6 pl-6 before:absolute before:bottom-3 before:left-3 before:top-2 before:w-0.5 before:bg-[#d9d3c7]">
            {p.passos.map((ps, i) => {
              const feito = feitos.includes(i);
              if (i !== atual) {
                return (
                  <button key={i} type="button" onClick={() => setAtual(i)} className={`relative flex w-full items-start gap-3 pl-3 text-left ${feito ? '' : 'opacity-75 hover:opacity-100'}`}>
                    <span className={`absolute -left-6 top-0 flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ring-4 ring-white ${feito ? 'bg-[#2f7d4f] text-white' : 'border border-[#d9d3c7] bg-[#f6f4ea] text-[#818177]'}`}>{feito ? '✓' : i + 1}</span>
                    <div className="flex w-full items-baseline justify-between gap-2">
                      <div><h3 className={`text-xs ${feito ? 'font-bold text-[#1d232b]' : 'font-semibold text-[#5b6876]'}`}>{i + 1}. {ps.titulo}</h3><p className="text-[11px] text-[#818177]">{ps.onde.join(' › ')}</p></div>
                      <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${feito ? 'border border-[#2f7d4f]/20 bg-[#e8f5ec] text-[#2f7d4f]' : 'border border-[#d9d3c7] bg-[#f6f4ea] font-medium text-[#818177]'}`}>{feito ? 'Feito' : i === atual + 1 ? 'A seguir' : 'Pendente'}</span>
                    </div>
                  </button>
                );
              }
              return (
                <div key={i} className="relative flex items-start gap-3">
                  <span className="absolute -left-6 top-0 flex h-6 w-6 items-center justify-center rounded-full border border-[#c8553d] bg-[#2c4a8a] text-xs font-bold text-white shadow-sm ring-4 ring-[#fdf2f0]">{feito ? '✓' : i + 1}</span>
                  <div className="relative w-full rounded-xl border-2 border-[#2c4a8a]/40 bg-[#fcf9f0] p-4 shadow-sm">
                    <div className="absolute -top-2.5 right-4 rounded bg-[#c8553d] px-2 py-0.5 font-mono text-[9px] font-extrabold uppercase text-white shadow-sm">{feito ? 'Feito' : 'Agora'}</div>
                    <h3 className="mb-3 text-sm font-extrabold text-[#2c4a8a]">{i + 1}. {ps.titulo}</h3>
                    <div className="mb-3.5">
                      <span className="mb-1 block text-[10px] font-bold uppercase text-[#818177]">Onde configurar:</span>
                      <div className="flex flex-wrap items-center gap-1 rounded-lg border border-[#d9d3c7] bg-white p-1.5 font-mono text-[11px] text-[#1d232b] shadow-sm">
                        {ps.onde.map((o, k) => (
                          <span key={k} className="flex items-center gap-1">
                            {k > 0 && <span className="text-[#bbbaaf]">›</span>}
                            <span className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 ${k === ps.onde.length - 1 ? 'bg-[#c8553d]/15 font-bold text-[#c8553d]' : k === 0 ? 'bg-[#eae8dd] font-semibold text-[#2c4a8a]' : 'bg-[#eae8dd]'}`}>{k === 0 && temMarca(o) && <IconeSoftware nome={o} tamanho={14} moldura={false} />}{o}</span>
                          </span>
                        ))}
                      </div>
                    </div>
                    {ps.tabela && (
                      <div className="mb-4">
                        <span className="mb-1.5 block text-[10px] font-bold uppercase text-[#818177]">O que configurar:</span>
                        <div className="overflow-x-auto rounded-lg border border-[#d9d3c7] bg-white text-xs shadow-sm">
                          <table className="w-full border-collapse text-left">
                            <thead><tr className="border-b border-[#d9d3c7] bg-[#f6f4ea] text-[10px] font-bold uppercase text-[#5b6876]">{ps.tabela.colunas.map((c) => <th key={c} className="px-2 py-1.5">{c}</th>)}</tr></thead>
                            <tbody className="divide-y divide-[#eae8dd] font-mono text-[11px]">
                              {ps.tabela.linhas.map((l, k) => (
                                <tr key={k} className={k === ps.tabela!.destaque ? 'border-l-4 border-l-[#c8553d] bg-[#fdf2f0] font-semibold' : k % 2 ? 'bg-[#fcf9f0]/40' : ''}>
                                  {l.map((c, j) => <td key={j} className={`px-2 py-1.5 ${k === ps.tabela!.destaque ? (j === 0 || j === l.length - 1 ? 'font-bold text-[#c8553d]' : 'text-[#1d232b]') : 'text-[#5b6876]'}`}>{/^(Tronco|Acesso)$/.test(c) ? <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${c === 'Tronco' ? 'bg-[#2c4a8a] text-white' : 'bg-[#eae8dd] text-[#1d232b]'}`}>{c}</span> : c}</td>)}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                    {ps.itens && (
                      <ul className="mb-4 space-y-1.5 text-xs text-[#1d232b]">{ps.itens.map((t) => <li key={t} className="flex items-start gap-2"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#2c4a8a]" /><span>{t}</span></li>)}</ul>
                    )}
                    <div className="mb-3.5 flex items-start gap-2.5 rounded-xl border border-[#b86a04]/30 bg-[#fff8eb] p-3">
                      <span className="material-symbols-outlined mt-0.5 shrink-0 text-lg text-[#b86a04]">lightbulb</span>
                      <div className="text-xs leading-relaxed text-[#1d232b]"><strong className="mb-0.5 block text-[#b86a04]">Por que assim:</strong>{ps.porque}</div>
                    </div>
                    <div className="mb-3.5 overflow-hidden rounded-xl border border-[#2c3245] bg-[#1a1e29] p-3 text-white shadow-sm">
                      <div className="mb-2 flex items-center justify-between border-b border-[#2c3245] pb-2">
                        <div className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#af3d3b]" /><span className="h-2.5 w-2.5 rounded-full bg-[#b86a04]" /><span className="h-2.5 w-2.5 rounded-full bg-[#2f7d4f]" /><span className="ml-2 font-mono text-[10px] font-bold tracking-wider text-[#bbbaaf]">COMO CONFERIR{ps.conferir.titulo ? ` · ${ps.conferir.titulo.toUpperCase()}` : ''}</span></div>
                        <span className="rounded border border-[#2f7d4f]/40 bg-[#2f7d4f]/20 px-1.5 py-0.5 text-[9px] font-bold uppercase text-[#5fbf86]">resultado esperado</span>
                      </div>
                      <div className="space-y-1 font-mono text-[11px]">
                        {ps.conferir.comando && <div className="text-[#9bb7ff]"><span className="text-[#5fbf86]">$</span> {ps.conferir.comando}</div>}
                        <div className="rounded bg-black/30 p-1.5 text-[10.5px] leading-tight text-[#5fbf86]">{ps.conferir.resultado}</div>
                      </div>
                    </div>
                    {ps.erro && (
                      <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-[#c8553d]/30 bg-[#fdf2f0] p-3">
                        <span className="material-symbols-outlined mt-0.5 shrink-0 text-lg text-[#c8553d]">warning</span>
                        <div className="text-xs leading-relaxed text-[#1d232b]"><strong className="mb-0.5 block text-[#c8553d]">Erro comum:</strong>{ps.erro}</div>
                      </div>
                    )}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#eae8dd] pt-2">
                      <button type="button" onClick={() => setAtual(Math.max(0, i - 1))} disabled={i === 0} className="inline-flex items-center gap-1 rounded-lg border border-[#d9d3c7] bg-white px-3 py-1.5 text-xs font-semibold text-[#5b6876] shadow-sm transition-all hover:text-[#1d232b] disabled:opacity-40"><span className="material-symbols-outlined text-xs">chevron_left</span>Passo anterior</button>
                      <div className="flex items-center gap-2">
                        <button type="button" onClick={() => marcar(i)} className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold shadow-sm transition-all active:scale-[0.98] ${feito ? 'border border-[#2f7d4f]/40 bg-[#e8f5ec] text-[#2f7d4f]' : 'bg-[#2c4a8a] text-white hover:bg-[#1d3d7c]'}`}>
                          <span>{feito ? 'Feito (desmarcar)' : 'Marcar passo como feito'}</span><span className="font-bold">✓</span>
                        </button>
                        {i < total - 1 && <button type="button" onClick={() => setAtual(i + 1)} className="inline-flex items-center gap-1 rounded-lg bg-[#eae8dd] px-3 py-1.5 text-xs font-semibold text-[#1d232b] transition-all hover:bg-[#d9d3c7]">Próximo passo<span className="material-symbols-outlined text-xs">chevron_right</span></button>}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
