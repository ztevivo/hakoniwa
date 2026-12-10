'use client';

// Catálogo v2 do Homelab (desenhos do Stitch "Catálogo de produtos por função v2" e "Produto do catálogo v2",
// 11/11/2026): peças comuns — mundos, nomes das lojas, foto do produto, modal "Nova função" e a gaveta
// "Editar produto".

import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { MUNDOS } from '@/lib/homelab/importacao/modelos';
import { salvarFuncao, salvarProduto } from '@/lib/supabase/homelab-catalogo';
import type { EstimativaProduto, Funcao, Loja, Produto } from '@/types/homelab';

export { MUNDOS };
export const ICONE_MUNDO: Record<string, string> = {
  Rede: 'router', Servidores: 'dns', Armazenamento: 'hard_drive', Energia: 'bolt', 'Automação': 'home_iot_device',
  IA: 'neurology', Jogos: 'sports_esports', Rack: 'shelves',
};
export const NOME_LOJA: Record<Loja, string> = { amazon: 'Amazon', mercadolivre: 'Mercado Livre', aliexpress: 'AliExpress', outra: 'Outra loja' };
export const SIGLA_LOJA: Record<Loja, string> = { amazon: 'AMZ', mercadolivre: 'MELI', aliexpress: 'ALI', outra: 'LOJA' };

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
export const reais = (v: number | null | undefined) => (v == null ? 'R$ —' : brl.format(v));
export const fmtDia = (iso: string | null | undefined) => {
  if (!iso) return '—';
  const d = iso.slice(0, 10);
  const hoje = new Date();
  const h = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-${String(hoje.getDate()).padStart(2, '0')}`;
  if (d === h) return 'hoje';
  const dias = Math.round((new Date(h).getTime() - new Date(d).getTime()) / 86400000);
  if (dias === 1) return 'ontem';
  if (dias > 1 && dias < 8) return `há ${dias} dias`;
  return d.split('-').reverse().join('/');
};

/** Resumo das estimativas de um produto (todas as lojas): média das médias, mínimo, máximo, coletas e a última. */
export function resumoEstimativa(es: EstimativaProduto[]) {
  if (!es.length) return null;
  const media = Math.round((es.reduce((s, e) => s + e.media, 0) / es.length) * 100) / 100;
  const ultima = es.reduce((u, e) => (e.ultima > u.ultima ? e : u), es[0]);
  return { media, minimo: Math.min(...es.map((e) => e.minimo)), maximo: Math.max(...es.map((e) => e.maximo)), coletas: es.reduce((s, e) => s + e.coletas, 0), ultima: ultima.ultima, lojaUltima: ultima.loja };
}

/** Foto do produto ou o quadro vazio do desenho. */
export function FotoProduto({ url, tamanho = 'sm', className }: { url?: string; tamanho?: 'sm' | 'lg'; className?: string }) {
  return (
    <div className={cn('shrink-0 rounded-xl border border-hl-outline-variant/60 bg-hl-surface-low overflow-hidden flex items-center justify-center',
      tamanho === 'lg' ? 'w-full aspect-square max-w-[220px]' : 'w-12 h-12', className)}>
      {url ? <img src={url} alt="" className="w-full h-full object-cover" /> // eslint-disable-line @next/next/no-img-element
        : <span className={cn('material-symbols-outlined text-hl-on-surface-variant/50', tamanho === 'lg' ? 'text-4xl' : 'text-xl')} aria-hidden>photo_camera</span>}
    </div>
  );
}

const ent = 'w-full rounded-xl border border-hl-outline-variant bg-hl-card text-hl-on-surface placeholder:text-hl-on-surface-variant/50 focus:outline-none focus:ring-2 focus:ring-hl-primary/20 focus:border-hl-primary';
const rot = 'block text-[11px] font-mono text-hl-on-surface mb-1.5';

function useEsc(fn: () => void) {
  useEffect(() => {
    const f = (e: KeyboardEvent) => { if (e.key === 'Escape') fn(); };
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  }, [fn]);
}

// ---------- Modal "Nova função no catálogo" ----------

export function ModalFuncao({ funcao, onFim, salvar = salvarFuncao }: { funcao?: Funcao; onFim: (id: string | null) => void; salvar?: typeof salvarFuncao }) {
  const [nome, setNome] = useState(funcao?.nome ?? '');
  const [mundo, setMundo] = useState(funcao?.mundo ?? MUNDOS[0]);
  const [descricao, setDescricao] = useState(funcao?.descricao ?? '');
  const [unidade, setUnidade] = useState(funcao?.unidade ?? 'un');
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  useEsc(() => onFim(null));
  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nome.trim()) { setErro('Dê um nome para a função.'); return; }
    setSalvando(true); setErro(null);
    try { onFim(await salvar({ nome, mundo, descricao: descricao.trim() || null, unidade }, funcao?.id)); }
    catch (x) { setErro(x instanceof Error ? x.message : 'Não deu para salvar.'); setSalvando(false); }
  };
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-3 bg-hl-on-surface/20" role="dialog" aria-modal="true" aria-labelledby="fn-titulo" onClick={() => onFim(null)}>
      <form onSubmit={enviar} onClick={(e) => e.stopPropagation()} className="w-full max-w-sm rounded-2xl border border-hl-outline-variant bg-hl-card shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-hl-outline-variant/60 bg-hl-surface-low">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-hl-shu" aria-hidden />
            <h2 id="fn-titulo" className="text-sm font-bold text-hl-on-surface">{funcao ? 'Editar função' : 'Nova função no catálogo'}</h2>
          </div>
          <button type="button" onClick={() => onFim(null)} aria-label="Fechar" className="text-hl-on-surface-variant hover:text-hl-on-surface"><span className="material-symbols-outlined text-lg" aria-hidden>close</span></button>
        </div>
        <div className="p-5 space-y-4">
          <div>
            <label htmlFor="fn-nome" className={rot}>Nome da função <span className="text-hl-shu">*</span></label>
            <input id="fn-nome" value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Switch gerenciável 8p PoE" className={cn(ent, 'h-9 px-3 text-xs')} />
          </div>
          <div>
            <label htmlFor="fn-mundo" className={rot}>Mundo técnico <span className="text-hl-shu">*</span></label>
            <select id="fn-mundo" value={mundo} onChange={(e) => setMundo(e.target.value)} className={cn(ent, 'h-9 px-3 text-xs')}>
              {MUNDOS.map((m) => <option key={m}>{m}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="fn-desc" className={rot}>Descrição curta do que faz</label>
            <textarea id="fn-desc" rows={2} value={descricao} onChange={(e) => setDescricao(e.target.value)} placeholder="Equipamento para distribuição de portas com 802.1Q e PoE+…" className={cn(ent, 'px-3 py-2 text-xs resize-none')} />
          </div>
          <fieldset>
            <legend className={rot}>Unidade / tipo de aplicação</legend>
            <div className="grid grid-cols-2 gap-2">
              {([['un', 'Unidade física'], ['kit', 'Kit / par']] as const).map(([v, r]) => (
                <label key={v} className={cn('flex items-center gap-2 rounded-xl border px-3 py-2 text-xs cursor-pointer', unidade === v ? 'border-hl-primary bg-hl-primary-container/30 text-hl-on-surface font-medium' : 'border-hl-outline-variant text-hl-on-surface-variant')}>
                  <input type="radio" name="fn-un" value={v} checked={unidade === v} onChange={() => setUnidade(v)} className="text-hl-primary focus:ring-hl-primary" />{r}
                </label>
              ))}
            </div>
          </fieldset>
          {erro && <p role="alert" className="text-xs text-hl-erro">{erro}</p>}
        </div>
        <div className="flex justify-end gap-2 px-5 pb-5">
          <button type="button" onClick={() => onFim(null)} className="px-3 py-1.5 rounded-lg border border-hl-outline-variant text-xs font-medium text-hl-on-surface-variant hover:text-hl-on-surface">Cancelar</button>
          <button type="submit" disabled={salvando} className="px-4 py-1.5 rounded-lg bg-hl-primary text-white text-xs font-semibold hover:bg-hl-primary-hover disabled:opacity-50">{funcao ? 'Salvar função' : 'Criar função'}</button>
        </div>
      </form>
    </div>
  );
}

// ---------- Gaveta "Editar produto" ----------

export function lerReais(s: string): number | null {
  const t = s.trim().replace(/[R$\s]/g, '');
  if (!t) return null;
  const n = Number(t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : NaN;
}

export function GavetaProduto({ produto, funcoes, funcaoInicial, fotoUrl, onFim, onNovaFuncao, onFoto, salvar = salvarProduto }: {
  produto?: Produto; funcoes: Funcao[]; funcaoInicial?: string; fotoUrl?: string;
  onFim: (id: string | null) => void; onNovaFuncao: () => void;
  onFoto?: (arquivo: File | null) => Promise<void>; salvar?: typeof salvarProduto;
}) {
  const [funcaoId, setFuncaoId] = useState(produto?.funcao_id ?? funcaoInicial ?? '');
  const [marca, setMarca] = useState(produto?.marca ?? '');
  const [modelo, setModelo] = useState(produto?.modelo ?? '');
  const [codigo, setCodigo] = useState(produto?.codigo_conferir ?? '');
  const [alvo, setAlvo] = useState(produto?.preco_alvo != null ? produto.preco_alvo.toFixed(2).replace('.', ',') : '');
  const [specs, setSpecs] = useState<[string, string][]>(produto?.especificacoes?.length ? produto.especificacoes : [['', '']]);
  const [obs, setObs] = useState(produto?.obs ?? '');
  const [salvando, setSalvando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const arquivo = useRef<HTMLInputElement>(null);
  useEsc(() => onFim(null));
  const funcao = funcoes.find((f) => f.id === funcaoId);

  const foto = async (f: File | null) => {
    if (!onFoto) return;
    setEnviando(true); setErro(null);
    try { await onFoto(f); } catch (x) { setErro(x instanceof Error ? x.message : 'Não deu para enviar a foto.'); } finally { setEnviando(false); }
  };

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro(null);
    const pa = lerReais(alvo);
    if (!funcaoId) { setErro('Escolha a função do produto.'); return; }
    if (!marca.trim() || !modelo.trim()) { setErro('Marca e modelo são obrigatórios.'); return; }
    if (pa !== null && Number.isNaN(pa)) { setErro('Preço-alvo inválido (ex.: 380,00).'); return; }
    setSalvando(true);
    try {
      onFim(await salvar({
        funcao_id: funcaoId, marca, modelo, codigo_conferir: codigo.trim() || null, preco_alvo: pa,
        especificacoes: specs.map(([k, v]) => [k.trim(), v.trim()] as [string, string]).filter(([k, v]) => k || v), obs: obs.trim() || null,
      }, produto?.id));
    } catch (x) { setErro(x instanceof Error ? x.message : 'Não deu para salvar.'); setSalvando(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-hl-on-surface/25 backdrop-blur-[2px]" role="dialog" aria-modal="true" aria-labelledby="gp-titulo" onClick={() => onFim(null)}>
      <form onSubmit={enviar} onClick={(e) => e.stopPropagation()} className="w-full max-w-md h-full bg-hl-card shadow-2xl flex flex-col border-l border-hl-outline-variant">
        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-hl-outline-variant bg-hl-surface-low">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-hl-primary-container/50 border border-hl-primary/20 flex items-center justify-center text-hl-primary"><span className="material-symbols-outlined" aria-hidden>edit_note</span></span>
            <div>
              <h2 id="gp-titulo" className="text-base font-bold text-hl-on-surface">{produto ? 'Editar produto' : 'Novo produto'}</h2>
              <p className="text-[11px] font-mono text-hl-on-surface-variant">{produto ? produto.modelo : 'sem modelo ainda'} · Catálogo Hakoniwa</p>
            </div>
          </div>
          <button type="button" onClick={() => onFim(null)} aria-label="Fechar" className="text-hl-on-surface-variant hover:text-hl-on-surface p-1"><span className="material-symbols-outlined" aria-hidden>close</span></button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5 text-xs">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="gp-funcao" className="text-[11px] font-mono text-hl-on-surface">Função no catálogo <span className="text-hl-shu">*</span></label>
              <button type="button" onClick={onNovaFuncao} className="text-[11px] font-mono text-hl-primary hover:underline">+ nova função</button>
            </div>
            <select id="gp-funcao" value={funcaoId} onChange={(e) => setFuncaoId(e.target.value)} className={cn(ent, 'h-9 px-3 text-xs')}>
              <option value="">Escolha a função…</option>
              {funcoes.map((f) => <option key={f.id} value={f.id}>{f.nome}{f.mundo ? ` (${f.mundo})` : ''}</option>)}
            </select>
            {funcao?.mundo && <p className="mt-1 text-[10px] text-hl-on-surface-variant font-mono">Mundo técnico: {funcao.mundo} (vem da função)</p>}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="gp-marca" className={rot}>Marca <span className="text-hl-shu">*</span></label>
              <input id="gp-marca" value={marca} onChange={(e) => setMarca(e.target.value)} className={cn(ent, 'h-9 px-3 text-xs')} />
            </div>
            <div>
              <label htmlFor="gp-modelo" className={rot}>Modelo <span className="text-hl-shu">*</span></label>
              <input id="gp-modelo" value={modelo} onChange={(e) => setModelo(e.target.value)} className={cn(ent, 'h-9 px-3 text-xs font-mono')} />
            </div>
          </div>
          <div className="rounded-xl border border-hl-shu/30 bg-hl-shu-container/40 p-3 space-y-2">
            <div className="flex items-center justify-between">
              <label htmlFor="gp-codigo" className="flex items-center gap-1.5 text-[11px] font-mono text-hl-shu"><span className="material-symbols-outlined text-sm" aria-hidden>warning</span>Código para conferir no anúncio</label>
              <span className="text-[9px] font-mono font-bold uppercase px-1.5 py-0.5 rounded bg-hl-shu text-white">Aviso crítico</span>
            </div>
            <textarea id="gp-codigo" rows={2} value={codigo} onChange={(e) => setCodigo(e.target.value)} placeholder="Ex.: XNB 720 BI (bivolt). Não confundir com o XNB 720 monovolt."
              className={cn(ent, 'px-3 py-2 text-xs font-mono resize-y bg-white')} />
            <p className="text-[10px] text-hl-on-surface-variant font-mono">Aparece em destaque para evitar comprar o modelo errado.</p>
          </div>
          <div>
            <span className={rot}>Foto do produto</span>
            <div className="flex items-center gap-3 rounded-xl border border-hl-outline-variant bg-hl-surface-low p-3">
              <FotoProduto url={fotoUrl} />
              <div className="flex-1 min-w-0">
                <div className="text-xs font-medium text-hl-on-surface">{fotoUrl ? 'Foto enviada' : 'Nenhuma foto enviada'}</div>
                <div className="text-[10px] font-mono text-hl-on-surface-variant">{produto ? 'JPG, PNG ou WebP até 2 MB · quadrada (300×300)' : 'Salve o produto para enviar a foto'}</div>
              </div>
              {produto && onFoto && (
                <>
                  <input ref={arquivo} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" aria-label="Escolher foto" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) foto(f); }} />
                  <button type="button" disabled={enviando} onClick={() => arquivo.current?.click()} className="px-3 py-1.5 rounded-lg border border-hl-primary/30 text-hl-primary text-xs font-medium bg-white hover:bg-hl-primary-container/30 disabled:opacity-50">{enviando ? 'Enviando…' : 'Alterar'}</button>
                  {fotoUrl && <button type="button" disabled={enviando} onClick={() => foto(null)} aria-label="Remover foto" className="text-hl-on-surface-variant hover:text-hl-erro"><span className="material-symbols-outlined text-lg" aria-hidden>delete</span></button>}
                </>
              )}
            </div>
          </div>
          <div>
            <label htmlFor="gp-alvo" className={rot}>Preço-alvo de compra (R$)</label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-hl-on-surface-variant font-mono">R$</span>
              <input id="gp-alvo" inputMode="decimal" value={alvo} onChange={(e) => setAlvo(e.target.value)} placeholder="0,00" className={cn(ent, 'h-9 pl-9 pr-3 text-xs font-mono')} />
            </div>
            <p className="mt-1 text-[10px] text-hl-on-surface-variant font-mono">Referência para os itens de projeto que usam este produto.</p>
          </div>
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-mono text-hl-on-surface">Especificações técnicas</span>
              <button type="button" onClick={() => setSpecs([...specs, ['', '']])} className="text-[11px] font-mono text-hl-primary hover:underline">+ Adicionar linha</button>
            </div>
            <div className="space-y-2">
              {specs.map(([k, v], i) => (
                <div key={i} className="flex items-center gap-2">
                  <input aria-label={`Parâmetro ${i + 1}`} value={k} onChange={(e) => setSpecs(specs.map((s, j) => (j === i ? [e.target.value, s[1]] : s)))} placeholder="Parâmetro" className={cn(ent, 'h-9 px-2.5 text-xs font-mono w-[38%]')} />
                  <input aria-label={`Valor ${i + 1}`} value={v} onChange={(e) => setSpecs(specs.map((s, j) => (j === i ? [s[0], e.target.value] : s)))} placeholder="Valor" className={cn(ent, 'h-9 px-2.5 text-xs flex-1')} />
                  <button type="button" onClick={() => setSpecs(specs.filter((_, j) => j !== i))} aria-label={`Tirar linha ${i + 1}`} className="text-hl-on-surface-variant hover:text-hl-erro"><span className="material-symbols-outlined text-base" aria-hidden>close</span></button>
                </div>
              ))}
            </div>
          </div>
          <div>
            <label htmlFor="gp-obs" className={rot}>Observações técnicas de bancada</label>
            <textarea id="gp-obs" rows={3} value={obs} onChange={(e) => setObs(e.target.value)} className={cn(ent, 'px-3 py-2 text-xs resize-y')} />
          </div>
          {erro && <p role="alert" className="rounded-xl border border-hl-erro/30 bg-hl-erro-container/60 px-3 py-2 text-xs text-hl-erro">{erro}</p>}
        </div>
        <div className="flex items-center justify-end gap-2 px-5 py-4 border-t border-hl-outline-variant bg-hl-surface-low">
          <button type="button" onClick={() => onFim(null)} className="px-4 py-2 rounded-xl border border-hl-outline-variant bg-white text-xs font-medium text-hl-on-surface-variant hover:text-hl-on-surface">Cancelar</button>
          <button type="submit" disabled={salvando} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-hl-primary text-white text-xs font-semibold hover:bg-hl-primary-hover disabled:opacity-50">
            <span className="material-symbols-outlined text-base" aria-hidden>check</span>Salvar produto
          </button>
        </div>
      </form>
    </div>
  );
}
