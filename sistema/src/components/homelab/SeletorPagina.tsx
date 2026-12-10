'use client';

// Seletor de páginas do projeto (Stitch, tela "Visão geral (Navegador de páginas)", nov9):
// pílula ao lado do seletor de projeto, com o sumário (目次) dos capítulos, atalhos 1–9 e 0 e busca de item.

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useProjeto } from './ProjetoContext';
import { CAPITULOS, capituloDe } from './capitulos';

export function SeletorPagina() {
  const { projeto, dados, sit } = useProjeto();
  const pathname = usePathname() || '';
  const router = useRouter();
  const [aberto, setAberto] = useState(false);
  const [buscando, setBuscando] = useState(false);
  const [q, setQ] = useState('');
  const caixa = useRef<HTMLDivElement>(null);
  const campo = useRef<HTMLInputElement>(null);
  const b = projeto ? `/homelab/${projeto.id}` : '';
  const resto = pathname.slice(b.length);
  const cap = capituloDe(resto);
  const naGuia = resto.startsWith('/guia');

  const fechar = () => { setAberto(false); setBuscando(false); setQ(''); };
  const ir = (href: string) => { fechar(); router.push(href); };

  useEffect(() => {
    if (!aberto) return;
    const fora = (e: MouseEvent) => { if (!caixa.current?.contains(e.target as Node)) fechar(); };
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { fechar(); return; }
      const alvo = e.target as HTMLElement;
      if (alvo.closest('input, textarea, select')) return;
      const n = e.key === '0' ? 10 : Number(e.key); // 0 = décimo capítulo
      if (n >= 1 && n <= CAPITULOS.length) { e.preventDefault(); ir(`${b}${CAPITULOS[n - 1].rota}`); }
    };
    document.addEventListener('mousedown', fora);
    document.addEventListener('keydown', tecla);
    return () => { document.removeEventListener('mousedown', fora); document.removeEventListener('keydown', tecla); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aberto, b]);

  // ⌘K / Ctrl+K abre a busca de itens (no Guia o atalho é da busca do livro).
  useEffect(() => {
    if (naGuia) return;
    const k = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setAberto(true); setBuscando(true); }
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [naGuia]);
  useEffect(() => { if (buscando) campo.current?.focus(); }, [buscando]);

  const sub = useMemo(() => {
    if (!dados) return [] as string[];
    const naPesquisa = sit.filter((s) => s.status !== 'Fora da pesquisa');
    const atual = dados.etapas.findIndex((e) => naPesquisa.some((s) => s.item.etapa_id === e.id && s.status !== 'Comprado'));
    return [
      'Resumo e próximas compras',
      `${naPesquisa.length} itens · ${dados.compras.length} ${dados.compras.length === 1 ? 'compra' : 'compras'}`,
      atual >= 0 ? `Etapa ${atual + 1} de ${dados.etapas.length}` : `${dados.etapas.length} etapas concluídas`,
      'Guia, Starlink e manual',
      'Mapa da rede e racks em 3D',
      'Equipamentos, cabos e portas',
    ];
  }, [dados, sit]);

  const achados = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!dados || !t) return [];
    return dados.itens.filter((i) => [i.item, i.modelo, i.codigo].some((v) => (v || '').toLowerCase().includes(t))).slice(0, 8);
  }, [q, dados]);

  if (!projeto) return null;
  const c = CAPITULOS[cap];

  return (
    <div ref={caixa} className="relative">
      <button type="button" onClick={() => (aberto ? fechar() : setAberto(true))} aria-expanded={aberto} aria-haspopup="menu"
        className={`inline-flex items-center gap-2 rounded-full border border-[#d9d3c7] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#1d232b] shadow-sm transition-all hover:border-[#2c4a8a] active:scale-[0.98] ${aberto ? 'ring-2 ring-[#2c4a8a]/15' : ''}`}>
        <span className="material-symbols-outlined text-base text-[#c8553d]" style={{ fontVariationSettings: "'FILL' 1, 'wght' 500" }}>bookmark</span>
        <span className="font-bold tracking-tight text-[#2c4a8a]">Cap. {String(cap + 1).padStart(2, '0')} · {c.nome}</span>
        <span className="rounded-md bg-[#f0eee4] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#5d6478]">{cap + 1}/{CAPITULOS.length}</span>
        <span className="material-symbols-outlined text-base text-[#5d6478]">{aberto ? 'expand_less' : 'expand_more'}</span>
      </button>

      {aberto && (
        <div role="menu" className="absolute right-0 top-full z-50 mt-2 w-[min(92vw,340px)] overflow-hidden rounded-2xl border border-[#d9d3c7] bg-white text-left shadow-[0_12px_36px_-4px_rgba(29,35,43,0.16),0_4px_12px_-2px_rgba(44,74,138,0.08)]">
          <div className="flex items-center justify-between border-b border-stone-100 bg-stone-50/50 px-4 pb-2.5 pt-3.5">
            <span className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <span className="text-[#2c4a8a]">目次</span> · Páginas do projeto
            </span>
            <span className="rounded bg-[#f6f4ea] px-1.5 py-0.5 font-mono text-[10px] text-[#818177]">{CAPITULOS.length} CAPÍTULOS</span>
          </div>

          {buscando ? (
            <div className="p-3">
              <div className="relative">
                <span className="material-symbols-outlined pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[18px] text-[#818177]">search</span>
                <input ref={campo} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nome, modelo ou código do item…"
                  onKeyDown={(e) => { if (e.key === 'Enter' && achados[0]) ir(`${b}/itens/${achados[0].id}`); }}
                  className="w-full rounded-xl border border-[#d9d3c7] bg-[#fcf9f0] py-1.5 pl-9 pr-3 text-xs placeholder:text-[#818177] focus:border-[#2c4a8a] focus:outline-none focus:ring-1 focus:ring-[#2c4a8a]" />
              </div>
              <ul className="mt-2 max-h-[300px] overflow-y-auto">
                {q.trim() && achados.length === 0 && <li className="px-2 py-2 text-xs text-[#65655c]">Nenhum item encontrado.</li>}
                {achados.map((i) => (
                  <li key={i.id}>
                    <Link href={`${b}/itens/${i.id}`} onClick={fechar} className="block rounded-lg px-2 py-1.5 hover:bg-stone-50">
                      <span className="block text-xs font-semibold text-[#1d232b]">{i.item}</span>
                      <span className="block truncate font-mono text-[10px] text-[#65655c]">{i.modelo}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <div className="max-h-[380px] divide-y divide-stone-50 overflow-y-auto py-1">
              {CAPITULOS.map((x, i) => {
                const ativo = i === cap;
                return (
                  <Link key={x.rota} href={`${b}${x.rota}`} onClick={fechar} role="menuitem"
                    className={`group flex items-center justify-between border-l-[3.5px] px-3.5 py-2.5 transition-colors ${ativo ? 'border-[#c8553d] bg-[#fcf9f0]' : 'border-transparent hover:bg-stone-50'}`}>
                    <div className="flex items-center gap-2.5">
                      <span className={`material-symbols-outlined text-lg transition-colors ${ativo ? 'text-[#2c4a8a]' : 'text-[#65655c] group-hover:text-[#2c4a8a]'}`}>{x.icone}</span>
                      <span className={`font-mono text-xs ${ativo ? 'font-semibold text-[#5d6478]' : 'text-stone-400 group-hover:text-stone-600'}`}>{String(i + 1).padStart(2, '0')}</span>
                      <div>
                        <div className={`flex items-center gap-1 text-xs ${ativo ? 'font-bold text-[#2c4a8a]' : 'font-semibold text-[#1d232b] group-hover:text-[#2c4a8a]'}`}>
                          {x.titulo}
                          {ativo && <span className="material-symbols-outlined text-xs text-[#2c4a8a]" style={{ fontVariationSettings: "'FILL' 1" }}>check</span>}
                        </div>
                        <div className="text-[10px] text-[#65655c]">{sub[i]}</div>
                      </div>
                    </div>
                    <kbd className={`rounded px-1.5 py-0.5 font-mono text-[10px] text-stone-500 ${ativo ? 'border border-stone-200 bg-white font-semibold shadow-sm' : 'bg-stone-100'}`}>{i === 9 ? 0 : i + 1}</kbd>
                  </Link>
                );
              })}
            </div>
          )}

          <div className="space-y-1.5 border-t border-stone-200 bg-stone-50/80 p-3 text-xs">
            <div className="flex items-center gap-2 text-[11px] text-stone-500">
              <span className="material-symbols-outlined text-sm text-stone-400">keyboard</span>
              <span>Shift + ← / → vira a página</span>
            </div>
            <button type="button" onClick={() => { setBuscando((v) => !v); setQ(''); }}
              className="group flex w-full items-center justify-between pt-1 text-left text-[11px] font-semibold text-[#2c4a8a] transition-colors hover:text-[#4662a4]">
              <span className="flex items-center gap-1.5">
                <span className="material-symbols-outlined text-sm">{buscando ? 'list' : 'search'}</span>
                {buscando ? 'Voltar ao sumário' : 'Ir para um item…'}
              </span>
              {!naGuia && <kbd className="rounded border border-stone-200 bg-white px-1.5 py-0.5 font-mono text-[9px] text-stone-500">⌘K</kbd>}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
