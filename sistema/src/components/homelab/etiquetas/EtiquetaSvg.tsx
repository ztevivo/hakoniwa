'use client';

// Desenho de uma etiqueta em SVG, em milímetros (o mesmo desenho serve para a tela, a impressão e o PNG).
// Fonte de sistema (Helvetica/Arial) para sair igual em qualquer impressora ou app de etiqueta.

import { forwardRef, useMemo } from 'react';
import QRCode from 'qrcode';
import type { Etiqueta } from '@/types/homelab';

export interface Formato {
  id: string;
  nome: string;
  sub: string;
  w: number;            // mm
  h: number;            // mm
  folha?: { cols: number; rows: number; gapX: number; gapY: number };  // folha A4 (210 × 297 mm)
}

export const FORMATOS: Formato[] = [
  { id: 'a4-30', nome: 'Folha A4 · 30 etiquetas', sub: '66,7 × 25,4 mm, 3 colunas', w: 66.7, h: 25.4, folha: { cols: 3, rows: 10, gapX: 3, gapY: 0 } },
  { id: 'a4-65', nome: 'Folha A4 · 65 etiquetas', sub: '38,1 × 21,2 mm, 5 colunas', w: 38.1, h: 21.2, folha: { cols: 5, rows: 13, gapX: 0, gapY: 0 } },
  { id: 'fita-12', nome: 'Fita 12 mm', sub: 'Rolo térmico ou fita de rotuladora, 40 mm de comprimento', w: 40, h: 12 },
  { id: 'fita-15x30', nome: 'Etiqueta 15 × 30 mm', sub: 'Rolo de impressora térmica pequena, 30 mm de comprimento', w: 30, h: 15 },
  { id: 'fita-15', nome: 'Etiqueta 15 × 50 mm', sub: 'Rolo de impressora térmica pequena', w: 50, h: 15 },
  { id: 'fita-24', nome: 'Fita 24 mm', sub: 'Fita larga de rotuladora, 62 mm de comprimento', w: 62, h: 24 },
];

const FONTE = 'Helvetica, Arial, sans-serif';
const MONO = 'Menlo, Consolas, "DejaVu Sans Mono", monospace';
const INDIGO = '#1f3566';
const SHU = '#c8553d';

/** Faixas de leitura da letra impressa (altura do corpo em mm), como no medidor do Stitch. */
export const LEITURA = { pequena: 1.2, boa: 1.8 };

// ---- Medida do texto: largura real na fonte (canvas) para o texto nunca passar da etiqueta. ----
const cacheLarg = new Map<string, number>();
let ctxMedida: CanvasRenderingContext2D | null | undefined;
/** Largura do texto com letra de 1 mm (em mm). Sem navegador, usa uma estimativa folgada. */
function emLargura(texto: string, familia: string, peso: number): number {
  const chave = `${familia}|${peso}|${texto}`;
  const salvo = cacheLarg.get(chave);
  if (salvo != null) return salvo;
  if (ctxMedida === undefined) ctxMedida = typeof document !== 'undefined' ? document.createElement('canvas').getContext('2d') : null;
  let l: number;
  if (ctxMedida) {
    ctxMedida.font = `${peso} 100px ${familia}`;
    l = ctxMedida.measureText(texto).width / 100;
  } else {
    l = texto.length * (familia === MONO ? 0.61 : 0.64);
  }
  l *= 1.03; // folga para diferenças de fonte entre tela e impressora
  cacheLarg.set(chave, l);
  return l;
}

/** Linhas de texto da etiqueta (tipo equipamento e livre), da maior para a menor. */
interface Linha { t: string; familia: string; peso: number; cor: string; rel: number }

function linhasDoCorpo(e: Etiqueta): Linha[] {
  const ls: Linha[] = [{ t: e.titulo, familia: FONTE, peso: 800, cor: INDIGO, rel: 1.7 }];
  if (e.linha2) ls.push({ t: e.linha2, familia: FONTE, peso: 700, cor: '#1d232b', rel: 1 });
  if (e.linha3) ls.push({ t: e.linha3, familia: MONO, peso: 700, cor: '#1d232b', rel: 1 });
  if (e.linha4) ls.push({ t: e.linha4, familia: MONO, peso: 400, cor: '#5b6876', rel: 1 });
  return ls;
}

/**
 * Tamanho de cada linha para caber tudo, sem cortar, na largura e na altura disponíveis.
 * O nome fica maior; as outras linhas têm o mesmo tamanho entre si. Devolve os tamanhos (mm).
 */
