'use client';

// Tela "Catálogo de produtos por função v2" (Stitch, 11/11/2026). Funções com os produtos equivalentes, a
// estimativa das coletas, onde cada produto é usado e as lojas ligadas; ao lado, os associados por loja e as
// pendências do catálogo. Ajustes ao desenho para não inventar dados: sem "comissão média", sem o selo
// "Recomendado" (só existe na proposta) e sem a "varredura geral"; o selo "Econômico" é o menor preço
// estimado da função quando há pelo menos duas estimativas.

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import * as cat from '@/lib/supabase/homelab-catalogo';
import type { Catalogo, UsosCatalogo } from '@/lib/supabase/homelab-catalogo';
import type { Associado, Funcao, Loja, Produto } from '@/types/homelab';
import { PalavraJp } from '@/components/homelab/glossario/Glossario';
import { ModalPreco } from '@/components/homelab/Cadastros';
import { FotoProduto, GavetaProduto, ICONE_MUNDO, MUNDOS, ModalFuncao, NOME_LOJA, fmtDia, reais, resumoEstimativa } from './comum';

export interface ServicosCatalogo {
  carregarCatalogo: () => Promise<Catalogo>;
  carregarUsos: () => Promise<UsosCatalogo>;
  listarAssociados: () => Promise<Associado[]>;
  salvarAssociado: typeof cat.salvarAssociado;
  urlsFotosProdutos: typeof cat.urlsFotosProdutos;
  enviarFotoProduto: typeof cat.enviarFotoProduto;
  removerFotoProduto: typeof cat.removerFotoProduto;
  salvarFuncao?: typeof cat.salvarFuncao;
  salvarProduto?: typeof cat.salvarProduto;
}

type Pendencia = 'foto' | 'codigo' | 'associado' | 'coleta';
const PENDENCIAS: { id: Pendencia; texto: (n: number) => string; acao: string }[] = [
  { id: 'foto', texto: (n) => `${n} ${n === 1 ? 'produto sem foto' : 'produtos sem foto'}`, acao: 'Resolver' },
  { id: 'codigo', texto: (n) => `${n} ${n === 1 ? 'produto sem código para conferir' : 'produtos sem código para conferir'}`, acao: 'Resolver' },
  { id: 'associado', texto: (n) => `${n} ${n === 1 ? 'produto sem link de associado' : 'produtos sem link de associado'}`, acao: 'Resolver' },
  { id: 'coleta', texto: (n) => `${n} ${n === 1 ? 'produto sem coleta de preço nos últimos 90 dias' : 'produtos sem coleta de preço nos últimos 90 dias'}`, acao: 'Coletar' },
];
const LOJAS_ASSOC: Loja[] = ['amazon', 'mercadolivre', 'aliexpress'];

