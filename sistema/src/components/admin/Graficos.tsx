'use client';

// Gráficos do painel em SVG puro (sem biblioteca): barras empilhadas por dia e tabela mensal.
import { useMemo, useState } from 'react';

export type Serie = { nome: string; cor: string; valores: number[] };

const diaCurto = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

/** Lista de dias (AAAA-MM-DD) do início até hoje (horário de Brasília). */
export function diasAte(inicio: string): string[] {
  const out: string[] = [];
  const fim = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Sao_Paulo' }));
  const d = new Date(`${inicio}T12:00:00`);
  const fimISO = `${fim.getFullYear()}-${String(fim.getMonth() + 1).padStart(2, '0')}-${String(fim.getDate()).padStart(2, '0')}`;
  for (let i = 0; i < 400; i++) {
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    out.push(iso);
    if (iso >= fimISO) break;
    d.setDate(d.getDate() + 1);
  }
  return out;
}

export function BarrasPorDia({ dias, series, altura = 180, vazio = 'Sem dados no período.' }: { dias: string[]; series: Serie[]; altura?: number; vazio?: string }) {
  const [foco, setFoco] = useState<number | null>(null);
  const totais = dias.map((_, i) => series.reduce((t, s) => t + (s.valores[i] || 0), 0));
  const max = Math.max(1, ...totais);
  const passo = max <= 5 ? 1 : Math.ceil(max / 4 / (max > 50 ? 10 : 1)) * (max > 50 ? 10 : 1);
  const topo = Math.ceil(max / passo) * passo;
  const L = 34, B = 22, T = 8, W = 640, H = altura;
  const larg = (W - L - 6) / Math.max(1, dias.length);
  const y = (v: number) => T + (H - T - B) * (1 - v / topo);
  if (totais.every((t) => t === 0)) return <p className="py-8 text-center text-sm text-hl-on-surface-variant">{vazio}</p>;
  const marcas: number[] = []; for (let v = 0; v <= topo; v += passo) marcas.push(v);
  const cadaRotulo = Math.max(1, Math.ceil(dias.length / 8));
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label="Gráfico por dia">
        {marcas.map((v) => (
          <g key={v}>
            <line x1={L} x2={W - 4} y1={y(v)} y2={y(v)} stroke="#e9e3d6" strokeDasharray={v ? '3 3' : undefined} />
            <text x={L - 6} y={y(v) + 3.5} textAnchor="end" fontSize="10" fill="#5b6876">{v}</text>
          </g>
        ))}
        {dias.map((d, i) => {
          let acc = 0;
          const x = L + i * larg + larg * 0.15;
          const w = Math.max(2, larg * 0.7);
          return (
            <g key={d} onMouseEnter={() => setFoco(i)} onMouseLeave={() => setFoco(null)} onClick={() => setFoco(i)}>
              <rect x={L + i * larg} y={T} width={larg} height={H - T - B} fill={foco === i ? '#dde5f7' : 'transparent'} opacity={0.5} />
              {series.map((s) => {
                const v = s.valores[i] || 0;
                if (!v) return null;
                const y1 = y(acc + v), y0 = y(acc);
                acc += v;
                return <rect key={s.nome} x={x} y={y1} width={w} height={Math.max(1, y0 - y1)} fill={s.cor} rx={1.5} />;
              })}
              {i % cadaRotulo === 0 && <text x={L + i * larg + larg / 2} y={H - 6} textAnchor="middle" fontSize="10" fill="#5b6876">{diaCurto(d)}</text>}
            </g>
          );
        })}
      </svg>
      <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-hl-on-surface-variant">
        {series.map((s) => (
          <span key={s.nome} className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: s.cor }} />{s.nome}
            <b className="text-hl-on-surface">{(foco === null ? s.valores.reduce((a, b) => a + b, 0) : s.valores[foco] || 0).toLocaleString('pt-BR')}</b></span>
        ))}
        <span className="ml-auto">{foco === null ? `${dias.length} dias` : diaCurto(dias[foco])}</span>
      </div>
    </div>
  );
}

function nomeMes(mesISO: string) {
  const [ano, mes] = mesISO.split('-').map(Number);
  const nome = new Date(ano, mes - 1, 1).toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' });
  return nome.charAt(0).toUpperCase() + nome.slice(1);
}

/** Quantas chamadas por mês, por fonte (mesma ideia do Money). */
export function TabelaUsoMensal({ historico, nomes }: { historico: { nome: string; data: string; sucessos: number; erros: number }[]; nomes: Record<string, string> }) {
  const { meses, chaves, tot } = useMemo(() => {
    const m = new Set<string>(), c = new Set<string>(), t = new Map<string, { ok: number; erro: number }>();
    historico.forEach((h) => {
      const mes = h.data.slice(0, 7); m.add(mes); c.add(h.nome);
      const k = `${mes}|${h.nome}`; const a = t.get(k) || { ok: 0, erro: 0 };
      t.set(k, { ok: a.ok + h.sucessos, erro: a.erro + h.erros });
    });
    return { meses: Array.from(m).sort().reverse(), chaves: Array.from(c).sort(), tot: t };
  }, [historico]);
  if (!meses.length) return <p className="py-6 text-center text-sm text-hl-on-surface-variant">Ainda sem histórico mensal.</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm" style={{ borderCollapse: 'collapse' }}>
        <thead><tr className="border-b border-hl-outline-variant">
          <th className="py-2 pr-4 text-left text-xs font-bold text-hl-on-surface-variant">Fonte</th>
          {meses.map((m) => <th key={m} className="whitespace-nowrap px-3 py-2 text-right text-xs font-bold text-hl-on-surface-variant">{nomeMes(m)}</th>)}
        </tr></thead>
        <tbody>
          {chaves.map((c) => (
            <tr key={c} className="border-b border-hl-outline-variant/50">
              <td className="py-2 pr-4 font-semibold">{nomes[c] || c}</td>
              {meses.map((m) => {
                const v = tot.get(`${m}|${c}`);
                return <td key={m} className="px-3 py-2 text-right font-mono">{v ? v.ok + v.erro : 0}{v?.erro ? <span className="ml-1 text-hl-erro">({v.erro} erro{v.erro > 1 ? 's' : ''})</span> : null}</td>;
              })}
            </tr>
          ))}
          <tr>
            <td className="py-2 pr-4 font-extrabold">Total</td>
            {meses.map((m) => <td key={m} className="px-3 py-2 text-right font-mono font-extrabold">{chaves.reduce((s, c) => { const v = tot.get(`${m}|${c}`); return s + (v ? v.ok + v.erro : 0); }, 0)}</td>)}
          </tr>
        </tbody>
      </table>
    </div>
  );
}
