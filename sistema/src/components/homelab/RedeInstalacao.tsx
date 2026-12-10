'use client';

// Rede e instalação de um equipamento (Stitch, tela "Detalhe Roteador seki (Rede e instalação)", nov10):
// nome na rede, IP (definido ou proposto), VLAN, porta, tomada e observação; ao lado, a etiqueta 15 × 30 mm
// como vai sair; embaixo, o plano de endereços do projeto.

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { EtiquetaSvg, FORMATOS, medirEtiqueta } from '@/components/homelab/etiquetas/EtiquetaSvg';
import { linhasDoItem } from '@/components/homelab/etiquetas/doItem';
import { salvarRede, type DadosRede } from '@/lib/supabase/homelab';
import type { Etiqueta, Item, Projeto } from '@/types/homelab';

/** VLANs do plano de rede (docs/homelab/hakoniwa/README.md). */
const VLANS: { id: number; nome: string }[] = [
  { id: 10, nome: 'Servidores' }, { id: 20, nome: 'IoT' }, { id: 30, nome: 'Pessoal' }, { id: 40, nome: 'Visitas' }, { id: 50, nome: 'Laboratório' },
];
const nomeVlan = (v: number | null) => (v ? `${v}${VLANS.find((x) => x.id === v) ? ` · ${VLANS.find((x) => x.id === v)!.nome}` : ''}` : '—');
const IP_OK = /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/;
const ipNum = (ip: string | null) => (ip ? ip.split('.').reduce((s, p) => s * 256 + Number(p), 0) : Infinity);

const campo = 'w-full rounded-xl border border-[#bbbaaf]/80 bg-white px-3.5 py-2.5 font-mono text-xs text-[#1d232b] focus:border-[#4662a4] focus:outline-none focus:ring-1 focus:ring-[#4662a4]';

function ChipStatus({ st }: { st: 'definido' | 'proposto' | 'sem' }) {
  if (st === 'definido') return <span className="inline-flex items-center rounded border border-[#2f7d4f]/25 bg-[#2f7d4f]/10 px-2 py-0.5 text-[10px] font-medium text-[#2f7d4f]">definido</span>;
  if (st === 'proposto') return <span className="inline-flex items-center rounded border border-[#f59e0b]/30 bg-[#f59e0b]/15 px-2 py-0.5 text-[10px] font-medium text-[#b45309]">proposto</span>;
  return <span className="inline-flex items-center rounded border border-[#bbbaaf]/60 bg-[#eae8dd] px-2 py-0.5 text-[10px] font-medium text-[#65655c]">sem rede</span>;
}

