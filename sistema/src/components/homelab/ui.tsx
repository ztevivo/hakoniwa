'use client';

// Homelab — kit visual do módulo (redesenho do Stitch, nov8): papel washi, tinta índigo (藍) e um só acento
// vermelhão (朱); cards brancos de 20px com contorno quente, chips em pílula com ponto, números tabulares.
// Telas de referência: docs/stitch-telas/homelab-redesign.

import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/utils';
import type { StatusItem } from '@/types/homelab';

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
export const fmtBRL = (v: number | null | undefined) => (v == null ? '—' : brl.format(v).replace(/ /g, ' '));
export function fmtData(iso: string | null | undefined): string {
  if (!iso) return '—';
  const [a, m, d] = iso.slice(0, 10).split('-');
  return `${d}/${m}/${a}`;
}
export const hojeISO = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

type Variante = 'primario' | 'contornado' | 'texto' | 'perigo';

export function HBotao({ variante = 'primario', icone, carregando, tamanho = 'md', className, children, ...props }:
  ButtonHTMLAttributes<HTMLButtonElement> & { variante?: Variante; icone?: string; carregando?: boolean; tamanho?: 'sm' | 'md' }) {
  const v: Record<Variante, string> = {
    primario: 'bg-hl-primary text-hl-on-primary hover:bg-hl-primary-hover shadow-sm',
    contornado: 'border border-hl-outline-variant bg-hl-card text-hl-on-surface hover:border-hl-primary',
    texto: 'text-hl-primary hover:bg-hl-primary-container/50',
    perigo: 'border border-hl-erro/40 text-hl-erro hover:bg-hl-erro-container',
  };
  return (
    <button
      type="button"
      {...props}
      disabled={props.disabled || carregando}
      className={cn('inline-flex items-center justify-center gap-1.5 rounded-xl font-bold transition-colors disabled:opacity-50',
        tamanho === 'sm' ? 'px-3 py-1.5 text-sm' : 'px-4 py-2.5 text-sm', v[variante], className)}
    >
      {carregando ? <span className="material-symbols-outlined animate-spin text-[18px]">progress_activity</span>
        : icone ? <span className="material-symbols-outlined text-[18px]">{icone}</span> : null}
      {children}
    </button>
  );
}

export function HCard({ children, className }: { children: ReactNode; className?: string }) {
  return <section className={cn('rounded-[20px] bg-hl-card border border-hl-outline-variant p-5 min-w-0 shadow-[0_1px_2px_rgba(29,35,43,0.04)]', className)}>{children}</section>;
}

export function HTitulo({ children, sub, acao, icone, marca }: { children: ReactNode; sub?: ReactNode; acao?: ReactNode; icone?: string; marca?: boolean }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
      <div className="min-w-0">
        <h2 className="text-[19px] font-semibold tracking-[-0.01em] text-hl-on-surface flex items-center gap-2.5">
          {marca && <span className="w-[5px] h-[18px] rounded-full bg-hl-shu" aria-hidden />}
          {icone && <span className="material-symbols-outlined text-[20px] text-hl-primary" aria-hidden>{icone}</span>}
          {children}
        </h2>
        {sub && <p className="text-[13.5px] text-hl-on-surface-variant mt-1 max-w-[72ch]">{sub}</p>}
      </div>
      {acao}
    </div>
  );
}

/** Cabeçalho de página: carimbo 箱庭 + trilha, título grande e ações. */
export function HCabecalho({ trilha, titulo, sub, acao }: { trilha?: ReactNode; titulo: ReactNode; sub?: ReactNode; acao?: ReactNode }) {
  return (
    <header className="pt-6 pb-2">
      {trilha && (
        <p className="flex min-h-[30px] flex-wrap items-center gap-2 pr-[min(250px,58%)] text-[12px] font-medium uppercase tracking-[0.06em] text-hl-on-surface-variant">
          <HCarimbo>箱庭</HCarimbo>{trilha}
        </p>
      )}
      <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-[34px] leading-tight font-bold tracking-[-0.02em] text-hl-on-surface">{titulo}</h1>
          {sub && <p className="mt-1 text-[15px] text-hl-on-surface-variant max-w-[75ch]">{sub}</p>}
        </div>
        {acao && <div className="flex flex-wrap gap-2">{acao}</div>}
      </div>
    </header>
  );
}

