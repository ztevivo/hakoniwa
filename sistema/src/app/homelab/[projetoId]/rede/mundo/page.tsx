'use client';

// Mundo Rede · histórias da casa (nov10), dentro do capítulo Rede e 3D.
// Desenho: docs/stitch-telas/homelab-redesign/html/mundo-rede-historia.html.

import { useProjeto } from '@/components/homelab/ProjetoContext';
import { HCarregando } from '@/components/homelab/ui';
import { MundoRede } from '@/components/homelab/estudo/MundoRede';

export default function MundoPagina() {
  const { projeto } = useProjeto();
  if (!projeto) return <HCarregando />;
  return <MundoRede projeto={projeto} />;
}
