import type { Metadata } from 'next';
import { FichaPublica } from '@/components/homelab/glossario/Glossario';
import { PALAVRAS, palavraPorId } from '@/lib/homelab/glossario';

export function generateStaticParams() {
  return PALAVRAS.map((p) => ({ id: p.id }));
}

export function generateMetadata({ params }: { params: { id: string } }): Metadata {
  const p = palavraPorId(params.id);
  return { title: p ? `${p.kanji} ${p.romaji} · glossário Hakoniwa` : 'Glossário Hakoniwa', description: p ? `${p.kana} (${p.romaji}): “${p.significado}”.` : undefined };
}

export default function FichaPagina({ params }: { params: { id: string } }) {
  return <FichaPublica id={params.id} />;
}