export function CatalogoTela({ servicos = cat }: { servicos?: ServicosCatalogo }) {
  const [dados, setDados] = useState<Catalogo | null>(null);
  const [usos, setUsos] = useState<UsosCatalogo>({ itens: [], propostas: [] });
  const [assoc, setAssoc] = useState<Associado[]>([]);
  const [fotos, setFotos] = useState<Record<string, string>>({});
  const [erro, setErro] = useState<string | null>(null);
  const [busca, setBusca] = useState('');
  const [mundo, setMundo] = useState<string>('todos');
  const [ordem, setOrdem] = useState<'uso' | 'nome' | 'preco'>('uso');
  const [pend, setPend] = useState<Pendencia | null>(null);
  const [abertas, setAbertas] = useState<Record<string, boolean>>({});
  const [modalFuncao, setModalFuncao] = useState<Funcao | null | undefined>(undefined);
  const [gaveta, setGaveta] = useState<{ produto?: Produto; funcao?: string } | null>(null);
  const [coletar, setColetar] = useState<Produto | null>(null);
  const [configurar, setConfigurar] = useState<{ loja: Loja; valor: string } | null>(null);

  const carregar = useCallback(async () => {
    try {
      const [c, u, a] = await Promise.all([servicos.carregarCatalogo(), servicos.carregarUsos(), servicos.listarAssociados()]);
      setDados(c); setUsos(u); setAssoc(a);
      servicos.urlsFotosProdutos(c.produtos.map((p) => p.foto_path || '')).then(setFotos).catch(() => setFotos({}));
    } catch (e) { setErro(e instanceof Error ? e.message : 'Não deu para carregar o catálogo.'); }
  }, [servicos]);
  useEffect(() => { carregar(); }, [carregar]);

  const info = useMemo(() => {
    if (!dados) return null;
    const limite = new Date(Date.now() - 90 * 86400000).toISOString().slice(0, 10);
    const porProduto = new Map(dados.produtos.map((p) => {
      const es = dados.estimativas.filter((e) => e.produto_id === p.id);
      const lojas = dados.lojas.filter((l) => l.produto_id === p.id);
      const projetos = new Set(usos.itens.filter((u) => u.produto_id === p.id).map((u) => u.projeto_id));
      const r = resumoEstimativa(es);
      return [p.id, {
        est: r, lojas, usoProjetos: projetos.size,
        pend: { foto: !p.foto_path, codigo: !p.codigo_conferir, associado: !lojas.some((l) => l.link_associado), coleta: !r || r.ultima < limite } as Record<Pendencia, boolean>,
      }];
    }));
    return { porProduto };
  }, [dados, usos]);

  if (erro) return <p className="py-6 text-sm text-hl-erro">{erro}</p>;
  if (!dados || !info) return <div className="py-10 grid gap-4">{[0, 1, 2].map((i) => <div key={i} className="h-28 rounded-2xl bg-hl-surface-high/60 animate-pulse" />)}</div>;

  const termo = busca.trim().toLowerCase();
  const casa = (p: Produto, f?: Funcao) => !termo || [p.marca, p.modelo, p.codigo_conferir, f?.nome].some((x) => x?.toLowerCase().includes(termo));
  const funcoesVisiveis = dados.funcoes
    .filter((f) => mundo === 'todos' || (mundo === 'sem' ? !f.mundo : f.mundo === mundo))
    .map((f) => ({ f, ps: dados.produtos.filter((p) => p.funcao_id === f.id && casa(p, f) && (!pend || info.porProduto.get(p.id)!.pend[pend])) }))
    .filter(({ f, ps }) => ps.length > 0 || (!pend && (!termo || f.nome.toLowerCase().includes(termo))));
  const usoF = (ps: Produto[]) => ps.reduce((s, p) => s + info.porProduto.get(p.id)!.usoProjetos, 0);
  const precoP = (p: Produto) => info.porProduto.get(p.id)!.est?.media ?? Infinity;
  funcoesVisiveis.sort((a, b) => (ordem === 'nome' ? a.f.nome.localeCompare(b.f.nome, 'pt-BR')
    : ordem === 'uso' ? usoF(b.ps) - usoF(a.ps) || a.f.nome.localeCompare(b.f.nome, 'pt-BR')
      : Math.min(...a.ps.map(precoP), Infinity) - Math.min(...b.ps.map(precoP), Infinity)));
  const ordenaProdutos = (ps: Produto[]) => ps.slice().sort((a, b) => (ordem === 'preco' ? precoP(a) - precoP(b)
    : ordem === 'uso' ? info.porProduto.get(b.id)!.usoProjetos - info.porProduto.get(a.id)!.usoProjetos || `${a.marca} ${a.modelo}`.localeCompare(`${b.marca} ${b.modelo}`, 'pt-BR')
      : `${a.marca} ${a.modelo}`.localeCompare(`${b.marca} ${b.modelo}`, 'pt-BR')));
  const semFuncao = dados.produtos.filter((p) => !p.funcao_id && casa(p) && (!pend || info.porProduto.get(p.id)!.pend[pend]));
  const comAssociado = dados.produtos.filter((p) => !info.porProduto.get(p.id)!.pend.associado).length;
  const contaPend = (k: Pendencia) => dados.produtos.filter((p) => info.porProduto.get(p.id)!.pend[k]).length;
  const totalPend = PENDENCIAS.filter((x) => contaPend(x.id) > 0).length;
  const assocAtivos = assoc.filter((a) => a.ativo && a.identificador).length;
  const mundosUsados = MUNDOS.filter((m) => dados.funcoes.some((f) => f.mundo === m));
  const temSemMundo = dados.funcoes.some((f) => !f.mundo);
  const filtrando = !!termo || !!pend || mundo !== 'todos';

  const linhaProduto = (p: Produto, f: Funcao | undefined, economico: boolean) => {
    const x = info.porProduto.get(p.id)!;
    return (
      <div key={p.id} className="px-5 py-4 flex flex-col md:flex-row gap-4 border-t border-hl-outline-variant/50 first:border-t-0">
        <div className="flex gap-3 flex-1 min-w-0">
          <FotoProduto url={p.foto_path ? fotos[p.foto_path] : undefined} />
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Link href={`/homelab/catalogo/${p.id}`} className="group flex items-baseline gap-1.5 min-w-0">
                <span className="text-[11px] font-mono uppercase text-hl-on-surface-variant">{p.marca}</span>
                <span className="text-sm font-bold text-hl-on-surface group-hover:text-hl-primary group-hover:underline truncate">{p.modelo}</span>
              </Link>
              {economico && <span className="px-1.5 py-0.5 rounded border border-hl-ok/30 bg-hl-ok-container text-hl-ok text-[10px] font-semibold">Econômico</span>}
            </div>
            {p.codigo_conferir ? (
              <div className="inline-flex items-start gap-1.5 rounded-lg border border-hl-shu/30 bg-hl-shu-container/40 px-2 py-1 text-[11px] font-mono text-hl-shu max-w-full">
                <span className="material-symbols-outlined text-sm" aria-hidden>error</span><span className="break-words">Conferir: {p.codigo_conferir}</span>
              </div>
            ) : <div className="text-[11px] font-mono text-hl-atencao">Sem código para conferir</div>}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] font-mono text-hl-on-surface-variant">
              <span>Estimativa: {x.est ? <><strong className="text-hl-on-surface">{reais(x.est.media)}</strong> (média de {x.est.coletas} {x.est.coletas === 1 ? 'coleta' : 'coletas'} · última: {fmtDia(x.est.ultima)})</> : 'R$ — (sem coletas em 90 dias)'}</span>
              <span aria-hidden>·</span>
              <span className={x.usoProjetos ? 'text-hl-primary' : ''}>Usado em {x.usoProjetos} {x.usoProjetos === 1 ? 'projeto' : 'projetos'}</span>
            </div>
          </div>
        </div>
        <div className="md:w-[45%] flex flex-col md:items-end gap-2 shrink-0">
          <span className="text-[10px] font-mono text-hl-on-surface-variant">Lojas associadas:</span>
          <div className="flex flex-wrap md:justify-end gap-1.5">
            {x.lojas.length === 0 && <span className="text-[11px] text-hl-on-surface-variant italic">nenhuma loja ligada</span>}
            {x.lojas.map((l) => (
              <a key={l.id} href={l.link_associado || l.link_pesquisa || undefined} target="_blank" rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-hl-outline-variant bg-hl-card px-2 py-1 text-[11px] text-hl-on-surface hover:border-hl-primary">
                <span className={cn('w-1.5 h-1.5 rounded-full', l.link_associado ? 'bg-hl-ok' : 'bg-hl-on-surface-variant/50')} aria-hidden />
                {l.loja === 'outra' ? l.loja_nome || NOME_LOJA.outra : NOME_LOJA[l.loja]}
                <span className={cn('px-1 rounded text-[9px] font-mono', l.link_associado ? 'bg-hl-ok-container text-hl-ok' : 'bg-hl-surface-high text-hl-on-surface-variant')}>{l.link_associado ? 'Associado' : 'Só pesquisa'}</span>
              </a>
            ))}
          </div>
          <div className="flex items-center gap-3 text-[11px] font-mono">
            <button type="button" onClick={() => setGaveta({ produto: p })} className="inline-flex items-center gap-1 text-hl-primary hover:underline"><span className="material-symbols-outlined text-sm" aria-hidden>edit</span>Editar</button>
            <span className="text-hl-outline-variant" aria-hidden>|</span>
            <button type="button" onClick={() => setColetar(p)} className="inline-flex items-center gap-1 text-hl-primary hover:underline"><span className="material-symbols-outlined text-sm" aria-hidden>sell</span>Registrar preço</button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="py-6 space-y-6">
      {/* cabeçalho */}
      <header className="flex flex-col md:flex-row md:items-start justify-between gap-4 pb-5 border-b border-hl-outline-variant/60">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-3xl font-extrabold tracking-tight text-hl-on-surface">Catálogo <span className="font-serif"><PalavraJp id="mokuroku" /></span></h1>
            <span className="px-1.5 py-0.5 border-2 border-hl-shu text-hl-shu text-[10px] font-mono font-bold rounded -rotate-1">CATÁLOGO V2</span>
            <span className="px-2 py-0.5 rounded bg-hl-surface-high text-hl-on-surface-variant text-[10px] font-mono">MÓDULO HOMELAB</span>
          </div>
          <p className="mt-1.5 text-sm text-hl-on-surface-variant max-w-xl">Funções, produtos e lojas associadas, usados nos seus projetos e nas propostas para clientes.</p>
        </div>
        <div className="flex flex-wrap gap-2.5 shrink-0">
          <button type="button" onClick={() => setModalFuncao(null)} className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-hl-outline-variant bg-hl-card text-sm font-semibold text-hl-primary hover:border-hl-primary">
            <span className="material-symbols-outlined text-lg" aria-hidden>create_new_folder</span>+ Nova função
          </button>
          <button type="button" onClick={() => setGaveta({})} className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-hl-primary text-white text-sm font-semibold shadow-sm hover:bg-hl-primary-hover">
            <span className="material-symbols-outlined text-lg" aria-hidden>add_circle</span>+ Novo produto
          </button>
        </div>
      </header>

      {/* números */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {([
          ['Funções ativas', dados.funcoes.length, dados.funcoes.length === 1 ? 'função mapeada' : 'funções mapeadas', 'folder_open', false],
          ['Inventário de produtos', dados.produtos.length, dados.produtos.length === 1 ? 'produto cadastrado' : 'produtos cadastrados', 'inventory_2', false],
          ['Monetização de projetos', comAssociado, comAssociado === 1 ? 'produto com link de associado' : 'produtos com link de associado', 'link', true],
        ] as const).map(([rot, n, sub, ic, verde]) => (
          <div key={rot} className={cn('rounded-2xl border bg-hl-card p-4 flex items-center justify-between shadow-sm', verde ? 'border-hl-outline-variant border-l-4 border-l-hl-ok' : 'border-hl-outline-variant')}>
            <div>
              <div className="text-[11px] font-mono uppercase tracking-wider text-hl-on-surface-variant">{rot}</div>
              <div className="mt-1 flex items-baseline gap-2"><span className={cn('text-2xl font-bold font-mono', verde ? 'text-hl-ok' : 'text-hl-on-surface')}>{n}</span><span className="text-xs text-hl-on-surface-variant">{sub}</span></div>
            </div>
            <span className={cn('w-9 h-9 rounded-lg border flex items-center justify-center', verde ? 'bg-hl-ok-container/60 border-hl-ok/30 text-hl-ok' : 'bg-hl-surface-low border-hl-outline-variant text-hl-on-surface-variant')}><span className="material-symbols-outlined text-lg" aria-hidden>{ic}</span></span>
          </div>
        ))}
      </section>

      {/* busca e filtros */}
      <section className="space-y-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <label className="flex-1 flex items-center gap-2 rounded-xl border border-hl-outline-variant bg-hl-card px-3.5 h-11 focus-within:border-hl-primary">
            <span className="material-symbols-outlined text-hl-on-surface-variant text-lg" aria-hidden>search</span>
            <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar por função, marca, modelo ou código" aria-label="Buscar no catálogo" className="flex-1 min-w-0 bg-transparent border-0 p-0 text-sm focus:outline-none focus:ring-0" />
            {busca && <button type="button" onClick={() => setBusca('')} aria-label="Limpar busca" className="text-hl-on-surface-variant"><span className="material-symbols-outlined text-base" aria-hidden>close</span></button>}
          </label>
          <label className="flex items-center gap-2 text-[11px] font-mono text-hl-on-surface-variant">ORDENAR:
            <select value={ordem} onChange={(e) => setOrdem(e.target.value as typeof ordem)} className="h-11 rounded-xl border border-hl-outline-variant bg-hl-card px-3 text-xs font-mono text-hl-on-surface">
              <option value="uso">Por uso nos projetos</option><option value="nome">Por nome</option><option value="preco">Por menor estimativa</option>
            </select>
          </label>
        </div>
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filtrar por mundo">
          <span className="text-[11px] font-mono text-hl-on-surface-variant mr-1">MUNDOS:</span>
          {[['todos', 'Todos'], ...mundosUsados.map((m) => [m, m]), ...(temSemMundo ? [['sem', 'Sem mundo']] : [])].map(([v, r]) => (
            <button key={v} type="button" aria-pressed={mundo === v} onClick={() => setMundo(v)}
              className={cn('px-3 py-1 rounded-full text-xs border transition-colors', mundo === v ? 'bg-hl-primary text-white border-hl-primary font-semibold' : 'bg-hl-card text-hl-on-surface border-hl-outline-variant hover:border-hl-primary')}>{r}</button>
          ))}
          {pend && (
            <button type="button" onClick={() => setPend(null)} className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs border border-hl-shu/40 bg-hl-shu-container/50 text-hl-shu font-semibold">
              {PENDENCIAS.find((x) => x.id === pend)!.texto(contaPend(pend))}<span className="material-symbols-outlined text-sm" aria-hidden>close</span>
            </button>
          )}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* funções */}
        <div className="lg:col-span-8 space-y-5">
          {funcoesVisiveis.length === 0 && semFuncao.length === 0 && (
            <p className="rounded-2xl border border-dashed border-hl-outline-variant p-8 text-center text-sm text-hl-on-surface-variant">Nada encontrado com esses filtros.</p>
          )}
          {funcoesVisiveis.map(({ f, ps }, idx) => {
            const aberta = abertas[f.id] ?? (filtrando || idx < 2);
            const ests = ps.map((p) => info.porProduto.get(p.id)!.est).filter(Boolean) as NonNullable<ReturnType<typeof resumoEstimativa>>[];
            const faixa = ests.length ? { media: Math.round((ests.reduce((s, e) => s + e.media, 0) / ests.length) * 100) / 100, min: Math.min(...ests.map((e) => e.minimo)), max: Math.max(...ests.map((e) => e.maximo)) } : null;
            const maisBarato = ests.length >= 2 ? ps.reduce((m, p) => (precoP(p) < precoP(m) ? p : m), ps[0]).id : null;
            return (
              <section key={f.id} className="rounded-[20px] border border-hl-outline-variant bg-hl-card shadow-sm overflow-hidden">
                <div className="flex items-center gap-3 px-5 py-4 bg-hl-surface-low/60">
                  <span className="w-10 h-10 rounded-xl border border-hl-outline-variant bg-hl-card flex items-center justify-center text-hl-primary shrink-0"><span className="material-symbols-outlined" aria-hidden>{ICONE_MUNDO[f.mundo || ''] || 'category'}</span></span>
                  <button type="button" onClick={() => setAbertas({ ...abertas, [f.id]: !aberta })} aria-expanded={aberta} className="flex-1 min-w-0 text-left">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-bold text-hl-on-surface">{f.nome}</h2>
                      {f.mundo && <span className="px-2 py-0.5 rounded-full border border-hl-primary/20 bg-hl-primary-container/40 text-hl-on-primary-container text-[11px]">{f.mundo}</span>}
                      <span className="px-2 py-0.5 rounded bg-hl-surface-high text-hl-on-surface-variant text-[11px] font-mono">{ps.length} {ps.length === 1 ? 'produto' : 'produtos'}</span>
                    </div>
                    <p className="text-[11px] font-mono text-hl-on-surface-variant mt-0.5 truncate">
                      {aberta ? <>Estimativa {faixa ? `${reais(faixa.media)} (média das coletas · ${reais(faixa.min)}–${reais(faixa.max)})` : 'R$ — (sem coletas)'}</>
                        : <>Resumo: {ps.map((p) => `${p.marca} ${p.modelo}`).slice(0, 3).join(' e ')}{ps.length > 3 ? ` +${ps.length - 3}` : ''} · Estimativa {faixa ? reais(faixa.media) : 'R$ —'}</>}
                    </p>
                  </button>
                  <button type="button" onClick={() => setModalFuncao(f)} aria-label={`Editar função ${f.nome}`} className="hidden sm:grid w-8 h-8 place-items-center rounded-lg text-hl-on-surface-variant hover:bg-hl-surface-high hover:text-hl-primary"><span className="material-symbols-outlined text-base" aria-hidden>edit</span></button>
                  <button type="button" onClick={() => setGaveta({ funcao: f.id })} className="hidden sm:inline-flex items-center gap-1 text-xs text-hl-primary hover:underline whitespace-nowrap">+ Adicionar à função</button>
                  <button type="button" onClick={() => setAbertas({ ...abertas, [f.id]: !aberta })} aria-label={aberta ? 'Recolher' : 'Expandir'} className="w-8 h-8 grid place-items-center rounded-lg text-hl-on-surface-variant hover:bg-hl-surface-high">
                    <span className="material-symbols-outlined" aria-hidden>{aberta ? 'expand_less' : 'expand_more'}</span>
                  </button>
                </div>
                {aberta && (ps.length ? <div>{ordenaProdutos(ps).map((p) => linhaProduto(p, f, p.id === maisBarato))}</div>
                  : <p className="px-5 py-4 text-xs text-hl-on-surface-variant border-t border-hl-outline-variant/50">Nenhum produto nesta função ainda. <button type="button" onClick={() => setGaveta({ funcao: f.id })} className="text-hl-primary hover:underline">Adicionar o primeiro</button></p>)}
              </section>
            );
          })}
          {semFuncao.length > 0 && (
            <section className="rounded-[20px] border border-dashed border-hl-outline-variant bg-hl-card">
              <div className="px-5 py-4 text-sm font-bold text-hl-on-surface">Sem função <span className="text-xs font-normal text-hl-on-surface-variant">({semFuncao.length})</span></div>
              {ordenaProdutos(semFuncao).map((p) => linhaProduto(p, undefined, false))}
            </section>
          )}
        </div>

        {/* lateral */}
        <aside className="lg:col-span-4 space-y-5">
          <section className="rounded-[20px] border border-hl-outline-variant bg-hl-card p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-bold text-hl-on-surface"><span className="material-symbols-outlined text-hl-primary text-lg" aria-hidden>storefront</span>Lojas associadas</h2>
              <span className="px-2 py-0.5 rounded border border-hl-ok/30 bg-hl-ok-container text-hl-ok text-[10px] font-mono">{assocAtivos} {assocAtivos === 1 ? 'ativa' : 'ativas'}</span>
            </div>
            <p className="text-xs text-hl-on-surface-variant">O link de associado gera receita nas propostas de clientes sem alterar o preço de compra.</p>
            <ul className="space-y-2.5">
              {LOJAS_ASSOC.map((l) => {
                const a = assoc.find((x) => x.loja === l);
                const ok = !!a?.identificador && a.ativo;
                const editando = configurar?.loja === l;
                return (
                  <li key={l} className="rounded-xl border border-hl-outline-variant/70 bg-hl-surface-low/60 p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-hl-on-surface">{NOME_LOJA[l]}</span>
                      <div className="flex items-center gap-2">
                        <span className={cn('px-1.5 py-0.5 rounded text-[10px] font-mono', ok ? 'bg-hl-ok-container text-hl-ok' : a?.identificador ? 'bg-hl-atencao-container text-hl-atencao' : 'bg-hl-surface-high text-hl-on-surface-variant')}>
                          {ok ? 'Configurado' : a?.identificador ? 'Pausado' : 'Não configurado'}
                        </span>
                        <button type="button" onClick={() => setConfigurar(editando ? null : { loja: l, valor: a?.identificador ?? '' })} className="text-[11px] text-hl-primary hover:underline">Configurar</button>
                      </div>
                    </div>
                    {a?.identificador && !editando && <p className="text-[11px] font-mono text-hl-on-surface-variant truncate">ID: {a.identificador}</p>}
                    {editando && (
                      <form className="flex gap-2" onSubmit={async (e) => {
                        e.preventDefault();
                        try { await servicos.salvarAssociado(l, configurar.valor, true); setConfigurar(null); await carregar(); } catch (x) { setErro(x instanceof Error ? x.message : 'Não deu para salvar.'); }
                      }}>
                        <input autoFocus value={configurar.valor} onChange={(e) => setConfigurar({ loja: l, valor: e.target.value })} placeholder="ID de associado" aria-label={`ID de associado ${NOME_LOJA[l]}`}
                          className="flex-1 min-w-0 h-8 rounded-lg border border-hl-outline-variant bg-white px-2 text-xs font-mono focus:outline-none focus:border-hl-primary" />
                        <button type="submit" disabled={!configurar.valor.trim()} className="px-3 h-8 rounded-lg bg-hl-primary text-white text-xs font-semibold disabled:opacity-50">Salvar</button>
                      </form>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="rounded-[20px] border border-hl-outline-variant bg-hl-card p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-bold text-hl-on-surface"><span className="material-symbols-outlined text-hl-atencao text-lg" aria-hidden>warning</span>Pendências do catálogo</h2>
              <span className="w-6 h-6 rounded-full bg-hl-shu-container text-hl-shu text-xs font-bold grid place-items-center">{totalPend}</span>
            </div>
            {totalPend === 0 ? <p className="text-xs text-hl-ok">Nenhuma pendência.</p> : (
              <ul className="space-y-2">
                {PENDENCIAS.filter((x) => contaPend(x.id) > 0).map((x) => (
                  <li key={x.id} className="flex items-center justify-between gap-2 text-xs">
                    <span className="flex items-start gap-2 text-hl-on-surface"><span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-hl-shu shrink-0" aria-hidden />{x.texto(contaPend(x.id))}</span>
                    <button type="button" onClick={() => { setPend(pend === x.id ? null : x.id); setMundo('todos'); }} aria-pressed={pend === x.id}
                      className="shrink-0 inline-flex items-center text-[11px] font-mono text-hl-primary hover:underline">{pend === x.id ? 'Ver todos' : x.acao}<span className="material-symbols-outlined text-sm" aria-hidden>chevron_right</span></button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-[20px] border border-dashed border-hl-shu/40 bg-hl-shu-container/20 p-5 space-y-2">
            <div className="flex items-center gap-2 text-[11px] font-mono font-bold text-hl-shu"><span className="material-symbols-outlined text-base" aria-hidden>bookmark</span>CRITÉRIO DE QUALIDADE HOMELAB</div>
            <p className="font-serif italic text-xs text-hl-on-surface-variant leading-relaxed">“Cadastre o código exato do fabricante em ‘Conferir’ para não comprar uma versão diferente: outra tensão, sem Wi-Fi, sem suporte a VLAN.”</p>
          </section>
        </aside>
      </div>

      {gaveta && (
        <GavetaProduto produto={gaveta.produto} funcoes={dados.funcoes} funcaoInicial={gaveta.funcao} salvar={servicos.salvarProduto}
          fotoUrl={gaveta.produto?.foto_path ? fotos[gaveta.produto.foto_path] : undefined}
          onNovaFuncao={() => setModalFuncao(null)}
          onFoto={gaveta.produto ? async (arq) => {
            const p = gaveta.produto!;
            if (arq) { const caminho = await servicos.enviarFotoProduto(p, arq); setGaveta({ produto: { ...p, foto_path: caminho } }); }
            else { await servicos.removerFotoProduto(p); setGaveta({ produto: { ...p, foto_path: null } }); }
            await carregar();
          } : undefined}
          onFim={async (id) => { setGaveta(null); if (id) await carregar(); }} />
      )}
      {modalFuncao !== undefined && (
        <ModalFuncao funcao={modalFuncao ?? undefined} salvar={servicos.salvarFuncao} onFim={async (id) => { setModalFuncao(undefined); if (id) await carregar(); }} />
      )}
      {coletar && (
        <ModalPreco projetoId="" itens={[]} compradosIds={new Set()} produtoInicial={coletar} onFim={async (salvou) => { setColetar(null); if (salvou) await carregar(); }} />
      )}
    </div>
  );
}
