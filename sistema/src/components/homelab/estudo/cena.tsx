'use client';

// Cena isométrica das lições (desenho do Stitch "Lição Interativa · VLANs", viewBox 700 × 480).
// Cada lição descreve os aparelhos (nos) e os cabos (ligas); o desenho de cada forma segue o SVG do Stitch.

export type CorCena = 'indigo' | 'amber' | 'matcha' | 'hanko' | 'grafite';
export type Forma = 'roteador' | 'switch' | 'servidor' | 'lampada' | 'celular' | 'tv' | 'nuvem' | 'patch';

export interface NoCena {
  id: string;
  forma: Forma;
  x: number;
  y: number;
  titulo: string;
  linhas: readonly string[];
  cor: CorCena;
  /** Onde fica o cartão do aparelho. */
  lado: 'esq' | 'dir' | 'baixo';
}
export interface LigaCena { de: string; para: string; cor: CorCena; tag?: string; tronco?: boolean }
export interface Cena { nos: NoCena[]; ligas: LigaCena[]; rotuloTronco?: string; marcas?: string[] }

export const COR: Record<CorCena, { forte: string; claro: string; texto: string }> = {
  indigo: { forte: '#2c4a8a', claro: '#9bb7ff', texto: '#2c4a8a' },
  amber: { forte: '#d97706', claro: '#fed7aa', texto: '#b45309' },
  matcha: { forte: '#2f7d4f', claro: '#bbf7d0', texto: '#2f7d4f' },
  hanko: { forte: '#c8553d', claro: '#fbd0c6', texto: '#c8553d' },
  grafite: { forte: '#5b6876', claro: '#d9d3c7', texto: '#5b6876' },
};

/** Ponto de saída/chegada de cabo de cada forma (relativo ao centro). */
function ancora(n: NoCena, cima: boolean) {
  if (n.forma === 'switch') return { x: n.x, y: n.y + (cima ? -10 : 25) };
  if (n.forma === 'roteador') return { x: n.x, y: n.y + (cima ? -5 : 25) };
  return { x: n.x, y: n.y + (cima ? -30 : 20) };
}

