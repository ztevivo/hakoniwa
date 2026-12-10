'use client';

// Cadastros manuais do Homelab (desenho do Stitch "Cadastros manuais", 11/11/2026): três modais com a mesma
// moldura — Nova etapa (段), Registrar preço visto (値) e Nova seção do documento (章). Os serviços entram por
// props para a prévia; por padrão gravam no Supabase.

import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';
import { inserirSecaoEm, listarVersoesSecao, registrarPrecoVisto, salvarDecisao, salvarEtapa, salvarSecao, type DadosPreco, type Decisao } from '@/lib/supabase/homelab';
import { carregarCatalogo } from '@/lib/supabase/homelab-catalogo';
import { Markdown } from '@/components/homelab/Markdown';
import { hojeISO } from '@/components/homelab/ui';
import type { Etapa, Item, Produto, Secao } from '@/types/homelab';
import { PalavraJp } from '@/components/homelab/glossario/Glossario';
import { palavraPorKanji } from '@/lib/homelab/glossario';

// ---------- moldura comum ----------

const ent = 'w-full bg-hl-card rounded-xl border border-hl-outline-variant text-hl-on-surface placeholder:text-hl-on-surface-variant/50 focus:outline-none focus:ring-2 transition-all shadow-[0_1px_2px_rgba(0,0,0,0.03)]';
const foco = { primario: 'focus:ring-hl-primary/20 focus:border-hl-primary', shu: 'focus:ring-hl-shu/20 focus:border-hl-shu' };

function Modal({ kanji, titulo, sub, texto, tom = 'primario', onFechar, children, rodape }: {
  kanji: string; titulo: string; sub: string; texto: React.ReactNode; tom?: 'primario' | 'shu' | 'neutro';
  onFechar: () => void; children: React.ReactNode; rodape: React.ReactNode;
}) {
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onFechar(); };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [onFechar]);
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-3 sm:p-6 bg-hl-surface-low/80 backdrop-blur-[2px]" role="dialog" aria-modal="true" aria-labelledby="hl-modal-titulo" onClick={onFechar}>
      <section onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md max-h-[92vh] bg-hl-card rounded-[20px] border border-hl-outline-variant/70 shadow-xl overflow-hidden flex flex-col">
        <div className="p-6 pb-4 border-b border-hl-surface-high bg-gradient-to-b from-hl-surface-low/60 to-transparent shrink-0">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className={cn('w-8 h-8 rounded-lg border flex items-center justify-center font-bold text-base',
                tom === 'shu' ? 'bg-hl-shu/10 border-hl-shu/20 text-hl-shu' : tom === 'neutro' ? 'bg-hl-on-surface-variant/10 border-hl-on-surface-variant/25 text-hl-on-surface-variant' : 'bg-hl-primary/10 border-hl-primary/20 text-hl-primary')}>{palavraPorKanji(kanji) ? <PalavraJp id={palavraPorKanji(kanji)!.id}>{kanji}</PalavraJp> : kanji}</span>
              <div>
                <h2 id="hl-modal-titulo" className="font-bold text-base text-hl-on-surface leading-tight">{titulo}</h2>
                <span className="text-[10px] font-mono text-hl-on-surface-variant uppercase tracking-wider">{sub}</span>
              </div>
            </div>
            <button type="button" onClick={onFechar} aria-label="Fechar" className="text-hl-on-surface-variant hover:text-hl-on-surface p-1 rounded-lg hover:bg-hl-surface-high transition-colors">
              <span className="material-symbols-outlined text-lg" aria-hidden>close</span>
            </button>
          </div>
          <p className="text-xs text-hl-on-surface-variant mt-3 leading-relaxed">{texto}</p>
        </div>
        <div className="overflow-y-auto flex-1">{children}</div>
        <div className="p-4 px-6 bg-hl-surface-low border-t border-hl-outline-variant/40 flex items-center justify-between gap-3 shrink-0">{rodape}</div>
      </section>
    </div>
  );
}

function Rodape({ onCancelar, rotulo, salvando, desativado, tom = 'primario', form }: { onCancelar: () => void; rotulo: string; salvando: boolean; desativado?: boolean; tom?: 'primario' | 'shu'; form: string }) {
  return (
    <>
      <button type="button" onClick={onCancelar} className="text-xs font-semibold text-hl-on-surface-variant hover:text-hl-on-surface transition-colors px-2 py-1.5">Cancelar</button>
      <button type="submit" form={form} disabled={salvando || desativado}
        className={cn('inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold shadow-sm transition-all disabled:opacity-50 text-white',
          tom === 'shu' ? 'bg-hl-shu hover:bg-hl-shu-escuro' : 'bg-hl-primary hover:bg-hl-primary-hover')}>
        {salvando && <span className="material-symbols-outlined animate-spin text-sm" aria-hidden>progress_activity</span>}{rotulo}
      </button>
    </>
  );
}