/** Carimbo (hanko) vermelhão, para marcas pequenas. */
export function HCarimbo({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn('inline-flex items-center rounded-[4px] border-[1.5px] border-hl-shu px-1.5 py-px text-[10px] font-extrabold tracking-wider text-hl-shu normal-case', className)}>{children}</span>;
}

export function HCarregando() {
  return (
    <div className="py-16 flex items-center justify-center gap-2 text-hl-on-surface-variant">
      <span className="material-symbols-outlined animate-spin">progress_activity</span> Carregando…
    </div>
  );
}

export function HVazio({ icone, titulo, texto, acao }: { icone: string; titulo: string; texto?: string; acao?: ReactNode }) {
  return (
    <div className="rounded-[20px] border border-dashed border-hl-outline-variant bg-hl-card p-8 text-center">
      <span className="material-symbols-outlined text-4xl text-hl-primary">{icone}</span>
      <p className="mt-2 font-bold text-hl-on-surface">{titulo}</p>
      {texto && <p className="mt-1 text-sm text-hl-on-surface-variant max-w-[60ch] mx-auto">{texto}</p>}
      {acao && <div className="mt-4 flex justify-center">{acao}</div>}
    </div>
  );
}

export function HErro({ mensagem }: { mensagem: string }) {
  return <p className="rounded-xl bg-hl-erro-container text-hl-erro px-3 py-2 text-sm">{mensagem}</p>;
}

type Tom = 'neutro' | 'ok' | 'atencao' | 'erro' | 'primario' | 'shu';
const TONS: Record<Tom, { chip: string; ponto: string }> = {
  neutro: { chip: 'bg-hl-surface-low text-hl-on-surface-variant border-hl-outline-variant', ponto: 'bg-hl-on-surface-variant/60' },
  ok: { chip: 'bg-hl-ok-container text-hl-ok border-hl-ok/25', ponto: 'bg-hl-ok' },
  atencao: { chip: 'bg-hl-atencao-container text-hl-atencao border-hl-atencao/25', ponto: 'bg-[#d08a00]' },
  erro: { chip: 'bg-hl-erro-container text-hl-erro border-hl-erro/20', ponto: 'bg-hl-erro' },
  primario: { chip: 'bg-hl-primary text-hl-on-primary border-hl-primary', ponto: 'bg-white' },
  shu: { chip: 'bg-hl-shu-container text-hl-shu-escuro border-hl-shu/25', ponto: 'bg-hl-shu' },
};

export function HChip({ children, tom = 'neutro', ponto, icone }: { children: ReactNode; tom?: Tom; ponto?: boolean; icone?: string }) {
  const t = TONS[tom];
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[12.5px] font-medium whitespace-nowrap', t.chip)}>
      {icone ? <span className="material-symbols-outlined text-[14px]" aria-hidden>{icone}</span> : ponto ? <span className={cn('w-1.5 h-1.5 rounded-full', t.ponto)} aria-hidden /> : null}
      {children}
    </span>
  );
}

export function HStatus({ status }: { status: StatusItem }) {
  if (status === 'Comprado') return <HChip tom="primario" icone="check">Comprado</HChip>;
  const tom: Tom = status === 'Comprar' ? 'ok' : status === 'Perto' ? 'atencao' : status === 'Aguardar' ? 'shu' : 'neutro';
  return <HChip tom={tom} ponto>{status}</HChip>;
}

/** Código de modelo em fonte monoespaçada (ex.: ER706W). */
export function HCodigo({ children }: { children: ReactNode }) {
  return <span className="inline-flex items-center rounded-md border border-hl-outline-variant bg-hl-surface-low px-1.5 py-px font-mono text-[10.5px] text-hl-on-surface-variant">{children}</span>;
}

export function HCampo({ rotulo, children, largo }: { rotulo: string; children: ReactNode; largo?: boolean }) {
  return (
    <label className={cn('grid gap-1 text-xs font-bold text-hl-on-surface-variant min-w-0', largo && 'sm:col-span-2')}>
      {rotulo}
      {children}
    </label>
  );
}

