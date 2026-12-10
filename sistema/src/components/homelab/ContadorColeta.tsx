'use client';

// 02/12/2026 — Contador da coleta automática: quanto falta para a rotina rodar, quando o próximo item será capturado
// e o resultado da última rodada (com aviso explicando quando ela rodou e não gravou nenhum preço).

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { obterStatusColeta, type StatusColeta } from '@/lib/supabase/homelab';

const QUINZE_MIN = 15 * 60_000;
/** A rotina roda nos minutos 0, 15, 30 e 45 de cada hora. */
const proximaRodada = (agora: number) => Math.floor(agora / QUINZE_MIN) * QUINZE_MIN + QUINZE_MIN;

function duracao(ms: number): string {
  if (ms <= 0) return 'agora';
  const s = Math.floor(ms / 1000);
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), ss = s % 60;
  if (d > 0) return `${d}d ${h}h ${String(m).padStart(2, '0')}min`;
  if (h > 0) return `${h}h ${String(m).padStart(2, '0')}min`;
  return `${String(m).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
}
const quando = (iso: string) => new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

export function ContadorColeta({ projetoId }: { projetoId: string }) {
  const [st, setSt] = useState<StatusColeta | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [desvio, setDesvio] = useState(0); // relógio do servidor − relógio do aparelho
  const [agora, setAgora] = useState(Date.now());

  const carregar = useCallback(() => {
    obterStatusColeta(projetoId)
      .then((s) => { setSt(s); setDesvio(new Date(s.agora).getTime() - Date.now()); setErro(null); })
      .catch((e) => setErro(e.message || String(e)));
  }, [projetoId]);

  useEffect(() => { carregar(); }, [carregar]);
  useEffect(() => {
    const t = setInterval(() => setAgora(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  // Depois de cada rodada (com 90 s de folga para a coleta terminar), relê o resultado.
  const ref = agora + desvio;
  const rodada = proximaRodada(ref);
  useEffect(() => {
    const espera = rodada - ref + 90_000;
    const t = setTimeout(carregar, Math.max(espera, 5_000));
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rodada, carregar]);

  if (erro) return <p className="text-[12.5px] text-hl-on-surface-variant">Contador indisponível: {erro}</p>;
  if (!st) return <p className="text-[12.5px] text-hl-on-surface-variant">Carregando o contador…</p>;

  const bloqueio = !st.rotina_ativa ? 'A rotina automática está desligada no servidor.'
    : !st.projeto_ativo ? 'A coleta deste projeto está pausada.'
    : !st.fontes_ativas ? 'As fontes de busca (SerpApi e Tavily) estão desligadas no painel de administração.'
    : null;

  // Próxima captura de preço: se já há item vencido, é a próxima rodada; senão, a primeira rodada depois do vencimento.
  const vence = st.proximo_item ? new Date(st.proximo_item.vence).getTime() : null;
  const captura = st.pendentes > 0 ? rodada : vence ? proximaRodada(Math.max(vence, ref) - 1) : null;
  const u = st.ultima;

  return (
    <div className="grid gap-2.5">
      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-2xl border border-hl-outline-variant bg-[#faf8f2] px-4 py-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-hl-on-surface-variant">Próxima rodada da API</p>
          <p className="mt-0.5 text-[22px] font-bold tabular-nums text-hl-on-surface">{bloqueio ? '—' : duracao(rodada - ref)}</p>
          <p className="text-[11.5px] text-hl-on-surface-variant">{bloqueio ? 'parada' : `às ${new Date(rodada).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })} · a cada 15 min`}</p>
        </div>
        <div className="rounded-2xl border border-hl-outline-variant bg-[#faf8f2] px-4 py-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-hl-on-surface-variant">Próxima captura de preço</p>
          <p className="mt-0.5 text-[22px] font-bold tabular-nums text-hl-on-surface">{bloqueio || captura == null ? '—' : duracao(captura - ref)}</p>
          <p className="truncate text-[11.5px] text-hl-on-surface-variant">
            {captura == null ? 'nenhum item na pesquisa'
              : st.pendentes > 0 ? `${st.pendentes} ${st.pendentes === 1 ? 'item na fila' : 'itens na fila'} (3 por rodada)`
              : st.proximo_item?.item}
          </p>
        </div>
      </div>

      {st.lojas_avaliar > 0 && (
        <Link href="/homelab/lojas" className="flex items-center gap-1.5 rounded-xl border border-hl-outline-variant bg-hl-card px-3 py-2 text-[12.5px] text-hl-on-surface hover:border-hl-primary">
          <span className="material-symbols-outlined text-[17px] text-hl-primary" aria-hidden>storefront</span>
          {st.lojas_avaliar} {st.lojas_avaliar === 1 ? 'loja para avaliar' : 'lojas para avaliar'}: decida se a coleta continua trazendo preço delas.
        </Link>
      )}

      {bloqueio && (
        <p className="rounded-xl border border-[#e8c48a] bg-[#fdf3e1] px-3 py-2 text-[12.5px] text-[#6b4a12]">{bloqueio}</p>
      )}

      {u && (
        u.status === 'gravou' ? (
          <p className="text-[12.5px] text-hl-on-surface-variant">
            Última rodada {quando(u.iniciado_em)}: {u.gravados} {u.gravados === 1 ? 'preço novo gravado' : 'preços novos gravados'}
            {u.sem_mudanca ? `, ${u.sem_mudanca} sem mudança` : ''}.
          </p>
        ) : (
          <div className="rounded-xl border border-[#e8c48a] bg-[#fdf3e1] px-3 py-2.5 text-[12.5px] text-[#6b4a12]">
            <p className="flex items-center gap-1.5 font-semibold">
              <span className="material-symbols-outlined text-[17px]" aria-hidden>warning</span>
              {u.status === 'erro' ? `A coleta de ${quando(u.iniciado_em)} falhou` : `A coleta de ${quando(u.iniciado_em)} rodou e não salvou preço`}
            </p>
            {u.detalhe.length ? (
              <ul className="mt-1 grid gap-0.5">
                {u.detalhe.map((d) => (
                  <li key={d.item_id}>
                    <Link href={`/homelab/${projetoId}/itens/${d.item_id}`} className="font-semibold hover:underline">{d.item}</Link>
                    {': '}{explicar(d)}
                    {!!d.recusas?.length && (
                      <details className="mt-1">
                        <summary className="cursor-pointer text-[12px] underline">Ver anúncios recusados ({d.recusas.length})</summary>
                        <ul className="mt-1 grid gap-0.5 pl-3 text-[12px]">
                          {d.recusas.map((r, i) => (
                            <li key={i}>{r.loja || 'Loja?'}{r.preco != null ? ` · R$ ${r.preco.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}` : ''} · {r.titulo || '—'} <em>({r.motivo})</em></li>
                          ))}
                        </ul>
                      </details>
                    )}
                  </li>
                ))}
              </ul>
            ) : u.motivo ? <p className="mt-1">{u.motivo}</p> : null}
          </div>
        )
      )}
    </div>
  );
}

function explicar(d: StatusColeta['ultima'] extends infer U ? U extends { detalhe: (infer D)[] } ? D : never : never): string {
  if (d.erro) return d.obs.replace(/^\d{2}\/\d{2}\/\d{4}: /, '');
  if (d.achados > 0 && d.sem_mudanca === d.achados) return 'achou o preço, mas está igual ao último registro — a coleta só grava quando o preço muda.';
  if (d.achados === 0) return `nenhum anúncio do modelo exato nas lojas aceitas. ${d.obs.replace(/^\d{2}\/\d{2}\/\d{4}: nenhum anúncio do modelo exato\.?\s*/, '')}`.trim();
  return d.obs.replace(/^\d{2}\/\d{2}\/\d{4}: /, '');
}
