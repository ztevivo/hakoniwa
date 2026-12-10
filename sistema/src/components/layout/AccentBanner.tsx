'use client';

/** Faixa com gradiente na cor do Homelab (azul claro), embaixo do cabeçalho. */
export function AccentBanner({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`px-container-padding pt-4 pb-4 ${className}`}
      style={{ background: 'linear-gradient(180deg, rgba(221, 229, 247, 0.4) 0%, #fbf9f7 100%)' }}>
      <div className="max-w-6xl mx-auto w-full">{children}</div>
    </div>
  );
}
