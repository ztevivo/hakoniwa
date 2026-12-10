'use client';

// Modal "Raio-x do aparelho" (nov10). Desenho: docs/stitch-telas/homelab-redesign/html/raio-x-aparelho.html.
// Camadas do aparelho (hardware → sistema → armazenamento → apps → serviços), conexões físicas e energia.
// IP, VLAN, porta e tomada vêm do cadastro do item; o resto, do Manual (raiox.ts).

import Link from 'next/link';
import { useProjeto } from '@/components/homelab/ProjetoContext';
import { RAIOX, raioxDe } from './raiox';
import { useEsc } from './Sobreposicoes';
import Visualizador3D from './modelo3d/Visualizador3D';
import { FICHAS } from './modelo3d/fichas';
import { IconeSoftware } from '../IconeSoftware';

const NOME_VLAN: Record<number, string> = { 10: 'Servidores', 20: 'IoT', 30: 'Pessoal', 40: 'Visitas', 50: 'Laboratório' };

export function ModalRaioX({ host, onHost, fechar }: { host: string; onHost: (h: string) => void; fechar: () => void }) {
  const { projeto, sit } = useProjeto();
  useEsc(true, fechar);
  const r = raioxDe(host);
  if (!r || !projeto) return null;
  const base = `/homelab/${projeto.id}`;
  const s = sit.find((x) => x.item.hostname === host && x.item.ip) || sit.find((x) => x.item.hostname === host);
  const it = s?.item;
  const i = RAIOX.findIndex((x) => x.host === host);
  const ant = RAIOX[(i - 1 + RAIOX.length) % RAIOX.length];
  const prox = RAIOX[(i + 1) % RAIOX.length];
  const comprado = s?.status === 'Comprado';

  const camadas = [
    { nome: 'Hardware', cor: 'bg-[#2c4a8a]', larg: 22, extra: r.hardware.chips?.[0] },
    { nome: 'Sistema', cor: 'bg-[#2f7d4f]', larg: 18, extra: r.sistema.lateral },
    ...(r.armazenamento ? [{ nome: 'Armazenamento', cor: 'bg-[#b86a04]', larg: 28, extra: 'espelho' }] : []),
    { nome: 'Apps', cor: 'bg-[#c8553d]', larg: r.armazenamento ? 18 : 32, extra: `${r.apps.length} ${r.apps.length === 1 ? 'função' : 'funções'}` },
    { nome: 'Serviços', cor: 'bg-[#4f46e5]', larg: r.armazenamento ? 14 : 28, extra: r.servicos.length ? `${r.servicos.length} nomes` : 'rede' },
  ];

  function exportar() {
    const linhas = [
      `# Raio-x: ${r!.host}${r!.kanji ? ` ${r!.kanji}` : ''} · ${r!.papel}`,
      '', `IP: ${it?.ip || 'a definir'}${it?.vlan ? ` · VLAN ${it.vlan}` : ''}`, `Etapa: ${r!.etapa}`, '',
      `## Hardware`, `${r!.hardware.titulo} ${r!.hardware.detalhe || ''}`.trim(), r!.hardware.texto, '',
      `## Sistema`, r!.sistema.titulo, r!.sistema.texto, '',
      ...(r!.armazenamento ? [`## Armazenamento`, r!.armazenamento.titulo, r!.armazenamento.texto, ''] : []),
      `## Apps`, ...r!.apps.map((a) => `- ${a.nome}: ${a.desc}`), '',
      ...(r!.servicos.length ? [`## Serviços`, ...r!.servicos.map((x) => `- https://${x.url} (${x.desc})`), ''] : []),
      `## Conexões`, ...r!.conexoes.map((c) => `- ${c.rotulo}: ${c.titulo} (${c.sub})`), '',
      `## Energia`, `${r!.energia.media} · ${r!.energia.kwh} kWh/mês · R$ ${r!.energia.rs}/mês${r!.energia.estimativa ? ' (estimativa)' : ''}`,
    ];
    const blob = new Blob([linhas.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `raio-x-${r!.host}.md`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-[#2c4a8a]/15 p-4 backdrop-blur-md md:p-6" onClick={fechar}>
      <section onClick={(e) => e.stopPropagation()} role="dialog" aria-modal aria-label={`Raio-x do aparelho ${r.host}`}
        className="relative z-50 my-auto w-full max-w-[1020px] overflow-hidden rounded-[20px] border border-[#d9d3c7] bg-white shadow-[0_20px_50px_rgba(29,35,43,0.12),0_4px_12px_rgba(44,74,138,0.06)]">
        <div className="flex h-1.5 w-full items-center justify-between overflow-hidden border-b border-[#d9d3c7]/60 bg-[#f6f4ea] px-3">
          <div className="flex space-x-2"><div className="h-1 w-1 rounded-full bg-[#818177]" /><div className="h-1 w-1 rounded-full bg-[#818177]" /><div className="h-1 w-1 rounded-full bg-[#818177]" /></div>
          <div className="font-mono text-[9px] font-semibold uppercase tracking-widest text-[#818177]">Protocolo de inspeção do homelab</div>
          <div className="flex space-x-2"><div className="h-1 w-1 rounded-full bg-[#818177]" /><div className="h-1 w-1 rounded-full bg-[#818177]" /></div>
        </div>

        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#d9d3c7]/60 bg-white px-6 pb-4 pt-5">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#d9d3c7]/80 bg-[#f6f4ea] text-[#2c4a8a] shadow-sm"><span className="material-symbols-outlined text-[24px]">{r.icone}</span></div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-xl font-bold tracking-tight text-[#1d232b]">
                  {r.host} {r.kanji && <span className="text-lg font-normal text-[#5b6876]">{r.kanji}</span>}
                  <span className="ml-1 text-sm font-semibold text-[#5b6876]">· {r.papel}</span>
                </h1>
                <span className="hl-carimbo inline-block -rotate-1 rounded px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-tighter">{r.kanji ? `${r.kanji} ` : ''}{r.host} // inspeção de hardware</span>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center rounded border border-[#d9d3c7]/50 bg-[#f0eee4] px-2 py-0.5 font-mono text-xs font-medium text-[#1d232b]">
                  {it?.ip ? `${it.ip}${it.vlan ? ` · VLAN ${it.vlan} (${NOME_VLAN[it.vlan] || 'outra'})` : ''}` : it?.sem_rede ? 'sem rede' : 'IP a definir'}
                </span>
                <span className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-medium ${comprado ? 'border-[#2f7d4f]/20 bg-[#2f7d4f]/10 text-[#2f7d4f]' : 'border-[#b86a04]/20 bg-[#b86a04]/10 text-[#b86a04]'}`}>
                  <span className={`h-1.5 w-1.5 rounded-full ${comprado ? 'bg-[#2f7d4f]' : 'bg-[#b86a04]'}`} />
                  {comprado ? 'comprado' : `etapa ${r.etapa} · ainda não comprado`}
                </span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center rounded-lg border border-[#d9d3c7]/80 bg-[#f6f4ea] p-0.5 font-mono text-xs text-[#5b6876]">
              <button type="button" onClick={() => onHost(ant.host)} className="flex items-center rounded px-2 py-1 text-[#1d232b] transition-all hover:bg-white hover:text-[#2c4a8a]" title={`Aparelho anterior: ${ant.host}`}>‹ <span className="ml-1 hidden text-[11px] text-[#5b6876] sm:inline">{ant.host}</span></button>
              <span className="border-x border-[#d9d3c7]/40 px-2.5 py-1 text-[11px] font-semibold text-[#1d232b]">{String(i + 1).padStart(2, '0')} / {String(RAIOX.length).padStart(2, '0')} aparelhos</span>
              <button type="button" onClick={() => onHost(prox.host)} className="flex items-center rounded px-2 py-1 text-[#1d232b] transition-all hover:bg-white hover:text-[#2c4a8a]" title={`Próximo aparelho: ${prox.host}`}><span className="mr-1 hidden text-[11px] text-[#5b6876] sm:inline">{prox.host}</span> ›</button>
            </div>
            <button type="button" onClick={fechar} aria-label="Fechar" className="flex h-8 w-8 items-center justify-center rounded-full border border-[#d9d3c7]/70 text-[#5b6876] transition-colors hover:bg-[#f0eee4] hover:text-[#1d232b]"><span className="material-symbols-outlined text-lg">close</span></button>
          </div>
        </header>

        <div className="w-full border-b border-[#d9d3c7]/60 bg-[#fcf9f0] px-6 py-2.5">
          <div className="flex h-6 w-full overflow-hidden rounded-md border border-[#d9d3c7] bg-white p-0.5 text-[11px] font-medium leading-none shadow-sm">
            {camadas.map((c, k) => (
              <div key={c.nome} className={`${c.cor} flex items-center justify-between px-2 text-white ${k ? 'border-l border-white/20' : 'rounded-l-sm'} ${k === camadas.length - 1 ? 'rounded-r-sm' : ''}`} style={{ width: `${c.larg}%` }} title={c.nome}>
                <span className="truncate">{c.nome}</span>
                {c.extra && <span className="hidden truncate pl-1 font-mono text-[10px] opacity-90 sm:inline">{c.extra}</span>}
              </div>
            ))}
          </div>
        </div>

        <div className="grid max-h-[70vh] grid-cols-1 gap-6 overflow-y-auto p-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <Bloco n={1} nome="Camada de hardware" cor="#2c4a8a" lado={it?.modelo ? 'do cadastro do item' : undefined}>
              <div className="mb-1 text-sm font-semibold text-[#1d232b]">{it?.modelo || r.hardware.titulo} {r.hardware.detalhe && <span className="font-normal text-[#5b6876]">{r.hardware.detalhe}</span>}</div>
              <p className="mb-3 text-xs leading-relaxed text-[#5b6876]">{r.hardware.texto}</p>
              <Chips itens={r.hardware.chips} />
            </Bloco>
            <Bloco n={2} nome="Sistema operacional" cor="#2f7d4f" lado={r.sistema.lateral}>
              <div className="mb-1 flex items-center gap-2 text-sm font-semibold text-[#1d232b]"><IconeSoftware nome={`${r.sistema.titulo} ${r.sistema.lateral || ''}`} tamanho={22} />{r.sistema.titulo}</div>
              <p className="text-xs leading-relaxed text-[#5b6876]">{r.sistema.texto}</p>
            </Bloco>
            {r.armazenamento && (
              <div className="relative overflow-hidden rounded-xl border-2 border-[#b86a04]/70 bg-white p-4 shadow-sm">
                <div className="absolute right-0 top-0 rounded-bl-lg bg-[#b86a04] px-3 py-0.5 font-mono text-[10px] font-bold uppercase tracking-tight text-white">Foco da inspeção</div>
                <div className="mb-2 flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-[#b86a04]" /><span className="text-xs font-bold uppercase tracking-wider text-[#b86a04]">3. Armazenamento</span></div>
                <div className="mb-1 text-sm font-semibold text-[#1d232b]">{r.armazenamento.titulo} {r.armazenamento.detalhe && <span className="font-normal text-[#5b6876]">{r.armazenamento.detalhe}</span>}</div>
                <p className="text-xs leading-relaxed text-[#5b6876]"><strong className="font-medium text-[#1d232b]">Tolerância a falhas: </strong>{r.armazenamento.texto}</p>
              </div>
            )}
            <Bloco n={r.armazenamento ? 4 : 3} nome="Aplicações e funções" cor="#c8553d" lado={`${r.apps.length} ${r.apps.length === 1 ? 'item' : 'itens'}`}>
              <div className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
                {r.apps.map((a) => (
                  <div key={a.nome} className="flex items-start gap-2 rounded-lg border border-[#d9d3c7]/60 bg-white p-2.5">
                    <IconeSoftware nome={a.nome} tamanho={24} className="mt-0.5" />
                    <div><div className="font-semibold text-[#1d232b]">{a.nome}</div><div className="text-[11px] text-[#5b6876]">{a.desc}</div></div>
                  </div>
                ))}
              </div>
            </Bloco>
            {r.servicos.length > 0 && (
              <Bloco n={r.armazenamento ? 5 : 4} nome="Resolução e domínios locais" cor="#4f46e5" lado="Caddy + AdGuard">
                <div className="space-y-1.5 rounded-lg border border-[#d9d3c7]/60 bg-white p-2.5 font-mono text-xs text-[#1d232b]">
                  {r.servicos.map((x, k) => (
                    <div key={x.url} className={`flex items-center justify-between gap-2 ${k < r.servicos.length - 1 ? 'border-b border-[#d9d3c7]/30 pb-1' : ''}`}>
                      <span className="flex min-w-0 items-center gap-2"><IconeSoftware nome={x.desc} tamanho={20} /><span className="break-all font-medium text-[#2c4a8a]">https://{x.url}</span></span>
                      <span className="shrink-0 rounded bg-[#f6f4ea] px-1.5 text-[10px] text-[#5b6876]">{x.desc}</span>
                    </div>
                  ))}
                </div>
                <p className="mt-2 text-[11px] text-[#5b6876]">O AdGuard aponta os nomes para o Caddy (192.168.10.22), que encaminha ao serviço com HTTPS.</p>
              </Bloco>
            )}
          </div>

          <div className="space-y-4 lg:col-span-5">
            <div className="relative overflow-hidden rounded-xl border border-[#d9d3c7] bg-[#fcf9f0] p-4">
              <div className="flex items-center justify-between border-b border-[#d9d3c7]/60 pb-2">
                <span className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#5b6876]"><span className="material-symbols-outlined text-xs">view_in_ar</span>Modelo 3D</span>
                <span className="font-mono text-[10px] text-[#818177]">FIG. {String(i + 1).padStart(2, '0')}-A</span>
              </div>
              <div className="pt-3">
                <Visualizador3D key={r.host} host={r.host} fallback={(
              <div className="flex items-center justify-center py-4">
                    <svg className="h-48 w-full max-w-[280px] drop-shadow-md" fill="none" viewBox="0 0 320 220" xmlns="http://www.w3.org/2000/svg">
                      <ellipse cx="160" cy="180" fill="#000000" fillOpacity="0.08" rx="90" ry="24" />
                      <path d="M70 145 L160 195 L250 145 L160 95 Z" fill="#2c4a8a" stroke="#1d232b" strokeWidth="1.5" />
                      <path d="M70 145 L160 195 L160 145 L70 95 Z" fill="#24344d" stroke="#1d232b" strokeWidth="1.5" />
                      <path d="M160 195 L250 145 L250 95 L160 145 Z" fill="#31425f" stroke="#1d232b" strokeWidth="1.5" />
                      <path d="M70 95 L160 145 L250 95 L160 45 Z" fill="#3a537f" stroke="#1d232b" strokeWidth="1.5" />
                      <polygon fill="#fcf9f0" points="120,80 175,110 168,114 113,84" stroke="#bbbaaf" strokeWidth="0.8" />
                      <text fill="#1d232b" fontFamily="JetBrains Mono, monospace" fontSize="8" fontWeight="bold" transform="rotate(27 132 98)" x="132" y="98">{r.host} {r.kanji || ''}</text>
                      <circle cx="115" cy="132" fill="#4662a4" r="3.5" stroke="#9bb7ff" strokeWidth="1" /><circle cx="115" cy="132" fill="#ffffff" r="1.5" />
                      <line stroke="#1d232b" strokeDasharray="2 3" strokeWidth="1" x1="175" x2="235" y1="140" y2="105" />
                      <line stroke="#1d232b" strokeDasharray="2 3" strokeWidth="1" x1="175" x2="235" y1="148" y2="113" />
                      <line stroke="#1d232b" strokeDasharray="2 3" strokeWidth="1" x1="175" x2="235" y1="156" y2="121" />
                      <path d="M225 80 C 255 55, 275 95, 290 85" stroke="#2c4a8a" strokeLinecap="round" strokeWidth="3.5" />
                      <rect fill="#2f7d4f" height="9" rx="1" transform="rotate(30 220 76)" width="7" x="220" y="76" />
                      <circle cx="225" cy="78" fill="#2f7d4f" r="2.5" /><line stroke="#2f7d4f" strokeDasharray="2 2" strokeWidth="1" x1="225" x2="270" y1="78" y2="40" />
                      <text fill="#2f7d4f" fontFamily="JetBrains Mono, monospace" fontSize="9" fontWeight="600" x="220" y="32">{it?.vlan ? `VLAN ${it.vlan}` : 'REDE'}</text>
                      <circle cx="115" cy="132" fill="#c8553d" r="2.5" /><line stroke="#c8553d" strokeDasharray="2 2" strokeWidth="1" x1="115" x2="50" y1="132" y2="155" />
                      <text fill="#c8553d" fontFamily="JetBrains Mono, monospace" fontSize="9" fontWeight="600" x="18" y="168">ENERGIA</text>
                    </svg>
                  </div>
                )} />
              </div>
              {FICHAS[r.host] && (
                <div className="mt-2 space-y-1 border-t border-[#d9d3c7]/50 pt-2 text-[11px] text-[#5b6876]">
                  <div><span className="font-mono text-[10px] font-semibold uppercase text-[#818177]">Medidas </span>{FICHAS[r.host].medidas}</div>
                  <div><span className="font-mono text-[10px] font-semibold uppercase text-[#818177]">Frente </span>{FICHAS[r.host].frente}</div>
                  <div><span className="font-mono text-[10px] font-semibold uppercase text-[#818177]">Verso </span>{FICHAS[r.host].verso}</div>
                  {FICHAS[r.host].reconstrucao && <div className="rounded-md bg-[#f6efe0] px-2 py-1 text-[#8a5a14]"><span className="material-symbols-outlined mr-1 align-[-2px] text-[13px]">info</span>{FICHAS[r.host].reconstrucao}</div>}
                  <div className="font-mono text-[10px] text-[#818177]">Modelo reconstruído a partir da ficha técnica · {FICHAS[r.host].fonte}</div>
                </div>
              )}
              <div className="border-t border-[#d9d3c7]/50 pt-2 font-mono text-[11px] text-[#5b6876]">{it?.modelo || r.hardware.titulo}</div>
            </div>

            <div className="rounded-xl border border-[#d9d3c7] bg-[#fcf9f0] p-4">
              <h3 className="mb-3 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#1d232b]"><span className="material-symbols-outlined text-sm text-[#2c4a8a]">cable</span>Conexões físicas no rack</h3>
              <div className="space-y-2.5 text-xs">
                {(it?.porta || it?.tomada) && (
                  <div className="flex items-start gap-2.5 rounded-lg border border-[#2c4a8a]/30 bg-white p-2">
                    <span className="material-symbols-outlined mt-0.5 shrink-0 text-base text-[#2c4a8a]">edit_note</span>
                    <div><span className="block font-mono text-[10px] text-[#5b6876]">DO CADASTRO DO ITEM</span>
                      {it.porta && <span className="block font-semibold text-[#1d232b]">Porta: {it.porta}</span>}
                      {it.tomada && <span className="block font-semibold text-[#1d232b]">Tomada: {it.tomada}</span>}
                    </div>
                  </div>
                )}
                {r.conexoes.map((c) => (
                  <div key={c.titulo} className="flex items-start gap-2.5 rounded-lg border border-[#d9d3c7]/60 bg-white p-2">
                    <span className="material-symbols-outlined mt-0.5 shrink-0 text-base text-[#2c4a8a]">{c.icone}</span>
                    <div><span className="block font-mono text-[10px] text-[#5b6876]">{c.rotulo}</span><span className="font-semibold text-[#1d232b]">{c.titulo}</span><span className="mt-0.5 block font-mono text-[11px] text-[#5b6876]">{c.sub}</span></div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-[#d9d3c7] bg-[#fcf9f0] p-4">
              <div className="mb-2 flex items-center justify-between">
                <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#1d232b]"><span className="material-symbols-outlined text-sm text-[#2f7d4f]">energy_savings_leaf</span>Eficiência energética</h3>
                <span className="font-mono text-[11px] font-bold text-[#2f7d4f]">{r.energia.media}</span>
              </div>
              <div className="space-y-2 rounded-lg border border-[#d9d3c7]/60 bg-white p-3">
                <div className="flex items-baseline justify-between"><span className="text-xs text-[#5b6876]">Custo mensal estimado:</span><span className="font-mono text-sm font-bold text-[#1d232b]">~R$ {r.energia.rs} / mês</span></div>
                <p className="text-[11px] leading-snug text-[#5b6876]">{r.energia.kwh} kWh por mês a R$ 1,11/kWh (fatura de outubro de 2026, distribuidora de energia, bandeira verde).{r.energia.estimativa ? ' Consumo estimado: sem medição publicada.' : ''}</p>
                <div className="flex items-center gap-1.5 rounded bg-[#2f7d4f]/10 px-2 py-1 text-[11px] font-medium text-[#2f7d4f]"><span className="material-symbols-outlined text-xs">tips_and_updates</span>Medição real: carga em watts pelo NUT do ishigaki, no Grafana.</div>
              </div>
            </div>
          </div>
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-[#d9d3c7]/60 bg-[#fcf9f0]/50 px-6 py-4">
          <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-[#2c4a8a]">
            {it && <Link href={`${base}/itens/${it.id}`} className="flex items-center gap-1 transition-colors hover:text-[#1d232b] hover:underline"><span className="material-symbols-outlined text-sm">open_in_new</span>Abrir ficha técnica do item ↗</Link>}
            <Link href={`${base}/compras`} className="flex items-center gap-1 text-[#5b6876] transition-colors hover:text-[#1d232b] hover:underline"><span className="material-symbols-outlined text-sm">inventory_2</span>Ver na lista de compras</Link>
            <Link href={`${base}/guia`} className="flex items-center gap-1 text-[#5b6876] transition-colors hover:text-[#1d232b] hover:underline"><span className="material-symbols-outlined text-sm">menu_book</span>Estudar: {r.estudar.rotulo} 📖</Link>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden font-mono text-[11px] text-[#5b6876] md:inline">~ = estimativa do Guia, sem medição ao vivo</span>
            <button type="button" onClick={exportar} className="rounded-lg border border-[#d9d3c7] bg-white px-3.5 py-2 text-xs font-semibold text-[#5b6876] transition-all hover:bg-[#f6f4ea] hover:text-[#1d232b] active:scale-[0.98]">Exportar diagnóstico</button>
            <button type="button" onClick={fechar} className="flex items-center gap-1.5 rounded-lg bg-[#2c4a8a] px-4 py-2 text-xs font-semibold text-white shadow-sm transition-all hover:bg-[#233a6d] active:scale-[0.98]"><span className="material-symbols-outlined text-sm">check</span>Fechar inspeção</button>
          </div>
        </footer>
      </section>
    </div>
  );
}

function Bloco({ n, nome, cor, lado, children }: { n: number; nome: string; cor: string; lado?: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-[#d9d3c7]/80 bg-[#fcf9f0]/70 p-4 transition-all hover:bg-[#fcf9f0]">
      <div className="mb-2 flex items-center justify-between">
        <div className="flex items-center gap-2"><span className="h-2 w-2 rounded-full" style={{ background: cor }} /><span className="text-xs font-bold uppercase tracking-wider" style={{ color: cor }}>{n}. {nome}</span></div>
        {lado && <span className="font-mono text-[11px] text-[#5b6876]">{lado}</span>}
      </div>
      {children}
    </div>
  );
}

function Chips({ itens }: { itens?: string[] }) {
  if (!itens?.length) return null;
  return <div className="flex flex-wrap gap-1.5 font-mono text-[11px]">{itens.map((c) => <span key={c} className="rounded border border-[#d9d3c7]/60 bg-white px-2 py-0.5 text-[#1d232b]">{c}</span>)}</div>;
}
