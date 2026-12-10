'use client';

// Etiquetas do projeto (nov8_v6). Desenho: Stitch, tela "Homelab hakoniwa - Etiquetas"
// (docs/stitch-telas/homelab-redesign/html/etiquetas.html), copiado classe a classe.
// Monta etiquetas a partir dos itens (equipamentos), cabos (bandeira), portas e livres; prévia da folha ou fita;
// imprime (PDF pela impressão), baixa PNG por etiqueta e um .zip com todas.

import { useEffect, useMemo, useRef, useState } from 'react';
import { zipSync } from 'fflate';
import { useProjeto } from '@/components/homelab/ProjetoContext';
import { EtiquetaSvg, FORMATOS, LEITURA, baixarPng, medirEtiqueta, pngDaEtiqueta, type Formato } from '@/components/homelab/etiquetas/EtiquetaSvg';
import Link from 'next/link';
import { linhasDoItem, redeDe } from '@/components/homelab/etiquetas/doItem';
import { apagarEtiquetas, criarEtiquetas, listarEtiquetas, salvarEtiqueta } from '@/lib/supabase/homelab';
import type { Etiqueta, Item, TipoEtiqueta } from '@/types/homelab';
import { HCarregando, HErro } from '@/components/homelab/ui';
import { linkFicha, palavraPorId } from '@/lib/homelab/glossario';

/** Palavra do glossário pelo nome da etiqueta ("michi1" → michi, "kura" → kura). */
const palavraDaEtiqueta = (e: Etiqueta) => palavraPorId(e.titulo.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z]/g, ''));

const TIPOS: { id: TipoEtiqueta; nome: string; filtro: string; icone: string; dica: [string, string, string, string]; rotulos: [string, string, string, string] }[] = [
  { id: 'equipamento', nome: 'Equipamento', filtro: 'Equipamento', icone: 'dns', dica: ['kura', 'NAS', '192.168.10.10 · VLAN 10', 'Beelink ME mini 16 GB'], rotulos: ['Linha 1 · Nome do host', 'Linha 2 · Função primária', 'Linha 3 · Endereçamento & VLAN', 'Linha 4 · Especificação de hardware'] },
  { id: 'cabo', nome: 'Cabo de rede', filtro: 'Cabo', icone: 'cable', dica: ['hashi 4', 'rack TT1', 'Cat6 azul 3 m', ''], rotulos: ['De (origem)', 'Para (destino)', 'Cor / tipo / comprimento', 'Observação'] },
  { id: 'porta', nome: 'Porta / conector', filtro: 'Portas', icone: 'settings_ethernet', dica: ['04', 'kura', 'VLAN 10 · musubi1', ''], rotulos: ['Número da porta', 'Destino', 'VLAN / painel', 'Observação'] },
  { id: 'livre', nome: 'Livre (texto personalizado)', filtro: 'Livre', icone: 'text_fields', dica: ['Não desligar', 'nobreak do rack', '', ''], rotulos: ['Texto principal', 'Linha 2', 'Linha 3', 'Linha 4'] },
];
const ICONE_FORMATO: Record<string, string> = { 'a4-30': 'description', 'a4-65': 'grid_view', 'fita-12': 'straighten', 'fita-15x30': 'sell', 'fita-15': 'label', 'fita-24': 'view_agenda' };
const TAG_FORMATO: Record<string, string> = { 'a4-30': '3 × 10', 'a4-65': '5 × 13', 'fita-12': 'contínua', 'fita-15x30': 'térmica', 'fita-15': 'térmica', 'fita-24': 'contínua' };
const DETALHE_FORMATO: Record<string, string> = { 'a4-30': '66,7 × 25,4 mm', 'a4-65': '38,1 × 21,2 mm', 'fita-12': 'Rotuladora contínua', 'fita-15x30': '15 × 30 mm', 'fita-15': 'Térmica direta', 'fita-24': 'Rotuladora larga' };
const CHAVE_FORMATO = 'hl-etiquetas-formato';

