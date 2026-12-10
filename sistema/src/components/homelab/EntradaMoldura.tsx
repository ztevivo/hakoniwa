// Moldura das telas de entrada do Homelab (login e "Crie sua senha"), seguindo as telas do Google Stitch
// (pasta "Stitch - Login Homelab", 03/12/2026): capa índigo com grade isométrica, 箱庭 com carimbo vertical
// vermelhão e um rack 19" em linhas finas; à direita, papel washi milimetrado e o cartão com o hanko 箱庭.
// No celular a capa vira um cabeçalho de ~340 px (sem rack e sem rodapé) e o cartão vem logo abaixo.
import type { ReactNode } from 'react';
import { jakartaHl, literata } from '@/components/homelab/fontes';

const LEDS = ['#7FD1A4', '#7FD1A4', '#DFB15B', '#C8553D', '#7FD1A4', '#DFB15B'];

/** Rack 19" com 6 equipamentos (8 portas e um LED cada) e dois cabos tracejados saindo à direita. */
function Rack() {
  return (
    <svg viewBox="0 0 420 210" fill="none" className="h-auto w-full max-w-[400px]" aria-hidden="true">
      <rect x="16" y="10" width="268" height="186" rx="4" stroke="white" strokeOpacity="0.38" strokeWidth="1.2" />
      <rect x="24" y="18" width="252" height="170" rx="2" stroke="white" strokeOpacity="0.22" strokeWidth="0.8" />
      <line x1="34" y1="18" x2="34" y2="188" stroke="white" strokeOpacity="0.25" strokeWidth="0.8" strokeDasharray="3 3" />
      <line x1="266" y1="18" x2="266" y2="188" stroke="white" strokeOpacity="0.25" strokeWidth="0.8" strokeDasharray="3 3" />
      {LEDS.map((cor, i) => {
        const y = 24 + i * 27;
        return (
          <g key={i}>
            <rect x="38" y={y} width="224" height="22" rx="2" stroke="white" strokeOpacity="0.38" />
            <circle cx="48" cy={y + 11} r="2.2" fill={cor} className="hl-farol" style={{ animationDelay: `${i * 0.35}s` }} />
            <g stroke="white" strokeOpacity="0.35" strokeWidth="0.9">
              {[0, 1, 2, 3, 4, 5, 6, 7].map((p) => <rect key={p} x={130 + p * 13} y={y + 7} width="8" height="8" rx="1" />)}
            </g>
          </g>
        );
      })}
      <path d="M 284 62 C 340 62, 345 110, 405 110" stroke="white" strokeOpacity="0.4" strokeWidth="1.2" strokeDasharray="4 4" strokeLinecap="round" className="hl-fluxo" />
      <path d="M 284 143 C 335 143, 355 170, 405 170" stroke="white" strokeOpacity="0.32" strokeWidth="1.2" strokeDasharray="4 4" strokeLinecap="round" className="hl-fluxo" />
    </svg>
  );
}

/** Carimbo 箱庭 (hanko) pendurado no canto do cartão: borda vermelhão de 2 px e tracejado interno. */
export function Hanko() {
  return (
    <div className="pointer-events-none absolute -right-3 -top-4 -rotate-6 select-none rounded-[4px] border-2 border-hl-shu bg-hl-shu-container p-[3px] shadow-sm" aria-hidden="true">
      <div className="flex items-center justify-center rounded-[2px] border border-dashed border-hl-shu/70 px-2 py-1">
        <span className="font-hl-serif text-sm font-bold leading-none tracking-widest text-hl-shu">箱庭</span>
      </div>
    </div>
  );
}

