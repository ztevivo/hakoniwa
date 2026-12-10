'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { GlossarioTela } from '@/components/homelab/glossario/Glossario';

function Conteudo() {
  const p = useSearchParams().get('p');
  return <GlossarioTela key={p ?? ''} inicial={p} />;
}

export default function GlossarioPagina() {
  return <Suspense><Conteudo /></Suspense>;
}
