'use client';

// Etapas 4 a 6 da importação (desenho do Stitch "Homelab hakoniwa - Conferir importação (Etapas 4, 5 e 6)",
// 11/11/2026): tabela linha a linha com o que muda, gravação com progresso e registro, e o resultado.
// O modal "Novo item manual" do desenho também serve para corrigir uma linha com erro antes de gravar.

import { useState } from 'react';
import { cn } from '@/lib/utils';
import { MODELOS, type Bloco, type Campo, type Tabela } from '@/lib/homelab/importacao/modelos';
import type { Valor } from '@/lib/homelab/importacao/ler';
import type { LinhaConferida, Situacao } from '@/lib/homelab/importacao/conferir';
import type { EventoGravacao, ResultadoGravacao } from '@/lib/supabase/homelab-importacao';
import { Cartao, nomeBloco } from './comum';
import { PalavraJp } from '@/components/homelab/glossario/Glossario';

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

/** Valor convertido → texto da tela (moeda em R$, data em dd/mm/aaaa, sim/não…). */
export function mostrar(c: Campo | undefined, v: Valor | undefined): string {
  if (v === undefined || v === null || v === '') return '—';
  if (Array.isArray(v)) return v.map((x) => (Array.isArray(x) ? x.filter(Boolean).join(': ') : x)).join('; ');
  if (typeof v === 'boolean') return v ? 'sim' : 'não';
  if (c?.tipo === 'moeda' && typeof v === 'number') return brl.format(v);
  if (c?.tipo === 'data' && typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)) return v.split('-').reverse().join('/');
  return String(v);
}

/** O que cada tabela mostra nas colunas "Item & categoria" e "Modelo & código". */
const VISTA: Record<string, { titulo: string[]; sub: string[]; modelo: string[]; codigo: string[]; chaveSub?: string }> = {
  itens: { titulo: ['item'], sub: ['mundo'], modelo: ['modelo'], codigo: ['codigo'], chaveSub: 'hostname' },
  etapas: { titulo: ['nome'], sub: ['descricao'], modelo: [], codigo: [] },
  compras: { titulo: ['item'], sub: ['loja'], modelo: ['data'], codigo: ['valor_pago'] },
  precos: { titulo: ['item', 'produto'], sub: ['loja'], modelo: ['data'], codigo: ['preco_avista'] },
  etiquetas: { titulo: ['titulo'], sub: ['tipo'], modelo: ['linha2'], codigo: ['linha3'] },
  funcoes: { titulo: ['nome'], sub: ['mundo'], modelo: ['unidade'], codigo: [] },
  produtos: { titulo: ['marca'], sub: ['funcao'], modelo: ['modelo'], codigo: ['codigo_conferir'] },
  lojas: { titulo: ['produto'], sub: ['loja'], modelo: ['loja_nome'], codigo: ['link_associado'] },
  necessidades: { titulo: ['descricao'], sub: ['comodo'], modelo: ['recomendado'], codigo: ['economico'] },
  mao_obra: { titulo: ['servico'], sub: ['entrega'], modelo: ['cobranca'], codigo: ['valor_fechado'] },
  secoes: { titulo: ['titulo'], sub: [], modelo: [], codigo: [] },
  projeto: { titulo: ['campo'], sub: ['valor'], modelo: [], codigo: [] },
};

const SIT: Record<Situacao, { rotulo: string; icone: string; cls: string }> = {
  novo: { rotulo: 'Novo', icone: 'add', cls: 'bg-hl-ok-container text-hl-ok border-hl-ok/30 font-bold' },
  atualiza: { rotulo: 'Atualiza', icone: 'sync_alt', cls: 'bg-hl-primary-container text-hl-primary border-hl-primary/20 font-bold' },
  igual: { rotulo: 'Sem mudança', icone: 'check_circle', cls: 'bg-hl-surface-high text-hl-on-surface-variant border-hl-outline-variant font-medium' },
  erro: { rotulo: 'Rejeitado', icone: 'cancel', cls: 'bg-white text-hl-shu border-hl-shu/40 font-bold' },
};

type Filtro = Situacao | 'todos';

export interface DadosConferencia {
  bloco: Bloco; linhas: LinhaConferida[]; arquivo: string; tamanho: number; problemas: string[];
  projetoNome?: string; projetoNovo?: boolean; documento?: { slug: string; titulo: string; existe: boolean };
}