export default function EntradaMoldura({ children, rodape }: { children: ReactNode; rodape?: ReactNode }) {
  return (
    <div className={`${literata.variable} ${jakartaHl.variable} min-h-screen bg-[#F6F3EC] font-hl-sans text-hl-on-surface lg:grid lg:grid-cols-[52fr_48fr]`}>
      {/* Capa */}
      <aside className="relative flex h-[340px] select-none flex-col justify-between overflow-hidden bg-hl-capa px-5 pb-8 pt-6 text-white lg:h-auto lg:min-h-screen lg:p-14">
        <div className="hl-grade-iso absolute inset-0 opacity-[0.25]" aria-hidden="true" />
        <div className="pointer-events-none absolute -right-6 -top-10 font-hl-serif text-[180px] font-bold leading-none text-white/[0.04] lg:-right-14 lg:-top-16 lg:text-[340px]" aria-hidden="true">箱</div>

        <header className="relative z-10 flex items-center gap-3.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/10">
            <span className="material-symbols-outlined text-[20px]">dns</span>
          </span>
          <span className="flex flex-col">
            <span className="font-mono text-[10.5px] uppercase leading-tight tracking-[0.14em] text-white/75">Hakoniwa</span>
            <span className="font-hl-serif text-lg font-semibold leading-tight">Homelab</span>
          </span>
        </header>

        <div className="relative z-10 flex max-w-lg flex-col gap-4 lg:my-auto lg:gap-7 lg:py-8">
          <div className="flex items-center gap-3 lg:gap-5">
            <p className="font-hl-serif text-5xl font-semibold leading-none tracking-tight sm:text-6xl lg:text-7xl">箱庭</p>
            <span className="rounded-[4px] bg-hl-shu px-1.5 py-2 text-[11px] font-medium leading-none tracking-[0.2em] shadow-sm [writing-mode:vertical-rl] lg:px-2 lg:py-2.5 lg:text-xs">はこにわ</span>
          </div>
          <p className="max-w-[330px] font-hl-serif text-sm italic leading-relaxed text-white/80 lg:max-w-none lg:text-lg">
            “O jardim em miniatura do seu servidor: compras por etapa, preços que se acompanham sozinhos, a rede e o guia do projeto num lugar só.”
          </p>
          <div className="hidden pt-2 lg:block"><Rack /></div>
        </div>

        <footer className="relative z-10 hidden font-mono text-[11px] uppercase tracking-[0.18em] text-white/55 lg:block">
          Rack · Rede · Energia · Preços
        </footer>
      </aside>

      {/* Papel washi com o cartão */}
      <main className="hl-washi flex flex-col items-center px-5 pb-10 pt-7 lg:justify-center lg:p-12">
        <div className="flex w-full max-w-[400px] flex-col items-center">
          <div className="relative w-full rounded-[16px] border border-hl-outline-variant bg-hl-pagina p-6 shadow-[0_24px_60px_-30px_rgba(20,37,77,0.45)] sm:p-9">
            <Hanko />
            {children}
          </div>
          {rodape && <p className="mt-6 max-w-[340px] px-4 text-center text-xs leading-relaxed text-hl-on-surface-variant">{rodape}</p>}
        </div>
      </main>
    </div>
  );
}

/** Campo de texto do cartão: ícone à esquerda, olho opcional à direita, alvo de toque de 44 px. */
export function CampoEntrada({
  id, rotulo, icone, erro, acao, ...input
}: { id: string; rotulo: string; icone: string; erro?: boolean; acao?: ReactNode } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-xs font-medium text-hl-on-primary-container">{rotulo}</label>
      <div className={`flex min-h-[44px] items-center gap-2 rounded-[12px] border bg-white pl-3.5 pr-1 transition-colors focus-within:ring-2 ${erro ? 'border-hl-erro focus-within:ring-hl-erro/15' : 'border-hl-outline-variant focus-within:border-hl-primary focus-within:ring-hl-primary/15'}`}>
        <span className="material-symbols-outlined shrink-0 text-[19px] text-hl-on-surface-variant" aria-hidden="true">{icone}</span>
        <input id={id} aria-invalid={erro || undefined} {...input}
          className="min-h-[44px] w-full border-0 bg-transparent px-0 text-sm text-hl-on-primary-container shadow-none outline-none placeholder:text-hl-on-surface-variant/60 focus:outline-none focus:ring-0" />
        {acao}
      </div>
    </div>
  );
}

/** Botão do olho para mostrar/esconder a senha. */
export function BotaoOlho({ ver, alternar }: { ver: boolean; alternar: () => void }) {
  return (
    <button type="button" onClick={alternar} aria-label={ver ? 'Esconder a senha' : 'Mostrar a senha'}
      className="flex min-h-[44px] min-w-[44px] items-center justify-center text-hl-on-surface-variant transition-colors hover:text-hl-on-primary-container">
      <span className="material-symbols-outlined text-[19px]">{ver ? 'visibility_off' : 'visibility'}</span>
    </button>
  );
}

/** Cabeçalho do cartão: rótulo vermelhão, título em Literata e subtítulo. */
export function TopoCartao({ rotulo, titulo, sub }: { rotulo: string; titulo: string; sub?: string }) {
  return (
    <div className="mb-7 flex flex-col gap-1.5">
      <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-hl-shu">{rotulo}</span>
      <h1 className="font-hl-serif text-[26px] font-semibold leading-tight text-hl-on-primary-container">{titulo}</h1>
      {sub && <p className="text-sm text-hl-on-surface-variant">{sub}</p>}
    </div>
  );
}
