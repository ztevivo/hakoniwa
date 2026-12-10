'use client';

// Barra de leitura do módulo (Stitch, componente compartilhado "BottomNavBar"; desenho revisto na tela
// "Visão geral (Navegador de páginas)", nov9): o projeto é lido como um livro. Cada seção é um capítulo;
// na página de um item, as "páginas" são os itens; no Guia, com o livro aberto, ela vira as páginas do livro.

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useProjeto } from './ProjetoContext';
import { CAPITULOS, capituloDe, type EstadoLivro } from './capitulos';

export function BarraLeitura() {
  const { projeto, dados, sit } = useProjeto();
  const pathname = usePathname() || '';
  const router = useRouter();
  const [livro, setLivro] = useState<EstadoLivro>(null);
  const b = projeto ? `/homelab/${projeto.id}` : '';
  const resto = pathname.slice(b.length);
  const itemId = /^\/itens\/([0-9a-f-]{36})/.exec(resto)?.[1];
  const cap = capituloDe(resto);
  const naGuia = resto.startsWith('/guia');

  // O livro do Guia conta em que página está (evento do componente Livro).
  useEffect(() => {
    const ouvir = (e: Event) => setLivro((e as CustomEvent<EstadoLivro>).detail);
    window.addEventListener('hl-livro', ouvir);
    return () => window.removeEventListener('hl-livro', ouvir);
  }, []);
  const livroAberto = naGuia && livro;

  // Dentro de Compras, um item é uma página: anterior/próxima vão pelos itens, na ordem das etapas.
  const ordemEtapa = (id: string | null) => dados?.etapas.find((e) => e.id === id)?.ordem ?? 99;
  const itens = itemId ? sit.filter((s) => s.status !== 'Fora da pesquisa')
    .sort((a, c) => ordemEtapa(a.item.etapa_id) - ordemEtapa(c.item.etapa_id) || a.item.prioridade - c.item.prioridade) : [];
  const pos = itemId ? itens.findIndex((s) => s.item.id === itemId) : -1;

  const capAnterior = cap > 0 ? `${b}${CAPITULOS[cap - 1].rota}` : null;
  const capProxima = cap < CAPITULOS.length - 1 ? `${b}${CAPITULOS[cap + 1].rota}` : null;
  const anterior = itemId ? (pos > 0 ? `${b}/itens/${itens[pos - 1].item.id}` : `${b}/compras`) : capAnterior;
  const proxima = itemId ? (pos >= 0 && pos < itens.length - 1 ? `${b}/itens/${itens[pos + 1].item.id}` : null) : capProxima;
  const nomeProxima = itemId
    ? (pos >= 0 && pos < itens.length - 1 ? itens[pos + 1].item.item : null)
    : cap < CAPITULOS.length - 1 ? CAPITULOS[cap + 1].nome : null;

  // No livro aberto, as setas viram a página; na primeira/última página, levam ao capítulo vizinho.
  const virar = (dir: 'prox' | 'ant') => window.dispatchEvent(new CustomEvent('hl-livro-virar', { detail: dir }));
  const antLivro = livroAberto && !livro.inicio;
  const proxLivro = livroAberto && !livro.fim;

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      const alvo = e.target as HTMLElement;
      if (alvo.closest('input, textarea, select, [contenteditable="true"]') || e.altKey || e.ctrlKey || e.metaKey || !e.shiftKey) return;
      if (e.key === 'ArrowRight' && proxima) router.push(proxima);
      if (e.key === 'ArrowLeft' && anterior) router.push(anterior);
    };
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, [anterior, proxima, router]);

  if (!projeto) return null;
  const botao = 'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-[#5b6876] transition-colors hover:bg-[#f6f4ea] hover:text-[#1d232b] active:scale-[0.98]';
  const botaoProx = 'flex items-center gap-1.5 rounded-lg bg-[#2c4a8a] px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition-all hover:bg-[#4662a4] active:scale-[0.98]';
  const desligado = 'flex cursor-not-allowed items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-stone-400';
  const rotuloProx = (nome: string | null) => (
    <><span className="sm:hidden">Próxima</span><span className="hidden sm:inline">Próxima página{nome ? <span className="hidden md:inline">: <span className="inline-block max-w-[180px] truncate align-bottom">{nome}</span></span> : null}</span>
      <span className="material-symbols-outlined text-base">chevron_right</span></>
  );

  return (
    <nav aria-label="Navegação do livro" className="fixed bottom-0 left-0 z-40 w-full border-t border-[#d9d3c7] bg-[#fcf9f0]/95 shadow-lg backdrop-blur-md print:hidden">
      <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-2 px-4 py-2.5 sm:px-6">
        {antLivro ? (
          <button type="button" onClick={() => virar('ant')} className={botao} title="←">
            <span className="material-symbols-outlined text-base">chevron_left</span><span className="hidden sm:inline">Página anterior</span>
          </button>
        ) : anterior ? (
          <Link href={anterior} className={botao} title="Shift + ←">
            <span className="material-symbols-outlined text-base">chevron_left</span><span className="hidden sm:inline">Página anterior</span>
          </Link>
        ) : (
          <span className={desligado} aria-disabled><span className="material-symbols-outlined text-base">chevron_left</span><span className="hidden sm:inline">Página anterior</span></span>
        )}

        <div className="flex min-w-0 items-center gap-4">
          <div className="hidden min-w-0 items-center gap-1.5 text-xs font-semibold text-[#1d232b] sm:flex">
            <span className="material-symbols-outlined text-sm text-[#c8553d]" style={{ fontVariationSettings: "'FILL' 1, 'wght' 500" }}>bookmark</span>
            <span className="truncate">Capítulo {String(cap + 1).padStart(2, '0')} · {CAPITULOS[cap].nome}{livroAberto ? <span className="hidden font-medium text-[#5b6876] lg:inline"> · {livro.nome}</span> : null}</span>
          </div>
          <div className="flex items-center gap-1.5 rounded-full border border-[#d9d3c7] bg-white px-3 py-1 font-mono text-xs font-semibold tabular-nums text-stone-700 shadow-sm">
            <span className="material-symbols-outlined text-sm text-[#2c4a8a]">auto_stories</span>
            {livroAberto ? <span>Página {livro.pag} de {livro.total}</span>
              : itemId && pos >= 0 ? <span>Item {pos + 1} de {itens.length}</span>
              : <span>Página {cap + 1} de {CAPITULOS.length}</span>}
          </div>
        </div>

        {proxLivro ? (
          <button type="button" onClick={() => virar('prox')} className={botaoProx} title="→">{rotuloProx(null)}</button>
        ) : proxima ? (
          <Link href={proxima} className={botaoProx} title="Shift + →">{rotuloProx(nomeProxima)}</Link>
        ) : (
          <span className={desligado} aria-disabled><span className="hidden sm:inline">Próxima página</span><span className="material-symbols-outlined text-base">chevron_right</span></span>
        )}
      </div>
    </nav>
  );
}
