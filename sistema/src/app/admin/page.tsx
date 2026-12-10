'use client';

// Painel de administração do Homelab (03/12/2026, no molde do painel do Money): visão geral com números do dia e
// gráficos, controle das APIs (uso por dia e por mês, erros), avisos (e-mail Brevo + Telegram), acesso de clientes
// aos projetos e sistema (rotinas, saúde, erros de tela). Só o dono (admin) entra.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Header } from '@/components/layout';
import { supabase } from '@/lib/supabase/client';
import { listarProjetos } from '@/lib/supabase/homelab';
import type { Projeto } from '@/types/homelab';
import { jakartaHl, literata } from '@/components/homelab/fontes';
import { BarrasPorDia, TabelaUsoMensal, diasAte, type Serie } from '@/components/admin/Graficos';

type Fonte = { id: string; nome: string; tipo_dado: string; ativa: boolean; sucessos_hoje: number; erros_hoje: number; total_sucessos: number; total_erros: number; atualizado_em: string };
type Rotina = { nome: string; agenda: string; ativa: boolean; ultima_em: string | null; ultima_status: string | null; ultima_msg: string | null; falhas_24h: number };
type Saude = { banco_bytes: number; arquivos_bytes: number; arquivos: number; projetos: number; itens: number; precos: number; erros_7d: number; app_url: string | null };
type Erro = { id: string; origem: string | null; mensagem: string | null; rota: string | null; created_at: string };
type Chamada = { id: string; funcao_chave: string | null; provedor: string | null; status: number | null; sucesso: boolean; mensagem: string | null; created_at: string };
type Painel = {
  inicio: string;
  uso: { data: string; nome: string; tipo: string; sucessos: number; erros: number }[];
  uso_mensal: { data: string; nome: string; sucessos: number; erros: number }[];
  rodadas: { data: string; total: number; gravou: number; sem_gravar: number; erro: number; precos: number; mantidos: number }[];
  envios: { data: string; email_ok: number; email_erro: number; tg_ok: number; tg_erro: number; pendentes: number }[];
  erros_app: { data: string; total: number }[];
  ultimos_envios: { created_at: string; type: string; titulo: string | null; status: string; erro: string | null; telegram_status: string | null; telegram_erro: string | null; sent_at: string | null }[];
  fila_pendente: number;
};
type Canais = { configurado: boolean; usuario: string | null; email: boolean; webhook: boolean };
type Tg = { chat_id: number | null; nome_telegram: string | null; ativo: boolean; codigo: string | null; codigo_expira: string | null };
type Perfil = { id: string; email: string | null; display_name: string | null; role: string; created_at: string };
type Membro = { projeto_id: string; user_id: string; papel: 'leitor' | 'editor'; criado_em: string };

const NOMES: Record<string, string> = { tavily: 'Tavily (busca)', serpapi: 'SerpApi (Google Shopping)', gemini: 'Gemini (IA)', brevo: 'Brevo (e-mail)', telegram: 'Telegram' };
const CORES: Record<string, string> = { serpapi: '#2c4a8a', tavily: '#c8553d', gemini: '#dfb15b', brevo: '#2f7d4f', telegram: '#4a90c2' };
const ROTINAS: Record<string, string> = {
  'homelab-coleta-precos': 'Coleta de preços dos itens (a cada 15 min)',
  'homelab-enviar-avisos': 'Envio dos avisos por e-mail e Telegram (a cada 5 min)',
  'homelab-vigia-coleta': 'Vigia da coleta: avisa se algum item ficar mais de 24 h atrasado (de hora em hora)',
  'zerar-contadores-api': 'Zera os contadores diários das APIs (03h)',
  'limpar-execucoes-cron': 'Limpa o histórico das rotinas com mais de 3 dias (04h)',
};
const SITUACAO: Record<string, { txt: string; cor: string }> = {
  sent: { txt: 'enviado', cor: 'text-hl-ok' }, failed: { txt: 'falhou', cor: 'text-hl-erro' }, pending: { txt: 'na fila', cor: 'text-hl-atencao' },
  sem_config: { txt: 'sem chave', cor: 'text-hl-atencao' }, sem_vinculo: { txt: 'sem chat ligado', cor: 'text-hl-on-surface-variant' },
  desligado: { txt: 'desligado', cor: 'text-hl-on-surface-variant' },
};
const ABAS = [
  { id: 'geral', icone: 'space_dashboard', nome: 'Visão geral' },
  { id: 'api', icone: 'api', nome: 'Controle de API' },
  { id: 'avisos', icone: 'notifications', nome: 'Avisos' },
  { id: 'acessos', icone: 'group', nome: 'Clientes e acessos' },
  { id: 'sistema', icone: 'monitor_heart', nome: 'Sistema' },
] as const;
type Aba = typeof ABAS[number]['id'];

