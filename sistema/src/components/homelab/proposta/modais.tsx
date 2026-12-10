'use client';

// Modais da tela "Projeto de cliente · Proposta técnica" (Stitch, 11/11/2026): nova necessidade (função do
// catálogo, quantidade, cômodo e os dois produtos) e serviço de mão de obra.

import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';
import type { Catalogo } from '@/lib/supabase/homelab-catalogo';
import type { MaoObra, Necessidade } from '@/types/homelab';
import { lerReais, reais, resumoEstimativa } from '@/components/homelab/catalogo/comum';

const ent = 'w-full rounded-xl border border-hl-outline-variant bg-hl-card text-xs text-hl-on-surface placeholder:text-hl-on-surface-variant/50 focus:outline-none focus:ring-2 focus:ring-hl-primary/20 focus:border-hl-primary';
const rot = 'block text-[11px] font-medium text-hl-on-surface-variant mb-1';

function Moldura({ titulo, sub, onFechar, children, rodape, onEnviar }: { titulo: string; sub: string; onFechar: () => void; children: React.ReactNode; rodape: React.ReactNode; onEnviar: (e: React.FormEvent) => void }) {
  useEffect(() => {
    const f = (e: KeyboardEvent) => { if (e.key === 'Escape') onFechar(); };
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  }, [onFechar]);
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-3 bg-hl-on-surface/25" role="dialog" aria-modal="true" aria-labelledby="pp-modal" onClick={onFechar}>
      <form onSubmit={onEnviar} onClick={(e) => e.stopPropagation()} className="w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-2xl border-2 border-dashed border-hl-outline-variant bg-hl-card p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between gap-3 border-b border-hl-outline-variant/60 pb-3">
          <h2 id="pp-modal" className="text-sm font-bold text-hl-on-surface uppercase tracking-wide">{titulo}</h2>
          <span className="text-[10px] font-mono text-hl-on-surface-variant">{sub}</span>
        </div>
        {children}
        <div className="flex justify-end gap-2 pt-1">{rodape}</div>
      </form>
    </div>
  );
}

