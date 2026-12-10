// Motor de fantasias sazonais do Mochi — separado do desenho em si
// (Mascot.tsx), pra poder crescer sem mexer no componente. Cada fantasia
// só redefine cor de corpo/base/bochecha/sparkles (o rosto continua vindo
// da variante normal, de propósito — mantém o Mochi reconhecível) e some
// um grupo de acessório desenhado por cima.
//
// Pensado pra já nascer flexível: hoje a escolha vem do calendário
// (getCostumeAtivoHoje), mas no futuro dá pra abrir pro usuário escolher
// a própria fantasia — é só trocar de onde vem o `costumeId`, o motor em
// si não muda.

export interface MascotCostumeCores {
  body: string;
  base: string;
  cheek: string;
  sparkle1: string;
  sparkle2: string;
}

export interface MascotCostume {
  id: string;
  nome: string;
  cores: MascotCostumeCores;
  /** Decide se essa fantasia vale numa data específica. */
  ativoEm: (hoje: Date) => boolean;
}

function segundoDomingoDeAgosto(ano: number): Date {
  const primeiro = new Date(ano, 7, 1); // agosto = mês 7 (0-indexado)
  const diaSemanaDoPrimeiro = primeiro.getDay(); // 0 = domingo
  const diaDoPrimeiroDomingo = diaSemanaDoPrimeiro === 0 ? 1 : 8 - diaSemanaDoPrimeiro;
  return new Date(ano, 7, diaDoPrimeiroDomingo + 7);
}

function mesmoDia(a: Date, mes: number, dia: number): boolean {
  return a.getMonth() === mes && a.getDate() === dia;
}

export const MASCOT_COSTUMES: MascotCostume[] = [
  {
    id: 'dia_dos_pais',
    nome: 'Dia dos Pais',
    cores: { body: '#e8d5b7', base: '#d4b483', cheek: '#eab9ce', sparkle1: '#603c4d', sparkle2: '#afcccf' },
    ativoEm: (hoje) => {
      const data = segundoDomingoDeAgosto(hoje.getFullYear());
      return hoje.getMonth() === data.getMonth() && hoje.getDate() === data.getDate();
    },
  },
  {
    id: 'independencia',
    nome: 'Independência do Brasil',
    cores: { body: '#cdeac4', base: '#a9d1a0', cheek: '#f4c531', sparkle1: '#f4c531', sparkle2: '#26418f' },
    ativoEm: (hoje) => mesmoDia(hoje, 8, 7), // 7 de setembro (mês 8 = setembro, 0-indexado)
  },
  {
    id: 'dia_da_mulher',
    nome: 'Dia Internacional da Mulher',
    cores: { body: '#e9d3e8', base: '#cdaacb', cheek: '#c47d9e', sparkle1: '#d4537e', sparkle2: '#a85c7d' },
    ativoEm: (hoje) => mesmoDia(hoje, 2, 8), // 8 de março
  },
  {
    id: 'natal',
    nome: 'Natal',
    cores: { body: '#f6c6c6', base: '#e79a9a', cheek: '#ffffff', sparkle1: '#f4c531', sparkle2: '#2e8b3d' },
    ativoEm: (hoje) => mesmoDia(hoje, 11, 25), // 25 de dezembro
  },
  {
    id: 'festa_junina',
    nome: 'Festa Junina',
    cores: { body: '#f3d9a4', base: '#d9b978', cheek: '#f0997b', sparkle1: '#e24b4a', sparkle2: '#2e8b3d' },
    ativoEm: (hoje) => mesmoDia(hoje, 5, 24), // 24 de junho (São João)
  },
];

/** Devolve a fantasia que vale hoje, ou null se não for nenhuma data especial. */
export function getCostumeAtivoHoje(hoje: Date = new Date()): MascotCostume | null {
  return MASCOT_COSTUMES.find((c) => c.ativoEm(hoje)) || null;
}

export function getCostumeById(id: string): MascotCostume | null {
  return MASCOT_COSTUMES.find((c) => c.id === id) || null;
}