const mb = (b: number) => `${(b / 1024 / 1024).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} MB`;
const quando = (iso: string | null) => (iso ? new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—');
const hojeBR = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' });

async function token() {
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token || '';
}

function Cartao({ titulo, icone, children, acao }: { titulo: string; icone: string; children: React.ReactNode; acao?: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-hl-outline-variant bg-hl-card p-5 shadow-[0_10px_30px_-18px_rgba(20,37,77,0.35)]">
      <div className="flex items-center gap-2">
        <span className="material-symbols-outlined text-hl-primary">{icone}</span>
        <h2 className="flex-1 font-hl-serif text-lg font-bold text-hl-on-surface">{titulo}</h2>
        {acao}
      </div>
      {children}
    </section>
  );
}

function Kpi({ rotulo, valor, sub, tom = 'normal', onClick }: { rotulo: string; valor: React.ReactNode; sub?: React.ReactNode; tom?: 'normal' | 'ruim' | 'bom'; onClick?: () => void }) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag type={onClick ? 'button' : undefined} onClick={onClick}
      className="rounded-2xl border border-hl-outline-variant bg-hl-card p-4 text-left shadow-[0_10px_30px_-18px_rgba(20,37,77,0.35)]">
      <p className="text-xs font-semibold uppercase tracking-[0.06em] text-hl-on-surface-variant">{rotulo}</p>
      <p className={`mt-1 font-hl-serif text-3xl font-bold ${tom === 'ruim' ? 'text-hl-erro' : tom === 'bom' ? 'text-hl-ok' : 'text-hl-on-primary-container'}`}>{valor}</p>
      {sub && <p className="mt-0.5 text-xs text-hl-on-surface-variant">{sub}</p>}
    </Tag>
  );
}

function Chave({ ligado, onChange, rotulo }: { ligado: boolean; onChange: (v: boolean) => void; rotulo: string }) {
  return (
    <button type="button" role="switch" aria-checked={ligado} aria-label={rotulo} onClick={() => onChange(!ligado)}
      className={`flex h-6 w-12 shrink-0 items-center rounded-full p-0.5 transition-colors ${ligado ? 'justify-end bg-hl-primary' : 'justify-start bg-hl-outline-variant'}`}>
      <span className="h-5 w-5 rounded-full bg-white shadow-sm" />
    </button>
  );
}

