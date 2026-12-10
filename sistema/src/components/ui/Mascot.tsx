import { getCostumeById } from './mascotCostumes';

interface MascotProps {
  className?: string;
  /** 0-4, controla a paleta e a expressão. Se omitido, usa a variante 0. */
  variant?: number;
  /**
   * Id de uma fantasia sazonal (ver mascotCostumes.ts) — sobrescreve a
   * cor de corpo/base/bochecha/sparkles e desenha o acessório por cima.
   * O rosto (olhos/boca) continua vindo da variante normal de propósito,
   * pra manter o Mochi reconhecível mesmo fantasiado.
   */
  costumeId?: string | null;
}

interface MascotVariant {
  body: string;
  base: string;
  cheek: string;
  face: string;
  sparkle1: string;
  sparkle2: string;
  /** 'happy' | 'wink' | 'sleepy' */
  expression: 'happy' | 'wink' | 'sleepy';
}

export const MASCOT_VARIANT_COUNT = 5;

const VARIANTS: MascotVariant[] = [
  // Rosa (padrão)
  { body: '#ffcce1', base: '#eab9ce', cheek: '#eab9ce', face: '#603c4d', sparkle1: '#cdc1e1', sparkle2: '#afcccf', expression: 'happy' },
  // Menta
  { body: '#cbe8eb', base: '#afcccf', cheek: '#afcccf', face: '#314b4e', sparkle1: '#ffcce1', sparkle2: '#e9ddfd', expression: 'wink' },
  // Lavanda
  { body: '#e1d5f5', base: '#cdc1e1', cheek: '#cdc1e1', face: '#4b435c', sparkle1: '#ffd8e7', sparkle2: '#cbe8eb', expression: 'happy' },
  // Pêssego (rosa forte)
  { body: '#eab9ce', base: '#e1a8c2', cheek: '#e1a8c2', face: '#603c4d', sparkle1: '#e9ddfd', sparkle2: '#ffd8e7', expression: 'sleepy' },
  // Céu (menta clara)
  { body: '#e9ddfd', base: '#cdc1e1', cheek: '#afcccf', face: '#4b435c', sparkle1: '#cbe8eb', sparkle2: '#ffcce1', expression: 'wink' },
];

function AcessorioFantasia({ costumeId }: { costumeId: string }) {
  switch (costumeId) {
    case 'dia_dos_pais':
      return (
        <>
          <path d="M78 112 Q88 122 88 112 Q92 116 100 112 Q108 116 112 112 Q112 122 122 112" stroke="#5b4636" strokeWidth="5" fill="none" strokeLinecap="round" />
          <rect x="94" y="130" width="12" height="20" rx="2" fill="#3c6e93" />
          <path d="M94 130 L100 138 L106 130 Z" fill="#3c6e93" />
        </>
      );
    case 'independencia':
      return (
        <>
          <path d="M45 55 Q100 30 155 55 L155 65 Q100 45 45 65 Z" fill="#2e8b3d" />
          <path d="M55 58 Q100 40 145 58 L145 65 Q100 50 55 65 Z" fill="#f4c531" />
          <circle cx="100" cy="58" r="7" fill="#26418f" />
        </>
      );
    case 'dia_da_mulher':
      return (
        <>
          <circle cx="70" cy="52" r="8" fill="#d4537e" />
          <circle cx="88" cy="42" r="8" fill="#f0997b" />
          <circle cx="112" cy="42" r="8" fill="#d4537e" />
          <circle cx="130" cy="52" r="8" fill="#f0997b" />
          <circle cx="100" cy="38" r="8" fill="#ed93b1" />
          <circle cx="70" cy="52" r="3" fill="#faeeda" />
          <circle cx="88" cy="42" r="3" fill="#faeeda" />
          <circle cx="112" cy="42" r="3" fill="#faeeda" />
          <circle cx="130" cy="52" r="3" fill="#faeeda" />
          <circle cx="100" cy="38" r="3" fill="#faeeda" />
        </>
      );
    case 'natal':
      return (
        <>
          <path d="M62 60 Q70 20 118 32 Q140 40 128 62 Q95 45 62 60 Z" fill="#c0392b" />
          <circle cx="126" cy="34" r="9" fill="#ffffff" />
          <path d="M60 62 Q94 48 129 63 L129 70 Q94 56 60 70 Z" fill="#ffffff" />
        </>
      );
    case 'festa_junina':
      return (
        <>
          <path d="M62 58 L138 58 L128 34 L72 34 Z" fill="#8b5a2b" />
          <ellipse cx="100" cy="58" rx="46" ry="8" fill="#a9713a" />
          <rect x="86" y="20" width="28" height="16" rx="3" fill="#8b5a2b" />
          <path d="M60 60 Q100 68 140 60" stroke="#e24b4a" strokeWidth="4" fill="none" strokeLinecap="round" />
        </>
      );
    default:
      return null;
  }
}

