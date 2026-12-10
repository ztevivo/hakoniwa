'use client';

// Histórico da coleta automática do item, loja por loja: quando o preço mudou (gravado) e quando ficou igual
// (mantido — "o preço manteve em R$ X na data X porque não mudou desde o último registro").
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase/client';
import { fmtBRL } from '@/components/homelab/ui';

type Registro = {
  id: string; loja: string; preco: number; preco_anterior: number | null; anterior_em: string | null;
  situacao: 'gravado' | 'mantido'; motivo: string | null; link: string | null; criado_em: string;
};

const quando = (iso: string) => new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' });

export function HistoricoColeta({ itemId }: { itemId: string }) {
  const [regs, setRegs] = useState<Registro[] | null>(null);
  const [todos, setTodos] = useState(false);

  useEffect(() => {
    supabase.from('hl_coleta_registros').select('id, loja, preco, preco_anterior, anterior_em, situacao, motivo, link, criado_em')
      .eq('item_id', itemId).order('criado_em', { ascending: false }).limit(60)
      .then(({ data }) => setRegs((data as Registro[]) || []));
  }, [itemId]);

  if (regs === null) return null;
  const lista = todos ? regs : regs.slice(0, 8);
  return (
    <div className="mt-6 rounded-xl border border-[#d9d3c7] bg-[#fcf9f0] p-3.5">
      <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-[#1d232b]">
        <span className="material-symbols-outlined text-[16px] text-[#2c4a8a]">history</span>Histórico da coleta
      </div>
      {regs.length === 0 ? (
        <p className="text-[11px] text-[#5b6876]">As próximas coletas automáticas aparecem aqui, loja por loja, dizendo se o preço mudou ou se manteve.</p>
      ) : (
        <ol className="relative space-y-2.5 border-l border-[#d9d3c7] pl-3.5">
          {lista.map((r) => (
            <li key={r.id} className="relative text-[11px] leading-snug">
              <span className={`absolute -left-[19px] top-1 h-2.5 w-2.5 rounded-full ring-2 ring-[#fcf9f0] ${r.situacao === 'gravado' ? 'bg-[#2c4a8a]' : 'bg-[#bbbaaf]'}`} />
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-semibold text-[#1d232b]">{r.loja}</span>
                <span className="font-mono font-bold text-[#1d232b]">{fmtBRL(Number(r.preco))}</span>
              </div>
              <p className="text-[#5b6876]">
                <span className={`mr-1 rounded px-1 py-px text-[10px] font-semibold uppercase tracking-wide ${r.situacao === 'gravado' ? 'bg-[#dde5f7] text-[#14254d]' : 'bg-[#efece3] text-[#65655c]'}`}>
                  {r.situacao === 'gravado' ? 'gravado' : 'mantido'}
                </span>
                {quando(r.criado_em)}{r.motivo ? ` · ${r.motivo}` : ''}
              </p>
            </li>
          ))}
        </ol>
      )}
      {regs.length > 8 && (
        <button type="button" onClick={() => setTodos(!todos)} className="mt-2 text-[11px] font-semibold text-[#2c4a8a]">
          {todos ? 'Mostrar menos' : `Ver tudo (${regs.length})`}
        </button>
      )}
    </div>
  );
}