/** "Roteador seki" → seki + Roteador; "Rack de cima (parede)" fica inteiro. */
export default function Etiquetas() {
  const { projeto, dados } = useProjeto();
  const [lista, setLista] = useState<Etiqueta[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [formatoId, setFormatoId] = useState('a4-30');
  const [filtro, setFiltro] = useState<TipoEtiqueta | 'todos'>('todos');
  const [escolher, setEscolher] = useState(false);
  const [marcados, setMarcados] = useState<Set<string>>(new Set());
  const [portas, setPortas] = useState<{ aberto: boolean; de: number; ate: number; painel: string }>({ aberto: false, de: 1, ate: 7, painel: '' });
  const [selecionada, setSelecionada] = useState<string | null>(null);
  const [zoom, setZoom] = useState<'100' | 'folha'>('folha');
  const [zipando, setZipando] = useState(false);
  const refs = useRef<Record<string, SVGSVGElement | null>>({});
  const previa = useRef<HTMLDivElement>(null);

  useEffect(() => { try { const f = localStorage.getItem(CHAVE_FORMATO); if (f && FORMATOS.some((x) => x.id === f)) setFormatoId(f); } catch { /* sem armazenamento */ } }, []);
  useEffect(() => { try { localStorage.setItem(CHAVE_FORMATO, formatoId); } catch { /* sem armazenamento */ } }, [formatoId]);
  useEffect(() => { if (projeto) listarEtiquetas(projeto.id).then(setLista).catch((e) => setErro(e.message)); }, [projeto]);

  const f = FORMATOS.find((x) => x.id === formatoId) as Formato;
  const origem = typeof window !== 'undefined' ? window.location.origin : '';
  const urlDe = (e: Etiqueta) => {
    const p = e.qr_destino === 'glossario' ? palavraDaEtiqueta(e) : undefined;
    if (p) return linkFicha(p.id, origem);
    return projeto ? `${origem}/homelab/${projeto.id}${e.item_id ? `/itens/${e.item_id}` : ''}` : undefined;
  };
  const copias = useMemo(() => (lista || []).flatMap((e) => Array.from({ length: e.copias }, (_, i) => ({ e, k: `${e.id}-${i}` }))), [lista]);

  if (!projeto || !dados) return null;
  if (erro && !lista) return <div className="py-6"><HErro mensagem={erro} /></div>;
  if (!lista) return <HCarregando />;

  const proxOrdem = () => (lista.length ? Math.max(...lista.map((e) => e.ordem)) + 1 : 0);
  const adicionar = async (novas: Omit<Etiqueta, 'id' | 'projeto_id'>[]) => {
    setErro(null);
    try {
      const criadas = await criarEtiquetas(projeto.id, novas);
      setLista((l) => [...(l || []), ...criadas]);
      if (criadas[0]) setSelecionada(criadas[0].id);
    } catch (e) { setErro(e instanceof Error ? e.message : 'Não deu para criar.'); }
  };
  const nova = (tipo: TipoEtiqueta) => adicionar([{
    tipo, item_id: null, qr: tipo === 'equipamento', copias: tipo === 'cabo' ? 2 : 1, ordem: proxOrdem(),
    titulo: tipo === 'cabo' ? 'origem' : tipo === 'porta' ? '01' : tipo === 'equipamento' ? 'nome' : 'texto', linha2: tipo === 'cabo' ? 'destino' : null, linha3: null, linha4: null,
  }]);
  const mudar = (id: string, campos: Partial<Etiqueta>) => setLista((l) => (l || []).map((e) => (e.id === id ? { ...e, ...campos } : e)));
  const gravar = async (e: Etiqueta) => {
    try { await salvarEtiqueta({ ...e, titulo: e.titulo.trim() || '—' }); } catch (er) { setErro(er instanceof Error ? er.message : 'Não deu para salvar.'); }
  };
  const gravarId = (id: string) => { const e = lista.find((x) => x.id === id); if (e) void gravar(e); };
  const mudarEGravar = (e: Etiqueta, campos: Partial<Etiqueta>) => { mudar(e.id, campos); void gravar({ ...e, ...campos }); };
  const apagar = async (ids: string[]) => {
    try { await apagarEtiquetas(ids); setLista((l) => (l || []).filter((e) => !ids.includes(e.id))); } catch (er) { setErro(er instanceof Error ? er.message : 'Não deu para apagar.'); }
  };
  const duplicar = (e: Etiqueta) => adicionar([{ tipo: e.tipo, item_id: e.item_id, titulo: e.titulo, linha2: e.linha2, linha3: e.linha3, linha4: e.linha4, qr: e.qr, copias: e.copias, ordem: proxOrdem() }]);

  const itemDe = (e: Etiqueta) => (e.item_id ? dados.itens.find((i) => i.id === e.item_id) : undefined);
  const atualizarDoItem = (e: Etiqueta) => { const i = itemDe(e); if (i) mudarEGravar(e, linhasDoItem(i)); };

  // Itens que ainda não têm etiqueta (sem os fora da pesquisa).
  const comEtiqueta = new Set(lista.map((e) => e.item_id).filter(Boolean));
  const itens = dados.itens.filter((i) => !i.excluido_em && i.pesquisar !== false);
  const ultima = dados.etapas[dados.etapas.length - 1]?.id;
  const sugeridos = itens.filter((i) => !comEtiqueta.has(i.id) && i.etapa_id !== ultima);
  // Etiquetas de equipamento ligadas a itens cujo nome, rede ou modelo mudou no cadastro.
  const desatualizadas = lista.filter((e) => {
    const i = e.tipo === 'equipamento' ? itemDe(e) : undefined;
    if (!i) return false;
    const n = linhasDoItem(i);
    return n.titulo !== e.titulo || n.linha3 !== e.linha3 || n.linha4 !== e.linha4;
  });
  const atualizarTodas = () => desatualizadas.forEach((e) => {
    const i = itemDe(e);
    if (i) { const n = linhasDoItem(i); mudarEGravar(e, { ...n, linha2: e.linha2 || n.linha2 }); } // a função escrita à mão fica
  });
  const abrirEscolha = () => { setMarcados(new Set(sugeridos.map((i) => i.id))); setEscolher(true); };
  const criarDosItens = async () => {
    let ordem = proxOrdem();
    const novas = itens.filter((i) => marcados.has(i.id)).map((i) => {
      return { tipo: 'equipamento' as const, item_id: i.id, ...linhasDoItem(i), qr: true, copias: Math.min(i.qtd, 50), ordem: ordem++ };
    });
    setEscolher(false);
    await adicionar(novas);
  };
  const criarPortas = async () => {
    let ordem = proxOrdem();
    const novas = [];
    for (let n = portas.de; n <= portas.ate && novas.length < 64; n++) {
      novas.push({ tipo: 'porta' as const, item_id: null, titulo: String(n).padStart(2, '0'), linha2: '', linha3: portas.painel || null, linha4: null, qr: false, copias: 1, ordem: ordem++ });
    }
    setPortas((p) => ({ ...p, aberto: false }));
    await adicionar(novas);
  };
  const baixarZip = async () => {
    setZipando(true);
    try {
      const arquivos: Record<string, Uint8Array> = {};
      for (let i = 0; i < lista.length; i++) {
        const e = lista[i];
        const el = refs.current[`z-${e.id}`];
        if (!el) continue;
        arquivos[`${String(i + 1).padStart(2, '0')}-${e.titulo.replace(/[^\w.-]+/g, '-').toLowerCase() || 'etiqueta'}.png`] = await pngDaEtiqueta(el, f);
      }
      const zip = zipSync(arquivos, { level: 0 });
      const url = URL.createObjectURL(new Blob([zip as BlobPart], { type: 'application/zip' }));
      const a = document.createElement('a');
      a.href = url; a.download = `etiquetas-${projeto.nome}-${f.id}.zip`; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 30_000);
    } catch (er) { setErro(er instanceof Error ? er.message : 'Não deu para gerar o .zip.'); } finally { setZipando(false); }
  };

  // Folha A4: margens centradas e posições.
  const porFolha = f.folha ? f.folha.cols * f.folha.rows : 1;
  const folhas = f.folha ? Array.from({ length: Math.max(1, Math.ceil(copias.length / porFolha)) }, (_, i) => copias.slice(i * porFolha, (i + 1) * porFolha)) : [];
  const margemX = f.folha ? (210 - f.folha.cols * f.w - (f.folha.cols - 1) * f.folha.gapX) / 2 : 0;
  const margemY = f.folha ? (297 - f.folha.rows * f.h - (f.folha.rows - 1) * f.folha.gapY) / 2 : 0;
  const ocupadas = f.folha ? Math.min(copias.length, porFolha * folhas.length) : copias.length;
  const tipo = (t: TipoEtiqueta) => TIPOS.find((x) => x.id === t)!;
  const visiveis = lista.filter((e) => filtro === 'todos' || e.tipo === filtro);

  const Folha = ({ grupo, tela }: { grupo: typeof copias; tela?: boolean }) => (
    <div className={tela ? 'relative bg-white rounded shadow-md border border-[#c4beaf]' : 'hl-folha relative bg-white'}
      style={{ width: '210mm', height: '297mm', ...(tela ? { zoom: zoom === 'folha' ? 0.5 : 1 } : {}) }}>
      {Array.from({ length: tela ? porFolha : grupo.length }, (_, i) => {
        const c = i % f.folha!.cols, r = Math.floor(i / f.folha!.cols);
        const item = grupo[i];
        const pos = { left: `${margemX + c * (f.w + f.folha!.gapX)}mm`, top: `${margemY + r * (f.h + f.folha!.gapY)}mm`, width: `${f.w}mm`, height: `${f.h}mm` };
        if (!item) return <div key={`v${i}`} className="absolute flex items-center justify-center rounded border border-dashed border-[#d9d3c7]/70 font-mono text-[18px] text-[#818177]/40" style={pos}>{i + 1}</div>;
        return (
          <div key={item.k} className="absolute" style={pos} onClick={tela ? () => setSelecionada(item.e.id) : undefined}>
            <EtiquetaSvg e={item.e} f={f} url={urlDe(item.e)} borda={tela} className={tela ? `cursor-pointer ${selecionada === item.e.id ? 'outline outline-2 outline-[#2c4a8a]' : 'hover:outline hover:outline-1 hover:outline-[#2c4a8a]'}` : undefined} />
          </div>
        );
      })}
    </div>
  );

  return (
    <div className="space-y-6 pb-16 pt-[18px]">
      {/* impressão: só as etiquetas, no tamanho real */}
      <style>{`
        @media print {
          @page { size: ${f.folha ? 'A4' : `${f.w}mm ${f.h}mm`}; margin: 0; }
          html, body { background: #fff !important; }
          body * { visibility: hidden !important; }
          #hl-impressao, #hl-impressao * { visibility: visible !important; }
          #hl-impressao { position: absolute; left: 0; top: 0; display: block !important; }
          .hl-folha, .hl-fita { break-after: page; page-break-after: always; }
        }
      `}</style>
      <div id="hl-impressao" className="hidden">
        {f.folha ? folhas.map((g, i) => <Folha key={i} grupo={g} />) : copias.map(({ e, k }) => (
          <div key={k} className="hl-fita" style={{ width: `${f.w}mm`, height: `${f.h}mm` }}><EtiquetaSvg e={e} f={f} url={urlDe(e)} /></div>
        ))}
      </div>
      {/* fora da tela: uma de cada, para o .zip */}
      <div className="pointer-events-none fixed -left-[9999px] top-0" aria-hidden>
        {lista.map((e) => <EtiquetaSvg key={e.id} ref={(el) => { refs.current[`z-${e.id}`] = el; }} e={e} f={f} url={urlDe(e)} />)}
      </div>

      {/* cabeçalho */}
      <header className="space-y-4">
        <div className="flex min-h-[30px] flex-wrap items-center gap-2 text-xs font-medium tracking-wide text-[#5b6876]">
          <span className="font-hl-serif font-bold text-[#1d232b]">箱庭</span>
          <span className="text-[#bbbaaf]">/</span>
          <span className="uppercase tracking-wider text-[#383830]">{projeto.nome} Homelab</span>
          <span className="text-[#bbbaaf]">/</span>
          <span className="font-semibold text-[#2c4a8a]">Etiquetas</span>
          <span className="hl-hanko ml-2 inline-flex select-none items-center gap-1 bg-[#c8553d]/5 px-1.5 py-0.5 text-[10px] font-bold uppercase">{projeto.nome} · labels</span>
        </div>
        <div className="flex flex-col justify-between gap-4 border-b border-[#d9d3c7] pb-4 md:flex-row md:items-end">
          <div>
            <h1 className="flex items-center gap-3 text-2xl font-extrabold tracking-tight text-[#1d232b] md:text-3xl">Etiquetas</h1>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-[#5b6876]">Equipamentos, cabos e portas do projeto, prontos para imprimir. O QR abre a página do item no app.</p>
          </div>
          <div className="flex shrink-0 items-center gap-2.5">
            {desatualizadas.length > 0 && (
              <button type="button" onClick={atualizarTodas} title="Traz nome, IP, VLAN e modelo do cadastro de cada item" className="inline-flex items-center gap-2 rounded-xl border border-dashed border-[#d9d3c7] bg-[#fcf9f0]/50 px-4 py-2 text-xs font-semibold tracking-wide text-[#5b6876] transition-all hover:border-[#5b6876] hover:text-[#1d232b] active:scale-[0.98]">
                <span className="material-symbols-outlined text-base">sync</span><span>Atualizar {desatualizadas.length} com os dados dos itens</span>
              </button>
            )}
            <button type="button" onClick={abrirEscolha} className="inline-flex items-center gap-2 rounded-xl border border-[#d9d3c7] bg-white px-4 py-2 text-xs font-semibold tracking-wide text-[#1d232b] shadow-sm transition-all hover:border-[#2c4a8a] active:scale-[0.98]">
              <span className="material-symbols-outlined text-base text-[#2c4a8a]">library_add</span><span>+ Dos itens do projeto</span>
            </button>
            <button type="button" onClick={() => window.print()} disabled={copias.length === 0} className="inline-flex items-center gap-2 rounded-xl bg-[#2c4a8a] px-4 py-2 text-xs font-semibold tracking-wide text-white shadow-md transition-all hover:bg-[#395697] active:scale-[0.98] disabled:opacity-50">
              <span className="material-symbols-outlined text-base">print</span><span>Imprimir {copias.length}</span>
            </button>
          </div>
        </div>
      </header>

      {erro && <HErro mensagem={erro} />}

      {/* formato de saída */}
      <section>
        <div className="mb-2.5 flex items-center justify-between">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#5b6876]">Formato de saída &amp; mídia</span>
          <span className="font-mono text-xs text-[#5b6876]">{f.folha ? `${f.folha.cols} × ${f.folha.rows} · ${DETALHE_FORMATO[f.id]}` : `${f.w} × ${f.h} mm`}</span>
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6" role="radiogroup" aria-label="Formato">
          {FORMATOS.map((x) => {
            const ativo = x.id === formatoId;
            return (
              <button key={x.id} type="button" role="radio" aria-checked={ativo} onClick={() => setFormatoId(x.id)}
                className={`group relative flex flex-col justify-between rounded-xl p-3 text-left transition-all ${ativo ? 'border-2 border-[#2c4a8a] bg-white shadow-sm' : 'border border-[#d9d3c7] bg-white/70 hover:border-[#818177] hover:bg-white'}`}>
                <div className="flex items-start justify-between">
                  <span className={`material-symbols-outlined text-xl ${ativo ? 'text-[#2c4a8a]' : 'text-[#5b6876] group-hover:text-[#2c4a8a]'}`}>{ICONE_FORMATO[x.id]}</span>
                  {ativo ? <span className="rounded bg-[#2c4a8a]/10 px-1.5 py-0.5 text-[10px] font-bold uppercase text-[#2c4a8a]">Ativo</span>
                    : <span className="font-mono text-[10px] text-[#bbbaaf]">{TAG_FORMATO[x.id]}</span>}
                </div>
                <div className="mt-2">
                  <h4 className={`text-xs leading-tight text-[#1d232b] group-hover:text-[#2c4a8a] ${ativo ? 'font-bold' : 'font-semibold'}`}>{x.nome}</h4>
                  <p className="mt-0.5 font-mono text-[11px] text-[#5b6876]">{DETALHE_FORMATO[x.id]}</p>
                </div>
                {ativo && <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-[#c8553d]" />}
              </button>
            );
          })}
        </div>
      </section>

      {/* escolher itens do projeto */}
      {escolher && (
        <section className="space-y-4 rounded-[20px] border-2 border-[#2c4a8a]/80 bg-white p-5 shadow-sm md:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-sm font-bold text-[#2c4a8a]"><span className="material-symbols-outlined text-sm">library_add</span>Etiquetas de equipamento a partir dos itens</h2>
            <div className="flex gap-1 text-xs">
              <button type="button" className="rounded-lg px-2.5 py-1 font-medium text-[#5b6876] hover:bg-[#f6f4ea]" onClick={() => setMarcados(new Set(itens.map((i) => i.id)))}>Todos</button>
              <button type="button" className="rounded-lg px-2.5 py-1 font-medium text-[#5b6876] hover:bg-[#f6f4ea]" onClick={() => setMarcados(new Set())}>Nenhum</button>
            </div>
          </div>
          <p className="text-[11px] text-[#5b6876]">Já vêm marcados os itens das etapas de montagem que ainda não têm etiqueta. Nome curto, função e modelo saem do item; dá para editar depois.</p>
          {dados.etapas.map((et) => {
            const doGrupo = itens.filter((i) => i.etapa_id === et.id);
            if (!doGrupo.length) return null;
            return (
              <div key={et.id}>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#5b6876]">Etapa {et.ordem} · {et.nome}</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {doGrupo.map((i) => {
                    const sel = marcados.has(i.id);
                    return (
                      <button key={i.id} type="button" aria-pressed={sel} onClick={() => setMarcados((m) => { const n = new Set(m); if (n.has(i.id)) n.delete(i.id); else n.add(i.id); return n; })}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs transition-colors ${sel ? 'border-[#2c4a8a] bg-[#2c4a8a]/10 font-semibold text-[#2c4a8a]' : 'border-[#d9d3c7] text-[#5b6876] hover:bg-[#fcf9f0]'}`}>
                        <span className="material-symbols-outlined text-sm">{sel ? 'check_box' : 'check_box_outline_blank'}</span>{i.item}
                        {comEtiqueta.has(i.id) && <span className="font-mono text-[10px] opacity-70">já tem</span>}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
          <div className="flex items-center gap-2 border-t border-[#d9d3c7]/50 pt-3 text-xs">
            <button type="button" onClick={criarDosItens} disabled={marcados.size === 0} className="inline-flex items-center gap-1.5 rounded-lg bg-[#2c4a8a] px-3 py-1.5 font-semibold text-white shadow-sm hover:bg-[#395697] disabled:opacity-50">
              <span className="material-symbols-outlined text-sm">add</span>Criar {marcados.size} etiquetas
            </button>
            <button type="button" onClick={() => setEscolher(false)} className="rounded-lg px-2.5 py-1.5 font-medium text-[#5b6876] hover:bg-[#fcf9f0]">Cancelar</button>
          </div>
        </section>
      )}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* ESQUERDA: lista e editor */}
        <section className="space-y-4 lg:col-span-6">
          <div className="space-y-5 rounded-[20px] border border-[#d9d3c7] bg-white p-5 shadow-sm md:p-6">
            <div className="flex flex-col justify-between gap-3 border-b border-[#d9d3c7]/70 pb-4 sm:flex-row sm:items-center">
              <h2 className="flex items-center gap-2 text-sm font-bold tracking-tight text-[#1d232b]">
                <span>{lista.length} {lista.length === 1 ? 'etiqueta' : 'etiquetas'}</span>
                <span className="text-xs font-normal text-[#5b6876]">· {copias.length} para imprimir</span>
              </h2>
              <div className="hide-scrollbar flex items-center gap-1 overflow-x-auto pb-1 text-xs sm:pb-0">
                {([['todos', 'Todos'] as const, ...TIPOS.map((t) => [t.id, t.filtro] as const)]).map(([id, nome]) => (
                  <button key={id} type="button" onClick={() => setFiltro(id)}
                    className={`whitespace-nowrap rounded-lg px-2.5 py-1 transition-colors ${filtro === id ? 'bg-[#2c4a8a] font-semibold text-white' : 'font-medium text-[#5b6876] hover:bg-[#f6f4ea]'}`}>{nome}</button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              {visiveis.length === 0 && (
                <p className="rounded-xl border border-dashed border-[#d9d3c7] bg-[#fcf9f0]/40 px-4 py-6 text-center text-xs text-[#5b6876]">
                  {lista.length === 0 ? 'Nenhuma etiqueta ainda. Comece por “+ Dos itens do projeto” ou adicione uma avulsa.' : 'Nenhuma etiqueta deste tipo.'}
                </p>
              )}
              {visiveis.map((e) => {
                const t = tipo(e.tipo);
                if (selecionada !== e.id) {
                  return (
                    <div key={e.id} className="group flex items-center justify-between rounded-xl border border-[#d9d3c7]/60 bg-[#fcf9f0]/40 p-3 text-xs transition-all hover:border-[#d9d3c7] hover:bg-white">
                      <button type="button" onClick={() => setSelecionada(e.id)} className="flex min-w-0 items-center gap-3 text-left">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#f6f4ea] text-[#2c4a8a] transition-transform group-hover:scale-105">
                          <span className="material-symbols-outlined text-lg">{t.icone}</span>
                        </div>
                        <div className="truncate">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-bold text-[#1d232b]">{e.tipo === 'cabo' ? `${e.titulo} → ${e.linha2 || '…'}` : e.titulo}</span>
                            {e.tipo === 'cabo' ? <span className="rounded bg-[#2c4a8a]/10 px-1.5 font-mono text-[10px] font-medium text-[#2c4a8a]">Bandeira</span>
                              : e.tipo === 'porta' ? <span className="rounded bg-[#f0eee4] px-1.5 font-mono text-[10px] text-[#5b6876]">Porta</span>
                              : e.item_id ? <span className="rounded bg-[#f0eee4] px-1.5 font-mono text-[10px] text-[#5b6876]">item</span> : null}
                          </div>
                          <p className="mt-0.5 truncate text-[11px] text-[#5b6876]">{[t.filtro === 'Portas' ? 'Porta' : t.filtro, e.tipo !== 'cabo' ? e.linha2 : null, e.linha3].filter(Boolean).join(' · ')}</p>
                        </div>
                      </button>
                      <div className="flex shrink-0 items-center gap-3">
                        <span className="rounded bg-[#f6f4ea] px-2 py-0.5 font-mono text-xs font-semibold text-[#1d232b]">×{e.copias}</span>
                        <button type="button" onClick={() => setSelecionada(e.id)} className="rounded p-1 text-[#5b6876] transition-colors hover:bg-[#f6f4ea] hover:text-[#2c4a8a]" title="Editar">
                          <span className="material-symbols-outlined text-base">edit</span>
                        </button>
                      </div>
                    </div>
                  );
                }
                return (
                  <div key={e.id} className="relative space-y-4 overflow-hidden rounded-xl border-2 border-[#2c4a8a]/80 bg-white p-[18px] shadow-sm">
                    <div className="pointer-events-none absolute right-0 top-0 h-16 w-16">
                      <div className="absolute right-[-35px] top-[18px] w-[120px] rotate-45 bg-[#2c4a8a] py-0.5 text-center font-mono text-[9px] font-bold text-white">EDITANDO</div>
                    </div>
                    <button type="button" onClick={() => setSelecionada(null)} className="flex items-center gap-2 text-xs font-bold text-[#2c4a8a]">
                      <span className="material-symbols-outlined text-sm">tune</span><span>Editor de etiqueta</span>
                    </button>
                    <div className="relative flex items-center justify-center overflow-x-auto rounded-lg border border-dashed border-[#d9d3c7] bg-[#f6f3ec] p-3">
                      <EtiquetaSvg ref={(el) => { refs.current[e.id] = el; }} e={e} f={f} url={urlDe(e)} borda className="h-auto max-w-full" />
                    </div>
                    <div className="text-xs">
                      <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#5b6876]">Tipo de elemento</label>
                      <select className="w-full rounded-xl border border-[#d9d3c7] bg-[#fcf9f0] px-3.5 py-2 text-sm text-[#1d232b] transition-all focus:border-[#2c4a8a] focus:outline-none focus:ring-2 focus:ring-[#2c4a8a]/20"
                        value={e.tipo} onChange={(ev) => mudarEGravar(e, { tipo: ev.target.value as TipoEtiqueta })}>
                        {TIPOS.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}
                      </select>
                    </div>
                    {/* Stitch "Etiquetas (4 Linhas)": as quatro linhas da etiqueta */}
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                          <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#5b6876]">{t.rotulos[0]}</label>
                          <div className="relative">
                            <input className="w-full rounded-xl border border-[#d9d3c7] bg-[#fcf9f0] px-3.5 py-2 pr-12 font-mono text-sm font-bold text-[#2c4a8a] transition-all focus:border-[#2c4a8a] focus:outline-none focus:ring-2 focus:ring-[#2c4a8a]/20"
                              value={e.titulo} placeholder={t.dica[0]} onChange={(ev) => mudar(e.id, { titulo: ev.target.value })} onBlur={() => gravarId(e.id)} />
                            <span className="absolute right-3 top-2.5 font-mono text-[10px] text-[#5b6876]/70">mono</span>
                          </div>
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#5b6876]">{t.rotulos[1]}</label>
                          <div className="relative">
                            <input className="w-full rounded-xl border border-[#d9d3c7] bg-[#fcf9f0] px-3.5 py-2 pr-12 text-sm font-semibold text-[#1d232b] transition-all focus:border-[#2c4a8a] focus:outline-none focus:ring-2 focus:ring-[#2c4a8a]/20"
                              value={e.linha2 || ''} placeholder={t.dica[1]} onChange={(ev) => mudar(e.id, { linha2: ev.target.value || null })} onBlur={() => gravarId(e.id)} />
                            <span className="absolute right-3 top-2.5 font-mono text-[10px] text-[#5b6876]/70">sans</span>
                          </div>
                        </div>
                      </div>
                      <div>
                        <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                          <label className="text-xs font-semibold uppercase tracking-wider text-[#5b6876]">{t.rotulos[2]}</label>
                          {(() => {
                            const it = itemDe(e);
                            if (!it || e.tipo !== 'equipamento') return null;
                            const doItem = !!it.ip && e.linha3 === redeDe(it);
                            return (
                              <div className="flex items-center gap-2">
                                {doItem ? (
                                  <span className="inline-flex items-center gap-1 rounded-full border border-[#2f7d4f]/20 bg-[#2f7d4f]/10 px-2 py-0.5 text-[11px] font-medium text-[#2f7d4f]">
                                    <span className="material-symbols-outlined text-[13px]">check_circle</span>do cadastro do item{it.ip_status === 'proposto' ? ' · proposto' : ''}
                                  </span>
                                ) : !it.ip ? (
                                  <span className="rounded border border-[#bbbaaf]/60 bg-[#f6f4ea] px-2 py-0.5 font-mono text-[11px] text-[#5b6876]">{it.sem_rede ? 'sem rede' : 'IP a definir'}</span>
                                ) : null}
                                <Link href={`/homelab/${projeto.id}/itens/${it.id}#rede`} className="text-[11px] text-[#5b6876] underline decoration-dotted transition-colors hover:text-[#2c4a8a]">editar no item ↗</Link>
                              </div>
                            );
                          })()}
                        </div>
                        <input className="w-full rounded-xl border border-[#d9d3c7] bg-[#fcf9f0] px-3.5 py-2 font-mono text-xs text-[#1d232b] transition-all focus:border-[#2c4a8a] focus:outline-none focus:ring-2 focus:ring-[#2c4a8a]/20 sm:text-sm"
                          value={e.linha3 || ''} placeholder={t.dica[2]} onChange={(ev) => mudar(e.id, { linha3: ev.target.value || null })} onBlur={() => gravarId(e.id)} />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#5b6876]">{t.rotulos[3]}</label>
                        <input className="w-full rounded-xl border border-[#d9d3c7] bg-[#fcf9f0] px-3.5 py-2 font-mono text-xs text-[#5b6876] transition-all focus:border-[#2c4a8a] focus:outline-none focus:ring-2 focus:ring-[#2c4a8a]/20 sm:text-sm"
                          value={e.linha4 || ''} placeholder={t.dica[3]} onChange={(ev) => mudar(e.id, { linha4: ev.target.value || null })} onBlur={() => gravarId(e.id)} />
                      </div>
                      {e.tipo !== 'cabo' ? (
                        <div className="pb-1 pt-2">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="material-symbols-outlined text-base text-[#1d232b]">qr_code_2</span>
                              <span className="text-sm font-semibold text-[#1d232b]">Incluir QR code de inventário</span>
                              <span className="rounded bg-[#f0eee4] px-1.5 py-0.5 font-mono text-[10px] text-[#5b6876]">automático</span>
                            </div>
                            <label className="relative inline-flex cursor-pointer items-center">
                              <input type="checkbox" className="peer sr-only" checked={e.qr} onChange={(ev) => mudarEGravar(e, { qr: ev.target.checked })} />
                              <div className="peer h-6 w-11 rounded-full bg-[#d9d3c7] after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:border after:border-[#d9d3c7] after:bg-white after:transition-all after:content-[''] peer-checked:bg-[#2f7d4f] peer-checked:after:translate-x-full peer-checked:after:border-white" />
                            </label>
                          </div>
                          <p className="mt-1.5 pl-6 text-xs text-[#5b6876]">{e.qr_destino === 'glossario' && palavraDaEtiqueta(e) ? `O QR abre a ficha de “${palavraDaEtiqueta(e)!.kanji} ${palavraDaEtiqueta(e)!.romaji}” no glossário, sem login, para quem tiver curiosidade sobre o nome.` : 'O QR abre a ficha deste equipamento no app pelo celular.'} Se não couber com o texto legível, ele sai sozinho naquele tamanho.</p>
                          {e.qr && palavraDaEtiqueta(e) && (
                            <div className="mt-2 pl-6" role="radiogroup" aria-label="O QR abre">
                              <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-[#5b6876]">O QR abre</p>
                              <div className="inline-flex rounded-xl border border-[#d9d3c7] bg-[#fcf9f0] p-0.5 text-xs">
                                {([['item', 'Página do item (app)'], ['glossario', `Significado: ${palavraDaEtiqueta(e)!.kanji} ${palavraDaEtiqueta(e)!.romaji}`]] as const).map(([v, r]) => (
                                  <button key={v} type="button" role="radio" aria-checked={(e.qr_destino ?? 'item') === v} onClick={() => mudarEGravar(e, { qr_destino: v })}
                                    className={`rounded-lg px-2.5 py-1 font-semibold transition-colors ${(e.qr_destino ?? 'item') === v ? 'bg-[#2c4a8a] text-white' : 'text-[#5b6876] hover:text-[#1d232b]'}`}>{r}</button>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      ) : <p className="text-[11px] text-[#5b6876]">Bandeira: o texto sai dos dois lados da dobra.</p>}
                      {itemDe(e) && (
                        <button type="button" onClick={() => atualizarDoItem(e)} className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[#d9d3c7] bg-[#fcf9f0]/50 px-3 py-2 text-xs font-medium text-[#5b6876] transition-all hover:border-[#5b6876] hover:text-[#1d232b]">
                          <span className="material-symbols-outlined text-sm">sync</span>Atualizar com os dados do item
                        </button>
                      )}
                      <div className="flex items-center justify-end gap-2 text-xs">
                        <span className="text-[11px] text-[#5b6876]">Cópias:</span>
                        <div className="inline-flex items-center rounded-lg border border-[#d9d3c7] bg-[#fcf9f0] p-0.5">
                          <button type="button" onClick={() => mudarEGravar(e, { copias: Math.max(1, e.copias - 1) })} className="flex h-6 w-6 items-center justify-center rounded text-[#1d232b] transition-colors hover:bg-white"><span className="material-symbols-outlined text-sm">remove</span></button>
                          <span className="px-2 font-mono text-xs font-bold text-[#1d232b]">{e.copias}</span>
                          <button type="button" onClick={() => mudarEGravar(e, { copias: Math.min(50, e.copias + 1) })} className="flex h-6 w-6 items-center justify-center rounded text-[#1d232b] transition-colors hover:bg-white"><span className="material-symbols-outlined text-sm">add</span></button>
                        </div>
                      </div>
                    </div>
                    <MedidorLeitura e={e} f={f} url={urlDe(e)} tirarQr={() => mudarEGravar(e, { qr: false })} usarFormato={setFormatoId} />
                    <div className="flex items-center justify-between border-t border-[#d9d3c7]/50 pt-2 text-xs">
                      <div className="flex items-center gap-2">
                        <button type="button" onClick={() => { const el = refs.current[e.id]; if (el) void baixarPng(el, f, `${e.titulo}-${f.id}`); }} className="flex items-center gap-1.5 rounded-lg border border-[#d9d3c7] px-2.5 py-1.5 font-semibold text-[#1d232b] transition-colors hover:bg-[#fcf9f0]">
                          <span className="material-symbols-outlined text-sm text-[#2c4a8a]">download</span><span>Baixar PNG</span>
                        </button>
                        <button type="button" onClick={() => duplicar(e)} className="flex items-center gap-1.5 rounded-lg border border-[#d9d3c7] px-2.5 py-1.5 font-semibold text-[#1d232b] transition-colors hover:bg-[#fcf9f0]">
                          <span className="material-symbols-outlined text-sm">content_copy</span><span>Duplicar</span>
                        </button>
                      </div>
                      <button type="button" onClick={() => apagar([e.id])} className="flex items-center gap-1 rounded px-2 py-1 font-medium text-[#ad412b] transition-colors hover:bg-[#ad412b]/10 hover:text-[#67040d]">
                        <span className="material-symbols-outlined text-sm">delete</span><span>Apagar</span>
                      </button>
                    </div>
                  </div>
                );
              })}

              {/* adicionar avulsa */}
              {portas.aberto && (
                <div className="flex flex-wrap items-end gap-2 rounded-xl border border-[#d9d3c7] bg-[#fcf9f0] p-3 text-xs">
                  <label className="grid gap-1 text-[11px] font-semibold text-[#5b6876]">Da porta<input type="number" min={1} className="w-20 rounded-lg border border-[#d9d3c7] bg-white px-2.5 py-1.5 font-mono text-xs" value={portas.de} onChange={(ev) => setPortas({ ...portas, de: +ev.target.value || 1 })} /></label>
                  <label className="grid gap-1 text-[11px] font-semibold text-[#5b6876]">até<input type="number" min={1} className="w-20 rounded-lg border border-[#d9d3c7] bg-white px-2.5 py-1.5 font-mono text-xs" value={portas.ate} onChange={(ev) => setPortas({ ...portas, ate: +ev.target.value || 1 })} /></label>
                  <label className="grid min-w-[140px] flex-1 gap-1 text-[11px] font-semibold text-[#5b6876]">Painel ou switch<input className="rounded-lg border border-[#d9d3c7] bg-white px-2.5 py-1.5 text-xs" value={portas.painel} placeholder="musubi1" onChange={(ev) => setPortas({ ...portas, painel: ev.target.value })} /></label>
                  <button type="button" onClick={criarPortas} className="rounded-lg bg-[#2c4a8a] px-3 py-1.5 font-semibold text-white">Criar {Math.max(0, portas.ate - portas.de + 1)}</button>
                </div>
              )}
              <div className="group flex w-full flex-wrap items-center justify-center gap-x-4 gap-y-1 rounded-xl border border-dashed border-[#d9d3c7] bg-[#fcf9f0]/30 py-3 text-xs font-semibold text-[#2c4a8a] transition-all hover:border-[#2c4a8a] hover:bg-white">
                <span className="flex items-center gap-2"><span className="material-symbols-outlined text-base transition-transform group-hover:rotate-90">add_circle</span>Adicionar etiqueta avulsa:</span>
                <button type="button" onClick={() => nova('equipamento')} className="hover:underline">Equipamento</button>
                <button type="button" onClick={() => nova('cabo')} className="hover:underline">Cabo</button>
                <button type="button" onClick={() => setPortas((p) => ({ ...p, aberto: !p.aberto }))} className="hover:underline">Portas</button>
                <button type="button" onClick={() => nova('livre')} className="hover:underline">Livre</button>
              </div>
            </div>
          </div>
        </section>

        {/* DIREITA: prévia */}
        <section className="space-y-4 lg:col-span-6">
          <div ref={previa} className="flex flex-col space-y-4 rounded-[20px] border border-[#d9d3c7] bg-white p-5 shadow-sm md:p-6">
            <div className="flex flex-col justify-between gap-3 border-b border-[#d9d3c7]/70 pb-3 sm:flex-row sm:items-center">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#2c4a8a]">Prévia · {f.nome}{f.folha ? ` · ${folhas.length} ${folhas.length === 1 ? 'folha' : 'folhas'}` : ''}</h3>
                  <span className="h-1.5 w-1.5 rounded-full bg-[#c8553d]" />
                </div>
                <p className="mt-0.5 font-mono text-[11px] text-[#5b6876]">
                  {f.folha ? `${porFolha * folhas.length} posições · ${ocupadas} ocupadas · ${porFolha * folhas.length - ocupadas} em branco` : `${copias.length} etiquetas · ${f.w} × ${f.h} mm`}
                </p>
              </div>
              {f.folha && (
                <div className="flex items-center gap-1.5 text-xs">
                  <button type="button" onClick={() => setZoom('100')} className={`rounded border border-[#d9d3c7] px-2 py-1 font-mono text-[11px] transition-colors ${zoom === '100' ? 'bg-white font-semibold text-[#2c4a8a] shadow-sm' : 'bg-[#fcf9f0] text-[#1d232b] hover:bg-white'}`}>100%</button>
                  <button type="button" onClick={() => setZoom('folha')} className={`rounded border border-[#d9d3c7] px-2 py-1 text-[11px] transition-colors ${zoom === 'folha' ? 'bg-white font-semibold text-[#2c4a8a] shadow-sm' : 'bg-[#fcf9f0] text-[#1d232b] hover:bg-white'}`}>Folha inteira</button>
                  <button type="button" title="Tela cheia" onClick={() => previa.current?.requestFullscreen?.().catch(() => undefined)} className="rounded border border-[#d9d3c7] p-1 text-[#5b6876] transition-colors hover:bg-[#fcf9f0] hover:text-[#1d232b]">
                    <span className="material-symbols-outlined text-sm">fullscreen</span>
                  </button>
                </div>
              )}
            </div>

            <div className="overflow-hidden rounded-xl border border-[#d9d3c7] bg-[#ece7dd] p-3 shadow-inner sm:p-4">
              {f.folha ? (
                <>
                  <p className="mb-2 text-center font-mono text-[10px] uppercase tracking-wider text-[#818177]">▲ Topo da folha (entrada da impressora)</p>
                  <div className={`grid justify-center gap-4 ${zoom === '100' ? 'max-h-[720px] overflow-auto' : ''}`}>
                    {folhas.map((g, i) => <Folha key={i} grupo={g} tela />)}
                  </div>
                  <p className="mt-2 text-center font-mono text-[10px] uppercase tracking-wider text-[#818177]">▼ Base da folha · margem {margemY.toFixed(1).replace('.', ',')} mm</p>
                </>
              ) : copias.length === 0 ? (
                <p className="py-10 text-center text-xs text-[#5b6876]">As etiquetas aparecem aqui como vão sair.</p>
              ) : (
                <div className="grid justify-items-center gap-2">
                  {copias.map(({ e, k }) => (
                    <button key={k} type="button" onClick={() => setSelecionada(e.id)} className="rounded bg-white shadow-sm">
                      <EtiquetaSvg e={e} f={f} url={urlDe(e)} borda className={`h-auto ${selecionada === e.id ? 'outline outline-2 outline-[#2c4a8a]' : ''}`} />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-start gap-3 rounded-xl border border-[#d9d3c7] bg-[#fcf9f0] p-3.5 text-xs leading-relaxed">
              <span className="material-symbols-outlined mt-0.5 shrink-0 text-lg text-[#2c4a8a]">print</span>
              <div>
                <p className="font-medium text-[#1d232b]">Serve para folhas adesivas A4 em jato de tinta ou laser, rotuladoras de fita e impressoras térmicas.</p>
                <p className="mt-0.5 text-[11px] text-[#5b6876]">Na impressão, use escala 100% (sem “ajustar à página”). Para impressora térmica com app no celular, baixe em PNG (<span className="font-mono font-semibold text-[#2c4a8a]">300 DPI</span>).</p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button type="button" onClick={() => window.print()} disabled={copias.length === 0} className="flex items-center gap-1.5 rounded-lg border border-[#d9d3c7] px-3 py-1.5 text-xs font-semibold text-[#1d232b] transition-colors hover:bg-[#fcf9f0] disabled:opacity-50" title="Na janela de impressão, escolha “Salvar como PDF”">
                <span className="material-symbols-outlined text-sm">picture_as_pdf</span><span>Gerar PDF (1:1)</span>
              </button>
              <button type="button" onClick={baixarZip} disabled={lista.length === 0 || zipando} className="flex items-center gap-1.5 rounded-lg bg-[#2c4a8a] px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#395697] disabled:opacity-50">
                <span className={`material-symbols-outlined text-sm ${zipando ? 'animate-spin' : ''}`}>{zipando ? 'progress_activity' : 'download'}</span><span>Exportar pacote .zip</span>
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

// Stitch "Etiquetas (4 Linhas)": medidor de legibilidade da letra impressa e mostruário em outros tamanhos.
function MedidorLeitura({ e, f, url, tirarQr, usarFormato }: { e: Etiqueta; f: Formato; url?: string; tirarQr: () => void; usarFormato: (id: string) => void }) {
  const m = medirEtiqueta(e, f, !!url);
  const mm = (v: number) => `${v.toFixed(1).replace('.', ',')} mm`;
  // régua: 0–1,2 mm ocupa 25%, 1,2–1,8 mm 35%, 1,8–3 mm 40% (como no desenho)
  const pos = m.letra <= LEITURA.pequena ? (m.letra / LEITURA.pequena) * 25
    : m.letra <= LEITURA.boa ? 25 + ((m.letra - LEITURA.pequena) / (LEITURA.boa - LEITURA.pequena)) * 35
    : Math.min(100, 60 + ((m.letra - LEITURA.boa) / 1.2) * 40);
  const zona = m.letra < LEITURA.pequena ? 'pequena' : m.letra < LEITURA.boa ? 'aperta' : 'boa';
  const cor = zona === 'pequena' ? 'text-[#c8553d]' : zona === 'aperta' ? 'text-[#b86a04]' : 'text-[#2f7d4f]';
  const fundo = zona === 'pequena' ? 'bg-[#c8553d]' : zona === 'aperta' ? 'bg-[#b86a04]' : 'bg-[#2f7d4f]';
  // formato maior com a mesma altura de rolo, se houver
  const maior = FORMATOS.filter((x) => x.id !== f.id && !x.folha && x.w * x.h > f.w * f.h)
    .map((x) => ({ x, l: medirEtiqueta(e, x, !!url).letra })).sort((a, b) => a.x.w * a.x.h - b.x.w * b.x.h).find((v) => v.l >= LEITURA.boa);
  const mostra = ['fita-15', 'fita-24'].filter((id) => id !== f.id).map((id) => FORMATOS.find((x) => x.id === id)!).slice(0, 2);
  return (
    <div className="mt-2 border-t border-[#d9d3c7]/60 pt-5">
      <div className="mb-2 flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <span className="material-symbols-outlined text-base text-[#b86a04]">straighten</span>
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#1d232b]">Medidor de legibilidade de impressão física</h3>
        </div>
        <span className="font-mono text-[11px] text-[#5b6876]">Alvo: ≥ 1,5 mm</span>
      </div>
      <div className="relative mb-2 mt-4">
        <div className="flex h-3 w-full overflow-hidden rounded-full border border-[#d9d3c7] bg-[#f6f4ea] p-0.5">
          <div className="h-full w-[25%] rounded-l-full bg-[#c8553d]/70" title="Pequena demais (< 1,2 mm)" />
          <div className="h-full w-[35%] bg-[#b86a04]/80" title="Aperta a vista (1,2 – 1,8 mm)" />
          <div className="h-full w-[40%] rounded-r-full bg-[#2f7d4f]" title="Boa leitura (> 1,8 mm)" />
        </div>
        <div className="pointer-events-none absolute -top-3 flex -translate-x-1/2 flex-col items-center" style={{ left: `${pos}%` }}>
          <span className="whitespace-nowrap rounded bg-[#1d232b] px-2 py-0.5 font-mono text-[10px] font-semibold text-white shadow-sm">{mm(m.letra)}</span>
          <span className="h-0 w-0 border-x-4 border-t-4 border-x-transparent border-t-[#1d232b]" />
        </div>
      </div>
      <div className="grid grid-cols-3 gap-1 pt-2 font-mono text-[10px] text-[#5b6876]">
        <div className="text-left font-medium text-[#c8553d]">&lt; 1,2 mm · pequena demais</div>
        <div className="text-center font-semibold text-[#b86a04]">1,2 – 1,8 mm · aperta a vista</div>
        <div className="text-right font-medium text-[#2f7d4f]">&gt; 1,8 mm · boa leitura</div>
      </div>
      <div className="mt-3 flex items-center justify-between rounded-lg border border-[#d9d3c7] bg-[#f6f4ea] px-3 py-1.5 text-xs">
        <span className="text-[#5b6876]">Resultado estimado da tipografia:</span>
        <span className={`flex items-center gap-1 font-mono font-bold ${cor}`}><span className={`h-1.5 w-1.5 rounded-full ${fundo}`} />Letra {mm(m.letra)} · cabe tudo, sem cortes</span>
      </div>
      {m.qrTirado && (
        <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-[#2c4a8a]/20 bg-[#2c4a8a]/5 p-3.5 text-xs text-[#1d232b]">
          <span className="material-symbols-outlined mt-0.5 shrink-0 text-lg text-[#2c4a8a]">qr_code_2</span>
          <p className="leading-relaxed">
            <strong>QR automático:</strong> neste tamanho o QR sai sozinho, porque com ele a letra ficaria com {mm(m.letraComQr || 0)}.
            Nas etiquetas maiores ele volta. {maior ? <>Para manter o QR, use <button type="button" onClick={() => usarFormato(maior.x.id)} className="font-semibold text-[#2c4a8a] underline decoration-dotted">{maior.x.nome.replace('Etiqueta ', '')}</button>.</> : null}
          </p>
        </div>
      )}
      {!m.qrTirado && zona !== 'boa' && (m.semQr || maior) && (
        <div className="mt-3 rounded-xl border border-[#b86a04]/30 bg-[#b86a04]/10 p-3.5 text-[#1d232b]">
          <div className="flex items-start gap-2.5">
            <span className="material-symbols-outlined mt-0.5 shrink-0 text-lg text-[#b86a04]">lightbulb</span>
            <div className="w-full space-y-2">
              <p className="text-xs leading-relaxed">
                Nesta etiqueta o texto fica pequeno.
                {m.semQr && m.semQr > m.letra ? <> Sem o QR a letra sobe para <strong>{mm(m.semQr)}</strong></> : null}
                {maior ? <>{m.semQr && m.semQr > m.letra ? ', ou use ' : ' Use '}<strong>{maior.x.nome.replace('Etiqueta ', '')}</strong> ({mm(maior.l)})</> : null}.
              </p>
              <div className="flex items-center gap-2 pt-0.5">
                {m.semQr && m.semQr > m.letra && <button type="button" onClick={tirarQr} className="rounded-lg border border-[#d9d3c7] bg-white px-2.5 py-1 text-xs font-semibold text-[#1d232b] shadow-sm transition-colors hover:bg-[#f6f4ea]">Tirar o QR</button>}
                {maior && <button type="button" onClick={() => usarFormato(maior.x.id)} className="rounded-lg border border-[#d9d3c7] bg-white px-2.5 py-1 text-xs font-semibold text-[#2c4a8a] shadow-sm transition-colors hover:bg-[#f6f4ea]">Usar {maior.x.nome.replace('Etiqueta ', '').replace(' mm', '')}</button>}
              </div>
            </div>
          </div>
        </div>
      )}
      {mostra.length > 0 && (
        <div className="mt-5 border-t border-[#d9d3c7]/60 pt-4">
          <h3 className="mb-3 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#1d232b]">
            <span className="material-symbols-outlined text-sm text-[#2c4a8a]">compare</span>Mini-mostruário de escala dinâmica
          </h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {mostra.map((x) => {
              const l = medirEtiqueta(e, x, !!url).letra;
              return (
                <button key={x.id} type="button" onClick={() => usarFormato(x.id)} className="rounded-xl border border-[#d9d3c7] bg-[#fcf9f0] p-3 text-left transition-colors hover:border-[#2c4a8a]/40">
                  <div className="mb-2 flex items-center justify-between text-xs font-semibold">
                    <span className="font-mono text-[#1d232b]">{x.nome.replace('Etiqueta ', '')}</span>
                    <span className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${l >= LEITURA.boa ? 'bg-[#2f7d4f]/10 text-[#2f7d4f]' : 'bg-[#b86a04]/10 text-[#b86a04]'}`}>Letra: {mm(l)}</span>
                  </div>
                  <EtiquetaSvg e={e} f={x} url={url} borda className="h-auto w-full" />
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
