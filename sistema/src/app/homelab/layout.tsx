'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Header } from '@/components/layout';
import { userHasHomelabModule } from '@/lib/supabase/homelab';
import { HCarregando, HVazio } from '@/components/homelab/ui';
import { jakartaHl, literata } from '@/components/homelab/fontes';

// Páginas de topo (mostram a logo; o resto mostra "voltar"): a lista de projetos e as seções de cada projeto.
const RE_TOPO = /^\/homelab(\/catalogo|\/glossario|\/[0-9a-f-]{36}(\/(compras|etapas|guia|rede|etiquetas|datas|proposta|importar))?)?$/;

// 02/12/2026: sem a barra azul "Homelab" (AccentBanner) do Money: no sistema próprio o cabeçalho já mostra o nome.
export default function HomelabLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || '';
  const [tem, setTem] = useState<boolean | null>(null);
  useEffect(() => { userHasHomelabModule().then(setTem); }, []);

  return (
    <>
      <Header showBack={!RE_TOPO.test(pathname)} />
      <div className={`hl-modulo ${literata.variable} ${jakartaHl.variable} flex-1 w-full hl-washi`}>
      <main className="px-4 pb-24 max-w-[1200px] mx-auto w-full font-hl-sans text-hl-on-surface [font-variant-numeric:tabular-nums]">
        {tem === null ? <HCarregando /> : tem ? children : (
          <div className="py-6">
            <HVazio
              icone="lock"
              titulo="O Homelab ainda não está liberado na sua conta"
              texto="O Homelab organiza a montagem de um servidor em casa ou de um cliente: lista de compras por etapa, preços, compras, o guia do projeto e o mapa da rede. Peça a liberação ao administrador."
            />
          </div>
        )}
      </main>
      </div>
    </>
  );
}
