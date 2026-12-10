'use client';

// Glossário japonês do Homelab (Stitch, 12/11/2026): balão ao tocar numa palavra nas telas, a página do glossário
// (grade + ficha aberta + folha de QR para imprimir) e a ficha pública aberta pelo QR. Ajustes ao desenho para não
// inventar dados: sem códigos "DICT-JP-01", "#05", "LBL-KURA-005", "v2.4/v2.5", "Rack 01", sem a nota de radical
// (蔵 não tem o radical 艸 como significado) e sem o selo "Online".

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { svgQr } from '@/lib/busca/qr';
import { PALAVRAS, linkFicha, ouvir, palavraPorId, type CategoriaPalavra, type Palavra } from '@/lib/homelab/glossario';

/** QR do link da ficha. Montado só no navegador, porque o link usa o endereço do site aberto. */
export function QrSvg({ id, className }: { id: string; className?: string }) {
  const [svg, setSvg] = useState('');
  useEffect(() => { setSvg(svgQr(linkFicha(id), { cor: '#1d232b', margem: 1 })); }, [id]);
  return <span className={cn('block [&>svg]:h-full [&>svg]:w-full', className)} aria-hidden dangerouslySetInnerHTML={{ __html: svg }} />;
}

function BotaoOuvir({ p, grande, className }: { p: Palavra; grande?: boolean; className?: string }) {
  const [semVoz, setSemVoz] = useState(false);
  return (
    <button type="button" onClick={(e) => { e.stopPropagation(); setSemVoz(!ouvir(p)); }} title={semVoz ? 'Este aparelho não tem voz em japonês' : `Ouvir “${p.kana}”`}
      aria-label={`Ouvir a pronúncia de ${p.romaji}`}
      className={cn(grande ? 'w-full justify-center gap-2.5 rounded-xl bg-hl-primary py-3 text-sm font-semibold text-white hover:bg-hl-primary-hover' : 'gap-1 text-[11px] text-hl-on-surface-variant hover:text-hl-primary', 'inline-flex items-center transition-colors', className)}>
      <span className={cn('material-symbols-outlined', grande ? 'text-[20px]' : 'text-[15px]')} aria-hidden>volume_up</span>
      {grande ? <>Ouvir pronúncia <span className="rounded bg-white/20 px-1.5 font-mono text-[10px]">JP</span></> : semVoz ? 'Sem voz' : 'Ouvir'}
    </button>
  );
}

