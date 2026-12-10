'use client';

// Tela "Preços e datas comerciais (価 calendário)" (Stitch, exportada em 11/11/2026). Três partes: o histórico de
// preços de um item com a data comercial de cada coleta, a linha do tempo do mês com as datas marcadas e o guia das
// datas que mexem nos preços (regras fixas + as que você cadastra, ex.: Prime Day). O evento não muda a média do
// catálogo: só explica o preço. Ajustes ao desenho para não inventar dados: sem código "CAD-PREC-04", sem
// "gatilho de auditoria", sem "robô diário às 04:00 e 16:00" (vale a regra real da coleta) e sem "mínimo de 3 coletas".

import { useCallback, useEffect, useMemo, useState } from 'react';
import { cn } from '@/lib/utils';
import { asinDoLink } from '@/lib/homelab/coleta';
import { br, datasDoAno, datasNoIntervalo, type DataDoAno, type Forca } from '@/lib/homelab/datas-comerciais';
import * as hl from '@/lib/supabase/homelab';
import type { DataComercial, Etapa, Item, Preco } from '@/types/homelab';
import { reais } from '@/components/homelab/catalogo/comum';
import { PalavraJp } from '@/components/homelab/glossario/Glossario';

export interface ServicosDatas {
  listarDatasComerciais: typeof hl.listarDatasComerciais;
  salvarDataComercial: typeof hl.salvarDataComercial;
  apagarDataComercial: typeof hl.apagarDataComercial;
}

const FORCA: Record<Forca, { rot: string; chip: string; ponto: string; desc: string }> = {
  forte: { rot: 'Forte', chip: 'bg-hl-shu-container text-hl-shu border-hl-shu/30', ponto: 'bg-hl-shu', desc: 'Alta variação de preço, cupons agressivos e queima real de estoque' },
  media: { rot: 'Média', chip: 'bg-hl-atencao-container text-hl-atencao border-hl-atencao/30', ponto: 'bg-hl-atencao', desc: 'Campanhas regulares com cupons moderados' },
  fraca: { rot: 'Fraca', chip: 'bg-hl-surface-high text-hl-on-surface-variant border-hl-outline-variant', ponto: 'bg-hl-on-surface-variant', desc: 'Pouco impacto real em hardware ou risco de preço maquiado' },
};
const ORIGEM: Record<string, string> = { automatico: 'Coleta automática', manual: 'Registrado à mão', importado: 'Importado', navegador: 'Conferido no navegador' };
const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const dataBR = (s: string) => s.slice(0, 10).split('-').reverse().join('/');
const hojeISO = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const corLoja = (l: string) => (/amazon/i.test(l) ? '#b46d18' : /mercado/i.test(l) ? '#b7950b' : /kabum/i.test(l) ? '#e3742b' : /aliexpress/i.test(l) ? '#c8553d' : '#2c4a8a');

