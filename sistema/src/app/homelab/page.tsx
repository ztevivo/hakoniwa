'use client';

// /homelab (nov8): não tem mais a página de projetos. Abre o último projeto usado (ou o primeiro ativo);
// trocar, criar e arquivar ficam no seletor de projeto, no topo de cada tela. Sem projeto ainda: o formulário.

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { listarProjetos } from '@/lib/supabase/homelab';
import { NovoProjeto } from '@/components/homelab/NovoProjeto';
import { CHAVE_ULTIMO } from '@/components/homelab/SeletorProjeto';
import { HCabecalho, HCard, HCarregando, HErro } from '@/components/homelab/ui';

export default function HomelabInicio() {
  const router = useRouter();
  const [vazio, setVazio] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    listarProjetos()
      .then((ps) => {
        const ativos = ps.filter((p) => !p.arquivado);
        let ultimo: string | null = null;
        try { ultimo = localStorage.getItem(CHAVE_ULTIMO); } catch { /* sem armazenamento */ }
        const alvo = ativos.find((p) => p.id === ultimo) || ativos[0] || ps[0];
        if (alvo) router.replace(`/homelab/${alvo.id}`);
        else setVazio(true);
      })
      .catch((e) => setErro(e.message));
  }, [router]);

  if (erro) return <div className="py-6"><HErro mensagem={erro} /></div>;
  if (!vazio) return <HCarregando />;
  return (
    <div className="pb-6 grid gap-5">
      <HCabecalho trilha={<span className="text-hl-primary">Homelab</span>} titulo="Primeiro projeto"
        sub="Cada projeto tem a sua lista de compras por etapa, os preços, as compras, o guia, a rede e as etiquetas. Pode ser o seu homelab ou o de um cliente." />
      <HCard><NovoProjeto /></HCard>
    </div>
  );
}
