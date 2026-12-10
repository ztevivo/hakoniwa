'use client';

// Entrada do Homelab, a partir das telas do Google Stitch (01 entrada desktop, 02 celular, 03 erro, 04 link enviado).
// Sem cadastro aberto: o dono entra com a conta dele; clientes entram pelo convite que recebem por e-mail.
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase/client';
import EntradaMoldura, { BotaoOlho, CampoEntrada, TopoCartao } from '@/components/homelab/EntradaMoldura';

const MENSAGENS: Record<string, string> = {
  'Invalid login credentials': 'E-mail ou senha não conferem.',
  'Email not confirmed': 'Este e-mail ainda não foi confirmado. Abra o convite que chegou por e-mail.',
};

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [ver, setVer] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState('');
  const [erroSenha, setErroSenha] = useState(false);
  const [enviado, setEnviado] = useState(false);

  async function entrar(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || !senha) { setErro('Preencha e-mail e senha.'); setErroSenha(!senha); return; }
    setErro(''); setErroSenha(false); setCarregando(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: senha });
      if (error) {
        setErro(MENSAGENS[error.message] || error.message);
        setErroSenha(error.message === 'Invalid login credentials');
        return;
      }
      router.push('/homelab');
      router.refresh();
    } catch {
      setErro('Não foi possível entrar agora. Tente de novo.');
    } finally {
      setCarregando(false);
    }
  }

  async function esqueci() {
    if (!email.trim()) { setErro('Escreva seu e-mail acima e toque de novo em "Esqueci a senha".'); return; }
    setErro(''); setErroSenha(false);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/reset-password` });
    if (error) setErro(error.message); else setEnviado(true);
  }

  if (enviado) {
    return (
      <EntradaMoldura>
        <div className="mt-2 flex flex-col items-start rounded-[12px] bg-hl-primary-container p-6">
          <span className="mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-white/80 text-hl-primary shadow-sm">
            <span className="material-symbols-outlined text-[24px]">mark_email_read</span>
          </span>
          <h1 className="mb-2 font-hl-serif text-xl font-semibold text-hl-on-primary-container">Link enviado</h1>
          <p className="text-sm leading-relaxed text-hl-on-surface">
            Mandamos um link para <b className="font-semibold text-hl-on-primary-container">{email.trim()}</b> criar uma senha nova.
          </p>
        </div>
        <div className="mt-6 flex justify-center">
          <button type="button" onClick={() => setEnviado(false)}
            className="inline-flex min-h-[44px] items-center justify-center rounded-[12px] px-4 text-sm font-semibold text-hl-primary transition-all hover:bg-hl-primary-container/50 active:scale-[0.98]">
            Voltar para a entrada
          </button>
        </div>
      </EntradaMoldura>
    );
  }

  return (
    <EntradaMoldura rodape="Acesso por convite. Se você é cliente, use o link que chegou no seu e-mail para criar a senha.">
      <TopoCartao rotulo="Entrada" titulo="Bem-vindo de volta" sub="Entre para abrir seus projetos." />
      <form onSubmit={entrar} className="flex flex-col gap-4" noValidate>
        <CampoEntrada id="email" rotulo="E-mail" icone="mail" type="email" autoComplete="email" placeholder="voce@email.com"
          value={email} onChange={(e) => setEmail(e.target.value)} />
        <CampoEntrada id="senha" rotulo="Senha" icone="key" type={ver ? 'text' : 'password'} autoComplete="current-password" placeholder="••••••••"
          value={senha} onChange={(e) => { setSenha(e.target.value); setErroSenha(false); }} erro={erroSenha}
          acao={<BotaoOlho ver={ver} alternar={() => setVer(!ver)} />} />
        <div className="-mt-1 flex justify-end">
          <button type="button" onClick={esqueci} className="inline-flex min-h-[44px] items-center text-xs font-semibold text-hl-primary hover:text-hl-primary-hover hover:underline">
            Esqueci a senha
          </button>
        </div>
        {erro && (
          <p className="flex items-start gap-2 rounded-[12px] bg-hl-erro-container px-3 py-2.5 text-sm text-hl-erro" role="alert">
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">error</span>{erro}
          </p>
        )}
        <button type="submit" disabled={carregando}
          className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-hl-primary px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-hl-primary-hover active:scale-[0.99] disabled:opacity-60">
          <span>{carregando ? 'Entrando…' : 'Entrar'}</span>
          {!carregando && <span aria-hidden="true">→</span>}
        </button>
      </form>
    </EntradaMoldura>
  );
}