export function Mascot({ className, variant = 0, costumeId = null }: MascotProps) {
  const v = VARIANTS[variant % VARIANTS.length];
  const fantasia = costumeId ? getCostumeById(costumeId) : null;

  // Fantasia sobrescreve cor de corpo/base/bochecha/sparkles — rosto e
  // expressão continuam vindo da variante normal, sempre.
  const body = fantasia?.cores.body ?? v.body;
  const base = fantasia?.cores.base ?? v.base;
  const cheek = fantasia?.cores.cheek ?? v.cheek;
  const sparkle1 = fantasia?.cores.sparkle1 ?? v.sparkle1;
  const sparkle2 = fantasia?.cores.sparkle2 ?? v.sparkle2;

  return (
    <svg viewBox="0 0 200 200" className={className} xmlns="http://www.w3.org/2000/svg">
      {/* Moeda/base */}
      <ellipse cx="100" cy="170" rx="55" ry="14" fill={base} opacity="0.5" />
      <ellipse cx="100" cy="164" rx="48" ry="12" fill={body} />

      {/* Corpo */}
      <circle cx="100" cy="105" r="62" fill={body} />
      <ellipse cx="80" cy="90" rx="14" ry="10" fill="#ffffff" opacity="0.35" />

      {/* Bochechas */}
      <ellipse cx="68" cy="118" rx="10" ry="7" fill={cheek} opacity="0.7" />
      <ellipse cx="132" cy="118" rx="10" ry="7" fill={cheek} opacity="0.7" />

      {/* Olhos */}
      {v.expression === 'wink' ? (
        <>
          <path d="M74 100 Q80 94 86 100" stroke={v.face} strokeWidth="4" fill="none" strokeLinecap="round" />
          <circle cx="120" cy="100" r="5" fill={v.face} />
        </>
      ) : v.expression === 'sleepy' ? (
        <>
          <path d="M74 100 Q80 104 86 100" stroke={v.face} strokeWidth="4" fill="none" strokeLinecap="round" />
          <path d="M114 100 Q120 104 126 100" stroke={v.face} strokeWidth="4" fill="none" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="80" cy="100" r="5" fill={v.face} />
          <circle cx="120" cy="100" r="5" fill={v.face} />
        </>
      )}

      {/* Sorriso */}
      <path d="M85 118 Q100 128 115 118" stroke={v.face} strokeWidth="4" fill="none" strokeLinecap="round" />

      {/* Bracinhos */}
      <ellipse cx="45" cy="112" rx="10" ry="7" fill={body} transform="rotate(-20 45 112)" />
      <ellipse cx="155" cy="112" rx="10" ry="7" fill={body} transform="rotate(20 155 112)" />

      {/* Sparkles */}
      <path d="M150 55 L153 63 L161 66 L153 69 L150 77 L147 69 L139 66 L147 63 Z" fill={sparkle1} />
      <path d="M45 65 L47 70 L52 72 L47 74 L45 79 L43 74 L38 72 L43 70 Z" fill={sparkle2} />

      {/* Acessório da fantasia sazonal, se houver */}
      {fantasia && <AcessorioFantasia costumeId={fantasia.id} />}
    </svg>
  );
}
