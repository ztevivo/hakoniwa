'use client';

// Tela "Projeto de cliente · Proposta técnica (visão do prestador)" (Stitch, 11/11/2026). O prestador monta a
// proposta: dados do cliente, necessidades por mundo com o produto recomendado e o econômico do catálogo,
// mão de obra, situação da proposta, códigos de rastreio por loja e o link público. Ajustes ao desenho para
// não inventar dados: sem código "PRJ-…", sem "por Eng. Técnico", sem "versão homologada" e sem selo
// "Exemplo"; a lista de lojas "coletadas" vem das estimativas reais.

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import * as cat from '@/lib/supabase/homelab-catalogo';
import type { Catalogo } from '@/lib/supabase/homelab-catalogo';
import type { EstimativaProduto, Loja, MaoObra, Necessidade, Produto, Projeto, StatusProposta } from '@/types/homelab';
import { ICONE_MUNDO, MUNDOS, NOME_LOJA, fmtDia, reais, resumoEstimativa } from '@/components/homelab/catalogo/comum';
import { ModalMaoObra, ModalNecessidade } from './modais';
import { PalavraJp } from '@/components/homelab/glossario/Glossario';

export interface ServicosProposta {
  carregarCatalogo: () => Promise<Catalogo>;
  listarNecessidades: typeof cat.listarNecessidades;
  salvarNecessidade: typeof cat.salvarNecessidade;
  apagarNecessidade: typeof cat.apagarNecessidade;
  marcarNecessidadeComprada: typeof cat.marcarNecessidadeComprada;
  listarMaoObra: typeof cat.listarMaoObra;
  salvarMaoObra: typeof cat.salvarMaoObra;
  apagarMaoObra: typeof cat.apagarMaoObra;
  gerarLinkProposta: typeof cat.gerarLinkProposta;
  definirStatusProposta: typeof cat.definirStatusProposta;
  definirRastreio: typeof cat.definirRastreio;
  salvarDadosCliente: typeof cat.salvarDadosCliente;
}

const STATUS: [StatusProposta, string, string][] = [['rascunho', 'Rascunho', '草'], ['enviado', 'Enviado', '送'], ['aprovado', 'Aprovado', '承'], ['em_compra', 'Em compra', '購'], ['concluido', 'Concluído', '済']];
const LOJAS_R: Loja[] = ['amazon', 'mercadolivre', 'aliexpress'];
const KANJI_MUNDO: Record<string, string> = { Rede: '通信・網', 'Automação': '自動化', Servidores: '計算', Armazenamento: '保存', Energia: '電源', IA: '知能', Jogos: '遊戯', Rack: '架台' };
const urlPublica = (token: string) => `${typeof window !== 'undefined' ? window.location.origin : ''}/p/proposta/${token}`;

function nomesLojas(es: EstimativaProduto[]) {
  const n = Array.from(new Set(es.map((e) => (e.loja === 'mercadolivre' ? 'ML' : e.loja === 'outra' ? 'outras lojas' : NOME_LOJA[e.loja]))));
  return n.length ? n.join(' & ') : null;
}

