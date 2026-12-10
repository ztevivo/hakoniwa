'use client';

// Decisões e mudanças (09/12/2026, dez09-v2): o registro do projeto feito pela tela.
// Tudo o que o Claude muda direto no banco também é lançado aqui (origem "Claude"), e o dono pode criar,
// corrigir ou apagar qualquer registro à mão.

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useProjeto } from '@/components/homelab/ProjetoContext';
import { HBotao, HCabecalho, HCarregando, HChip, HErro, HVazio, fmtData } from '@/components/homelab/ui';
import { ModalDecisao } from '@/components/homelab/Cadastros';
import { apagarDecisao, listarDecisoes, type Decisao } from '@/lib/supabase/homelab';

type Filtro = 'todas' | 'manual' | 'claude';

export default function DecisoesPagina() {
  const { projeto } = useProjeto();
  const [lista, setLista] = useState<Decisao[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [modal, setModal] = useState<Decisao | null | undefined>(undefined);
  const [filtro, setFiltro] = useState<Filtro>('todas');
  const [busca, setBusca] = useState('');
  const [apagando, setApagando] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    if (!projeto) return;
    try { setLista(await listarDecisoes(projeto.id)); setErro(null); }
    catch (e) { setErro(e instanceof Error ? e.message : 'Não deu para carregar.'); }
  }, [projeto]);
  useEffect(() => { carregar(); }, [carregar]);

  const visiveis = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return (lista ?? []).filter((d) => (filtro === 'todas' || d.origem === filtro)
      && (!q || [d.titulo, d.o_que_mudou, d.porque, d.afetados, d.publicacao].some((x) => x?.toLowerCase().includes(q))));
  }, [lista, filtro, busca]);

  const apagar = async (d: Decisao) => {
    if (!window.confirm(`Apagar o registro "${d.titulo}"? Não dá para desfazer.`)) return;
    setApagando(d.id);
    try { await apagarDecisao(d.id); await carregar(); }
    catch (e) { setErro(e instanceof Error ? e.message : 'Não deu para apagar.'); }
    finally { setApagando(null); }
  };

  if (!projeto) return null;
  return (
    <div className="pb-6 grid gap-5">
      <HCabecalho
        trilha={<><span>{projeto.nome}</span><span className="text-hl-outline-variant">·</span><span className="text-hl-primary">Registro</span></>}
        titulo="Decisões e mudanças"
        sub={<span className="font-hl-serif italic text-[15px]">O que mudou no projeto, por quê e o que foi afetado.</span>}
        acao={<HBotao icone="add" tamanho="sm" onClick={() => setModal(null)}>Nova decisão</HBotao>}
      />

      <div className="flex flex-wrap items-center gap-2">
        {(['todas', 'manual', 'claude'] as Filtro[]).map((f) => (
          <button key={f} type="button" onClick={() => setFiltro(f)}
            className={`rounded-full border px-3 py-1 text-xs font-semibold ${filtro === f ? 'border-hl-primary bg-hl-primary text-white' : 'border-hl-outline-variant bg-hl-card text-hl-on-surface-variant hover:border-hl-primary'}`}>
            {f === 'todas' ? 'Todas' : f === 'manual' ? 'Feitas por mim' : 'Lançadas pelo Claude'}
          </button>
        ))}
        <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar…" aria-label="Buscar nas decisões"
          className="ml-auto h-8 w-full max-w-[14rem] rounded-xl border border-hl-outline-variant bg-hl-card px-3 text-xs text-hl-on-surface focus:border-hl-primary focus:outline-none" />
      </div>

      {erro && <HErro mensagem={erro} />}
      {lista === null && !erro ? <HCarregando />
        : visiveis.length === 0 ? <HVazio icone="history_edu" titulo={lista?.length ? 'Nada encontrado' : 'Nenhuma decisão registrada'}
            texto={lista?.length ? 'Mude o filtro ou a busca.' : 'Registre aqui cada mudança do projeto: o que mudou, por quê e o que foi afetado.'} />
        : (
          <ol className="grid gap-3">
            {visiveis.map((d) => (
              <li key={d.id} className="rounded-[20px] border border-hl-outline-variant bg-hl-card p-5 shadow-[0_1px_2px_rgba(29,35,43,0.04)]">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-hl-on-surface-variant">
                      <span>{fmtData(d.data)}</span>
                      {d.publicacao && <span className="rounded bg-hl-surface-high px-1.5 py-0.5">{d.publicacao}</span>}
                      <HChip tom={d.origem === 'claude' ? 'neutro' : 'ok'} icone={d.origem === 'claude' ? 'smart_toy' : 'person'}>{d.origem === 'claude' ? 'Claude' : 'Manual'}</HChip>
                    </p>
                    <h3 className="mt-1.5 text-[15px] font-semibold text-hl-on-surface">{d.titulo}</h3>
                  </div>
                  <div className="flex gap-1">
                    <HBotao variante="texto" tamanho="sm" icone="edit" onClick={() => setModal(d)} aria-label={`Editar ${d.titulo}`}>Editar</HBotao>
                    <HBotao variante="texto" tamanho="sm" icone="delete" carregando={apagando === d.id} onClick={() => apagar(d)} aria-label={`Apagar ${d.titulo}`} className="text-hl-erro">Apagar</HBotao>
                  </div>
                </div>
                <dl className="mt-3 grid gap-2 text-sm text-hl-on-surface">
                  {d.o_que_mudou && <div><dt className="text-[11px] font-bold uppercase tracking-wider text-hl-on-surface-variant">O que mudou</dt><dd className="whitespace-pre-line">{d.o_que_mudou}</dd></div>}
                  {d.porque && <div><dt className="text-[11px] font-bold uppercase tracking-wider text-hl-on-surface-variant">Por quê</dt><dd className="whitespace-pre-line">{d.porque}</dd></div>}
                  {d.afetados && <div><dt className="text-[11px] font-bold uppercase tracking-wider text-hl-on-surface-variant">Afetados</dt><dd className="whitespace-pre-line">{d.afetados}</dd></div>}
                </dl>
              </li>
            ))}
          </ol>
        )}

      {modal !== undefined && (
        <ModalDecisao projetoId={projeto.id} decisao={modal ?? undefined} onFim={(salvou) => { setModal(undefined); if (salvou) carregar(); }} />
      )}
    </div>
  );
}
