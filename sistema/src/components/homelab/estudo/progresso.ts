// Contas do progresso de estudo (Estante de guias e lições). Tudo vem de hl_estudo; nada é inventado.
import type { Estudo } from '@/types/homelab';
import { LICOES, TRILHAS, licaoPorId, licoesDa, totalDa, type Licao } from './guias';

const dia = (iso: string) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** Segunda-feira (00:00) da semana de hoje. */
export function inicioDaSemana(hoje = new Date()): Date {
  const d = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
  const dow = (d.getDay() + 6) % 7; // 0 = segunda
  d.setDate(d.getDate() - dow);
  return d;
}

export interface Resumo {
  concluidas: Set<string>;
  porTrilha: Record<string, { feitas: number; prontas: number; total: number; pct: number }>;
  totalProntas: number;
  totalGeral: number;
  feitas: number;
  pctGeral: number;
  sequencia: number;
  ultimaConcluida: { licao: Licao; quando: string } | null;
  continuar: { licao: Licao; aberta: string | null; restantes: number } | null;
  semanaMin: number;
  diasSemana: boolean[];
  xp: number;
}

export function resumir(estudo: Estudo[], hoje = new Date()): Resumo {
  const concluidas = new Set(estudo.filter((e) => e.concluida_em).map((e) => e.licao));
  const porTrilha: Resumo['porTrilha'] = {};
  for (const t of TRILHAS) {
    const prontas = licoesDa(t.slug);
    const feitas = prontas.filter((l) => concluidas.has(l.id)).length;
    const total = totalDa(t);
    porTrilha[t.slug] = { feitas, prontas: prontas.length, total, pct: total ? Math.round((feitas / total) * 100) : 0 };
  }
  const totalGeral = TRILHAS.reduce((s, t) => s + totalDa(t), 0);
  const feitas = LICOES.filter((l) => concluidas.has(l.id)).length;

  // Sequência: dias seguidos (até hoje ou ontem) com alguma lição aberta ou concluída.
  const dias = new Set<string>();
  for (const e of estudo) { dias.add(dia(e.aberta_em)); if (e.concluida_em) dias.add(dia(e.concluida_em)); }
  let sequencia = 0;
  const cur = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
  if (!dias.has(dia(cur.toISOString()))) cur.setDate(cur.getDate() - 1);
  while (dias.has(dia(cur.toISOString()))) { sequencia++; cur.setDate(cur.getDate() - 1); }

  const conc = estudo.filter((e) => e.concluida_em && licaoPorId(e.licao)).sort((a, b) => b.concluida_em!.localeCompare(a.concluida_em!));
  const ultimaConcluida = conc[0] ? { licao: licaoPorId(conc[0].licao)!, quando: conc[0].concluida_em! } : null;

  // Continuar: a lição aberta mais recente ainda não concluída; senão, a próxima depois da última concluída.
  const abertas = estudo.filter((e) => !e.concluida_em && licaoPorId(e.licao)).sort((a, b) => b.aberta_em.localeCompare(a.aberta_em));
  let continuar: Resumo['continuar'] = null;
  const restantesDa = (l: Licao) => licoesDa(l.trilha).filter((x) => !concluidas.has(x.id)).reduce((s, x) => s + x.minutos, 0);
  if (abertas[0]) {
    const l = licaoPorId(abertas[0].licao)!;
    continuar = { licao: l, aberta: abertas[0].aberta_em, restantes: restantesDa(l) };
  } else {
    const base = ultimaConcluida?.licao.trilha || TRILHAS[0].slug;
    const prox = licoesDa(base).find((l) => !concluidas.has(l.id)) || LICOES.find((l) => !concluidas.has(l.id));
    if (prox) continuar = { licao: prox, aberta: null, restantes: restantesDa(prox) };
  }

  const ini = inicioDaSemana(hoje);
  const daSemana = estudo.filter((e) => e.concluida_em && new Date(e.concluida_em) >= ini);
  const semanaMin = daSemana.reduce((s, e) => s + (licaoPorId(e.licao)?.minutos || 0), 0);
  const diasSemana = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(ini); d.setDate(ini.getDate() + i);
    return dias.has(dia(d.toISOString()));
  });

  return {
    concluidas, porTrilha, totalProntas: LICOES.length, totalGeral, feitas,
    pctGeral: totalGeral ? Math.round((feitas / totalGeral) * 100) : 0,
    sequencia, ultimaConcluida, continuar, semanaMin, diasSemana, xp: feitas * 50,
  };
}

export function quandoTexto(iso: string, hoje = new Date()): string {
  const d = new Date(iso);
  const hora = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const a = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate()).getTime();
  const b = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const dif = Math.round((a - b) / 86400000);
  if (dif === 0) return `hoje às ${hora}`;
  if (dif === 1) return `ontem às ${hora}`;
  return `${d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })} às ${hora}`;
}

export function diaTexto(iso: string, hoje = new Date()): string {
  const t = quandoTexto(iso, hoje);
  return t.startsWith('hoje') ? 'hoje' : t.startsWith('ontem') ? 'ontem' : `em ${t.split(' às ')[0]}`;
}

export const horas = (min: number) => (min < 60 ? `${min} min` : `${Math.floor(min / 60)}h${min % 60 ? String(min % 60).padStart(2, '0') : ''}`);