function Forma({ n, ativo }: { n: NoCena; ativo: boolean }) {
  const c = COR[n.cor];
  const brilho = ativo ? { filter: `drop-shadow(0 0 8px ${c.forte}66)` } : undefined;
  switch (n.forma) {
    case 'roteador':
      return (
        <g transform={`translate(${n.x - 45}, ${n.y - 30})`} style={brilho}>
          <polygon fill="#f0eee4" points="45,0 90,20 45,40 0,20" stroke={c.forte} strokeWidth="1.5" />
          <polygon fill="#e5e3d7" points="0,20 45,40 45,60 0,40" stroke={c.forte} strokeWidth="1.5" />
          <polygon fill="#d9d3c7" points="45,40 90,20 90,40 45,60" stroke={c.forte} strokeWidth="1.5" />
          <line stroke={c.forte} strokeLinecap="round" strokeWidth="2.5" x1="15" x2="15" y1="15" y2="-10" />
          <line stroke={c.forte} strokeLinecap="round" strokeWidth="2.5" x1="75" x2="75" y1="15" y2="-10" />
          <circle cx="45" cy="22" fill="#2f7d4f" r="3" />
        </g>
      );
    case 'switch':
      return (
        <g transform={`translate(${n.x - 55}, ${n.y - 30})`} style={brilho}>
          <polygon fill="#ffffff" points="55,0 110,24 55,48 0,24" stroke="#1e2530" strokeWidth="1.5" />
          <polygon fill="#e5e3d7" points="0,24 55,48 55,68 0,44" stroke="#1e2530" strokeWidth="1.5" />
          <polygon fill="#ced4eb" points="55,48 110,24 110,44 55,68" stroke="#1e2530" strokeWidth="1.5" />
          <circle cx="35" cy="40" fill="#2c4a8a" r="2" />
          <circle cx="45" cy="45" fill="#d97706" r="2" />
          <circle cx="55" cy="50" fill="#2f7d4f" r="2" />
          <circle cx="65" cy="45" fill="#bbbaaf" r="2" />
        </g>
      );
    case 'servidor':
      return (
        <g transform={`translate(${n.x - 45}, ${n.y - 30})`} style={brilho}>
          <polygon fill={c.forte} points="45,0 90,20 45,40 0,20" stroke="#1e2530" strokeWidth="1.5" />
          <polygon fill={n.cor === 'indigo' ? '#1d3d7c' : c.texto} points="0,20 45,40 45,75 0,55" stroke="#1e2530" strokeWidth="1.5" />
          <polygon fill={n.cor === 'indigo' ? '#103473' : '#1e2530'} points="45,40 90,20 90,55 45,75" stroke="#1e2530" strokeWidth="1.5" />
          <line stroke={c.claro} strokeWidth="1" x1="8" x2="38" y1="36" y2="50" />
          <line stroke={c.claro} strokeWidth="1" x1="8" x2="38" y1="44" y2="58" />
          <line stroke={c.claro} strokeWidth="1" x1="8" x2="38" y1="52" y2="66" />
        </g>
      );
    case 'lampada':
      return (
        <g transform={`translate(${n.x - 35}, ${n.y - 30})`} style={brilho}>
          <ellipse cx="35" cy="30" fill="#fffbeb" rx="20" ry="12" stroke={c.forte} strokeWidth="1.5" />
          <circle cx="35" cy="28" fill="#fef3c7" r="12" stroke={c.forte} strokeWidth="1.5" />
          <path d="M 30 35 L 40 35 L 38 42 L 32 42 Z" fill={c.texto} />
          <circle cx="35" cy="28" opacity="0.7" r="16" stroke={c.forte} strokeDasharray="2 3" strokeWidth="1" fill="none" />
        </g>
      );
    case 'celular':
      return (
        <g transform={`translate(${n.x - 35}, ${n.y - 30})`} style={brilho}>
          <polygon fill="#f0eee4" points="35,0 70,16 35,32 0,16" stroke={c.forte} strokeWidth="1.5" />
          <polygon fill={c.forte} points="0,16 35,32 35,40 0,24" stroke="#1e2530" strokeWidth="1.5" />
          <polygon fill="#1e2530" points="35,32 70,16 70,24 35,40" stroke="#1e2530" strokeWidth="1.5" />
          <polygon fill="#1e2530" points="35,4 64,17 35,30 6,17" />
        </g>
      );
    case 'tv':
      return (
        <g transform={`translate(${n.x - 40}, ${n.y - 30})`} style={brilho}>
          <rect fill="#e5e3d7" height="12" rx="3" stroke="#bbbaaf" width="80" x="0" y="34" />
          <rect fill="#ffffff" height="34" rx="4" stroke={c.forte} strokeWidth="2" width="64" x="8" y="0" />
          <rect fill="#1e2530" height="24" rx="2" width="54" x="13" y="5" />
        </g>
      );
    case 'patch':
      return (
        <g transform={`translate(${n.x - 55}, ${n.y - 20})`} style={brilho}>
          <polygon fill="#1e2530" points="55,0 110,24 55,48 0,24" stroke="#1e2530" strokeWidth="1.5" />
          <polygon fill="#383830" points="0,24 55,48 55,58 0,34" stroke="#1e2530" strokeWidth="1.5" />
          <polygon fill="#2a2f3a" points="55,48 110,24 110,34 55,58" stroke="#1e2530" strokeWidth="1.5" />
          {['#d4a017', '#2c4a8a', '#2c4a8a', '#5b6876'].map((c, i) => <rect key={i} x={16 + i * 9} y={30 + i * 4} width="6" height="5" fill={c} transform={`skewY(25)`} />)}
        </g>
      );
    case 'nuvem':
      return (
        <g transform={`translate(${n.x - 45}, ${n.y - 25})`} style={brilho}>
          <ellipse cx="45" cy="30" fill="#ffffff" rx="44" ry="16" stroke={c.forte} strokeWidth="1.5" />
          <circle cx="30" cy="22" fill="#ffffff" r="14" stroke={c.forte} strokeWidth="1.5" />
          <circle cx="55" cy="18" fill="#ffffff" r="17" stroke={c.forte} strokeWidth="1.5" />
          <ellipse cx="45" cy="31" fill="#ffffff" rx="40" ry="12" />
        </g>
      );
  }
}