export function ModalNecessidade({ catalogo, comodos, necessidade, onFim, onSalvar }: {
  catalogo: Catalogo; comodos: string[]; necessidade?: Necessidade;
  onFim: () => void; onSalvar: (d: Omit<Necessidade, 'id' | 'projeto_id' | 'chave' | 'comprado' | 'comprado_em'>) => Promise<void>;
}) {
  const [funcaoId, setFuncaoId] = useState(necessidade?.funcao_id ?? '');
  const [descricao, setDescricao] = useState(necessidade?.descricao ?? '');
  const [qtd, setQtd] = useState(String(necessidade?.qtd ?? 1));
  const [comodo, setComodo] = useState(necessidade?.comodo ?? comodos[0] ?? '');
  const [rec, setRec] = useState(necessidade?.produto_recomendado_id ?? '');
  const [eco, setEco] = useState(necessidade?.produto_economico_id ?? '');
  const [obs, setObs] = useState(necessidade?.obs ?? '');
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const funcao = catalogo.funcoes.find((f) => f.id === funcaoId);
  const produtos = catalogo.produtos.filter((p) => p.funcao_id === funcaoId);
  const est = (id: string) => resumoEstimativa(catalogo.estimativas.filter((e) => e.produto_id === id));
  const rotulo = (id: string) => { const p = catalogo.produtos.find((x) => x.id === id); const e = est(id); return p ? `${p.marca} ${p.modelo}${e ? ` · ${reais(e.media)}` : ''}` : ''; };

  const trocarFuncao = (id: string) => {
    setFuncaoId(id); setRec(''); setEco('');
    const ps = catalogo.produtos.filter((p) => p.funcao_id === id);
    const com = ps.map((p) => ({ p, e: est(p.id) })).filter((x) => x.e).sort((a, b) => a.e!.media - b.e!.media);
    // sugestão: o primeiro produto da função como recomendado e o de menor estimativa como econômico (se for outro)
    if (ps[0]) setRec(ps[0].id);
    if (com[0] && com[0].p.id !== ps[0]?.id) setEco(com[0].p.id);
  };

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = parseInt(qtd, 10);
    if (!funcaoId && !descricao.trim()) { setErro('Escolha a função do catálogo ou escreva a descrição.'); return; }
    if (!Number.isInteger(q) || q < 1) { setErro('Quantidade: número inteiro a partir de 1.'); return; }
    setSalvando(true); setErro(null);
    try {
      await onSalvar({ funcao_id: funcaoId || null, descricao: descricao.trim() || null, mundo: funcao?.mundo ?? necessidade?.mundo ?? null, comodo: comodo.trim() || null, qtd: q,
        produto_recomendado_id: rec || null, produto_economico_id: eco || null, ordem: necessidade?.ordem ?? 0, obs: obs.trim() || null });
    } catch (x) { setErro(x instanceof Error ? x.message : 'Não deu para salvar.'); setSalvando(false); }
  };

  return (
    <Moldura titulo={necessidade ? 'Editar necessidade' : 'Nova necessidade no projeto (ref. catálogo)'} sub="Proposta técnica" onFechar={onFim} onEnviar={enviar}
      rodape={<>
        <button type="button" onClick={onFim} className="px-3 py-1.5 text-xs text-hl-on-surface-variant hover:text-hl-on-surface">Cancelar</button>
        <button type="submit" disabled={salvando} className="px-4 py-1.5 rounded-lg bg-hl-primary text-white text-xs font-semibold hover:bg-hl-primary-hover disabled:opacity-50">{necessidade ? 'Salvar' : 'Adicionar ao projeto'}</button>
      </>}>
      <div>
        <label htmlFor="nc-funcao" className={rot}>Escolher função do catálogo</label>
        <select id="nc-funcao" value={funcaoId} onChange={(e) => trocarFuncao(e.target.value)} className={cn(ent, 'h-9 px-3')}>
          <option value="">Sem função (descreva abaixo)</option>
          {catalogo.funcoes.map((f) => <option key={f.id} value={f.id}>{f.nome}{f.mundo ? ` (${f.mundo})` : ''}</option>)}
        </select>
      </div>
      {!funcaoId && (
        <div>
          <label htmlFor="nc-desc" className={rot}>Descrição</label>
          <input id="nc-desc" value={descricao} onChange={(e) => setDescricao(e.target.value)} className={cn(ent, 'h-9 px-3')} />
        </div>
      )}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="nc-qtd" className={rot}>Quantidade</label>
          <input id="nc-qtd" type="number" min={1} value={qtd} onChange={(e) => setQtd(e.target.value)} className={cn(ent, 'h-9 px-3 font-mono')} />
        </div>
        <div>
          <label htmlFor="nc-comodo" className={rot}>Cômodo de destino</label>
          <input id="nc-comodo" list="nc-comodos" value={comodo} onChange={(e) => setComodo(e.target.value)} placeholder="Ex.: Escritório (rack)" className={cn(ent, 'h-9 px-3')} />
          <datalist id="nc-comodos">{comodos.map((c) => <option key={c} value={c} />)}</datalist>
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label htmlFor="nc-rec" className={rot}>Produto recomendado</label>
          <select id="nc-rec" value={rec} onChange={(e) => setRec(e.target.value)} disabled={!funcaoId} className={cn(ent, 'h-9 px-3 bg-hl-surface-low')}>
            <option value="">—</option>{produtos.map((p) => <option key={p.id} value={p.id}>{rotulo(p.id)}</option>)}
          </select>
          {funcaoId && <a href="/homelab/catalogo" target="_blank" rel="noreferrer" className="mt-1 inline-block text-[10px] text-hl-primary hover:underline">Explorar o catálogo de {funcao?.nome ?? 'produtos'} →</a>}
        </div>
        <div>
          <label htmlFor="nc-eco" className={rot}>Produto econômico</label>
          <select id="nc-eco" value={eco} onChange={(e) => setEco(e.target.value)} disabled={!funcaoId} className={cn(ent, 'h-9 px-3 bg-hl-surface-low')}>
            <option value="">— (usa o recomendado)</option>{produtos.map((p) => <option key={p.id} value={p.id}>{rotulo(p.id)}</option>)}
          </select>
          <p className="mt-1 text-[10px] text-hl-on-surface-variant">Estimativa pela média das coletas dos últimos 90 dias.</p>
        </div>
      </div>
      <div>
        <label htmlFor="nc-obs" className={rot}>Observação (aparece só para você)</label>
        <input id="nc-obs" value={obs} onChange={(e) => setObs(e.target.value)} className={cn(ent, 'h-9 px-3')} />
      </div>
      {funcaoId && produtos.length === 0 && <p className="text-xs text-hl-atencao">Esta função ainda não tem produtos no catálogo.</p>}
      {erro && <p role="alert" className="text-xs text-hl-erro">{erro}</p>}
    </Moldura>
  );
}