/** Palavra japonesa clicável nas telas: abre o balão com leitura, significado e áudio. */
export function PalavraJp({ id, className, children }: { id: string; className?: string; children?: React.ReactNode }) {
  const p = palavraPorId(id);
  const [aberto, setAberto] = useState(false);
  const caixa = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!aberto) return;
    const fora = (e: MouseEvent) => { if (caixa.current && !caixa.current.contains(e.target as Node)) setAberto(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setAberto(false); };
    document.addEventListener('mousedown', fora); window.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', fora); window.removeEventListener('keydown', esc); };
  }, [aberto]);
  if (!p) return <span className={className}>{children}</span>;
  return (
    <span ref={caixa} className="relative inline-block align-baseline">
      <button type="button" onClick={() => setAberto(!aberto)} aria-expanded={aberto} aria-label={`${p.kanji}: ${p.romaji}, ${p.significado}. Toque para ver a ficha.`}
        className={cn('cursor-help rounded decoration-dotted underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hl-primary/40', className)}>
        {children ?? p.kanji}
      </button>
      {aberto && (
        <span role="dialog" aria-label={`Ficha de ${p.romaji}`}
          className="absolute left-0 top-full z-50 mt-2.5 block w-[min(20rem,80vw)] rounded-2xl border border-hl-primary/30 bg-hl-card p-4 text-left font-hl-sans text-sm font-normal not-italic tracking-normal text-hl-on-surface shadow-xl before:absolute before:-top-2 before:left-5 before:h-3.5 before:w-3.5 before:rotate-45 before:border-l before:border-t before:border-hl-primary/30 before:bg-hl-card">
          <span className="mb-2.5 flex items-center justify-between border-b border-hl-outline-variant/70 pb-2">
            <span className="flex items-center gap-1.5"><span className="rounded border-[1.5px] border-hl-shu px-1 text-[10px] font-bold text-hl-shu">語彙</span><span className="font-mono text-[11px] text-hl-primary">{p.categoria === 'marca' ? 'Marca das telas' : 'Aparelho da casa'}</span></span>
            <button type="button" onClick={() => setAberto(false)} aria-label="Fechar" className="text-hl-on-surface-variant hover:text-hl-on-surface"><span className="material-symbols-outlined text-[16px]" aria-hidden>close</span></button>
          </span>
          <span className="flex items-start justify-between gap-3">
            <span className="flex items-end gap-3">
              <span className="flex flex-col items-center"><span className="text-[11px] text-hl-on-surface-variant">{p.kana}</span><span className="text-3xl font-bold leading-none text-hl-primary">{p.kanji}</span></span>
              <span className="pb-0.5"><span className="rounded border border-hl-primary/20 bg-hl-primary-container/40 px-1.5 py-0.5 font-mono text-xs font-bold text-hl-primary">{p.romaji}</span><span className="ml-1.5 font-mono text-[11px] text-hl-on-surface-variant">/{p.silabas}/</span></span>
            </span>
            <button type="button" onClick={() => ouvir(p)} aria-label="Ouvir pronúncia" className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-hl-primary/20 bg-hl-primary-container/40 text-hl-primary hover:bg-hl-primary hover:text-white"><span className="material-symbols-outlined text-[19px]" aria-hidden>volume_up</span></button>
          </span>
          <span className="mt-3 block rounded-xl border border-hl-outline-variant bg-hl-surface-low p-2.5"><span className="block font-mono text-[10px] font-bold uppercase tracking-wider text-hl-on-surface-variant">Significado</span><span className="mt-0.5 block font-semibold">“{p.significado}”</span></span>
          <span className="mt-2.5 flex gap-2 text-xs leading-relaxed text-hl-on-surface-variant"><span className="material-symbols-outlined shrink-0 text-[16px] text-hl-primary" aria-hidden>lightbulb</span>No Hakoniwa: {p.noHakoniwa}</span>
          <span className="mt-3 flex justify-end border-t border-hl-outline-variant/70 pt-2.5"><Link href={`/homelab/glossario?p=${p.id}`} className="inline-flex items-center gap-1 text-xs font-semibold text-hl-primary hover:underline">Abrir ficha completa<span className="material-symbols-outlined text-[14px]" aria-hidden>arrow_forward</span></Link></span>
        </span>
      )}
    </span>
  );
}

