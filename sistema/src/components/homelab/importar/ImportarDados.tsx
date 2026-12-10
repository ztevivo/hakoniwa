'use client';

// Tela "Importar dados" do Homelab (desenhos do Stitch "Homelab hakoniwa - Importar dados" e
// "Conferir importação (Etapas 4, 5 e 6)", 11/11/2026). Etapas 1 a 3 escolhem o bloco, o modelo e o arquivo;
// 4 a 6 conferem, gravam linha a linha e mostram o resultado. Os serviços entram por props para a prévia.

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { MODELOS, type Bloco } from '@/lib/homelab/importacao/modelos';
import { lerArquivo, type ArquivoLido } from '@/lib/homelab/importacao/ler';
import { linhasComErro } from '@/lib/homelab/importacao/conferir';
import * as servicosReais from '@/lib/supabase/homelab-importacao';
import type { Conferencia, EventoGravacao, Importacao, ResultadoGravacao } from '@/lib/supabase/homelab-importacao';
import type { Projeto } from '@/types/homelab';
import { FluxoImportacao, baixarArquivo } from './comum';
import { TelaEnvio } from './TelaEnvio';
import { Historico } from './Historico';
import { TelaConferir } from './TelaConferir';
import { PalavraJp } from '@/components/homelab/glossario/Glossario';

export interface ServicosImportacao {
  conferirArquivo: (arq: ArquivoLido, projetoId: string | null) => Promise<Conferencia>;
  gravarImportacao: (conf: Conferencia, projetoId: string | null, arquivo: string, onProgresso?: (feitos: number, total: number, evento?: EventoGravacao) => void) => Promise<ResultadoGravacao>;
  listarImportacoes: (projetoId: string | null, limite?: number) => Promise<Importacao[]>;
  desfazerImportacao: (id: string) => Promise<number>;
  contarBlocos: (projetoId: string) => Promise<Partial<Record<Bloco, number>>>;
}

const hora = () => new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
const chaveLinha = (l: { tabela: string; numero: number }) => `${l.tabela}:${l.numero}`;

