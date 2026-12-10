'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { useProjeto } from '@/components/homelab/ProjetoContext';
import { Livro } from '@/components/homelab/livro/Livro';
import { listarDocumentos, listarEstudo, listarLembretes, listarSecoes, urlsDasFiguras } from '@/lib/supabase/homelab';
import type { Documento, Estudo, Lembrete, Secao } from '@/types/homelab';
import { HCarregando, HErro, HVazio } from '@/components/homelab/ui';
import { Estante } from '@/components/homelab/estudo/Estante';
import { ModalSecao } from '@/components/homelab/Cadastros';

// Guia: sem ?doc, a Estante de guias (nov10, trilhas de estudo e livros); com ?doc=slug, o livro aberto
// no leitor (redesenho nov8: capa, sumário, páginas que viram). Desenhos: docs/stitch-telas/homelab-redesign
// (guia-estante.html, G0 e G1).

const ICONES: Record<string, string> = { guia: 'menu_book', starlink: 'satellite_alt', estudo: 'school', 'estudo-ia': 'neurology', 'ia-local': 'psychology', manual: 'terminal' };

export default function GuiaPagina() {
  return <Suspense fallback={<HCarregando />}><Guia /></Suspense>;
}

function Guia() {
  const params = useSearchParams();
  return params.get('doc') ? <Leitor /> : <EstantePagina />;
}

function EstantePagina() {
  const { projeto } = useProjeto();
  const [docs, setDocs] = useState<Documento[] | null>(null);
  const [estudo, setEstudo] = useState<Estudo[] | null>(null);
  const [lembretes, setLembretes] = useState<Lembrete[]>([]);
  const [meta, setMeta] = useState<number | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  useEffect(() => {
    if (!projeto) return;
    Promise.all([listarDocumentos(projeto.id), listarEstudo(projeto.id), listarLembretes(projeto.id)])
      .then(([d, e, l]) => { setDocs(d); setEstudo(e); setLembretes(l); })
      .catch((e) => setErro(e.message));
  }, [projeto]);
  if (erro) return <div className="py-6"><HErro mensagem={erro} /></div>;
  if (!projeto || !docs || !estudo) return <HCarregando />;
  return <Estante projeto={meta ? { ...projeto, estudo_meta_min: meta } : projeto} docs={docs} estudo={estudo} lembretes={lembretes} setLembretes={setLembretes} onMeta={setMeta} />;
}

function Leitor() {
  const { projeto } = useProjeto();
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [docs, setDocs] = useState<Documento[] | null>(null);
  const [secoes, setSecoes] = useState<Secao[] | null>(null);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [erro, setErro] = useState<string | null>(null);
  const [modal, setModal] = useState(false);
  const [versao, setVersao] = useState(0);
  const slug = params.get('doc') || 'guia';

  useEffect(() => {
    if (!projeto) return;
    listarDocumentos(projeto.id).then(setDocs).catch((e) => setErro(e.message));
  }, [projeto]);

  const doc = docs?.find((d) => d.slug === slug) || docs?.[0];
  useEffect(() => {
    if (!doc || !projeto) return;
    setSecoes(null);
    listarSecoes(doc.id)
      .then(async (ss) => {
        setSecoes(ss);
        setUrls(await urlsDasFiguras(projeto.id, ss.map((s) => s.conteudo_md)).catch(() => ({})));
      })
      .catch((e) => setErro(e.message));
  }, [doc, projeto, versao]);

  const imagem = useCallback((src: string) => (src.startsWith('hl-img:') ? urls[src.slice(7)] : undefined), [urls]);
  const trocar = (s: string) => router.replace(`${pathname}?doc=${s}`, { scroll: false });

  if (erro) return <div className="py-6"><HErro mensagem={erro} /></div>;
  if (!docs || !projeto) return <HCarregando />;

  // Abas dos livros: pílulas segmentadas do desenho do Stitch (leitor e capa).
  const abas = (
    <nav className="inline-flex items-center rounded-xl border border-hl-outline-variant bg-[#f6f4ea] p-1 shadow-sm" role="tablist" aria-label="Livros do projeto">
      {docs.map((d) => {
        const ativo = d.id === doc?.id;
        return (
          <button key={d.id} type="button" role="tab" aria-selected={ativo} onClick={() => trocar(d.slug)}
            className={`flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-1.5 text-xs tracking-wide transition-all ${ativo ? 'bg-[#103473] font-semibold text-white shadow-sm' : 'font-medium text-[#65655c] hover:bg-[#f0eee4] hover:text-hl-on-surface'}`}>
            <span className={`material-symbols-outlined text-[16px] ${ativo ? 'text-[#9bb7ff]' : 'text-[#818177]'}`} aria-hidden>{ICONES[d.slug] || 'description'}</span>
            <span>{d.titulo}</span>
            {ativo && <span className="ml-0.5 h-1.5 w-1.5 rounded-full bg-[#c8553d]" aria-hidden />}
          </button>
        );
      })}
    </nav>
  );

  return (
    <div className="pb-6 pt-4">
      {docs.length === 0 ? (
        <HVazio icone="menu_book" titulo="Nenhum documento neste projeto" texto="O guia do projeto aparece aqui quando for importado." />
      ) : !doc || !secoes ? <HCarregando /> : secoes.length === 0 ? (
        <HVazio icone="open_in_new" titulo={`${doc.titulo} ainda não foi copiado para cá`} texto="Abra o documento original."
          acao={doc.link_externo ? <a href={doc.link_externo} target="_blank" rel="noreferrer" className="rounded-xl bg-hl-primary px-4 py-2 text-sm font-bold text-hl-on-primary">Abrir o documento</a> : undefined} />
      ) : (
        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <a href={pathname} className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-[#5b6876] transition hover:bg-[#f0eee4] hover:text-[#1d232b]">
              <span className="material-symbols-outlined text-[16px]">arrow_back</span>Estante de guias
            </a>
            <button type="button" onClick={() => setModal(true)} className="inline-flex items-center gap-1.5 rounded-lg border border-hl-outline-variant bg-hl-card px-3 py-1.5 text-xs font-semibold text-hl-primary shadow-sm hover:border-hl-primary">
              <span className="material-symbols-outlined text-[16px]" aria-hidden>edit_note</span>Nova seção ou editar
            </button>
          </div>
          <Livro projetoId={projeto.id} projetoNome={projeto.nome} documento={doc} secoes={secoes} imagem={imagem} topo={abas} barraExterna />
          {modal && <ModalSecao projetoId={projeto.id} documento={doc} secoes={secoes} onFim={(salvou) => { setModal(false); if (salvou) setVersao((v) => v + 1); }} />}
        </div>
      )}
    </div>
  );
}
