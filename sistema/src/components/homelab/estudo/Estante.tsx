'use client';

// Guia · Estante de guias (nov10). Desenho: docs/stitch-telas/homelab-redesign/html/guia-estante.html.
// Trilhas de estudo + livros do projeto + painel "Meu progresso" e lembretes do laboratório.

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import type { Documento, Estudo, Lembrete, Projeto } from '@/types/homelab';
import { alternarLembrete, apagarLembrete, criarLembrete, salvarMetaEstudo } from '@/lib/supabase/homelab';
import { LIVROS, TRILHAS, licoesDa, type CorTrilha, type Nivel, type Trilha } from './guias';
import { diaTexto, horas, quandoTexto, resumir } from './progresso';
import { PainelLicoes } from './Sobreposicoes';

const COR: Record<CorTrilha, { barra: string; borda: string; icone: string; texto: string; hover: string }> = {
  indigo: { barra: 'bg-[#2c4a8a]', borda: 'hover:border-[#2c4a8a]/50', icone: 'bg-[#2c4a8a]/10 text-[#2c4a8a]', texto: 'text-[#2c4a8a]', hover: 'group-hover:text-[#2c4a8a]' },
  'indigo-suave': { barra: 'bg-[#2c4a8a]/70', borda: 'hover:border-[#2c4a8a]/50', icone: 'bg-[#2c4a8a]/10 text-[#2c4a8a]', texto: 'text-[#2c4a8a]', hover: 'group-hover:text-[#2c4a8a]' },
  matcha: { barra: 'bg-[#2f7d4f]', borda: 'hover:border-[#2f7d4f]/50', icone: 'bg-[#2f7d4f]/10 text-[#2f7d4f]', texto: 'text-[#2f7d4f]', hover: 'group-hover:text-[#2f7d4f]' },
  amber: { barra: 'bg-[#b86a04]', borda: 'hover:border-[#b86a04]/50', icone: 'bg-[#fef8ea] text-[#b86a04]', texto: 'text-[#b86a04]', hover: 'group-hover:text-[#b86a04]' },
  hanko: { barra: 'bg-[#c8553d]', borda: 'hover:border-[#c8553d]/50', icone: 'bg-[#fe7d62]/15 text-[#c8553d]', texto: 'text-[#c8553d]', hover: 'group-hover:text-[#c8553d]' },
  'hanko-escuro': { barra: 'bg-[#9c3520]', borda: 'hover:border-[#ad412b]/50', icone: 'bg-[#9c3520]/10 text-[#9c3520]', texto: 'text-[#9c3520]', hover: 'group-hover:text-[#9c3520]' },
  grafite: { barra: 'bg-[#5d6478]', borda: 'hover:border-[#5d6478]/50', icone: 'bg-[#5d6478]/10 text-[#5d6478]', texto: 'text-[#5d6478]', hover: 'group-hover:text-[#5d6478]' },
};

const NIVEL: Record<Nivel, string> = {
  'Básico': 'bg-[#eaf5ee] text-[#2f7d4f] border-[#2f7d4f]/20',
  'Intermediário': 'bg-[#fef8ea] text-[#b86a04] border-[#b86a04]/20',
  'Avançado': 'bg-[#fa746f]/20 text-[#af3d3b] border-[#af3d3b]/20',
};

const COR_LEMBRETE: Record<Lembrete['cor'], string> = { amber: 'bg-[#b86a04]', matcha: 'bg-[#2f7d4f]', indigo: 'bg-[#2c4a8a]', hanko: 'bg-[#c8553d]' };
const METAS = [30, 60, 90, 120, 180, 240, 360, 480];
const DIAS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];

type Filtro = 'todos' | 'trilhas' | 'livros' | 'andamento' | 'concluidos';

