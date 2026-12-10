// QR Code (biblioteca `qrcode`): matriz síncrona (sem canvas) para desenhar em SVG, no HTML impresso e no PDF (pdf-lib,
// quadradinhos vetoriais), e data URL PNG para quem precisar de imagem. Usado nos comprovantes, etiqueta do lote e portal do parceiro.

import * as QRCode from 'qrcode';

export interface MatrizQr { tamanho: number; escuro: (linha: number, coluna: number) => boolean }

/** Matriz do QR (correção média). */
export function matrizQr(texto: string, correcao: 'L' | 'M' | 'Q' | 'H' = 'M'): MatrizQr {
  const q = QRCode.create(texto || ' ', { errorCorrectionLevel: correcao });
  const { size, data } = q.modules;
  return { tamanho: size, escuro: (l, c) => !!data[l * size + c] };
}

/** SVG do QR como texto (um único path; margem em módulos). */
export function svgQr(texto: string, op: { cor?: string; fundo?: string; margem?: number; px?: number } = {}): string {
  const m = matrizQr(texto);
  const margem = op.margem ?? 2;
  const total = m.tamanho + margem * 2;
  let d = '';
  for (let l = 0; l < m.tamanho; l++) {
    for (let c = 0; c < m.tamanho; c++) if (m.escuro(l, c)) d += `M${c + margem} ${l + margem}h1v1h-1z`;
  }
  const px = op.px ? ` width="${op.px}" height="${op.px}"` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}"${px} shape-rendering="crispEdges">`
    + `<rect width="${total}" height="${total}" fill="${op.fundo ?? '#ffffff'}"/><path d="${d}" fill="${op.cor ?? '#000000'}"/></svg>`;
}

/** PNG em data URL (usa canvas no navegador). */
export function dataUrlQr(texto: string, px = 512): Promise<string> {
  return QRCode.toDataURL(texto || ' ', { errorCorrectionLevel: 'M', margin: 2, width: px });
}
