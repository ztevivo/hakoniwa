'use client';

// Painel "Histórico de importações" (coluna direita do desenho): cada lote com o resultado, os detalhes e o
// "Desfazer lote", que remove só o que aquela importação criou.

import { useState } from 'react';
import { cn } from '@/lib/utils';
import type { Bloco } from '@/lib/homelab/importacao/modelos';
import type { Importacao } from '@/lib/supabase/homelab-importacao';
import { BLOCOS_TELA, Cartao, fmtQuando, nomeBloco } from './comum';

export function Historico({ lista, onDesfazer, carregando }: {
  lista: Importacao[] | null; carregando?: boolean; onDesfazer: (imp: Importacao) => Promise<void>;
}) {
  const [filtro, setFiltro] = useState<Bloco | 'todos'>('todos');
  const [aberto, setAberto] = useState<string | null>(null);
  const [confirmar, setConfirmar] = useState<string | null>(null);
  const [desfazendo, setDesfazendo] = useState<string | null>(null);
  const itens = (lista || []).filter((i) => filtro === 'todos' || i.bloco === filtro);

  return (
    <aside className="lg:col-span-4 space-y-6">
      <Cartao className="p-5 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-hl-outline-variant/50">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-hl-primary text-base" aria-hidden>history</span>
              <h3 className="font-bold text-sm text-hl-on-surface">Histórico de importações</h3>
            </div>
            <p className="text-[11px] text-hl-on-surface-variant">Auditoria e desfazer</p>
          </div>
          <span className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-hl-surface-high text-hl-on-surface-variant border border-hl-outline-variant/50">Registro permanente</span>
        </div>

        <div className="flex items-center justify-between text-xs">
          <span className="text-hl-on-surface-variant text-[11px]">Filtrar por:</span>
          <label className="flex items-center gap-1 font-semibold text-hl-primary text-xs">
            <select value={filtro} onChange={(e) => setFiltro(e.target.value as Bloco | 'todos')}
              className="bg-transparent text-right font-semibold text-hl-primary text-xs focus:outline-none cursor-pointer">
              <option value="todos">Todos os blocos</option>
              {BLOCOS_TELA.map((b) => <option key={b.bloco} value={b.bloco}>{b.nome}</option>)}
            </select>
            <span className="material-symbols-outlined text-sm" aria-hidden>tune</span>
          </label>
        </div>

        {carregando || lista === null ? (
          <div className="h-28 rounded-xl bg-hl-surface-low animate-pulse" />
        ) : itens.length === 0 ? (
          <p className="text-[11px] text-hl-on-surface-variant rounded-xl border border-dashed border-hl-outline-variant p-3 text-center">
            {lista.length ? 'Nenhuma importação deste bloco.' : 'Nenhuma importação ainda. O primeiro lote aparece aqui.'}
          </p>
        ) : (
          <div className="space-y-3.5 relative">
            <div className="absolute left-3.5 top-3 bottom-3 w-px bg-hl-outline-variant/70" aria-hidden />
            {itens.map((imp, i) => {
              const recente = i === 0 && !imp.desfeita_em;
              return (
                <div key={imp.id} className="relative pl-8">
                  <div className={cn('absolute left-2 top-1.5 w-3 h-3 rounded-full ring-4 ring-white', recente ? 'bg-hl-primary' : 'bg-hl-primary-container')} aria-hidden />
                  <div className={cn('p-3 rounded-xl border border-hl-outline-variant/60 space-y-2', recente ? 'bg-hl-surface-low' : 'bg-hl-card')}>
                    <div className="flex items-start justify-between gap-1">
                      <div className="min-w-0">
                        <span className={cn('text-[10px] font-mono font-bold uppercase tracking-wide', recente ? 'text-hl-primary' : 'text-hl-on-surface-variant')}>{nomeBloco(imp.bloco)}</span>
                        <h4 className="font-mono text-xs font-bold text-hl-on-surface truncate">{imp.arquivo || 'texto colado'}</h4>
                      </div>
                      <span className="text-[10px] font-mono text-hl-on-surface-variant shrink-0">{fmtQuando(imp.created_at)}</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {imp.criados > 0 && <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-hl-ok-container text-hl-ok">+{imp.criados} criados</span>}
                      {imp.atualizados > 0 && <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-hl-primary-container text-hl-on-primary-container">↻ {imp.atualizados} atualizados</span>}
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-mono text-hl-on-surface-variant bg-hl-surface-low">{imp.ignorados} ignorados</span>
                      <span className={cn('px-1.5 py-0.5 rounded text-[10px] font-mono', imp.erros ? 'bg-hl-shu-container text-hl-shu-escuro' : 'text-hl-on-surface-variant bg-hl-surface-low')}>{imp.erros} erros</span>
                      {imp.desfeita_em && <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-hl-atencao-container text-hl-atencao">desfeita em {fmtQuando(imp.desfeita_em)}</span>}
                    </div>
                    {aberto === imp.id && (
                      <div className="text-[11px] text-hl-on-surface-variant space-y-1 rounded-lg bg-hl-card border border-hl-outline-variant/50 p-2">
                        <p>Modelo: <span className="font-mono text-hl-on-surface">{imp.modelo || '—'}</span></p>
                        <p>Lote: <span className="font-mono text-hl-on-surface">{imp.id.slice(0, 8)}</span></p>
                        {(imp.detalhes?.falhas || []).map((f) => <p key={f} className="text-hl-shu-escuro">{f}</p>)}
                      </div>
                    )}
                    {confirmar === imp.id && (
                      <div className="rounded-lg bg-hl-shu-container/60 border border-hl-shu/30 p-2 text-[11px] text-hl-on-surface space-y-2">
                        <p>Remover os {imp.criados} registros que este lote criou? O que ele atualizou fica como está.</p>
                        <div className="flex justify-end gap-2">
                          <button type="button" onClick={() => setConfirmar(null)} className="px-2 py-1 rounded border border-hl-outline-variant text-hl-on-surface-variant">Cancelar</button>
                          <button type="button" disabled={desfazendo === imp.id}
                            onClick={async () => { setDesfazendo(imp.id); try { await onDesfazer(imp); } finally { setDesfazendo(null); setConfirmar(null); } }}
                            className="px-2 py-1 rounded bg-hl-shu text-white font-bold disabled:opacity-60">{desfazendo === imp.id ? 'Desfazendo…' : 'Desfazer lote'}</button>
                        </div>
                      </div>
                    )}
                    <div className="pt-2 border-t border-hl-outline-variant/40 flex items-center justify-between">
                      <button type="button" onClick={() => setAberto(aberto === imp.id ? null : imp.id)}
                        className={cn('text-[11px] font-semibold hover:underline flex items-center gap-0.5', recente ? 'text-hl-primary' : 'text-hl-on-surface-variant')}>
                        {aberto === imp.id ? 'Fechar detalhes' : 'Ver detalhes'}
                        <span className="material-symbols-outlined text-xs" aria-hidden>{aberto === imp.id ? 'expand_less' : 'chevron_right'}</span>
                      </button>
                      {!imp.desfeita_em && imp.criados > 0 ? (
                        <button type="button" onClick={() => setConfirmar(imp.id)} title="Remove somente os registros criados por este lote"
                          className="text-[10px] text-hl-shu hover:underline font-mono">Desfazer lote</button>
                      ) : <span className="text-[10px] font-mono text-hl-on-surface-variant">Lote: {imp.id.slice(0, 6)}</span>}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="rounded-xl p-3.5 bg-hl-surface-low border border-hl-outline-variant/50 text-xs space-y-1.5">
          <div className="flex items-center gap-1.5 font-bold text-hl-on-surface text-[11px]">
            <span className="material-symbols-outlined text-hl-ok text-base" aria-hidden>shield</span>
            Segurança de dados Hakoniwa
          </div>
          <p className="text-[11px] text-hl-on-surface-variant leading-relaxed">
            Toda importação fica registrada aqui. Se uma IA externa formatar algo errado, <strong className="text-hl-on-surface">Desfazer lote</strong> remove
            só os registros criados naquela importação; o que foi atualizado fica como está.
          </p>
        </div>
      </Cartao>

      <div className="rounded-[20px] p-4 bg-hl-surface-low border border-dashed border-hl-outline-variant flex items-center gap-3">
        <div className="w-10 h-10 shrink-0 rounded-xl bg-hl-card border border-hl-outline-variant/60 flex items-center justify-center text-hl-shu">
          <span className="material-symbols-outlined text-xl" aria-hidden>tips_and_updates</span>
        </div>
        <div className="text-xs">
          <div className="font-bold text-hl-on-surface">Dica de produtividade</div>
          <div className="text-hl-on-surface-variant text-[11px]">Na conferência, baixe as <span className="font-semibold text-hl-primary">linhas com erro (.md)</span>, corrija na IA e envie de novo: o que já entrou aparece como &quot;sem mudança&quot;.</div>
        </div>
      </div>
    </aside>
  );
}
