'use client';

// Homelab — leitor em forma de livro (Guia, Manual, Starlink). Desenho: docs/stitch-telas/homelab-redesign
// (G0-capa-sumario e G1-leitor).
//
// Como pagina: cada capítulo (seção do documento) é renderizado num bloco de colunas CSS com altura fixa;
// o texto corre de coluna em coluna e cada coluna é uma página. Uma página k é o mesmo bloco deslocado
// k colunas para a esquerda dentro de uma janela do tamanho da página. Assim, qualquer página de qualquer
// capítulo pode ser desenhada em qualquer lugar — o que permite virar a folha com a página de trás certa.
//
// Duas páginas lado a lado quando cabe (computador); uma página no celular. Teclas ← →, deslizar o dedo,
// marcador (fita vermelhão) que lembra onde parou neste aparelho, busca com destaque.

import { IconeSoftware } from '../IconeSoftware';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Markdown } from '@/components/homelab/Markdown';
import { classeInput, fmtData } from '@/components/homelab/ui';
import type { Documento, Secao } from '@/types/homelab';

type Pos = { cap: number; p: number };
type Virada = { dir: 'prox' | 'ant'; de: Pos; para: Pos };

const GAP = 48; // espaço entre colunas (não aparece: cada janela mostra uma coluna só)
const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/** "Equipamentos · seki (roteador)" → grupo + nome; "4. Alertas" → número + nome. */
// Capítulos numerados no próprio título ("4. Alertas") mantêm o número do documento; os de abertura sem número
// (Início, Resumo) ficam com 序 ("abertura") para não repetir os números dos capítulos.
let docNumerado = false;
function partesDoTitulo(titulo: string, indice: number) {
  const [grupo, resto] = titulo.includes(' · ') ? (titulo.split(' · ', 2) as [string, string]) : [null, titulo];
  const m = /^(\d+)\.\s*(.*)$/.exec(resto);
  const numero = m ? m[1].padStart(2, '0') : docNumerado ? '序' : String(indice + 1).padStart(2, '0');
  return { grupo, numero, nome: m ? m[2] : resto };
}

const rotulo = (n: string) => (n === '序' ? 'Abertura' : `Capítulo ${n}`);

function lerMarca(chave: string): Pos | null {
  try { const v = JSON.parse(localStorage.getItem(chave) || 'null'); return v && typeof v.cap === 'number' ? v : null; } catch { return null; }
}
function gravarMarca(chave: string, pos: Pos) {
  try { localStorage.setItem(chave, JSON.stringify(pos)); } catch { /* sem armazenamento: tudo bem */ }
}

