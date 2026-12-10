'use client';

// Lição interativa do Guia (nov10): /homelab/<projeto>/guia/licao/<trilha>/<lição>.
// Desenho: docs/stitch-telas/homelab-redesign/html/licao-vlans.html.

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useProjeto } from '@/components/homelab/ProjetoContext';
import { listarEstudo } from '@/lib/supabase/homelab';
import type { Estudo } from '@/types/homelab';
import { HCarregando, HErro, HVazio } from '@/components/homelab/ui';
import { licaoPorId } from '@/components/homelab/estudo/guias';
import { LicaoInterativa, liberada } from '@/components/homelab/estudo/LicaoInterativa';

export default function LicaoPagina() {
  const { projeto } = useProjeto();
  const params = useParams<{ licao: string[] }>();
  const id = (params.licao || []).map(decodeURIComponent).join('/');
  const licao = licaoPorId(id);
  const [estudo, setEstudo] = useState<Estudo[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    if (!projeto) return;
    listarEstudo(projeto.id).then(setEstudo).catch((e) => setErro(e.message));
  }, [projeto]);

  if (erro) return <div className="py-6"><HErro mensagem={erro} /></div>;
  if (!projeto || !estudo) return <HCarregando />;
  const voltar = <Link href={`/homelab/${projeto.id}/guia`} className="rounded-xl bg-hl-primary px-4 py-2 text-sm font-bold text-hl-on-primary">Voltar à estante</Link>;
  if (!licao) return <div className="py-6"><HVazio icone="menu_book" titulo="Lição não encontrada" texto="Ela pode ter mudado de lugar na estante." acao={voltar} /></div>;
  if (!liberada(licao, estudo)) return <div className="py-6"><HVazio icone="lock" titulo={`${licao.titulo} ainda está bloqueada`} texto="Conclua a lição anterior (Para fixar) para liberar esta." acao={voltar} /></div>;
  return <LicaoInterativa key={licao.id} projeto={projeto} licao={licao} estudoInicial={estudo} />;
}
