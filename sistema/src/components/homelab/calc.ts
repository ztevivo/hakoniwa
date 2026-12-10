// Homelab — contas pequenas usadas por várias telas (redesenho nov8).
import type { Preco } from '@/types/homelab';

/** Melhor preço à vista de cada coleta (por data), do mais antigo ao mais novo. */
export function serieMelhor(precos: Preco[], itemId: string, ate?: string | null): number[] {
  const porData = new Map<string, number>();
  for (const p of precos) {
    if (p.item_id !== itemId || p.preco_avista == null) continue;
    if (ate && p.data > ate) continue;
    const atual = porData.get(p.data);
    if (atual == null || p.preco_avista < atual) porData.set(p.data, p.preco_avista);
  }
  return Array.from(porData.entries()).sort((a, b) => a[0].localeCompare(b[0])).map(([, v]) => v);
}

/** Variação entre a primeira e a última coleta, em % (negativo = caiu). */
export function variacao(serie: number[]): number | null {
  if (serie.length < 2 || !serie[0]) return null;
  return ((serie[serie.length - 1] - serie[0]) / serie[0]) * 100;
}
