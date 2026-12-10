import type { Metadata } from 'next';
import { jakartaHl, literata } from '@/components/homelab/fontes';

// Proposta pública do Homelab (/p/proposta/<token>, sem login; liberada pelo '/p/' do AuthGuard).
export const metadata: Metadata = { title: 'Proposta técnica', robots: { index: false, follow: false } };

export default function PropostaLayout({ children }: { children: React.ReactNode }) {
  return <div className={`hl-modulo ${literata.variable} ${jakartaHl.variable} font-hl-sans [font-variant-numeric:tabular-nums]`}>{children}</div>;
}