export function Estante({ projeto, docs, estudo, lembretes, setLembretes, onMeta }: {
  projeto: Projeto; docs: Documento[]; estudo: Estudo[]; lembretes: Lembrete[];
  setLembretes: (l: Lembrete[]) => void; onMeta: (min: number) => void;
}) {
  const base = `/homelab/${projeto.id}`;
  const r = useMemo(() => resumir(estudo), [estudo]);
  const [busca, setBusca] = useState('');
  const [filtro, setFiltro] = useState<Filtro>('todos');
  const [painel, setPainel] = useState<string | null>(null);
  const [novo, setNovo] = useState<string | null>(null);
  const [corNova, setCorNova] = useState<Lembrete['cor']>('amber');
  const [editMeta, setEditMeta] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const campo = useRef<HTMLInputElement>(null);
  const meta = projeto.estudo_meta_min || 120;

  useEffect(() => {
    const f = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); campo.current?.focus(); } };
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  }, []);

  const andamento = TRILHAS.filter((t) => r.porTrilha[t.slug].feitas > 0 && r.porTrilha[t.slug].feitas < r.porTrilha[t.slug].total);
  const concluidos = TRILHAS.filter((t) => r.porTrilha[t.slug].total > 0 && r.porTrilha[t.slug].feitas === r.porTrilha[t.slug].total);
  const q = busca.trim().toLowerCase();
  const casa = (t: Trilha) => !q || [t.nome, t.resumo, ...(t.planejadas || []), ...licoesDa(t.slug).flatMap((l) => [l.titulo, l.sub, ...l.resumo])].join(' ').toLowerCase().includes(q);
  const trilhas = (filtro === 'andamento' ? andamento : filtro === 'concluidos' ? concluidos : filtro === 'livros' ? [] : TRILHAS).filter(casa);
  const livros = filtro === 'todos' || filtro === 'livros' ? LIVROS.filter((l) => docs.some((d) => d.slug === l.slug)).filter((l) => !q || `${l.titulo} ${l.texto}`.toLowerCase().includes(q)) : [];

  const c = r.continuar;
  const ct = c ? r.porTrilha[c.licao.trilha] : null;
  const anel = 263.89;

  async function addLembrete() {
    if (!novo?.trim()) return;
    try { const l = await criarLembrete(projeto.id, novo, corNova); setLembretes([...lembretes, l]); setNovo(null); }
    catch (e) { setErro((e as Error).message); }
  }
  async function toggle(l: Lembrete) {
    setLembretes(lembretes.map((x) => (x.id === l.id ? { ...x, feito: !x.feito } : x)));
    alternarLembrete(l.id, !l.feito).catch((e) => setErro(e.message));
  }
  async function apagar(l: Lembrete) {
    setLembretes(lembretes.filter((x) => x.id !== l.id));
    apagarLembrete(l.id).catch((e) => setErro(e.message));
  }
  async function mudarMeta(min: number) {
    setEditMeta(false);
    try { await salvarMetaEstudo(projeto.id, min); onMeta(min); } catch (e) { setErro((e as Error).message); }
  }

  const abrirTrilha = (t: Trilha) => setPainel(t.slug);
  const hojeIdx = (new Date().getDay() + 6) % 7;

  return (
    <div className="pb-12 pt-3">
      {/* 1. Topo editorial */}
      <header className="flex flex-col justify-between gap-6 border-b border-[#d9d3c7] pb-6 md:flex-row md:items-end">
        <div>
          <div className="mb-2.5 flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded border border-[#ad412b]/30 bg-[#fe7d62]/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold tracking-wider text-[#ad412b]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#c8553d]" />箱庭 · {projeto.nome}
            </span>
            <span className="select-none font-mono text-xs text-[#818177]">//</span>
            <span className="font-mono text-xs font-medium uppercase tracking-wider text-[#5b6876]">Capítulo 04</span>
            <span className="select-none font-mono text-xs text-[#818177]">//</span>
            <span className="font-mono text-xs font-semibold uppercase tracking-widest text-[#2c4a8a]">Guia</span>
          </div>
          <div className="flex items-baseline gap-3">
            <h1 className="font-hl-serif text-3xl font-semibold tracking-tight text-[#1d232b] sm:text-4xl">Estante de guias</h1>
            <span className="select-none font-hl-serif text-xl font-normal text-[#818177]/80" title="Shodana: estante de livros">書棚</span>
          </div>
          <p className="mt-1 text-sm text-[#5b6876] sm:text-base">Estude tudo o que envolve o projeto: do cabo de rede à IA local.</p>
        </div>
      </header>

      {erro && <p className="mt-4 rounded-xl border border-[#af3d3b]/30 bg-[#fbe0dd] px-4 py-2 text-xs text-[#af3d3b]">{erro}</p>}

      {/* 2. Continuar de onde parei */}
      {c && ct && (
        <section className="relative mt-6 overflow-hidden rounded-[20px] border border-[#d9d3c7] bg-white shadow-sm transition hover:border-[#2c4a8a]/40">
          <div className="absolute -top-1 left-8 flex h-8 w-6 items-end justify-center rounded-b bg-[#c8553d] pb-1 shadow-sm"><div className="h-1.5 w-1.5 rounded-full bg-white/80" /></div>
          <div className="flex flex-col justify-between gap-5 p-5 pl-16 sm:p-6 sm:pl-20 md:flex-row md:items-center">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded bg-[#fe7d62]/15 px-2 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#c8553d]">{c.aberta ? 'Continuar estudo' : r.feitas ? 'Próxima lição' : 'Comece por aqui'}</span>
                <span className="font-mono text-xs text-[#5b6876]">{c.aberta ? `Última sessão: ${quandoTexto(c.aberta)}` : r.ultimaConcluida ? `Última concluída ${diaTexto(r.ultimaConcluida.quando)}` : 'Nenhuma lição aberta ainda'}</span>
              </div>
              <div>
                <h2 className="text-lg font-bold leading-tight text-[#1d232b] sm:text-xl">
                  {TRILHAS.find((t) => t.slug === c.licao.trilha)?.nome} · <span className="font-normal text-[#5b6876]">Lição {c.licao.n} de {ct.total}:</span> {c.licao.titulo}
                </h2>
                <p className="mt-0.5 text-xs text-[#5b6876] sm:text-sm">{c.licao.sub}. {c.licao.resumo[0].replace(/\*\*/g, '').slice(0, 140)}{c.licao.resumo[0].length > 140 ? '…' : ''}</p>
              </div>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <div className="h-2 w-48 overflow-hidden rounded-full bg-[#f0eee4] p-[1px] sm:w-64"><div className="h-full rounded-full bg-[#2c4a8a] transition-all duration-500" style={{ width: `${ct.pct}%` }} /></div>
                <span className="font-mono text-xs font-semibold tabular-nums text-[#2c4a8a]">{ct.pct}% concluído</span>
                <span className="text-xs text-[#818177]">•</span>
                <span className="flex items-center gap-1 font-mono text-xs text-[#5b6876]"><span className="material-symbols-outlined text-[14px]">schedule</span>~{c.restantes} min restantes</span>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-3">
              <Link href={`${base}/guia/licao/${c.licao.id}`} className="inline-flex items-center gap-2 rounded-xl bg-[#2c4a8a] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#395697] active:scale-[0.98]">
                <span>{c.aberta ? 'Continuar lição' : 'Começar lição'}</span><span className="material-symbols-outlined text-[18px]">play_arrow</span>
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* 3. Busca e filtros */}
      <section className="mt-6 flex flex-col items-stretch justify-between gap-3.5 md:flex-row md:items-center">
        <div className="relative max-w-xl flex-1">
          <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-[20px] text-[#818177]">search</span>
          <input ref={campo} value={busca} onChange={(e) => setBusca(e.target.value)} type="text"
            placeholder="Buscar em todos os guias (ex.: VLAN, ZFS, Zigbee, Proxmox)..."
            className="w-full rounded-xl border border-[#d9d3c7] bg-white py-2.5 pl-10 pr-16 text-sm text-[#1d232b] transition placeholder:text-[#818177] focus:border-[#2c4a8a] focus:outline-none focus:ring-1 focus:ring-[#2c4a8a]" />
          <kbd className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rounded border border-[#d9d3c7] bg-[#f6f4ea] px-1.5 py-0.5 font-mono text-[11px] text-[#5b6876]">⌘K</kbd>
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
          {([['todos', `Todos (${TRILHAS.length})`], ['trilhas', 'Trilhas'], ['livros', 'Livros'], ['andamento', `Em andamento (${andamento.length})`], ['concluidos', `Concluídos (${concluidos.length})`]] as [Filtro, string][]).map(([k, rot]) => (
            <button key={k} type="button" onClick={() => setFiltro(k)}
              className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs transition ${filtro === k ? 'bg-[#1d232b] font-semibold text-white shadow-sm' : 'border border-[#d9d3c7] bg-white font-medium text-[#5b6876] hover:border-[#818177] hover:text-[#1d232b]'}`}>{rot}</button>
          ))}
        </div>
      </section>

      {/* 4. Layout principal */}
      <div className="mt-7 grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="space-y-8 lg:col-span-8">
          {filtro !== 'livros' && (
            <div>
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2"><span className="h-4 w-1.5 rounded-full bg-[#2c4a8a]" /><h2 className="text-base font-bold tracking-tight text-[#1d232b]">Trilhas fundamentais de estudo</h2></div>
                <span className="font-mono text-xs text-[#5b6876]">{trilhas.length} cadernos técnicos</span>
              </div>
              {trilhas.length === 0 ? (
                <p className="rounded-[20px] border border-dashed border-[#d9d3c7] bg-white/60 p-6 text-center text-sm text-[#5b6876]">{q ? `Nada encontrado para "${busca}".` : filtro === 'concluidos' ? 'Nenhuma trilha concluída ainda.' : 'Nenhuma trilha em andamento: comece uma lição.'}</p>
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  {trilhas.map((t) => {
                    const k = COR[t.cor];
                    const p = r.porTrilha[t.slug];
                    const pronta = p.prontas > 0;
                    return (
                      <button key={t.slug} type="button" onClick={() => abrirTrilha(t)}
                        className={`group relative flex flex-col justify-between overflow-hidden rounded-[20px] border border-[#d9d3c7] bg-white p-4 text-left shadow-sm transition-all duration-200 hover:shadow-md ${k.borda}`}>
                        <div className={`absolute bottom-0 left-0 top-0 w-1.5 ${k.barra}`} />
                        <div>
                          <div className="mb-2 flex items-start justify-between gap-2 pl-1">
                            <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${k.icone}`}><span className="material-symbols-outlined text-[20px]">{t.icone}</span></div>
                            <span className={`rounded border px-2 py-0.5 text-[11px] font-medium ${NIVEL[t.nivel]}`}>{t.nivel}</span>
                          </div>
                          <div className="pl-1">
                            <h3 className={`text-sm font-bold leading-snug text-[#1d232b] transition-colors ${k.hover}`}>{t.nome}</h3>
                            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#5b6876]">{t.resumo}</p>
                          </div>
                        </div>
                        <div className="mt-4 w-full border-t border-[#d9d3c7]/60 pl-1 pt-3">
                          <div className="mb-1.5 flex items-center justify-between font-mono text-[11px] text-[#5b6876]">
                            <span className={p.feitas ? `font-semibold ${k.texto}` : ''}>{pronta ? `${p.feitas}/${p.total} ${p.feitas ? 'concluídas' : 'lições'}` : `${p.total} lições · em preparação`}</span>
                            <span className="tabular-nums">{p.pct}%</span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#f0eee4]"><div className={`h-full rounded-full ${k.barra}`} style={{ width: `${p.pct}%` }} /></div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {livros.length > 0 && (
            <div className="pt-2">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2"><span className="h-4 w-1.5 rounded-full bg-[#ad412b]" /><h2 className="text-base font-bold tracking-tight text-[#1d232b]">Livros e manuais do projeto</h2></div>
                <span className="font-hl-serif text-xs italic text-[#5b6876]">Volumes encadernados para leitura profunda</span>
              </div>
              <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
                {livros.map((l) => (
                  <div key={l.slug} className="group relative flex min-h-[220px] flex-col justify-between overflow-hidden rounded-[18px] border border-slate-700/60 bg-[#1c325e] p-5 text-white shadow-md transition-all duration-200 hover:-translate-y-1 hover:shadow-xl">
                    <div className="absolute -top-1 right-5 z-10 h-9 w-4 rounded-b bg-[#c8553d] shadow-sm" />
                    <div className="absolute bottom-0 left-4 top-0 w-[2px] bg-white/10" />
                    <div className="pl-4">
                      <span className="font-mono text-[10px] uppercase tracking-widest text-slate-300">{l.volume}</span>
                      <h3 className="hl-ouro-texto mt-2 font-hl-serif text-xl font-semibold leading-snug tracking-wide">{l.titulo}</h3>
                      <p className="mt-2 text-xs leading-relaxed text-slate-300">{l.texto}</p>
                    </div>
                    <div className="mt-auto pl-4 pt-4">
                      <Link href={`${base}/guia?doc=${l.slug}`} className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 py-2 text-xs font-medium text-white transition hover:bg-white/20">
                        <span className="material-symbols-outlined text-[16px]">menu_book</span><span>Abrir o livro</span>
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Painel lateral */}
        <aside className="space-y-5 lg:col-span-4">
          <div className="rounded-[20px] border border-[#d9d3c7] bg-white p-5 shadow-sm sm:p-6">
            <div className="flex items-center justify-between border-b border-[#d9d3c7] pb-4">
              <div className="flex items-center gap-2"><span className="material-symbols-outlined text-[20px] text-[#2c4a8a]">school</span><h2 className="text-sm font-bold text-[#1d232b]">Meu progresso</h2></div>
              <span className="font-mono text-[11px] uppercase tracking-wider text-[#5b6876]">箱庭 {projeto.nome}</span>
            </div>
            <div className="flex items-center justify-center gap-6 py-6">
              <div className="relative flex h-28 w-28 items-center justify-center">
                <svg className="h-28 w-28 -rotate-90" viewBox="0 0 100 100">
                  <circle cx="50" cy="50" fill="transparent" r="42" stroke="#eae8dd" strokeWidth="8" />
                  <circle cx="50" cy="50" fill="transparent" r="42" stroke="#2c4a8a" strokeDasharray={anel} strokeDashoffset={anel * (1 - r.pctGeral / 100)} strokeLinecap="round" strokeWidth="8" />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-mono text-2xl font-bold text-[#1d232b]">{r.pctGeral}%</span>
                  <span className="font-mono text-[10px] uppercase text-[#5b6876]">Geral</span>
                </div>
              </div>
              <div className="space-y-1.5">
                <div className="text-xs text-[#5b6876]">Conclusão total</div>
                <div className="font-mono text-base font-bold text-[#1d232b]">{r.feitas} de {r.totalGeral}</div>
                <div className="text-[11px] text-[#5b6876]">lições completadas</div>
                <div className="text-[10px] text-[#818177]">{r.totalProntas} prontas para estudar</div>
              </div>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-[#d9d3c7]/60 bg-[#f6f4ea] p-3.5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#fe7d62]/20 text-sm font-bold text-[#c8553d]">🔥</div>
                <div>
                  <div className="text-xs font-semibold text-[#1d232b]">Sequência de estudo</div>
                  <div className="text-[11px] text-[#5b6876]">{r.sequencia ? 'Ritmo contínuo mantido' : 'Abra uma lição hoje para começar'}</div>
                </div>
              </div>
              <div className="text-right">
                <span className="font-mono text-sm font-bold text-[#c8553d]">{r.sequencia} {r.sequencia === 1 ? 'dia' : 'dias'}</span>
                <span className="block font-mono text-[10px] text-[#818177]">連続 (seguidos)</span>
              </div>
            </div>
            <div className="mt-4 rounded-xl border border-[#d9d3c7]/60 bg-[#fcf9f0] p-3.5">
              <span className="flex items-center gap-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#2f7d4f]"><span className="material-symbols-outlined text-[13px]">check_circle</span>Última lição concluída</span>
              {r.ultimaConcluida ? (
                <>
                  <p className="mt-1 text-xs font-semibold text-[#1d232b]">{r.ultimaConcluida.licao.titulo}</p>
                  <p className="mt-0.5 text-[11px] text-[#5b6876]">Módulo: {TRILHAS.find((t) => t.slug === r.ultimaConcluida!.licao.trilha)?.nome} · Concluída {diaTexto(r.ultimaConcluida.quando)}</p>
                </>
              ) : <p className="mt-1 text-xs text-[#5b6876]">Nenhuma ainda.</p>}
            </div>
            <div className="mt-4 space-y-1.5">
              <div className="flex items-center justify-between font-mono text-xs">
                <span className="text-[#5b6876]">Meta semanal estipulada</span>
                {editMeta ? (
                  <select autoFocus defaultValue={meta} onChange={(e) => mudarMeta(Number(e.target.value))} onBlur={() => setEditMeta(false)} className="rounded-lg border border-[#d9d3c7] bg-white px-1.5 py-0.5 text-xs">
                    {METAS.map((m) => <option key={m} value={m}>{horas(m)}</option>)}
                  </select>
                ) : (
                  <button type="button" onClick={() => setEditMeta(true)} className="font-semibold text-[#2c4a8a] hover:underline" title="Mudar a meta">{horas(r.semanaMin)} / {horas(meta)}</button>
                )}
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[#f0eee4]"><div className="h-full rounded-full bg-[#2c4a8a]" style={{ width: `${Math.min(100, (r.semanaMin / meta) * 100)}%` }} /></div>
              <div className="flex items-center justify-between pt-0.5 font-mono text-[10px] text-[#818177]">
                {DIAS.map((d, i) => (
                  <span key={d} className={i === hojeIdx ? 'font-bold text-[#2f7d4f]' : r.diasSemana[i] ? 'font-semibold text-[#2c4a8a]' : ''}>{d}{i === hojeIdx ? ' (Hoje)' : ''}</span>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-3 rounded-[20px] border border-[#d9d3c7] bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#1d232b]"><span className="material-symbols-outlined text-[16px] text-[#b86a04]">edit_note</span>Lembretes do laboratório</h3>
              <span className="font-mono text-[10px] text-[#818177]">memo #{lembretes.length}</span>
            </div>
            {lembretes.length === 0 && novo === null && <p className="text-xs text-[#818177]">Anote o que precisa lembrar antes de uma lição ou de uma montagem.</p>}
            <ul className="space-y-2 text-xs text-[#5b6876]">
              {lembretes.map((l) => (
                <li key={l.id} className="group flex items-start gap-2 rounded-lg bg-[#f6f4ea]/60 p-2">
                  <button type="button" onClick={() => toggle(l)} className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${COR_LEMBRETE[l.cor]}`} aria-label={l.feito ? 'Marcar como pendente' : 'Marcar como feito'} />
                  <button type="button" onClick={() => toggle(l)} className={`flex-1 text-left ${l.feito ? 'text-[#818177] line-through' : ''}`}>{l.texto}</button>
                  <button type="button" onClick={() => apagar(l)} className="opacity-0 transition group-hover:opacity-100" aria-label="Apagar lembrete"><span className="material-symbols-outlined text-[15px] text-[#818177] hover:text-[#af3d3b]">close</span></button>
                </li>
              ))}
            </ul>
            {novo !== null ? (
              <div className="space-y-2 rounded-lg border border-[#d9d3c7] p-2">
                <textarea autoFocus value={novo} onChange={(e) => setNovo(e.target.value)} rows={2} placeholder="Ex.: comprar patch cords de 0,2 m antes de montar o TT 1"
                  className="w-full resize-none rounded-md border border-[#d9d3c7] bg-white p-2 text-xs focus:border-[#2c4a8a] focus:outline-none"
                  onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); addLembrete(); } }} />
                <div className="flex items-center justify-between">
                  <div className="flex gap-1.5">
                    {(Object.keys(COR_LEMBRETE) as Lembrete['cor'][]).map((k) => (
                      <button key={k} type="button" onClick={() => setCorNova(k)} className={`h-4 w-4 rounded-full ${COR_LEMBRETE[k]} ${corNova === k ? 'ring-2 ring-offset-1 ring-[#1d232b]/30' : ''}`} aria-label={k} />
                    ))}
                  </div>
                  <div className="flex gap-1.5">
                    <button type="button" onClick={() => setNovo(null)} className="rounded-md px-2 py-1 text-[11px] text-[#5b6876] hover:bg-[#f6f4ea]">Cancelar</button>
                    <button type="button" onClick={addLembrete} className="rounded-md bg-[#2c4a8a] px-2.5 py-1 text-[11px] font-semibold text-white">Salvar</button>
                  </div>
                </div>
              </div>
            ) : (
              <button type="button" onClick={() => setNovo('')} className="w-full rounded-lg border border-dashed border-[#d9d3c7] py-1.5 text-center font-mono text-[11px] text-[#2c4a8a] transition hover:bg-[#2c4a8a]/5">+ Adicionar anotação técnica</button>
            )}
          </div>
        </aside>
      </div>

      {painel && <PainelLicoes trilha={painel} resumo={r} estudo={estudo} base={base} fechar={() => setPainel(null)} />}
    </div>
  );
}