function encaixar(ls: Linha[], larg: number, alt: number): number[] {
  if (larg <= 0 || alt <= 0) return ls.map(() => 0);
  const ENTRE = 1.22; // altura de cada linha em relação à letra
  const [nome, ...resto] = ls;
  const maxNome = larg / emLargura(nome.t, nome.familia, nome.peso);
  const maxResto = resto.length ? Math.min(...resto.map((l) => larg / emLargura(l.t, l.familia, l.peso))) : Infinity;
  // 1º: letra base que cabe na altura com a proporção do nome
  let b = alt / (nome.rel * ENTRE + resto.length * ENTRE);
  b = Math.min(b, maxResto);
  let s1 = Math.min(b * nome.rel, maxNome, alt * 0.62);
  // Se o nome ficou menor que o previsto (limitado pela largura), sobra altura para as outras linhas.
  if (resto.length) {
    const sobra = (alt - s1 * ENTRE) / (resto.length * ENTRE);
    b = Math.min(maxResto, sobra, s1 * 0.8);
    if (b > s1) s1 = Math.min(b * 1.1, maxNome); // nome nunca menor que as outras linhas, se couber
  }
  // Garantia final: a pilha de linhas cabe na altura.
  const total = s1 * ENTRE + resto.length * b * ENTRE;
  const k = total > alt ? alt / total : 1;
  return [s1 * k, ...resto.map(() => b * k)];
}

/**
 * QR automático: o QR fica na etiqueta quando cabe junto com o texto. Se, com ele, a menor letra cair abaixo
 * de 1,2 mm (pequena demais) e sem ele ficar maior, o QR sai sozinho nesse tamanho de etiqueta.
 */
function usarQr(e: Etiqueta, f: Formato, temUrl: boolean): boolean {
  if (!e.qr || !temUrl) return false;
  const com = geometria(e, f, true);
  if (!com.comQr) return false;
  const letraCom = menorLetra(e, f, com);
  if (letraCom >= LEITURA.pequena) return true;
  return menorLetra(e, f, geometria(e, f, false)) <= letraCom;
}

/** Medidas de uma etiqueta para o medidor de leitura (letras em mm). */
export function medirEtiqueta(e: Etiqueta, f: Formato, temUrl = true): {
  letra: number; comQr: boolean; qrTirado: boolean; letraComQr: number | null; semQr: number | null;
} {
  const qr = usarQr(e, f, temUrl);
  const g = geometria(e, f, qr);
  const letra = menorLetra(e, f, g);
  const pedidoECabe = e.qr && temUrl && geometria(e, f, true).comQr;
  const qrTirado = pedidoECabe && !qr;
  const letraComQr = pedidoECabe ? menorLetra(e, f, geometria(e, f, true)) : null;
  const semQr = qr ? menorLetra(e, f, geometria(e, f, false)) : null;
  return { letra, comQr: qr, qrTirado, letraComQr, semQr };
}

interface Geo { pad: number; comQr: boolean; qrLado: number; xQr: number; x0: number; larg: number; alt: number }

function geometria(e: Etiqueta, f: Formato, qr: boolean): Geo {
  const { w, h } = f;
  const pad = Math.min(1.6, h * 0.08);
  const comQr = qr && e.tipo !== 'cabo' && h >= 11;
  const qrLado = h - pad * 2;
  const barra = e.tipo === 'equipamento' ? 1.1 + pad * 0.8 : 0;
  const xQr = pad + barra;
  const x0 = xQr + (comQr ? qrLado + pad * 1.2 : 0);
  return { pad, comQr, qrLado, xQr, x0, larg: w - x0 - pad, alt: h - pad * 2 };
}

function tamanhosCabo(e: Etiqueta, f: Formato, g: Geo) {
  const metade = f.w / 2;
  const t = `${e.titulo} → ${e.linha2 || ''}`.trim();
  const larg = metade - g.pad * 3.2;
  const extra = [e.linha3, e.linha4].filter(Boolean) as string[];
  const alt = g.alt;
  const fs = Math.min(larg / emLargura(t, FONTE, 700), alt / (extra.length ? 1.25 + extra.length * 0.9 * 1.22 : 1.25));
  const fsx = extra.length ? Math.min(fs * 0.75, ...extra.map((x) => larg / emLargura(x, MONO, 400))) : 0;
  return { t, fs, fsx, extra, metade };
}