function Selo({ ok, sim, nao }: { ok: boolean; sim: string; nao: string }) {
  return <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${ok ? 'bg-hl-ok-container text-hl-ok' : 'bg-hl-atencao-container text-hl-atencao'}`}>{ok ? sim : nao}</span>;
}

export default function AdminPage() {
  const router = useRouter();
  const [aba, setAba] = useState<Aba>('geral');
  const [dias, setDias] = useState(30);
  const [permitido, setPermitido] = useState<boolean | null>(null);
  const [fontes, setFontes] = useState<Fonte[]>([]);
  const [rotinas, setRotinas] = useState<Rotina[]>([]);
  const [saude, setSaude] = useState<Saude | null>(null);
  const [erros, setErros] = useState<Erro[]>([]);
  const [chamadas, setChamadas] = useState<Chamada[]>([]);
  const [chaves, setChaves] = useState<Record<string, boolean> | null>(null);
  const [painel, setPainel] = useState<Painel | null>(null);
  const [canais, setCanais] = useState<Canais | null>(null);
  const [tg, setTg] = useState<Tg | null>(null);
  const [pref, setPref] = useState<{ email: boolean; telegram: boolean }>({ email: true, telegram: true });
  const [aviso, setAviso] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  // acessos
  const [projetos, setProjetos] = useState<Projeto[]>([]);
  const [perfis, setPerfis] = useState<Perfil[]>([]);
  const [membros, setMembros] = useState<Membro[]>([]);
  const [novo, setNovo] = useState({ email: '', projeto_id: '', papel: 'leitor' });

  const carregar = useCallback(async () => {
    const { data: adm } = await supabase.rpc('is_admin');
    if (adm !== true) { setPermitido(false); return; }
    setPermitido(true);
    const { data: u } = await supabase.auth.getUser();
    const [f, r, s, e, c, p, t, pr] = await Promise.all([
      supabase.from('api_fontes').select('*').order('tipo_dado').order('nome'),
      supabase.rpc('admin_rotinas'),
      supabase.rpc('admin_saude'),
      supabase.from('app_erros').select('id, origem, mensagem, rota, created_at').order('created_at', { ascending: false }).limit(20),
      supabase.from('ia_chamadas_log').select('id, funcao_chave, provedor, status, sucesso, mensagem, created_at').order('created_at', { ascending: false }).limit(20),
      supabase.rpc('admin_painel', { p_dias: dias }),
      supabase.from('notif_telegram').select('chat_id, nome_telegram, ativo, codigo, codigo_expira').maybeSingle(),
      supabase.from('notif_preferencias').select('email, telegram').eq('user_id', u.user?.id || '').maybeSingle(),
    ]);
    const falha = f.error || r.error || s.error || p.error;
    setAviso(falha ? falha.message : null);
    setFontes((f.data || []) as Fonte[]);
    setRotinas((r.data || []) as Rotina[]);
    setSaude((s.data || null) as Saude | null);
    setErros((e.data || []) as Erro[]);
    setChamadas((c.data || []) as Chamada[]);
    setPainel((p.data || null) as Painel | null);
    setTg((t.data || null) as Tg | null);
    if (pr.data) setPref(pr.data as { email: boolean; telegram: boolean });
    const tk = await token();
    const [rc, rk] = await Promise.all([
      fetch('/api/notificacoes/telegram/configurar'),
      fetch('/api/admin/chaves', { headers: { Authorization: `Bearer ${tk}` } }),
    ]);
    if (rc.ok) setCanais(await rc.json());
    if (rk.ok) setChaves((await rk.json()).chaves);
  }, [dias]);
  useEffect(() => { carregar(); }, [carregar]);

  const carregarAcessos = useCallback(async () => {
    const tk = await token();
    const [lp, ra] = await Promise.all([listarProjetos(), fetch('/api/admin/acessos', { headers: { Authorization: `Bearer ${tk}` } })]);
    const { data: u } = await supabase.auth.getUser();
    setProjetos(lp.filter((x) => x.user_id === u.user?.id));
    if (ra.ok) { const j = await ra.json(); setPerfis(j.perfis); setMembros(j.membros); }
  }, []);
  useEffect(() => { if (aba === 'acessos' && permitido) carregarAcessos(); }, [aba, permitido, carregarAcessos]);

  const eixo = useMemo(() => (painel ? diasAte(painel.inicio) : []), [painel]);
  const porDia = useCallback(<T extends { data: string }>(lista: T[], campo: (x: T) => number) => eixo.map((d) => lista.filter((x) => x.data === d).reduce((t, x) => t + campo(x), 0)), [eixo]);

  const nomesUso = useMemo(() => Array.from(new Set((painel?.uso || []).map((u) => u.nome))).sort(), [painel]);
  const seriesUso: Serie[] = nomesUso.map((n) => ({ nome: NOMES[n] || n, cor: CORES[n] || '#5b6876', valores: porDia((painel?.uso || []).filter((u) => u.nome === n), (u) => u.sucessos + u.erros) }));
  const seriesOkErro = (filtro?: string): Serie[] => {
    const l = (painel?.uso || []).filter((u) => !filtro || u.nome === filtro);
    return [
      { nome: 'Sucesso', cor: '#2c4a8a', valores: porDia(l, (u) => u.sucessos) },
      { nome: 'Erro', cor: '#b3261e', valores: porDia(l, (u) => u.erros) },
    ];
  };
  const seriesRodadas: Serie[] = [
    { nome: 'Gravou preço', cor: '#2f7d4f', valores: porDia(painel?.rodadas || [], (x) => x.gravou) },
    { nome: 'Sem gravar', cor: '#dfb15b', valores: porDia(painel?.rodadas || [], (x) => x.sem_gravar) },
    { nome: 'Erro', cor: '#b3261e', valores: porDia(painel?.rodadas || [], (x) => x.erro) },
  ];
  const seriesPrecos: Serie[] = [
    { nome: 'Preços gravados', cor: '#2c4a8a', valores: porDia(painel?.rodadas || [], (x) => x.precos) },
    { nome: 'Mantidos (igual)', cor: '#bbbaaf', valores: porDia(painel?.rodadas || [], (x) => x.mantidos) },
  ];
  const seriesEnvios: Serie[] = [
    { nome: 'E-mail enviado', cor: '#2f7d4f', valores: porDia(painel?.envios || [], (x) => x.email_ok) },
    { nome: 'Telegram enviado', cor: '#4a90c2', valores: porDia(painel?.envios || [], (x) => x.tg_ok) },
    { nome: 'Falhas', cor: '#b3261e', valores: porDia(painel?.envios || [], (x) => x.email_erro + x.tg_erro) },
  ];

  const hoje = hojeBR();
  const usoHoje = (painel?.uso || []).filter((u) => u.data === hoje);
  const chamadasHoje = usoHoje.filter((u) => u.tipo !== 'notificacoes').reduce((t, u) => t + u.sucessos + u.erros, 0);
  const errosHoje = usoHoje.reduce((t, u) => t + u.erros, 0);
  const rodHoje = (painel?.rodadas || []).find((r) => r.data === hoje);
  const envHoje = (painel?.envios || []).find((r) => r.data === hoje);
  const serpMes = (painel?.uso_mensal || []).filter((u) => u.nome === 'serpapi' && u.data.slice(0, 7) === hoje.slice(0, 7)).reduce((t, u) => t + u.sucessos + u.erros, 0);

  async function ligarFonte(f: Fonte, ativa: boolean) {
    const { error } = await supabase.from('api_fontes').update({ ativa }).eq('id', f.id);
    if (error) setAviso(error.message); else setFontes((l) => l.map((x) => (x.id === f.id ? { ...x, ativa } : x)));
  }
  async function ligarRotina(r: Rotina, ativa: boolean) {
    const { error } = await supabase.rpc('admin_rotina_ativar', { p_nome: r.nome, p_ativa: ativa });
    if (error) setAviso(error.message); else setRotinas((l) => l.map((x) => (x.nome === r.nome ? { ...x, ativa } : x)));
  }
  async function limparErros() {
    if (!confirm('Apagar o registro de erros de tela?')) return;
    const { error } = await supabase.from('app_erros').delete().gte('created_at', '1900-01-01');
    if (error) setAviso(error.message); else setErros([]);
  }
  async function enviarAgora(teste = false) {
    setOcupado(true); setOk(null); setAviso(null);
    const r = await fetch('/api/notificacoes/processar', { method: 'POST', headers: { Authorization: `Bearer ${await token()}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ teste }) });
    const j = await r.json().catch(() => ({}));
    setOcupado(false);
    if (!r.ok) setAviso('Não consegui processar a fila.');
    else setOk(j.motivo ? j.motivo : `${j.processados ?? 0} aviso(s) processado(s), ${j.enviados ?? 0} envio(s) feitos.`);
    carregar();
  }
  async function configurarBot() {
    setOcupado(true);
    const r = await fetch('/api/notificacoes/telegram/configurar', { method: 'POST', headers: { Authorization: `Bearer ${await token()}` } });
    const j = await r.json().catch(() => ({}));
    setOcupado(false);
    if (j.ok) setOk('Bot ligado a este site. Agora gere o código e mande ao bot.'); else setAviso(j.motivo || 'O Telegram recusou.');
  }
  async function gerarCodigo() {
    const { data, error } = await supabase.rpc('notif_telegram_codigo');
    if (error) { setAviso(error.message); return; }
    setTg((t) => ({ chat_id: t?.chat_id ?? null, nome_telegram: t?.nome_telegram ?? null, ativo: t?.ativo ?? false, codigo: data as string, codigo_expira: new Date(Date.now() + 15 * 60000).toISOString() }));
  }
  async function pausarTelegram(ativo: boolean) {
    const { error } = await supabase.rpc('notif_telegram_ativar', { p_ativo: ativo });
    if (error) setAviso(error.message); else setTg((t) => (t ? { ...t, ativo: ativo && !!t.chat_id } : t));
  }
  async function salvarPref(p: { email: boolean; telegram: boolean }) {
    setPref(p);
    const { data: u } = await supabase.auth.getUser();
    const { error } = await supabase.from('notif_preferencias').upsert({ user_id: u.user?.id, ...p, updated_at: new Date().toISOString() });
    if (error) setAviso(error.message);
  }
  async function darAcesso(e: React.FormEvent) {
    e.preventDefault();
    setOcupado(true); setAviso(null); setOk(null);
    const r = await fetch('/api/admin/acessos', { method: 'POST', headers: { Authorization: `Bearer ${await token()}`, 'Content-Type': 'application/json' }, body: JSON.stringify(novo) });
    const j = await r.json().catch(() => ({}));
    setOcupado(false);
    if (!j.ok) { setAviso(j.motivo || 'Não consegui dar o acesso.'); return; }
    setOk(j.convidado ? `Conta criada para ${novo.email}: chegou um convite por e-mail para definir a senha.` : `Acesso dado a ${novo.email}.`);
    setNovo({ email: '', projeto_id: novo.projeto_id, papel: 'leitor' });
    carregarAcessos();
  }
  async function tirarAcesso(m: Membro) {
    const pessoa = perfis.find((p) => p.id === m.user_id)?.email || 'esta conta';
    if (!confirm(`Tirar o acesso de ${pessoa} a este projeto? A conta continua existindo.`)) return;
    const r = await fetch('/api/admin/acessos', { method: 'DELETE', headers: { Authorization: `Bearer ${await token()}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ user_id: m.user_id, projeto_id: m.projeto_id }) });
    if (!r.ok) setAviso('Não consegui tirar o acesso.'); else carregarAcessos();
  }

  if (permitido === false) {
    return (
      <>
        <Header showBack />
        <main className="mx-auto flex max-w-[600px] flex-col items-center gap-3 px-4 py-16 text-center">
          <span className="material-symbols-outlined text-4xl text-hl-on-surface-variant">lock</span>
          <p className="font-hl-serif text-xl font-bold">Área só do administrador</p>
          <button type="button" onClick={() => router.replace('/homelab')} className="rounded-full bg-hl-primary px-5 py-2 text-sm font-semibold text-white">Voltar aos projetos</button>
        </main>
      </>
    );
  }

  return (
    <div className={`hl-washi min-h-screen font-hl-sans text-hl-on-surface ${literata.variable} ${jakartaHl.variable}`}>
      <Header showBack />
      <main className="mx-auto flex w-full max-w-[1150px] flex-col gap-5 px-4 pb-24 pt-2">
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex-1">
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-hl-shu">箱庭 · administração</p>
            <h1 className="font-hl-serif text-3xl font-bold text-hl-on-primary-container">Painel do Homelab</h1>
            <p className="text-sm text-hl-on-surface-variant">APIs, coleta de preços, avisos, clientes e saúde do sistema.</p>
          </div>
          <label className="flex items-center gap-2 text-sm text-hl-on-surface-variant">Período
            <select value={dias} onChange={(e) => setDias(Number(e.target.value))} className="rounded-full border border-hl-outline-variant bg-hl-card px-3 py-1.5 text-sm">
              <option value={7}>7 dias</option><option value={14}>14 dias</option><option value={30}>30 dias</option><option value={90}>90 dias</option>
            </select>
          </label>
        </div>

        <nav className="hide-scrollbar flex gap-1 overflow-x-auto rounded-full border border-hl-outline-variant bg-hl-card p-1" aria-label="Seções">
          {ABAS.map((a) => (
            <button key={a.id} type="button" onClick={() => setAba(a.id)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-semibold ${aba === a.id ? 'bg-hl-primary text-white' : 'text-hl-on-surface-variant hover:bg-hl-surface-low'}`}>
              <span className="material-symbols-outlined text-[18px]">{a.icone}</span>{a.nome}
            </button>
          ))}
        </nav>

        {aviso && <p className="rounded-xl bg-hl-erro-container px-4 py-3 text-sm text-hl-erro">{aviso}</p>}
        {ok && <p className="rounded-xl bg-hl-ok-container px-4 py-3 text-sm text-hl-ok">{ok}</p>}
        {permitido === null && <p className="text-sm text-hl-on-surface-variant">Carregando…</p>}

        {aba === 'geral' && painel && (
          <>
            <section className="grid grid-cols-2 gap-3 lg:grid-cols-5">
              <Kpi rotulo="Chamadas de API hoje" valor={chamadasHoje} sub={`SerpApi no mês: ${serpMes} de 250`} onClick={() => setAba('api')} />
              <Kpi rotulo="Erros hoje" valor={errosHoje} tom={errosHoje ? 'ruim' : 'bom'} sub="APIs e envios" onClick={() => setAba('api')} />
              <Kpi rotulo="Rodadas da coleta hoje" valor={rodHoje?.total ?? 0} sub={`${rodHoje?.precos ?? 0} preço(s) gravado(s) · ${rodHoje?.mantidos ?? 0} mantido(s)`} />
              <Kpi rotulo="Avisos enviados hoje" valor={(envHoje?.email_ok ?? 0) + (envHoje?.tg_ok ?? 0)} sub={`${painel.fila_pendente} na fila`} tom={painel.fila_pendente ? 'ruim' : 'normal'} onClick={() => setAba('avisos')} />
              <Kpi rotulo="Banco de dados" valor={saude ? mb(saude.banco_bytes) : '—'} sub="de 500 MB do plano grátis" onClick={() => setAba('sistema')} />
            </section>
            <div className="grid gap-5 lg:grid-cols-2">
              <Cartao titulo="Chamadas de API por dia" icone="bar_chart"><BarrasPorDia dias={eixo} series={seriesUso} vazio="Nenhuma chamada no período." /></Cartao>
              <Cartao titulo="Sucesso e erro por dia" icone="rule"><BarrasPorDia dias={eixo} series={seriesOkErro()} /></Cartao>
              <Cartao titulo="Rodadas da coleta por dia" icone="autorenew"><BarrasPorDia dias={eixo} series={seriesRodadas} vazio="A coleta não rodou no período." /></Cartao>
              <Cartao titulo="Preços: gravados × mantidos" icone="price_change"><BarrasPorDia dias={eixo} series={seriesPrecos} vazio="Nenhum preço coletado no período." /></Cartao>
            </div>
          </>
        )}

        {aba === 'api' && (
          <>
            <Cartao titulo="Fontes de dados" icone="api">
              <p className="text-sm text-hl-on-surface-variant">Desligar uma fonte faz o sistema parar de usá-la. As chaves ficam nas variáveis da Vercel e nunca aparecem aqui.</p>
              <div className="grid gap-3 md:grid-cols-2">
                {fontes.map((f) => {
                  const temChave = f.nome === 'brevo' ? canais?.email : f.nome === 'telegram' ? canais?.configurado : chaves?.[f.nome];
                  return (
                    <div key={f.id} className="flex flex-col gap-2 rounded-xl border border-hl-outline-variant bg-hl-pagina p-3.5">
                      <div className="flex items-center gap-2">
                        <span className="h-3 w-3 rounded-full" style={{ background: CORES[f.nome] || '#5b6876' }} />
                        <p className="flex-1 font-semibold">{NOMES[f.nome] || f.nome}</p>
                        {temChave !== undefined && <Selo ok={!!temChave} sim="chave ok" nao="sem chave" />}
                        <Chave ligado={f.ativa} onChange={(v) => ligarFonte(f, v)} rotulo={`Fonte ${f.nome}`} />
                      </div>
                      <p className="text-xs text-hl-on-surface-variant">{f.tipo_dado === 'notificacoes' ? 'Envio de avisos' : 'Coleta de preços'}</p>
                      <div className="grid grid-cols-4 gap-2 text-center">
                        <div><p className="font-mono text-lg font-bold">{f.sucessos_hoje}</p><p className="text-[10px] uppercase text-hl-on-surface-variant">ok hoje</p></div>
                        <div><p className={`font-mono text-lg font-bold ${f.erros_hoje ? 'text-hl-erro' : ''}`}>{f.erros_hoje}</p><p className="text-[10px] uppercase text-hl-on-surface-variant">erros hoje</p></div>
                        <div><p className="font-mono text-lg font-bold">{f.total_sucessos.toLocaleString('pt-BR')}</p><p className="text-[10px] uppercase text-hl-on-surface-variant">ok total</p></div>
                        <div><p className={`font-mono text-lg font-bold ${f.total_erros ? 'text-hl-erro' : ''}`}>{f.total_erros.toLocaleString('pt-BR')}</p><p className="text-[10px] uppercase text-hl-on-surface-variant">erros total</p></div>
                      </div>
                      {painel && <BarrasPorDia dias={eixo} series={seriesOkErro(f.nome)} altura={110} vazio="Sem uso no período." />}
                    </div>
                  );
                })}
              </div>
            </Cartao>
            <Cartao titulo="Uso por mês" icone="calendar_month">
              <TabelaUsoMensal historico={painel?.uso_mensal || []} nomes={NOMES} />
              <p className="text-xs text-hl-on-surface-variant">SerpApi grátis: 250 buscas por mês. Tavily grátis: 1.000 créditos por mês.</p>
            </Cartao>
            <Cartao titulo="Últimas chamadas de API e IA" icone="history">
              {chamadas.length === 0 ? <p className="text-sm text-hl-on-surface-variant">Nenhuma chamada ainda.</p> : (
                <ul className="flex flex-col divide-y divide-hl-outline-variant text-sm">
                  {chamadas.map((c) => (
                    <li key={c.id} className="flex gap-3 py-2">
                      <span className={`w-10 shrink-0 font-mono font-bold ${c.sucesso ? 'text-hl-ok' : 'text-hl-erro'}`}>{c.status ?? '—'}</span>
                      <span className="min-w-0 flex-1 truncate">{NOMES[c.provedor || ''] || c.provedor} · {c.funcao_chave}{c.mensagem ? ` · ${c.mensagem}` : ''}</span>
                      <span className="shrink-0 text-xs text-hl-on-surface-variant">{quando(c.created_at)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Cartao>
          </>
        )}

        {aba === 'avisos' && (
          <>
            <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <Kpi rotulo="E-mail (Brevo)" valor={canais?.email ? 'Ligado' : 'Sem chave'} tom={canais?.email ? 'bom' : 'ruim'} sub={canais?.email ? 'BREVO_API_KEY e remetente ok' : 'Falta BREVO_API_KEY / BREVO_SENDER_EMAIL na Vercel'} />
              <Kpi rotulo="Bot do Telegram" valor={canais?.configurado ? `@${canais.usuario}` : 'Sem chave'} tom={canais?.configurado ? 'bom' : 'ruim'} sub={canais?.configurado ? (canais.webhook ? 'pronto para ligar o chat' : 'falta TELEGRAM_WEBHOOK_SECRET') : 'Falta TELEGRAM_BOT_TOKEN na Vercel'} />
              <Kpi rotulo="Seu chat" valor={tg?.chat_id ? (tg.ativo ? 'Ligado' : 'Pausado') : 'Não ligado'} tom={tg?.chat_id && tg.ativo ? 'bom' : 'normal'} sub={tg?.nome_telegram || 'gere o código abaixo'} />
              <Kpi rotulo="Na fila" valor={painel?.fila_pendente ?? 0} tom={painel?.fila_pendente ? 'ruim' : 'normal'} sub="enviados a cada 5 min" />
            </section>
            <div className="grid gap-5 lg:grid-cols-2">
              <Cartao titulo="Por onde receber" icone="tune">
                <p className="text-sm text-hl-on-surface-variant">Todo aviso aparece no sino. Além dele:</p>
                <div className="flex items-center gap-3"><span className="material-symbols-outlined text-hl-primary">mail</span><p className="flex-1 text-sm font-semibold">E-mail (Brevo)</p><Chave ligado={pref.email} onChange={(v) => salvarPref({ ...pref, email: v })} rotulo="Receber por e-mail" /></div>
                <div className="flex items-center gap-3"><span className="material-symbols-outlined text-hl-primary">send</span><p className="flex-1 text-sm font-semibold">Telegram</p><Chave ligado={pref.telegram} onChange={(v) => salvarPref({ ...pref, telegram: v })} rotulo="Receber pelo Telegram" /></div>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button type="button" disabled={ocupado} onClick={() => enviarAgora(true)} className="rounded-full bg-hl-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Enviar aviso de teste</button>
                  <button type="button" disabled={ocupado} onClick={() => enviarAgora(false)} className="rounded-full border border-hl-outline-variant px-4 py-2 text-sm font-semibold disabled:opacity-50">Enviar a fila agora</button>
                </div>
              </Cartao>
              <Cartao titulo="Ligar o Telegram" icone="send">
                {!canais?.configurado ? (
                  <p className="text-sm text-hl-on-surface-variant">Coloque <b>TELEGRAM_BOT_TOKEN</b> e <b>TELEGRAM_WEBHOOK_SECRET</b> nas variáveis do projeto na Vercel e publique de novo. Use um bot só do Homelab (criado no @BotFather), para não tirar o bot do Money.</p>
                ) : (
                  <>
                    <ol className="list-decimal space-y-1 pl-5 text-sm text-hl-on-surface-variant">
                      <li>Ligue o bot a este site (só precisa uma vez).</li>
                      <li>Gere o código e toque no link: o Telegram abre o bot com o código.</li>
                    </ol>
                    <div className="flex flex-wrap gap-2">
                      <button type="button" disabled={ocupado} onClick={configurarBot} className="rounded-full border border-hl-outline-variant px-4 py-2 text-sm font-semibold disabled:opacity-50">1. Ligar o bot a este site</button>
                      <button type="button" onClick={gerarCodigo} className="rounded-full bg-hl-primary px-4 py-2 text-sm font-semibold text-white">2. Gerar código</button>
                      {tg?.chat_id && <button type="button" onClick={() => pausarTelegram(!tg.ativo)} className="rounded-full border border-hl-outline-variant px-4 py-2 text-sm font-semibold">{tg.ativo ? 'Pausar' : 'Voltar a receber'}</button>}
                    </div>
                    {tg?.codigo && tg.codigo_expira && new Date(tg.codigo_expira).getTime() > Date.now() && (
                      <p className="rounded-xl bg-hl-primary-container px-3 py-2 text-sm">
                        Código <b className="font-mono">{tg.codigo}</b> (vale 15 min) ·{' '}
                        <a className="font-semibold text-hl-primary underline" href={`https://t.me/${canais.usuario}?start=${tg.codigo}`} target="_blank" rel="noreferrer">abrir @{canais.usuario}</a>
                      </p>
                    )}
                  </>
                )}
              </Cartao>
            </div>
            <Cartao titulo="Envios por dia" icone="bar_chart"><BarrasPorDia dias={eixo} series={seriesEnvios} vazio="Nenhum envio no período." /></Cartao>
            <Cartao titulo="Últimos avisos" icone="notifications">
              {!painel?.ultimos_envios.length ? <p className="text-sm text-hl-on-surface-variant">Nenhum aviso ainda.</p> : (
                <ul className="flex flex-col divide-y divide-hl-outline-variant text-sm">
                  {painel.ultimos_envios.map((v, i) => {
                    const e = SITUACAO[v.status] || { txt: v.status, cor: '' };
                    const t = SITUACAO[v.telegram_status || 'pending'] || { txt: v.telegram_status || '—', cor: '' };
                    return (
                      <li key={i} className="flex flex-col gap-0.5 py-2">
                        <div className="flex gap-3"><span className="min-w-0 flex-1 truncate font-semibold">{v.titulo || v.type}</span><span className="shrink-0 text-xs text-hl-on-surface-variant">{quando(v.created_at)}</span></div>
                        <p className="text-xs">E-mail: <b className={e.cor}>{e.txt}</b> · Telegram: <b className={t.cor}>{v.status === 'pending' ? 'na fila' : t.txt}</b>
                          {(v.erro || v.telegram_erro) && <span className="text-hl-erro"> · {v.erro || v.telegram_erro}</span>}</p>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Cartao>
          </>
        )}

        {aba === 'acessos' && (
          <>
            <Cartao titulo="Dar acesso a um cliente" icone="person_add">
              <p className="text-sm text-hl-on-surface-variant">O cliente vê só os projetos que você compartilhar. <b>Leitor</b> só acompanha; <b>editor</b> também pode organizar (alterar itens, etapas, documentos). Se o e-mail ainda não tem conta, ela é criada como cliente e chega um convite para definir a senha. Não existe cadastro aberto: só entra quem você convidar.</p>
              <form onSubmit={darAcesso} className="grid gap-2 md:grid-cols-[1fr_1fr_auto_auto]">
                <input type="email" required placeholder="e-mail do cliente" value={novo.email} onChange={(e) => setNovo({ ...novo, email: e.target.value })} className="rounded-xl border border-hl-outline-variant bg-hl-card px-3 py-2 text-sm" />
                <select required value={novo.projeto_id} onChange={(e) => setNovo({ ...novo, projeto_id: e.target.value })} className="rounded-xl border border-hl-outline-variant bg-hl-card px-3 py-2 text-sm">
                  <option value="">Projeto…</option>
                  {projetos.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
                </select>
                <select value={novo.papel} onChange={(e) => setNovo({ ...novo, papel: e.target.value })} className="rounded-xl border border-hl-outline-variant bg-hl-card px-3 py-2 text-sm">
                  <option value="leitor">Leitor</option><option value="editor">Editor</option>
                </select>
                <button type="submit" disabled={ocupado} className="rounded-full bg-hl-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Dar acesso</button>
              </form>
            </Cartao>
            <Cartao titulo="Quem acessa cada projeto" icone="group">
              {projetos.map((p) => {
                const ms = membros.filter((m) => m.projeto_id === p.id);
                return (
                  <div key={p.id} className="rounded-xl border border-hl-outline-variant bg-hl-pagina p-3">
                    <p className="font-semibold">{p.nome}{p.cliente_nome ? <span className="font-normal text-hl-on-surface-variant"> · cliente {p.cliente_nome}</span> : null}</p>
                    {ms.length === 0 ? <p className="text-xs text-hl-on-surface-variant">Só você.</p> : (
                      <ul className="mt-1 flex flex-col gap-1 text-sm">
                        {ms.map((m) => {
                          const pf = perfis.find((x) => x.id === m.user_id);
                          return (
                            <li key={m.user_id} className="flex items-center gap-2">
                              <span className="material-symbols-outlined text-[18px] text-hl-on-surface-variant">person</span>
                              <span className="min-w-0 flex-1 truncate">{pf?.email || m.user_id}</span>
                              <span className="rounded-full bg-hl-primary-container px-2 py-0.5 text-[11px] font-bold text-hl-on-primary-container">{m.papel}</span>
                              <button type="button" onClick={() => tirarAcesso(m)} className="text-xs font-semibold text-hl-erro underline">tirar</button>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                );
              })}
            </Cartao>
            <Cartao titulo="Contas" icone="badge">
              <ul className="flex flex-col divide-y divide-hl-outline-variant text-sm">
                {perfis.map((p) => (
                  <li key={p.id} className="flex items-center gap-2 py-2">
                    <span className="min-w-0 flex-1 truncate">{p.email}</span>
                    <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${p.role === 'admin' ? 'bg-hl-shu-container text-hl-shu-escuro' : 'bg-hl-surface-high text-hl-on-surface-variant'}`}>{p.role === 'admin' ? 'administrador' : 'cliente'}</span>
                    <span className="text-xs text-hl-on-surface-variant">{quando(p.created_at)}</span>
                  </li>
                ))}
              </ul>
            </Cartao>
          </>
        )}

        {aba === 'sistema' && (
          <>
            <Cartao titulo="Saúde do sistema" icone="monitor_heart">
              {saude && (
                <>
                  <div>
                    <div className="mb-1 flex justify-between text-xs text-hl-on-surface-variant"><span>Banco de dados</span><span>{mb(saude.banco_bytes)} de 500 MB</span></div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-hl-surface-high"><div className="h-full rounded-full bg-hl-primary" style={{ width: `${Math.min(100, (saude.banco_bytes / (500 * 1024 * 1024)) * 100)}%` }} /></div>
                  </div>
                  <div>
                    <div className="mb-1 flex justify-between text-xs text-hl-on-surface-variant"><span>Arquivos ({saude.arquivos})</span><span>{mb(saude.arquivos_bytes)} de 1 GB</span></div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-hl-surface-high"><div className="h-full rounded-full bg-hl-shu" style={{ width: `${Math.min(100, (saude.arquivos_bytes / (1024 * 1024 * 1024)) * 100)}%` }} /></div>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-sm md:grid-cols-4">
                    <div><p className="text-xs text-hl-on-surface-variant">Projetos</p><p className="font-bold">{saude.projetos}</p></div>
                    <div><p className="text-xs text-hl-on-surface-variant">Itens</p><p className="font-bold">{saude.itens}</p></div>
                    <div><p className="text-xs text-hl-on-surface-variant">Preços registrados</p><p className="font-bold">{saude.precos.toLocaleString('pt-BR')}</p></div>
                    <div><p className="text-xs text-hl-on-surface-variant">Erros de tela (7 dias)</p><p className={`font-bold ${saude.erros_7d ? 'text-hl-erro' : ''}`}>{saude.erros_7d}</p></div>
                  </div>
                  <p className="text-xs text-hl-on-surface-variant">Endereço que as rotinas chamam: <b className="break-all">{saude.app_url || 'não configurado (a coleta não roda)'}</b></p>
                </>
              )}
            </Cartao>
            <Cartao titulo="Rotinas automáticas" icone="schedule">
              <div className="flex flex-col divide-y divide-hl-outline-variant">
                {rotinas.map((r) => (
                  <div key={r.nome} className="flex items-center gap-3 py-3">
                    <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${!r.ativa ? 'bg-hl-outline-variant' : r.ultima_status && r.ultima_status !== 'succeeded' ? 'bg-hl-erro' : 'bg-hl-ok'}`} />
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">{ROTINAS[r.nome] || r.nome}</p>
                      <p className="text-xs text-hl-on-surface-variant">
                        {r.ativa ? 'Ligada' : 'Pausada'} · última: {quando(r.ultima_em)}{r.ultima_status ? ` (${r.ultima_status === 'succeeded' ? 'ok' : r.ultima_status})` : ''}
                        {r.falhas_24h > 0 ? ` · ${r.falhas_24h} falha(s) em 24 h` : ''}
                      </p>
                      {r.ultima_status && r.ultima_status !== 'succeeded' && r.ultima_msg && <p className="truncate text-xs text-hl-erro">{r.ultima_msg}</p>}
                    </div>
                    <Chave ligado={r.ativa} onChange={(v) => ligarRotina(r, v)} rotulo={`Rotina ${r.nome}`} />
                  </div>
                ))}
              </div>
            </Cartao>
            <Cartao titulo="Erros de tela por dia" icone="bug_report">
              <BarrasPorDia dias={eixo} series={[{ nome: 'Erros', cor: '#b3261e', valores: porDia(painel?.erros_app || [], (x) => x.total) }]} altura={120} vazio="Nenhum erro de tela no período." />
              {erros.length > 0 && (
                <>
                  <ul className="flex flex-col divide-y divide-hl-outline-variant text-sm">
                    {erros.map((e) => (
                      <li key={e.id} className="py-2">
                        <p className="font-semibold">{e.mensagem}</p>
                        <p className="text-xs text-hl-on-surface-variant">{quando(e.created_at)} · {e.rota || '—'} · {e.origem}</p>
                      </li>
                    ))}
                  </ul>
                  <button type="button" onClick={limparErros} className="self-start text-sm font-semibold text-hl-on-surface-variant underline">Limpar registro</button>
                </>
              )}
            </Cartao>
          </>
        )}
      </main>
    </div>
  );
}
