'use client';

// Seletor de projeto (nov8): fica no topo de cada tela do projeto e substitui a antiga página "Projetos".
// Troca de projeto, cria um novo e arquiva/reativa, sem sair da tela.

import { useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { arquivarProjeto, listarProjetos } from '@/lib/supabase/homelab';
import type { Projeto } from '@/types/homelab';
import { NovoProjeto } from './NovoProjeto';

export const CHAVE_ULTIMO = 'hl-ultimo-projeto';

export function SeletorProjeto({ projeto, onMudou }: { projeto: Projeto; onMudou?: () => void }) {
  const router = useRouter();
  const pathname = usePathname() || '';
  const [aberto, setAberto] = useState(false);
  const [novo, setNovo] = useState(false);
  const [verArquivados, setVerArquivados] = useState(false);
  const [projetos, setProjetos] = useState<Projeto[] | null>(null);
  const caixa = useRef<HTMLDivElement>(null);

  useEffect(() => { try { localStorage.setItem(CHAVE_ULTIMO, projeto.id); } catch { /* sem armazenamento */ } }, [projeto.id]);
  useEffect(() => { if (aberto && !projetos) listarProjetos().then(setProjetos).catch(() => setProjetos([])); }, [aberto, projetos]);
  useEffect(() => {
    if (!aberto) return;
    const fora = (e: MouseEvent) => { if (!caixa.current?.contains(e.target as Node)) { setAberto(false); setNovo(false); } };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { setAberto(false); setNovo(false); } };
    document.addEventListener('mousedown', fora);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', fora); document.removeEventListener('keydown', esc); };
  }, [aberto]);

  // Ao trocar, fica na mesma seção (Compras → Compras do outro projeto).
  const secao = pathname.replace(/^\/homelab\/[0-9a-f-]{36}/, '').replace(/^\/itens\/.*/, '');
  const ir = (id: string) => { setAberto(false); router.push(`/homelab/${id}${secao}`); };
  const lista = (projetos || []).filter((p) => p.arquivado === verArquivados);
  const arquivar = async (p: Projeto) => {
    await arquivarProjeto(p.id, !p.arquivado);
    setProjetos(null);
    onMudou?.();
  };

  return (
    <div ref={caixa} className="relative">
      {/* pílula do desenho do Stitch (tela Etiquetas) */}
      <button type="button" onClick={() => setAberto((v) => !v)} aria-expanded={aberto} aria-haspopup="menu"
        className="group inline-flex items-center gap-2 rounded-full border border-[#d9d3c7] bg-white px-3 py-1.5 text-xs font-semibold text-[#1d232b] shadow-sm transition-all hover:border-[#2c4a8a] active:scale-[0.98]">
        <span className={`inline-block h-2 w-2 rounded-full ${projeto.arquivado ? 'bg-[#bbbaaf]' : 'bg-[#2f7d4f]'}`} />
        <span className="font-hl-serif text-xs text-[#2c4a8a]">箱庭</span>
        <span>{projeto.nome} · {projeto.tipo === 'cliente' ? (projeto.cliente_nome || 'cliente') : 'meu projeto'}</span>
        <span className={`material-symbols-outlined text-[16px] text-[#5b6876] transition-transform group-hover:text-[#1d232b] ${aberto ? 'rotate-180' : ''}`}>expand_more</span>
      </button>

      {aberto && (
        <div role="menu" className={`absolute right-0 top-full z-40 mt-1.5 rounded-xl border border-[#d9d3c7] bg-white py-1.5 text-xs shadow-lg ${novo ? "w-[min(92vw,460px)] p-2" : "w-64"}`}>
          {novo ? (
            <div className="p-2">
              <p className="mb-3 text-[15px] font-semibold">Novo projeto</p>
              <NovoProjeto onCancelar={() => setNovo(false)} />
            </div>
          ) : (
            <>
              <div className="border-b border-[#d9d3c7]/50 px-3 py-1 text-[11px] font-medium uppercase tracking-wider text-[#5b6876]">{verArquivados ? 'Projetos arquivados' : 'Projetos ativos'}</div>
              {!projetos ? <p className="px-3 py-2 text-[#5b6876]">Carregando…</p> : (
                <ul className="max-h-[50vh] overflow-y-auto">
                  {lista.length === 0 && <li className="px-3 py-2 text-[#5b6876]">Nenhum.</li>}
                  {lista.map((p) => (
                    <li key={p.id} className="group/l flex items-center hover:bg-[#fcf9f0]">
                      <button type="button" role="menuitem" onClick={() => ir(p.id)} className="flex min-w-0 flex-1 items-center justify-between gap-2 px-3 py-2 text-left">
                        <span className="flex min-w-0 items-center gap-2">
                          <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${p.id === projeto.id ? 'bg-[#2f7d4f]' : 'bg-[#bbbaaf]'}`} />
                          <span className={`truncate ${p.id === projeto.id ? 'font-medium text-[#1d232b]' : 'text-[#5b6876] group-hover/l:text-[#1d232b]'}`}>{p.nome}{p.tipo === 'cliente' ? ` (${p.cliente_nome || 'cliente'})` : p.id === projeto.id ? ' (meu projeto)' : ''}</span>
                        </span>
                        {p.id === projeto.id && <span className="material-symbols-outlined text-sm text-[#2c4a8a]">check</span>}
                      </button>
                      <button type="button" title={p.arquivado ? 'Reativar' : 'Arquivar'} onClick={() => arquivar(p)}
                        className="mr-1.5 grid h-6 w-6 shrink-0 place-items-center rounded text-[#5b6876] opacity-0 hover:bg-[#f0eee4] group-hover/l:opacity-100 focus:opacity-100">
                        <span className="material-symbols-outlined text-sm">{p.arquivado ? 'unarchive' : 'archive'}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <div className="my-1 border-t border-[#d9d3c7]/60" />
              <button type="button" onClick={() => setNovo(true)} className="flex w-full items-center gap-2 px-3 py-1.5 font-medium text-[#2c4a8a] transition-colors hover:bg-[#fcf9f0]">
                <span className="material-symbols-outlined text-sm">add</span><span>Novo projeto</span>
              </button>
              <button type="button" onClick={() => setVerArquivados((v) => !v)} className="flex w-full items-center gap-2 px-3 py-1.5 text-[#5b6876] transition-colors hover:bg-[#fcf9f0]">
                <span className="material-symbols-outlined text-sm">{verArquivados ? 'folder_open' : 'inventory_2'}</span><span>{verArquivados ? 'Ver ativos' : 'Ver arquivados'}</span>
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