function Cartao({ n, etiquetas }: { n: NoCena; etiquetas: boolean }) {
  if (!etiquetas) return null;
  const c = COR[n.cor];
  const larg = Math.max(125, 8 + Math.max(n.titulo.length * 6.4, ...n.linhas.map((l) => l.length * 5.9)));
  const alt = 22 + n.linhas.length * 13;
  const pos = n.lado === 'esq' ? { x: n.x - 45 - larg - 18, y: n.y - 35 } : n.lado === 'dir' ? { x: n.x + 70, y: n.y - 20 } : { x: n.x - larg / 2, y: n.y + 52 };
  return (
    <g transform={`translate(${pos.x}, ${pos.y})`}>
      <rect fill="#ffffff" height={alt} rx="8" stroke={n.lado === 'esq' ? '#d9d3c7' : c.forte} strokeWidth="1.4" width={larg} />
      <text fill={n.lado === 'esq' ? '#1e2530' : c.texto} fontFamily="'Plus Jakarta Sans', sans-serif" fontSize="11" fontWeight="700" x="8" y="16">{n.titulo}</text>
      {n.linhas.map((l, i) => (
        <text key={i} fill={i === 1 ? c.texto : '#1e2530'} fontFamily="'JetBrains Mono', monospace" fontSize={i === 1 ? 9 : 9.5} fontWeight={i === 1 ? 600 : 400} x="8" y={30 + i * 12}>{l}</text>
      ))}
      {n.lado === 'esq' && <line stroke="#d9d3c7" strokeWidth="1.2" x1={larg} x2={larg + 15} y1="18" y2="24" />}
      {n.lado === 'dir' && <line stroke={c.forte} strokeWidth="1.5" x1="0" x2="-15" y1="20" y2="20" />}
    </g>
  );
}