export function RedeInstalacao({ item, itens, projeto, aoSalvar }: { item: Item; itens: Item[]; projeto: Projeto; aoSalvar: () => Promise<void> }) {
  const inicial = (): DadosRede => ({
    hostname: item.hostname, ip: item.ip, ip_status: item.ip_status, vlan: item.vlan, porta: item.porta,
    tomada: item.tomada, rede_obs: item.rede_obs, sem_rede: item.sem_rede,
  });
  const [d, setD] = useState<DadosRede>(inicial);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { setD(inicial()); }, [item.id, item.hostname, item.ip, item.ip_status, item.vlan, item.porta, item.tomada, item.rede_obs, item.sem_rede]);

  const mudou = JSON.stringify(d) !== JSON.stringify(inicial());
  const ipInvalido = !!d.ip && !IP_OK.test(d.ip.trim());
  const ipRepetido = !!d.ip && itens.some((i) => i.id !== item.id && !i.excluido_em && i.ip === d.ip?.trim() && i.hostname !== d.hostname);
  const sufixo = projeto.nome === 'hakoniwa' ? '.lan.exemplo.com.br' : '.lan';

  const salvar = async (extra?: Partial<DadosRede>) => {
    if (ipInvalido) return;
    setSalvando(true); setErro(null);
    try { await salvarRede(item.id, { ...d, ...extra }); await aoSalvar(); } catch (e) { setErro(e instanceof Error ? e.message : 'Não deu para salvar.'); } finally { setSalvando(false); }
  };

  // Etiqueta como vai sair (com o que está no formulário agora).
  const f = FORMATOS.find((x) => x.id === 'fita-15x30')!;
  const etq: Etiqueta = {
    id: 'previa', projeto_id: projeto.id, item_id: item.id, tipo: 'equipamento', qr: true, copias: 1, ordem: 0,
    ...linhasDoItem({ ...item, ...d, ip: d.ip?.trim() || null }),
  };
  const url = typeof window !== 'undefined' ? `${window.location.origin}/homelab/${projeto.id}/itens/${item.id}` : undefined;
  const medida = medirEtiqueta(etq, f, true);
  const letra = medida.letra;

  // Plano de endereços: um por nome de rede (as variantes do mesmo aparelho contam uma vez).
  const plano = useMemo(() => {
    const vistos = new Map<string, Item>();
    for (const i of itens) {
      if (i.excluido_em || !i.hostname) continue;
      const k = i.hostname;
      const atual = vistos.get(k);
      if (!atual || (i.id === item.id) || (!atual.ip && i.ip)) vistos.set(k, i);
    }
    return Array.from(vistos.values()).sort((a, b) => Number(a.sem_rede) - Number(b.sem_rede) || ipNum(a.ip) - ipNum(b.ip));
  }, [itens, item.id]);
  const st = (i: Item) => (i.sem_rede || !i.ip ? 'sem' : i.ip_status === 'proposto' ? 'proposto' : 'definido') as 'definido' | 'proposto' | 'sem';
  const conta = { definido: plano.filter((i) => st(i) === 'definido').length, proposto: plano.filter((i) => st(i) === 'proposto').length, sem: plano.filter((i) => st(i) === 'sem').length };

  return (
    <div id="rede" className="scroll-mt-24 space-y-6">
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* A) Rede e instalação */}
        <div className="relative overflow-hidden rounded-[20px] border border-[#d9d3c7] bg-white p-6 shadow-[0_2px_8px_-2px_rgba(56,56,48,0.05),0_1px_3px_0_rgba(56,56,48,0.03)] sm:p-7 lg:col-span-8">
          <div className="mb-6 flex items-center justify-between border-b border-[#bbbaaf]/50 pb-4">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#2c4a8a]/10 text-[#2c4a8a]">
                <span className="material-symbols-outlined text-[22px]">lan</span>
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-bold text-[#1d232b]">Rede e instalação</h2>
                  <span className="rounded border border-[#c8553d]/20 bg-[#c8553d]/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#c8553d]">Novo</span>
                </div>
                <p className="text-xs text-[#65655c]">Endereço na rede e onde o aparelho fica ligado</p>
              </div>
            </div>
            <div className="hidden items-center gap-1 font-mono text-[11px] text-[#65655c]/70 sm:flex">
              <span className="material-symbols-outlined text-[14px]">edit_note</span><span>FICHA TÉCNICA</span>
            </div>
          </div>

          <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); void salvar(); }}>
            <label className="flex cursor-pointer select-none items-center gap-2 text-xs text-[#1d232b]">
              <input type="checkbox" checked={d.sem_rede} onChange={(e) => setD({ ...d, sem_rede: e.target.checked })} className="h-4 w-4 rounded border-[#d9d3c7] accent-[#2c4a8a]" />
              Este aparelho não vai na rede (nobreak, switch simples, acessório)
            </label>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#1d232b]" htmlFor="rede-host">Nome na rede (hostname)</label>
                <div className="flex overflow-hidden rounded-xl border border-[#bbbaaf]/80 bg-white shadow-sm focus-within:border-[#4662a4] focus-within:ring-1 focus-within:ring-[#4662a4]">
                  <input id="rede-host" className="w-full min-w-0 border-0 bg-transparent px-3.5 py-2.5 font-mono text-sm font-bold text-[#1d232b] focus:outline-none focus:ring-0"
                    value={d.hostname || ''} placeholder="seki" onChange={(e) => setD({ ...d, hostname: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '') || null })} />
                  {!d.sem_rede && <span className="inline-flex select-none items-center whitespace-nowrap border-l border-[#bbbaaf]/40 bg-[#f0eee4]/60 px-3 font-mono text-xs text-[#65655c]">{sufixo}</span>}
                </div>
                <p className="mt-1 text-[11px] text-[#65655c]">Nome curto que vai na linha 1 da etiqueta.</p>
              </div>

              <div className={d.sem_rede ? 'pointer-events-none opacity-40' : ''}>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-xs font-semibold text-[#1d232b]" htmlFor="rede-ip">Endereço IP fixo</label>
                  {d.ip && d.ip_status === 'proposto' ? (
                    <span className="inline-flex items-center gap-1 rounded border border-[#f59e0b]/30 bg-[#f59e0b]/15 px-2 py-0.5 text-[10px] font-medium text-[#b45309]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#d97706]" />proposto — confirme
                    </span>
                  ) : d.ip ? (
                    <span className="inline-flex items-center gap-1 rounded border border-[#2f7d4f]/25 bg-[#2f7d4f]/10 px-2 py-0.5 text-[10px] font-medium text-[#2f7d4f]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#2f7d4f]" />definido
                    </span>
                  ) : <span className="rounded border border-[#bbbaaf]/60 bg-[#f6f4ea] px-2 py-0.5 font-mono text-[10px] text-[#65655c]">IP a definir</span>}
                </div>
                <div className="flex items-center gap-2">
                  <input id="rede-ip" className={`${campo} text-sm font-semibold tabular-nums ${ipInvalido ? 'border-[#c8553d] focus:border-[#c8553d] focus:ring-[#c8553d]' : ''}`}
                    value={d.ip || ''} placeholder="192.168.10.1" inputMode="decimal"
                    onChange={(e) => setD({ ...d, ip: e.target.value.replace(/[^0-9.]/g, '') || null, ip_status: 'definido' })} />
                  {item.ip && item.ip_status === 'proposto' && d.ip === item.ip && (
                    <button type="button" disabled={salvando} onClick={() => void salvar({ ip_status: 'definido' })} title="Confirmar este IP"
                      className="flex items-center gap-1 rounded-xl border border-[#bbbaaf]/80 bg-[#f0eee4] px-3 py-2.5 text-xs font-semibold text-[#1d232b] transition-colors hover:border-[#818177] hover:bg-[#eae8dd] active:scale-[0.98]">
                      <span className="material-symbols-outlined text-[16px] text-[#2f7d4f]">check_circle</span><span>Confirmar</span>
                    </button>
                  )}
                </div>
                <p className={`mt-1 text-[11px] ${ipInvalido || ipRepetido ? 'text-[#c8553d]' : 'text-[#65655c]'}`}>
                  {ipInvalido ? 'Endereço incompleto: use quatro números de 0 a 255, como 192.168.10.1.'
                    : ipRepetido ? 'Este IP já está em outro aparelho do plano.'
                    : 'Reserva no DHCP do roteador: o aparelho sempre recebe este endereço.'}
                </p>
              </div>
            </div>

            <div className={`pt-2 ${d.sem_rede ? 'pointer-events-none opacity-40' : ''}`}>
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-semibold text-[#1d232b]">VLAN (rede separada)</span>
                {d.vlan && <span className="font-mono text-[11px] text-[#2c4a8a]">ID: {d.vlan}</span>}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {VLANS.map((v) => {
                  const ativa = d.vlan === v.id;
                  return (
                    <button key={v.id} type="button" onClick={() => setD({ ...d, vlan: ativa ? null : v.id })}
                      className={ativa ? 'flex items-center gap-1.5 rounded-xl bg-[#2c4a8a] px-3.5 py-2 font-mono text-xs font-semibold text-white shadow-sm transition-transform active:scale-[0.98]'
                        : 'rounded-xl border border-[#bbbaaf]/70 bg-[#f6f4ea] px-3.5 py-2 font-mono text-xs text-[#65655c] transition-colors hover:bg-[#f0eee4]'}>
                      {ativa && <span className="h-2 w-2 rounded-full bg-[#fdffdb]" />}
                      <span>{v.id} · {v.nome}</span>
                      {ativa && <span className="material-symbols-outlined text-[14px]">check</span>}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 pt-1 md:grid-cols-2">
              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#1d232b]" htmlFor="rede-porta">
                  <span className="material-symbols-outlined text-[15px] text-[#4662a4]">settings_ethernet</span>Porta física / ligação
                </label>
                <input id="rede-porta" className={campo} value={d.porta || ''} placeholder="ex.: porta 3 do hashi" onChange={(e) => setD({ ...d, porta: e.target.value || null })} />
                <span className="mt-1 block text-[11px] text-[#65655c]">Em que porta de switch ou painel o cabo chega.</span>
              </div>
              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#1d232b]" htmlFor="rede-tomada">
                  <span className="material-symbols-outlined text-[15px] text-[#c8553d]">power</span>Alimentação / tomada
                </label>
                <input id="rede-tomada" className={campo} value={d.tomada || ''} placeholder="ex.: hori · saída 2 (nobreak)" onChange={(e) => setD({ ...d, tomada: e.target.value || null })} />
                <span className="mt-1 block text-[11px] text-[#65655c]">Onde o aparelho está ligado na energia.</span>
              </div>
            </div>

            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#1d232b]" htmlFor="rede-obs">
                <span className="material-symbols-outlined text-[15px] text-[#65655c]">stylus_note</span>Anotações de instalação
              </label>
              <textarea id="rede-obs" rows={2} className="w-full resize-none rounded-xl border border-[#bbbaaf]/80 bg-white px-3.5 py-2 text-xs text-[#1d232b] focus:border-[#4662a4] focus:outline-none focus:ring-1 focus:ring-[#4662a4]"
                value={d.rede_obs || ''} onChange={(e) => setD({ ...d, rede_obs: e.target.value || null })} />
            </div>

            {erro && <p className="text-xs text-[#c8553d]">{erro}</p>}
            <div className="flex items-center justify-end gap-3 border-t border-[#bbbaaf]/40 pt-3">
              <button type="button" disabled={!mudou} onClick={() => setD(inicial())} className="rounded-xl px-4 py-2 text-xs font-medium text-[#65655c] transition-colors hover:bg-[#f6f4ea] hover:text-[#1d232b] disabled:opacity-40">Cancelar</button>
              <button type="submit" disabled={!mudou || salvando || ipInvalido} className="flex items-center gap-1.5 rounded-xl bg-[#2c4a8a] px-5 py-2 text-xs font-bold text-white shadow-sm transition-colors hover:bg-[#4662a4] active:scale-[0.98] disabled:opacity-50">
                <span className="material-symbols-outlined text-[16px]">save</span><span>{salvando ? 'Salvando…' : 'Salvar alterações'}</span>
              </button>
            </div>
          </form>
        </div>

        {/* B) Na etiqueta física */}
        <div className="relative flex flex-col justify-between rounded-[20px] border border-[#d9d3c7] bg-white p-6 shadow-[0_2px_8px_-2px_rgba(56,56,48,0.05),0_1px_3px_0_rgba(56,56,48,0.03)] lg:col-span-4">
          <div>
            <div className="mb-5 flex items-center justify-between border-b border-[#bbbaaf]/50 pb-3">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[20px] text-[#c8553d]">label</span>
                <h3 className="text-sm font-bold text-[#1d232b]">Na etiqueta física</h3>
              </div>
              <span className="font-mono text-[11px] text-[#65655c]">15 × 30 mm</span>
            </div>
            <p className="mb-4 text-xs text-[#65655c]">Como sai na etiquetadora de 15 × 30 mm, com o que está preenchido ao lado.</p>
            <div className="flex items-center justify-center rounded-xl border border-[#bbbaaf]/60 bg-[#f0eee4] p-3">
              <EtiquetaSvg e={etq} f={f} url={url} borda className="h-auto w-full max-w-[280px] rounded-md bg-white shadow-sm" />
            </div>
            <div className="mt-4 space-y-1.5 font-mono text-[11px] text-[#65655c]">
              <div className="flex justify-between border-b border-[#bbbaaf]/30 py-1"><span>Linhas:</span><span className="font-semibold text-[#1d232b]">nome · função · rede · modelo</span></div>
              <div className="flex justify-between border-b border-[#bbbaaf]/30 py-1"><span>Menor letra:</span><span className="font-semibold text-[#1d232b]">{letra.toFixed(1).replace('.', ',')} mm{medida.semQr ? ` · sem QR ${medida.semQr.toFixed(1).replace('.', ',')} mm` : ''}</span></div>
              <div className="flex justify-between py-1"><span>QR:</span><span className="font-semibold text-[#1d232b]">abre esta ficha no celular</span></div>
            </div>
          </div>
          <div className="mt-6 pt-3">
            <Link href={`/homelab/${projeto.id}/etiquetas`} className="group inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#bbbaaf] bg-[#fcf9f0] px-4 py-2.5 text-xs font-bold text-[#4662a4] transition-colors hover:bg-[#f6f4ea] active:scale-[0.98]">
              <span className="material-symbols-outlined text-[16px] text-[#c8553d]">print</span><span>Abrir Etiquetas</span>
              <span className="material-symbols-outlined text-[16px] transition-transform group-hover:translate-x-1">arrow_forward</span>
            </Link>
          </div>
        </div>
      </div>

      {/* C) Plano de endereços */}
      {plano.length > 0 && (
        <section className="rounded-[20px] border border-[#d9d3c7] bg-white p-6 shadow-[0_2px_8px_-2px_rgba(56,56,48,0.05),0_1px_3px_0_rgba(56,56,48,0.03)] sm:p-7">
          <div className="mb-5 flex flex-col justify-between gap-3 border-b border-[#bbbaaf]/50 pb-4 sm:flex-row sm:items-center">
            <div>
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[20px] text-[#2c4a8a]">table_chart</span>
                <h3 className="text-base font-bold text-[#1d232b]">Plano de endereços</h3>
              </div>
              <p className="text-xs text-[#65655c]">Nomes e IPs fixos dos aparelhos do projeto</p>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <div className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#2f7d4f]" /><span className="font-medium text-[#65655c]">{conta.definido} definidos</span></div>
              <div className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#d97706]" /><span className="font-medium text-[#65655c]">{conta.proposto} propostos</span></div>
              <div className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#818177]" /><span className="font-medium text-[#65655c]">{conta.sem} sem rede</span></div>
            </div>
          </div>
          <div className="overflow-x-auto rounded-xl border border-[#bbbaaf]/60">
            <table className="w-full min-w-[620px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#bbbaaf]/60 bg-[#f0eee4]/80 font-mono text-[10px] font-bold uppercase tracking-wider text-[#65655c]">
                  <th className="px-4 py-2.5">Nome</th><th className="px-4 py-2.5">Aparelho</th><th className="px-4 py-2.5">Endereço IP</th><th className="px-4 py-2.5">VLAN</th><th className="px-4 py-2.5 text-right">No plano</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#bbbaaf]/40 font-mono">
                {plano.map((i, k) => {
                  const este = i.hostname === item.hostname && !!item.hostname;
                  const s = st(i);
                  return (
                    <tr key={i.id} className={este ? 'border-l-4 border-l-[#2c4a8a] bg-[#dce2f9]/40' : `transition-colors hover:bg-[#fcf9f0] ${k % 2 ? 'bg-[#fbf9f3]' : 'bg-white'}`}>
                      <td className={`px-4 py-2.5 ${este ? 'font-black text-[#2c4a8a]' : s === 'sem' ? 'font-bold text-[#65655c]' : 'font-bold text-[#1d232b]'}`}>
                        {este ? (
                          <span className="flex items-center gap-1.5"><span className="material-symbols-outlined text-[15px]">arrow_right</span>{i.hostname}<span className="font-sans text-[10px] font-bold text-[#c8553d]">(este item)</span></span>
                        ) : <Link href={`/homelab/${projeto.id}/itens/${i.id}#rede`} className="hover:underline">{i.hostname}</Link>}
                      </td>
                      <td className={`px-4 py-2.5 font-sans ${este ? 'font-semibold text-[#1d232b]' : 'text-[#65655c]'}`}>{i.item}</td>
                      <td className={`px-4 py-2.5 tabular-nums ${este ? 'font-bold text-[#2c4a8a]' : s === 'sem' ? 'font-semibold text-[#818177]' : 'font-semibold text-[#1d232b]'}`}>{i.sem_rede ? '—' : i.ip || 'a definir'}</td>
                      <td className={`px-4 py-2.5 ${s === 'sem' ? 'text-[#818177]' : 'text-[#65655c]'}`}>{i.sem_rede ? '—' : nomeVlan(i.vlan)}</td>
                      <td className="px-4 py-2.5 text-right">{i.ip || i.sem_rede ? <ChipStatus st={s} /> : <span className="text-[10px] text-[#65655c]">a definir</span>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-[#bbbaaf]/40 bg-[#fcf9f0] p-3 text-xs text-[#65655c]">
            <span className="material-symbols-outlined text-[16px] text-[#c8553d]">info</span>
            <span><strong>Nota do caderno:</strong> Proposto = sugestão do plano; confirme para valer na etiqueta física do equipamento.</span>
          </div>
        </section>
      )}
    </div>
  );
}