export function ImportarDados({ projeto, nItens, nEtapas, onGravou, servicos = servicosReais }: {
  projeto: Projeto; nItens: number; nEtapas: number; onGravou?: () => Promise<void>; servicos?: ServicosImportacao;
}) {
  const [bloco, setBloco] = useState<Bloco>('itens');
  const [texto, setTexto] = useState('');
  const [arquivo, setArquivo] = useState<{ nome: string; tamanho: number } | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [conferindo, setConferindo] = useState(false);
  const [contagens, setContagens] = useState<Partial<Record<Bloco, number>>>({});
  const [historico, setHistorico] = useState<Importacao[] | null>(null);
  const [lido, setLido] = useState<ArquivoLido | null>(null);
  const [conf, setConf] = useState<Conferencia | null>(null);
  const [incluir, setIncluir] = useState<Record<string, boolean>>({});
  const [gravacao, setGravacao] = useState<{ feitos: number; total: number; log: (EventoGravacao & { hora: string })[]; estado: 'gravando' | 'pronto' | 'erro'; mensagem?: string } | null>(null);
  const [resultado, setResultado] = useState<(ResultadoGravacao & { quando: string }) | null>(null);

  const carregarLateral = useCallback(async () => {
    try {
      const [h, c] = await Promise.all([servicos.listarImportacoes(projeto.id, 30), servicos.contarBlocos(projeto.id)]);
      setHistorico(h); setContagens(c);
    } catch { setHistorico([]); }
  }, [projeto.id, servicos]);
  useEffect(() => { carregarLateral(); }, [carregarLateral]);

  const nomeArquivo = arquivo?.nome || `colado-${bloco}.md`;
  const tamanho = arquivo?.tamanho ?? new Blob([texto]).size;

  const conferirLido = async (arq: ArquivoLido, manterIncluir?: Record<string, boolean>) => {
    const c = await servicos.conferirArquivo(arq, projeto.id);
    setLido(arq); setConf(c);
    setIncluir(Object.fromEntries(c.linhas.filter((l) => l.situacao === 'novo' || l.situacao === 'atualiza')
      .map((l) => [chaveLinha(l), manterIncluir?.[chaveLinha(l)] ?? l.incluir])));
  };

  const conferir = async () => {
    setErro(null);
    if (!texto.trim()) { setErro('Cole o conteúdo do arquivo ou envie um .md.'); return; }
    const arq = lerArquivo(texto, bloco);
    if (!arq.bloco) { setErro(arq.problemas.join(' ')); return; }
    const vazio = MODELOS[arq.bloco].documento ? !arq.secoes.length : !arq.tabelas.some((t) => t.linhas.length);
    if (vazio) { setErro(MODELOS[arq.bloco].documento ? 'Não encontrei seções "## Título" no texto.' : 'Não encontrei nenhuma linha de tabela no texto. Confira se o arquivo segue o modelo.'); return; }
    if (arq.bloco !== bloco) setBloco(arq.bloco);
    setConferindo(true);
    try { await conferirLido(arq); window.scrollTo({ top: 0, behavior: 'smooth' }); }
    catch (e) { setErro(e instanceof Error ? e.message : 'Não deu para conferir o arquivo.'); }
    finally { setConferindo(false); }
  };

  const linhaManual = async (tabela: string, celulas: Record<string, string>, numero?: number) => {
    if (!lido) return;
    const t = MODELOS[lido.bloco!].tabelas.find((x) => x.id === tabela);
    if (!t) return;
    const limpas = Object.fromEntries(Object.entries(celulas).filter(([, v]) => v !== undefined));
    const tabelas = lido.tabelas.map((tl) => ({ ...tl, linhas: [...tl.linhas] }));
    let tl = tabelas.find((x) => x.tabela.id === tabela);
    if (!tl) { tl = { tabela: t, colunas: t.campos.map((c) => c.col), desconhecidas: [], linhas: [] }; tabelas.push(tl); }
    if (numero !== undefined && tl.linhas.some((l) => l.numero === numero)) {
      tl.linhas = tl.linhas.map((l) => (l.numero === numero ? { ...l, celulas: { ...l.celulas, ...limpas } } : l));
    } else {
      const proximo = Math.max(0, ...tabelas.flatMap((x) => x.linhas.map((l) => l.numero))) + 1;
      tl.linhas.push({ numero: proximo, celulas: limpas });
    }
    for (const c of t.campos) if (!tl.colunas.includes(c.col) && limpas[c.col]) tl.colunas.push(c.col);
    await conferirLido({ ...lido, tabelas }, incluir);
  };

  const gravar = async () => {
    if (!conf) return;
    const marcada = { ...conf, linhas: conf.linhas.map((l) => ({ ...l, incluir: (l.situacao === 'novo' || l.situacao === 'atualiza') && (l.tabela === 'projeto' || !!incluir[chaveLinha(l)]) })) };
    const total = marcada.linhas.filter((l) => l.incluir).length;
    setGravacao({ feitos: 0, total, log: [], estado: 'gravando' });
    try {
      const r = await servicos.gravarImportacao(marcada, projeto.id, nomeArquivo, (feitos, tot, ev) => {
        setGravacao((g) => g && { ...g, feitos, total: tot, log: ev ? [...g.log, { ...ev, hora: hora() }] : g.log });
      });
      setGravacao((g) => g && { ...g, feitos: g.total, estado: 'pronto' });
      setResultado({ ...r, quando: new Date().toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) });
      await carregarLateral();
      await onGravou?.();
    } catch (e) {
      setGravacao((g) => g && { ...g, estado: 'erro', mensagem: e instanceof Error ? e.message : 'A gravação parou.' });
    }
  };

  const recomecar = () => {
    setConf(null); setLido(null); setGravacao(null); setResultado(null); setIncluir({}); setTexto(''); setArquivo(null); setErro(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const passo = resultado ? 6 : gravacao ? 5 : conf ? 4 : texto.trim() ? 3 : 2;
  const local = [projeto.local, projeto.tensao].filter(Boolean).join(' · ');
  const base = `/homelab/${projeto.id}`;
  const destino = (b: Bloco) => (b === 'etapas' ? '/etapas' : b === 'etiquetas' ? '/etiquetas' : b === 'documento' ? '/guia' : b === 'projeto' ? '' : '/compras');

  const fluxo = (
    <FluxoImportacao passo={passo} titulo="Fluxo padrão de importação MochiMoney"
      subs={{ 1: MODELOS[bloco] ? `Bloco: ${MODELOS[bloco].nome}` : undefined, 2: `homelab/${bloco} v${MODELOS[bloco].versao}` }}
      selo={<><span className="inline-block w-2 h-2 rounded-full bg-hl-ok" aria-hidden />Validação local idempotente · Dados preservados</>} />
  );

  if (conf) {
    return (
      <div className="space-y-8">
        {fluxo}
        <TelaConferir
          conf={{ ...conf, arquivo: nomeArquivo, tamanho, problemas: lido?.problemas ?? [] }}
          tabelas={MODELOS[conf.bloco].tabelas}
          incluir={incluir} setIncluir={setIncluir}
          onVoltar={() => { setConf(null); setLido(null); setIncluir({}); }}
          onGravar={gravar}
          onBaixarErros={() => baixarArquivo(nomeArquivo.replace(/\.md$/i, '') + '-erros.md', linhasComErro(`homelab/${conf.bloco}`, MODELOS[conf.bloco].tabelas, conf.linhas))}
          onLinhaManual={linhaManual}
          gravacao={gravacao} resultado={resultado}
          onDesfazer={async () => { if (resultado) { await servicos.desfazerImportacao(resultado.importacaoId); await carregarLateral(); await onGravou?.(); } }}
          onOutro={recomecar}
          linkProjeto={base + destino(conf.bloco)} />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {fluxo}

      {/* cabeçalho da página */}
      <section className="space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="px-2.5 py-0.5 rounded text-[11px] font-bold tracking-wider bg-hl-primary-container text-hl-on-primary-container">MÓDULO HOMELAB</span>
              <span className="px-2 py-0.5 text-[10px] font-bold tracking-widest uppercase text-hl-shu border-2 border-hl-shu rounded -rotate-1">HAKONIWA // IMPORT</span>
              <span className="text-xs font-mono text-hl-on-surface-variant">modelos v1 · idempotente</span>
            </div>
            <div className="flex flex-wrap items-baseline gap-3">
              <h1 className="font-extrabold text-2xl sm:text-3xl text-hl-on-surface tracking-tight">Importar dados</h1>
              <span className="font-serif italic text-xl text-hl-primary font-semibold select-none"><PalavraJp id="torikomi" /></span>
              <span className="text-xs px-2 py-0.5 rounded-full bg-hl-surface-high text-hl-on-surface-variant font-mono border border-hl-outline-variant/40">Markdown</span>
            </div>
            <p className="text-sm text-hl-on-surface-variant max-w-2xl">Traga informações em Markdown: o app confere, mostra o que vai criar ou atualizar e registra cada importação no histórico.</p>
          </div>
          <div className="rounded-2xl p-3 bg-hl-card border border-hl-outline-variant shadow-sm self-start lg:self-center flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-hl-surface-low flex items-center justify-center text-hl-primary border border-hl-outline-variant/30">
              <span className="material-symbols-outlined" aria-hidden>folder_special</span>
            </div>
            <div>
              <div className="text-[11px] font-medium text-hl-on-surface-variant uppercase tracking-wider">Projeto selecionado</div>
              <div className="font-bold text-sm text-hl-on-surface">{projeto.nome}{local ? ` (${local})` : ''}</div>
              <div className="text-[11px] text-hl-on-surface-variant font-mono">{nItens} {nItens === 1 ? 'item' : 'itens'} · {nEtapas} {nEtapas === 1 ? 'etapa' : 'etapas'}</div>
            </div>
          </div>
        </div>
        <div className="rounded-2xl p-4 sm:p-5 bg-hl-surface-low border border-hl-outline-variant border-l-4 border-l-hl-primary flex flex-col md:flex-row items-start gap-3.5">
          <span className="material-symbols-outlined text-hl-primary text-2xl shrink-0 mt-0.5" aria-hidden>lightbulb</span>
          <div className="text-xs sm:text-[13px] text-hl-on-surface space-y-1.5 leading-relaxed">
            <span className="font-bold text-hl-on-primary-container">Como funciona a importação Hakoniwa:</span>
            <p className="text-hl-on-surface-variant">
              <strong className="text-hl-on-surface font-semibold">1.</strong> Baixe o modelo e use o prompt pronto em uma IA externa (Claude, ChatGPT etc.) →{' '}
              <strong className="text-hl-on-surface font-semibold">2.</strong> Cole ou envie aqui o arquivo .md que ela devolver →{' '}
              <strong className="text-hl-on-surface font-semibold">3.</strong> Nada é gravado sem a sua conferência. A importação é{' '}
              <span className="font-semibold text-hl-primary underline decoration-hl-primary/30 underline-offset-2">aditiva e idempotente</span>: nunca apaga nada, só cria registros novos e atualiza os existentes, e cada lote fica no histórico.
            </p>
          </div>
        </div>
      </section>

      <TelaEnvio bloco={bloco} setBloco={setBloco} contagens={contagens} projetoNome={projeto.nome}
        texto={texto} setTexto={setTexto} arquivo={arquivo} setArquivo={setArquivo}
        erro={erro} conferindo={conferindo} onConferir={conferir}
        lateral={<Historico lista={historico} onDesfazer={async (imp) => { await servicos.desfazerImportacao(imp.id); await carregarLateral(); await onGravou?.(); }} />} />

      <footer className="rounded-2xl p-4 bg-hl-surface-low flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-hl-on-surface-variant border border-hl-outline-variant/30">
        <div className="flex items-center gap-3 text-center sm:text-left">
          <span className="material-symbols-outlined text-hl-primary text-xl hidden sm:inline" aria-hidden>edit</span>
          <div><span className="font-semibold text-hl-on-surface">Prefere digitar?</span> Cada tela do módulo também tem o cadastro manual (+ Novo item, + Nova etapa etc.).</div>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs">
          <Link href={`${base}/compras`} className="font-semibold text-hl-primary hover:underline flex items-center gap-1">
            <span>Ir para Compras e preços</span><span className="material-symbols-outlined text-sm" aria-hidden>arrow_forward</span>
          </Link>
          <span className="text-hl-outline-variant" aria-hidden>•</span>
          <Link href={base} className="hover:text-hl-on-surface hover:underline">Voltar para Visão Geral</Link>
        </div>
      </footer>
      <div className="text-center pt-2 pb-6 space-y-1">
        <div className="text-[11px] font-mono text-hl-on-surface-variant flex items-center justify-center gap-2">
          <span className="inline-block w-1.5 h-1.5 rounded-full bg-hl-primary" aria-hidden />
          <span>Hakoniwa Homelab · Importação de dados em Markdown</span>
          <span className="inline-block w-1.5 h-1.5 rounded-full bg-hl-primary" aria-hidden />
        </div>
        <div className="text-[10px] text-hl-on-surface-variant/70 font-serif italic">&quot;Caderno de engenharia de precisão para redes, servidores e bancada física.&quot;</div>
      </div>
    </div>
  );
}