export function ModalMaoObra({ servico, onFim, onSalvar }: {
  servico?: MaoObra; onFim: () => void; onSalvar: (d: Omit<MaoObra, 'id' | 'projeto_id' | 'chave'>) => Promise<void>;
}) {
  const [nome, setNome] = useState(servico?.servico ?? '');
  const [descricao, setDescricao] = useState(servico?.descricao ?? '');
  const [entrega, setEntrega] = useState(servico?.entrega ?? '');
  const [cobranca, setCobranca] = useState<'fechado' | 'horas'>(servico?.cobranca ?? 'fechado');
  const [valor, setValor] = useState(servico?.valor_fechado != null ? String(servico.valor_fechado).replace('.', ',') : '');
  const [horas, setHoras] = useState(servico?.horas != null ? String(servico.horas).replace('.', ',') : '');
  const [valorHora, setValorHora] = useState(servico?.valor_hora != null ? String(servico.valor_hora).replace('.', ',') : '');
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nome.trim()) { setErro('Dê um nome ao serviço.'); return; }
    const vf = lerReais(valor), h = lerReais(horas), vh = lerReais(valorHora);
    if ([vf, h, vh].some((x) => x !== null && Number.isNaN(x))) { setErro('Valores inválidos (use 1.500,00).'); return; }
    setSalvando(true); setErro(null);
    try {
      await onSalvar({ servico: nome.trim(), descricao: descricao.trim() || null, entrega: entrega.trim() || null, cobranca,
        valor_fechado: cobranca === 'fechado' ? vf : null, horas: cobranca === 'horas' ? h : null, valor_hora: cobranca === 'horas' ? vh : null, ordem: servico?.ordem ?? 0 });
    } catch (x) { setErro(x instanceof Error ? x.message : 'Não deu para salvar.'); setSalvando(false); }
  };
  return (
    <Moldura titulo={servico ? 'Editar serviço' : 'Novo serviço de mão de obra'} sub="Serviços profissionais" onFechar={onFim} onEnviar={enviar}
      rodape={<>
        <button type="button" onClick={onFim} className="px-3 py-1.5 text-xs text-hl-on-surface-variant hover:text-hl-on-surface">Cancelar</button>
        <button type="submit" disabled={salvando} className="px-4 py-1.5 rounded-lg bg-hl-primary text-white text-xs font-semibold hover:bg-hl-primary-hover disabled:opacity-50">Salvar serviço</button>
      </>}>
      <div>
        <label htmlFor="mo-nome" className={rot}>Etapa / serviço</label>
        <input id="mo-nome" value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Organização de rack e cabeamento" className={cn(ent, 'h-9 px-3')} />
      </div>
      <div>
        <label htmlFor="mo-desc" className={rot}>Descrição detalhada</label>
        <textarea id="mo-desc" rows={3} value={descricao} onChange={(e) => setDescricao(e.target.value)} className={cn(ent, 'px-3 py-2 resize-y')} />
      </div>
      <div>
        <label htmlFor="mo-entrega" className={rot}>Entrega (o que o cliente recebe)</label>
        <input id="mo-entrega" value={entrega} onChange={(e) => setEntrega(e.target.value)} className={cn(ent, 'h-9 px-3')} />
      </div>
      <fieldset>
        <legend className={rot}>Forma de cobrança</legend>
        <div className="grid grid-cols-2 gap-2">
          {([['fechado', 'Valor fechado'], ['horas', 'Por hora']] as const).map(([v, r]) => (
            <label key={v} className={cn('flex items-center gap-2 rounded-xl border px-3 py-2 text-xs cursor-pointer', cobranca === v ? 'border-hl-primary bg-hl-primary-container/30 font-medium' : 'border-hl-outline-variant text-hl-on-surface-variant')}>
              <input type="radio" name="mo-cob" checked={cobranca === v} onChange={() => setCobranca(v)} className="text-hl-primary focus:ring-hl-primary" />{r}
            </label>
          ))}
        </div>
      </fieldset>
      {cobranca === 'fechado' ? (
        <div>
          <label htmlFor="mo-valor" className={rot}>Valor (R$)</label>
          <input id="mo-valor" inputMode="decimal" value={valor} onChange={(e) => setValor(e.target.value)} placeholder="0,00" className={cn(ent, 'h-9 px-3 font-mono')} />
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          <div><label htmlFor="mo-horas" className={rot}>Horas</label><input id="mo-horas" inputMode="decimal" value={horas} onChange={(e) => setHoras(e.target.value)} className={cn(ent, 'h-9 px-3 font-mono')} /></div>
          <div><label htmlFor="mo-vh" className={rot}>Valor da hora (R$)</label><input id="mo-vh" inputMode="decimal" value={valorHora} onChange={(e) => setValorHora(e.target.value)} className={cn(ent, 'h-9 px-3 font-mono')} /></div>
        </div>
      )}
      {erro && <p role="alert" className="text-xs text-hl-erro">{erro}</p>}
    </Moldura>
  );
}