function Rotulo({ htmlFor, children, opcional, curto }: { htmlFor: string; children: React.ReactNode; opcional?: boolean; curto?: boolean }) {
  return (
    <div className="flex items-center justify-between mb-1">
      <label htmlFor={htmlFor} className="text-xs font-semibold text-hl-on-surface">{children}</label>
      {opcional && <span className={cn('text-hl-on-surface-variant font-mono uppercase', curto ? 'text-[9px]' : 'text-[10px] bg-hl-surface-high px-1.5 py-0.5 rounded')}>{curto ? 'opc.' : 'opcional'}</span>}
    </div>
  );
}

function Erro({ msg }: { msg: string | null }) {
  return msg ? <p role="alert" className="rounded-xl border border-hl-erro/30 bg-hl-erro-container/60 px-3 py-2 text-xs text-hl-erro">{msg}</p> : null;
}
const mensagem = (e: unknown) => (e instanceof Error ? e.message : 'Não deu para salvar.');

/** "1.234,56", "R$ 900" ou "900.50" → número; vazio → null; inválido → NaN. */
export function lerReais(s: string): number | null {
  const t = s.trim().replace(/[R$\s]/g, '');
  if (!t) return null;
  const n = Number(t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : NaN;
}

// ---------- 1. Nova etapa (段) ----------

export function ModalEtapa({ projetoId, etapas, etapa, onFim, salvar = salvarEtapa }: {
  projetoId: string; etapas: Etapa[]; etapa?: Etapa; onFim: (salvou: boolean) => void;
  salvar?: typeof salvarEtapa;
}) {
  const ordenadas = etapas.slice().sort((a, b) => a.ordem - b.ordem);
  const maior = ordenadas.reduce((m, e) => Math.max(m, e.ordem), 0);
  const [ordem, setOrdem] = useState(String(etapa?.ordem ?? maior + 1));
  const [nome, setNome] = useState(etapa?.nome ?? '');
  const [descricao, setDescricao] = useState(etapa?.descricao ?? '');
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const n = Number(ordem);
  const outras = ordenadas.filter((e) => e.id !== etapa?.id);
  // A etapa entra na posição escolhida e as seguintes descem uma (salvarEtapa renumera 1..N).
  const final = Math.min(Math.max(n, 1), outras.length + 1);
  const mesma = Number.isInteger(n) && n >= 1 ? outras[final - 1] : undefined;
  const antes = outras[outras.length - 1];
  const ultima = ordenadas[ordenadas.length - 1]?.id;
  const dica = !Number.isInteger(n) || n < 1 ? 'use um número inteiro a partir de 1'
    : etapa && etapa.ordem === final ? `continua na posição ${final}`
    : mesma ? `entra antes de "${mesma.nome}" (fica na posição ${final}); essa e as seguintes descem uma posição`
      : antes ? `fica por último, depois de "${antes.nome}" (posição ${final})` : 'primeira etapa do projeto';

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro(null);
    if (!Number.isInteger(n) || n < 1) { setErro('A ordem precisa ser um número inteiro a partir de 1.'); return; }
    if (!nome.trim()) { setErro('Dê um nome para a etapa.'); return; }
    setSalvando(true);
    try { await salvar(projetoId, { ordem: n, nome, descricao: descricao.trim() || null }, etapa?.id); onFim(true); }
    catch (x) { setErro(mensagem(x)); setSalvando(false); }
  };

  return (
    <Modal kanji="段" titulo={etapa ? 'Editar etapa' : 'Nova etapa'} sub="Dan · Fase de montagem" texto="As etapas organizam a montagem e a lista de compras." onFechar={() => onFim(false)}
      rodape={<Rodape onCancelar={() => onFim(false)} rotulo={etapa ? 'Salvar etapa' : 'Criar etapa'} salvando={salvando} form="hl-form-etapa" />}>
      <form id="hl-form-etapa" onSubmit={enviar} className="p-6 space-y-4">
        <div>
          <Rotulo htmlFor="et-ordem">Ordem</Rotulo>
          <input id="et-ordem" type="number" min={1} step={1} value={ordem} onChange={(e) => setOrdem(e.target.value)} className={cn(ent, foco.primario, 'h-10 px-3.5 text-sm')} />
          <p className={cn('text-[11px] mt-1.5 flex items-center gap-1 font-mono', mesma ? 'text-hl-atencao' : 'text-hl-on-surface-variant')}>
            <span className="w-1.5 h-1.5 rounded-full bg-hl-shu" aria-hidden />{dica}
          </p>
        </div>
        <div>
          <Rotulo htmlFor="et-nome">Nome</Rotulo>
          <input id="et-nome" value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Parte de baixo" className={cn(ent, foco.primario, 'h-10 px-3.5 text-sm')} />
        </div>
        <div>
          <Rotulo htmlFor="et-desc" opcional>Descrição</Rotulo>
          <textarea id="et-desc" rows={2} value={descricao} onChange={(e) => setDescricao(e.target.value)} className={cn(ent, foco.primario, 'p-3 text-sm resize-none')} />
        </div>
        {ordenadas.length > 0 && (
          <div className="pt-2">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-semibold text-hl-on-surface-variant uppercase tracking-wider font-mono">Etapas atuais do projeto</span>
              <span className="text-[10px] text-hl-on-surface-variant font-mono">{ordenadas.length} {ordenadas.length === 1 ? 'cadastrada' : 'cadastradas'}</span>
            </div>
            <ul className="bg-hl-surface-low border border-hl-outline-variant/40 rounded-xl p-2.5 max-h-36 overflow-y-auto space-y-1">
              {ordenadas.map((x) => (
                <li key={x.id} className={cn('flex items-center gap-2.5 px-2 py-1 text-xs text-hl-on-surface rounded-lg bg-hl-card border border-hl-outline-variant/20', x.id === etapa?.id && 'ring-1 ring-hl-primary/40')}>
                  <span className="w-5 h-5 rounded bg-hl-surface-high text-hl-on-surface-variant flex items-center justify-center font-mono text-[10px] font-semibold">{x.ordem}</span>
                  <span className={cn('truncate', x.id === ultima && 'font-medium text-hl-shu')}>{x.nome}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        <Erro msg={erro} />
      </form>
    </Modal>
  );
}

// ---------- 2. Registrar preço visto (値) ----------

const LOJAS = ['Amazon', 'Mercado Livre', 'KaBuM', 'Magazine Luiza', 'Casas Bahia', 'Pichau', 'Terabyte', 'Apple', 'Fast Shop'];

export interface ServicosPreco {
  registrar: typeof registrarPrecoVisto;
  produtos: () => Promise<Produto[]>;
}
const servicosPreco: ServicosPreco = { registrar: registrarPrecoVisto, produtos: async () => (await carregarCatalogo()).produtos };

export function ModalPreco({ projetoId, itens, compradosIds, itemInicial, produtoInicial, onFim, servicos = servicosPreco }: {
  projetoId: string; itens: Item[]; compradosIds: Set<string>; itemInicial?: Item; produtoInicial?: Produto; onFim: (salvou: boolean) => void; servicos?: ServicosPreco;
}) {
  const [modo, setModo] = useState<'item' | 'produto'>(produtoInicial ? 'produto' : 'item');
  const [itemId, setItemId] = useState(itemInicial?.id ?? '');
  const [produtos, setProdutos] = useState<Produto[] | null>(produtoInicial ? [produtoInicial] : null);
  const [produtoId, setProdutoId] = useState(produtoInicial?.id ?? '');
  const [loja, setLoja] = useState(LOJAS[0]);
  const [outraLoja, setOutraLoja] = useState('');
  const [data, setData] = useState(hojeISO());
  const [avista, setAvista] = useState('');
  const [parcelas, setParcelas] = useState('');
  const [valorParcela, setValorParcela] = useState('');
  const [link, setLink] = useState('');
  const [anuncio, setAnuncio] = useState('');
  const [conferi, setConferi] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    if (modo !== 'produto' || produtos) return;
    servicos.produtos().then(setProdutos).catch((e) => { setProdutos([]); setErro(mensagem(e)); });
  }, [modo, produtos, servicos]);

  const vivos = itens.filter((i) => !i.excluido_em).sort((a, b) => a.item.localeCompare(b.item, 'pt-BR'));
  const item = vivos.find((i) => i.id === itemId);
  const produto = produtos?.find((p) => p.id === produtoId);
  const comprado = modo === 'item' && !!item && compradosIds.has(item.id);
  const codigo = modo === 'item' ? item?.codigo : produto?.codigo_conferir;
  const nomeSel = modo === 'item' ? (item ? [item.item, item.modelo].filter(Boolean).join(' · ') : '') : (produto ? `${produto.marca} ${produto.modelo}` : '');

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro(null);
    const lojaFinal = loja === 'Outra' ? outraLoja.trim() : loja;
    const pv = lerReais(avista);
    const np = parcelas.trim() ? parseInt(parcelas.replace(/\D/g, ''), 10) : null;
    const vp = lerReais(valorParcela);
    if (modo === 'item' && !item) { setErro('Escolha o item do projeto.'); return; }
    if (modo === 'produto' && !produto) { setErro('Escolha o produto do catálogo.'); return; }
    if (comprado) { setErro('Este item já foi comprado: não recebe preço novo.'); return; }
    if (!lojaFinal) { setErro('Informe a loja.'); return; }
    if (!data) { setErro('Informe a data.'); return; }
    if (pv == null || Number.isNaN(pv) || pv <= 0) { setErro('Informe o preço à vista em reais (ex.: 1.299,90).'); return; }
    if (np !== null && (!Number.isInteger(np) || np < 1)) { setErro('Parcelas: use um número inteiro (ex.: 10).'); return; }
    if (vp !== null && Number.isNaN(vp)) { setErro('Valor da parcela inválido.'); return; }
    if (link.trim() && !/^https?:\/\//i.test(link.trim())) { setErro('O link precisa começar com http:// ou https://.'); return; }
    const dados: DadosPreco = {
      data, loja: lojaFinal, preco_avista: pv,
      parcelas: np, valor_parcela: vp, total_parcelado: np && vp ? Math.round(np * vp * 100) / 100 : null,
      link: link.trim() || null, anuncio: anuncio.trim() || null, codigo_conferido: conferi && codigo ? codigo : null,
    };
    setSalvando(true);
    try {
      await servicos.registrar(modo === 'item' ? { projetoId, itemId: item!.id } : { produtoId: produto!.id }, dados);
      onFim(true);
    } catch (x) { setErro(mensagem(x)); setSalvando(false); }
  };

  const aba = (m: 'item' | 'produto', rot: string) => (
    <button type="button" role="tab" aria-selected={modo === m} onClick={() => { setModo(m); setConferi(false); setErro(null); }}
      className={cn('flex-1 py-1.5 text-xs rounded-lg transition-all text-center', modo === m ? 'font-semibold bg-hl-card text-hl-primary shadow-sm' : 'font-medium text-hl-on-surface-variant hover:text-hl-on-surface')}>{rot}</button>
  );

  return (
    <Modal kanji="値" tom="shu" titulo="Registrar preço visto" sub="Atai · Cotação & média" onFechar={() => onFim(false)}
      texto="Preço que você viu numa loja. Entra no histórico com a data e conta na média."
      rodape={<Rodape onCancelar={() => onFim(false)} rotulo="Registrar preço" salvando={salvando} desativado={comprado} tom="shu" form="hl-form-preco" />}>
      {!itemInicial && !produtoInicial && (
        <div className="px-6 pt-4">
          <div className="flex p-1 bg-hl-surface-low rounded-xl border border-hl-outline-variant/30" role="tablist" aria-label="Para onde vai o preço">
            {aba('item', 'Item do projeto')}{aba('produto', 'Produto do catálogo')}
          </div>
        </div>
      )}
      <form id="hl-form-preco" onSubmit={enviar} className="p-6 pt-3 space-y-3.5">
        {!itemInicial && !produtoInicial && (modo === 'item' ? (
          <div>
            <Rotulo htmlFor="pv-item">Item</Rotulo>
            <select id="pv-item" value={itemId} onChange={(e) => { setItemId(e.target.value); setConferi(false); }} className={cn(ent, foco.shu, 'h-9 px-2.5 text-xs')}>
              <option value="">Escolha o item…</option>
              {vivos.map((i) => <option key={i.id} value={i.id}>{i.item}{i.modelo ? ` · ${i.modelo}` : ''}{compradosIds.has(i.id) ? ' (comprado)' : ''}</option>)}
            </select>
          </div>
        ) : (
          <div>
            <Rotulo htmlFor="pv-prod">Produto</Rotulo>
            <select id="pv-prod" value={produtoId} onChange={(e) => { setProdutoId(e.target.value); setConferi(false); }} disabled={!produtos} className={cn(ent, foco.shu, 'h-9 px-2.5 text-xs')}>
              <option value="">{!produtos ? 'Carregando o catálogo…' : produtos.length ? 'Escolha o produto…' : 'Nenhum produto no catálogo'}</option>
              {(produtos || []).map((p) => <option key={p.id} value={p.id}>{p.marca} {p.modelo}</option>)}
            </select>
          </div>
        ))}
        {nomeSel && (
          <div className="bg-hl-surface-low border border-hl-outline-variant/40 rounded-xl p-3 flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-mono font-medium text-hl-on-surface-variant uppercase tracking-wider">{modo === 'item' ? 'Item selecionado' : 'Produto selecionado'}</span>
              {codigo && <span className="px-1.5 py-0.5 bg-hl-primary-container text-hl-on-primary-container rounded text-[10px] font-mono font-medium truncate max-w-[55%]">{codigo}</span>}
            </div>
            <div className="text-xs font-bold text-hl-on-surface leading-snug">{nomeSel}</div>
          </div>
        )}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Rotulo htmlFor="pv-loja">Loja</Rotulo>
            <select id="pv-loja" value={loja} onChange={(e) => setLoja(e.target.value)} className={cn(ent, foco.shu, 'h-9 px-2.5 text-xs')}>
              {LOJAS.map((l) => <option key={l}>{l}</option>)}<option>Outra</option>
            </select>
          </div>
          <div>
            <Rotulo htmlFor="pv-data">Data</Rotulo>
            <input id="pv-data" type="date" value={data} max={hojeISO()} onChange={(e) => setData(e.target.value)} className={cn(ent, foco.shu, 'h-9 px-2.5 text-xs font-mono')} />
          </div>
        </div>
        {loja === 'Outra' && (
          <div>
            <Rotulo htmlFor="pv-outra">Nome da loja</Rotulo>
            <input id="pv-outra" value={outraLoja} onChange={(e) => setOutraLoja(e.target.value)} className={cn(ent, foco.shu, 'h-9 px-2.5 text-xs')} />
          </div>
        )}
        <div>
          <Rotulo htmlFor="pv-avista">Preço à vista (R$)</Rotulo>
          <input id="pv-avista" inputMode="decimal" value={avista} onChange={(e) => setAvista(e.target.value)} placeholder="R$ 0,00" className={cn(ent, foco.shu, 'h-9 px-3 text-xs font-mono font-medium')} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Rotulo htmlFor="pv-parc" opcional curto>Parcelas</Rotulo>
            <input id="pv-parc" inputMode="numeric" value={parcelas} onChange={(e) => setParcelas(e.target.value)} placeholder="Ex.: 10x" className={cn(ent, foco.shu, 'h-9 px-2.5 text-xs')} />
          </div>
          <div>
            <Rotulo htmlFor="pv-vparc" opcional curto>Valor parcela</Rotulo>
            <input id="pv-vparc" inputMode="decimal" value={valorParcela} onChange={(e) => setValorParcela(e.target.value)} placeholder="R$ 0,00" className={cn(ent, foco.shu, 'h-9 px-2.5 text-xs font-mono')} />
          </div>
        </div>
        <div>
          <Rotulo htmlFor="pv-link" opcional curto>Link do anúncio</Rotulo>
          <input id="pv-link" type="url" value={link} onChange={(e) => setLink(e.target.value)} className={cn(ent, foco.shu, 'h-9 px-2.5 text-xs')} />
        </div>
        <div>
          <Rotulo htmlFor="pv-titulo" opcional curto>Título do anúncio</Rotulo>
          <input id="pv-titulo" value={anuncio} onChange={(e) => setAnuncio(e.target.value)} className={cn(ent, foco.shu, 'h-9 px-2.5 text-xs')} />
        </div>
        {codigo && (
          <label className="flex items-center gap-2 cursor-pointer pt-1">
            <input type="checkbox" checked={conferi} onChange={(e) => setConferi(e.target.checked)} className="w-4 h-4 rounded text-hl-shu border-hl-outline-variant focus:ring-hl-shu/30" />
            <span className="text-xs text-hl-on-surface">Conferi o código <span className="font-mono font-medium text-hl-on-surface-variant">{codigo}</span> no anúncio</span>
          </label>
        )}
        <div className={cn('flex items-center gap-2 px-3 py-2 rounded-xl text-[11px] border', comprado ? 'bg-hl-atencao-container/60 text-hl-atencao border-hl-atencao/30' : 'bg-hl-surface-high/60 text-hl-on-surface-variant border-hl-outline-variant/30')}>
          <span className="material-symbols-outlined text-base" aria-hidden>lock</span>
          <span>{comprado ? 'Este item já foi comprado: não recebe preço novo.' : 'Item já comprado não recebe preço novo.'}</span>
        </div>
        <Erro msg={erro} />
      </form>
    </Modal>
  );
}

// ---------- 3. Nova seção do documento (章) ----------

export interface ServicosSecao {
  inserir: typeof inserirSecaoEm;
  salvar: typeof salvarSecao;
  versoes: typeof listarVersoesSecao;
}
const servicosSecao: ServicosSecao = { inserir: inserirSecaoEm, salvar: salvarSecao, versoes: listarVersoesSecao };

export function ModalSecao({ projetoId, documento, secoes, secao, onFim, servicos = servicosSecao }: {
  projetoId: string; documento: { id: string; titulo: string }; secoes: Secao[]; secao?: Secao;
  onFim: (salvou: boolean) => void; servicos?: ServicosSecao;
}) {
  const ordenadas = secoes.slice().sort((a, b) => a.ordem - b.ordem);
  const [editando, setEditando] = useState<Secao | undefined>(secao);
  const [titulo, setTitulo] = useState(secao?.titulo ?? '');
  const [conteudo, setConteudo] = useState(secao?.conteudo_md ?? '');
  const [posicao, setPosicao] = useState('fim');
  const [aba, setAba] = useState<'escrever' | 'ver'>('escrever');
  const [versoes, setVersoes] = useState<Awaited<ReturnType<typeof listarVersoesSecao>> | null>(null);
  const [abrirVersoes, setAbrirVersoes] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const escolher = (id: string) => {
    const s = ordenadas.find((x) => x.id === id);
    setEditando(s); setTitulo(s?.titulo ?? ''); setConteudo(s?.conteudo_md ?? ''); setVersoes(null); setAbrirVersoes(false);
  };

  const verVersoes = async () => {
    if (!editando) return;
    setAbrirVersoes((v) => !v);
    if (versoes) return;
    try { setVersoes(await servicos.versoes(editando.id)); } catch (e) { setErro(mensagem(e)); setVersoes([]); }
  };

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro(null);
    if (!titulo.trim()) { setErro('Dê um título para a seção.'); return; }
    if (!conteudo.trim()) { setErro('Escreva o conteúdo da seção.'); return; }
    const repetida = ordenadas.find((s) => s.id !== editando?.id && s.titulo.trim().toLowerCase() === titulo.trim().toLowerCase());
    if (repetida) { setErro(`Já existe a seção "${repetida.titulo}". Edite essa seção ou use outro título.`); return; }
    setSalvando(true);
    try {
      if (editando) await servicos.salvar(projetoId, documento.id, { titulo, conteudo_md: conteudo }, editando.id);
      else {
        const pos = posicao === 'fim' ? ordenadas.length : posicao === 'inicio' ? 0 : ordenadas.findIndex((s) => s.id === posicao) + 1;
        await servicos.inserir(projetoId, documento.id, { titulo, conteudo_md: conteudo }, pos);
      }
      onFim(true);
    } catch (x) { setErro(mensagem(x)); setSalvando(false); }
  };

  return (
    <Modal kanji="章" tom="neutro" titulo={editando ? 'Editar seção do documento' : 'Nova seção do documento'} sub="Shō · Capítulo & caderno" onFechar={() => onFim(false)}
      texto={<>Documento: <strong className="text-hl-on-surface">{documento.titulo}</strong>. Editar uma seção guarda a versão anterior; nada é apagado.</>}
      rodape={<Rodape onCancelar={() => onFim(false)} rotulo="Salvar seção" salvando={salvando} form="hl-form-secao" />}>
      <form id="hl-form-secao" onSubmit={enviar} className="p-6 space-y-4">
        {secao === undefined && ordenadas.length > 0 && (
          <div className="flex p-1 bg-hl-surface-low rounded-xl border border-hl-outline-variant/30" role="tablist" aria-label="Nova ou existente">
            <button type="button" role="tab" aria-selected={!editando} onClick={() => escolher('')}
              className={cn('flex-1 py-1.5 text-xs rounded-lg transition-all', !editando ? 'font-semibold bg-hl-card text-hl-primary shadow-sm' : 'font-medium text-hl-on-surface-variant hover:text-hl-on-surface')}>Seção nova</button>
            <button type="button" role="tab" aria-selected={!!editando} onClick={() => escolher(ordenadas[0].id)}
              className={cn('flex-1 py-1.5 text-xs rounded-lg transition-all', editando ? 'font-semibold bg-hl-card text-hl-primary shadow-sm' : 'font-medium text-hl-on-surface-variant hover:text-hl-on-surface')}>Editar uma seção</button>
          </div>
        )}
        {editando && secao === undefined && (
          <div>
            <Rotulo htmlFor="sc-qual">Seção</Rotulo>
            <select id="sc-qual" value={editando.id} onChange={(e) => escolher(e.target.value)} className={cn(ent, foco.primario, 'h-10 px-3.5 text-xs')}>
              {ordenadas.map((s, i) => <option key={s.id} value={s.id}>{i + 1}. {s.titulo}</option>)}
            </select>
          </div>
        )}
        <div>
          <Rotulo htmlFor="sc-titulo">Título da seção</Rotulo>
          <input id="sc-titulo" value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Ex.: Topologia de VLANs e isolamento" className={cn(ent, foco.primario, 'h-10 px-3.5 text-sm')} />
        </div>
        {!editando && (
          <div>
            <Rotulo htmlFor="sc-pos">Posição</Rotulo>
            <select id="sc-pos" value={posicao} onChange={(e) => setPosicao(e.target.value)} className={cn(ent, foco.primario, 'h-10 px-3.5 text-xs')}>
              <option value="fim">No fim do documento</option>
              <option value="inicio">No início do documento</option>
              {ordenadas.slice(0, -1).map((s) => <option key={s.id} value={s.id}>Após {s.titulo}</option>)}
            </select>
          </div>
        )}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label htmlFor="sc-conteudo" className="text-xs font-semibold text-hl-on-surface">Conteúdo em Markdown</label>
            <div className="flex items-center bg-hl-surface-high rounded-lg p-0.5 border border-hl-outline-variant/30" role="tablist">
              {(['escrever', 'ver'] as const).map((a) => (
                <button key={a} type="button" role="tab" aria-selected={aba === a} onClick={() => setAba(a)}
                  className={cn('px-2.5 py-0.5 text-[11px] rounded transition-colors', aba === a ? 'font-semibold bg-hl-card text-hl-primary shadow-sm' : 'font-medium text-hl-on-surface-variant hover:text-hl-on-surface')}>
                  {a === 'escrever' ? 'Escrever' : 'Ver como fica'}
                </button>
              ))}
            </div>
          </div>
          {aba === 'escrever' ? (
            <textarea id="sc-conteudo" rows={6} value={conteudo} onChange={(e) => setConteudo(e.target.value)} placeholder="## Use ## para subtítulos, listas com -"
              className={cn(ent, foco.primario, 'p-3.5 font-mono text-xs resize-y min-h-[9rem]')} />
          ) : (
            <div className="min-h-[9rem] max-h-72 overflow-y-auto rounded-xl border border-hl-outline-variant bg-hl-card p-3.5 text-sm">
              {conteudo.trim() ? <Markdown texto={conteudo} /> : <p className="text-xs text-hl-on-surface-variant italic">Nada escrito ainda.</p>}
            </div>
          )}
        </div>
        <div className="pt-1">
          {editando ? (
            <button type="button" onClick={verVersoes} aria-expanded={abrirVersoes} className="inline-flex items-center gap-1.5 text-xs text-hl-primary hover:underline">
              <span className="material-symbols-outlined text-sm" aria-hidden>history</span>Ver versões anteriores
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-xs text-hl-on-surface-variant/60 cursor-not-allowed select-none">
              <span className="material-symbols-outlined text-sm" aria-hidden>history</span>Ver versões anteriores
              <span className="text-[11px] font-mono">(só aparece ao editar)</span>
            </span>
          )}
          {abrirVersoes && (
            <div className="mt-2 rounded-xl border border-hl-outline-variant/50 bg-hl-surface-low p-2 space-y-1.5 max-h-48 overflow-y-auto">
              {!versoes ? <div className="h-10 rounded-lg bg-hl-surface-high animate-pulse" /> : versoes.length === 0 ? (
                <p className="text-[11px] text-hl-on-surface-variant px-1">Nenhuma versão anterior: esta seção ainda não foi alterada.</p>
              ) : versoes.map((v) => (
                <div key={v.id} className="flex items-center justify-between gap-2 rounded-lg bg-hl-card border border-hl-outline-variant/30 px-2.5 py-1.5 text-[11px]">
                  <div className="min-w-0">
                    <div className="font-mono text-hl-on-surface-variant">{new Date(v.guardada_em).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })} · {v.motivo}</div>
                    <div className="truncate text-hl-on-surface">{v.titulo}</div>
                  </div>
                  <button type="button" onClick={() => { setTitulo(v.titulo); setConteudo(v.conteudo_md); setAba('ver'); }}
                    className="shrink-0 text-hl-primary font-semibold hover:underline">Usar este texto</button>
                </div>
              ))}
            </div>
          )}
        </div>
        <Erro msg={erro} />
      </form>
    </Modal>
  );
}