function tamanhosPorta(e: Etiqueta, f: Formato, g: Geo) {
  const { h, w } = f;
  const fsN = Math.min(h * 0.62, (w * 0.3) / emLargura(e.titulo, FONTE, 800));
  const xn = g.pad * 1.6 + (g.comQr ? g.qrLado + g.pad * 1.2 : 0);
  const wn = Math.max(fsN * emLargura(e.titulo, FONTE, 800), h * 0.5);
  const xd = xn + wn + g.pad * 1.4;
  const ls = [e.linha2, e.linha3, e.linha4].filter(Boolean) as string[];
  const larg = w - xd - g.pad;
  const tam = ls.length ? encaixar(ls.map((t, i) => ({ t, familia: i ? MONO : FONTE, peso: i ? 400 : 700, cor: '#000', rel: i ? 1 : 1.3 })), larg, g.alt) : [];
  return { fsN, xn, wn, xd, ls, tam };
}

function menorLetra(e: Etiqueta, f: Formato, g: Geo): number {
  if (e.tipo === 'cabo') { const c = tamanhosCabo(e, f, g); return c.extra.length ? Math.min(c.fs, c.fsx) : c.fs; }
  if (e.tipo === 'porta') { const p = tamanhosPorta(e, f, g); return Math.min(p.fsN, ...(p.tam.length ? p.tam : [Infinity])); }
  return Math.min(...encaixar(linhasDoCorpo(e), g.larg, g.alt));
}

/** Texto que nunca passa da largura: se a fonte da impressora for mais larga, ele é comprimido em vez de cortado. */
function T({ x, y, larg, fs, familia, peso, cor, children }: { x: number; y: number; larg: number; fs: number; familia: string; peso: number; cor: string; children: string }) {
  const previsto = fs * emLargura(children, familia, peso);
  return (
    <text x={x} y={y} fontFamily={familia} fontWeight={peso} fontSize={fs} fill={cor}
      {...(previsto > larg * 0.97 ? { textLength: larg * 0.97, lengthAdjust: 'spacingAndGlyphs' as const } : {})}>{children}</text>
  );
}

function Qr({ texto, x, y, lado }: { texto: string; x: number; y: number; lado: number }) {
  const caminho = useMemo(() => {
    const q = QRCode.create(texto, { errorCorrectionLevel: 'M' });
    const n = q.modules.size;
    let d = '';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.modules.get(r, c)) d += `M${c} ${r}h1v1h-1z`;
    return { d, n };
  }, [texto]);
  return (
    <svg x={x} y={y} width={lado} height={lado} viewBox={`-1 -1 ${caminho.n + 2} ${caminho.n + 2}`} shapeRendering="crispEdges">
      <rect x={-1} y={-1} width={caminho.n + 2} height={caminho.n + 2} fill="#fff" />
      <path d={caminho.d} fill="#000" />
    </svg>
  );
}

