'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase/client';
import { NotificationBell } from './NotificationBell';

// Atalhos dentro de um projeto do Homelab.
function atalhos(projetoId: string) {
  const b = `/homelab/${projetoId}`;
  return [
    { icon: 'space_dashboard', href: b, label: 'Visão geral' },
    { icon: 'shopping_bag', href: `${b}/compras`, label: 'Compras e preços' },
    { icon: 'flag', href: `${b}/etapas`, label: 'Etapas' },
    { icon: 'menu_book', href: `${b}/guia`, label: 'Guia' },
    { icon: 'lan', href: `${b}/rede`, label: 'Rede e 3D' },
    { icon: 'sell', href: `${b}/etiquetas`, label: 'Etiquetas' },
    { icon: 'history_edu', href: `${b}/decisoes`, label: 'Decisões' },
  ];
}

const GERAIS = [
  { icon: 'dns', href: '/homelab', label: 'Projetos' },
  { icon: 'inventory_2', href: '/homelab/catalogo', label: 'Catálogo' },
  { icon: 'menu_book', href: '/homelab/glossario', label: 'Glossário' },
];

export function Header({ showBack = false, rightAction }: { showBack?: boolean; rightAction?: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname() || '';
  const projetoId = pathname.match(/^\/homelab\/([0-9a-f-]{36})/)?.[1];
  const itens = projetoId ? atalhos(projetoId) : GERAIS;
  // Só o dono (admin) vê o painel; contas de cliente não.
  const [admin, setAdmin] = useState(false);
  useEffect(() => {
    supabase.rpc('is_admin').then(({ data }) => setAdmin(data === true));
  }, []);

  async function sair() {
    await supabase.auth.signOut();
    router.replace('/login');
  }

  return (
    <header className="flex justify-between items-center w-full px-container-padding py-4 bg-surface gap-3">
      <div className="flex items-center gap-2 shrink-0">
        {showBack ? (
          <button type="button" onClick={() => router.back()} aria-label="Voltar"
            className="w-11 h-11 rounded-full bg-surface-container-lowest shadow-sm inline-flex items-center justify-center">
            <span className="material-symbols-outlined">arrow_back</span>
          </button>
        ) : (
          <Link href="/homelab" className="flex items-center gap-2">
            <span className="w-9 h-9 rounded-full bg-[#dde5f7] text-[#14254d] inline-flex items-center justify-center">
              <span className="material-symbols-outlined text-[20px]">dns</span>
            </span>
            <span className="font-headline-md text-headline-md text-[#14254d] tracking-tight hidden sm:inline">Homelab</span>
          </Link>
        )}
      </div>

      <nav className="flex-1 flex justify-center min-w-0 overflow-x-auto hide-scrollbar" aria-label="Atalhos">
        <div className="flex items-center gap-1">
          {itens.map((i) => {
            const ativo = pathname === i.href || (i.href !== '/homelab' && i.href !== `/homelab/${projetoId}` && pathname.startsWith(i.href));
            return (
              <Link key={i.href} href={i.href} title={i.label}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-semibold whitespace-nowrap ${ativo ? 'bg-[#dde5f7] text-[#14254d]' : 'text-on-surface-variant hover:bg-surface-container'}`}>
                <span className="material-symbols-outlined text-[18px]">{i.icon}</span>
                <span className="hidden md:inline">{i.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      <div className="flex items-center gap-2 shrink-0">
        {rightAction}
        <NotificationBell />
        {admin && (
          <Link href="/admin" title="Administração" aria-label="Administração"
            className="w-10 h-10 rounded-full inline-flex items-center justify-center text-on-surface-variant hover:bg-surface-container">
            <span className="material-symbols-outlined">admin_panel_settings</span>
          </Link>
        )}
        <button type="button" onClick={sair} title="Sair" aria-label="Sair"
          className="w-10 h-10 rounded-full inline-flex items-center justify-center text-on-surface-variant hover:bg-surface-container">
          <span className="material-symbols-outlined">logout</span>
        </button>
      </div>
    </header>
  );
}