// ---------- Decisão ou mudança (記) — 09/12/2026 ----------

export function ModalDecisao({ projetoId, decisao, onFim }: { projetoId: string; decisao?: Decisao; onFim: (salvou: boolean) => void }) {
  const [data, setData] = useState(decisao?.data ?? hojeISO());
  const [titulo, setTitulo] = useState(decisao?.titulo ?? '');
  const [oQue, setOQue] = useState(decisao?.o_que_mudou ?? '');
  const [porque, setPorque] = useState(decisao?.porque ?? '');
  const [afetados, setAfetados] = useState(decisao?.afetados ?? '');
  const [publicacao, setPublicacao] = useState(decisao?.publicacao ?? '');
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const t = (s: string) => s.trim() || null;

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro(null);
    if (!data) { setErro('Informe a data.'); return; }
    if (!titulo.trim()) { setErro('Dê um título curto para a decisão.'); return; }
    setSalvando(true);
    try {
      await salvarDecisao(projetoId, { data, titulo, o_que_mudou: t(oQue), porque: t(porque), afetados: t(afetados), publicacao: t(publicacao), origem: decisao?.origem ?? 'manual' }, decisao?.id);
      onFim(true);
    } catch (x) { setErro(mensagem(x)); setSalvando(false); }
  };

  return (
    <Modal kanji="記" titulo={decisao ? 'Editar decisão' : 'Nova decisão ou mudança'} sub="Ki · Registro do projeto"
      texto="Anote o que mudou no projeto e por quê, para lembrar depois."
      onFechar={() => onFim(false)}
      rodape={<Rodape onCancelar={() => onFim(false)} rotulo={decisao ? 'Salvar' : 'Registrar'} salvando={salvando} form="hl-form-decisao" />}>
      <form id="hl-form-decisao" onSubmit={enviar} className="p-6 space-y-4">
        <div className="grid grid-cols-[9.5rem_1fr] gap-3">
          <div>
            <Rotulo htmlFor="dc-data">Data</Rotulo>
            <input id="dc-data" type="date" value={data} onChange={(e) => setData(e.target.value)} className={cn(ent, foco.primario, 'h-10 px-3 text-sm')} />
          </div>
          <div>
            <Rotulo htmlFor="dc-pub" opcional curto>Publicação</Rotulo>
            <input id="dc-pub" value={publicacao} onChange={(e) => setPublicacao(e.target.value)} placeholder="Ex.: dez09-v1" className={cn(ent, foco.primario, 'h-10 px-3.5 text-sm font-mono')} />
          </div>
        </div>
        <div>
          <Rotulo htmlFor="dc-titulo">Título</Rotulo>
          <input id="dc-titulo" value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Ex.: Mac mini vira o computador principal" className={cn(ent, foco.primario, 'h-10 px-3.5 text-sm')} />
        </div>
        <div>
          <Rotulo htmlFor="dc-oque" opcional>O que mudou</Rotulo>
          <textarea id="dc-oque" rows={3} value={oQue} onChange={(e) => setOQue(e.target.value)} className={cn(ent, foco.primario, 'p-3 text-sm')} />
        </div>
        <div>
          <Rotulo htmlFor="dc-porque" opcional>Por quê</Rotulo>
          <textarea id="dc-porque" rows={2} value={porque} onChange={(e) => setPorque(e.target.value)} className={cn(ent, foco.primario, 'p-3 text-sm')} />
        </div>
        <div>
          <Rotulo htmlFor="dc-afet" opcional>O que foi afetado</Rotulo>
          <textarea id="dc-afet" rows={2} value={afetados} onChange={(e) => setAfetados(e.target.value)} placeholder="Itens, etapas, documentos, telas…" className={cn(ent, foco.primario, 'p-3 text-sm')} />
        </div>
        {decisao?.origem === 'claude' && <p className="text-[11px] text-hl-on-surface-variant">Lançada pelo Claude; você pode corrigir qualquer campo.</p>}
        <Erro msg={erro} />
      </form>
    </Modal>
  );
}
