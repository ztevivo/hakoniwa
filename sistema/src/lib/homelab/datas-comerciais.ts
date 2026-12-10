// Calendário das datas comerciais do Homelab — as mesmas regras da função hl_evento_comercial (nov11_v4), para a
// tela "Preços e datas comerciais" mostrar as datas do ano e marcá-las no gráfico. Se mudar uma regra aqui, mude
// também no banco (o gatilho de hl_precos usa a função do banco).

export type Forca = 'forte' | 'media' | 'fraca';
export interface DataDoAno { nome: string; inicio: string; fim: string; forca: Forca; regra: string; nota: string; anual?: boolean; cadastrada?: boolean; id?: string }

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dia = (y: number, m: number, d: number) => new Date(y, m - 1, d, 12);
const soma = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12);
export const br = (s: string) => s.slice(0, 10).split('-').reverse().slice(0, 2).join('/');

export function blackFriday(y: number) {
  const nov1 = dia(y, 11, 1);
  return soma(nov1, ((4 - nov1.getDay() + 7) % 7) + 21 + 1);
}
function segundoDomingo(y: number, m: number) {
  const d1 = dia(y, m, 1);
  return soma(d1, ((7 - d1.getDay()) % 7) + 7);
}

/** As datas com regra fixa no ano informado, na mesma ordem de prioridade do banco. */
export function datasDoAno(y: number): DataDoAno[] {
  const bf = blackFriday(y), cyber = soma(bf, 3), maes = segundoDomingo(y, 5), pais = segundoDomingo(y, 8);
  return [
    { nome: 'Black Friday', inicio: iso(bf), fim: iso(bf), forca: 'forte', regra: 'Sexta-feira depois da 4ª quinta-feira de novembro', nota: 'Muitas lojas baixam preços por 1 ou poucos dias. O preço pode voltar a subir depois.' },
    { nome: 'Semana da Black Friday', inicio: iso(soma(bf, -4)), fim: iso(soma(bf, 2)), forca: 'forte', regra: 'Segunda a domingo da semana da Black Friday', nota: 'Promoções concentradas nesses dias.' },
    { nome: 'Cyber Monday', inicio: iso(cyber), fim: iso(cyber), forca: 'forte', regra: 'Segunda-feira depois da Black Friday', nota: 'Promoções principalmente online.' },
    { nome: '11.11', inicio: `${y}-11-11`, fim: `${y}-11-11`, forca: 'forte', regra: '11 de novembro, todo ano (Dia dos Solteiros)', nota: 'Grande data de promoções em lojas online, principalmente AliExpress e marketplaces.', anual: true },
    { nome: 'Datas duplas', inicio: `${y}-01-01`, fim: `${y}-12-12`, forca: 'media', regra: 'Todo mês, no dia de número igual ao mês (01.01 a 12.12)', nota: 'Várias lojas online fazem promoções relâmpago nessas datas.' },
    { nome: 'Semana do Consumidor', inicio: `${y}-03-12`, fim: `${y}-03-18`, forca: 'media', regra: 'Semana do Dia do Consumidor (15 de março)', nota: 'Lojas fazem promoções na semana.' },
    { nome: 'Dia das Mães', inicio: iso(soma(maes, -14)), fim: iso(maes), forca: 'media', regra: '2 semanas antes do 2º domingo de maio', nota: 'Período de promoções antes do Dia das Mães.' },
    { nome: 'Dia dos Pais', inicio: iso(soma(pais, -14)), fim: iso(pais), forca: 'media', regra: '2 semanas antes do 2º domingo de agosto', nota: 'Período de promoções antes do Dia dos Pais, forte em eletrônicos.' },
    { nome: 'Dia das Crianças', inicio: `${y}-09-28`, fim: `${y}-10-12`, forca: 'fraca', regra: '28/09 a 12/10', nota: 'Período de promoções antes do Dia das Crianças.' },
    { nome: 'Natal', inicio: `${y}-12-01`, fim: `${y}-12-24`, forca: 'fraca', regra: '1 a 24 de dezembro', nota: 'A procura sobe e os preços podem cair em promoções ou subir com a demanda.' },
    { nome: 'Esquenta Black Friday', inicio: `${y}-11-01`, fim: `${y}-11-30`, forca: 'fraca', regra: 'Resto de novembro', nota: 'Muitas lojas fazem “esquenta” da Black Friday. Cuidado com preço aumentado antes do desconto.' },
  ];
}

/** Datas que caem no intervalo [de, ate] (para o gráfico), com as datas duplas viradas em dias. */
export function datasNoIntervalo(de: string, ate: string, cadastradas: DataDoAno[] = []): DataDoAno[] {
  const anos = Array.from(new Set([Number(de.slice(0, 4)), Number(ate.slice(0, 4))]));
  const fixas = anos.flatMap((y) => datasDoAno(y).flatMap((d) => (d.nome === 'Datas duplas'
    ? Array.from({ length: 12 }, (_, i) => i).filter((i) => i !== 10).map((i) => { const s = `${y}-${String(i + 1).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}`; return { ...d, nome: `${String(i + 1).padStart(2, '0')}.${String(i + 1).padStart(2, '0')}`, inicio: s, fim: s }; })
    : d.nome === 'Esquenta Black Friday' ? [] : [d])));
  const minhas = cadastradas.flatMap((d) => (d.anual ? anos.map((y) => ({ ...d, inicio: `${y}${d.inicio.slice(4)}`, fim: `${y}${d.fim.slice(4)}` })) : [d]));
  return [...minhas, ...fixas].filter((d) => d.fim >= de && d.inicio <= ate);
}