export function PropostaTela({ projeto, onMudou, servicos = cat }: { projeto: Projeto; onMudou: () => Promise<void>; servicos?: ServicosProposta }) {
  const [c, setC] = useState<Catalogo | null>(null);
  const [nec, setNec] = useState<Necessidade[]>([]);
  const [mo, setMo] = useState<MaoObra[]>([]);
  const [erro, setErro] = useState<string | null>(null);
  const [aba, setAba] = useState<1 | 2 | 3 | 4>(2);
  const [modalN, setModalN] = useState<Necessidade | null | undefined>(undefined);
  const [modalM, setModalM] = useState<MaoObra | null | undefined>(undefined);
  const [menu, setMenu] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [rastreio, setRastreio] = useState<Partial<Record<Loja, string>>>((projeto.rastreio as Partial<Record<Loja, string>>) || {});
  const [token, setToken] = useState(projeto.proposta_token ?? null);
  const [status, setStatus] = useState<StatusProposta>(projeto.proposta_status ?? 'rascunho');

  const carregar = useCallback(async () => {
    try {
      const [cc, n, m] = await Promise.all([servicos.carregarCatalogo(), servicos.listarNecessidades(projeto.id), servicos.listarMaoObra(projeto.id)]);
      setC(cc); setNec(n); setMo(m);
    } catch (e) { setErro(e instanceof Error ? e.message : 'Não deu para carregar a proposta.'); }
  }, [projeto.id, servicos]);
  useEffect(() => { carregar(); }, [carregar]);
  useEffect(() => { if (!aviso) return; const t = setTimeout(() => setAviso(null), 3500); return () => clearTimeout(t); }, [aviso]);

  const totais = useMemo(() => c && {
    rec: cat.totaisProposta(nec, c.estimativas, mo, 'melhor', 'recomendado'),
    eco: cat.totaisProposta(nec, c.estimativas, mo, 'melhor', 'economico'),
    lojas: (['amazon', 'mercadolivre', 'aliexpress', 'outra'] as Loja[]).map((l) => {
      const t = cat.totaisProposta(nec, c.estimativas, [], l, 'recomendado');
      return { loja: l, disponiveis: nec.length - t.semPreco, total: t.equipamentos };
    }),
  }, [c, nec, mo]);

  if (erro) return <p className="py-6 text-sm text-hl-erro">{erro}</p>;
  if (!c || !totais) return <div className="py-10 grid gap-4">{[0, 1, 2].map((i) => <div key={i} className="h-32 rounded-2xl bg-hl-surface-high/60 animate-pulse" />)}</div>;

  const produto = (id: string | null) => (id ? c.produtos.find((p) => p.id === id) : undefined);
  const estDe = (id: string | null) => (id ? c.estimativas.filter((e) => e.produto_id === id) : []);
  const funcao = (id: string | null) => (id ? c.funcoes.find((f) => f.id === id) : undefined);
  const grupos = new Map<string, Necessidade[]>();
  for (const n of nec) { const k = n.mundo || funcao(n.funcao_id)?.mundo || 'Outros'; grupos.set(k, [...(grupos.get(k) || []), n]); }
  const comodos = projeto.comodos || [];
  const rastreiosAtivos = LOJAS_R.filter((l) => rastreio[l]?.trim()).length;
  const completas = totais.lojas.filter((l) => nec.length > 0 && l.disponiveis === nec.length);
  const economia = completas.length ? Math.min(...completas.map((l) => l.total)) - totais.rec.equipamentos : null;

  const garantirToken = async () => { if (token) return token; const t = await servicos.gerarLinkProposta(projeto.id); setToken(t); await onMudou(); return t; };
  const copiarLink = async () => {
    try { const t = await garantirToken(); await navigator.clipboard.writeText(urlPublica(t)); setAviso('Link do cliente copiado.'); }
    catch (e) { setAviso(e instanceof Error ? e.message : 'Não deu para copiar o link.'); }
  };
  const abrir = async (imprimir?: boolean) => {
    const janela = window.open('about:blank', '_blank');
    try { const t = await garantirToken(); if (janela) janela.location.href = urlPublica(t) + (imprimir ? '?imprimir=1' : ''); }
    catch (e) { janela?.close(); setAviso(e instanceof Error ? e.message : 'Não deu para abrir a proposta.'); }
  };
  const mudarStatus = async (s: StatusProposta) => {
    const antes = status; setStatus(s);
    try { await servicos.definirStatusProposta(projeto.id, s); await onMudou(); } catch (e) { setStatus(antes); setAviso(e instanceof Error ? e.message : 'Não deu para mudar a situação.'); }
  };

  const caixaProduto = (tipo: 'rec' | 'eco', p: Produto | undefined, es: EstimativaProduto[], qtd: number) => {
    const r = resumoEstimativa(es);
    const melhor = es.length ? Math.min(...es.map((e) => e.media)) : null;
    return (
      <div className={cn('rounded-xl border p-3 space-y-1 min-w-0', tipo === 'rec' ? 'border-hl-primary/25 bg-hl-primary-container/15' : 'border-hl-outline-variant bg-hl-surface-low/60')}>
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <span className={cn('inline-flex items-center gap-1 font-semibold', tipo === 'rec' ? 'text-hl-primary' : 'text-hl-on-surface-variant')}>
            <span className="material-symbols-outlined text-sm" aria-hidden>{tipo === 'rec' ? 'star' : 'savings'}</span>{tipo === 'rec' ? 'Recomendado' : 'Econômico'}
          </span>
          <span className="font-mono text-hl-on-surface-variant">{qtd > 1 ? 'Unit.' : 'Estimativa'}: <strong className="text-hl-on-surface">{reais(melhor)}</strong></span>
        </div>
        {p ? <Link href={`/homelab/catalogo/${p.id}`} className="block text-xs font-semibold text-hl-on-surface hover:text-hl-primary truncate">{p.marca} {p.modelo}</Link>
          : <span className="block text-xs text-hl-on-surface-variant italic">{tipo === 'eco' ? 'Mesmo do recomendado' : 'Sem produto escolhido'}</span>}
        {p && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[10px] font-mono">
            {nomesLojas(es) ? <span className="text-hl-ok">✓ Coletado {nomesLojas(es)}</span> : <span className="text-hl-atencao">Sem coleta em 90 dias</span>}
            {r && <span className="text-hl-on-surface-variant">{r.minimo !== r.maximo ? `Faixa: ${reais(r.minimo)} ~ ${reais(r.maximo)}` : `Coleta: ${fmtDia(r.ultima)}`}</span>}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="py-6 space-y-6">
      {aviso && <div role="status" className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 rounded-xl bg-hl-on-surface text-white text-xs px-4 py-2 shadow-lg">{aviso}</div>}

      {/* topo */}
      <header className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-hl-on-surface-variant">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-hl-primary">Módulo Homelab</span><span>//</span><span>Projetos de clientes</span><span>//</span>
            <span className="rounded border border-hl-outline-variant bg-hl-surface-high px-1.5 py-0.5">{projeto.nome}</span>
          </div>
          <span className="inline-flex items-center gap-1.5">Visão do prestador · edição interna</span>
        </div>
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-2 min-w-0">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-hl-on-surface flex flex-wrap items-center gap-2">
              Projeto de cliente · Proposta técnica <span className="text-sm font-normal border border-hl-outline-variant rounded px-1.5 text-hl-on-surface-variant"><PalavraJp id="anken" /></span>
            </h1>
            {projeto.tipo !== 'cliente' && <p className="text-xs text-hl-atencao">Este projeto está marcado como próprio. A proposta funciona do mesmo jeito; para clientes, troque o tipo no seletor de projeto.</p>}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-hl-on-surface-variant">
              <span>Cliente: <span className="rounded bg-hl-surface-high px-1.5 py-0.5 text-hl-on-surface font-medium">{projeto.cliente_nome || 'sem nome'}</span></span>
              <span className="flex flex-wrap items-center gap-1.5">Mundos ativos:
                {(projeto.mundos || []).length === 0 ? <span className="italic">nenhum</span> : (projeto.mundos || []).map((m) => (
                  <span key={m} className="inline-flex items-center gap-1 rounded-full border border-hl-primary/20 bg-hl-primary-container/30 px-2 py-0.5 text-hl-on-primary-container"><span className="material-symbols-outlined text-xs" aria-hidden>{ICONE_MUNDO[m] || 'category'}</span>{m}</span>
                ))}
              </span>
            </div>
            {projeto.objetivo && <p className="text-xs text-hl-on-surface-variant">Objetivo: <em className="font-serif text-hl-on-surface">“{projeto.objetivo}”</em></p>}
            <p className="text-xs text-hl-on-surface-variant">Cômodos mapeados: {comodos.length ? comodos.join(', ') : <button type="button" onClick={() => setAba(1)} className="text-hl-primary hover:underline">definir</button>}</p>
          </div>
          <div className="space-y-1.5 lg:text-right">
            <div className="inline-flex flex-wrap gap-1 rounded-xl border border-hl-outline-variant bg-hl-surface-low p-1" role="radiogroup" aria-label="Situação da proposta">
              {STATUS.map(([s, r, k]) => (
                <button key={s} type="button" role="radio" aria-checked={status === s} onClick={() => mudarStatus(s)}
                  className={cn('px-2.5 py-1 rounded-lg text-[11px] transition-colors', status === s ? 'bg-hl-card text-hl-shu font-semibold shadow-sm' : 'text-hl-on-surface-variant hover:text-hl-on-surface')}>
                  {status === s && <span className="mr-1" aria-hidden>●</span>}{r}{status === s && <span className="ml-1" aria-hidden>{k}</span>}
                </button>
              ))}
            </div>
            <p className="text-[10px] font-mono text-hl-on-surface-variant">Última edição: {fmtDia(projeto.updated_at)}, {new Date(projeto.updated_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</p>
          </div>
        </div>

        {/* ações */}
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => abrir()} className="inline-flex items-center gap-1.5 rounded-xl border border-hl-primary/30 bg-hl-card px-3 py-1.5 text-xs font-medium text-hl-primary hover:border-hl-primary"><span className="material-symbols-outlined text-base" aria-hidden>visibility</span>Pré-visualizar como cliente</button>
          <button type="button" onClick={() => abrir(true)} className="inline-flex items-center gap-1.5 rounded-xl border border-hl-outline-variant bg-hl-card px-3 py-1.5 text-xs font-medium text-hl-on-surface hover:border-hl-primary"><span className="material-symbols-outlined text-base" aria-hidden>picture_as_pdf</span>Gerar PDF da proposta</button>
          <button type="button" onClick={copiarLink} className="inline-flex items-center gap-1.5 rounded-xl border border-hl-outline-variant bg-hl-card px-3 py-1.5 text-xs font-medium text-hl-on-surface hover:border-hl-primary"><span className="material-symbols-outlined text-base" aria-hidden>link</span>Copiar link do cliente (com rastreio)</button>
          <span className={cn('ml-auto inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px]', rastreiosAtivos ? 'border-hl-ok/30 bg-hl-ok-container text-hl-ok' : 'border-hl-outline-variant bg-hl-surface-high text-hl-on-surface-variant')}>
            <span className="material-symbols-outlined text-sm" aria-hidden>{rastreiosAtivos ? 'check_circle' : 'info'}</span>Rastreio em {rastreiosAtivos} de {LOJAS_R.length} lojas
          </span>
        </div>

        {/* rastreio */}
        <section className="rounded-2xl border border-hl-outline-variant bg-hl-card p-4 shadow-sm space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-hl-on-surface"><span className="material-symbols-outlined text-base text-hl-primary" aria-hidden>loyalty</span>IDs de rastreamento deste cliente nas lojas parceiras</h2>
            <span className="text-[11px] text-hl-on-surface-variant">Os botões de compra do link público usam estes códigos.</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {LOJAS_R.map((l) => {
              const v = rastreio[l] ?? '';
              const salvo = ((projeto.rastreio as Record<string, string> | null) || {})[l] ?? '';
              return (
                <form key={l} className="rounded-xl border border-hl-outline-variant/70 bg-hl-surface-low/50 p-3 space-y-1.5" onSubmit={async (e) => {
                  e.preventDefault();
                  try { await servicos.definirRastreio(projeto.id, { ...rastreio, [l]: v.trim() }); await onMudou(); setAviso(`Rastreio ${NOME_LOJA[l]} salvo.`); }
                  catch (x) { setAviso(x instanceof Error ? x.message : 'Não deu para salvar.'); }
                }}>
                  <div className="flex items-center justify-between">
                    <label htmlFor={`rt-${l}`} className="text-[10px] font-mono uppercase text-hl-on-surface-variant">{l === 'amazon' ? 'Amazon Associates ID' : l === 'mercadolivre' ? 'Mercado Livre tag' : 'AliExpress portals'}</label>
                    <span className={cn('px-1.5 py-0.5 rounded text-[10px] font-mono', salvo ? 'bg-hl-ok-container text-hl-ok' : 'bg-hl-shu-container/60 text-hl-shu')}>{salvo ? 'Ativo' : 'Pendente'}</span>
                  </div>
                  <div className="flex gap-1.5">
                    <input id={`rt-${l}`} value={v} onChange={(e) => setRastreio({ ...rastreio, [l]: e.target.value })} placeholder="a confirmar"
                      className="flex-1 min-w-0 h-8 rounded-lg border border-hl-outline-variant bg-white px-2 text-xs font-mono focus:outline-none focus:border-hl-primary" />
                    {v !== salvo && <button type="submit" className="px-2.5 h-8 rounded-lg bg-hl-primary text-white text-[11px] font-semibold">Salvar</button>}
                  </div>
                </form>
              );
            })}
          </div>
        </section>
      </header>

      {/* abas */}
      <nav className="flex flex-wrap gap-1 border-b border-hl-outline-variant" role="tablist" aria-label="Partes da proposta">
        {([[1, 'Estrutura & premissas', null], [2, 'Equipamentos & insumos', nec.length], [3, 'Mão de obra & serviços', mo.length], [4, 'Resumo & proposta final', null]] as const).map(([n, r, cont]) => (
          <button key={n} type="button" role="tab" aria-selected={aba === n} onClick={() => setAba(n)}
            className={cn('-mb-px inline-flex items-center gap-1.5 rounded-t-xl border px-3.5 py-2 text-xs transition-colors', aba === n ? 'border-hl-outline-variant border-b-hl-surface bg-hl-surface text-hl-primary font-semibold' : 'border-transparent bg-hl-surface-high/50 text-hl-on-surface-variant hover:text-hl-on-surface')}>
            {n}. {r}{cont != null && cont > 0 && <span className="rounded-full bg-hl-primary px-1.5 text-[10px] text-white">{cont}</span>}
          </button>
        ))}
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-6">
          {aba === 1 && <Estrutura projeto={projeto} salvar={async (d) => { await servicos.salvarDadosCliente(projeto.id, d); await onMudou(); setAviso('Dados do cliente salvos.'); }} />}

          {aba === 2 && (
            <section className="rounded-[20px] border border-hl-outline-variant bg-hl-card p-5 shadow-sm space-y-5">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <div className="text-[11px] font-mono uppercase text-hl-primary">Catálogo técnico <span className="normal-case text-hl-on-surface-variant">· estimativas de compra com 2 caminhos</span></div>
                  <h2 className="text-lg font-bold text-hl-on-surface">Especificação de equipamentos</h2>
                </div>
                <button type="button" onClick={() => setModalN(null)} className="inline-flex items-center gap-1.5 rounded-xl bg-hl-primary px-3.5 py-2 text-xs font-semibold text-white hover:bg-hl-primary-hover"><span className="material-symbols-outlined text-base" aria-hidden>add_circle</span>+ Adicionar necessidade</button>
              </div>
              {nec.length === 0 && <p className="rounded-xl border border-dashed border-hl-outline-variant p-6 text-center text-xs text-hl-on-surface-variant">Nenhuma necessidade ainda. Adicione a primeira ou importe pelo bloco “Proposta de cliente” em Importar.</p>}
              {Array.from(grupos.entries()).map(([mundo, ns]) => {
                const cs = Array.from(new Set(ns.map((n) => n.comodo).filter(Boolean)));
                return (
                  <div key={mundo} className="space-y-3">
                    <div className="flex items-center justify-between rounded-xl bg-hl-surface-low px-3 py-2 text-xs">
                      <span className="flex flex-wrap items-center gap-2 font-semibold text-hl-on-surface"><span className="w-2 h-2 rounded-full bg-hl-primary" aria-hidden />Mundo {mundo}{cs.length ? ` · ${cs.join(' & ')}` : ''}
                        <span className="font-mono font-normal text-hl-on-surface-variant">({ns.length} {ns.length === 1 ? 'função definida' : 'funções definidas'})</span></span>
                      <span className="text-[10px] text-hl-on-surface-variant" aria-hidden>{KANJI_MUNDO[mundo] ?? ''}</span>
                    </div>
                    {ns.map((n) => {
                      const f = funcao(n.funcao_id);
                      const pr = produto(n.produto_recomendado_id), pe = produto(n.produto_economico_id);
                      const er = estDe(n.produto_recomendado_id), ee = n.produto_economico_id ? estDe(n.produto_economico_id) : er;
                      const mr = er.length ? Math.min(...er.map((e) => e.media)) : null, me = ee.length ? Math.min(...ee.map((e) => e.media)) : null;
                      return (
                        <article key={n.id} className={cn('rounded-2xl border border-hl-outline-variant p-4 space-y-3', n.comprado && 'opacity-70')}>
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                {f && <span className="rounded bg-hl-primary-container/50 px-1.5 py-0.5 text-[9px] font-mono font-bold uppercase text-hl-on-primary-container">Função catálogo</span>}
                                <h3 className="text-sm font-bold text-hl-on-surface">{f?.nome ?? n.descricao ?? 'Necessidade'}</h3>
                                {n.comprado && <span className="rounded bg-hl-ok-container px-1.5 py-0.5 text-[10px] text-hl-ok">Comprado{n.comprado_em ? ` em ${fmtDia(n.comprado_em)}` : ''}</span>}
                              </div>
                              <p className="text-[11px] text-hl-on-surface-variant">Qtd: <strong className="text-hl-on-surface">{n.qtd} {f?.unidade ?? 'un'}</strong> · Cômodo: <strong className="text-hl-on-surface">{n.comodo || '—'}</strong>{n.obs ? ` · ${n.obs}` : ''}</p>
                            </div>
                            <div className="relative">
                              <button type="button" aria-label="Mais ações" aria-expanded={menu === n.id} onClick={() => setMenu(menu === n.id ? null : n.id)} className="w-7 h-7 grid place-items-center rounded-lg text-hl-on-surface-variant hover:bg-hl-surface-high"><span className="material-symbols-outlined text-base" aria-hidden>more_horiz</span></button>
                              {menu === n.id && (
                                <div className="absolute right-0 top-8 z-20 w-48 rounded-xl border border-hl-outline-variant bg-hl-card p-1 shadow-lg text-xs">
                                  <button type="button" onClick={() => { setMenu(null); setModalN(n); }} className="w-full text-left px-3 py-1.5 rounded-lg hover:bg-hl-surface-low">Editar</button>
                                  <button type="button" onClick={async () => { setMenu(null); await servicos.marcarNecessidadeComprada(n.id, !n.comprado); await carregar(); }} className="w-full text-left px-3 py-1.5 rounded-lg hover:bg-hl-surface-low">{n.comprado ? 'Desmarcar comprado' : 'Marcar como comprado'}</button>
                                  <button type="button" onClick={async () => { setMenu(null); if (window.confirm('Tirar esta necessidade da proposta?')) { await servicos.apagarNecessidade(n.id); await carregar(); } }} className="w-full text-left px-3 py-1.5 rounded-lg text-hl-erro hover:bg-hl-erro-container/40">Tirar da proposta</button>
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {caixaProduto('rec', pr, er, n.qtd)}
                            {caixaProduto('eco', pe, ee, n.qtd)}
                          </div>
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                            <span className="font-mono text-hl-on-surface-variant">{n.qtd > 1 ? `Total ${n.qtd} ${f?.unidade ?? 'un'}` : 'Total linha'}: Rec: <strong className="text-hl-on-surface">{reais(mr != null ? mr * n.qtd : null)}</strong> / Eco: <strong className="text-hl-on-surface">{reais(me != null ? me * n.qtd : null)}</strong></span>
                            <span className="flex items-center gap-2">
                              <button type="button" onClick={() => setModalN(n)} className="text-hl-primary hover:underline">Trocar produto</button>
                              {pr && <><span aria-hidden>·</span><Link href={`/homelab/catalogo/${pr.id}`} className="text-hl-on-surface-variant hover:text-hl-primary hover:underline">Ver alternativas da função</Link></>}
                            </span>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                );
              })}
            </section>
          )}

          {(aba === 2 || aba === 3) && (
            <section className="rounded-[20px] border border-hl-outline-variant bg-hl-card p-5 shadow-sm space-y-4">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <div className="text-[11px] font-mono uppercase text-hl-shu">Serviços profissionais <span className="normal-case text-hl-on-surface-variant">· engenharia de campo & instalação</span></div>
                  <h2 className="text-lg font-bold text-hl-on-surface">Mão de obra e comissionamento</h2>
                </div>
                <button type="button" onClick={() => setModalM(null)} className="inline-flex items-center gap-1.5 rounded-xl border border-hl-outline-variant px-3 py-1.5 text-xs font-semibold text-hl-on-surface hover:border-hl-primary"><span className="material-symbols-outlined text-base" aria-hidden>add</span>+ Adicionar serviço de mão de obra</button>
              </div>
              {mo.length === 0 ? <p className="text-xs text-hl-on-surface-variant">Nenhum serviço cadastrado.</p> : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead><tr className="text-[10px] font-mono uppercase tracking-wider text-hl-on-surface-variant border-b border-hl-outline-variant"><th scope="col" className="text-left py-2 pr-3">Etapa & descrição detalhada</th><th scope="col" className="text-left py-2 px-3 w-44">Forma de cobrança</th><th scope="col" className="text-right py-2 pl-3 w-28">Total</th></tr></thead>
                    <tbody>
                      {mo.map((m) => (
                        <tr key={m.id} className="border-b border-hl-outline-variant/50 align-top">
                          <td className="py-3 pr-3">
                            <button type="button" onClick={() => setModalM(m)} className="text-left font-semibold text-hl-on-surface hover:text-hl-primary">{m.servico}</button>
                            {m.descricao && <p className="text-hl-on-surface-variant mt-0.5">{m.descricao}</p>}
                            {m.entrega && <p className="text-[11px] text-hl-on-surface-variant mt-0.5">Entrega: {m.entrega}</p>}
                          </td>
                          <td className="py-3 px-3"><span className="whitespace-nowrap rounded bg-hl-surface-high px-1.5 py-0.5 font-mono text-[10px] text-hl-on-surface-variant">{m.cobranca === 'horas' ? `${String(m.horas ?? 0).replace('.', ',')}h × ${reais(m.valor_hora)}/h` : 'Valor fechado'}</span></td>
                          <td className="py-3 pl-3 text-right font-mono font-semibold">{reais(cat.totalMaoObra(m))}</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot><tr><td colSpan={2} className="pt-3 text-[11px] font-mono uppercase text-hl-on-surface-variant">Subtotal serviços especializados:</td><td className="pt-3 text-right font-mono font-bold">{reais(totais.rec.maoObra)}</td></tr></tfoot>
                  </table>
                </div>
              )}
            </section>
          )}

          {aba === 4 && (
            <section className="rounded-[20px] border border-hl-outline-variant bg-hl-card p-5 shadow-sm space-y-4 text-xs">
              <h2 className="text-lg font-bold text-hl-on-surface">Resumo & proposta final</h2>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {([['Necessidades', String(nec.length)], ['Sem preço estimado', String(totais.rec.semPreco)], ['Serviços', String(mo.length)], ['Situação', STATUS.find((s) => s[0] === status)![1]]] as const).map(([r, v]) => (
                  <div key={r} className="rounded-xl border border-hl-outline-variant/70 bg-hl-surface-low/50 p-3"><dt className="text-[10px] font-mono uppercase text-hl-on-surface-variant">{r}</dt><dd className="mt-0.5 text-sm font-bold text-hl-on-surface">{v}</dd></div>
                ))}
              </dl>
              <div className="rounded-xl border border-hl-outline-variant p-3 space-y-2">
                <div className="font-semibold text-hl-on-surface">Link público do cliente</div>
                {token ? (
                  <>
                    <p className="font-mono text-[11px] break-all text-hl-on-surface-variant">{urlPublica(token)}</p>
                    <p className="text-[11px] text-hl-on-surface-variant">Gerado em {projeto.proposta_em ? fmtDia(projeto.proposta_em) : '—'}. O cliente vê os equipamentos, as lojas com os seus códigos de rastreio e a mão de obra, e pode marcar o que já comprou.</p>
                    <div className="flex flex-wrap gap-2">
                      <button type="button" onClick={copiarLink} className="rounded-lg bg-hl-primary px-3 py-1.5 text-white font-semibold">Copiar link</button>
                      <button type="button" onClick={async () => { if (!window.confirm('Trocar o link? O link antigo para de funcionar.')) return; const t = await servicos.gerarLinkProposta(projeto.id); setToken(t); await onMudou(); setAviso('Link novo gerado.'); }} className="rounded-lg border border-hl-outline-variant px-3 py-1.5">Trocar o link</button>
                    </div>
                  </>
                ) : (
                  <button type="button" onClick={async () => { await garantirToken(); setAviso('Link gerado.'); }} className="rounded-lg bg-hl-primary px-3 py-1.5 text-white font-semibold">Gerar link do cliente</button>
                )}
              </div>
            </section>
          )}
        </div>

        {/* lateral */}
        <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-4">
          <section className="relative rounded-[20px] border border-hl-outline-variant bg-hl-card p-5 shadow-sm space-y-4 text-xs">
            <div className="absolute -top-px right-5 w-3 h-7 bg-hl-shu rounded-b-sm" aria-hidden />
            <h2 className="flex items-center gap-2 text-sm font-bold text-hl-on-surface"><span className="material-symbols-outlined text-hl-primary" aria-hidden>account_balance_wallet</span>Investimento previsto</h2>
            <div className="space-y-1.5">
              <div className="text-[10px] font-mono uppercase text-hl-on-surface-variant">Equipamentos (estimativa coletada)</div>
              <div className="flex justify-between"><span className="text-hl-primary">● Opção recomendada:</span><span className="font-mono">{reais(totais.rec.equipamentos)}</span></div>
              <div className="flex justify-between"><span className="text-hl-on-surface-variant">● Opção econômica:</span><span className="font-mono">{reais(totais.eco.equipamentos)}</span></div>
              {totais.rec.semPreco > 0 && <p className="text-[10px] text-hl-atencao">{totais.rec.semPreco} {totais.rec.semPreco === 1 ? 'necessidade sem preço estimado (fora da soma)' : 'necessidades sem preço estimado (fora da soma)'}.</p>}
            </div>
            <div className="flex justify-between border-t border-hl-outline-variant/50 pt-3"><span>Mão de obra (prestador)<br /><span className="text-[10px] text-hl-on-surface-variant">Planejamento + execução</span></span><span className="font-mono">{reais(totais.rec.maoObra)}</span></div>
            <div className="space-y-2 border-t border-hl-outline-variant/50 pt-3">
              <div className="text-[10px] font-mono uppercase text-hl-on-surface-variant">Total do investimento</div>
              <div className="flex justify-between rounded-xl border border-hl-primary/30 bg-hl-primary-container/30 p-3"><span><span className="font-semibold text-hl-primary">Cenário recomendado</span><br /><span className="text-[10px] text-hl-on-surface-variant">Produtos recomendados</span></span><span className="font-mono font-bold text-hl-primary">{reais(totais.rec.total)}</span></div>
              <div className="flex justify-between rounded-xl border border-hl-outline-variant bg-hl-surface-low p-3"><span><span className="font-semibold">Cenário econômico</span><br /><span className="text-[10px] text-hl-on-surface-variant">Menor custo de equipamento</span></span><span className="font-mono font-bold">{reais(totais.eco.total)}</span></div>
            </div>
            <p className="flex gap-1.5 text-[10px] text-hl-on-surface-variant"><span className="material-symbols-outlined text-sm" aria-hidden>balance</span>Equipamentos são estimativas pela média das coletas de preço; o valor final depende da loja e do dia da compra.</p>
          </section>

          <section className="rounded-[20px] border border-hl-outline-variant bg-hl-card p-5 shadow-sm space-y-2.5 text-xs">
            <div className="flex items-center justify-between"><h2 className="flex items-center gap-2 text-sm font-bold text-hl-on-surface"><span className="material-symbols-outlined text-hl-primary" aria-hidden>storefront</span>Onde comprar</h2><span className="text-[10px] font-mono text-hl-on-surface-variant">Estimativas</span></div>
            {totais.lojas.filter((l) => l.disponiveis > 0 || l.loja !== 'outra').map((l) => (
              <div key={l.loja} className="flex items-center justify-between rounded-xl border border-hl-outline-variant/70 p-2.5">
                <span><span className="font-medium text-hl-on-surface">{l.loja === 'outra' ? 'Outras lojas' : NOME_LOJA[l.loja]}{l.loja === 'amazon' && rastreio.amazon ? ' (Associados)' : ''}</span><br /><span className="text-[10px] text-hl-on-surface-variant">{l.disponiveis} de {nec.length} {nec.length === 1 ? 'item disponível' : 'itens disponíveis'}</span></span>
                <span className="font-mono">{l.disponiveis ? reais(l.total) : 'R$ —'}</span>
              </div>
            ))}
            <div className="rounded-xl border border-hl-ok/30 bg-hl-ok-container/50 p-2.5 space-y-1">
              <div className="flex justify-between"><span className="font-semibold text-hl-ok">⚡ Melhor combinação</span><span className="font-mono font-bold">{reais(totais.rec.equipamentos)}</span></div>
              <p className="text-[10px] text-hl-on-surface-variant">Cada item na loja mais barata</p>
              {economia != null && economia > 0 && <div className="flex justify-between text-[10px]"><span className="text-hl-ok">Economia potencial:</span><span className="font-mono">{reais(economia)}</span></div>}
            </div>
            <p className="flex items-center gap-1.5 rounded-lg border border-hl-outline-variant/60 px-2 py-1.5 text-[10px] text-hl-on-surface-variant"><span className="material-symbols-outlined text-sm" aria-hidden>shield</span>{rastreiosAtivos ? `Rastreio de associado configurado em ${rastreiosAtivos} ${rastreiosAtivos === 1 ? 'loja' : 'lojas'} para este cliente.` : 'Nenhum código de rastreio configurado para este cliente.'}</p>
          </section>
        </aside>
      </div>

      <p className="flex items-center gap-2 rounded-xl border border-hl-outline-variant bg-hl-surface-low px-4 py-2.5 text-xs text-hl-on-surface-variant"><span className="material-symbols-outlined text-base" aria-hidden>info</span><em className="font-serif">“Os botões de compra do cliente usam os links de associado e avisam que são links de associado.”</em></p>

      {modalN !== undefined && (
        <ModalNecessidade catalogo={c} comodos={comodos} necessidade={modalN ?? undefined} onFim={() => setModalN(undefined)}
          onSalvar={async (d) => { await servicos.salvarNecessidade(projeto.id, { ...d, ordem: modalN ? d.ordem : nec.length }, modalN?.id); setModalN(undefined); await carregar(); }} />
      )}
      {modalM !== undefined && (
        <ModalMaoObra servico={modalM ?? undefined} onFim={() => setModalM(undefined)}
          onSalvar={async (d) => { await servicos.salvarMaoObra(projeto.id, { ...d, ordem: modalM ? d.ordem : mo.length }, modalM?.id); setModalM(undefined); await carregar(); }} />
      )}
    </div>
  );
}

function Estrutura({ projeto, salvar }: { projeto: Projeto; salvar: (d: { cliente_nome: string | null; objetivo: string | null; mundos: string[]; comodos: string[] }) => Promise<void> }) {
  const [cliente, setCliente] = useState(projeto.cliente_nome ?? '');
  const [objetivo, setObjetivo] = useState(projeto.objetivo ?? '');
  const [mundos, setMundos] = useState<string[]>(projeto.mundos ?? []);
  const [comodos, setComodos] = useState((projeto.comodos ?? []).join(', '));
  const [salvando, setSalvando] = useState(false);
  const ent = 'w-full rounded-xl border border-hl-outline-variant bg-white px-3 text-xs focus:outline-none focus:border-hl-primary';
  return (
    <form className="rounded-[20px] border border-hl-outline-variant bg-hl-card p-5 shadow-sm space-y-4 text-xs" onSubmit={async (e) => {
      e.preventDefault(); setSalvando(true);
      try { await salvar({ cliente_nome: cliente.trim() || null, objetivo: objetivo.trim() || null, mundos, comodos: comodos.split(',').map((x) => x.trim()).filter(Boolean) }); } finally { setSalvando(false); }
    }}>
      <h2 className="text-lg font-bold text-hl-on-surface">Estrutura & premissas</h2>
      <div><label htmlFor="es-cli" className="block mb-1 text-[11px] text-hl-on-surface-variant">Cliente</label><input id="es-cli" value={cliente} onChange={(e) => setCliente(e.target.value)} className={cn(ent, 'h-9')} /></div>
      <div><label htmlFor="es-obj" className="block mb-1 text-[11px] text-hl-on-surface-variant">Objetivo do cliente</label><textarea id="es-obj" rows={2} value={objetivo} onChange={(e) => setObjetivo(e.target.value)} placeholder="Ex.: casa automatizada com rede separada para aparelhos inteligentes" className={cn(ent, 'py-2 resize-y')} /></div>
      <fieldset>
        <legend className="mb-1 text-[11px] text-hl-on-surface-variant">Mundos ativos</legend>
        <div className="flex flex-wrap gap-1.5">
          {MUNDOS.map((m) => {
            const on = mundos.includes(m);
            return <button key={m} type="button" aria-pressed={on} onClick={() => setMundos(on ? mundos.filter((x) => x !== m) : [...mundos, m])} className={cn('rounded-full border px-3 py-1', on ? 'border-hl-primary bg-hl-primary text-white' : 'border-hl-outline-variant text-hl-on-surface')}>{m}</button>;
          })}
        </div>
      </fieldset>
      <div><label htmlFor="es-com" className="block mb-1 text-[11px] text-hl-on-surface-variant">Cômodos mapeados (separados por vírgula)</label><input id="es-com" value={comodos} onChange={(e) => setComodos(e.target.value)} placeholder="Sala, Suíte, Escritório (rack)" className={cn(ent, 'h-9')} /></div>
      <div className="flex justify-end"><button type="submit" disabled={salvando} className="rounded-xl bg-hl-primary px-4 py-2 font-semibold text-white disabled:opacity-50">Salvar premissas</button></div>
    </form>
  );
}