export const EtiquetaSvg = forwardRef<SVGSVGElement, { e: Etiqueta; f: Formato; url?: string; borda?: boolean; className?: string }>(
  function EtiquetaSvg({ e, f, url, borda, className }, ref) {
    const { w, h } = f;
    const g = geometria(e, f, usarQr(e, f, !!url));
    const { pad } = g;

    let corpo: React.ReactNode;
    if (e.tipo === 'cabo') {
      // Bandeira: dobra no meio em volta do cabo; o texto sai dos dois lados.
      const c = tamanhosCabo(e, f, g);
      const lado = (dx: number) => {
        const larg = c.metade - pad * 3.2;
        const bloco = c.fs * 1.0 + c.extra.length * c.fsx * 1.22;
        let y = (h - bloco) / 2 + c.fs * 0.78;
        return (
          <g key={dx}>
            <rect x={dx + pad * 0.6} y={pad * 0.6} width={1.2} height={h - pad * 1.2} fill={SHU} />
            <T x={dx + pad * 2.2} y={y} larg={larg} fs={c.fs} familia={FONTE} peso={700} cor="#000">{c.t}</T>
            {c.extra.map((x) => <T key={x} x={dx + pad * 2.2} y={(y += c.fsx * 1.22)} larg={larg} fs={c.fsx} familia={MONO} peso={400} cor="#333">{x}</T>)}
          </g>
        );
      };
      corpo = <>{lado(0)}<line x1={c.metade} x2={c.metade} y1={0} y2={h} stroke="#999" strokeWidth={0.2} strokeDasharray="0.8 0.8" />{lado(c.metade)}</>;
    } else if (e.tipo === 'porta') {
      // Porta de patch panel: número grande à esquerda, destino ao lado.
      const p = tamanhosPorta(e, f, g);
      const larg = w - p.xd - pad;
      const bloco = p.tam.reduce((s, t) => s + t * 1.22, 0);
      let y = (h - bloco) / 2;
      corpo = (
        <>
          <rect x={p.xn - pad * 0.5} y={h / 2 - p.fsN * 0.55} width={p.wn + pad * 0.4} height={p.fsN * 1.1} rx={0.8} fill="#2c4a8a" fillOpacity={0.1} />
          <text x={p.xn} y={h / 2 + p.fsN * 0.36} fontFamily={FONTE} fontWeight={800} fontSize={p.fsN} fill={INDIGO}>{e.titulo}</text>
          <line x1={p.xd - pad * 0.7} x2={p.xd - pad * 0.7} y1={pad * 1.5} y2={h - pad * 1.5} stroke={SHU} strokeWidth={0.4} />
          {p.ls.map((t, i) => {
            y += p.tam[i] * (i ? 1.22 : 1.0);
            return <T key={i} x={p.xd} y={y - p.tam[i] * 0.2} larg={larg} fs={p.tam[i]} familia={i ? MONO : FONTE} peso={i ? 400 : 700} cor={i ? '#333' : '#000'}>{t}</T>;
          })}
        </>
      );
    } else {
      // Equipamento / livre (Stitch "Etiquetas (4 Linhas)"): nome, função, rede e modelo, tudo inteiro.
      const ls = linhasDoCorpo(e);
      const tam = encaixar(ls, g.larg, g.alt);
      const bloco = tam.reduce((s, t, i) => s + t * (i ? 1.22 : 1.0), 0);
      let y = (h - bloco) / 2;
      corpo = (
        <>
          {e.tipo === 'equipamento' && <rect x={pad} y={pad} width={1.1} height={h - pad * 2} rx={0.55} fill={SHU} />}
          {ls.map((l, i) => {
            y += tam[i] * (i ? 1.22 : 1.0);
            return <T key={i} x={g.x0} y={y - tam[i] * (i ? 0.22 : 0.2)} larg={g.larg} fs={tam[i]} familia={l.familia} peso={l.peso} cor={l.cor}>{l.t}</T>;
          })}
        </>
      );
    }

    return (
      <svg ref={ref} xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${w} ${h}`} width={`${w}mm`} height={`${h}mm`} className={className}>
        <rect x={0} y={0} width={w} height={h} fill="#fff" rx={borda ? 1 : 0} stroke={borda ? '#d9d3c7' : 'none'} strokeWidth={0.2} />
        {g.comQr && <Qr texto={url!} x={g.xQr} y={pad} lado={g.qrLado} />}
        {corpo}
      </svg>
    );
  },
);

/** Etiqueta em PNG (300 dpi), para apps de impressora térmica. */
async function canvasDaEtiqueta(svg: SVGSVGElement, f: Formato): Promise<HTMLCanvasElement> {
  const ppmm = 300 / 25.4;
  const W = Math.round(f.w * ppmm), H = Math.round(f.h * ppmm);
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('width', String(W));
  clone.setAttribute('height', String(H));
  clone.removeAttribute('class');
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)], { type: 'image/svg+xml' }));
  try {
    const img = new Image();
    await new Promise<void>((ok, falha) => { img.onload = () => ok(); img.onerror = () => falha(new Error('Não deu para desenhar a etiqueta.')); img.src = url; });
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
    ctx.drawImage(img, 0, 0, W, H);
    return c;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function pngDaEtiqueta(svg: SVGSVGElement, f: Formato): Promise<Uint8Array> {
  const c = await canvasDaEtiqueta(svg, f);
  const blob = await new Promise<Blob>((ok, falha) => c.toBlob((b) => (b ? ok(b) : falha(new Error('PNG'))), 'image/png'));
  return new Uint8Array(await blob.arrayBuffer());
}

export async function baixarPng(svg: SVGSVGElement, f: Formato, nome: string) {
  const c = await canvasDaEtiqueta(svg, f);
  const a = document.createElement('a');
  a.href = c.toDataURL('image/png');
  a.download = `${nome.replace(/[^\w.-]+/g, '-').toLowerCase() || 'etiqueta'}.png`;
  a.click();
}
