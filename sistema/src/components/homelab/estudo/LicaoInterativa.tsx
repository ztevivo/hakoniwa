'use client';

// Lição interativa (nov10). Desenho: docs/stitch-telas/homelab-redesign/html/licao-vlans.html.
// Cena isométrica clicável, abas Resumo/Ligações/Exemplo/Especificações, "Experimente" (simulação),
// "Para fixar" (verificação rápida) e o carrossel de lições do módulo. Abas nov10: "Por que assim" (AbaDecisao,
// licao-por-que-assim.html) e "Na prática" (AbaPratica, licao-na-pratica.html).

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import type { Estudo, Projeto } from '@/types/homelab';
import { abrirLicao, concluirLicao, salvarPassos } from '@/lib/supabase/homelab';
import { licoesDa, trilhaDe, type Licao } from './guias';
import { resumir } from './progresso';
import { CenaIsometrica, COR } from './cena';
import { ModalConcluida, PainelLicoes } from './Sobreposicoes';
import { ModalRaioX } from './ModalRaioX';
import { raioxDe } from './raiox';
import { AbaDecisao } from './AbaDecisao';
import { AbaPratica } from './AbaPratica';

const CHIP: Record<string, string> = {
  amber: 'bg-[#fef3c7] text-[#b45309]', indigo: 'bg-[#ced4eb] text-[#2c4a8a]', matcha: 'bg-[#dcefe2] text-[#2f7d4f]',
  hanko: 'bg-[#fbe3dc] text-[#c8553d]', grafite: 'bg-[#eae8dd] text-[#5b6876]',
};
const BOTAO: Record<string, string> = { hanko: 'bg-[#c8553d]', matcha: 'bg-[#2f7d4f]', indigo: 'bg-[#2c4a8a]' };

export function Negrito({ texto }: { texto: string }) {
  return <>{texto.split('**').map((p, i) => (i % 2 ? <strong key={i} className="text-[#2c4a8a]">{p}</strong> : <span key={i}>{p}</span>))}</>;
}

/** A lição pode ser estudada se for a primeira, se a anterior foi concluída ou se já foi aberta. */
export function liberada(l: Licao, estudo: Estudo[]) {
  if (l.n === 1 || estudo.some((e) => e.licao === l.id)) return true;
  const ant = licoesDa(l.trilha).find((x) => x.n === l.n - 1);
  return !ant || estudo.some((e) => e.licao === ant.id && e.concluida_em);
}

/** Aparelho da cena → aparelho do Raio-x (os LXCs moram no brabinho). */
const hostDe = (id: string) => (id === 'apps' ? 'brabinho' : id);

type Secao = 'como' | 'porque' | 'pratica' | 'fixar';
const SECOES: [Secao, string, string][] = [['como', 'Como funciona', 'menu_book'], ['porque', 'Por que assim (Decisão)', 'psychology'], ['pratica', 'Na prática', 'tune'], ['fixar', 'Para fixar', 'task_alt']];

type Aba = 'resumo' | 'ligacoes' | 'exemplo' | 'especificacoes';