export function DatasTela({ itens, etapas, precos, itemInicial, onMudou, servicos = hl }: {
  itens: Item[]; etapas: Etapa[]; precos: Preco[]; itemInicial?: string | null; onMudou?: () => Promise<void>; servicos?: ServicosDatas;
}) {
  const comPreco = useMemo(() => {
    const ultima = new Map<string, string>();
    for (const p of precos) if (p.preco_avista != null && (!ultima.has(p.item_id) || ultima.get(p.item_id)! < p.data)) ultima.set(p.item_id, p.data);
    return itens.filter((i) => !i.excluido_em && ultima.has(i.id)).sort((a, b) => (ultima.get(b.id)! > ultima.get(a.id)! ? 1 : -1));
  }, [itens, precos]);
  const [itemId, setItemId] = useState(itemInicial && comPreco.some((i) => i.id === itemInicial) ? itemInicial : comPreco[0]?.id ?? '');
  const [selecionado, setSelecionado] = useState<string | null>(null);
  const [todas, setTodas] = useState(false);
  const hoje = hojeISO();
  const [mes, setMes] = useState(hoje.slice(0, 7));
  const [minhas, setMinhas] = useState<DataComercial[]>([]);
  const [modal, setModal] = useState<DataComercial | null | undefined>(undefined);
  const [aviso, setAviso] = useState<string | null>(null);

  const carregar = useCallback(async () => { try { setMinhas(await servicos.listarDatasComerciais()); } catch { setMinhas([]); } }, [servicos]);
  useEffect(() => { carregar(); }, [carregar]);
  useEffect(() => { if (!aviso) return; const t = setTimeout(() => setAviso(null), 4000); return () => clearTimeout(t); }, [aviso]);

  const item = comPreco.find((i) => i.id === itemId);
  const lista = precos.filter((p) => p.item_id === itemId && p.preco_avista != null).sort((a, b) => (a.data < b.data ? 1 : a.data > b.data ? -1 : 0));
  const sel = lista.find((p) => p.id === selecionado) ?? lista.find((p) => p.evento) ?? lista[0];
  const asin = lista.map((p) => asinDoLink(p.link)).find(Boolean) ?? null;
  const etapa = etapas.find((e) => e.id === item?.etapa_id);
  const cadastradas: DataDoAno[] = minhas.map((m) => ({ id: m.id, nome: m.nome, inicio: m.inicio, fim: m.fim, anual: m.anual, forca: m.forca, nota: m.nota ?? 'Data comercial cadastrada por você.', regra: m.anual ? `${br(m.inicio)} a ${br(m.fim)}, todo ano` : `${dataBR(m.inicio)} a ${dataBR(m.fim)}`, cadastrada: true }));
  const ano = Number(hoje.slice(0, 4));

  return (
    <div className="py-6 space-y-6">
      {aviso && <div role="status" className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 rounded-xl bg-hl-on-surface px-4 py-2 text-xs text-white shadow-lg">{aviso}</div>}

      {/* topo */}
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-hl-outline-variant pb-5">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1.5">
            <span className="px-2 py-0.5 rounded border border-hl-primary/20 bg-hl-primary-container/50 text-hl-primary text-[11px] font-mono font-semibold tracking-wider">HAKONIWA // CALENDÁRIO DE MERCADO</span>
            <span className="px-1.5 border-[1.5px] border-hl-shu rounded text-hl-shu text-[10px] font-bold -rotate-2"><PalavraJp id="ka" /> 定価</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-hl-on-surface">Preços e datas comerciais <span className="text-xl font-normal font-mono text-hl-on-surface-variant/60">(価 calendário)</span></h1>
          <p className="mt-1 max-w-2xl text-sm text-hl-on-surface-variant">Cada preço coletado é marcado com a data comercial do dia. O evento não muda a média do catálogo: só explica picos, quedas e falsos descontos.</p>
        </div>
        {item && (
          <div className="flex items-center gap-3 self-start md:self-auto rounded-xl border border-hl-outline-variant bg-hl-card/70 px-3.5 py-2 text-xs">
            <span className="flex items-center gap-1.5 text-hl-on-surface-variant"><span className={cn('w-2 h-2 rounded-full', asin ? 'bg-hl-ok animate-pulse' : 'bg-hl-on-surface-variant/50')} aria-hidden />Busca por ASIN: <strong className="font-mono text-hl-on-surface">{asin ? 'Ativa' : 'Sem ASIN'}</strong></span>
            <span className="h-3 w-px bg-hl-outline-variant" aria-hidden />
            <span className="font-mono text-hl-on-surface-variant">Alvo: {reais(item.preco_alvo)}</span>
          </div>
        )}
      </header>

      {comPreco.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-hl-outline-variant p-8 text-center text-sm text-hl-on-surface-variant">Ainda não há preços coletados neste projeto. O histórico aparece conforme a coleta roda.</p>
      ) : (
        <>
          {/* parte 1 */}
          <section className="rounded-2xl border border-hl-outline-variant bg-hl-card p-5 sm:p-6 shadow-sm space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-hl-outline-variant/60 pb-4">
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="p-1.5 rounded-lg bg-hl-surface-high text-hl-on-surface-variant"><span className="material-symbols-outlined text-lg" aria-hidden>settings_ethernet</span></span>
                  <label className="sr-only" htmlFor="dt-item">Item</label>
                  <select id="dt-item" value={itemId} onChange={(e) => { setItemId(e.target.value); setSelecionado(null); setTodas(false); }}
                    className="max-w-full rounded-lg border border-transparent bg-transparent py-0.5 pr-7 text-lg font-bold tracking-tight text-hl-on-surface hover:border-hl-outline-variant focus:border-hl-primary focus:outline-none">
                    {comPreco.map((i) => <option key={i.id} value={i.id}>{i.item}{i.modelo ? ` · ${i.modelo}` : ''}</option>)}
                  </select>
                  {asin && <span className="inline-flex items-center gap-1 rounded-full border border-hl-outline-variant bg-hl-surface-high px-2.5 py-0.5 font-mono text-xs font-semibold text-hl-on-surface"><span className="material-symbols-outlined text-[13px] text-hl-on-surface-variant" aria-hidden>barcode</span>{asin}</span>}
                </div>
                <p className="pl-9 text-xs text-hl-on-surface-variant">{[etapa ? `${etapa.ordem}. ${etapa.nome}` : null, item?.codigo ? `Código ${item.codigo}` : null].filter(Boolean).join(' · ') || ' '}</p>
              </div>
              <div className="flex items-center gap-2 self-start rounded-xl border border-hl-outline-variant bg-hl-surface-low/70 px-3 py-1.5 text-xs">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-hl-on-surface-variant">Força da data:</span>
                {(Object.keys(FORCA) as Forca[]).map((f) => <span key={f} className={cn('inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-semibold', FORCA[f].chip)}><span className={cn('w-1.5 h-1.5 rounded-full', FORCA[f].ponto)} aria-hidden />{FORCA[f].rot}</span>)}
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead><tr className="bg-hl-surface-low/60 font-mono text-xs uppercase tracking-wider text-hl-on-surface-variant">
                  {['Data', 'Loja', 'Preço à vista', 'Origem', 'Data comercial'].map((h) => <th key={h} scope="col" className="border-b border-hl-outline-variant px-4 py-2.5 font-semibold">{h}</th>)}
                </tr></thead>
                <tbody className="divide-y divide-hl-outline-variant/50">
                  {(todas ? lista : lista.slice(0, 8)).map((p) => {
                    const dif = item?.preco_alvo != null ? p.preco_avista! - item.preco_alvo : null;
                    const ativo = sel?.id === p.id;
                    return (
                      <tr key={p.id} onClick={() => setSelecionado(p.id)} className={cn('cursor-pointer transition-colors', ativo ? 'bg-hl-surface-low' : 'hover:bg-hl-surface-low/50')} aria-selected={ativo}>
                        <td className="px-4 py-3 font-mono font-medium text-hl-on-surface">{dataBR(p.data)}</td>
                        <td className="px-4 py-3"><span className="inline-flex items-center gap-1.5 font-medium"><span className="h-2 w-2 rounded-full" style={{ background: corLoja(p.loja) }} aria-hidden />{p.loja}</span></td>
                        <td className="px-4 py-3"><span className="font-mono text-base font-bold text-hl-on-surface">{reais(p.preco_avista)}</span>
                          {dif != null && <span className={cn('ml-1.5 font-mono text-[11px] font-medium', dif <= 0 ? 'text-hl-ok' : 'text-hl-shu')}>({dif <= 0 ? '-' : '+'}{reais(Math.abs(dif))} vs alvo)</span>}</td>
                        <td className="px-4 py-3"><span className="rounded border border-hl-outline-variant bg-hl-surface-high px-2 py-0.5 font-mono text-xs text-hl-on-surface-variant">{ORIGEM[p.origem] ?? p.origem}</span></td>
                        <td className="px-4 py-3">{p.evento ? (
                          <span className={cn('inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-bold', p.evento_forca === 'forte' ? 'bg-hl-shu text-white' : p.evento_forca === 'media' ? 'border border-hl-atencao/30 bg-hl-atencao-container text-hl-atencao' : 'border border-hl-outline-variant bg-hl-surface-high text-hl-on-surface-variant')}>
                            <span className="material-symbols-outlined text-[14px]" aria-hidden>sell</span>{p.evento}
                          </span>) : <span className="text-xs text-hl-on-surface-variant">—</span>}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {lista.length > 8 && <button type="button" onClick={() => setTodas(!todas)} className="text-xs text-hl-primary hover:underline">{todas ? 'Mostrar só as 8 mais recentes' : `Ver todas as ${lista.length} coletas`}</button>}
            {sel && (
              <div className={cn('relative flex items-start gap-3 rounded-xl border p-4 text-xs leading-relaxed', sel.evento ? (sel.evento_forca === 'forte' ? 'border-hl-shu/25 bg-hl-shu-container/60' : sel.evento_forca === 'media' ? 'border-hl-atencao/25 bg-hl-atencao-container/60' : 'border-hl-outline-variant bg-hl-surface-low') : 'border-hl-outline-variant bg-hl-surface-low')} aria-live="polite">
                <span className={cn('material-symbols-outlined mt-0.5 text-lg', sel.evento_forca === 'forte' ? 'text-hl-shu' : 'text-hl-on-surface-variant')} aria-hidden>info</span>
                <div className="space-y-1">
                  <p className="font-medium text-hl-on-surface">Preço coletado em {dataBR(sel.data)}{sel.evento ? ` (${sel.evento})` : ''}: <span className="font-normal text-hl-on-surface-variant">{sel.evento ? sel.evento_nota : 'nenhuma data comercial neste dia; preço de referência.'}</span></p>
                  {sel.evento && <p className="flex items-center gap-2 font-mono text-[11px] text-hl-on-surface-variant"><span className={cn('h-1.5 w-1.5 rounded-full', FORCA[sel.evento_forca ?? 'fraca'].ponto)} aria-hidden />Compare com o histórico antes de decidir. A média do catálogo continua a mesma.</p>}
                </div>
              </div>
            )}
          </section>

          {/* parte 2 */}
          <Grafico mes={mes} setMes={setMes} precos={lista} alvo={item?.preco_alvo ?? null} cadastradas={cadastradas} hoje={hoje} />
        </>
      )}

      {/* parte 3 */}
      <section className="rounded-2xl border border-hl-outline-variant bg-hl-card shadow-sm overflow-hidden">
        <div className="p-5 sm:p-7 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-hl-outline-variant pb-4">
            <div>
              <div className="flex items-center gap-2"><span className="font-mono text-sm font-bold text-hl-shu"># GUIA DE SAZONALIDADE</span><span className="rounded bg-hl-surface-high px-2 py-0.5 font-mono text-xs text-hl-on-surface-variant">CALENDÁRIO {ano}</span></div>
              <h2 className="mt-1 text-xl font-bold tracking-tight text-hl-on-surface">Datas que mexem nos preços <span className="font-mono text-sm font-normal text-hl-on-surface-variant/60">(<PalavraJp id="koyomi" /> calendarium)</span></h2>
              <p className="mt-0.5 text-xs text-hl-on-surface-variant">Referência para interpretar picos, quedas e falsos descontos nas coletas.</p>
            </div>
            <button type="button" onClick={() => setModal(null)} className="inline-flex items-center gap-1.5 self-start rounded-xl border border-hl-outline-variant bg-hl-surface-low px-3.5 py-2 text-xs font-semibold text-hl-on-surface hover:bg-hl-surface-high"><span className="material-symbols-outlined text-base" aria-hidden>calendar_add_on</span>Cadastrar data comercial</button>
          </div>
          {(['forte', 'media', 'fraca'] as Forca[]).map((f) => {
            const ds = [...cadastradas.filter((d) => d.forca === f), ...datasDoAno(ano).filter((d) => d.forca === f)];
            if (!ds.length) return null;
            return (
              <div key={f} className="space-y-3">
                <div className="flex flex-wrap items-center gap-2"><span className={cn('inline-flex items-center gap-1.5 rounded-md border px-2.5 py-0.5 text-xs font-bold', FORCA[f].chip)}><span className={cn('h-2 w-2 rounded-full', FORCA[f].ponto)} aria-hidden />{FORCA[f].rot}</span><span className="font-mono text-xs text-hl-on-surface-variant">{FORCA[f].desc}</span></div>
                <div className={cn('grid grid-cols-1 gap-3', f === 'fraca' ? 'md:grid-cols-3' : 'md:grid-cols-2')}>
                  {ds.map((d) => {
                    const passou = !d.anual && d.nome !== 'Datas duplas' && d.fim < hoje;
                    const agora = d.inicio <= hoje && hoje <= d.fim && d.nome !== 'Datas duplas';
                    const esquenta = d.nome === 'Esquenta Black Friday';
                    return (
                      <div key={(d.id ?? d.nome) + d.inicio} className={cn('space-y-1.5 rounded-xl border p-3.5 transition-colors', esquenta ? 'border-hl-atencao/30 bg-hl-atencao-container/40' : 'border-hl-outline-variant bg-hl-surface-low/40 hover:border-hl-shu/40', passou && 'opacity-60')}>
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-sm font-bold text-hl-on-surface">{d.nome}{d.cadastrada && <span className="ml-1.5 rounded bg-hl-primary-container/60 px-1.5 text-[10px] font-normal text-hl-on-primary-container">sua</span>}</span>
                          <span className="whitespace-nowrap rounded border border-hl-outline-variant bg-hl-card px-2 py-0.5 font-mono text-[11px] font-medium text-hl-on-surface">
                            {d.nome === 'Datas duplas' ? '01.01 a 12.12' : d.nome === '11.11' ? '11/11 todo ano' : d.inicio === d.fim ? dataBR(d.inicio) : `${br(d.inicio)} a ${dataBR(d.fim)}`}
                          </span>
                        </div>
                        <div className="font-mono text-xs text-hl-on-surface-variant">{d.regra}{agora ? ' · acontecendo agora' : passou ? ' · já passou' : ''}</div>
                        <p className="text-xs leading-snug text-hl-on-surface">{d.nota}</p>
                        {esquenta && <div className="flex items-center gap-1.5 rounded border border-hl-shu/20 bg-hl-shu-container/60 px-2 py-1 text-[11px] font-semibold text-hl-shu"><span className="material-symbols-outlined text-sm" aria-hidden>warning</span>cuidado com preço aumentado antes do desconto</div>}
                        {d.cadastrada && (
                          <div className="flex gap-3 pt-1 text-[11px]">
                            <button type="button" onClick={() => setModal(minhas.find((m) => m.id === d.id) ?? null)} className="text-hl-primary hover:underline">Editar</button>
                            <button type="button" onClick={async () => { if (!window.confirm(`Tirar "${d.nome}" do calendário?`)) return; const n = await servicos.apagarDataComercial(d.id!); await carregar(); await onMudou?.(); setAviso(`Data tirada. ${n} ${n === 1 ? 'preço remarcado' : 'preços remarcados'}.`); }} className="text-hl-on-surface-variant hover:text-hl-erro">Tirar</button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-hl-outline-variant bg-hl-surface-low/60 p-4 sm:p-5">
          <p className="flex max-w-2xl items-start gap-2.5 text-xs leading-relaxed text-hl-on-surface-variant"><span className="material-symbols-outlined mt-0.5 text-lg" aria-hidden>menu_book</span><span><strong className="font-semibold text-hl-on-surface">Diretriz do Hakoniwa:</strong> o evento não muda a média do catálogo: só explica o preço. Datas sem regra fixa (ex.: Prime Day) entram quando forem cadastradas; ao cadastrar, os preços já coletados nesses dias são remarcados.</span></p>
          <button type="button" onClick={() => setModal(null)} className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-hl-outline-variant bg-hl-card px-4 py-2 text-xs font-semibold text-hl-on-surface hover:bg-hl-surface-high"><span className="material-symbols-outlined text-base text-hl-primary" aria-hidden>add_circle</span>Cadastrar data comercial</button>
        </div>
      </section>

      {modal !== undefined && (
        <ModalData data={modal ?? undefined} onFim={() => setModal(undefined)}
          onSalvar={async (d) => { const n = await servicos.salvarDataComercial(d, modal?.id); setModal(undefined); await carregar(); await onMudou?.(); setAviso(`Data salva. ${n} ${n === 1 ? 'preço remarcado' : 'preços remarcados'}.`); }} />
      )}
    </div>
  );
}

function Grafico({ mes, setMes, precos, alvo, cadastradas, hoje }: { mes: string; setMes: (m: string) => void; precos: Preco[]; alvo: number | null; cadastradas: DataDoAno[]; hoje: string }) {
  const [y, m] = mes.split('-').map(Number);
  const ultimo = new Date(y, m, 0).getDate();
  const de = `${mes}-01`, ate = `${mes}-${String(ultimo).padStart(2, '0')}`;
  const pts = precos.filter((p) => p.data >= de && p.data <= ate).sort((a, b) => (a.data < b.data ? -1 : 1));
  const eventos = datasNoIntervalo(de, ate, cadastradas).filter((d) => d.forca !== 'fraca');
  const W = 800, H = 206, X0 = 56, X1 = 780, Y0 = 46, Y1 = 176;
  const vals = [...pts.map((p) => p.preco_avista!), ...(alvo != null ? [alvo] : [])];
  let v0 = vals.length ? Math.min(...vals) : 0, v1 = vals.length ? Math.max(...vals) : 100;
  const folga = (v1 - v0) * 0.15 || Math.max(v1 * 0.08, 10); v0 = Math.max(0, v0 - folga); v1 += folga;
  const X = (d: string) => X0 + ((Number(d.slice(8, 10)) - 1) / Math.max(1, ultimo - 1)) * (X1 - X0);
  const Y = (v: number) => Y1 - ((v - v0) / (v1 - v0)) * (Y1 - Y0);
  const mover = (n: number) => { const d = new Date(y, m - 1 + n, 1); setMes(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`); };
  // rótulos das datas em até 2 linhas, sem encavalar (ordenados pela posição)
  const fimLinha = [-Infinity, -Infinity];
  const rotulos = eventos.map((ev) => {
    const a = X(ev.inicio < de ? de : ev.inicio), b = X(ev.fim > ate ? ate : ev.fim);
    const largura = Math.max(40, ev.nome.length * 6.1 + 12);
    return { ev, a, b, largura, cx: Math.min(Math.max(a, X0 + largura / 2), X1 - largura / 2), linha: 0 };
  }).sort((p, q) => p.a - q.a).map((r) => {
    const linha = r.cx - r.largura / 2 > fimLinha[0] + 4 ? 0 : 1;
    fimLinha[linha] = Math.max(fimLinha[linha], r.cx + r.largura / 2);
    return { ...r, linha };
  });
  const ticks = [1, 8, 15, 22, ultimo];
  const fmt = (v: number) => `R$ ${Math.round(v).toLocaleString('pt-BR')}`;
  const porLoja = new Map<string, Preco[]>();
  for (const p of pts) porLoja.set(p.loja, [...(porLoja.get(p.loja) || []), p]);
  return (
    <section className="rounded-2xl border border-hl-outline-variant bg-hl-card p-5 sm:p-6 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-hl-outline-variant/60 pb-3">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-lg text-hl-primary" aria-hidden>show_chart</span>
          <h3 className="font-mono text-sm font-bold uppercase tracking-wider text-hl-on-surface">Linha do tempo de cotações // {MESES[m - 1]} {y}</h3>
          <span className="flex gap-1">
            <button type="button" onClick={() => mover(-1)} aria-label="Mês anterior" className="grid h-6 w-6 place-items-center rounded hover:bg-hl-surface-high"><span className="material-symbols-outlined text-base" aria-hidden>chevron_left</span></button>
            <button type="button" onClick={() => mover(1)} aria-label="Próximo mês" className="grid h-6 w-6 place-items-center rounded hover:bg-hl-surface-high"><span className="material-symbols-outlined text-base" aria-hidden>chevron_right</span></button>
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-3 font-mono text-xs text-hl-on-surface-variant">
          <span className="flex items-center gap-1"><span className="h-0.5 w-3 bg-hl-primary" aria-hidden />Cotação real</span>
          <span className="flex items-center gap-1"><span className="w-3 border-t border-dashed border-hl-shu" aria-hidden />Data comercial forte</span>
          <span className="flex items-center gap-1"><span className="w-3 border-t border-dashed border-hl-atencao" aria-hidden />Média</span>
          {alvo != null && <span className="flex items-center gap-1"><span className="w-3 border-t border-dashed border-hl-on-surface-variant" aria-hidden />Alvo ({fmt(alvo)})</span>}
        </div>
      </div>
      <div className="relative overflow-hidden rounded-xl border border-hl-outline-variant/70 bg-hl-surface-low/40 p-3 pt-5">
        <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full select-none" role="img" aria-label={`Preços de ${MESES[m - 1]} de ${y} com as datas comerciais marcadas`}>
          {[0, 1 / 3, 2 / 3, 1].map((k) => { const yy = Y0 + k * (Y1 - Y0); return <g key={k}><line x1={X0} x2={X1} y1={yy} y2={yy} stroke="#e2dcce" strokeDasharray="3 3" /><text x={X0 - 6} y={yy + 4} fontSize="10" textAnchor="end" fill="#7d7568" className="font-mono">{fmt(v1 - k * (v1 - v0))}</text></g>; })}
          {alvo != null && <><line x1={X0} x2={X1} y1={Y(alvo)} y2={Y(alvo)} stroke="#7d7568" strokeDasharray="4 4" strokeOpacity={0.6} /><text x={X1 - 4} y={Y(alvo) - 4} fontSize="9" textAnchor="end" fill="#7d7568" className="font-mono">alvo: {fmt(alvo)}</text></>}
          {rotulos.map(({ ev, a, b, largura, cx, linha }) => {
            const cor = ev.forca === 'forte' ? '#c8553d' : '#b46d18';
            const yRot = 2 + linha * 19;
            return (
              <g key={ev.nome + ev.inicio}>
                {b - a > 2 && <rect x={a} y={Y0 - 8} width={b - a} height={Y1 - Y0 + 13} fill={cor} fillOpacity={0.06} />}
                <line x1={a} x2={a} y1={yRot + 16} y2={Y1 + 5} stroke={cor} strokeWidth={1.6} strokeDasharray="4 3" />
                <rect x={cx - largura / 2} y={yRot} width={largura} height={16} rx={4} fill={ev.forca === 'forte' && ev.inicio === ev.fim ? cor : '#fdf2f0'} stroke={cor} />
                <text x={cx} y={yRot + 11.5} fontSize="9.5" fontWeight={700} textAnchor="middle" fill={ev.forca === 'forte' && ev.inicio === ev.fim ? '#fff' : cor} className="font-mono">{ev.nome}</text>
              </g>
            );
          })}
          <line x1={X0} x2={X1} y1={Y1 + 5} y2={Y1 + 5} stroke="#dcd5c7" strokeWidth={1.5} />
          {ticks.map((t) => { const d = `${mes}-${String(t).padStart(2, '0')}`; const marcado = eventos.some((e) => e.inicio === d && e.forca === 'forte'); return <text key={t} x={X(d)} y={H - 2} fontSize="10" textAnchor="middle" fill={marcado ? '#c8553d' : '#9e9587'} fontWeight={marcado ? 600 : 400} className="font-mono">{String(t).padStart(2, '0')}/{MESES[m - 1].slice(0, 3).toLowerCase()}</text>; })}
          {mes === hoje.slice(0, 7) && <line x1={X(hoje)} x2={X(hoje)} y1={Y0} y2={Y1 + 5} stroke="#2c4a8a" strokeOpacity={0.25} />}
          {Array.from(porLoja.entries()).map(([loja, ps]) => (
            <g key={loja}>
              {ps.length > 1 && <polyline fill="none" stroke={corLoja(loja)} strokeWidth={2} points={ps.map((p) => `${X(p.data)},${Y(p.preco_avista!)}`).join(' ')} />}
              {ps.map((p) => (
                <g key={p.id}>
                  <circle cx={X(p.data)} cy={Y(p.preco_avista!)} r={8} fill={corLoja(loja)} fillOpacity={0.15} />
                  <circle cx={X(p.data)} cy={Y(p.preco_avista!)} r={4.5} fill={corLoja(loja)} stroke="#fff" strokeWidth={2}><title>{`${dataBR(p.data)} · ${p.loja} · ${reais(p.preco_avista)}${p.evento ? ` · ${p.evento}` : ''}`}</title></circle>
                </g>
              ))}
            </g>
          ))}
        </svg>
        {pts.length === 0 && (
          <div className="pointer-events-none absolute right-6 top-1/2 flex -translate-y-1/2 items-center gap-2 rounded-lg border border-hl-outline-variant bg-hl-card/90 px-3.5 py-2 text-hl-on-surface-variant shadow-sm">
            <span className="material-symbols-outlined text-sm" aria-hidden>sync</span><span className="font-mono text-xs italic">sem coletas neste mês: o histórico aparece conforme a coleta roda</span>
          </div>
        )}
      </div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 px-1 font-mono text-[11px] text-hl-on-surface-variant">
        <span>Coleta automática: a cada 15 min o robô pega 3 itens; cada item é coletado de novo a cada 5 dias.</span>
        <span>{pts.length} {pts.length === 1 ? 'coleta' : 'coletas'} neste mês{porLoja.size > 1 ? ` · ${porLoja.size} lojas` : ''}</span>
      </div>
    </section>
  );
}

function ModalData({ data, onFim, onSalvar }: { data?: DataComercial; onFim: () => void; onSalvar: (d: Omit<DataComercial, 'id'>) => Promise<void> }) {
  const [nome, setNome] = useState(data?.nome ?? '');
  const [inicio, setInicio] = useState(data?.inicio ?? '');
  const [fim, setFim] = useState(data?.fim ?? '');
  const [anual, setAnual] = useState(data?.anual ?? false);
  const [forca, setForca] = useState<Forca>(data?.forca ?? 'media');
  const [nota, setNota] = useState(data?.nota ?? '');
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key === 'Escape') onFim(); }; window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f); }, [onFim]);
  const ent = 'w-full h-9 rounded-xl border border-hl-outline-variant bg-white px-3 text-xs focus:outline-none focus:border-hl-primary focus:ring-2 focus:ring-hl-primary/20';
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-hl-on-surface/25 p-3" role="dialog" aria-modal="true" aria-labelledby="dc-titulo" onClick={onFim}>
      <form onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-2xl border border-hl-outline-variant bg-hl-card shadow-2xl overflow-hidden" onSubmit={async (e) => {
        e.preventDefault();
        if (!nome.trim()) { setErro('Dê um nome para a data.'); return; }
        if (!inicio) { setErro('Informe o início.'); return; }
        const f = fim || inicio;
        if (f < inicio) { setErro('O fim não pode ser antes do início.'); return; }
        if (anual && inicio.slice(5) > f.slice(5)) { setErro('Para data de todo ano, o período precisa ficar dentro do mesmo ano (ex.: 10/07 a 12/07).'); return; }
        setSalvando(true); setErro(null);
        try { await onSalvar({ nome, inicio, fim: f, anual, forca, nota: nota.trim() || null }); } catch (x) { setErro(x instanceof Error ? x.message : 'Não deu para salvar.'); setSalvando(false); }
      }}>
        <div className="flex items-center justify-between border-b border-hl-outline-variant bg-hl-surface-low px-5 py-4">
          <h2 id="dc-titulo" className="flex items-center gap-2 text-sm font-bold text-hl-on-surface"><span className="material-symbols-outlined text-lg text-hl-shu" aria-hidden>calendar_add_on</span>{data ? 'Editar data comercial' : 'Cadastrar data comercial'}</h2>
          <button type="button" onClick={onFim} aria-label="Fechar" className="text-hl-on-surface-variant hover:text-hl-on-surface"><span className="material-symbols-outlined" aria-hidden>close</span></button>
        </div>
        <div className="space-y-4 p-5 text-xs">
          <div><label htmlFor="dc-nome" className="mb-1 block font-medium text-hl-on-surface">Nome</label><input id="dc-nome" value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Prime Day" className={ent} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label htmlFor="dc-ini" className="mb-1 block font-medium text-hl-on-surface">Início</label><input id="dc-ini" type="date" value={inicio} onChange={(e) => setInicio(e.target.value)} className={cn(ent, 'font-mono')} /></div>
            <div><label htmlFor="dc-fim" className="mb-1 block font-medium text-hl-on-surface">Fim</label><input id="dc-fim" type="date" value={fim} min={inicio} onChange={(e) => setFim(e.target.value)} className={cn(ent, 'font-mono')} /></div>
          </div>
          <label className="flex items-center gap-2"><input type="checkbox" checked={anual} onChange={(e) => setAnual(e.target.checked)} className="rounded border-hl-outline-variant text-hl-primary focus:ring-hl-primary" />Repete todo ano no mesmo dia e mês</label>
          <fieldset>
            <legend className="mb-1 font-medium text-hl-on-surface">Força da data</legend>
            <div className="grid grid-cols-3 gap-2">
              {(['forte', 'media', 'fraca'] as Forca[]).map((f) => (
                <label key={f} className={cn('flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-2 py-2', forca === f ? FORCA[f].chip + ' font-semibold' : 'border-hl-outline-variant text-hl-on-surface-variant')}>
                  <input type="radio" name="dc-forca" className="sr-only" checked={forca === f} onChange={() => setForca(f)} /><span className={cn('h-2 w-2 rounded-full', FORCA[f].ponto)} aria-hidden />{FORCA[f].rot}
                </label>
              ))}
            </div>
          </fieldset>
          <div><label htmlFor="dc-nota" className="mb-1 block font-medium text-hl-on-surface">O que acontece nos preços</label><textarea id="dc-nota" rows={2} value={nota} onChange={(e) => setNota(e.target.value)} placeholder="Ex.: Promoção da Amazon para assinantes Prime, com descontos em eletrônicos." className="w-full rounded-xl border border-hl-outline-variant bg-white px-3 py-2 text-xs focus:outline-none focus:border-hl-primary" /></div>
          <p className="text-[11px] text-hl-on-surface-variant">As datas que você cadastra valem antes das regras fixas. Ao salvar, os preços já coletados nesses dias são remarcados.</p>
          {erro && <p role="alert" className="text-hl-erro">{erro}</p>}
        </div>
        <div className="flex justify-end gap-2 border-t border-hl-outline-variant bg-hl-surface-low px-5 py-3">
          <button type="button" onClick={onFim} className="rounded-lg border border-hl-outline-variant px-3 py-1.5 text-xs">Cancelar</button>
          <button type="submit" disabled={salvando} className="rounded-lg bg-hl-primary px-4 py-1.5 text-xs font-semibold text-white hover:bg-hl-primary-hover disabled:opacity-50">{salvando ? 'Salvando…' : 'Salvar data'}</button>
        </div>
      </form>
    </div>
  );
}
