'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ProjetoProvider, useProjeto } from '@/components/homelab/ProjetoContext';
import { SeletorProjeto } from '@/components/homelab/SeletorProjeto';
import { BarraLeitura } from '@/components/homelab/BarraLeitura';
import { SeletorPagina } from '@/components/homelab/SeletorPagina';
import { HCarregando, HErro, HVazio } from '@/components/homelab/ui';

function Conteudo({ children }: { children: React.ReactNode }) {
  const { projeto, carregando, erro, recarregar } = useProjeto();
  // Seletores numa linha acima do conteúdo, em todas as telas: páginas (capítulos) e projeto, como no Stitch.
  if (carregando) return <HCarregando />;
  if (erro) return <div className="py-6"><HErro mensagem={erro} /></div>;
  if (!projeto) return <div className="py-6"><HVazio icone="search_off" titulo="Projeto não encontrado" texto="Ele pode ter sido apagado ou pertencer a outra conta." /></div>;
  return (
    <>
      {/* seletor de projeto: troca, cria e arquiva (substitui a antiga página Projetos) */}
      <div className="relative z-30 flex flex-wrap justify-end gap-2.5 pt-5">
        <Link href="/homelab/catalogo" className="inline-flex items-center gap-1.5 rounded-xl border border-hl-outline-variant bg-hl-card px-3 py-2 text-xs font-semibold text-hl-on-surface shadow-sm hover:border-hl-primary hover:text-hl-primary">
          <span className="material-symbols-outlined text-[18px] text-hl-primary" aria-hidden>menu_book</span>Catálogo
        </Link>
        <Link href="/homelab/glossario" className="inline-flex items-center gap-1.5 rounded-xl border border-hl-outline-variant bg-hl-card px-3 py-2 text-xs font-semibold text-hl-on-surface shadow-sm hover:border-hl-primary hover:text-hl-primary">
          <span className="text-[15px] font-bold leading-none text-hl-shu" aria-hidden>辞</span>Glossário
        </Link>
        <SeletorPagina /><SeletorProjeto projeto={projeto} onMudou={recarregar} /></div>
      {children}
      <BarraLeitura />
    </>
  );
}

export default function ProjetoLayout({ children }: { children: React.ReactNode }) {
  const { projetoId } = useParams<{ projetoId: string }>();
  return (
    <ProjetoProvider projetoId={projetoId}>
      <Conteudo>{children}</Conteudo>
    </ProjetoProvider>
  );
}