export function LicaoInterativa({ projeto, licao, estudoInicial }: { projeto: Projeto; licao: Licao; estudoInicial: Estudo[] }) {
  const base = `/homelab/${projeto.id}`;
  const [estudo, setEstudo] = useState(estudoInicial);
  const meu = estudo.find((e) => e.licao === licao.id) || null;
  const r = useMemo(() => resumir(estudo), [estudo]);
  const t = trilhaDe(licao.trilha)!;
  const lista = licoesDa(licao.trilha);
  const ant = lista.find((x) => x.n === licao.n - 1) || null;
  const prox = lista.find((x) => x.n === licao.n + 1) || null;
  const p = r.porTrilha[licao.trilha];

  const [secao, setSecao] = useState<Secao>('como');
  const [passo, setPasso] = useState(0);
  const [aba, setAba] = useState<Aba>('resumo');
  const [ativo, setAtivo] = useState<string | null>(null);
  const [etiquetas, setEtiquetas] = useState(true);
  const [tags, setTags] = useState(true);
  const [zoom, setZoom] = useState(1);
  const [giro, setGiro] = useState(0);
  const [opcao, setOpcao] = useState(0);
  const [resposta, setResposta] = useState<number | null>(null);
  const [conferida, setConferida] = useState<boolean | null>(null);
  const [errou, setErrou] = useState(false);
  const [modal, setModal] = useState(false);
  const [painel, setPainel] = useState(false);
  const [raiox, setRaiox] = useState<string | null>(null);
  const [copiado, setCopiado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const cartaoExp = useRef<HTMLDivElement>(null);
  const aberto = useRef(false);

  useEffect(() => {
    if (aberto.current) return;
    aberto.current = true;
    abrirLicao(projeto.id, licao.id, meu).then((e) => setEstudo((xs) => [...xs.filter((x) => x.licao !== licao.id), e])).catch((e) => setErro(e.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const ex = licao.experimente;
  const op = ex.opcoes[opcao];
  const no = ativo ? licao.cena.nos.find((n) => n.id === ativo) : null;

  async function conferir() {
    if (resposta == null) return;
    const ok = resposta === licao.quiz.certa;
    setConferida(ok);
    if (!ok) { setErrou(true); return; }
    if (!meu) return;
    try {
      const e = await concluirLicao(meu, !errou);
      setEstudo((xs) => [...xs.filter((x) => x.licao !== licao.id), e]);
      setModal(true);
    } catch (e) { setErro((e as Error).message); }
  }

  async function marcarPasso(i: number) {
    if (!meu) return;
    const atual = meu.passos || [];
    const novos = atual.includes(i) ? atual.filter((x) => x !== i) : [...atual, i].sort((a, b) => a - b);
    setEstudo((xs) => xs.map((x) => (x.id === meu.id ? { ...x, passos: novos } : x)));
    if (!atual.includes(i) && licao.pratica && i < licao.pratica.passos.length - 1) setPasso(i + 1);
    try { await salvarPassos(meu, novos); } catch (e) { setErro((e as Error).message); }
  }

  function copiar() {
    if (!ex.comando) return;
    navigator.clipboard?.writeText(ex.comando).then(() => { setCopiado(true); setTimeout(() => setCopiado(false), 1500); });
  }

  const cartaoQuiz = (
    <div className="space-y-3 rounded-[20px] border border-[#d9d3c7] bg-white p-4 shadow-sm">
      <div className="flex items-center gap-2"><span className="rounded bg-[#c8553d]/10 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-[#c8553d]">Para fixar</span><span className="text-xs font-semibold text-[#1e2530]">Verificação rápida</span></div>
      <h5 className="text-xs font-bold leading-snug text-[#1e2530]">{licao.quiz.pergunta}</h5>
      <div className="space-y-2 text-xs">
        {licao.quiz.opcoes.map((o, i) => {
          const marcada = resposta === i;
          const certo = conferida !== null && i === licao.quiz.certa && conferida;
          const errado = conferida === false && marcada;
          return (
            <label key={i} className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-2 transition-colors ${certo ? 'border-[#2f7d4f] bg-[#2f7d4f]/10' : errado ? 'border-[#c8553d] bg-[#c8553d]/5' : marcada ? 'border-[#2c4a8a] bg-[#f0eee4]/60' : 'border-[#d9d3c7] hover:bg-[#faf8f4]'}`}>
              <input checked={marcada} onChange={() => { setResposta(i); setConferida(null); }} className="mt-0.5 border-[#d9d3c7] text-[#2c4a8a] focus:ring-0" name="quiz" type="radio" />
              <span className={`text-[11px] leading-tight ${marcada ? 'font-medium text-[#1e2530]' : 'text-[#5b6876]'}`}>{o}</span>
            </label>
          );
        })}
      </div>
      {conferida !== null && (
        <p className={`rounded-lg px-2.5 py-2 text-[11px] leading-snug ${conferida ? 'bg-[#2f7d4f]/10 text-[#2f7d4f]' : 'bg-[#c8553d]/10 text-[#c8553d]'}`}>
          <strong>{conferida ? 'Isso mesmo. ' : 'Ainda não. '}</strong>{conferida ? licao.quiz.explicacao : 'Releia o resumo e tente de novo.'}
        </p>
      )}
      <button type="button" onClick={conferir} disabled={resposta == null} className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#2c4a8a] py-2 text-xs font-semibold text-white shadow-sm transition-all hover:bg-[#395697] disabled:opacity-50">
        <span>{r.concluidas.has(licao.id) && conferida ? 'Lição concluída' : 'Conferir resposta'}</span><span className="material-symbols-outlined text-[16px]">check_circle</span>
      </button>
    </div>
  );

  const status = (l: Licao) => (r.concluidas.has(l.id) ? 'feita' : l.id === licao.id ? 'atual' : liberada(l, estudo) ? 'livre' : 'bloqueada');

  return (
    <div className="pb-8 pt-4">
      {/* 1. Topo */}
      <section className="mb-6">
        <div className="flex flex-col justify-between gap-4 border-b border-[#d9d3c7] pb-4 md:flex-row md:items-end">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-[#5b6876]">
              <Link href={`${base}/guia`} className="hover:text-[#2c4a8a] hover:underline">Guia</Link>
              <span className="text-[#bbbaaf]">›</span>
              <button type="button" onClick={() => setPainel(true)} className="hover:text-[#2c4a8a] hover:underline">{t.nome}</button>
              <span className="text-[#bbbaaf]">›</span>
              <span className="font-semibold text-[#2c4a8a]">Lição {licao.n}</span>
              <span className="mx-1 inline-block text-[#bbbaaf]">·</span>
              <span className="rounded bg-[#f0eee4] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#1e2530]">箱庭 {projeto.nome} // {t.nome}</span>
            </div>
            <div className="flex flex-wrap items-baseline gap-3">
              <h1 className="text-2xl font-extrabold tracking-tight text-[#1e2530] md:text-3xl">{licao.titulo}</h1>
              {licao.kanji && <span className="font-hl-serif text-base italic tracking-wide text-[#5b6876]">{licao.kanji}</span>}
              <span className="inline-flex items-center rounded-full border border-[#2f7d4f]/25 bg-[#2f7d4f]/10 px-2 py-0.5 text-xs font-medium text-[#2f7d4f]">{licao.nivel}</span>
              {r.concluidas.has(licao.id) && <span className="inline-flex items-center gap-1 rounded-full border border-[#c8553d]/25 bg-[#c8553d]/10 px-2 py-0.5 font-mono text-[11px] font-bold text-[#c8553d]">完了 concluída</span>}
            </div>
          </div>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="min-w-[180px] rounded-xl border border-[#d9d3c7] bg-[#fcf9f0] p-2.5">
              <div className="mb-1 flex items-center justify-between gap-3 font-mono text-[11px] text-[#5b6876]"><span>{t.nome}</span><span className="font-bold text-[#2c4a8a]">{licao.n} / {p.total} lições</span></div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#e5e3d7]"><div className="h-full rounded-full bg-[#2c4a8a] transition-all duration-300" style={{ width: `${Math.round((licao.n / p.total) * 100)}%` }} /></div>
            </div>
            <div className="flex items-center gap-2">
              {ant ? (
                <Link href={`${base}/guia/licao/${ant.id}`} className="inline-flex items-center gap-1 rounded-lg border border-[#d9d3c7] bg-white px-3 py-1.5 text-xs font-medium text-[#1e2530] transition-all hover:bg-[#f6f4ea]"><span className="material-symbols-outlined text-sm">arrow_back</span>Lição anterior</Link>
              ) : <span className="inline-flex cursor-not-allowed items-center gap-1 rounded-lg border border-[#d9d3c7] bg-white px-3 py-1.5 text-xs font-medium text-[#bbbaaf]"><span className="material-symbols-outlined text-sm">arrow_back</span>Lição anterior</span>}
              {prox && liberada(prox, estudo) ? (
                <Link href={`${base}/guia/licao/${prox.id}`} className="inline-flex items-center gap-1 rounded-lg bg-[#2c4a8a] px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition-all hover:bg-[#395697]">Próxima lição<span className="material-symbols-outlined text-sm">arrow_forward</span></Link>
              ) : (
                <span title={prox ? 'Conclua esta lição (Para fixar) para liberar a próxima' : 'Última lição pronta desta trilha'} className="inline-flex cursor-not-allowed items-center gap-1 rounded-lg bg-[#2c4a8a]/40 px-3.5 py-1.5 text-xs font-semibold text-white">Próxima lição<span className="material-symbols-outlined text-sm">{prox ? 'lock' : 'arrow_forward'}</span></span>
              )}
            </div>
          </div>
        </div>
      </section>

      {erro && <p className="mb-4 rounded-xl border border-[#af3d3b]/30 bg-[#fbe0dd] px-4 py-2 text-xs text-[#af3d3b]">{erro}</p>}

      {/* Abas da lição (desenho "Na prática" e "Por que assim") */}
      <nav aria-label="Abas da lição" className="-mt-2 mb-6 flex items-center gap-2 overflow-x-auto border-b border-[#d9d3c7]">
        {SECOES.map(([k, rot, ic]) => {
          const vazia = (k === 'porque' && !licao.decisao) || (k === 'pratica' && !licao.pratica);
          const at = secao === k;
          return (
            <button key={k} type="button" disabled={vazia} onClick={() => setSecao(k)} title={vazia ? 'Em preparação para esta lição' : undefined}
              className={`relative flex shrink-0 items-center gap-2 rounded-t-xl border-x border-t px-4 py-2.5 text-xs font-semibold transition-all sm:text-sm ${at ? 'border-x-[#d9d3c7] border-t-2 border-t-[#c8553d] bg-white font-bold text-[#2c4a8a] shadow-sm' : 'border-[#d9d3c7] bg-white/60 text-[#5b6876] hover:bg-white hover:text-[#1d232b] disabled:cursor-not-allowed disabled:opacity-40'}`}>
              {at && <span className="absolute -top-1.5 left-4 h-2 w-4 rounded-t-sm bg-[#c8553d] shadow-sm" />}
              <span className={`material-symbols-outlined text-base ${at ? 'text-[#c8553d]' : ''}`}>{ic}</span>
              <span>{rot}</span>
              {at && k === 'pratica' && <span className="rounded bg-[#c8553d] px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-white">Passo a passo</span>}
              {k === 'pratica' && licao.pratica && !at && <span className="font-mono text-[10px] text-[#818177]">{(meu?.passos || []).length}/{licao.pratica.passos.length}</span>}
            </button>
          );
        })}
      </nav>

      {secao === 'porque' && licao.decisao && <AbaDecisao licao={licao} d={licao.decisao} />}
      {secao === 'pratica' && licao.pratica && <AbaPratica licao={licao} p={licao.pratica} atual={passo} setAtual={setPasso} feitos={meu?.passos || []} marcar={marcarPasso} />}
      {secao === 'fixar' && (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">{cartaoQuiz}</div>
          <div className="space-y-3 rounded-[20px] border border-[#d9d3c7] bg-white p-5 shadow-sm lg:col-span-5">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#5b6876]">O que esta lição fixa</span>
            <div className="flex flex-wrap gap-2">{licao.conceitos.map((c) => <span key={c} className="rounded-lg border border-[#d9d3c7] bg-[#fcf9f0] px-3 py-1 font-mono text-xs text-[#1d232b]">{c}</span>)}</div>
            <p className="text-xs leading-relaxed text-[#5b6876]">{licao.fixado}</p>
            {licao.pratica && <p className="text-[11px] text-[#818177]">Passos da prática feitos: {(meu?.passos || []).length} de {licao.pratica.passos.length}.</p>}
          </div>
        </div>
      )}

      {secao === 'como' && (
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Coluna esquerda: cena */}
        <div className="flex flex-col gap-4 lg:col-span-7 xl:col-span-8">
          <div className="relative flex flex-col overflow-hidden rounded-[20px] border border-[#d9d3c7] bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#d9d3c7] bg-[#fcf9f0] px-5 py-3.5">
              <div className="flex items-center gap-2.5">
                <div className="flex gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#c8553d]/80" /><span className="h-2.5 w-2.5 rounded-full bg-[#d97706]/80" /><span className="h-2.5 w-2.5 rounded-full bg-[#2f7d4f]/80" /></div>
                <div className="h-4 w-[1px] bg-[#d9d3c7]" />
                <span className="font-mono text-xs font-semibold tracking-wider text-[#1e2530]">SIMULAÇÃO ISOMÉTRICA // {licao.curto.toUpperCase()}</span>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#2f7d4f]/20 bg-[#2f7d4f]/10 px-2.5 py-0.5 font-mono text-[11px] text-[#2f7d4f]"><span className="h-1.5 w-1.5 animate-ping rounded-full bg-[#2f7d4f]" />INTERATIVA · {op.nome}</span>
            </div>
            <div className="hl-grade-iso relative flex h-[440px] w-full select-none items-center justify-center overflow-hidden bg-[#faf8f4] px-4 pb-16 pt-4 sm:h-[500px]">
              <div className="pointer-events-none absolute left-5 top-4 space-y-0.5 font-mono text-[10px] opacity-40">{(licao.cena.marcas || []).map((m) => <p key={m}>{m}</p>)}</div>
              <CenaIsometrica cena={licao.cena} ativo={ativo} onNo={(id) => setAtivo(ativo === id ? null : id)} etiquetas={etiquetas} tags={tags} zoom={zoom} giro={giro} bloqueado={op.corta} />
              {no && (
                <div className="absolute right-4 top-4 w-60 rounded-xl border border-[#d9d3c7] bg-white/95 p-3 text-xs shadow-md backdrop-blur">
                  <div className="mb-1 flex items-center justify-between">
                    <span className="font-bold" style={{ color: COR[no.cor].texto }}>{no.titulo}</span>
                    <button type="button" onClick={() => setAtivo(null)} aria-label="Fechar"><span className="material-symbols-outlined text-[16px] text-[#818177]">close</span></button>
                  </div>
                  {no.linhas.map((l) => <p key={l} className="font-mono text-[11px] text-[#1e2530]">{l}</p>)}
                  {licao.ligacoes.filter((x) => x.host === hostDe(no.id)).map((x) => <p key={x.titulo} className="mt-1 text-[11px] text-[#5b6876]">{x.texto}</p>)}
                  {raioxDe(hostDe(no.id)) && (
                    <button type="button" onClick={() => setRaiox(hostDe(no.id))} className="mt-2 inline-flex items-center gap-1 rounded-lg bg-[#2c4a8a] px-2.5 py-1 text-[11px] font-semibold text-white">
                      <span className="material-symbols-outlined text-[14px]">visibility</span>Raio-x do aparelho
                    </button>
                  )}
                </div>
              )}
              <div className="absolute bottom-3 left-4 right-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#d9d3c7] bg-white/95 px-3.5 py-2 font-mono text-xs text-[#1e2530] shadow-sm backdrop-blur-md">
                <div className="flex items-center gap-1.5">
                  <button type="button" onClick={() => setGiro((g) => g - 15)} className="rounded p-1 transition-colors hover:bg-[#f0eee4]" title="Girar anti-horário"><span className="material-symbols-outlined text-[18px]">rotate_left</span></button>
                  <button type="button" onClick={() => setGiro((g) => g + 15)} className="rounded p-1 transition-colors hover:bg-[#f0eee4]" title="Girar horário"><span className="material-symbols-outlined text-[18px]">rotate_right</span></button>
                  <div className="mx-0.5 h-3 w-[1px] bg-[#d9d3c7]" />
                  <button type="button" onClick={() => setZoom((z) => Math.max(0.6, +(z - 0.15).toFixed(2)))} className="rounded p-1 transition-colors hover:bg-[#f0eee4]" title="Diminuir zoom"><span className="material-symbols-outlined text-[18px]">remove</span></button>
                  <button type="button" onClick={() => setZoom((z) => Math.min(1.6, +(z + 0.15).toFixed(2)))} className="rounded p-1 transition-colors hover:bg-[#f0eee4]" title="Aumentar zoom"><span className="material-symbols-outlined text-[18px]">add</span></button>
                  <button type="button" onClick={() => { setZoom(1); setGiro(0); }} className="rounded px-2 py-0.5 text-[11px] transition-colors hover:bg-[#f0eee4]">Centralizar</button>
                </div>
                <div className="flex items-center gap-3">
                  <label className="flex cursor-pointer items-center gap-1.5 text-[11px]"><input checked={etiquetas} onChange={(e) => setEtiquetas(e.target.checked)} className="h-3.5 w-3.5 rounded border-[#d9d3c7] text-[#2c4a8a] focus:ring-0" type="checkbox" /><span>Etiquetas</span></label>
                  <label className="flex cursor-pointer items-center gap-1.5 text-[11px]"><input checked={tags} onChange={(e) => setTags(e.target.checked)} className="h-3.5 w-3.5 rounded border-[#d9d3c7] text-[#c8553d] focus:ring-0" type="checkbox" /><span className="font-semibold text-[#c8553d]">Tags e cabos</span></label>
                  <div className="hidden border-l border-[#d9d3c7] pl-3 text-[10px] italic text-[#5b6876] sm:block">Clique num aparelho · gire e aproxime</div>
                </div>
              </div>
            </div>
          </div>
          <div className="flex items-start gap-3.5 rounded-2xl border border-[#d9d3c7] bg-[#fcf9f0] p-4">
            <div className="mt-0.5 flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-[#2c4a8a]/10 text-[#2c4a8a]"><span className="material-symbols-outlined text-[20px]">layers</span></div>
            <div className="space-y-1 text-xs">
              <h4 className="text-sm font-bold text-[#1e2530]">{licao.chamada.titulo}</h4>
              <p className="leading-relaxed text-[#5b6876]">{licao.chamada.texto}</p>
            </div>
          </div>
        </div>

        {/* Coluna direita */}
        <div className="flex flex-col gap-4 lg:col-span-5 xl:col-span-4">
          <div className="rounded-[20px] border border-[#d9d3c7] bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center gap-1 overflow-x-auto border-b border-[#d9d3c7] pb-2.5 text-xs font-semibold">
              {([['resumo', 'Resumo'], ['ligacoes', 'Ligações'], ['exemplo', 'Exemplo'], ['especificacoes', 'Especificações']] as [Aba, string][]).map(([k, rot]) => (
                <button key={k} type="button" onClick={() => setAba(k)} className={`whitespace-nowrap rounded-lg px-3 py-1.5 transition-all ${aba === k ? 'bg-[#2c4a8a] text-white shadow-sm' : 'text-[#5b6876] hover:bg-[#f6f4ea]'}`}>{rot}</button>
              ))}
            </div>
            {aba === 'resumo' && (
              <div className="space-y-3 text-xs leading-relaxed text-[#1e2530]">
                {licao.resumo.map((par, i) => <p key={i}><Negrito texto={par} /></p>)}
                {licao.acoes && (
                  <div className="mt-4 space-y-2 border-t border-[#f0eee4] pt-3">
                    <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#5b6876]">Ações interativas:</span>
                    <ul className="space-y-1.5 text-xs text-[#5b6876]">
                      {licao.acoes.map((a, i) => <li key={a} className="flex items-center gap-2"><span className={`h-1.5 w-1.5 rounded-full ${i % 2 ? 'bg-[#c8553d]' : 'bg-[#2c4a8a]'}`} /><span>{a}</span></li>)}
                    </ul>
                  </div>
                )}
              </div>
            )}
            {aba === 'ligacoes' && (
              <ul className="space-y-2 text-xs">
                {licao.ligacoes.map((l) => (
                  <li key={l.titulo} className="flex items-start gap-2.5 rounded-xl border border-[#d9d3c7] bg-[#fcf9f0] p-2.5">
                    <span className="material-symbols-outlined mt-0.5 text-[16px] text-[#2c4a8a]">cable</span>
                    <div className="flex-1"><p className="font-semibold text-[#1e2530]">{l.titulo}</p><p className="text-[#5b6876]">{l.texto}</p></div>
                    {l.host && raioxDe(l.host) && <button type="button" onClick={() => setRaiox(l.host!)} className="shrink-0 rounded-lg p-1 text-[#2c4a8a] hover:bg-white" title="Raio-x do aparelho"><span className="material-symbols-outlined text-[16px]">visibility</span></button>}
                  </li>
                ))}
              </ul>
            )}
            {aba === 'exemplo' && (
              <div className="space-y-2 text-xs">
                <p className="font-semibold text-[#1e2530]">{licao.exemplo.titulo}</p>
                <pre className="overflow-x-auto rounded-xl bg-[#1e2530] p-3 font-mono text-[11px] leading-relaxed text-[#f6f3ec]">{licao.exemplo.codigo}</pre>
                <p className="text-[#5b6876]">{licao.exemplo.nota}</p>
              </div>
            )}
            {aba === 'especificacoes' && (
              <div className="overflow-hidden rounded-xl border border-[#d9d3c7]">
                {licao.especificacoes.map(([k, v], i) => (
                  <div key={k} className={`flex items-start justify-between gap-3 px-3 py-2 font-mono text-[11px] ${i % 2 ? 'bg-[#fcf9f0]' : 'bg-white'}`}><span className="text-[#5b6876]">{k}</span><span className="text-right font-semibold text-[#1e2530]">{v}</span></div>
                ))}
              </div>
            )}
          </div>

          <div ref={cartaoExp} className="space-y-3 rounded-[20px] border border-[#d9d3c7] bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between border-b border-[#d9d3c7] pb-2.5">
              <div className="flex items-center gap-2"><span className="h-2 w-2 animate-pulse rounded-full bg-[#c8553d]" /><span className="font-mono text-xs font-bold uppercase tracking-wider text-[#1e2530]">Experimente · {ex.titulo}</span></div>
              <div className="flex items-center gap-1">
                {ex.comando && <button type="button" onClick={copiar} className="rounded p-1 text-[#5b6876] hover:bg-[#f6f4ea]" title={copiado ? 'Copiado' : `Copiar comando: ${ex.comando}`}><span className="material-symbols-outlined text-[15px]">{copiado ? 'check' : 'content_copy'}</span></button>}
                <button type="button" onClick={() => (document.fullscreenElement ? document.exitFullscreen() : cartaoExp.current?.requestFullscreen?.())} className="rounded p-1 text-[#5b6876] hover:bg-[#f6f4ea]" title="Tela cheia"><span className="material-symbols-outlined text-[15px]">fullscreen</span></button>
              </div>
            </div>
            <div className="space-y-2 rounded-xl border border-[#d9d3c7] bg-[#faf8f4] p-3 font-mono text-xs">
              <div className="text-[11px] text-[#5b6876]">{ex.rotulo}</div>
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#e5e3d7] bg-white p-2">
                <div className="flex items-center gap-1.5">
                  <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${CHIP[ex.de.cor]}`}>{ex.de.texto}</span>
                  <span className="text-[#5b6876]">➔</span>
                  <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${CHIP[ex.para.cor]}`}>{ex.para.texto}</span>
                </div>
                <div className="inline-flex rounded-lg border border-[#d9d3c7] bg-[#f6f4ea] p-0.5">
                  {ex.opcoes.map((o, i) => (
                    <button key={o.nome} type="button" onClick={() => setOpcao(i)} className={`rounded-md px-2.5 py-1 text-[11px] ${opcao === i ? `${BOTAO[o.destaque]} font-bold text-white shadow-sm` : 'font-medium text-[#5b6876] hover:text-[#1e2530]'}`}>{o.nome}</button>
                  ))}
                </div>
              </div>
            </div>
            <div className="rounded-xl bg-[#1e2530] p-3 font-mono text-[11px] leading-relaxed text-[#f6f3ec] shadow-inner">
              <div className="mb-2 flex items-center justify-between border-b border-[#383830] pb-1.5 text-[10px] text-[#818177]">
                <span className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-[#2f7d4f]" />MONITOR · simulação</span>
                <span>{op.monitor}</span>
              </div>
              <div className="space-y-1.5 text-[10.5px]">
                {op.linhas.map((l, i) => l.ok === null
                  ? <p key={i} className="text-[9.5px] text-[#818177]">{l.texto}</p>
                  : <p key={i} className={`flex items-start gap-1 ${l.ok ? 'text-[#5fbf86]' : 'text-[#fa746f]'}`}><span className={`font-bold ${l.ok ? 'text-[#2f7d4f]' : 'text-[#c8553d]'}`}>{l.ok ? '✓' : '✕'}</span><span>{l.texto}</span></p>)}
              </div>
            </div>
          </div>
        </div>
      </div>
      )}

      {/* 3. Carrossel de lições */}
      <section className="mb-8 mt-10 border-t border-[#d9d3c7] pt-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2"><span className="material-symbols-outlined text-[20px] text-[#2c4a8a]">school</span><h3 className="text-sm font-bold uppercase tracking-wider text-[#1e2530]">Lições do módulo · {t.nome}</h3></div>
          <button type="button" onClick={() => setPainel(true)} className="flex items-center gap-1 font-mono text-xs font-semibold text-[#2c4a8a] hover:underline"><span>Ver todas as {p.total} lições</span><span className="material-symbols-outlined text-[15px]">menu</span></button>
        </div>
        <div className="grid grid-cols-2 gap-3 overflow-x-auto pb-2 pt-3 sm:grid-cols-4 lg:grid-cols-7">
          {lista.map((l) => {
            const st = status(l);
            const n = String(l.n).padStart(2, '0');
            if (st === 'atual') {
              return (
                <div key={l.id} className="relative flex flex-col justify-between rounded-2xl border-2 border-[#2c4a8a] bg-[#fcf9f0] p-3 shadow-sm">
                  <div className="absolute -top-2.5 right-3 rounded-full bg-[#c8553d] px-2 py-0.5 font-mono text-[9px] font-bold tracking-wider text-white">ATUAL</div>
                  <div><div className="mb-1.5 flex items-center justify-between"><span className="font-mono text-[10px] font-bold text-[#2c4a8a]">{n}</span><span className="material-symbols-outlined text-[16px] text-[#2c4a8a]">{r.concluidas.has(l.id) ? 'check_circle' : 'play_circle'}</span></div>
                    <p className="line-clamp-1 text-xs font-extrabold text-[#2c4a8a]">{l.curto}</p><p className="mt-0.5 text-[10px] text-[#5b6876]">{l.sub}</p></div>
                  <span className="mt-3 font-mono text-[9px] font-bold text-[#2c4a8a]">{r.concluidas.has(l.id) ? 'Concluída' : 'Em progresso'}</span>
                </div>
              );
            }
            const corpo = (
              <>
                <div><div className="mb-1.5 flex items-center justify-between"><span className={`font-mono text-[10px] ${st === 'bloqueada' ? 'text-[#bbbaaf]' : 'text-[#5b6876]'}`}>{n}</span>
                  <span className={`material-symbols-outlined text-[16px] ${st === 'feita' ? 'text-[#2f7d4f]' : st === 'livre' ? 'text-[#2c4a8a]' : 'text-[#bbbaaf]'}`}>{st === 'feita' ? 'check_circle' : st === 'livre' ? 'play_circle' : 'lock'}</span></div>
                  <p className={`line-clamp-1 text-xs font-bold ${st === 'bloqueada' ? 'text-[#5b6876]' : 'text-[#1e2530]'}`}>{l.curto}</p><p className={`mt-0.5 text-[10px] ${st === 'bloqueada' ? 'text-[#bbbaaf]' : 'text-[#5b6876]'}`}>{l.sub}</p></div>
                <span className={`mt-3 font-mono text-[9px] ${st === 'feita' ? 'font-semibold text-[#2f7d4f]' : 'text-[#5b6876]'}`}>{st === 'feita' ? 'Concluído' : st === 'livre' ? 'Liberada' : 'Bloqueado'}</span>
              </>
            );
            return st === 'bloqueada'
              ? <div key={l.id} className="flex flex-col justify-between rounded-2xl border border-[#d9d3c7] bg-white/60 p-3" title="Conclua a lição anterior para liberar">{corpo}</div>
              : <Link key={l.id} href={`${base}/guia/licao/${l.id}`} className="flex flex-col justify-between rounded-2xl border border-[#d9d3c7] bg-white p-3 shadow-sm transition-colors hover:border-[#2c4a8a]">{corpo}</Link>;
          })}
          {(t.planejadas || []).slice(0, Math.max(0, 7 - lista.length)).map((titulo, i) => (
            <div key={titulo} className="flex flex-col justify-between rounded-2xl border border-dashed border-[#d9d3c7] bg-white/40 p-3" title="Em preparação">
              <div><div className="mb-1.5 flex items-center justify-between"><span className="font-mono text-[10px] text-[#bbbaaf]">{String(lista.length + i + 1).padStart(2, '0')}</span><span className="material-symbols-outlined text-[16px] text-[#bbbaaf]">edit_note</span></div>
                <p className="line-clamp-2 text-xs font-bold text-[#818177]">{titulo}</p></div>
              <span className="mt-3 font-mono text-[9px] text-[#bbbaaf]">Em preparação</span>
            </div>
          ))}
        </div>
      </section>

      {modal && <ModalConcluida licao={licao} resumo={r} proxima={prox} base={base} fechar={() => setModal(false)} />}
      {painel && <PainelLicoes trilha={licao.trilha} atual={licao.id} resumo={r} estudo={estudo} base={base} fechar={() => setPainel(false)} />}
      {raiox && <ModalRaioX host={raiox} onHost={setRaiox} fechar={() => setRaiox(null)} />}
    </div>
  );
}
