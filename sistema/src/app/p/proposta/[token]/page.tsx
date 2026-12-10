'use client';

import { useParams } from 'next/navigation';
import { PropostaPublica } from '@/components/homelab/proposta/PropostaPublica';

export default function PropostaPublicaPagina() {
  const { token } = useParams<{ token: string }>();
  return <PropostaPublica token={token} />;
}