function Cartao({ p, ativo, onAbrir }: { p: Palavra; ativo: boolean; onAbrir: () => void }) {
  return (
    <article className={cn('flex flex-col rounded-2xl border bg-hl-card p-4 shadow-sm transition-colors', ativo ? 'border-hl-primary ring-2 ring-hl-primary/15' : 'border-hl-outline-variant hover:border-hl-primary/40')}>
      <div className="flex items-center justify-between">
        <span className={cn('rounded px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider', ativo ? 'bg-hl-primary text-white' : p.categoria === 'marca' ? 'border border-hl-shu/30 bg-hl-shu-container/50 text-hl-shu' : 'border border-hl-outline-variant bg-hl-surface-low text-hl-on-surface-variant')}>{p.tipo}</span>
        {p.mundo && <span className="text-[10px] text-hl-on-surface-variant">Mundo {p.mundo}</span>}
      </div>
      <div className="mt-2.5 flex items-baseline gap-2">
        <span className="text-[28px] font-bold leading-none text-hl-on-surface">{p.kanji}</span>
        <span className="font-mono text-sm font-bold text-hl-primary">{p.romaji}</span>
        <span className="font-mono text-[11px] text-hl-on-surface-variant">/{p.silabas}/</span>
      </div>
      <p className="mt-1.5 border-l-2 border-hl-shu pl-2 text-xs italic text-hl-on-surface">“{p.significado}”</p>
      <p className="mt-2.5 flex-1 rounded-xl border border-hl-outline-variant/60 bg-hl-surface-low/70 p-2.5 text-xs leading-relaxed text-hl-on-surface-variant"><strong className="font-semibold text-hl-primary">No Hakoniwa:</strong> {p.noHakoniwa}</p>
      <div className="mt-3 flex items-center justify-between border-t border-hl-outline-variant/60 pt-2.5">
        <div className="flex items-center gap-3">
          <BotaoOuvir p={p} />
          <button type="button" onClick={onAbrir} className="text-[11px] font-medium text-hl-primary hover:underline">{ativo ? 'Aberta ao lado' : 'Ver ficha →'}</button>
        </div>
        <QrSvg id={p.id} className="h-8 w-8 rounded border border-hl-outline-variant bg-white p-0.5" />
      </div>
    </article>
  );
}

function Ficha({ p }: { p: Palavra }) {
  const [copiado, setCopiado] = useState(false);
  return (
    <section className="space-y-4 rounded-[20px] border border-hl-outline-variant bg-hl-card p-5 shadow-sm">
      <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-wider text-hl-on-surface-variant"><span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-hl-shu" aria-hidden />Ficha aberta</span><span>{p.tipo}</span></div>
      <div className="rounded-2xl border border-hl-outline-variant bg-hl-surface-low/60 p-5 text-center">
        <div className="text-sm text-hl-shu">{p.kana}</div>
        <div className="mt-1 text-6xl font-bold leading-none text-hl-primary">{p.kanji}</div>
        <div className="mt-3 inline-flex items-center gap-2"><span className="rounded-lg border border-hl-outline-variant bg-hl-card px-2.5 py-1 font-mono text-sm font-bold">{p.romaji}</span><span className="font-mono text-xs text-hl-on-surface-variant">/{p.silabas}/</span></div>
        <p className="mt-2 text-xs text-hl-on-surface-variant">Significado: <strong className="text-hl-on-surface">“{p.significado}”</strong></p>
      </div>
      <div>
        <h3 className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-hl-shu"><span className="material-symbols-outlined text-[15px]" aria-hidden>help</span>No Hakoniwa</h3>
        <p className="rounded-xl border-l-4 border-hl-primary bg-hl-surface-low p-3 text-xs leading-relaxed">{p.noHakoniwa}</p>
      </div>
      <div>
        <h3 className="mb-1.5 font-mono text-[11px] uppercase tracking-wider text-hl-on-surface-variant">Cada parte da palavra</h3>
        <ul className="space-y-1.5">{p.partes.map((x) => <li key={x.k} className="flex items-center gap-2.5 text-xs"><span className="grid h-8 w-8 place-items-center rounded-lg border border-hl-outline-variant bg-hl-card text-lg font-bold text-hl-primary">{x.k}</span>“{x.s}”</li>)}</ul>
      </div>
      <div>
        <h3 className="mb-1.5 font-mono text-[11px] uppercase tracking-wider text-hl-on-surface-variant">Onde aparece</h3>
        <ul className="space-y-1 text-xs text-hl-on-surface">{p.telas.map((t) => <li key={t.nome} className="flex items-center gap-1.5"><span className="material-symbols-outlined text-[15px] text-hl-primary" aria-hidden>bookmark</span>{t.nome}</li>)}</ul>
      </div>
      <div className="space-y-2">
        <BotaoOuvir p={p} grande />
        <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(linkFicha(p.id)); setCopiado(true); setTimeout(() => setCopiado(false), 2000); } catch { /* sem permissão */ } }}
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-hl-outline-variant py-2 text-xs font-medium text-hl-primary hover:bg-hl-surface-low">
          <span className="material-symbols-outlined text-[16px]" aria-hidden>link</span>{copiado ? 'Link copiado' : 'Copiar link da ficha'}
        </button>
      </div>
      <div className="flex items-center gap-3 rounded-xl border border-hl-outline-variant bg-hl-surface-low/60 p-3">
        <QrSvg id={p.id} className="h-20 w-20 shrink-0 rounded-lg bg-white p-1" />
        <p className="text-[11px] leading-relaxed text-hl-on-surface-variant">Escaneie para abrir no celular. O mesmo QR pode ir na etiqueta do aparelho.</p>
      </div>
    </section>
  );
}

