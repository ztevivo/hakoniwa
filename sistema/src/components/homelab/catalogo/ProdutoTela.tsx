'use client';

// Tela "Produto do catálogo v2" (Stitch, 11/11/2026): ficha do produto com o código para conferir, as
// especificações, as lojas ligadas, a estimativa com o histórico de preços, as alternativas da mesma função
// e onde ele é usado. Ajustes ao desenho para não inventar dados: sem a coluna "Verificação" das
// especificações, sem "versão da especificação" e sem textos de frete ou comissão.

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import * as cat from '@/lib/supabase/homelab-catalogo';
import type { Catalogo, PrecoProduto, UsosCatalogo } from '@/lib/supabase/homelab-catalogo';
import type { Associado, Loja, Produto, ProdutoLoja } from '@/types/homelab';
import { ModalPreco } from '@/components/homelab/Cadastros';
import { FotoProduto, GavetaProduto, ICONE_MUNDO, ModalFuncao, NOME_LOJA, SIGLA_LOJA, fmtDia, reais, resumoEstimativa } from './comum';

export interface ServicosProduto {
  carregarCatalogo: () => Promise<Catalogo>;
  carregarUsos: () => Promise<UsosCatalogo>;
  listarAssociados: () => Promise<Associado[]>;
  precosDoProduto: (id: string) => Promise<PrecoProduto[]>;
  urlsFotosProdutos: typeof cat.urlsFotosProdutos;
  enviarFotoProduto: typeof cat.enviarFotoProduto;
  removerFotoProduto: typeof cat.removerFotoProduto;
  salvarProduto: typeof cat.salvarProduto;
  salvarProdutoLoja: typeof cat.salvarProdutoLoja;
  apagarProdutoLoja: typeof cat.apagarProdutoLoja;
  salvarFuncao?: typeof cat.salvarFuncao;
}

const dia = (d: string) => Date.parse(`${d.slice(0, 10)}T12:00:00`);
const lojaDoNome = (nome: string): Loja => (/amazon/i.test(nome) ? 'amazon' : /mercado\s*livre/i.test(nome) ? 'mercadolivre' : /aliexpress/i.test(nome) ? 'aliexpress' : 'outra');
const COR_LOJA: Record<Loja, string> = { amazon: '#c8553d', mercadolivre: '#b7950b', aliexpress: '#7a3e9d', outra: '#2c4a8a' };