export const classeInput = 'w-full rounded-xl border border-hl-outline-variant bg-hl-card px-3 py-2 text-sm font-normal text-hl-on-surface placeholder:text-hl-on-surface-variant/60 focus:border-hl-primary focus:ring-1 focus:ring-hl-primary focus:outline-none';

export function HNumero({ rotulo, valor, sub, icone, destaque }: { rotulo: string; valor: ReactNode; sub?: ReactNode; icone?: string; destaque?: 'shu' | 'ok' }) {
  return (
    <div className={cn('rounded-[20px] bg-hl-card border px-5 py-5 min-w-0 shadow-[0_1px_2px_rgba(29,35,43,0.04)]',
      destaque === 'shu' ? 'border-hl-shu/35' : destaque === 'ok' ? 'border-hl-ok/40' : 'border-hl-outline-variant')}>
      <div className="flex items-start justify-between gap-2">
        <p className={cn('text-[12px] font-medium uppercase tracking-[0.08em]', destaque === 'shu' ? 'text-hl-shu' : 'text-hl-on-surface-variant')}>{rotulo}</p>
        {icone && <span className={cn('material-symbols-outlined text-[20px]', destaque === 'shu' ? 'text-hl-shu' : 'text-hl-primary')} aria-hidden>{icone}</span>}
      </div>
      <p className="mt-3 text-[28px] leading-none font-bold tracking-[-0.01em] text-hl-on-surface">{valor}</p>
      {sub && <p className={cn('mt-2.5 text-[13px] flex items-center gap-1.5', destaque === 'shu' ? 'text-hl-primary' : 'text-hl-on-surface-variant')}><span className={cn('w-1.5 h-1.5 rounded-full shrink-0', destaque === 'shu' ? 'bg-hl-shu' : 'bg-hl-primary')} aria-hidden />{sub}</p>}
    </div>
  );
}

/** Mini gráfico de linha (tendência do melhor preço por coleta). */
export function HSparkline({ valores, alvo, largura = 84, altura = 24 }: { valores: number[]; alvo?: number | null; largura?: number; altura?: number }) {
  if (valores.length < 2) return <span className="text-[10px] text-hl-on-surface-variant">sem histórico</span>;
  const todos = alvo ? [...valores, alvo] : valores;
  const min = Math.min(...todos), max = Math.max(...todos), amp = max - min || 1;
  const x = (i: number) => (i / (valores.length - 1)) * (largura - 4) + 2;
  const y = (v: number) => altura - 3 - ((v - min) / amp) * (altura - 6);
  const caindo = valores[valores.length - 1] < valores[0];
  return (
    <svg width={largura} height={altura} viewBox={`0 0 ${largura} ${altura}`} aria-hidden className="overflow-visible">
      {alvo ? <line x1={2} x2={largura - 2} y1={y(alvo)} y2={y(alvo)} stroke="#c8553d" strokeDasharray="3 3" strokeWidth={1} opacity={0.7} /> : null}
      <polyline fill="none" points={valores.map((v, i) => `${x(i)},${y(v)}`).join(' ')} stroke={caindo ? '#2f7d4f' : '#2c4a8a'} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={x(valores.length - 1)} cy={y(valores[valores.length - 1])} r={2.2} fill={caindo ? '#2f7d4f' : '#2c4a8a'} />
    </svg>
  );
}

/** Anel de progresso. */
export function HAnel({ pct, tamanho = 64, children }: { pct: number; tamanho?: number; children?: ReactNode }) {
  const r = 15.9155, c = 2 * Math.PI * r;
  return (
    <div className="relative shrink-0" style={{ width: tamanho, height: tamanho }}>
      <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90" aria-hidden>
        <circle cx="18" cy="18" r={r} fill="none" stroke="#e9e3d6" strokeWidth="3.4" />
        <circle cx="18" cy="18" r={r} fill="none" stroke="#2c4a8a" strokeWidth="3.4" strokeLinecap="round" strokeDasharray={`${(Math.max(0, Math.min(100, pct)) / 100) * c} ${c}`} />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-xs font-extrabold">{children ?? `${Math.round(pct)}%`}</div>
    </div>
  );
}
