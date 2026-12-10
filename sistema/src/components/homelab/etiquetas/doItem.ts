// Linhas da etiqueta de equipamento tiradas do cadastro do item (usado em Etiquetas e na página do item).

import type { Etiqueta, Item } from '@/types/homelab';

/** Linha de rede da etiqueta, vinda do cadastro do item (nov10_v1). */
export function redeDe(item: Item): string | null {
  if (!item.ip) return null;
  return item.vlan ? `${item.ip} · VLAN ${item.vlan}` : item.ip;
}

/** Linhas da etiqueta de equipamento a partir do item: nome, função, rede e modelo. */
export function linhasDoItem(item: Item): Pick<Etiqueta, 'titulo' | 'linha2' | 'linha3' | 'linha4'> {
  const n = nomeCurto(item);
  return { titulo: item.hostname || n.titulo, linha2: n.funcao, linha3: redeDe(item), linha4: item.modelo };
}

export function nomeCurto(item: Item): { titulo: string; funcao: string | null } {
  const m = /^(.*\S)\s+([a-z][a-z0-9]+)$/.exec(item.item.replace(/\s*\(.*\)\s*$/, ''));
  if (m && m[1].length > 2) return { titulo: m[2], funcao: m[1] };
  return { titulo: item.item, funcao: null };
}
