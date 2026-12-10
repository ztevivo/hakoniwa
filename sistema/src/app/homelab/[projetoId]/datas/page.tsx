'use client';

import { useSearchParams } from 'next/navigation';
import { useProjeto } from '@/components/homelab/ProjetoContext';
import { DatasTela } from '@/components/homelab/datas/DatasTela';

export default function DatasPagina() {
  const { dados, recarregar } = useProjeto();
  const params = useSearchParams();
  if (!dados) return null;
  return <DatasTela itens={dados.itens} etapas={dados.etapas} precos={dados.precos} itemInicial={params.get('item')} onMudou={recarregar} />;
}