export function TelaConferir({ conf, tabelas, incluir, setIncluir, onVoltar, onGravar, onBaixarErros, onLinhaManual, gravacao, resultado, onDesfazer, onOutro, linkProjeto }: {
  conf: DadosConferencia; tabelas: Tabela[];
  incluir: Record<string, boolean>; setIncluir: (m: Record<string, boolean>) => void;
  onVoltar: () => void; onGravar: () => void; onBaixarErros: () => void;
  onLinhaManual: (tabela: string, celulas: Record<string, string>, numero?: number) => Promise<void>;
  gravacao: { feitos: number; total: number; log: (EventoGravacao & { hora: string })[]; estado: 'gravando' | 'pronto' | 'erro'; mensagem?: string } | null;
  resultado: (ResultadoGravacao & { quando: string }) | null;
  onDesfazer: () => Promise<void>; onOutro: () => void; linkProjeto: string;
}) {
  const [filtro, setFiltro] = useState<Filtro>('todos');
  const [aberta, setAberta] = useState<string | null>(null);
  const [modal, setModal] = useState<{ tabela: string; celulas: Record<string, string>; numero?: number } | null>(null);
  const [desfazendo, setDesfazendo] = useState(false);
  const [desfeita, setDesfeita] = useState(false);
  const chave = (l: LinhaConferida) => `${l.tabela}:${l.numero}`;
  const conta = (s: Situacao) => conf.linhas.filter((l) => l.situacao === s).length;
  const aptas = conf.linhas.filter((l) => l.situacao === 'novo' || l.situacao === 'atualiza');
  const marcadas = aptas.filter((l) => incluir[chave(l)]);
  const visiveis = conf.linhas.filter((l) => filtro === 'todos' || l.situacao === filtro);
  const bloqueado = !!gravacao;
  const campoDe = (tabela: string, col: string) => tabelas.find((t) => t.id === tabela)?.campos.find((c) => c.col === col);
  const val = (l: LinhaConferida, cols: string[]) => {
    for (const c of cols) { const v = l.valores[c] ?? l.celulas[c]; if (v !== undefined && v !== null && v !== '') return mostrar(campoDe(l.tabela, c), v as Valor); }
    return '';
  };
  const tabelaLinha = (l: LinhaConferida) => tabelas.find((t) => t.id === l.tabela);
  const modeloNome = `homelab/${conf.bloco} v${MODELOS[conf.bloco].versao}`;
  const tamanho = conf.tamanho < 1024 ? `${conf.tamanho} B` : `${(conf.tamanho / 1024).toFixed(1).replace('.', ',')} KB`;

  const cards: [Situacao, string, string, string, string][] = [
    ['novo', 'Novos (a criar)', `+${conta('novo')}`, 'Criar', 'text-hl-ok'],
    ['atualiza', 'Atualizações', String(conta('atualiza')), 'Atualizar', 'text-hl-primary'],
    ['igual', 'Sem mudança', String(conta('igual')), 'Ignorar', 'text-hl-on-surface-variant'],
    ['erro', 'Com inconsistência', String(conta('erro')), 'Bloqueado', 'text-hl-shu'],
  ];

  return (
    <>
      {/* cabeçalho da etapa 4 */}
      <section className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="text-xs font-mono tracking-wider text-hl-shu font-bold uppercase bg-hl-shu-container/60 px-2.5 py-0.5 rounded-full border border-hl-shu/30">Módulo Homelab // Importação {nomeBloco(conf.bloco)}</span>
              <span className="text-xs font-mono text-hl-on-surface-variant bg-hl-surface-high px-2 py-0.5 rounded border border-hl-outline-variant">Etapa {resultado ? 6 : gravacao ? 5 : 4} de 6</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-hl-on-surface flex flex-wrap items-center gap-3">
              <span>Conferir antes de gravar</span>
              <span className="font-normal text-hl-on-surface-variant/70 text-lg border-l border-hl-outline-variant pl-3 tracking-widest"><PalavraJp id="shogo" /> / <PalavraJp id="tenken" /></span>
            </h1>
            <p className="text-sm text-hl-on-surface-variant mt-1 max-w-2xl">Confira chave por chave, as referências (etapas, itens, produtos) e o que vai mudar antes de gravar.</p>
          </div>
          <div className="rounded-2xl border border-hl-outline-variant bg-hl-card p-3.5 flex items-center gap-3 shadow-sm self-start md:self-auto">
            <div className="w-10 h-10 rounded-xl bg-hl-primary-container border border-hl-primary/20 text-hl-primary flex items-center justify-center">
              <span className="material-symbols-outlined text-xl" aria-hidden>description</span>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-bold text-hl-on-surface truncate max-w-[200px]">{conf.arquivo}</span>
                <span className="text-[10px] font-mono px-1.5 rounded bg-hl-surface-high text-hl-on-surface-variant border border-hl-outline-variant">{tamanho}</span>
              </div>
              <p className="text-[11px] text-hl-on-surface-variant font-mono mt-0.5">Modelo: <span className="font-semibold text-hl-on-surface">{modeloNome}</span> · {conf.linhas.length} {conf.linhas.length === 1 ? 'linha lida' : 'linhas lidas'}</p>
            </div>
            {!bloqueado && <button type="button" onClick={onVoltar} className="ml-2 px-3 py-1.5 text-xs font-medium text-hl-on-surface-variant hover:text-hl-primary hover:bg-hl-surface-low rounded-lg border border-hl-outline-variant transition-colors">Trocar</button>}
          </div>
        </div>
        <div className="bg-hl-ok-container/60 border border-hl-ok/30 rounded-2xl p-4 flex items-start sm:items-center gap-3.5 shadow-sm">
          <div className="w-8 h-8 rounded-full bg-hl-ok text-white shrink-0 flex items-center justify-center"><span className="material-symbols-outlined text-lg" aria-hidden>verified_user</span></div>
          <div className="flex-1 text-xs text-hl-on-surface">
            <span className="font-bold text-hl-ok mr-1">Regra de Segurança Hakoniwa:</span>
            Nada será apagado. Células vazias no arquivo mantêm o valor cadastrado no app. Enviar o mesmo arquivo de novo não muda nada.
          </div>
          <div className="hidden lg:flex items-center gap-1.5 text-[11px] font-mono text-hl-ok font-semibold bg-white/70 px-2.5 py-1 rounded-md border border-hl-ok/30">
            <span className="material-symbols-outlined text-sm" aria-hidden>lock</span>IDEMPOTENTE
          </div>
        </div>
        {conf.projetoNovo && conf.projetoNome && (
          <p className="rounded-xl bg-hl-primary-container/50 border border-hl-primary/20 px-3 py-2 text-xs text-hl-on-surface">Vai criar o projeto <strong>{conf.projetoNome}</strong> (não existe nenhum com esse nome).</p>
        )}
        {conf.documento && (
          <p className="rounded-xl bg-hl-primary-container/50 border border-hl-primary/20 px-3 py-2 text-xs text-hl-on-surface">
            Documento <strong>{conf.documento.titulo}</strong> ({conf.documento.slug}) {conf.documento.existe ? 'já existe: seções novas entram no fim e as de mesmo título são atualizadas, com a versão anterior guardada.' : 'ainda não existe e será criado.'}
          </p>
        )}
        {conf.problemas.length > 0 && (
          <ul className="rounded-xl bg-hl-atencao-container/70 border border-hl-atencao/30 px-4 py-2 text-xs text-hl-atencao list-disc pl-8 space-y-0.5">
            {conf.problemas.map((p) => <li key={p}>{p}</li>)}
          </ul>
        )}
      </section>

      {/* resumo / filtros */}
      <section className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 flex-1" role="tablist" aria-label="Filtrar linhas">
          {cards.map(([s, rot, num, tag, cor]) => {
            const ativo = filtro === s;
            const erro = s === 'erro' && conta('erro') > 0;
            return (
              <button key={s} type="button" role="tab" aria-selected={ativo} onClick={() => setFiltro(ativo ? 'todos' : s)}
                className={cn('flex flex-col text-left p-3 rounded-2xl shadow-sm hover:shadow-md transition-all',
                  erro ? 'bg-hl-shu-container/60 border-2 border-hl-shu' : s === 'novo' && conta('novo') > 0 ? 'bg-hl-card border-2 border-hl-ok' : 'bg-hl-card border border-hl-outline-variant hover:border-hl-primary',
                  ativo && 'ring-2 ring-hl-primary/40')}>
                <span className={cn('text-[11px] font-medium', erro ? 'text-hl-shu' : 'text-hl-on-surface-variant')}>{rot}</span>
                <div className="flex items-baseline justify-between mt-1">
                  <span className={cn('text-xl font-bold font-mono', cor)}>{num}</span>
                  <span className={cn('text-[10px] font-mono uppercase px-1.5 py-0.5 rounded border font-bold',
                    s === 'novo' ? 'bg-hl-ok-container text-hl-ok border-hl-ok/30' : s === 'atualiza' ? 'bg-hl-primary-container text-hl-primary border-hl-primary/20'
                      : s === 'erro' ? 'bg-white text-hl-shu border-hl-shu/40' : 'bg-hl-surface-high text-hl-on-surface-variant border-hl-outline-variant font-normal')}>{tag}</span>
                </div>
              </button>
            );
          })}
        </div>
        {!bloqueado && conf.bloco !== 'documento' && conf.bloco !== 'projeto' && (
          <button type="button" onClick={() => setModal({ tabela: tabelas[0].id, celulas: {} })}
            className="inline-flex items-center justify-center gap-2 px-4 py-3 bg-hl-card border border-hl-primary/30 hover:border-hl-primary text-hl-primary font-semibold text-xs rounded-2xl shadow-sm hover:bg-hl-primary-container/50 transition-all shrink-0">
            <span className="material-symbols-outlined text-base" aria-hidden>add_circle</span>+ Nova linha manual
          </button>
        )}
      </section>

      {/* tabela linha a linha */}
      <section className="rounded-[20px] border border-hl-outline-variant bg-hl-card shadow-sm overflow-hidden">
        <div className="p-4 bg-hl-surface-low border-b border-hl-outline-variant flex flex-wrap items-center justify-between gap-3 text-xs">
          <label className="inline-flex items-center gap-2 cursor-pointer font-medium text-hl-on-surface">
            <input type="checkbox" disabled={bloqueado || !aptas.length} checked={aptas.length > 0 && marcadas.length === aptas.length}
              onChange={(e) => setIncluir(Object.fromEntries(aptas.map((l) => [chave(l), e.target.checked])))}
              className="rounded border-hl-outline-variant text-hl-primary focus:ring-hl-primary w-4 h-4" />
            Selecionar aptos para gravação ({marcadas.length} de {aptas.length} selecionados)
          </label>
          <div className="flex flex-wrap items-center gap-3 text-hl-on-surface-variant font-mono text-[11px]">
            <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-hl-ok" />Novo</span>
            <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-hl-primary" />Alteração</span>
            <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-hl-on-surface-variant/40" />Inalterado</span>
            <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-hl-shu" />Erro de validação</span>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-hl-surface-high/60 border-b border-hl-outline-variant text-[11px] font-mono text-hl-on-surface-variant uppercase tracking-wider">
                <th className="py-3 px-4 w-10 text-center" scope="col">Inc.</th>
                <th className="py-3 px-4 w-28" scope="col">Situação</th>
                <th className="py-3 px-4 w-32" scope="col">Chave</th>
                <th className="py-3 px-4 w-44" scope="col">Item &amp; categoria</th>
                <th className="py-3 px-4 w-44" scope="col">Modelo &amp; código</th>
                <th className="py-3 px-4 min-w-[300px]" scope="col">O que muda</th>
                <th className="py-3 px-4 w-24 text-right" scope="col">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hl-outline-variant">
              {visiveis.length === 0 && (
                <tr><td colSpan={7} className="py-8 text-center text-hl-on-surface-variant">Nenhuma linha neste filtro.</td></tr>
              )}
              {visiveis.map((l) => {
                const k = chave(l);
                const v = VISTA[l.tabela] || VISTA.itens;
                const t = tabelaLinha(l);
                const apto = l.situacao === 'novo' || l.situacao === 'atualiza';
                const sit = SIT[l.situacao];
                const expandida = aberta === k;
                const camposCheios = (t?.campos || []).filter((c) => l.valores[c.col] !== undefined && !t?.chave.includes(c.col));
                const erro = l.situacao === 'erro';
                return (
                  <tr key={k} className={cn('transition-colors align-top',
                    erro ? 'bg-hl-shu-container/40 border-l-4 border-l-hl-shu' : l.situacao === 'novo' ? 'hover:bg-hl-ok-container/30' : l.situacao === 'atualiza' ? 'hover:bg-hl-primary-container/30' : 'opacity-75 hover:opacity-100 hover:bg-hl-surface-low')}>
                    <td className="py-3.5 px-4 text-center">
                      <input type="checkbox" aria-label={`Incluir linha ${l.numero}`} disabled={!apto || bloqueado} checked={apto && !!incluir[k]}
                        onChange={(e) => setIncluir({ ...incluir, [k]: e.target.checked })}
                        className={cn('rounded w-4 h-4 mt-1', erro ? 'border-hl-shu/40 opacity-50 cursor-not-allowed' : 'border-hl-outline-variant text-hl-primary focus:ring-hl-primary')} />
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={cn('inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-mono border whitespace-nowrap', sit.cls)}>
                        <span className="material-symbols-outlined text-xs" aria-hidden>{sit.icone}</span>{sit.rotulo}
                      </span>
                    </td>
                    <td className={cn('py-3.5 px-4 font-mono font-bold break-all', erro ? 'text-hl-shu' : l.situacao === 'igual' ? 'text-hl-on-surface-variant font-semibold' : 'text-hl-primary')}>
                      {l.chave.split('|').filter(Boolean).join(' · ') || '—'}
                      <span className={cn('block text-[10px] font-normal', erro ? 'text-hl-shu/80' : 'text-hl-on-surface-variant')}>
                        {v.chaveSub && l.valores[v.chaveSub] ? String(l.valores[v.chaveSub]) : `linha ${l.numero}${tabelas.length > 1 ? ` · ${t?.titulo ?? l.tabela}` : ''}`}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className={cn('text-hl-on-surface', l.situacao === 'igual' ? 'font-medium' : 'font-bold')}>{val(l, v.titulo) || '—'}</div>
                      {v.sub.length > 0 && <div className="text-[11px] text-hl-on-surface-variant line-clamp-2">{val(l, v.sub)}</div>}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className={cn('font-mono', l.situacao === 'igual' ? 'text-hl-on-surface-variant' : 'text-hl-on-surface')}>{val(l, v.modelo)}</div>
                      <div className="text-[10px] text-hl-on-surface-variant font-mono break-all">{val(l, v.codigo)}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      {erro ? (
                        <div className="bg-white border border-hl-shu/40 rounded-lg p-2.5 text-[11px] space-y-1">
                          <div className="font-mono text-hl-shu font-bold flex items-center gap-1.5"><span className="material-symbols-outlined text-sm" aria-hidden>error</span>Erro de validação:</div>
                          {l.erros.map((e) => <p key={e} className="text-hl-shu leading-relaxed font-mono">{e}</p>)}
                          <div className="text-[10px] text-hl-on-surface-variant font-mono pt-1">* Linha desmarcada. Corrija o arquivo .md ou use “corrigir”.</div>
                        </div>
                      ) : l.situacao === 'igual' ? (
                        <div className="bg-hl-surface-low/70 border border-hl-outline-variant/60 rounded-lg p-2 text-[11px] text-hl-on-surface-variant italic flex items-center gap-2">
                          <span className="material-symbols-outlined text-xs" aria-hidden>shield_lock</span>Tudo igual ao que já está no app (ignorado, nada é sobrescrito).
                        </div>
                      ) : l.situacao === 'novo' ? (
                        <div className="bg-hl-ok-container/50 border border-hl-ok/30 rounded-lg p-2.5 text-[11px] space-y-1">
                          <div className="font-mono text-hl-ok font-semibold flex items-center gap-1"><span className="material-symbols-outlined text-xs" aria-hidden>library_add</span>Criação de registro:</div>
                          <div className="font-mono text-hl-on-surface-variant grid grid-cols-2 gap-x-2 gap-y-0.5 text-[10px]">
                            {(expandida ? camposCheios : camposCheios.slice(0, 6)).map((c) => (
                              <span key={c.col} className={cn('min-w-0 truncate', c.tipo === 'moeda' && 'col-span-2')} title={mostrar(c, l.valores[c.col])}>
                                {c.rotulo}: <strong className={c.tipo === 'moeda' ? 'text-hl-ok font-bold' : 'text-hl-on-surface'}>{mostrar(c, l.valores[c.col])}</strong>
                              </span>
                            ))}
                            {camposCheios.length === 0 && <span>Só a chave.</span>}
                          </div>
                        </div>
                      ) : (
                        <div className="bg-hl-surface-low border border-hl-outline-variant rounded-lg p-2.5 text-[11px] space-y-1.5 font-mono">
                          {(expandida ? l.mudancas : l.mudancas.slice(0, 4)).map((m) => {
                            const c = campoDe(l.tabela, m.col);
                            return (
                              <div key={m.col} className="flex flex-wrap items-center gap-2">
                                <span className="text-hl-on-surface-variant text-[10px] w-20 shrink-0 whitespace-nowrap">{m.rotulo}:</span>
                                <span className={cn('line-through break-all', c?.tipo === 'moeda' ? 'text-hl-shu/80' : 'text-hl-on-surface-variant')}>{mostrar(c, m.antes)}</span>
                                <span className="text-hl-on-surface-variant">→</span>
                                <span className={cn('font-bold break-all', c?.tipo === 'moeda' ? 'text-hl-primary bg-hl-primary-container px-1.5 rounded' : 'text-hl-on-surface')}>{mostrar(c, m.depois)}</span>
                              </div>
                            );
                          })}
                        </div>
                      )}
                      {l.avisos.map((a) => <p key={a} className="mt-1.5 text-[10px] text-hl-atencao font-mono flex gap-1"><span className="material-symbols-outlined text-xs" aria-hidden>warning</span>{a}</p>)}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      {erro && !bloqueado ? (
                        <button type="button" onClick={() => setModal({ tabela: l.tabela, celulas: l.celulas, numero: l.numero })}
                          className="text-hl-shu hover:underline text-xs font-mono font-bold inline-flex items-center gap-0.5">corrigir<span className="material-symbols-outlined text-xs" aria-hidden>edit</span></button>
                      ) : l.situacao === 'igual' ? (
                        <span className="text-[10px] font-mono text-hl-on-surface-variant">inalterado</span>
                      ) : (l.situacao === 'novo' ? camposCheios.length > 6 : l.mudancas.length > 4) ? (
                        <button type="button" onClick={() => setAberta(expandida ? null : k)}
                          className="text-hl-on-surface-variant hover:text-hl-primary text-xs font-mono inline-flex items-center gap-0.5">
                          {expandida ? 'menos' : l.situacao === 'novo' ? 'detalhes' : `diff (${l.mudancas.length})`}
                          <span className="material-symbols-outlined text-xs" aria-hidden>{expandida ? 'expand_less' : 'chevron_right'}</span>
                        </button>
                      ) : l.situacao === 'atualiza' ? <span className="text-[10px] font-mono text-hl-on-surface-variant">diff ({l.mudancas.length})</span> : null}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="p-3 bg-hl-surface-low border-t border-hl-outline-variant flex flex-col sm:flex-row items-center justify-between text-xs text-hl-on-surface-variant gap-2">
          <span className="font-mono text-[11px]">Mostrando {visiveis.length} de {conf.linhas.length} linhas · {conta('erro')} {conta('erro') === 1 ? 'precisa' : 'precisam'} de correção</span>
          <div className="flex items-center gap-4 text-[11px]">
            <span className="flex items-center gap-1 text-hl-ok font-mono"><span className="material-symbols-outlined text-sm" aria-hidden>check</span>Modelo reconhecido</span>
            <span>|</span><span className="font-mono">{modeloNome}</span>
          </div>
        </div>
      </section>

      {/* ações da etapa 4 */}
      {!gravacao && (
        <section className="rounded-[20px] border border-hl-outline-variant bg-hl-card p-5 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
            {conta('erro') > 0 && (
              <button type="button" onClick={onBaixarErros}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-hl-shu-container/60 border border-hl-shu/30 hover:bg-hl-shu hover:text-white text-hl-shu text-xs font-semibold transition-all">
                <span className="material-symbols-outlined text-base" aria-hidden>download</span>Baixar linhas com erro (.md)
              </button>
            )}
            <button type="button" onClick={() => setIncluir({})} disabled={!marcadas.length}
              className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl text-hl-on-surface-variant hover:text-hl-on-surface hover:bg-hl-surface-high text-xs font-medium transition-all disabled:opacity-40">
              <span className="material-symbols-outlined text-base" aria-hidden>deselect</span>Desmarcar todos
            </button>
          </div>
          <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
            <button type="button" onClick={onVoltar} className="px-4 py-2.5 rounded-xl border border-hl-outline-variant hover:border-hl-on-surface-variant text-hl-on-surface-variant hover:text-hl-on-surface text-xs font-medium transition-all">Voltar para o passo 3</button>
            <button type="button" onClick={onGravar} disabled={!marcadas.length && !(conf.bloco === 'projeto' && conf.projetoNovo)}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-hl-primary hover:bg-hl-on-surface text-white text-xs font-bold shadow-md transition-all disabled:opacity-50">
              Gravar {marcadas.length} {marcadas.length === 1 ? 'registro válido' : 'registros válidos'}
              <span className="material-symbols-outlined text-base" aria-hidden>arrow_forward</span>
            </button>
          </div>
        </section>
      )}

      {gravacao && (
        <>
          <div className="relative py-2 flex items-center justify-center" aria-hidden>
            <div className="border-t border-hl-outline-variant w-full absolute" />
            <div className="bg-hl-surface px-4 relative text-[11px] font-mono tracking-widest text-hl-on-surface-variant uppercase flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-hl-shu" />Gravação e resultado<span className="w-1.5 h-1.5 rounded-full bg-hl-shu" />
            </div>
          </div>

          {/* etapa 5 */}
          <section className="rounded-[20px] border-2 border-dashed border-hl-primary/30 bg-hl-card p-6 shadow-sm space-y-4" aria-live="polite">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-full bg-hl-primary text-white flex items-center justify-center font-mono font-bold text-xs">5</span>
                <div>
                  <h2 className="text-sm font-bold text-hl-on-surface">Etapa 5. Gravar</h2>
                  <p className="text-xs text-hl-on-surface-variant">Cada linha marcada é gravada e entra no histórico desta importação.</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {gravacao.estado === 'gravando' ? <span className="inline-block w-2.5 h-2.5 rounded-full bg-hl-atencao animate-ping" /> : null}
                <span className={cn('text-xs font-mono font-bold', gravacao.estado === 'erro' ? 'text-hl-shu' : gravacao.estado === 'pronto' ? 'text-hl-ok' : 'text-hl-atencao')}>
                  {gravacao.estado === 'gravando' ? 'GRAVANDO LOTE…' : gravacao.estado === 'pronto' ? 'LOTE GRAVADO' : 'FALHOU'}
                </span>
              </div>
            </div>
            <div className="space-y-1.5 bg-hl-surface-low p-4 rounded-2xl border border-hl-outline-variant">
              <div className="flex justify-between text-xs font-mono gap-2">
                <span className="text-hl-on-surface-variant flex items-center gap-1.5">
                  <span className={cn('material-symbols-outlined text-sm text-hl-primary', gravacao.estado === 'gravando' && 'animate-spin')} aria-hidden>{gravacao.estado === 'gravando' ? 'sync' : 'task_alt'}</span>
                  {gravacao.estado === 'gravando' ? 'Gravando lote no Hakoniwa…' : gravacao.estado === 'erro' ? gravacao.mensagem : 'Gravação concluída'}
                </span>
                <span className="font-bold text-hl-on-surface">{gravacao.feitos} de {gravacao.total} processados ({gravacao.total ? Math.round((gravacao.feitos / gravacao.total) * 100) : 100}%)</span>
              </div>
              <div className="w-full h-3 bg-hl-surface-high rounded-full overflow-hidden p-0.5 border border-hl-outline-variant" role="progressbar" aria-valuemin={0} aria-valuemax={gravacao.total} aria-valuenow={gravacao.feitos}>
                <div className={cn('h-full rounded-full transition-all duration-500 ease-out', gravacao.estado === 'erro' ? 'bg-hl-shu' : 'bg-hl-primary')}
                  style={{ width: `${gravacao.total ? (gravacao.feitos / gravacao.total) * 100 : 100}%` }} />
              </div>
            </div>
            <div className="bg-hl-on-surface text-[#fdffdb] rounded-[14px] p-3.5 font-mono text-[11px] leading-relaxed shadow-inner overflow-x-auto max-h-64 overflow-y-auto">
              <div className="flex items-center justify-between pb-2 border-b border-white/10 text-white/50 text-[10px]">
                <span>REGISTRO DA GRAVAÇÃO</span><span>{nomeBloco(conf.bloco).toUpperCase()}</span>
              </div>
              <div className="pt-2 space-y-1">
                {gravacao.log.length === 0 && <div className="text-white/60">Iniciando a gravação…</div>}
                {gravacao.log.map((e, i) => (
                  <div key={i} className={e.acao === 'falha' ? 'text-white/90' : 'text-white/80'}>
                    [{e.hora}] <span className={cn('font-bold', e.acao === 'falha' ? 'text-[#ff7b72]' : 'text-[#7ee787]')}>{e.acao === 'falha' ? 'ERRO' : 'OK'}</span>{' '}
                    {e.acao === 'criado' ? 'Criado' : e.acao === 'atualizado' ? 'Atualizado' : e.acao === 'projeto' ? 'Projeto:' : 'Falhou'}{' '}
                    <span className="text-hl-primary-container">{e.chave.split('|').filter(Boolean).join(' · ')}</span>
                    {e.mensagem ? <span className="text-white/60"> ({e.mensagem})</span> : null}
                  </div>
                ))}
              </div>
            </div>
          </section>
        </>
      )}

      {/* etapa 6 */}
      {resultado && (
        <section className="rounded-[20px] border border-hl-outline-variant bg-hl-card p-6 shadow-sm space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-hl-outline-variant">
            <div className="flex items-center gap-3">
              <span className="w-8 h-8 rounded-full bg-hl-ok-container border border-hl-ok/30 text-hl-ok flex items-center justify-center font-bold text-xs">6</span>
              <div>
                <h2 className="text-base font-bold text-hl-on-surface">Etapa 6. Resultado da importação</h2>
                <p className="text-xs text-hl-on-surface-variant">Resumo do lote gravado no Hakoniwa</p>
              </div>
            </div>
            <div className={cn('border-2 rounded-md px-3.5 py-1 text-xs uppercase font-bold tracking-[0.08em] -rotate-2 select-none self-start sm:self-auto',
              desfeita ? 'border-hl-atencao text-hl-atencao' : 'border-hl-shu text-hl-shu shadow-[inset_0_0_0_1px_rgba(200,85,61,0.4)]')}>
              {desfeita ? '戻 · Importação desfeita' : '済 · Importação concluída'}
            </div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {([
              ['Criados com sucesso', resultado.criados, 'novos registros', 'bg-hl-ok-container/40 border-hl-ok/30 text-hl-ok'],
              ['Atualizados', resultado.atualizados, 'diferenças gravadas', 'bg-hl-primary-container/50 border-hl-primary/20 text-hl-primary'],
              ['Ignorados', resultado.ignorados, 'iguais ou desmarcados', 'bg-hl-surface-low border-hl-outline-variant text-hl-on-surface-variant'],
              ['Rejeitados / erro', resultado.erros, 'fora do lote final', 'bg-hl-shu-container/60 border-hl-shu/30 text-hl-shu'],
            ] as const).map(([rot, n, sub, cls]) => (
              <div key={rot} className={cn('p-3.5 border rounded-2xl', cls)}>
                <span className="text-xs font-medium block">{rot}</span>
                <span className="text-2xl font-bold font-mono mt-1 block">{n}</span>
                <span className="text-[10px] text-hl-on-surface-variant font-mono">{sub}</span>
              </div>
            ))}
          </div>
          {resultado.falhas.length > 0 && (
            <ul className="rounded-xl bg-hl-shu-container/40 border border-hl-shu/30 px-4 py-2 text-[11px] font-mono text-hl-shu-escuro space-y-0.5">
              {resultado.falhas.map((f) => <li key={f}>{f}</li>)}
            </ul>
          )}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pt-2">
            <div className="text-xs text-hl-on-surface-variant font-mono space-y-0.5">
              <div>Importação registrada no histórico em <strong>{resultado.quando}</strong></div>
              <div className="text-[11px]">Lote: <code className="bg-hl-surface-high px-1 py-0.5 rounded text-hl-on-surface">{resultado.importacaoId.slice(0, 8)}</code></div>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              {!desfeita && resultado.criados > 0 && (
                <button type="button" disabled={desfazendo} onClick={async () => { setDesfazendo(true); try { await onDesfazer(); setDesfeita(true); } finally { setDesfazendo(false); } }}
                  className="px-3.5 py-2 text-xs font-medium text-hl-shu hover:bg-hl-shu-container/60 border border-hl-shu/30 rounded-xl transition-colors inline-flex items-center gap-1.5 disabled:opacity-50">
                  <span className="material-symbols-outlined text-sm" aria-hidden>undo</span>{desfazendo ? 'Desfazendo…' : 'Desfazer esta importação'}
                </button>
              )}
              <button type="button" onClick={onOutro} className="px-3.5 py-2 text-xs font-medium text-hl-on-surface bg-hl-surface-high hover:bg-hl-surface-low border border-hl-outline-variant rounded-xl transition-colors">Importar outro arquivo</button>
              <a href={linkProjeto} className="px-4 py-2 text-xs font-bold text-white bg-hl-primary hover:bg-hl-on-surface rounded-xl shadow-sm transition-colors inline-flex items-center gap-1.5">
                Ver no projeto<span className="material-symbols-outlined text-sm" aria-hidden>arrow_outward</span>
              </a>
            </div>
          </div>
        </section>
      )}

      {modal && (
        <ModalLinha tabelas={tabelas} inicial={modal} onFechar={() => setModal(null)}
          onSalvar={async (tabela, celulas) => { await onLinhaManual(tabela, celulas, modal.numero); setModal(null); }} />
      )}
    </>
  );
}

/** Modal "Novo item no catálogo / projeto" do desenho. Para itens segue o layout do desenho (rede em sanfona);
 *  nas outras tabelas mostra os campos do modelo. Também corrige uma linha com erro. */
function ModalLinha({ tabelas, inicial, onFechar, onSalvar }: {
  tabelas: Tabela[]; inicial: { tabela: string; celulas: Record<string, string>; numero?: number };
  onFechar: () => void; onSalvar: (tabela: string, celulas: Record<string, string>) => Promise<void>;
}) {
  const [tabela, setTabela] = useState(inicial.tabela);
  const [cel, setCel] = useState<Record<string, string>>(inicial.celulas);
  const [salvando, setSalvando] = useState(false);
  const t = tabelas.find((x) => x.id === tabela) || tabelas[0];
  const corrigindo = inicial.numero !== undefined;
  const campo = (col: string) => t.campos.find((c) => c.col === col);
  const ent = 'w-full rounded-lg border border-hl-outline-variant text-xs bg-hl-surface-low py-1.5 px-2.5 focus:border-hl-primary focus:ring-1 focus:ring-hl-primary focus:outline-none';
  const input = (col: string, opts?: { mono?: boolean; destaque?: boolean; ph?: string }) => {
    const c = campo(col);
    if (!c) return null;
    const id = `ml-${col}`;
    return (
      <div key={col}>
        <label htmlFor={id} className={cn('block text-[11px] text-hl-on-surface-variant mb-1', opts?.mono && 'font-mono')}>{c.rotulo}{c.obrigatorio && !corrigindo && <span className="text-hl-shu"> *</span>}</label>
        {c.tipo === 'opcao' && c.opcoes ? (
          <select id={id} value={cel[col] ?? ''} onChange={(e) => setCel({ ...cel, [col]: e.target.value })} className={ent}>
            <option value="">—</option>{c.opcoes.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
        ) : (
          <input id={id} value={cel[col] ?? ''} onChange={(e) => setCel({ ...cel, [col]: e.target.value })} placeholder={opts?.ph ?? c.ajuda}
            className={cn(ent, opts?.mono && 'font-mono', opts?.destaque && 'font-mono font-bold text-hl-primary')} />
        )}
      </div>
    );
  };
  const ehItens = t.id === 'itens';
  const rede = ['hostname', 'ip', 'vlan', 'porta', 'tomada'];

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/25 p-4" role="dialog" aria-modal="true" aria-labelledby="ml-titulo" onClick={onFechar}>
      <form onClick={(e) => e.stopPropagation()} onSubmit={async (e) => { e.preventDefault(); setSalvando(true); try { await onSalvar(t.id, cel); } finally { setSalvando(false); } }}
        className="w-full max-w-lg bg-hl-card border-2 border-hl-primary/20 rounded-[20px] shadow-xl p-6 space-y-4 max-h-[90vh] overflow-y-auto text-xs">
        <div className="flex items-start justify-between border-b border-hl-outline-variant pb-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-hl-shu" />
              <h3 id="ml-titulo" className="text-sm font-bold text-hl-on-surface">{corrigindo ? `Corrigir linha ${inicial.numero}` : ehItens ? 'Novo item no projeto' : `Nova linha · ${t.titulo}`}</h3>
            </div>
            <p className="text-xs text-hl-on-surface-variant mt-0.5 font-mono">{corrigindo ? 'A linha é conferida de novo ao salvar' : 'Cadastro manual dentro deste lote'}</p>
          </div>
          <button type="button" aria-label="Fechar" onClick={onFechar} className="w-7 h-7 rounded-full bg-hl-surface-high hover:bg-hl-surface-low text-hl-on-surface-variant flex items-center justify-center">
            <span className="material-symbols-outlined text-base" aria-hidden>close</span>
          </button>
        </div>

        {!corrigindo && tabelas.length > 1 && (
          <div>
            <label htmlFor="ml-tabela" className="block text-[11px] text-hl-on-surface-variant mb-1">Tabela</label>
            <select id="ml-tabela" value={tabela} onChange={(e) => { setTabela(e.target.value); setCel({}); }} className={ent}>
              {tabelas.map((x) => <option key={x.id} value={x.id}>{x.titulo}</option>)}
            </select>
          </div>
        )}

        {ehItens ? (
          <>
            <div className="grid grid-cols-2 gap-3">{input('chave', { mono: true, ph: 'ex: mikage-01' })}{input('mundo')}</div>
            {input('item', { ph: 'ex: Switch do rack 2' })}
            <div className="grid grid-cols-2 gap-3">{input('modelo', { mono: true })}{input('codigo', { mono: true, ph: 'ex: código do fabricante' })}</div>
            <div className="grid grid-cols-3 gap-3">{input('etapa')}{input('qtd', { mono: true })}{input('preco_alvo', { destaque: true, ph: '0,00' })}</div>
            <details className="group bg-hl-surface-low border border-hl-outline-variant rounded-xl p-2.5" open={rede.some((c) => cel[c])}>
              <summary className="flex items-center justify-between cursor-pointer font-medium text-hl-on-surface select-none text-[11px]">
                <span className="flex items-center gap-1.5 font-mono"><span className="material-symbols-outlined text-sm text-hl-primary" aria-hidden>lan</span>Rede e conexões físicas (opcional)</span>
                <span className="material-symbols-outlined text-xs group-open:rotate-180 transition-transform" aria-hidden>expand_more</span>
              </summary>
              <div className="grid grid-cols-2 gap-2.5 pt-3">{rede.map((c) => input(c, { mono: true }))}</div>
            </details>
            {input('obs')}
          </>
        ) : (
          <div className="grid grid-cols-2 gap-3">{t.campos.map((c) => input(c.col, { mono: t.chave.includes(c.col) }))}</div>
        )}

        <div className="text-[10px] text-hl-on-surface-variant italic pt-1 border-t border-hl-outline-variant/60">
          * Cada bloco do Hakoniwa aceita tanto a importação em lote por Markdown quanto o cadastro manual de cada registro.
        </div>
        <div className="flex items-center justify-end gap-2 pt-2">
          <button type="button" onClick={onFechar} className="px-3 py-1.5 rounded-lg border border-hl-outline-variant text-hl-on-surface-variant hover:text-hl-on-surface text-xs font-medium">Cancelar</button>
          <button type="submit" disabled={salvando} className="px-4 py-1.5 rounded-lg bg-hl-primary hover:bg-hl-on-surface text-white text-xs font-bold shadow-sm disabled:opacity-50">
            {salvando ? 'Conferindo…' : corrigindo ? 'Salvar e conferir' : 'Salvar no lote'}
          </button>
        </div>
      </form>
    </div>
  );
}

