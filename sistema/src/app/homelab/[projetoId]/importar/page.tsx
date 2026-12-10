'use client';

import { useProjeto } from '@/components/homelab/ProjetoContext';
import { ImportarDados } from '@/components/homelab/importar/ImportarDados';

export default function ImportarPagina() {
  const { projeto, dados, recarregar } = useProjeto();
  if (!projeto || !dados) return null;
  return (
    <ImportarDados projeto={projeto} nItens={dados.itens.filter((i) => !i.excluido_em).length} nEtapas={dados.etapas.length} onGravou={recarregar} />
  );
}
