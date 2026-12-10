'use client';

import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase/client';

// Páginas abertas sem login: entrar, redefinir senha e as páginas públicas (proposta e glossário por link).
const PUBLICAS = ['/login', '/reset-password', '/p/'];

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [ok, setOk] = useState(false);
  const publica = PUBLICAS.some((p) => pathname?.startsWith(p));

  useEffect(() => {
    let vivo = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!vivo) return;
      if (!data.session && !publica) { router.replace('/login'); return; }
      setOk(true);
    });
    const { data: l } = supabase.auth.onAuthStateChange((_e, s) => { if (!s && !publica) router.replace('/login'); });
    return () => { vivo = false; l.subscription.unsubscribe(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  if (publica) return <>{children}</>;
  if (!ok) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-surface">
        <div className="w-10 h-10 border-4 border-primary-container border-t-primary rounded-full animate-spin" />
      </div>
    );
  }
  return <>{children}</>;
}