export function Livro({ projetoId, projetoNome, documento, secoes, imagem, topo, barraExterna }: {
  projetoId: string;
  projetoNome: string;
  documento: Documento;
  secoes: Secao[];
  imagem: (src: string) => string | undefined;
  /** Abas dos livros (fica à esquerda da barra). */
  topo?: ReactNode;
  /** Dentro do projeto: a barra de leitura fixa do módulo vira as páginas (eventos hl-livro / hl-livro-virar). */
  barraExterna?: boolean;
}) {
  docNumerado = secoes.some((s) => /^(?:[^·]+ · )?\d+\.\s/.test(s.titulo));
  const chaveMarca = `hl-livro:${projetoId}:${documento.slug}`;
  const [modo, setModo] = useState<'capa' | 'leitura'>('capa');
  const [pos, setPos] = useState<Pos>({ cap: 0, p: 0 });
  const [marca, setMarca] = useState<Pos | null>(null);
  const [virada, setVirada] = useState<Virada | null>(null);
  const [busca, setBusca] = useState('');
  const [termo, setTermo] = useState<string | undefined>();
  const [buscaAberta, setBuscaAberta] = useState(false);
  const [paginas, setPaginas] = useState<Record<number, number>>({});
  const irParaFim = useRef<number | null>(null);
  const irParaMarca = useRef(false);
  const docDaPos = useRef(chaveMarca);

  // Troca de documento: volta para a capa e lê a marca deste livro.
  useEffect(() => {
    setModo('capa'); setPos({ cap: 0, p: 0 }); setPaginas({}); setTermo(undefined); setBusca('');
    setMarca(lerMarca(chaveMarca));
  }, [chaveMarca]);

  // ---------- Medidas ----------
  const caixa = useRef<HTMLDivElement>(null);
  const [larg, setLarg] = useState(0);
  const [altTela, setAltTela] = useState(800);
  useLayoutEffect(() => {
    const el = caixa.current;
    if (!el) return;
    const ro = new ResizeObserver(() => { setLarg(el.clientWidth); setAltTela(window.innerHeight); });
    ro.observe(el);
    setLarg(el.clientWidth); setAltTela(window.innerHeight);
    return () => ro.disconnect();
  }, [modo]);
  const duas = larg >= 860;
  const borda = duas ? 12 : 8; // capa de pano em volta do miolo
  const pagW = Math.floor(duas ? (larg - borda * 2) / 2 : larg - borda * 2);
  const pagH = Math.round(Math.min(780, Math.max(500, altTela - (duas ? 250 : 230))));
  const padX = duas ? 44 : 22;
  const cabH = 46, rodH = 42;
  const colW = Math.max(160, pagW - padX * 2);
  const colH = pagH - cabH - rodH - 18;
  const passo = duas ? 2 : 1;

  // ---------- Conteúdo de cada capítulo (memorizado: o mesmo elemento é usado em várias páginas) ----------
  const conteudos = useMemo(() => secoes.map((s, i) => {
    const t = partesDoTitulo(s.titulo, i);
    return (
      <div lang="pt-BR">
        <div className="mb-5 break-inside-avoid">
          {t.grupo && <p className="font-hl-sans text-[10.5px] font-bold uppercase tracking-[0.16em] text-hl-shu">{t.grupo}</p>}
          <p className="font-hl-serif text-[38px] leading-none text-hl-primary">{t.numero}</p>
          <h2 className="mt-1 font-hl-serif text-[24px] leading-tight font-medium text-hl-on-surface">{t.nome}</h2>
          <div className="mt-2 h-0.5 w-12 bg-hl-shu" />
        </div>
        <Markdown texto={s.conteudo_md} variante="livro" capitular imagem={imagem} destaque={termo} />
        <p className="mt-6 text-center text-hl-outline-variant font-hl-serif" aria-hidden>❦</p>
      </div>
    );
  }), [secoes, imagem, termo]);

  // ---------- Medição do capítulo atual (e do destino de uma virada) ----------
  const medidor = useRef<HTMLDivElement>(null);
  const medir = useCallback(() => {
    const el = medidor.current;
    if (!el || !colW) return;
    const n = Math.max(1, Math.round((el.scrollWidth + GAP) / (colW + GAP)));
    setPaginas((m) => (m[pos.cap] === n ? m : { ...m, [pos.cap]: n }));
    // Ir para a página do primeiro resultado da busca, ou para o fim (voltando de capítulo).
    if (irParaFim.current === pos.cap) {
      irParaFim.current = null;
      const ultima = n - 1;
      setPos({ cap: pos.cap, p: ultima - (ultima % passo) });
    } else if (termo && irParaMarca.current) {
      irParaMarca.current = false;
      const mk = el.querySelector('mark');
      if (mk) {
        const k = Math.floor((mk.getBoundingClientRect().left - el.getBoundingClientRect().left) / (colW + GAP));
        setPos({ cap: pos.cap, p: Math.max(0, k - (k % passo)) });
      }
    }
  }, [colW, pos.cap, passo, termo]);
  useLayoutEffect(() => { medir(); }, [medir, conteudos, colH]);
  useEffect(() => { document.fonts?.ready.then(() => medir()).catch(() => undefined); }, [medir]);

  const nPag = paginas[pos.cap] ?? 1;

  // Todos os capítulos medidos de uma vez (sumário com o número da página e "página X de Y" do livro inteiro).
  const medidores = useRef<(HTMLDivElement | null)[]>([]);
  const medirTodos = useCallback(() => {
    if (!colW) return;
    const novo: Record<number, number> = {};
    medidores.current.forEach((el, i) => { if (el) novo[i] = Math.max(1, Math.round((el.scrollWidth + GAP) / (colW + GAP))); });
    setPaginas((m) => {
      const junto = { ...novo, [pos.cap]: m[pos.cap] ?? novo[pos.cap] };
      return Object.keys(junto).every((k) => m[+k] === junto[+k]) ? m : junto;
    });
  }, [colW, pos.cap]);
  useLayoutEffect(() => { medirTodos(); }, [medirTodos, conteudos, colH]);
  useEffect(() => { document.fonts?.ready.then(() => medirTodos()).catch(() => undefined); }, [medirTodos]);
  // Primeira página de cada capítulo no livro (1, 1+n0, …) e total.
  const inicio: number[] = [];
  let totalPag = 0;
  secoes.forEach((_, i) => { inicio.push(totalPag + 1); totalPag += paginas[i] ?? 1; });
  // Capítulos começam sempre numa página da esquerda no livro aberto: arredonda para par quando há duas páginas.
  const pagLivro = (cap: number, k: number) => (inicio[cap] ?? 1) + k;

  // Marca de leitura neste aparelho.
  useEffect(() => {
    if (modo !== 'leitura' || docDaPos.current !== chaveMarca) return;
    gravarMarca(chaveMarca, pos);
    setMarca(pos);
  }, [modo, pos, chaveMarca]);

  // ---------- Navegação ----------
  const reduzir = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const virar = useCallback((dir: 'prox' | 'ant') => {
    if (virada || modo !== 'leitura') return;
    let para: Pos | null = null;
    if (dir === 'prox') {
      if (pos.p + passo < nPag) para = { cap: pos.cap, p: pos.p + passo };
      else if (pos.cap + 1 < secoes.length) para = { cap: pos.cap + 1, p: 0 };
    } else {
      if (pos.p - passo >= 0) para = { cap: pos.cap, p: pos.p - passo };
      else if (pos.cap > 0) {
        const nAnt = paginas[pos.cap - 1];
        if (nAnt) { const u = nAnt - 1; para = { cap: pos.cap - 1, p: u - (u % passo) }; }
        else { irParaFim.current = pos.cap - 1; para = { cap: pos.cap - 1, p: 0 }; }
      }
    }
    if (!para) return;
    if (reduzir) { setPos(para); return; }
    setVirada({ dir, de: pos, para });
  }, [virada, modo, pos, passo, nPag, secoes.length, paginas, reduzir]);

  const fimDaVirada = () => { if (virada) { setPos(virada.para); setVirada(null); } };

  // Barra de leitura do módulo (BarraLeitura): conta a página atual e recebe os pedidos para virar.
  const pagAtual = pagLivro(pos.cap, pos.p);
  const fimLivro = pos.cap === secoes.length - 1 && pos.p + passo >= nPag;
  const nomeCap = partesDoTitulo(secoes[pos.cap]?.titulo || '', pos.cap).nome;
  useEffect(() => {
    if (!barraExterna) return;
    const detail = modo === 'leitura' ? { pag: pagAtual, total: totalPag, nome: nomeCap, inicio: pos.cap === 0 && pos.p === 0, fim: fimLivro } : null;
    window.dispatchEvent(new CustomEvent('hl-livro', { detail }));
  }, [barraExterna, modo, pagAtual, totalPag, nomeCap, pos.cap, pos.p, fimLivro]);
  useEffect(() => {
    if (!barraExterna) return;
    const ouvir = (e: Event) => virar((e as CustomEvent<'prox' | 'ant'>).detail);
    window.addEventListener('hl-livro-virar', ouvir);
    return () => { window.removeEventListener('hl-livro-virar', ouvir); window.dispatchEvent(new CustomEvent('hl-livro', { detail: null })); };
  }, [barraExterna, virar]);

  useEffect(() => {
    if (modo !== 'leitura') return;
    const tecla = (e: KeyboardEvent) => {
      const alvo = e.target as HTMLElement | null;
      if (alvo && /INPUT|TEXTAREA|SELECT/.test(alvo.tagName)) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); virar('prox'); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); virar('ant'); }
      if (e.key === 'Escape') setModo('capa');
    };
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, [modo, virar]);

  const toque = useRef<number | null>(null);

  const abrir = (cap: number, p = 0, comTermo?: string) => {
    docDaPos.current = chaveMarca;
    setTermo(comTermo); irParaMarca.current = !!comTermo;
    setPos({ cap, p: p - (p % passo) }); setVirada(null); setModo('leitura'); setBuscaAberta(false);
  };

  // ---------- Busca ----------
  const achados = useMemo(() => {
    const q = norm(busca.trim());
    if (q.length < 2) return null;
    return secoes.map((s, i) => ({ i, s, n: norm(s.titulo + ' ' + s.conteudo_md).split(q).length - 1 }))
      .filter((x) => x.n > 0).sort((a, b) => b.n - a.n).slice(0, 12);
  }, [busca, secoes]);

  // ---------- Uma página ----------
  const Pagina = ({ cap, k, lado }: { cap: number; k: number; lado: 'esq' | 'dir' | 'unica' }) => {
    const s = secoes[cap];
    const existe = s && k < (paginas[cap] ?? Infinity);
    const t = s ? partesDoTitulo(s.titulo, cap) : null;
    const sombra = lado === 'esq'
      ? 'linear-gradient(to right, rgba(255,255,255,0) 86%, rgba(56,56,48,0.05) 95%, rgba(30,25,20,0.14) 100%)'
      : lado === 'dir' ? 'linear-gradient(to right, rgba(30,25,20,0.16) 0%, rgba(56,56,48,0.05) 5%, rgba(255,255,255,0) 14%)' : 'none';
    return (
      <div className="relative bg-hl-pagina overflow-hidden" style={{ width: pagW, height: pagH, backgroundImage: 'linear-gradient(rgba(0,0,0,0.012) 1px, transparent 1px)', backgroundSize: '100% 28px' }}>
        <div className="absolute inset-0 pointer-events-none" style={{ background: sombra }} />
        {existe && t && (
          <>
            <div className="absolute left-0 right-0 flex items-center justify-between border-b border-[#e3dccd] font-hl-sans text-[10px] uppercase tracking-[0.16em] text-[#8a857a]"
              style={{ top: 18, marginLeft: padX, marginRight: padX, height: cabH - 18 }}>
              {lado === 'dir'
                ? <><span className="shrink-0 font-mono text-[11px] tracking-normal text-[#9c978b]">{t.grupo || rotulo(t.numero)}</span><span className="truncate pl-3 text-right">{t.nome}</span></>
                : <><span className="truncate">{documento.titulo}</span><span className="shrink-0 pl-3 font-mono text-[11px] tracking-normal text-[#9c978b]">{t.grupo || rotulo(t.numero)}</span></>}
            </div>
            <div className="absolute overflow-hidden" style={{ top: cabH + 8, left: padX, width: colW, height: colH }}>
              <div style={{ width: colW, height: colH, columnWidth: colW, columnGap: GAP, columnFill: 'auto', transform: `translateX(${-k * (colW + GAP)}px)`, ['--hl-img-max' as string]: `${Math.round(colH * 0.62)}px` } as CSSProperties}>
                {conteudos[cap]}
              </div>
            </div>
            <div className="absolute left-0 right-0 flex items-center justify-between border-t border-[#ede7dc] font-hl-sans text-[10.5px] text-[#8a857a]"
              style={{ bottom: 14, marginLeft: padX, marginRight: padX, height: rodH - 14 }}>
              {lado === 'dir' || lado === 'unica' ? (
                <><span className="truncate text-[10px] uppercase tracking-widest text-[#a8a396]">{t.nome}</span><span className="font-mono font-medium">{pagLivro(cap, k)}</span></>
              ) : (
                <><span className="font-mono font-medium">{pagLivro(cap, k)}</span><span className="truncate text-[10px] uppercase tracking-widest text-[#a8a396]">{projetoNome} · caderno de engenharia</span></>
              )}
            </div>
          </>
        )}
        {!existe && s && (
          <div className="absolute inset-0 grid place-items-center text-[#d4cbba] font-hl-serif text-3xl" aria-hidden>❦</div>
        )}
      </div>
    );
  };

  // ---------- Capa e sumário (Stitch: html/guia-capa-sumario.html) ----------
  if (modo === 'capa') {
    const tituloCapa = documento.titulo.replace(/\s+(do|no) homelab$/i, '');
    const sufixo = /\s+(do|no) homelab$/i.exec(documento.titulo)?.[0]?.trim();
    const ehMarca = (i: number) => !!marca && marca.cap === i && (marca.cap > 0 || marca.p > 0);
    let grupoAnterior: string | null = null;
    return (
      <div ref={caixa} className="flex flex-col gap-6">
        {/* medidores invisíveis de todos os capítulos */}
        <div aria-hidden className="pointer-events-none fixed -left-[99999px] top-0" style={{ visibility: 'hidden' }}>
          {colW > 0 && conteudos.map((c, i) => (
            <div key={i} style={{ width: colW, height: colH, overflow: 'hidden' }}>
              <div ref={(el) => { medidores.current[i] = el; }} style={{ width: colW, height: colH, columnWidth: colW, columnGap: GAP, columnFill: 'auto', ['--hl-img-max' as string]: `${Math.round(colH * 0.62)}px` } as CSSProperties}>{c}</div>
            </div>
          ))}
        </div>
        <Barra topo={topo} busca={busca} setBusca={setBusca} achados={achados} buscaAberta={buscaAberta} setBuscaAberta={setBuscaAberta} abrir={abrir} sumario={null} capitulos={secoes.length} />
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* ESQUERDA: livro de capa dura */}
          <div className="flex flex-col items-center lg:col-span-5">
            <div className="relative flex w-full justify-center py-4" style={{ perspective: 1200 }}>
              <div className="absolute left-[54%] top-1 z-0 flex h-8 w-5 -translate-x-1/2 items-end justify-center rounded-t-sm bg-[#c83e2b] pb-0.5 shadow-md" aria-hidden>
                <div className="h-0 w-0 border-b-[6px] border-l-[10px] border-r-[10px] border-b-[#f6f3ec] border-l-transparent border-r-transparent" />
              </div>
              <button type="button" onClick={() => (marca ? abrir(marca.cap, marca.p) : abrir(0))} aria-label={`Abrir ${documento.titulo}`}
                className="relative z-10 flex aspect-[1/1.42] w-[280px] select-none flex-col justify-between rounded-l-md rounded-r-xl border-y border-r border-[#1f3566]/40 p-6 text-left text-hl-ouro shadow-[20px_24px_44px_-8px_rgba(31,53,102,0.28),6px_10px_18px_-4px_rgba(0,0,0,0.12),-2px_0_6px_rgba(0,0,0,0.08)] transition-transform duration-300 hover:scale-[1.01] hover:[transform:rotateY(-4deg)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-hl-shu sm:w-[320px]"
                style={{ backgroundColor: '#1f3566', backgroundImage: 'repeating-linear-gradient(0deg, rgba(255,255,255,0.035), rgba(255,255,255,0.035) 1px, transparent 1px, transparent 3px), repeating-linear-gradient(90deg, rgba(0,0,0,0.12), rgba(0,0,0,0.12) 1px, transparent 1px, transparent 3px)' }}>
                <span className="pointer-events-none absolute bottom-0 left-0 top-0 w-8 rounded-l-md bg-gradient-to-r from-black/50 via-black/20 to-transparent shadow-[inset_4px_0_8px_rgba(255,255,255,0.18),inset_-8px_0_16px_rgba(0,0,0,0.45)]" aria-hidden />
                <span className="pointer-events-none absolute bottom-0 left-7 top-0 w-px bg-white/10" aria-hidden />
                <span className="relative z-10 flex items-start justify-between border-b border-hl-ouro/25 pb-3 pl-6">
                  <span className="font-hl-serif text-xs italic tracking-wider text-[#f5d78a]/90">Edição de leitura</span>
                  <span className="font-hl-serif text-[11px] tracking-widest text-hl-ouro/80">{fmtData(documento.atualizado_em).slice(3)}</span>
                </span>
                <span className="relative z-10 my-auto flex flex-col items-center gap-3 pl-6 text-center">
                  <span className="block pt-1 font-hl-serif text-sm tracking-[0.3em] text-[#f5d78a]">{projetoNome} · 箱庭</span>
                  <span className="font-hl-serif text-2xl font-semibold leading-tight tracking-tight text-hl-ouro [text-shadow:0_1px_1px_rgba(0,0,0,0.4),0_-0.5px_0.5px_rgba(255,235,175,0.5)] sm:text-3xl">
                    {tituloCapa}{sufixo && <><br />{sufixo}</>}
                  </span>
                  <span className="relative my-2 rounded-full border border-hl-ouro/30 bg-[#1e1b4b]/40 p-3">
                    <svg className="h-20 w-20 fill-none stroke-current stroke-[1.2] text-hl-ouro/90" viewBox="0 0 100 100" aria-hidden>
                      <circle cx="50" cy="50" r="44" strokeDasharray="2 3" opacity="0.4" /><circle cx="50" cy="50" r="38" opacity="0.3" />
                      <rect x="28" y="32" width="18" height="36" rx="2" strokeWidth="1.5" />
                      <line x1="31" x2="43" y1="40" y2="40" strokeWidth="1" /><line x1="31" x2="43" y1="46" y2="46" strokeWidth="1" /><line x1="31" x2="43" y1="52" y2="52" strokeWidth="1" /><line x1="31" x2="43" y1="58" y2="58" strokeWidth="1" />
                      <circle cx="34" cy="36" r="0.8" fill="#dfb15b" /><circle cx="38" cy="36" r="0.8" fill="#dfb15b" />
                      <path d="M 68 68 Q 62 56 60 48 Q 58 40 64 36" strokeLinecap="round" strokeWidth="1.5" /><path d="M 60 48 Q 54 44 50 46" strokeLinecap="round" />
                      <ellipse cx="66" cy="34" rx="9" ry="5" opacity="0.85" strokeWidth="1" /><ellipse cx="50" cy="44" rx="6" ry="3.5" opacity="0.85" strokeWidth="1" /><ellipse cx="61" cy="42" rx="7" ry="4" opacity="0.85" strokeWidth="1" />
                      <line x1="22" x2="78" y1="72" y2="72" strokeLinecap="round" strokeWidth="1.5" /><path d="M 20 75 Q 50 82 80 75" opacity="0.3" strokeDasharray="1 2" />
                    </svg>
                  </span>
                  <span className="max-w-[210px] font-hl-serif text-xs italic leading-relaxed text-[#f5d78a]/80">{secoes.length} capítulos · {totalPag} páginas</span>
                </span>
                <span className="relative z-10 flex items-center justify-between border-t border-hl-ouro/25 pl-6 pt-3 font-hl-serif text-[10px] uppercase tracking-widest text-hl-ouro/90">
                  <span>{projetoNome}</span><span>MochiMoney</span>
                </span>
                <span className="pointer-events-none absolute -right-3 bottom-1 top-1 flex w-3 flex-col justify-around rounded-r-sm border-y border-r border-[#d4cbba] bg-[#e8e2d4] py-2 shadow-sm" aria-hidden>
                  <span className="h-px w-full bg-[#c2b9a7]/60" /><span className="h-px w-full bg-[#c2b9a7]/60" /><span className="h-px w-full bg-[#c2b9a7]/60" />
                </span>
              </button>
              <div className="absolute -bottom-6 left-[56%] z-20 flex h-10 w-5 -translate-x-1/2 flex-col justify-end bg-[#c83e2b] shadow-md" aria-hidden>
                <div className="flex h-3 w-full bg-transparent">
                  <div className="h-full w-1/2 border-b-[6px] border-l-[10px] border-b-transparent border-l-[#c83e2b]" />
                  <div className="h-full w-1/2 border-b-[6px] border-r-[10px] border-b-transparent border-r-[#c83e2b]" />
                </div>
              </div>
            </div>
            <div className="mt-8 flex w-full max-w-[340px] flex-col gap-2.5">
              <button type="button" onClick={() => abrir(0)} className="flex w-full items-center justify-center gap-2.5 rounded-2xl bg-[#1f3566] px-5 py-3 text-sm font-semibold text-white shadow-md transition-all duration-150 hover:bg-[#395697] active:scale-[0.98]">
                <span className="material-symbols-outlined text-lg" aria-hidden>menu_book</span><span>Abrir o livro</span>
              </button>
              {marca && (marca.cap > 0 || marca.p > 0) && secoes[marca.cap] && (
                <button type="button" onClick={() => abrir(marca.cap, marca.p)} className="group flex w-full items-center justify-between rounded-2xl border border-hl-outline-variant bg-[#fcf9f0] px-4 py-2.5 text-xs font-semibold text-hl-on-surface transition-all duration-150 hover:bg-[#f6f4ea] active:scale-[0.98]">
                  <span className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-base text-[#c83e2b] [font-variation-settings:'FILL'_1]" aria-hidden>bookmark</span>
                    <span>Continuar de onde parei (cap. {marca.cap + 1}, p. {pagLivro(marca.cap, marca.p)})</span>
                  </span>
                  <span className="rounded-full bg-[#fe7d62]/30 px-2 py-0.5 text-[10px] font-bold text-[#ad412b] transition-colors group-hover:bg-[#fe7d62]/50">Pág. {pagLivro(marca.cap, marca.p)}</span>
                </button>
              )}
              <p className="mt-1 text-center text-[11px] leading-normal text-hl-on-surface-variant">
                Cópia de leitura do documento original, atualizada em <span className="font-medium text-hl-on-surface">{fmtData(documento.atualizado_em)}</span>.
                {documento.link_externo && <> Edições no <a href={documento.link_externo} target="_blank" rel="noreferrer" className="font-medium text-hl-primary underline">original</a>.</>}
              </p>
            </div>
          </div>

          {/* DIREITA: sumário */}
          <div className="lg:col-span-7">
            <div className="relative overflow-hidden rounded-2xl border border-hl-outline-variant bg-[#faf8f3] p-6 shadow-[0_2px_14px_rgba(44,74,138,0.04),0_1px_3px_rgba(0,0,0,0.05)] sm:p-8">
              <div className="pointer-events-none absolute right-0 top-0 h-24 w-24 rounded-tr-2xl bg-gradient-to-bl from-[#eae8dd]/40 to-transparent" />
              <div className="pointer-events-none absolute right-6 top-6 flex h-9 w-9 rotate-3 select-none flex-col items-center justify-center rounded border-2 border-[#c83e2b]/80 p-0.5 text-[#c83e2b] opacity-90 sm:right-8 sm:top-8" aria-hidden>
                <span className="font-hl-serif text-[10px] font-bold leading-none">定版</span>
                <span className="mt-0.5 font-mono text-[7px] uppercase leading-none tracking-tighter">homelab</span>
              </div>
              <div className="mb-5 border-b border-hl-outline-variant/80 pb-5 pr-12">
                <div className="mb-1 flex items-center gap-2">
                  <span className="font-hl-serif text-xs font-semibold tracking-wider text-hl-primary">目次 · ÍNDICE</span>
                  <span className="h-1.5 w-1.5 rounded-full bg-[#c83e2b]" />
                  <span className="font-mono text-[11px] uppercase tracking-wider text-hl-on-surface-variant">Documentação {projetoNome}</span>
                </div>
                <h2 className="font-hl-serif text-2xl font-semibold tracking-tight text-hl-on-surface sm:text-3xl">Sumário geral</h2>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-hl-on-surface-variant">
                  <span>{secoes.length} capítulos</span><span className="text-hl-outline-variant">•</span>
                  <span className="tabular-nums">{totalPag} páginas numeradas</span><span className="text-hl-outline-variant">•</span>
                  <span className="inline-flex items-center gap-1 text-[#2f7d4f]"><span className="h-1.5 w-1.5 rounded-full bg-[#2f7d4f]" />Atualizado em {fmtData(documento.atualizado_em)}</span>
                </div>
              </div>
              <div className="flex max-h-[580px] flex-col divide-y divide-hl-outline-variant/30 overflow-y-auto pr-2 text-xs sm:text-sm">
                {secoes.map((s, i) => {
                  const t = partesDoTitulo(s.titulo, i);
                  const cabecaGrupo = t.grupo && t.grupo !== grupoAnterior ? t.grupo : null;
                  grupoAnterior = t.grupo ?? (secoes[i + 1]?.titulo.startsWith(`${s.titulo} · `) ? s.titulo : null);
                  const num = t.numero === '序' ? '' : `${Number(t.numero)}.`;
                  return (
                    <div key={s.id}>
                      {cabecaGrupo && <p className="pb-1 pt-4 text-[10.5px] font-extrabold uppercase tracking-[0.16em] text-hl-shu">{cabecaGrupo}</p>}
                      {ehMarca(i) ? (
                        <button type="button" onClick={() => abrir(marca!.cap, marca!.p)} className="-mx-3 my-0.5 flex w-[calc(100%+1.5rem)] items-center justify-between rounded-xl border border-[#ad412b]/20 bg-[#fe7d62]/15 px-3 py-2.5 text-left shadow-sm transition-all">
                          <span className="flex min-w-0 items-center gap-2">
                            <span className="material-symbols-outlined shrink-0 text-base text-[#c83e2b] [font-variation-settings:'FILL'_1]" aria-hidden>bookmark</span>
                            <span className="flex min-w-0 items-center gap-1.5 truncate font-semibold tracking-tight text-hl-on-surface">{num} {t.grupo === 'Softwares' && <IconeSoftware nome={t.nome} tamanho={18} />}<span className="truncate">{t.nome}</span></span>
                            <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-[#c83e2b] px-2 py-0.5 text-[10px] font-semibold text-white shadow-sm">Continuar lendo</span>
                          </span>
                          <span className="flex shrink-0 items-center gap-2 pl-2">
                            <span className="font-mono text-xs font-bold tabular-nums text-[#ad412b]">{pagLivro(marca!.cap, marca!.p)}</span>
                            <span className="material-symbols-outlined text-xs text-[#ad412b]" aria-hidden>arrow_forward</span>
                          </span>
                        </button>
                      ) : (
                        <button type="button" onClick={() => abrir(i)} className="group flex w-full items-baseline justify-between py-2.5 text-left transition-colors hover:text-hl-primary">
                          <span className={`shrink-0 text-hl-on-surface transition-colors group-hover:text-hl-primary ${t.numero === '序' ? 'font-medium' : ''}`}>
                            {num && <span className="font-semibold text-hl-on-surface">{num}</span>} {t.grupo === 'Softwares' && <IconeSoftware nome={t.nome} tamanho={18} className="mr-1 translate-y-[3px]" />}{t.nome}
                          </span>
                          <span className="mx-2 min-w-4 flex-grow translate-y-[-3px] border-b border-dotted border-hl-outline-variant/80" />
                          <span className="shrink-0 font-mono text-xs tabular-nums text-hl-on-surface-variant group-hover:text-hl-primary">{inicio[i]}</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-hl-outline-variant/60 pt-3 text-[11px] text-hl-on-surface-variant">
                <span className="flex items-center gap-1.5"><span className="material-symbols-outlined text-xs text-hl-primary" aria-hidden>import_contacts</span>Páginas duplas no computador; uma página no celular</span>
                <span className="font-mono text-xs">Pág. 1 – {totalPag}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ---------- Leitura ----------
  const t = partesDoTitulo(secoes[pos.cap]?.titulo || '', pos.cap);
  const progresso = Math.min(100, ((pagLivro(pos.cap, pos.p) + passo - 1) / Math.max(1, totalPag)) * 100);
  const v = virada;
  const animProx = 'hl-virar-prox 0.78s cubic-bezier(.32,.08,.22,1) forwards';
  const animAnt = 'hl-virar-ant 0.78s cubic-bezier(.32,.08,.22,1) forwards';

  return (
    <div className="grid gap-4">
      <style>{`
        @keyframes hl-virar-prox { from { transform: rotateY(0deg); } to { transform: rotateY(-180deg); } }
        @keyframes hl-virar-ant { from { transform: rotateY(0deg); } to { transform: rotateY(180deg); } }
        @keyframes hl-sombra { 0% { opacity: 0; } 50% { opacity: .55; } 100% { opacity: 0; } }
      `}</style>
      <Barra topo={topo} busca={busca} setBusca={setBusca} achados={achados} buscaAberta={buscaAberta} setBuscaAberta={setBuscaAberta} abrir={abrir}
        sumario={() => setModo('capa')} />

      <div ref={caixa} className="relative w-full pb-9">
        {larg > 0 && (
          <div className="relative mx-auto rounded-[22px] border border-hl-capa-escura bg-hl-capa shadow-[0_20px_45px_-12px_rgba(26,20,15,0.28),0_8px_18px_-6px_rgba(26,20,15,0.18)]"
            style={{ width: duas ? pagW * 2 + borda * 2 : pagW + borda * 2, padding: borda, perspective: 2400 }}
            onTouchStart={(e) => { toque.current = e.touches[0].clientX; }}
            onTouchEnd={(e) => { if (toque.current == null) return; const dx = e.changedTouches[0].clientX - toque.current; toque.current = null; if (Math.abs(dx) > 50) virar(dx < 0 ? 'prox' : 'ant'); }}>
            {/* fita marcadora: sai por baixo do livro, atrás das páginas (10/11/2026: antes ficava em cima do texto) */}
            <div className="pointer-events-none absolute z-0 w-5 sm:w-6" style={{ right: duas ? 144 : 96, top: borda + 24, bottom: -34 }} aria-hidden>
              <div className="h-full w-full bg-[#c93b2b] shadow-md [clip-path:polygon(0%_0%,100%_0%,100%_100%,50%_calc(100%-9px),0%_100%)]" />
            </div>
            <div className="relative z-10 flex overflow-hidden rounded-[16px]" style={{ transformStyle: 'preserve-3d' }}>
              {duas ? (
                <>
                  {/* esquerda: na virada para trás, embaixo fica a página nova */}
                  {Pagina({ cap: v?.dir === 'ant' ? v.para.cap : pos.cap, k: v?.dir === 'ant' ? v.para.p : pos.p, lado: 'esq' })}
                  {/* direita: na virada para a frente, embaixo fica a página nova */}
                  {Pagina({ cap: v?.dir === 'prox' ? v.para.cap : pos.cap, k: v?.dir === 'prox' ? v.para.p + 1 : pos.p + 1, lado: 'dir' })}
                  {v && (
                    <div className="absolute top-0 z-20" style={{ width: pagW, height: pagH, left: v.dir === 'prox' ? pagW : 0, transformOrigin: v.dir === 'prox' ? 'left center' : 'right center', transformStyle: 'preserve-3d', animation: v.dir === 'prox' ? animProx : animAnt }}
                      onAnimationEnd={(e) => { if (e.animationName.startsWith('hl-virar')) fimDaVirada(); }}>
                      <div className="absolute inset-0 [backface-visibility:hidden]">
                        {v.dir === 'prox' ? Pagina({ cap: v.de.cap, k: v.de.p + 1, lado: 'dir' }) : Pagina({ cap: v.de.cap, k: v.de.p, lado: 'esq' })}
                        <div className="absolute inset-0 pointer-events-none bg-gradient-to-l from-black/25 to-transparent" style={{ animation: 'hl-sombra 0.78s ease forwards' }} />
                      </div>
                      <div className="absolute inset-0 [backface-visibility:hidden] [transform:rotateY(180deg)]">
                        {v.dir === 'prox' ? Pagina({ cap: v.para.cap, k: v.para.p, lado: 'esq' }) : Pagina({ cap: v.para.cap, k: v.para.p + 1, lado: 'dir' })}
                        <div className="absolute inset-0 pointer-events-none bg-gradient-to-r from-black/20 to-transparent" style={{ animation: 'hl-sombra 0.78s ease forwards' }} />
                      </div>
                    </div>
                  )}
                  <div className="absolute inset-y-0 z-10 w-px bg-black/10 pointer-events-none" style={{ left: pagW }} aria-hidden />
                </>
              ) : (
                <>
                  {Pagina({ cap: v ? (v.dir === 'prox' ? v.para.cap : v.de.cap) : pos.cap, k: v ? (v.dir === 'prox' ? v.para.p : v.de.p) : pos.p, lado: 'unica' })}
                  {v && (
                    <div className="absolute top-0 left-0 z-20" style={{ width: pagW, height: pagH, transformOrigin: 'left center', transformStyle: 'preserve-3d', animation: v.dir === 'prox' ? 'hl-virar-prox 0.7s cubic-bezier(.32,.08,.22,1) forwards' : 'hl-virar-prox 0.7s cubic-bezier(.32,.08,.22,1) reverse forwards' }}
                      onAnimationEnd={(e) => { if (e.animationName.startsWith('hl-virar')) fimDaVirada(); }}>
                      <div className="absolute inset-0 [backface-visibility:hidden]">
                        {Pagina({ cap: v.dir === 'prox' ? v.de.cap : v.para.cap, k: v.dir === 'prox' ? v.de.p : v.para.p, lado: 'unica' })}
                      </div>
                      <div className="absolute inset-0 [backface-visibility:hidden] [transform:rotateY(180deg)] bg-[#efe8da]" />
                    </div>
                  )}
                </>
              )}
              {/* cantinho dobrado: avança */}
              <button type="button" onClick={() => virar('prox')} aria-label="Próxima página"
                className="group absolute bottom-0 right-0 z-30 w-10 h-10" title="Próxima página">
                <span className="absolute inset-0 bg-[#ede5d5] group-hover:bg-[#e4d9c4] shadow-[-3px_-3px_5px_rgba(0,0,0,0.18)] transition-colors [clip-path:polygon(100%_0,0_100%,100%_100%)]" />
                <span className="material-symbols-outlined pointer-events-none absolute bottom-1 right-1 text-[13px] text-[#818177] transition-colors group-hover:text-hl-primary" aria-hidden>auto_stories</span>
              </button>
            </div>
          </div>
        )}
{/* medidores invisíveis de todos os capítulos */}
        <div aria-hidden className="pointer-events-none fixed -left-[99999px] top-0" style={{ visibility: 'hidden' }}>
          {colW > 0 && conteudos.map((c, i) => (
            <div key={i} style={{ width: colW, height: colH, overflow: 'hidden' }}>
              <div ref={(el) => { medidores.current[i] = el; }} style={{ width: colW, height: colH, columnWidth: colW, columnGap: GAP, columnFill: 'auto', ['--hl-img-max' as string]: `${Math.round(colH * 0.62)}px` } as CSSProperties}>{c}</div>
            </div>
          ))}
        </div>
        {/* medidor invisível do capítulo atual */}
        <div aria-hidden className="absolute left-0 top-0 overflow-hidden pointer-events-none" style={{ visibility: 'hidden', width: colW, height: colH }}>
          <div ref={medidor} onLoadCapture={() => medir()} style={{ width: colW, height: colH, columnWidth: colW, columnGap: GAP, columnFill: 'auto', ['--hl-img-max' as string]: `${Math.round(colH * 0.62)}px` } as CSSProperties}>
            {conteudos[pos.cap]}
          </div>
        </div>
      </div>

      {!barraExterna && <nav className="flex flex-col sm:flex-row items-center justify-between gap-3 rounded-2xl border border-hl-outline-variant bg-[#fcf9f0] px-3 py-2.5 sm:px-5" aria-label="Navegação do livro">
        <button type="button" onClick={() => virar('ant')} disabled={pos.cap === 0 && pos.p === 0}
          className="flex items-center gap-1.5 rounded-xl border border-hl-outline-variant bg-white px-3 py-1.5 text-xs font-medium tracking-tight shadow-sm hover:bg-[#f6f4ea] active:scale-[0.98] disabled:opacity-40">
          <span className="material-symbols-outlined text-[18px]" aria-hidden>chevron_left</span><span className="hidden sm:inline">Página anterior</span>
        </button>
        <div className="flex w-full max-w-md flex-col gap-1.5 px-2">
          <div className="flex justify-between text-[11px] text-hl-on-surface-variant">
            <span className="truncate font-medium text-hl-on-surface" title={t.nome}>Capítulo {pos.cap + 1} de {secoes.length} · {t.nome}</span>
            <span className="shrink-0 pl-2 font-mono text-[#818177]">{pagLivro(pos.cap, pos.p)} de {totalPag} páginas ({Math.round((pagLivro(pos.cap, pos.p) / totalPag) * 100)}%)</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#e3ded2]">
            <div className="h-full rounded-full bg-hl-primary transition-all duration-300" style={{ width: `${progresso}%` }} />
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="hidden md:inline-flex items-center gap-1 text-[11px] text-[#818177]">Teclas:
            <kbd className="rounded border border-hl-outline-variant bg-hl-surface-low px-1.5 py-0.5 font-mono text-[10px]">←</kbd>
            <kbd className="rounded border border-hl-outline-variant bg-hl-surface-low px-1.5 py-0.5 font-mono text-[10px]">→</kbd>
          </span>
          <button type="button" onClick={() => virar('prox')} disabled={pos.cap === secoes.length - 1 && pos.p + passo >= nPag}
            className="flex items-center gap-1.5 rounded-xl bg-[#103473] px-3.5 py-1.5 text-xs font-semibold tracking-tight text-white shadow-sm hover:bg-[#1d3d7c] active:scale-[0.98] disabled:opacity-40">
            <span className="hidden sm:inline">Próxima página</span><span className="material-symbols-outlined text-[18px]" aria-hidden>chevron_right</span>
          </button>
        </div>
      </nav>}
    </div>
  );
}

/** Barra de cima: abas dos livros, busca com resultados e botão do sumário. */
function Barra({ topo, busca, setBusca, achados, buscaAberta, setBuscaAberta, abrir, sumario, capitulos }: {
  topo?: ReactNode;
  busca: string;
  setBusca: (s: string) => void;
  achados: { i: number; s: Secao; n: number }[] | null;
  buscaAberta: boolean;
  setBuscaAberta: (b: boolean) => void;
  abrir: (cap: number, p?: number, termo?: string) => void;
  sumario: (() => void) | null;
  /** Na capa a barra é um cartão e mostra o total de capítulos (desenho do Stitch). */
  capitulos?: number;
}) {
  const campo = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); campo.current?.focus(); } };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, []);
  const cartao = capitulos != null;
  return (
    <section className={`flex flex-col justify-between gap-3 md:flex-row md:items-center ${cartao ? 'rounded-2xl border border-hl-outline-variant bg-white/80 p-3.5 shadow-[0_2px_14px_rgba(44,74,138,0.04),0_1px_3px_rgba(0,0,0,0.05)] backdrop-blur-sm' : 'px-1 py-1'}`}>
      <div className="hide-scrollbar min-w-0 overflow-x-auto">{topo}</div>
      <div className={`flex items-center gap-2.5 ${cartao ? 'flex-1 justify-end md:max-w-md' : 'w-full justify-end md:w-auto'}`}>
        <div className={`relative ${cartao ? 'w-full' : 'flex-1 md:w-64'}`}>
          <span className="material-symbols-outlined pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[18px] text-[#818177]" aria-hidden>search</span>
          <input ref={campo} type="search" value={busca} onChange={(e) => { setBusca(e.target.value); setBuscaAberta(true); }} onFocus={() => setBuscaAberta(true)}
            placeholder={cartao ? 'Buscar no sumário (ex.: VLAN, Proxmox, backup)…' : 'Buscar no livro'} aria-label="Buscar no livro"
            className={`w-full rounded-xl border border-hl-outline-variant py-1.5 pl-9 pr-14 text-xs text-hl-on-surface transition-all placeholder:text-[#818177] focus:border-hl-primary focus:outline-none focus:ring-1 focus:ring-hl-primary ${cartao ? 'bg-[#fcf9f0]' : 'bg-white'}`} />
          <kbd className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded border border-hl-outline-variant bg-[#f0eee4] px-1.5 py-0.5 font-mono text-[10px] text-[#65655c]">⌘K</kbd>
          {buscaAberta && achados && (
            <div className="absolute right-0 top-full z-40 mt-1 max-h-80 w-[min(92vw,380px)] overflow-y-auto rounded-2xl border border-hl-outline-variant bg-white p-1.5 shadow-xl">
              {achados.length === 0 ? <p className="px-3 py-2 text-sm text-hl-on-surface-variant">Nada encontrado.</p> : achados.map(({ i, s, n }) => (
                <button key={s.id} type="button" onClick={() => abrir(i, 0, busca.trim())} className="w-full rounded-xl px-3 py-2 text-left text-sm hover:bg-[#fcf9f0]">
                  <span className="font-semibold">{s.titulo}</span> <span className="text-xs text-hl-on-surface-variant">· {n} {n === 1 ? 'vez' : 'vezes'}</span>
                </button>
              ))}
            </div>
          )}
        </div>
        {cartao && (
          <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-xl border border-[#2f7d4f]/30 bg-[#f6f4ea] px-2.5 py-1.5 text-[11px] font-medium text-[#2f7d4f]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#2f7d4f]" />{capitulos} capítulos
          </span>
        )}
        {sumario && (
          <button type="button" onClick={sumario} className="inline-flex items-center gap-1.5 rounded-xl border border-hl-outline-variant bg-white px-3.5 py-1.5 text-xs font-medium tracking-tight text-hl-on-surface shadow-sm transition-all hover:bg-[#f6f4ea] active:scale-[0.98]">
            <span className="material-symbols-outlined text-[18px] text-hl-primary" aria-hidden>list_alt</span>Sumário
          </button>
        )}
      </div>
    </section>
  );
}