export function ProdutoTela({ produtoId, servicos = cat }: { produtoId: string; servicos?: ServicosProduto }) {
  const router = useRouter();
  const [c, setC] = useState<Catalogo | null>(null);
  const [usos, setUsos] = useState<UsosCatalogo>({ itens: [], propostas: [] });
  const [assoc, setAssoc] = useState<Associado[]>([]);
  const [precos, setPrecos] = useState<PrecoProduto[]>([]);
  const [fotos, setFotos] = useState<Record<string, string>>({});
  const [erro, setErro] = useState<string | null>(null);
  const [gaveta, setGaveta] = useState(false);
  const [modalFuncao, setModalFuncao] = useState(false);
  const [coletar, setColetar] = useState(false);
  const [formLoja, setFormLoja] = useState<Partial<ProdutoLoja> | null>(null);
  const [duplicando, setDuplicando] = useState(false);

  const carregar = useCallback(async () => {
    try {
      const [cc, u, a, pr] = await Promise.all([servicos.carregarCatalogo(), servicos.carregarUsos(), servicos.listarAssociados(), servicos.precosDoProduto(produtoId)]);
      setC(cc); setUsos(u); setAssoc(a); setPrecos(pr);
      servicos.urlsFotosProdutos(cc.produtos.filter((p) => p.id === produtoId || p.funcao_id === cc.produtos.find((x) => x.id === produtoId)?.funcao_id).map((p) => p.foto_path || ''))
        .then(setFotos).catch(() => setFotos({}));
    } catch (e) { setErro(e instanceof Error ? e.message : 'Não deu para carregar o produto.'); }
  }, [produtoId, servicos]);
  useEffect(() => { carregar(); }, [carregar]);

  const p = c?.produtos.find((x) => x.id === produtoId);
  const est = useMemo(() => resumoEstimativa(c?.estimativas.filter((e) => e.produto_id === produtoId) ?? []), [c, produtoId]);

  if (erro) return <p className="py-6 text-sm text-hl-erro">{erro}</p>;
  if (!c) return <div className="py-10 grid gap-4">{[0, 1].map((i) => <div key={i} className="h-40 rounded-2xl bg-hl-surface-high/60 animate-pulse" />)}</div>;
  if (!p) return (
    <div className="py-10 text-center space-y-3">
      <p className="text-sm text-hl-on-surface-variant">Produto não encontrado no catálogo.</p>
      <Link href="/homelab/catalogo" className="text-sm text-hl-primary hover:underline">Voltar ao catálogo</Link>
    </div>
  );

  const f = c.funcoes.find((x) => x.id === p.funcao_id);
  const lojas = c.lojas.filter((l) => l.produto_id === p.id);
  const ests = c.estimativas.filter((e) => e.produto_id === p.id);
  const alternativas = c.produtos.filter((x) => x.funcao_id === p.funcao_id && x.id !== p.id && p.funcao_id);
  const meusUsos = usos.itens.filter((u) => u.produto_id === p.id);
  const minhasPropostas = usos.propostas.filter((u) => u.produto_id === p.id);
  const extra = p as Produto & { created_at?: string; updated_at?: string };
  const ultimoPreco = (l: Loja) => precos.filter((x) => lojaDoNome(x.loja) === l).pop();
  const fontes = new Set(precos.map((x) => lojaDoNome(x.loja))).size;
  const fotoUrl = p.foto_path ? fotos[p.foto_path] : undefined;

  const duplicar = async () => {
    setDuplicando(true);
    try {
      const id = await servicos.salvarProduto({ funcao_id: p.funcao_id, marca: p.marca, modelo: `${p.modelo} (cópia)`, codigo_conferir: p.codigo_conferir, especificacoes: p.especificacoes, preco_alvo: p.preco_alvo, obs: p.obs });
      router.push(`/homelab/catalogo/${id}`);
    } catch (e) { setErro(e instanceof Error ? e.message : 'Não deu para duplicar.'); setDuplicando(false); }
  };

  return (
    <div className="py-6 space-y-6">
      {/* trilha e ações */}
      <nav className="flex flex-col sm:flex-row sm:items-center justify-between gap-3" aria-label="Trilha">
        <div className="flex flex-wrap items-center gap-1.5 text-xs text-hl-on-surface-variant">
          <Link href="/homelab/catalogo" className="inline-flex items-center gap-1 rounded-lg border border-hl-outline-variant bg-hl-card px-2.5 py-1 font-medium hover:text-hl-primary"><span className="material-symbols-outlined text-sm" aria-hidden>chevron_left</span>Catálogo</Link>
          <span aria-hidden>/</span>
          {f?.mundo && <><span className="inline-flex items-center gap-1 text-hl-shu"><span className="material-symbols-outlined text-sm" aria-hidden>{ICONE_MUNDO[f.mundo] || 'category'}</span>{f.mundo}</span><span aria-hidden>›</span></>}
          {f && <><span>{f.nome}</span><span aria-hidden>›</span></>}
          <span className="font-mono font-semibold text-hl-primary">{p.modelo}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="hidden md:inline text-[10px] font-mono text-hl-on-surface-variant">Chave: {p.chave}</span>
          <button type="button" onClick={() => setGaveta(true)} className="inline-flex items-center gap-1.5 rounded-xl bg-hl-primary px-3.5 py-2 text-xs font-semibold text-white hover:bg-hl-primary-hover"><span className="material-symbols-outlined text-base" aria-hidden>edit_note</span>Editar</button>
          <button type="button" onClick={duplicar} disabled={duplicando} className="inline-flex items-center gap-1.5 rounded-xl border border-hl-outline-variant bg-hl-card px-3.5 py-2 text-xs font-semibold text-hl-on-surface hover:border-hl-primary disabled:opacity-50"><span className="material-symbols-outlined text-base" aria-hidden>content_copy</span>{duplicando ? 'Duplicando…' : 'Duplicar'}</button>
        </div>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-6">
          {/* identificação */}
          <section className="relative rounded-[20px] border border-hl-outline-variant bg-hl-card p-5 sm:p-6 shadow-sm flex flex-col sm:flex-row gap-6">
            <div className="absolute top-4 right-4 border-2 border-hl-shu text-hl-shu rounded px-1.5 py-0.5 text-[10px] font-bold rotate-3 select-none" aria-hidden>箱庭·検</div>
            <button type="button" onClick={() => setGaveta(true)} className="sm:w-48 shrink-0 group" aria-label={fotoUrl ? 'Trocar foto' : 'Adicionar foto'}>
              {fotoUrl ? <FotoProduto url={fotoUrl} tamanho="lg" /> : (
                <div className="w-full aspect-square max-w-[220px] rounded-xl border-2 border-dashed border-hl-outline-variant bg-hl-surface-low flex flex-col items-center justify-center gap-1 text-hl-on-surface-variant group-hover:border-hl-primary">
                  <span className="material-symbols-outlined text-3xl" aria-hidden>add_a_photo</span>
                  <span className="text-xs font-semibold">Adicionar foto</span>
                  <span className="text-[10px] font-mono">300×300 · PNG, JPG ou WebP</span>
                </div>
              )}
            </button>
            <div className="flex-1 min-w-0 space-y-3">
              <div className="text-[11px] font-mono uppercase text-hl-on-surface-variant">{p.marca}</div>
              <div className="flex flex-wrap gap-2">
                {f?.mundo && <span className="inline-flex items-center gap-1 rounded-full border border-hl-shu/30 bg-hl-shu-container/40 px-2 py-0.5 text-[11px] text-hl-shu"><span className="material-symbols-outlined text-sm" aria-hidden>{ICONE_MUNDO[f.mundo] || 'category'}</span>Mundo {f.mundo}</span>}
                {p.codigo_conferir && <span className="inline-flex items-center gap-1 rounded-full border border-hl-ok/30 bg-hl-ok-container px-2 py-0.5 text-[11px] text-hl-ok"><span className="material-symbols-outlined text-sm" aria-hidden>verified</span>Código para conferir cadastrado</span>}
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-hl-on-surface pr-16">{p.marca} {p.modelo}</h1>
              <p className="flex items-center gap-1.5 text-xs text-hl-on-surface-variant"><span className="material-symbols-outlined text-sm text-hl-primary" aria-hidden>dns</span>Função no ecossistema: <strong className="text-hl-on-surface">{f?.nome ?? 'sem função'}</strong></p>
              {p.codigo_conferir ? (
                <div className="rounded-xl border-l-4 border-hl-shu bg-hl-shu-container/40 p-3.5 space-y-1">
                  <div className="flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase text-hl-shu"><span className="material-symbols-outlined text-base" aria-hidden>warning</span>Conferir no anúncio (aviso crítico)</div>
                  <p className="text-sm font-mono text-hl-on-surface">“{p.codigo_conferir}”</p>
                </div>
              ) : (
                <button type="button" onClick={() => setGaveta(true)} className="w-full rounded-xl border border-dashed border-hl-atencao/50 bg-hl-atencao-container/40 p-3 text-left text-xs text-hl-atencao">Sem código para conferir. Cadastre o código exato do fabricante para não comprar a versão errada.</button>
              )}
              {p.obs && <p className="text-xs text-hl-on-surface-variant leading-relaxed">{p.obs}</p>}
            </div>
          </section>

          {/* especificações */}
          <section className="rounded-[20px] border border-hl-outline-variant bg-hl-card shadow-sm overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4">
              <h2 className="flex items-center gap-2 text-sm font-bold text-hl-on-surface"><span className="w-2 h-2 rounded-full bg-hl-primary" aria-hidden />Especificações técnicas <span className="text-xs font-normal text-hl-on-surface-variant">({p.especificacoes.length} {p.especificacoes.length === 1 ? 'parâmetro' : 'parâmetros'})</span></h2>
              <button type="button" onClick={() => setGaveta(true)} className="inline-flex items-center gap-1 text-xs text-hl-primary hover:underline"><span className="material-symbols-outlined text-sm" aria-hidden>tune</span>Ajustar dados</button>
            </div>
            {p.especificacoes.length === 0 ? <p className="px-5 pb-5 text-xs text-hl-on-surface-variant">Nenhuma especificação cadastrada.</p> : (
              <table className="w-full text-xs">
                <thead><tr className="bg-hl-surface-low text-[10px] font-mono uppercase tracking-wider text-hl-on-surface-variant"><th scope="col" className="text-left px-5 py-2.5 w-2/5">Parâmetro</th><th scope="col" className="text-left px-5 py-2.5">Valor</th></tr></thead>
                <tbody>{p.especificacoes.map(([k, v], i) => (
                  <tr key={i} className={cn('border-t border-hl-outline-variant/50', i % 2 && 'bg-hl-surface-low/40')}><td className="px-5 py-2.5 text-hl-on-surface-variant">{k}</td><td className="px-5 py-2.5 font-medium text-hl-on-surface">{v}</td></tr>
                ))}</tbody>
              </table>
            )}
          </section>

          {/* lojas */}
          <section className="rounded-[20px] border border-hl-outline-variant bg-hl-card p-5 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 text-sm font-bold text-hl-on-surface"><span className="w-2 h-2 rounded-full bg-hl-ok" aria-hidden />Lojas associadas</h2>
                <p className="text-xs text-hl-on-surface-variant mt-1 max-w-lg">Links de pesquisa e de associado deste produto. O link de associado não muda o preço para quem compra.</p>
              </div>
              <button type="button" onClick={() => setFormLoja({ loja: 'amazon' })} className="inline-flex items-center gap-1.5 rounded-xl border border-hl-outline-variant px-3 py-1.5 text-xs font-semibold text-hl-primary hover:border-hl-primary shrink-0"><span className="material-symbols-outlined text-base" aria-hidden>add_link</span>+ Adicionar loja</button>
            </div>
            {formLoja && !formLoja.id && <FormLoja inicial={formLoja} onCancelar={() => setFormLoja(null)} onSalvar={async (d) => { await servicos.salvarProdutoLoja({ ...d, produto_id: p.id }); setFormLoja(null); await carregar(); }} />}
            {lojas.length === 0 && !formLoja && <p className="text-xs text-hl-on-surface-variant">Nenhuma loja ligada a este produto.</p>}
            <ul className="divide-y divide-hl-outline-variant/50">
              {lojas.map((l) => {
                const a = assoc.find((x) => x.loja === l.loja);
                const e = ests.find((x) => x.loja === l.loja);
                const up = ultimoPreco(l.loja);
                if (formLoja?.id === l.id) return <li key={l.id} className="py-3"><FormLoja inicial={formLoja} onCancelar={() => setFormLoja(null)} onSalvar={async (d) => { await servicos.salvarProdutoLoja({ ...d, produto_id: p.id }, l.id); setFormLoja(null); await carregar(); }} onApagar={async () => { await servicos.apagarProdutoLoja(l.id); setFormLoja(null); await carregar(); }} /></li>;
                return (
                  <li key={l.id} className="py-3 flex flex-col md:flex-row md:items-center gap-3">
                    <span className="w-10 h-10 rounded-lg border border-hl-outline-variant bg-hl-surface-low grid place-items-center text-[10px] font-mono font-bold text-hl-on-surface-variant shrink-0">{SIGLA_LOJA[l.loja]}</span>
                    <div className="flex-1 min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-hl-on-surface">{l.loja === 'outra' ? l.loja_nome || NOME_LOJA.outra : NOME_LOJA[l.loja]}</span>
                        <span className={cn('inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-mono', l.link_associado ? 'bg-hl-ok-container text-hl-ok' : 'bg-hl-surface-high text-hl-on-surface-variant')}>
                          {l.link_associado && <span className="material-symbols-outlined text-xs" aria-hidden>check_circle</span>}{l.link_associado ? 'Associado' : 'só pesquisa'}
                        </span>
                      </div>
                      <p className="text-[11px] font-mono text-hl-on-surface-variant">
                        {a?.identificador && l.link_associado ? <>ID: {a.identificador} · </> : null}
                        {up ? <>Última coleta: {reais(up.preco_avista)} ({fmtDia(up.data)})</> : 'Sem coleta'}
                        {' · '}{e?.coletas ?? 0} {(e?.coletas ?? 0) === 1 ? 'coleta' : 'coletas'} em 90 dias
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {l.link_pesquisa && <a href={l.link_pesquisa} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg border border-hl-outline-variant px-2.5 py-1 text-[11px] text-hl-on-surface hover:border-hl-primary"><span className="material-symbols-outlined text-sm" aria-hidden>search</span>Pesquisa rápida</a>}
                      {l.link_associado && <a href={l.link_associado} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg bg-hl-primary-container/60 px-2.5 py-1 text-[11px] text-hl-on-primary-container hover:underline"><span className="material-symbols-outlined text-sm" aria-hidden>open_in_new</span>Link de associado</a>}
                      <button type="button" onClick={() => setFormLoja(l)} aria-label="Editar loja" className="w-7 h-7 grid place-items-center rounded-lg text-hl-on-surface-variant hover:bg-hl-surface-high hover:text-hl-primary"><span className="material-symbols-outlined text-base" aria-hidden>edit</span></button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>

          {/* estimativa */}
          <section className="rounded-[20px] border border-hl-outline-variant bg-hl-card p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 text-sm font-bold text-hl-on-surface"><span className="w-2 h-2 rounded-full bg-hl-shu" aria-hidden />Estimativa de preço <span className="text-xs font-normal text-hl-on-surface-variant">média dos últimos 90 dias</span></h2>
              <button type="button" onClick={() => setColetar(true)} className="inline-flex items-center gap-1 rounded-lg border border-hl-shu/30 px-2.5 py-1 text-xs font-semibold text-hl-shu hover:bg-hl-shu-container/40"><span className="material-symbols-outlined text-sm" aria-hidden>sell</span>Registrar preço visto</button>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {([
                ['Média das coletas', reais(est?.media), est ? `${est.coletas} ${est.coletas === 1 ? 'coleta' : 'coletas'}` : 'sem coletas'],
                ['Faixa mín – máx', est ? `${reais(est.minimo)} a ${reais(est.maximo)}` : 'R$ — a R$ —', est && est.minimo !== est.maximo ? `variação de ${reais(est.maximo - est.minimo)}` : 'sem variação'],
                ['Última coleta', precos.length ? precos[precos.length - 1].loja : est ? NOME_LOJA[est.lojaUltima] : '—', precos.length ? fmtDia(precos[precos.length - 1].data) : est ? fmtDia(est.ultima) : '—'],
                ['Fontes', String(fontes), fontes === 1 ? 'loja com preço' : 'lojas com preço'],
              ] as const).map(([r, v, s]) => (
                <div key={r} className="rounded-xl border border-hl-outline-variant/70 bg-hl-surface-low/60 p-3">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-hl-on-surface-variant">{r}</div>
                  <div className="mt-1 text-sm font-bold font-mono text-hl-on-surface">{v}</div>
                  <div className="text-[10px] text-hl-on-surface-variant">{s}</div>
                </div>
              ))}
            </div>
            <Grafico precos={precos} alvo={p.preco_alvo} />
          </section>

          {/* alternativas */}
          {f && (
            <section className="rounded-[20px] border border-hl-outline-variant bg-hl-card p-5 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-sm font-bold text-hl-on-surface"><span className="w-2 h-2 rounded-full bg-hl-on-surface-variant" aria-hidden />Alternativas nesta função <span className="text-xs font-normal text-hl-on-surface-variant">{f.nome}</span></h2>
                <Link href="/homelab/catalogo" className="text-xs text-hl-primary hover:underline">Ver todas no catálogo ›</Link>
              </div>
              {alternativas.length === 0 ? <p className="text-xs text-hl-on-surface-variant">Nenhuma outra opção cadastrada nesta função.</p> : (
                <ul className="divide-y divide-hl-outline-variant/50">
                  {alternativas.map((x) => {
                    const ex = resumoEstimativa(c.estimativas.filter((e) => e.produto_id === x.id));
                    return (
                      <li key={x.id} className="py-3 flex items-center gap-3">
                        <FotoProduto url={x.foto_path ? fotos[x.foto_path] : undefined} />
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold text-hl-on-surface">{x.marca} {x.modelo}</span>
                            <span className="px-1.5 py-0.5 rounded bg-hl-surface-high text-[10px] text-hl-on-surface-variant">{x.marca === p.marca ? 'Mesma marca' : 'Outra marca'}</span>
                          </div>
                          {x.codigo_conferir && <p className="text-[11px] text-hl-on-surface-variant truncate">{x.codigo_conferir}</p>}
                        </div>
                        <div className="text-right shrink-0">
                          <div className="text-[10px] font-mono text-hl-on-surface-variant">Estimativa</div>
                          <div className="text-xs font-mono font-bold text-hl-on-surface">{reais(ex?.media)}</div>
                        </div>
                        <Link href={`/homelab/catalogo/${x.id}`} className="inline-flex items-center gap-1 rounded-lg border border-hl-outline-variant px-2.5 py-1 text-[11px] text-hl-primary hover:border-hl-primary"><span className="material-symbols-outlined text-sm" aria-hidden>compare_arrows</span>Ver</Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          )}
        </div>

        {/* lateral */}
        <aside className="lg:col-span-4 space-y-5">
          <section className="rounded-[20px] border border-hl-outline-variant bg-hl-card p-5 shadow-sm space-y-3">
            <h2 className="text-[11px] font-mono uppercase tracking-wider text-hl-on-surface-variant">Estimativa geral</h2>
            <div className="flex items-center gap-2"><span className="material-symbols-outlined text-hl-ok" aria-hidden>payments</span><span className="text-2xl font-bold font-mono text-hl-on-surface">{reais(est?.media)}</span></div>
            <p className="text-[11px] text-hl-on-surface-variant">Média das médias por loja (cada loja pesa igual).</p>
            <dl className="text-xs space-y-1.5 border-t border-hl-outline-variant/50 pt-3">
              <div className="flex justify-between"><dt className="text-hl-on-surface-variant">Faixa:</dt><dd className="font-mono">{est ? `${reais(est.minimo)} – ${reais(est.maximo)}` : 'sem dados'}</dd></div>
              <div className="flex justify-between"><dt className="text-hl-on-surface-variant">Preço-alvo:</dt><dd className="font-mono font-bold text-hl-primary">{reais(p.preco_alvo)}</dd></div>
              {est && p.preco_alvo != null && <div className="flex justify-between"><dt className="text-hl-on-surface-variant">Média vs. alvo:</dt><dd className={cn('font-mono', est.media <= p.preco_alvo ? 'text-hl-ok' : 'text-hl-shu')}>{est.media <= p.preco_alvo ? 'no alvo' : `+${reais(est.media - p.preco_alvo)}`}</dd></div>}
            </dl>
          </section>

          <section className="rounded-[20px] border border-hl-outline-variant bg-hl-card p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-[11px] font-mono uppercase tracking-wider text-hl-on-surface-variant">Usado em</h2>
              <span className="px-1.5 py-0.5 rounded bg-hl-primary-container/60 text-hl-on-primary-container text-[10px] font-mono">{new Set(meusUsos.map((u) => u.projeto_id)).size} {new Set(meusUsos.map((u) => u.projeto_id)).size === 1 ? 'projeto' : 'projetos'}</span>
            </div>
            {meusUsos.length === 0 ? <p className="text-xs text-hl-on-surface-variant">Ainda não está em nenhum projeto.</p> : (
              <ul className="space-y-2">
                {meusUsos.map((u) => (
                  <li key={u.item_id}>
                    <Link href={`/homelab/${u.projeto_id}/itens/${u.item_id}`} className="block rounded-xl border border-hl-outline-variant/70 bg-hl-surface-low/50 p-3 hover:border-hl-primary">
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-1.5 text-xs font-semibold text-hl-on-surface"><span className="material-symbols-outlined text-sm text-hl-primary" aria-hidden>apartment</span>{u.projeto_nome} · {u.item_nome}</span>
                        <span className={cn('px-1.5 py-0.5 rounded text-[10px] font-mono', u.comprado_em ? 'bg-hl-ok-container text-hl-ok' : 'bg-hl-surface-high text-hl-on-surface-variant')}>{u.comprado_em ? 'Comprado' : 'Na lista'}</span>
                      </div>
                      {u.comprado_em && <p className="mt-1 text-[11px] font-mono text-hl-on-surface-variant">Data da compra: {u.comprado_em.split('-').reverse().join('/')}</p>}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <div className="border-t border-hl-outline-variant/50 pt-3 text-xs">
              <div className="text-[11px] text-hl-on-surface-variant mb-1">Propostas de clientes:</div>
              {minhasPropostas.length === 0 ? <p className="text-hl-on-surface-variant italic">Ainda não usado em propostas de clientes.</p> : (
                <ul className="space-y-1">{minhasPropostas.map((u, i) => <li key={i} className="flex justify-between"><span>{u.projeto_nome}</span><span className="font-mono text-[10px] text-hl-on-surface-variant">{u.papel === 'recomendado' ? 'recomendado' : 'econômico'}</span></li>)}</ul>
              )}
            </div>
          </section>

          <section className="rounded-[20px] border border-hl-outline-variant bg-hl-card p-5 shadow-sm space-y-3">
            <h2 className="text-[11px] font-mono uppercase tracking-wider text-hl-on-surface-variant">Ficha rápida</h2>
            <dl className="text-xs space-y-2">
              <div className="flex justify-between gap-2"><dt className="text-hl-on-surface-variant">Função:</dt><dd className="text-right font-medium">{f?.nome ?? '—'}</dd></div>
              <div className="flex justify-between gap-2"><dt className="text-hl-on-surface-variant">Mundo:</dt><dd className="font-medium">{f?.mundo ?? '—'}</dd></div>
              <div className="flex justify-between gap-2"><dt className="text-hl-on-surface-variant">Unidade:</dt><dd className="font-mono">{f?.unidade ?? '—'}</dd></div>
              <div className="flex justify-between gap-2"><dt className="text-hl-on-surface-variant">Criado em:</dt><dd className="font-mono">{extra.created_at ? fmtDia(extra.created_at) : '—'}</dd></div>
              <div className="flex justify-between gap-2"><dt className="text-hl-on-surface-variant">Atualizado:</dt><dd className="font-mono">{extra.updated_at ? fmtDia(extra.updated_at) : '—'}</dd></div>
              <div className="flex justify-between gap-2"><dt className="text-hl-on-surface-variant">Chave:</dt><dd className="font-mono text-hl-primary break-all text-right">{p.chave}</dd></div>
            </dl>
          </section>
        </aside>
      </div>

      {gaveta && (
        <GavetaProduto produto={p} funcoes={c.funcoes} fotoUrl={fotoUrl} salvar={servicos.salvarProduto} onNovaFuncao={() => setModalFuncao(true)}
          onFoto={async (arq) => { if (arq) await servicos.enviarFotoProduto(p, arq); else await servicos.removerFotoProduto(p); await carregar(); }}
          onFim={async (id) => { setGaveta(false); if (id) await carregar(); }} />
      )}
      {modalFuncao && <ModalFuncao salvar={servicos.salvarFuncao} onFim={async (id) => { setModalFuncao(false); if (id) await carregar(); }} />}
      {coletar && <ModalPreco projetoId="" itens={[]} compradosIds={new Set()} produtoInicial={p} onFim={async (s) => { setColetar(false); if (s) await carregar(); }} />}
    </div>
  );
}

function FormLoja({ inicial, onSalvar, onCancelar, onApagar }: {
  inicial: Partial<ProdutoLoja>; onSalvar: (d: Omit<ProdutoLoja, 'id' | 'produto_id'>) => Promise<void>; onCancelar: () => void; onApagar?: () => Promise<void>;
}) {
  const [loja, setLoja] = useState<Loja>(inicial.loja ?? 'amazon');
  const [nome, setNome] = useState(inicial.loja_nome ?? '');
  const [pesquisa, setPesquisa] = useState(inicial.link_pesquisa ?? '');
  const [associado, setAssociado] = useState(inicial.link_associado ?? '');
  const [confirmar, setConfirmar] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const url = (s: string) => !s.trim() || /^https?:\/\//i.test(s.trim());
  const ent = 'h-8 rounded-lg border border-hl-outline-variant bg-white px-2 text-xs focus:outline-none focus:border-hl-primary';
  return (
    <form className="rounded-xl border border-hl-primary/30 bg-hl-primary-container/20 p-3 grid grid-cols-1 sm:grid-cols-2 gap-2" onSubmit={async (e) => {
      e.preventDefault();
      if (!url(pesquisa) || !url(associado)) { setErro('Os links precisam começar com http:// ou https://.'); return; }
      if (loja === 'outra' && !nome.trim()) { setErro('Informe o nome da loja.'); return; }
      try { await onSalvar({ loja, loja_nome: loja === 'outra' ? nome.trim() : null, link_pesquisa: pesquisa.trim() || null, link_associado: associado.trim() || null }); }
      catch (x) { setErro(x instanceof Error ? x.message : 'Não deu para salvar.'); }
    }}>
      <select aria-label="Loja" value={loja} onChange={(e) => setLoja(e.target.value as Loja)} className={ent}>
        {(Object.keys(NOME_LOJA) as Loja[]).map((l) => <option key={l} value={l}>{NOME_LOJA[l]}</option>)}
      </select>
      {loja === 'outra' ? <input aria-label="Nome da loja" value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Nome da loja" className={ent} /> : <span className="hidden sm:block" />}
      <input aria-label="Link de pesquisa" value={pesquisa} onChange={(e) => setPesquisa(e.target.value)} placeholder="Link de pesquisa (https://…)" className={ent} />
      <input aria-label="Link de associado" value={associado} onChange={(e) => setAssociado(e.target.value)} placeholder="Link de associado (opcional)" className={ent} />
      {erro && <p role="alert" className="sm:col-span-2 text-xs text-hl-erro">{erro}</p>}
      <div className="sm:col-span-2 flex items-center justify-between gap-2">
        {onApagar ? (confirmar
          ? <button type="button" onClick={onApagar} className="text-xs font-bold text-hl-erro">Confirmar remoção</button>
          : <button type="button" onClick={() => setConfirmar(true)} className="text-xs text-hl-on-surface-variant hover:text-hl-erro">Tirar esta loja</button>) : <span />}
        <div className="flex gap-2">
          <button type="button" onClick={onCancelar} className="px-3 h-8 rounded-lg border border-hl-outline-variant text-xs">Cancelar</button>
          <button type="submit" className="px-3 h-8 rounded-lg bg-hl-primary text-white text-xs font-semibold">Salvar loja</button>
        </div>
      </div>
    </form>
  );
}

/** Histórico de preços (preço à vista por loja) com a linha do preço-alvo. */
function Grafico({ precos, alvo }: { precos: PrecoProduto[]; alvo: number | null }) {
  if (precos.length < 2) return (
    <div className="rounded-xl border border-dashed border-hl-outline-variant bg-hl-surface-low/40 p-8 text-center">
      <span className="material-symbols-outlined text-2xl text-hl-on-surface-variant" aria-hidden>query_stats</span>
      <p className="text-xs font-semibold text-hl-on-surface mt-1">Ainda sem coletas suficientes para a curva</p>
      <p className="text-[11px] text-hl-on-surface-variant">A curva aparece a partir de duas coletas.</p>
    </div>
  );
  const W = 640, H = 200, P = 32;
  const datas = precos.map((x) => dia(x.data));
  const d0 = Math.min(...datas), d1 = Math.max(...datas);
  const vals = precos.map((x) => x.preco_avista).concat(alvo != null ? [alvo] : []);
  let v0 = Math.min(...vals), v1 = Math.max(...vals);
  if (v0 === v1) { v0 *= 0.95; v1 *= 1.05; }
  const X = (t: number) => P + (d1 === d0 ? (W - 2 * P) / 2 : ((t - d0) / (d1 - d0)) * (W - 2 * P));
  const Y = (v: number) => H - P - ((v - v0) / (v1 - v0)) * (H - 2 * P);
  const grupos = new Map<Loja, PrecoProduto[]>();
  for (const x of precos) { const l = lojaDoNome(x.loja); grupos.set(l, [...(grupos.get(l) || []), x]); }
  const fmtCurto = (t: number) => new Date(t).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
  return (
    <figure className="space-y-2">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto rounded-xl border border-hl-outline-variant/60 bg-hl-surface-low/40" role="img" aria-label="Histórico de preço à vista por loja">
        {[0, 0.5, 1].map((k) => <line key={k} x1={P} x2={W - P} y1={P + k * (H - 2 * P)} y2={P + k * (H - 2 * P)} stroke="currentColor" className="text-hl-outline-variant" strokeDasharray="3 4" />)}
        <text x={4} y={P + 4} fontSize="10" className="fill-hl-on-surface-variant font-mono">{Math.round(v1)}</text>
        <text x={4} y={H - P + 4} fontSize="10" className="fill-hl-on-surface-variant font-mono">{Math.round(v0)}</text>
        {alvo != null && <><line x1={P} x2={W - P} y1={Y(alvo)} y2={Y(alvo)} stroke="#2e7d4f" strokeDasharray="6 4" /><text x={W - P} y={Y(alvo) - 4} textAnchor="end" fontSize="10" fill="#2e7d4f" className="font-mono">alvo {Math.round(alvo)}</text></>}
        {Array.from(grupos.entries()).map(([l, xs]) => (
          <g key={l}>
            {xs.length > 1 && <polyline fill="none" stroke={COR_LOJA[l]} strokeWidth={2} points={xs.map((x) => `${X(dia(x.data))},${Y(x.preco_avista)}`).join(' ')} />}
            {xs.map((x) => <circle key={x.id} cx={X(dia(x.data))} cy={Y(x.preco_avista)} r={3.5} fill={COR_LOJA[l]}><title>{`${x.loja} · ${x.data.split('-').reverse().join('/')} · ${reais(x.preco_avista)}${x.evento ? ` · ${x.evento}` : ''}`}</title></circle>)}
          </g>
        ))}
        <text x={P} y={H - 8} fontSize="10" className="fill-hl-on-surface-variant font-mono">{fmtCurto(d0)}</text>
        <text x={W - P} y={H - 8} textAnchor="end" fontSize="10" className="fill-hl-on-surface-variant font-mono">{fmtCurto(d1)}</text>
      </svg>
      <figcaption className="flex flex-wrap items-center gap-3 text-[11px] text-hl-on-surface-variant">
        {Array.from(grupos.keys()).map((l) => <span key={l} className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full" style={{ background: COR_LOJA[l] }} aria-hidden />{l === 'outra' ? 'Outras lojas' : NOME_LOJA[l]}</span>)}
        <span className="ml-auto font-mono">{precos.length} {precos.length === 1 ? 'coleta' : 'coletas'}</span>
      </figcaption>
    </figure>
  );
}
