'use client';

// Aba "Por que assim (Decisão)" da lição. Desenho: docs/stitch-telas/homelab-redesign/html/licao-por-que-assim.html.
// A escolha do projeto, as alternativas avaliadas e por que cada uma foi descartada, ganhos e custos,
// quando reavaliar e a fonte no Guia. Tudo vem de Licao.decisao (conteúdo real do Guia).

import type { Decisao, Licao, Marca } from './guias';
import { CenaIsometrica } from './cena';

const ICONE: Record<Marca, { nome: string; cor: string }> = {
  ok: { nome: 'check_circle', cor: 'text-[#2f7d4f]' },
  nao: { nome: 'cancel', cor: 'text-[#c8553d]' },
  meio: { nome: 'remove', cor: 'text-[#b86a04]' },
};

export function AbaDecisao({ licao, d }: { licao: Licao; d: Decisao }) {
  const escolhida = d.opcoes.find((o) => o.escolhida)!;
  const descartadas = d.opcoes.filter((o) => !o.escolhida);
  const corRestricao = ['bg-[#2c4a8a]/10 text-[#2c4a8a]', 'bg-[#2f7d4f]/10 text-[#2f7d4f]', 'bg-[#c8553d]/10 text-[#c8553d]'];
  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
      <div className="flex flex-col gap-6 lg:col-span-8">
        {/* 1. A decisão */}
        <article className="relative overflow-hidden rounded-[20px] border border-[#d9d3c7] bg-white p-6 shadow-sm sm:p-7">
          <div className="absolute right-10 top-0 h-6 w-4 rounded-b-sm bg-[#c8553d] shadow-sm" />
          <div className="mb-4 flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
            <div>
              <span className="mb-1 block font-mono text-xs font-semibold uppercase tracking-wider text-[#2c4a8a]">Registro de decisão{d.adr ? ` · ${d.adr}` : ''}</span>
              <h2 className="font-hl-serif text-xl font-semibold leading-snug text-[#1d232b] sm:text-2xl">Escolhido: {d.escolhido}</h2>
            </div>
            <div className="hl-carimbo inline-flex shrink-0 -rotate-2 flex-col items-center justify-center self-start rounded-md px-3 py-1.5">
              <span className="font-hl-serif text-sm font-bold tracking-widest">決定</span>
              <span className="font-mono text-[9px] font-bold uppercase tracking-tight">Decidido</span>
              <span className="font-mono text-[8px] text-[#c8553d]/90">{d.data}</span>
            </div>
          </div>
          <div className="my-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {d.restricoes.map((r, i) => (
              <div key={r.texto} className="flex items-center gap-2.5 rounded-xl border border-[#d9d3c7]/80 bg-[#fcf9f0] p-3">
                <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${corRestricao[i % 3]}`}><span className="material-symbols-outlined text-[18px]">{r.icone}</span></div>
                <div className="flex min-w-0 flex-col"><span className="font-mono text-[10px] uppercase text-[#5b6876]">Restrição</span><span className="text-xs font-semibold text-[#1d232b]">{r.texto}</span></div>
              </div>
            ))}
          </div>
          <div className="rounded-xl border-l-4 border-[#2c4a8a] bg-[#f6f3ec] p-4 text-xs leading-relaxed text-[#1d232b] sm:text-sm">
            <p><strong className="font-semibold text-[#2c4a8a]">Nota: </strong>{d.nota}</p>
          </div>
        </article>

        {/* 2. Matriz comparativa */}
        <article className="flex flex-col gap-5 rounded-[20px] border border-[#d9d3c7] bg-white p-6 shadow-sm sm:p-7">
          <div className="flex flex-col justify-between gap-2 border-b border-[#d9d3c7] pb-3 sm:flex-row sm:items-center">
            <div>
              <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#5b6876]">Matriz de análise comparativa</span>
              <h3 className="font-hl-serif text-lg font-semibold text-[#1d232b]">Opções avaliadas</h3>
            </div>
            <span className="self-start rounded-full bg-[#2f7d4f]/10 px-2.5 py-1 font-mono text-xs font-medium text-[#2f7d4f]">1 escolhida · {descartadas.length} descartadas</span>
          </div>
          <div className="-mx-2 overflow-x-auto sm:mx-0">
            <div className={`grid gap-3 px-2 pt-3 text-xs sm:px-0`} style={{ gridTemplateColumns: `repeat(${d.opcoes.length}, minmax(160px, 1fr))` }}>
              {[escolhida, ...descartadas].map((o) => (
                <div key={o.nome} className={`relative flex flex-col justify-between rounded-xl p-3 ${o.escolhida ? 'border-2 border-[#2f7d4f] bg-[#2f7d4f]/5 shadow-sm' : 'border border-[#d9d3c7] bg-[#fcf9f0]'}`}>
                  {o.escolhida && <div className="absolute -top-3 left-3 rounded bg-[#2f7d4f] px-2 py-0.5 font-mono text-[10px] font-bold text-white">★ ESCOLHIDA</div>}
                  <div>
                    <div className={`pb-3 ${o.escolhida ? 'border-b border-[#2f7d4f]/20 pt-2' : 'border-b border-[#d9d3c7]'}`}>
                      <span className={`block font-hl-serif text-sm text-[#1d232b] ${o.escolhida ? 'font-bold' : 'font-semibold'}`}>{o.escolhida ? o.nome : `${o.rotulo} · ${o.nome}`}</span>
                    </div>
                    <div className={`divide-y py-1 ${o.escolhida ? 'divide-[#2f7d4f]/15' : 'divide-[#d9d3c7]/60'}`}>
                      {d.criterios.map((c, i) => {
                        const [v, m] = o.valores[i] || ['—', 'meio'];
                        return (
                          <div key={c} className="flex items-start justify-between gap-1 py-2.5">
                            <span className="text-[11px] text-[#5b6876]">{c}:</span>
                            <span className={`inline-flex items-center gap-1 text-right font-mono text-[11px] ${m === 'nao' ? 'font-bold text-[#c8553d]' : m === 'ok' && o.escolhida ? 'font-bold text-[#2f7d4f]' : 'font-medium text-[#1d232b]'}`}>
                              {v}<span className={`material-symbols-outlined text-[15px] ${ICONE[m].cor}`}>{ICONE[m].nome}</span>
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  {o.escolhida
                    ? <div className="mt-3 rounded-lg border border-[#2f7d4f]/30 bg-[#2f7d4f]/15 p-2 font-mono text-[10px] leading-tight text-[#2f7d4f]">Decidido em {d.data}.</div>
                    : o.descartada && <div className="mt-3 rounded-lg border border-[#c8553d]/25 bg-[#c8553d]/10 p-2 font-mono text-[10px] leading-tight text-[#c8553d]"><span className="font-bold">Descartada: </span>{o.descartada}</div>}
                </div>
              ))}
            </div>
          </div>
        </article>

        {/* 3. Ganhos e custos */}
        <article className="rounded-[20px] border border-[#d9d3c7] bg-white p-6 shadow-sm sm:p-7">
          <div className="mb-5"><span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#5b6876]">Balanço</span><h3 className="font-hl-serif text-lg font-semibold text-[#1d232b]">O que se ganha e o que se perde</h3></div>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="flex flex-col gap-3 rounded-2xl border border-[#2f7d4f]/30 bg-[#2f7d4f]/5 p-5">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#2f7d4f]"><span className="material-symbols-outlined text-[20px]">add_circle</span><h4>Ganhos</h4></div>
              <ul className="space-y-3 text-xs text-[#1d232b] sm:text-sm">{d.ganhos.map((g) => <li key={g} className="flex items-start gap-2.5"><span className="material-symbols-outlined mt-0.5 shrink-0 text-[18px] text-[#2f7d4f]">check</span><span>{g}</span></li>)}</ul>
            </div>
            <div className="flex flex-col gap-3 rounded-2xl border border-[#c8553d]/30 bg-[#c8553d]/5 p-5">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#c8553d]"><span className="material-symbols-outlined text-[20px]">remove_circle</span><h4>Custos e concessões</h4></div>
              <ul className="space-y-3 text-xs text-[#1d232b] sm:text-sm">{d.custos.map((g) => <li key={g} className="flex items-start gap-2.5"><span className="material-symbols-outlined mt-0.5 shrink-0 text-[18px] text-[#c8553d]">warning</span><span>{g}</span></li>)}</ul>
            </div>
          </div>
        </article>

        {/* 4. Quando reavaliar */}
        <article className="flex flex-col items-start gap-5 rounded-[20px] border border-[#d9d3c7] bg-white p-6 shadow-sm sm:flex-row">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#b86a04]/25 bg-[#b86a04]/10 text-[#b86a04]"><span className="material-symbols-outlined text-[24px]">published_with_changes</span></div>
          <div className="flex flex-1 flex-col gap-3">
            <div><span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#b86a04]">Revisão contínua</span><h3 className="font-hl-serif text-lg font-semibold text-[#1d232b]">Quando reavaliar esta decisão</h3></div>
            <ul className="space-y-2 text-xs text-[#1d232b] sm:text-sm">{d.reavaliar.map((r) => <li key={r} className="flex items-start gap-2"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#b86a04]" /><span>{r}</span></li>)}</ul>
            {d.secaoGuia && <span className="inline-flex items-center gap-1.5 self-start rounded-lg bg-[#2c4a8a]/5 px-2.5 py-1 font-mono text-xs font-semibold text-[#2c4a8a]">Ver no Guia, seção {d.secaoGuia}</span>}
          </div>
        </article>
      </div>

      {/* Coluna lateral */}
      <aside className="flex flex-col gap-6 lg:col-span-4">
        <div className="flex flex-col gap-4 rounded-[20px] border border-[#d9d3c7] bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between"><span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#2c4a8a]">📐 Planta da decisão</span><span className="font-mono text-[10px] text-[#5b6876]">{licao.curto}</span></div>
          <div className="relative overflow-hidden rounded-xl border border-[#2c4a8a]/40 bg-[#1c325e] p-3" style={{ backgroundImage: 'linear-gradient(rgba(155,183,255,0.12) 1px, transparent 1px), linear-gradient(90deg, rgba(155,183,255,0.12) 1px, transparent 1px)', backgroundSize: '14px 14px' }}>
            <div className="mb-1 flex justify-between font-mono text-[9px] text-[#9bb7ff]/70"><span>PROJETO: {licao.id.toUpperCase()}</span><span>{d.data}</span></div>
            <div className="h-56 rounded-lg bg-[#faf8f4]/95">
              <CenaIsometrica cena={licao.cena} ativo={null} onNo={() => undefined} etiquetas={false} tags={false} zoom={1} giro={0} />
            </div>
          </div>
          <div className="flex items-center gap-2 rounded-lg border border-[#d9d3c7] bg-[#f6f4ea] px-3 py-1.5 font-mono text-[11px] text-[#5b6876]"><span className="material-symbols-outlined text-[15px] text-[#2c4a8a]">history_edu</span><span>Fonte: {d.fonte}</span></div>
        </div>
        {d.ficha && (
          <div className="flex flex-col gap-4 rounded-[20px] border border-[#d9d3c7] bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between border-b border-[#d9d3c7] pb-3"><div className="flex items-center gap-2"><span className="material-symbols-outlined text-[18px] text-[#2c4a8a]">memory</span><h4 className="font-hl-serif text-sm font-semibold text-[#1d232b]">Resumo da ficha técnica</h4></div></div>
            <dl className="space-y-2.5 font-mono text-xs">{d.ficha.map(([k, v], i) => <div key={k} className={`flex justify-between gap-3 py-1 ${i < d.ficha!.length - 1 ? 'border-b border-[#eae8dd]' : ''}`}><dt className="font-hl-sans text-[#5b6876]">{k}:</dt><dd className="text-right font-semibold text-[#1d232b]">{v}</dd></div>)}</dl>
          </div>
        )}
        {d.anotacao && (
          <div className="relative rounded-[20px] border-2 border-dashed border-[#c8553d]/40 bg-[#fbf9f2] p-5 shadow-sm">
            <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-[#d9d3c7]/70 px-4 py-0.5 font-mono text-[9px] uppercase tracking-widest text-[#5b6876]">Anotação do caderno</div>
            <div className="mt-2 flex items-start gap-2.5"><span className="material-symbols-outlined shrink-0 text-[20px] text-[#c8553d]">edit_note</span><p className="font-hl-serif text-xs italic leading-relaxed text-[#1d232b]">{d.anotacao}</p></div>
          </div>
        )}
      </aside>
    </div>
  );
}
