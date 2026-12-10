'use client';

import { useProjeto } from '@/components/homelab/ProjetoContext';
import { PropostaTela } from '@/components/homelab/proposta/PropostaTela';

export default function PropostaPagina() {
  const { projeto, recarregar } = useProjeto();
  if (!projeto) return null;
  return <PropostaTela projeto={projeto} onMudou={recarregar} />;
}
