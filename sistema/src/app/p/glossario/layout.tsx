import type { Metadata } from 'next';
import { jakartaHl, literata } from '@/components/homelab/fontes';

// Glossário japonês público do Homelab (/p/glossario e /p/glossario/<id>), aberto pelo QR das etiquetas, sem login.
export const metadata: Metadata = { title: 'Glossário japonês · Hakoniwa' };

export default function GlossarioLayout({ children }: { children: React.ReactNode }) {
  return <div className={`hl-modulo ${literata.variable} ${jakartaHl.variable} min-h-screen bg-hl-surface font-hl-sans text-hl-on-surface`}>{children}</div>;
}