/** Página do glossário dentro do app (/homelab/glossario). */
export function GlossarioTela({ inicial }: { inicial?: string | null }) {
  const [busca, setBusca] = useState('');
  const [filtro, setFiltro] = useState<CategoriaPalavra | 'todas'>('todas');
  const [sel, setSel] = useState(palavraPorId(inicial ?? '')?.id ?? 'seki');
  const termo = busca.trim().toLowerCase();
  const lista = PALAVRAS.filter((p) => (filtro === 'todas' || p.categoria === filtro) && (!termo || [p.kanji, p.kana, p.romaji, p.id, p.significado, p.noHakoniwa].some((x) => x.toLowerCase().includes(termo))));
  const p = palavraPorId(sel)!;
  const conta = (c: CategoriaPalavra) => PALAVRAS.filter((x) => x.categoria === c).length;
  return (
    <div className="space-y-6 py-6">
      <header className="flex flex-col justify-between gap-4 border-b border-hl-outline-variant pb-5 lg:flex-row lg:items-end print:hidden">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded border border-hl-shu/30 bg-hl-shu-container/50 px-2 py-0.5 font-mono text-[11px] font-semibold text-hl-shu"><span className="h-1.5 w-1.5 rounded-full bg-hl-shu" aria-hidden />HAKONIWA // GLOSSÁRIO</span>
          <h1 className="mt-2 flex flex-wrap items-center gap-2 text-3xl font-extrabold tracking-tight text-hl-on-surface">Glossário japonês <span className="text-3xl font-normal text-hl-on-surface-variant/50" aria-hidden>辞</span><span className="rounded-full border border-hl-primary/20 bg-hl-primary-container/40 px-2 py-0.5 text-xs font-medium text-hl-primary">dicionário</span></h1>
          <p className="mt-1 max-w-xl text-sm text-hl-on-surface-variant">As palavras japonesas do projeto: nomes dos aparelhos e marcas das telas. Toque numa palavra em qualquer tela, ou escaneie o QR da etiqueta, para abrir a ficha.</p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <label className="flex h-10 items-center gap-2 rounded-xl border border-hl-outline-variant bg-hl-card px-3 focus-within:border-hl-primary">
            <span className="material-symbols-outlined text-lg text-hl-on-surface-variant" aria-hidden>search</span>
            <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar por kanji, romaji ou significado" aria-label="Buscar no glossário" className="w-56 min-w-0 border-0 bg-transparent p-0 text-sm focus:outline-none focus:ring-0" />
          </label>
          <button type="button" onClick={() => window.print()} className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-hl-outline-variant bg-hl-card px-3.5 text-sm font-semibold text-hl-primary hover:border-hl-primary"><span className="material-symbols-outlined text-lg" aria-hidden>qr_code_2</span>Imprimir QR das etiquetas</button>
        </div>
      </header>

      <div className="flex flex-wrap gap-2 print:hidden" role="group" aria-label="Filtrar">
        {([['todas', 'Todas', PALAVRAS.length], ['aparelho', 'Aparelhos da casa', conta('aparelho')], ['marca', 'Marcas das telas', conta('marca')]] as const).map(([v, r, n]) => (
          <button key={v} type="button" aria-pressed={filtro === v} onClick={() => setFiltro(v)} className={cn('inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs', filtro === v ? 'border-hl-primary bg-hl-primary font-semibold text-white' : 'border-hl-outline-variant bg-hl-card text-hl-on-surface')}>{r}<span className={cn('rounded-full px-1.5 text-[10px]', filtro === v ? 'bg-white/20' : 'bg-hl-surface-high')}>{n}</span></button>
        ))}
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 print:hidden">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-8">
          {lista.length === 0 && <p className="col-span-full rounded-2xl border border-dashed border-hl-outline-variant p-6 text-center text-sm text-hl-on-surface-variant">Nenhuma palavra com “{busca}”.</p>}
          {lista.map((x) => <Cartao key={x.id} p={x} ativo={x.id === sel} onAbrir={() => setSel(x.id)} />)}
        </div>
        <aside className="lg:sticky lg:top-4 lg:col-span-4"><Ficha p={p} /></aside>
      </div>
      <p className="flex items-center gap-2 rounded-2xl border border-hl-outline-variant bg-hl-card p-4 text-xs text-hl-on-surface-variant print:hidden"><span className="material-symbols-outlined text-lg text-hl-shu" aria-hidden>edit_note</span>As leituras e os significados são os do dicionário; a linha “No Hakoniwa” explica por que o nome foi escolhido.</p>

      {/* folha de impressão: um QR por palavra, para recortar e colar ao lado da palavra impressa */}
      <div className="hidden print:grid print:grid-cols-3 print:gap-3">
        {PALAVRAS.filter((x) => filtro === 'todas' || x.categoria === filtro).map((x) => (
          <div key={x.id} className="flex items-center gap-2 rounded-lg border border-black/30 p-2 [break-inside:avoid]">
            <QrSvg id={x.id} className="h-16 w-16 shrink-0" />
            <div className="min-w-0"><div className="text-2xl font-bold leading-none">{x.kanji}</div><div className="font-mono text-[10px]">{x.romaji}</div><div className="text-[9px] leading-tight">{x.significado}</div></div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Ficha pública aberta pelo QR (/p/glossario/<id>), sem login. */
export function FichaPublica({ id }: { id: string }) {
  const p = palavraPorId(id);
  const [aviso, setAviso] = useState<string | null>(null);
  if (!p) return (
    <main className="mx-auto max-w-md space-y-3 px-5 py-10 text-center">
      <p className="text-sm text-hl-on-surface-variant">Palavra não encontrada no glossário.</p>
      <Link href="/p/glossario" className="text-sm font-semibold text-hl-primary hover:underline">Ver todas as palavras</Link>
    </main>
  );
  return (
    <main className="mx-auto max-w-md space-y-4 px-5 py-5">
      <div className="flex items-center justify-between border-b border-hl-outline-variant pb-3">
        <span className="flex items-center gap-2 text-xs font-semibold"><span className="grid h-5 w-5 place-items-center rounded bg-hl-primary text-[10px] font-black text-white" aria-hidden>箱</span>箱庭 Hakoniwa <span className="font-normal text-hl-on-surface-variant">· glossário</span></span>
      </div>
      <section className="relative overflow-hidden rounded-[20px] border border-hl-outline-variant bg-hl-card p-5 text-center shadow-sm">
        <div className="text-[84px] font-bold leading-none text-hl-primary">{p.kanji}</div>
        <div className="mt-2 flex items-baseline justify-center gap-2.5"><span className="text-lg">{p.kana}</span><span className="font-mono text-xs text-hl-on-surface-variant">/{p.silabas}/</span><span className="rounded border border-hl-primary/20 bg-hl-primary-container/40 px-2 py-0.5 font-mono text-xs font-bold text-hl-primary">{p.romaji}</span></div>
        <div className="mx-auto mt-3 inline-block border-y border-hl-outline-variant px-3 py-1 text-sm font-semibold">“{p.significado}”</div>
        <BotaoOuvir p={p} grande className="mt-4" />
      </section>
      <section className="rounded-[20px] border border-hl-outline-variant border-l-4 border-l-hl-primary bg-hl-card p-4">
        <div className="mb-1.5 flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-hl-primary"><span className="material-symbols-outlined text-[15px]" aria-hidden>deployed_code</span>No Hakoniwa</div>
        <p className="text-xs leading-relaxed">{p.noHakoniwa}</p>
        {p.mundo && <p className="mt-2 border-t border-hl-outline-variant/60 pt-2 text-[11px] text-hl-on-surface-variant">Mundo <strong className="text-hl-primary">{p.mundo}</strong></p>}
      </section>
      <section className="rounded-[20px] border border-hl-outline-variant bg-hl-card p-4">
        <div className="mb-2 font-mono text-[11px] font-bold uppercase tracking-wider text-hl-on-surface-variant">Cada parte da palavra</div>
        <ul className="space-y-1.5">{p.partes.map((x) => <li key={x.k} className="flex items-center gap-3 rounded-xl border border-hl-outline-variant/70 bg-hl-surface-low p-2.5 text-xs"><span className="grid h-10 w-10 place-items-center rounded-lg border border-hl-outline-variant bg-white text-2xl font-bold text-hl-primary">{x.k}</span>“{x.s}”</li>)}</ul>
        {p.partes.length === 1 && <p className="mt-1.5 text-[11px] text-hl-on-surface-variant">Um caractere só nesta palavra.</p>}
      </section>
      <div className="grid grid-cols-2 gap-2.5">
        <Link href="/p/glossario" className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-hl-outline-variant bg-hl-card py-2.5 text-xs font-semibold"><span className="material-symbols-outlined text-[16px] text-hl-primary" aria-hidden>menu_book</span>Ver todas as palavras</Link>
        <button type="button" onClick={async () => { const url = window.location.href; try { if (navigator.share) await navigator.share({ title: `${p.kanji} (${p.romaji})`, url }); else { await navigator.clipboard.writeText(url); setAviso('Link copiado.'); } } catch { /* cancelado */ } }}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-hl-outline-variant bg-hl-card py-2.5 text-xs font-semibold"><span className="material-symbols-outlined text-[16px] text-hl-on-surface-variant" aria-hidden>share</span>{aviso ?? 'Compartilhar'}</button>
      </div>
      <p className="border-t border-hl-outline-variant pt-3 text-center text-[11px] text-hl-on-surface-variant">As leituras e os significados são os do dicionário.</p>
    </main>
  );
}

/** Lista pública (/p/glossario). */
export function ListaPublica() {
  return (
    <main className="mx-auto max-w-2xl space-y-4 px-5 py-6">
      <h1 className="text-2xl font-extrabold">Glossário japonês <span className="font-normal text-hl-on-surface-variant/60" aria-hidden>辞</span></h1>
      <p className="text-sm text-hl-on-surface-variant">As palavras japonesas do Hakoniwa: nomes dos aparelhos e marcas das telas.</p>
      <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {PALAVRAS.map((p) => (
          <li key={p.id}><Link href={`/p/glossario/${p.id}`} className="flex items-center gap-3 rounded-2xl border border-hl-outline-variant bg-hl-card p-3 hover:border-hl-primary">
            <span className="w-14 shrink-0 text-center text-2xl font-bold text-hl-primary">{p.kanji}</span>
            <span className="min-w-0"><span className="block font-mono text-xs font-bold">{p.romaji}</span><span className="block truncate text-xs text-hl-on-surface-variant">{p.significado}</span></span>
          </Link></li>
        ))}
      </ul>
    </main>
  );
}