export function CenaIsometrica({ cena, ativo, onNo, etiquetas, tags, zoom, giro, bloqueado, foco }: {
  cena: Cena; ativo: string | null; onNo: (id: string) => void; etiquetas: boolean; tags: boolean; zoom: number; giro: number;
  /** id do aparelho cujo cabo aparece cortado (simulação de bloqueio). */
  bloqueado?: string | null;
  /** aparelho em foco (aba "Na prática"): anéis pulsando e o balão vermelhão. */
  foco?: { no: string; rotulo: string } | null;
}) {
  const por = Object.fromEntries(cena.nos.map((n) => [n.id, n]));
  return (
    <svg className="h-full w-full max-w-[650px] transition-transform duration-300" fill="none" viewBox="0 0 700 480" xmlns="http://www.w3.org/2000/svg"
      style={{ transform: `scale(${zoom}) rotate(${giro}deg)` }}>
      <defs>
        <radialGradient cx="50%" cy="50%" id="hlSombraNo" r="50%">
          <stop offset="0%" stopColor="#1e2530" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#1e2530" stopOpacity="0" />
        </radialGradient>
      </defs>
      {cena.nos.map((n) => <ellipse key={`s-${n.id}`} cx={n.x} cy={n.y + 40} fill="url(#hlSombraNo)" rx="52" ry="17" />)}
      {cena.ligas.map((l, i) => {
        const a = por[l.de], b = por[l.para];
        if (!a || !b) return null;
        const p = ancora(a, false), q = ancora(b, true);
        const c = COR[l.cor];
        const reto = Math.abs(p.x - q.x) < 4;
        const d = reto ? `M ${p.x} ${p.y} L ${q.x} ${q.y}` : `M ${p.x} ${p.y} C ${p.x + (q.x - p.x) * 0.25} ${p.y + 30} ${q.x - (q.x - p.x) * 0.25} ${q.y - 50} ${q.x} ${q.y}`;
        const corte = bloqueado && (l.para === bloqueado || l.de === bloqueado);
        if (l.tronco) {
          return (
            <g key={i}>
              <path d={d} stroke={c.forte} strokeLinecap="round" strokeWidth="4" />
              <path d={d} stroke="#ffffff" strokeDasharray="4 6" strokeWidth="1.5" />
            </g>
          );
        }
        return (
          <g key={i}>
            <path d={d} stroke={c.forte} strokeLinecap="round" strokeWidth="3" opacity={corte ? 0.35 : 1} />
            {!corte && <path className="hl-pacote" d={d} stroke={c.claro} strokeWidth="3" style={{ animationDuration: `${1.8 + (i % 3) * 0.35}s` }} />}
            {corte && <g transform={`translate(${(p.x + q.x) / 2}, ${(p.y + q.y) / 2})`}><circle r="10" fill="#ffffff" stroke="#c8553d" strokeWidth="1.5" /><path d="M -4 -4 L 4 4 M -4 4 L 4 -4" stroke="#c8553d" strokeWidth="2" strokeLinecap="round" /></g>}
          </g>
        );
      })}
      {(() => {
        const t = cena.ligas.find((l) => l.tronco);
        if (!t || !cena.rotuloTronco || !tags || foco) return null;
        const a = por[t.de], b = por[t.para];
        const larg = 22 + cena.rotuloTronco.length * 6.2;
        return (
          <g transform={`translate(${(a.x + b.x) / 2 + 20}, ${(a.y + b.y) / 2 - 8})`}>
            <rect fill="#ffffff" height="24" rx="6" stroke="#c8553d" strokeWidth="1.5" width={larg} />
            <circle cx="12" cy="12" fill="#c8553d" r="3.5" />
            <text fill="#1e2530" fontFamily="'JetBrains Mono', monospace" fontSize="10" fontWeight="600" x="22" y="15.5">{cena.rotuloTronco}</text>
          </g>
        );
      })()}
      {tags && cena.ligas.filter((l) => l.tag && !l.tronco).map((l, i) => {
        const a = por[l.de], b = por[l.para];
        const p = ancora(a, false), q = ancora(b, true);
        const larg = Math.max(52, l.tag!.length * 6 + 10);
        const x = p.x + (q.x - p.x) * 0.45 - larg / 2 + (Math.abs(p.x - q.x) < 4 ? 34 : 0);
        const y = p.y + (q.y - p.y) * 0.45;
        return (
          <g key={`t-${i}`} transform={`translate(${x}, ${y})`}>
            <rect fill={COR[l.cor].forte} height="18" rx="4" width={larg} />
            <text fill="#ffffff" fontFamily="'JetBrains Mono', monospace" fontSize="9" fontWeight="600" textAnchor="middle" x={larg / 2} y="12.5">{l.tag}</text>
          </g>
        );
      })}
      {cena.nos.map((n) => (
        <g key={n.id} onClick={() => onNo(n.id)} style={{ cursor: 'pointer' }} role="button" tabIndex={0} aria-label={n.titulo}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onNo(n.id); } }}>
          <Forma n={n} ativo={ativo === n.id} />
          <Cartao n={n} etiquetas={etiquetas} />
        </g>
      ))}
      {(() => {
        const f = foco ? por[foco.no] : null;
        if (!f) return null;
        const larg = Math.max(150, foco!.rotulo.length * 6.4 + 24);
        const bx = Math.min(700 - larg - 4, Math.max(4, f.x - larg / 2));
        return (
          <g pointerEvents="none">
            <g transform={`translate(${f.x}, ${f.y + 5})`}>
              <circle r="18" fill="none" stroke="#c8553d" strokeWidth="1.5"><animate attributeName="r" dur="2s" repeatCount="indefinite" values="10;40" /><animate attributeName="opacity" dur="2s" repeatCount="indefinite" values="0.8;0" /></circle>
              <circle r="12" fill="none" stroke="#c8553d" strokeWidth="2"><animate attributeName="r" begin="0.5s" dur="2s" repeatCount="indefinite" values="6;30" /><animate attributeName="opacity" begin="0.5s" dur="2s" repeatCount="indefinite" values="0.9;0" /></circle>
            </g>
            <g transform={`translate(${bx}, ${f.y - 92})`}>
              <path d={`M 0 0 L ${larg - 9} 0 C ${larg - 4} 0 ${larg} 4 ${larg} 9 L ${larg} 30 C ${larg} 35 ${larg - 4} 39 ${larg - 9} 39 L ${f.x - bx + 8} 39 L ${f.x - bx} 50 L ${f.x - bx - 8} 39 L 9 39 C 4 39 0 35 0 30 L 0 9 C 0 4 4 0 9 0 Z`} fill="#c8553d" style={{ filter: 'drop-shadow(0 0 6px rgba(200,85,61,0.5))' }} />
              <text fill="#ffffff" fontFamily="'Plus Jakarta Sans', sans-serif" fontSize="10.5" fontWeight="800" textAnchor="middle" x={larg / 2} y="24">{foco!.rotulo.toUpperCase()}</text>
            </g>
          </g>
        );
      })()}
    </svg>
  );
}
