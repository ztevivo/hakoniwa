'use client';

// Mundo Rede · História da Casa (nov10). Desenho: docs/stitch-telas/homelab-redesign/html/mundo-rede-historia.html,
// com a gaveta "Escolher história" (sobreposicoes.html) e o modal "Raio-x do aparelho" (raio-x-aparelho.html).
// Cada história conta o trajeto real de um pacote pela casa, passo a passo.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import type { Projeto } from '@/types/homelab';
import { criarLembrete } from '@/lib/supabase/homelab';
import { CATEGORIAS, CHIP_COR, HISTORIAS, LIGAS, MUNDOS, NOS, OSI, type Camada, type Categoria, type Historia, type Mundo } from './historias';
import { licaoPorId } from './guias';
import { ModalRaioX } from './ModalRaioX';
import { raioxDe } from './raiox';
import { Fundo, useEsc } from './Sobreposicoes';

const VISTAS_KEY = 'hl-historias-vistas';
const lerVistas = (): string[] => { try { return JSON.parse(localStorage.getItem(VISTAS_KEY) || '[]'); } catch { return []; } };
const gravarVistas = (v: string[]) => { try { localStorage.setItem(VISTAS_KEY, JSON.stringify(v)); } catch { /* sem armazenamento */ } };

export function MundoRede({ projeto }: { projeto: Projeto }) {
  const base = `/homelab/${projeto.id}`;
  const [mundo, setMundo] = useState<Mundo>('rede');
  const [hid, setHid] = useState(HISTORIAS[0].id);
  const [passo, setPasso] = useState(0);
  const [vista, setVista] = useState<'mapa' | 'escada'>('mapa');
  const [camadas, setCamadas] = useState<Set<Camada>>(new Set());
  const [raioCabos, setRaioCabos] = useState(false);
  const [tocando, setTocando] = useState(false);
  const [vel, setVel] = useState(1);
  const [gaveta, setGaveta] = useState(false);
  const [raiox, setRaiox] = useState<string | null>(null);
  const [foco, setFoco] = useState<string | null>(null);
  const [vistas, setVistas] = useState<string[]>([]);
  const svg = useRef<SVGSVGElement>(null);

  const h = HISTORIAS.find((x) => x.id === hid)!;
  const st = h.passos[passo];
  const total = h.passos.length;
  const doMundo = HISTORIAS.filter((x) => x.mundos.includes(mundo));

  useEffect(() => { setVistas(lerVistas()); }, []);
  useEffect(() => {
    if (passo === total - 1 && !vistas.includes(h.id)) { const v = [...vistas, h.id]; setVistas(v); gravarVistas(v); }
  }, [passo, total, h.id, vistas]);
  useEffect(() => {
    if (!tocando) return;
    const t = setTimeout(() => { if (passo < total - 1) setPasso(passo + 1); else setTocando(false); }, 3200 / vel);
    return () => clearTimeout(t);
  }, [tocando, passo, total, vel]);

  const escolher = useCallback((id: string) => { setHid(id); setPasso(0); setTocando(false); setGaveta(false); setFoco(null); }, []);
  function trocarMundo(m: Mundo) {
    setMundo(m);
    const prim = HISTORIAS.find((x) => x.mundos.includes(m));
    if (prim && !h.mundos.includes(m)) escolher(prim.id);
  }
  const toggleCamada = (c: Camada) => setCamadas((s) => { const n = new Set(s); if (n.has(c)) n.delete(c); else n.add(c); return n; });
  const linhas = h.passos.map((p, i) => ({ p, i })).filter(({ p }) => !camadas.size || camadas.has(p.l));
  const presentes = new Set(h.passos.map((p) => p.l));

  function exportar() {
    if (!svg.current) return;
    const blob = new Blob([new XMLSerializer().serializeToString(svg.current)], { type: 'image/svg+xml' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `mundo-rede-${h.id}-passo-${passo + 1}.svg`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  const lic = st.licao ? licaoPorId(st.licao) : undefined;
  const ultimoNo = st.p[st.p.length - 1];
  const origem = NOS[st.p[0]];
  const destino = NOS[ultimoNo];

  return (
    <div className="pb-8 pt-4">
      {/* 1. Topo e mundos */}
      <section className="mb-6">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 font-mono text-xs font-medium text-[#5b6876]">
            <span className="font-semibold text-[#1d232b]">箱庭</span><span>·</span><span>Mundos</span><span>›</span>
            <span className="font-semibold text-[#2c4a8a]">{MUNDOS.find((m) => m.id === mundo)?.nome}</span>
            <span className="inline-flex items-center rounded border border-[#c8553d]/20 bg-[#c8553d]/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#c8553d]">{projeto.nome} // {mundo}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-[#5b6876]">História em foco:</span>
            <button type="button" onClick={() => setGaveta(true)} className="inline-flex max-w-[22rem] items-center gap-2 rounded-xl border border-[#d9d3c7] bg-white px-3 py-1.5 text-xs font-semibold text-[#1d232b] shadow-sm transition hover:border-[#818177]">
              <span className="h-2 w-2 shrink-0 rounded-full bg-[#2f7d4f]" />
              <span className="truncate">{h.t}</span>
              <span className="hidden shrink-0 rounded bg-[#f6f4ea] px-1.5 py-0.5 font-mono text-[10px] text-[#5b6876] sm:inline">História {String(HISTORIAS.indexOf(h) + 1).padStart(2, '0')} · {total} passos</span>
              <span className="material-symbols-outlined text-[16px] text-[#5b6876]">arrow_drop_down</span>
            </button>
          </div>
        </div>
        <div className="flex flex-col justify-between gap-4 border-b border-[#d9d3c7] pb-4 md:flex-row md:items-end">
          <div>
            <div className="flex flex-wrap items-baseline gap-3">
              <h1 className="text-3xl font-extrabold tracking-tight text-[#1d232b] md:text-4xl">Mundo {MUNDOS.find((m) => m.id === mundo)?.nome}</h1>
              <span className="select-none text-3xl font-light text-[#2c4a8a]/60 md:text-4xl">網</span>
              <span className="rounded border border-[#d9d3c7] bg-[#f6f4ea] px-2 py-0.5 font-mono text-xs text-[#5b6876]">{doMundo.length} histórias</span>
            </div>
            <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-[#5b6876]">A infraestrutura da casa contada pelo trajeto real dos pacotes. Explore os cabos, o isolamento das VLANs e os serviços da casa.</p>
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-[#d9d3c7] bg-white px-3 py-1.5 text-xs shadow-sm">
            <span className="h-2 w-2 rounded-full bg-[#2f7d4f]" />
            <span className="font-medium text-[#5b6876]">VLANs:</span>
            <span className="font-bold text-[#1d232b]">10 servidores · 20 IoT · 30 pessoal · 40 visitas · 50 lab</span>
          </div>
        </div>
        <div className="flex items-center gap-2 overflow-x-auto py-3">
          {MUNDOS.map((m) => {
            const n = HISTORIAS.filter((x) => x.mundos.includes(m.id)).length;
            const at = m.id === mundo;
            return (
              <button key={m.id} type="button" onClick={() => trocarMundo(m.id)} title={n ? `${n} histórias` : 'Nenhuma história ainda'}
                className={`inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition ${at ? 'bg-[#2c4a8a] text-white shadow-sm' : `border border-[#d9d3c7] bg-white text-[#1d232b] hover:border-[#818177] ${n ? '' : 'opacity-50'}`}`}>
                <span className={`material-symbols-outlined text-[18px] ${at ? '' : 'text-[#5b6876]'}`}>{m.icone}</span><span>{m.nome}</span>
              </button>
            );
          })}
        </div>
      </section>

      {doMundo.length === 0 ? (
        <div className="rounded-[20px] border border-dashed border-[#d9d3c7] bg-white/70 p-10 text-center">
          <span className="material-symbols-outlined text-[32px] text-[#818177]">auto_stories</span>
          <p className="mt-2 text-sm font-semibold text-[#1d232b]">Nenhuma história no mundo {MUNDOS.find((m) => m.id === mundo)?.nome} ainda</p>
          <p className="mt-1 text-xs text-[#5b6876]">As histórias deste mundo entram junto com os guias dele. Sugira uma pela gaveta de histórias.</p>
          <button type="button" onClick={() => setGaveta(true)} className="mt-4 rounded-xl bg-[#2c4a8a] px-4 py-2 text-xs font-semibold text-white">Ver todas as histórias</button>
        </div>
      ) : (<>
      {/* 2. Controles */}
      <section className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#d9d3c7] bg-white p-3 shadow-sm">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center rounded-xl border border-[#d9d3c7] bg-[#f6f4ea] p-1 text-xs font-semibold">
            <button type="button" onClick={() => setVista('mapa')} className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 ${vista === 'mapa' ? 'bg-white text-[#2c4a8a] shadow-sm' : 'text-[#5b6876] hover:text-[#1d232b]'}`}><span className="material-symbols-outlined text-[16px]">map</span><span>Mapa isométrico</span></button>
            <button type="button" onClick={() => setVista('escada')} className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 ${vista === 'escada' ? 'bg-white text-[#2c4a8a] shadow-sm' : 'text-[#5b6876] hover:text-[#1d232b]'}`}><span className="material-symbols-outlined text-[16px]">schema</span><span>Sequência (escada)</span></button>
          </div>
          <div className="hidden h-5 w-px bg-[#d9d3c7] sm:block" />
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-medium text-[#5b6876]">Camada OSI:</span>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5, 6, 7].map((n) => {
                const c = (Object.keys(OSI) as Camada[]).find((k) => OSI[k].n === n);
                const tem = c && presentes.has(c);
                const sel = c && camadas.has(c);
                const atual = c === st.l;
                return (
                  <button key={n} type="button" disabled={!tem} onClick={() => c && toggleCamada(c)} title={c ? `${OSI[c].nome}${tem ? '' : ' (não aparece nesta história)'}` : 'Não aparece nas histórias'}
                    className={`h-6 w-6 rounded-md font-mono text-[11px] ${atual ? 'bg-[#2f7d4f] font-bold text-white shadow-sm' : sel ? 'border border-[#2c4a8a]/30 bg-[#2c4a8a]/10 font-bold text-[#2c4a8a]' : tem ? 'font-medium text-[#1d232b] hover:bg-[#f6f4ea]' : 'text-[#bbbaaf]'}`}>{n}</button>
                );
              })}
            </div>
            <span className="ml-1 hidden font-mono text-[11px] font-semibold text-[#2f7d4f] md:inline">({OSI[st.l].nome}{camadas.size ? ` · filtro: ${Array.from(camadas).map((c) => OSI[c].n).join(', ')}` : ''})</span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => setRaioCabos(!raioCabos)} className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${raioCabos ? 'border-[#2c4a8a]/30 bg-[#2c4a8a]/10 text-[#2c4a8a]' : 'border-[#d9d3c7] bg-[#f6f4ea] text-[#2c4a8a]'}`}>
            <span className="material-symbols-outlined text-[18px]">visibility</span><span>Raio-X (VLANs e cabos)</span><span className={`h-2 w-2 rounded-full ${raioCabos ? 'bg-[#2f7d4f]' : 'bg-[#bbbaaf]'}`} />
          </button>
          <button type="button" onClick={exportar} className="rounded-xl border border-[#d9d3c7] p-1.5 text-[#5b6876] hover:bg-[#f6f4ea]" title="Exportar o desenho (SVG)"><span className="material-symbols-outlined text-[18px]">download</span></button>
        </div>
      </section>

      {/* 3. Mapa + passo atual */}
      <div className="mb-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="rounded-[20px] border border-[#d9d3c7] bg-white p-5 shadow-sm lg:col-span-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#d9d3c7] pb-3">
            <div className="flex items-center gap-2.5"><span className="h-2.5 w-2.5 rounded-sm bg-[#c8553d]" /><h2 className="text-sm font-bold uppercase tracking-tight text-[#1d232b]">{vista === 'mapa' ? 'Mapa isométrico · desenho técnico da casa' : 'Sequência · quem fala com quem'}</h2></div>
            <div className="flex items-center gap-2 font-mono text-[11px] text-[#5b6876]"><span className="inline-block h-2 w-2 rounded-full bg-[#2f7d4f]" /><span>TRAJETO PASSO {String(passo + 1).padStart(2, '0')} ATIVO</span><span className="text-[#818177]">|</span><span>clique num aparelho</span></div>
          </div>
          <div className="relative h-[460px] w-full overflow-hidden rounded-xl border border-[#d9d3c7]/60 bg-[#fbf9f5]">
            <div className="pointer-events-none absolute inset-0 opacity-40" style={{ backgroundImage: 'linear-gradient(to right, #d9d3c7 1px, transparent 1px), linear-gradient(to bottom, #d9d3c7 1px, transparent 1px)', backgroundSize: '10px 10px' }} />
            {vista === 'mapa'
              ? <Mapa refSvg={svg} h={h} passo={passo} raio={raioCabos} foco={foco} onNo={(id) => { setFoco(id); if (raioxDe(NOS[id].host)) setRaiox(NOS[id].host!); }} />
              : <Escada h={h} passo={passo} onPasso={setPasso} />}
{vista === 'mapa' && (
            <div className="absolute right-3 top-3 flex items-center gap-1.5 rounded-lg border border-[#d9d3c7] bg-white/90 px-2.5 py-1 font-mono text-[11px] shadow-sm backdrop-blur">
              <span className={`h-2 w-2 animate-pulse rounded-full ${st.drop ? 'bg-[#c8553d]' : 'bg-[#2f7d4f]'}`} />
              <span className="font-semibold text-[#1d232b]">{st.pr}</span>
            </div>
            )}
            {foco && !raioxDe(NOS[foco].host) && (
              <div className="absolute bottom-3 left-3 max-w-xs rounded-xl border border-[#d9d3c7] bg-white/95 p-3 text-xs shadow-md">
                <div className="mb-1 flex items-center justify-between gap-2"><span className="font-bold text-[#1d232b]">{NOS[foco].t}</span><button type="button" onClick={() => setFoco(null)} aria-label="Fechar"><span className="material-symbols-outlined text-[16px] text-[#818177]">close</span></button></div>
                <p className="font-mono text-[11px] text-[#5b6876]">{NOS[foco].s}</p>
                <p className="mt-1 text-[#5b6876]">{NOS[foco].info}</p>
              </div>
            )}
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#d9d3c7] pt-3.5">
            <span className="font-mono text-[11px] font-medium text-[#5b6876]">Legenda das camadas:</span>
            <div className="flex flex-wrap items-center gap-4">
              {(Object.keys(OSI) as Camada[]).map((c) => (
                <div key={c} className="flex items-center gap-1.5 font-mono text-[11px]"><span className="h-3 w-3 rounded-full" style={{ background: OSI[c].cor }} /><span className={st.l === c ? 'font-semibold text-[#1d232b]' : 'text-[#5b6876]'}>{OSI[c].n} · {OSI[c].nome}</span></div>
              ))}
            </div>
          </div>
        </div>

        <div className="rounded-[20px] border border-[#d9d3c7] bg-white p-5 shadow-sm lg:col-span-4">
          <div className="mb-4 flex items-center justify-between border-b border-[#d9d3c7] pb-3">
            <span className="inline-flex items-center gap-1 rounded-lg border border-[#2c4a8a]/20 bg-[#2c4a8a]/10 px-2.5 py-1 font-mono text-xs font-bold text-[#2c4a8a]">Passo {passo + 1} de {total}</span>
            <div className="flex items-center gap-1.5">
              {h.passos.map((_, i) => <button key={i} type="button" onClick={() => setPasso(i)} aria-label={`Passo ${i + 1}`} className={`h-1.5 rounded-full ${i === passo ? 'w-5 bg-[#2f7d4f] ring-2 ring-[#2f7d4f]/30' : i < passo ? 'w-4 bg-[#2c4a8a]' : 'w-4 bg-[#d9d3c7]'}`} />)}
            </div>
          </div>
          <div className="mb-4">
            <span className="font-mono text-[11px] font-bold uppercase tracking-wider" style={{ color: OSI[st.l].cor }}>Etapa atual · {st.pr}</span>
            <h3 className="mt-0.5 text-xl font-extrabold tracking-tight text-[#1d232b]">{st.t}</h3>
            <p className="mt-1 text-xs font-medium leading-snug text-[#2c4a8a]">{origem?.t} → {destino?.t}</p>
          </div>
          <p className="mb-4 rounded-xl bg-[#f6f4ea]/60 p-3 text-xs leading-relaxed text-[#5b6876]">{st.x}</p>
          {st.v && (
            <p className={`mb-4 rounded-xl px-3 py-2 text-xs font-bold ${st.v[0] === 'ok' ? 'bg-[#2f7d4f]/10 text-[#2f7d4f]' : 'bg-[#c8553d]/10 text-[#c8553d]'}`}>{st.v[0] === 'ok' ? '✓' : '✕'} {st.v[1]}</p>
          )}
          <div className="mb-4 overflow-hidden rounded-xl border border-[#d9d3c7] bg-white">
            <div className="flex items-center justify-between border-b border-[#d9d3c7] bg-[#f6f4ea] px-3 py-2"><span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#1d232b]">Ficha de inspeção L{OSI[st.l].n}</span><span className="material-symbols-outlined text-[16px] text-[#5b6876]">info</span></div>
            <div className="divide-y divide-[#d9d3c7]/60 font-mono text-xs">
              {Object.entries(st.f).map(([k, v]) => (
                <div key={k} className="flex items-start justify-between gap-2 p-2.5"><span className="text-[11px] text-[#5b6876]">{k}:</span><span className="text-right text-[11px] font-semibold text-[#1d232b]">{v}</span></div>
              ))}
            </div>
          </div>
          {lic && (
            <Link href={`${base}/guia/licao/${lic.id}`} className="group mb-4 flex items-center justify-between rounded-xl border border-[#d9d3c7] bg-[#f6f4ea] p-3 transition hover:border-[#2c4a8a]/40">
              <div className="flex items-center gap-2.5">
                <span className="material-symbols-outlined text-[20px] text-[#2c4a8a] transition group-hover:scale-110">menu_book</span>
                <div><span className="block text-xs font-semibold text-[#1d232b] group-hover:text-[#2c4a8a]">Estudar esta parte</span><span className="font-mono text-[10px] text-[#5b6876]">Guia › {lic.titulo} (Lição {lic.n})</span></div>
              </div>
              <span className="material-symbols-outlined text-[16px] text-[#5b6876] group-hover:text-[#2c4a8a]">arrow_forward</span>
            </Link>
          )}
          <div className="flex items-center justify-between border-t border-[#d9d3c7] pt-3">
            <button type="button" disabled={passo === 0} onClick={() => setPasso(passo - 1)} className="inline-flex items-center gap-1 rounded-xl border border-[#d9d3c7] px-3 py-2 text-xs font-semibold text-[#1d232b] hover:bg-[#f6f4ea] disabled:opacity-40"><span className="material-symbols-outlined text-[16px]">chevron_left</span><span>Anterior</span></button>
            {passo < total - 1 ? (
              <button type="button" onClick={() => setPasso(passo + 1)} className="inline-flex items-center gap-1.5 rounded-xl bg-[#2c4a8a] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#395697]"><span className="max-w-[11rem] truncate">Passo {passo + 2}: {h.passos[passo + 1].pr}</span><span className="material-symbols-outlined text-[16px]">chevron_right</span></button>
            ) : (
              <button type="button" onClick={() => setGaveta(true)} className="inline-flex items-center gap-1.5 rounded-xl bg-[#2f7d4f] px-4 py-2 text-xs font-semibold text-white shadow-sm"><span>Escolher outra história</span><span className="material-symbols-outlined text-[16px]">chevron_right</span></button>
            )}
          </div>
        </div>
      </div>

      {/* 4. Fluxo de pacotes */}
      <section className="rounded-[20px] border border-[#d9d3c7] bg-white p-5 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-4 border-b border-[#d9d3c7] pb-4">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2"><span className="material-symbols-outlined text-[20px] text-[#2c4a8a]">data_array</span><h2 className="text-sm font-bold uppercase tracking-tight text-[#1d232b]">Fluxo de pacotes (inspeção)</h2></div>
            <span className="rounded border border-[#d9d3c7] bg-[#f6f4ea] px-2 py-0.5 font-mono text-xs text-[#5b6876]">{linhas.length} de {total} passos</span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-1 rounded-lg border border-[#d9d3c7] bg-[#f6f4ea] p-1 font-mono text-xs">
              {[0.5, 1, 2].map((v) => <button key={v} type="button" onClick={() => setVel(v)} className={`rounded px-2 py-0.5 ${vel === v ? 'bg-white font-bold text-[#2c4a8a] shadow-sm' : 'text-[#5b6876] hover:text-[#1d232b]'}`}>{String(v).replace('.', ',')}×</button>)}
            </div>
            <div className="flex items-center gap-1.5">
              <button type="button" onClick={() => setPasso(Math.max(0, passo - 1))} className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#d9d3c7] hover:bg-[#f6f4ea]" title="Recuar"><span className="material-symbols-outlined text-[18px]">skip_previous</span></button>
              <button type="button" onClick={() => { if (passo === total - 1 && !tocando) setPasso(0); setTocando(!tocando); }} className="inline-flex items-center gap-1 rounded-lg bg-[#2c4a8a] px-3 py-1.5 text-xs font-semibold text-white">
                <span className="material-symbols-outlined text-[16px]">{tocando ? 'pause' : 'play_arrow'}</span><span>{tocando ? 'Pausar' : 'Reproduzir'}</span>
              </button>
              <button type="button" onClick={() => setPasso(Math.min(total - 1, passo + 1))} className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#d9d3c7] hover:bg-[#f6f4ea]" title="Avançar passo"><span className="material-symbols-outlined text-[18px]">skip_next</span></button>
              <button type="button" onClick={() => { setPasso(0); setTocando(false); }} className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#d9d3c7] hover:bg-[#f6f4ea]" title="Reiniciar"><span className="material-symbols-outlined text-[18px]">replay</span></button>
            </div>
            <div className="flex items-center gap-2 rounded-lg bg-[#f6f4ea] px-3 py-1.5 font-mono text-xs"><span className="text-[#5b6876]">Andamento:</span><span className="font-bold text-[#2f7d4f]">{passo + 1} / {total}</span></div>
          </div>
        </div>
        <div className="overflow-x-auto rounded-xl border border-[#d9d3c7]">
          <table className="w-full text-left font-mono text-xs">
            <thead className="border-b border-[#d9d3c7] bg-[#f0eee4] text-[11px] uppercase tracking-wider text-[#5b6876]">
              <tr><th className="px-3 py-2.5">Nº</th><th className="px-3 py-2.5">Origem</th><th className="px-3 py-2.5">Destino</th><th className="px-3 py-2.5">Protocolo</th><th className="px-3 py-2.5">Info / mensagem técnica</th><th className="px-3 py-2.5 text-right">Camada</th></tr>
            </thead>
            <tbody className="divide-y divide-[#d9d3c7]/60">
              {linhas.map(({ p, i }) => {
                const at = i === passo;
                const de = NOS[p.p[0]], para = NOS[p.p[p.p.length - 1]];
                return (
                  <tr key={i} onClick={() => setPasso(i)} className={`cursor-pointer transition-colors ${at ? 'border-l-4 border-l-[#2f7d4f] bg-[#2f7d4f]/10 font-semibold' : i % 2 ? 'bg-[#f6f4ea]/30 hover:bg-[#f6f4ea]/60' : 'bg-white hover:bg-[#f6f4ea]/60'}`}>
                    <td className={`px-3 py-2.5 ${at ? 'font-bold text-[#2f7d4f]' : 'text-[#5b6876]'}`}><span className="flex items-center gap-1">{String(i + 1).padStart(2, '0')}{at && <span className="h-1.5 w-1.5 animate-ping rounded-full bg-[#2f7d4f]" />}</span></td>
                    <td className="px-3 py-2.5 text-[#1d232b]">{de?.t} <span className="text-[10px] text-[#5b6876]">{de?.s}</span></td>
                    <td className="px-3 py-2.5 text-[#2c4a8a]">{para?.t} <span className="text-[10px] text-[#5b6876]">{para?.s}</span></td>
                    <td className="px-3 py-2.5"><span className={`inline-block rounded px-1.5 py-0.5 text-[10px] font-bold ${p.drop ? 'bg-[#c8553d]/10 text-[#c8553d]' : ''}`} style={p.drop ? undefined : { background: `${OSI[p.l].cor}1a`, color: OSI[p.l].cor }}>{p.pr}</span></td>
                    <td className="px-3 py-2.5 text-[#1d232b]">{p.t}</td>
                    <td className="px-3 py-2.5 text-right text-[#5b6876]">L{OSI[p.l].n} · {OSI[p.l].nome}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
      </>)}

      {gaveta && <GavetaHistorias atual={h.id} vistas={vistas} mundo={mundo} projeto={projeto} escolher={escolher} fechar={() => setGaveta(false)} />}
      {raiox && <ModalRaioX host={raiox} onHost={setRaiox} fechar={() => { setRaiox(null); setFoco(null); }} />}
    </div>
  );
}

/** Mapa isométrico da casa (estilo do desenho do Stitch): andares, aparelhos e o trajeto do passo. */
function Mapa({ refSvg, h, passo, raio, foco, onNo }: { refSvg: React.RefObject<SVGSVGElement>; h: Historia; passo: number; raio: boolean; foco: string | null; onNo: (id: string) => void }) {
  const st = h.passos[passo];
  const cor = st.drop ? '#c8553d' : OSI[st.l].cor;
  const caminho = st.p.map((id) => NOS[id]).filter(Boolean);
  const d = caminho.map((n, i) => `${i ? 'L' : 'M'} ${n.x} ${n.y}`).join(' ');
  const naHistoria = new Set(h.passos.flatMap((p) => p.p));
  const noPasso = new Set(st.p);
  const meio = caminho[Math.floor((caminho.length - 1) / 2)];
  const meio2 = caminho[Math.min(caminho.length - 1, Math.floor((caminho.length - 1) / 2) + 1)];
  const fim = caminho[caminho.length - 1];
  const etq = st.pr.toUpperCase();
  return (
    <svg ref={refSvg} className="relative z-10 h-full w-full" fill="none" viewBox="0 0 740 440" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="hlPiso" x1="0%" x2="100%" y1="0%" y2="100%"><stop offset="0%" stopColor="#ffffff" /><stop offset="100%" stopColor="#f0eee4" /></linearGradient>
        <filter height="125%" id="hlSombra" width="120%" x="-10%" y="-10%"><feDropShadow dx="0" dy="2" floodColor="#1d232b" floodOpacity="0.08" stdDeviation="3" /></filter>
      </defs>
      {/* Pisos */}
      <Piso cx={300} cy={125} hw={235} hh={88} rot="ANDAR DE CIMA · RACK DE PAREDE" lx={150} ly={72} />
      <Piso cx={150} cy={318} hw={142} hh={92} rot="CASA · SALA E WI-FI" lx={70} ly={262} />
      <Piso cx={585} cy={318} hw={155} hh={98} rot="ESCRITÓRIO · RACKS TT" lx={520} ly={236} />
      <g opacity="0.9"><rect x="430" y="12" width="295" height="88" rx="12" fill="#ffffff" fillOpacity="0.6" stroke="#d9d3c7" strokeDasharray="4 4" /><text fill="#5b6876" fontFamily="JetBrains Mono, monospace" fontSize="10" fontWeight="700" letterSpacing="1" x="440" y="28">INTERNET</text></g>
      {/* Rack */}
      <g filter="url(#hlSombra)"><rect fill="#ffffff" height="140" rx="8" stroke="#bbbaaf" strokeWidth="1.5" width="182" x="464" y="236" />{[260, 284, 308, 332, 356].map((y) => <line key={y} stroke="#f0eee4" x1="464" x2="646" y1={y} y2={y} />)}</g>
      {/* Cabos */}
      {LIGAS.map((l, i) => {
        const a = NOS[l.a], b = NOS[l.b];
        if (!a || !b) return null;
        const dentroRack = a.z === 'rack' && b.z === 'rack' && l.tipo !== 'energia';
        return (
          <g key={i}>
            {!dentroRack && <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={l.tipo === 'energia' ? '#b86a04' : '#bbbaaf'} strokeWidth={l.tipo === 'wifi' ? 1.2 : 1.6} strokeDasharray={l.tipo === 'wifi' ? '2 4' : l.tipo === 'energia' ? '6 3' : undefined} opacity={0.7} />}
            {raio && l.vlan && !dentroRack && (
              <g transform={`translate(${(a.x + b.x) / 2}, ${(a.y + b.y) / 2})`}>
                <rect x={-(l.vlan.length * 3 + 6)} y="-8" width={l.vlan.length * 6 + 12} height="15" rx="4" fill="#2c4a8a" />
                <text fill="#ffffff" fontFamily="JetBrains Mono, monospace" fontSize="8" fontWeight="700" textAnchor="middle" y="3">{l.vlan}</text>
              </g>
            )}
          </g>
        );
      })}
      {/* Trajeto */}
      <path d={d} stroke="#bbbaaf" strokeWidth="2.5" strokeLinejoin="round" />
      <path className="hl-fluxo" d={d} stroke={cor} strokeWidth="3" strokeLinejoin="round" />
      {st.drop && fim && <g transform={`translate(${fim.x}, ${fim.y - 26})`}><circle r="10" fill="#ffffff" stroke="#c8553d" strokeWidth="1.5" /><path d="M -4 -4 L 4 4 M -4 4 L 4 -4" stroke="#c8553d" strokeWidth="2" strokeLinecap="round" /></g>}
      {/* Aparelhos */}
      {Object.entries(NOS).map(([id, n]) => {
        const em = noPasso.has(id);
        const fraco = !naHistoria.has(id) && !raio;
        const host = n.host;
        if (n.z === 'rack' && id !== 'ishigaki') {
          return (
            <g key={id} onClick={() => onNo(id)} style={{ cursor: 'pointer' }} opacity={fraco ? 0.45 : 1}>
              {em && <rect x="467" y={n.y - 10} width="176" height="20" rx="4" fill={`${cor}14`} stroke={cor} />}
              <circle className={em ? 'hl-farol' : undefined} cx="476" cy={n.y} r="3.5" fill={em ? cor : host ? '#2c4a8a' : '#5b6876'} />
              <text fill={em ? cor : '#1d232b'} fontFamily="Plus Jakarta Sans, sans-serif" fontSize="9.5" fontWeight="800" x="486" y={n.y + 3}>{n.t}</text>
              <text fill="#5b6876" fontFamily="JetBrains Mono, monospace" fontSize="8" x="572" y={n.y + 3}>{n.s}</text>
            </g>
          );
        }
        const larg = Math.max(78, n.t.length * 6.2 + 26);
        return (
          <g key={id} filter="url(#hlSombra)" transform={`translate(${n.x - larg / 2}, ${n.y - 15})`} onClick={() => onNo(id)} style={{ cursor: 'pointer' }} opacity={fraco ? 0.45 : 1}>
            <rect fill="#ffffff" height="30" rx="6" stroke={em ? cor : foco === id ? '#2c4a8a' : '#bbbaaf'} strokeWidth={em ? 2 : 1.2} width={larg} />
            <circle className={em ? 'hl-farol' : undefined} cx="11" cy="15" fill={em ? cor : '#bbbaaf'} r="3.5" />
            <text fill={em ? '#1d232b' : '#5b6876'} fontFamily="Plus Jakarta Sans, sans-serif" fontSize="9" fontWeight="800" x="20" y="13">{n.t}</text>
            <text fill="#5b6876" fontFamily="JetBrains Mono, monospace" fontSize="7.5" x="20" y="24">{n.s}</text>
          </g>
        );
      })}
      {/* Etiqueta do pacote */}
      {meio && meio2 && (
        <g filter="url(#hlSombra)" transform={`translate(${(meio.x + meio2.x) / 2}, ${(meio.y + meio2.y) / 2})`}>
          <rect fill={cor} height="22" rx="11" width={etq.length * 6 + 20} x={-(etq.length * 3 + 10)} y="-11" />
          <text fill="#ffffff" fontFamily="JetBrains Mono, monospace" fontSize="9" fontWeight="700" textAnchor="middle" y="3">{etq}</text>
        </g>
      )}
      {/* Mira no destino */}
      {fim && (
        <g transform={`translate(${fim.z === 'rack' && fim !== NOS.ishigaki ? 476 : fim.x}, ${fim.y})`} pointerEvents="none">
          <circle r="24" stroke={cor} strokeDasharray="3 3" strokeWidth="1.5" />
          <line stroke={cor} strokeWidth="1.5" x1="-30" x2="-20" y1="0" y2="0" /><line stroke={cor} strokeWidth="1.5" x1="20" x2="30" y1="0" y2="0" />
          <line stroke={cor} strokeWidth="1.5" x1="0" x2="0" y1="-30" y2="-20" /><line stroke={cor} strokeWidth="1.5" x1="0" x2="0" y1="20" y2="30" />
        </g>
      )}
    </svg>
  );
}

function Piso({ cx, cy, hw, hh, rot, lx, ly }: { cx: number; cy: number; hw: number; hh: number; rot: string; lx: number; ly: number }) {
  const e = 9; // espessura do piso
  return (
    <g>
      <polygon fill="url(#hlPiso)" points={`${cx},${cy - hh} ${cx + hw},${cy} ${cx},${cy + hh} ${cx - hw},${cy}`} stroke="#d9d3c7" strokeWidth="1.5" />
      <polygon fill="#ded8cb" points={`${cx - hw},${cy} ${cx},${cy + hh} ${cx},${cy + hh + e} ${cx - hw},${cy + e}`} stroke="#bbbaaf" />
      <polygon fill="#cfc8ba" points={`${cx},${cy + hh} ${cx + hw},${cy} ${cx + hw},${cy + e} ${cx},${cy + hh + e}`} stroke="#bbbaaf" />
      <text fill="#5b6876" fontFamily="JetBrains Mono, monospace" fontSize="10" fontWeight="700" letterSpacing="1" x={lx} y={ly}>{rot}</text>
    </g>
  );
}

/** Sequência (diagrama em escada): uma coluna por aparelho, uma seta por passo. */
function Escada({ h, passo, onPasso }: { h: Historia; passo: number; onPasso: (i: number) => void }) {
  const ids = Array.from(new Set(h.passos.flatMap((p) => [p.p[0], p.p[p.p.length - 1]])));
  const larg = 700, col = larg / Math.max(ids.length, 1);
  const x = (id: string) => col * ids.indexOf(id) + col / 2 + 20;
  const alt = 70 + h.passos.length * 62;
  return (
    <div className="relative z-10 h-full w-full overflow-auto p-2">
      <svg viewBox={`0 0 740 ${alt}`} className="w-full" style={{ minHeight: alt * 0.6 }}>
        {ids.map((id) => (
          <g key={id}>
            <rect x={x(id) - 52} y="8" width="104" height="30" rx="6" fill="#ffffff" stroke="#2c4a8a" />
            <text x={x(id)} y="27" textAnchor="middle" fill="#1d232b" fontFamily="Plus Jakarta Sans, sans-serif" fontSize="10" fontWeight="800">{NOS[id]?.t}</text>
            <line x1={x(id)} x2={x(id)} y1="38" y2={alt - 10} stroke="#d9d3c7" strokeDasharray="4 4" />
          </g>
        ))}
        {h.passos.map((p, i) => {
          const a = x(p.p[0]), b = x(p.p[p.p.length - 1]);
          const y = 70 + i * 62;
          const cor = p.drop ? '#c8553d' : OSI[p.l].cor;
          const at = i === passo;
          const mesmo = a === b;
          return (
            <g key={i} onClick={() => onPasso(i)} style={{ cursor: 'pointer' }} opacity={at ? 1 : 0.55}>
              {mesmo
                ? <path d={`M ${a} ${y} C ${a + 60} ${y - 12} ${a + 60} ${y + 22} ${a} ${y + 12}`} stroke={cor} strokeWidth={at ? 3 : 2} fill="none" />
                : <line x1={a} x2={b} y1={y} y2={y} stroke={cor} strokeWidth={at ? 3 : 2} className={at ? 'hl-fluxo' : undefined} />}
              {!mesmo && <path d={`M ${b} ${y} l ${a < b ? -8 : 8} -5 v 10 z`} fill={cor} />}
              {p.drop && <text x={b + (a < b ? -14 : 14)} y={y - 6} fill="#c8553d" fontSize="13" fontWeight="800" textAnchor="middle">✕</text>}
              <text x={(a + b) / 2 + (mesmo ? 40 : 0)} y={y - 8} textAnchor="middle" fill={cor} fontFamily="JetBrains Mono, monospace" fontSize="9.5" fontWeight="700">{String(i + 1).padStart(2, '0')} · {p.pr}</text>
              <text x={(a + b) / 2 + (mesmo ? 40 : 0)} y={y + 22} textAnchor="middle" fill="#5b6876" fontFamily="Plus Jakarta Sans, sans-serif" fontSize="9">{p.t}</text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/** Gaveta "Escolher história" (direita). */
function GavetaHistorias({ atual, vistas, mundo, projeto, escolher, fechar }: { atual: string; vistas: string[]; mundo: Mundo; projeto: Projeto; escolher: (id: string) => void; fechar: () => void }) {
  useEsc(true, fechar);
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<Categoria | null>(null);
  const [sugestao, setSugestao] = useState<string | null>(null);
  const [enviada, setEnviada] = useState(false);
  const campo = useRef<HTMLInputElement>(null);
  useEffect(() => {
    campo.current?.focus();
    const f = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); campo.current?.focus(); } };
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  }, []);
  const lista = useMemo(() => HISTORIAS.filter((x) => (!cat || x.cat === cat) && (!q.trim() || `${x.t} ${x.d} ${x.passos.map((p) => `${p.pr} ${p.t} ${p.p.join(' ')}`).join(' ')}`.toLowerCase().includes(q.trim().toLowerCase()))), [q, cat]);
  async function sugerir() {
    if (!sugestao?.trim()) return;
    try { await criarLembrete(projeto.id, `História sugerida para o Mundo Rede: ${sugestao.trim()}`, 'indigo'); setEnviada(true); setSugestao(null); }
    catch { setEnviada(false); }
  }
  return (
    <>
      <Fundo onClick={fechar} />
      <aside className="fixed bottom-12 right-0 top-14 z-[61] flex w-[min(420px,100vw)] flex-col overflow-hidden border-l border-[#d9d3c7] bg-[#fcf9f0] shadow-[-10px_0_35px_-5px_rgba(29,35,43,0.12)]" role="dialog" aria-label="Escolher história">
        <div className="border-b border-[#d9d3c7] bg-white p-5">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#2c4a8a]/10 text-[#2c4a8a]"><span className="material-symbols-outlined text-[20px]">account_tree</span></div>
              <div><h3 className="text-base font-bold text-[#1d232b]">Histórias do Mundo {MUNDOS.find((m) => m.id === mundo)?.nome}</h3><p className="text-xs text-[#5b6876]">Fluxos reais de pacotes no homelab</p></div>
            </div>
            <button type="button" onClick={fechar} className="rounded-lg p-1.5 text-[#818177] transition-colors hover:bg-[#f6f4ea] hover:text-[#1d232b]" aria-label="Fechar"><span className="material-symbols-outlined text-[20px]">chevron_right</span></button>
          </div>
          <div className="relative mt-4">
            <span className="material-symbols-outlined absolute left-3 top-2 text-[18px] text-[#818177]">search</span>
            <input ref={campo} value={q} onChange={(e) => setQ(e.target.value)} type="text" placeholder="Buscar pacote ou fluxo..."
              className="w-full rounded-xl border border-[#d9d3c7] bg-[#f6f4ea] py-2 pl-9 pr-14 text-xs text-[#1d232b] placeholder-[#818177] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#2c4a8a]" />
            <span className="absolute right-2.5 top-2 rounded border border-[#d9d3c7] bg-white px-1.5 py-0.5 font-mono text-[10px] text-[#818177]">⌘K</span>
          </div>
          <div className="mt-3 flex items-center gap-1.5 overflow-x-auto pb-1 text-[11px] font-medium">
            <button type="button" onClick={() => setCat(null)} className={`shrink-0 rounded-full px-2.5 py-1 ${!cat ? 'bg-[#2c4a8a] font-semibold text-white' : 'border border-[#d9d3c7] bg-white text-[#5b6876] hover:bg-[#f6f4ea]'}`}>Todas ({HISTORIAS.length})</button>
            {CATEGORIAS.map((c) => <button key={c} type="button" onClick={() => setCat(c)} className={`shrink-0 rounded-full px-2.5 py-1 ${cat === c ? 'bg-[#2c4a8a] font-semibold text-white' : 'border border-[#d9d3c7] bg-white text-[#5b6876] hover:bg-[#f6f4ea]'}`}>{c}</button>)}
          </div>
        </div>
        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          {lista.length === 0 && <p className="p-4 text-center text-xs text-[#5b6876]">Nenhuma história com "{q}".</p>}
          {lista.map((x) => {
            const at = x.id === atual;
            const vista = vistas.includes(x.id);
            const aparelhos = Array.from(new Set(x.passos.flatMap((p) => p.p))).slice(0, 5);
            return (
              <button key={x.id} type="button" onClick={() => escolher(x.id)} className={`group relative w-full cursor-pointer rounded-[16px] bg-white p-3.5 text-left transition-all ${at ? 'border-2 border-[#2c4a8a] shadow-sm' : 'border border-[#d9d3c7] shadow-sm hover:border-[#818177]'}`}>
                <div className="mb-1.5 flex items-center justify-between">
                  <span className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${CHIP_COR[x.chip] || 'bg-[#5b6876]/10 text-[#5b6876]'}`}>{x.chip}</span>
                  {at ? <span className="flex items-center gap-1 font-mono text-[10px] font-bold text-[#c8553d]"><span className="h-1.5 w-1.5 animate-ping rounded-full bg-[#c8553d]" />Em foco · {x.passos.length} passos</span>
                    : vista ? <span className="flex items-center gap-1 font-mono text-[10px] font-bold text-[#2f7d4f]"><span className="material-symbols-outlined text-[13px]">check</span>Vista · {x.passos.length} passos</span>
                    : <span className="font-mono text-[10px] text-[#818177]">{x.passos.length} passos</span>}
                </div>
                <h4 className="text-xs font-bold text-[#1d232b] transition-colors group-hover:text-[#2c4a8a]">{x.t}</h4>
                <p className="mt-1 line-clamp-2 text-[11px] text-[#5b6876]">{x.d}</p>
                <div className="mt-2.5 flex flex-wrap gap-1.5 border-t border-[#f0eee4] pt-2">
                  {aparelhos.map((a) => <span key={a} className="rounded border border-[#d9d3c7] bg-[#f6f4ea] px-1.5 py-0.5 font-mono text-[10px] text-[#5b6876]">[{a}]</span>)}
                </div>
              </button>
            );
          })}
        </div>
        <div className="border-t border-[#d9d3c7] bg-white p-3.5 text-center">
          {sugestao !== null ? (
            <div className="space-y-2 text-left">
              <textarea autoFocus value={sugestao} onChange={(e) => setSugestao(e.target.value)} rows={2} placeholder="Ex.: o celular manda um arquivo para o kura pelo SMB" className="w-full resize-none rounded-lg border border-[#d9d3c7] p-2 text-xs focus:border-[#2c4a8a] focus:outline-none" />
              <div className="flex justify-end gap-1.5"><button type="button" onClick={() => setSugestao(null)} className="rounded-md px-2 py-1 text-[11px] text-[#5b6876]">Cancelar</button><button type="button" onClick={sugerir} className="rounded-md bg-[#2c4a8a] px-2.5 py-1 text-[11px] font-semibold text-white">Guardar sugestão</button></div>
            </div>
          ) : enviada ? (
            <p className="text-xs font-medium text-[#2f7d4f]">Sugestão guardada nos lembretes do laboratório (Guia).</p>
          ) : (
            <button type="button" onClick={() => setSugestao('')} className="flex w-full items-center justify-center gap-1 text-xs font-medium text-[#2c4a8a] hover:underline"><span>Não encontrou o seu caso? Sugira uma história da casa</span><span className="text-[14px]">›</span></button>
          )}
        </div>
      </aside>
    </>
  );
}
