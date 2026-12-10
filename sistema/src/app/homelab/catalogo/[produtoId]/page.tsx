'use client';

import { useParams } from 'next/navigation';
import { ProdutoTela } from '@/components/homelab/catalogo/ProdutoTela';

export default function ProdutoPagina() {
  const { produtoId } = useParams<{ produtoId: string }>();
  return <ProdutoTela produtoId={produtoId} />;
}
