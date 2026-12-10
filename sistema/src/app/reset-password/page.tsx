'use client';

// "Crie sua senha" do Homelab, a partir das telas do Google Stitch (05 criar senha desktop e celular).
// Abre pelo convite do cliente ou pelo link de "Esqueci a senha": o Supabase cria uma sessão temporária
// e aqui a pessoa define a senha.
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabase/client';
import EntradaMoldura, { BotaoOlho, CampoEntrada, TopoCartao } from '@/components/homelab/EntradaMoldura';

export default function ResetPasswordPage() {
  const router = useRouter();
  const [senha, setSenha] = useState('');
  const [repita, setRepita] = useState('');
  const [ver1, setVer1] = useState(false);
  const [ver2, setVer2] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState('');
  const [pronta, setPronta] = useState(false);
  const [feito, setFeito] = useState(false);

  useEffect(() => {
    const { data: ouvinte } = supabase.auth.onAuthStateChange((evento) => {
      if (evento === 'PASSWORD_RECOVERY' || evento === 'SIGNED_IN') setPronta(true);
    });
    supabase.auth.getSession().then(({ data }) => { if (data.session) setPronta(true); });
    return () => ouvinte.subscription.unsubscribe();
  }, []);

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    if (senha.length < 8) { setErro('Use pelo menos 8 caracteres.'); return; }
    if (senha !== repita) { setErro('As duas senhas não são iguais.'); return; }
    setErro(''); setCarregando(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: senha });
      if (error) { setErro('Não foi possível salvar. O link pode ter expirado: peça um novo em "Esqueci a senha".'); return; }
      setFeito(true);
      setTimeout(() => { router.push('/homelab'); router.refresh(); }, 1800);
    } catch {
      setErro('Algo deu errado. Tente de novo.');
    } finally {
      setCarregando(false);
    }
  }

  const naoConfere = repita.length > 0 && senha !== repita;

  return (
    <EntradaMoldura>
      <TopoCartao rotulo="Convite" titulo="Crie sua senha" />
      {feito ? (
        <div className="flex items-center gap-3 rounded-[12px] bg-hl-ok-container p-4" role="status">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-hl-ok shadow-sm">
            <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
          </span>
          <p className="text-sm font-medium text-hl-ok">Senha criada. Abrindo seus projetos…</p>
        </div>
      ) : !pronta ? (
        <div className="space-y-4 text-sm text-hl-on-surface-variant">
          <p>Abra esta página pelo link que chegou no seu e-mail (convite ou &quot;Esqueci a senha&quot;).</p>
          <Link href="/login" className="inline-flex min-h-[44px] items-center font-semibold text-hl-primary hover:underline">Voltar para a entrada</Link>
        </div>
      ) : (
        <form onSubmit={salvar} className="flex flex-col gap-4" noValidate>
          <CampoEntrada id="nova" rotulo="Nova senha" icone="key" type={ver1 ? 'text' : 'password'} autoComplete="new-password" placeholder="••••••••"
            value={senha} onChange={(e) => setSenha(e.target.value)} acao={<BotaoOlho ver={ver1} alternar={() => setVer1(!ver1)} />} />
          <CampoEntrada id="repita" rotulo="Repita a senha" icone="key" type={ver2 ? 'text' : 'password'} autoComplete="new-password" placeholder="••••••••"
            value={repita} onChange={(e) => setRepita(e.target.value)} erro={naoConfere} acao={<BotaoOlho ver={ver2} alternar={() => setVer2(!ver2)} />} />
          <p className={`-mt-1 text-xs ${senha.length >= 8 ? 'text-hl-ok' : 'text-hl-on-surface-variant'}`}>Pelo menos 8 caracteres</p>
          {erro && (
            <p className="flex items-start gap-2 rounded-[12px] bg-hl-erro-container px-3 py-2.5 text-sm text-hl-erro" role="alert">
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">error</span>{erro}
            </p>
          )}
          <button type="submit" disabled={carregando}
            className="mt-1 flex min-h-[44px] w-full items-center justify-center rounded-full bg-hl-primary px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-hl-primary-hover active:scale-[0.99] disabled:opacity-60">
            {carregando ? 'Salvando…' : 'Salvar e entrar'}
          </button>
        </form>
      )}
    </EntradaMoldura>
  );
}
