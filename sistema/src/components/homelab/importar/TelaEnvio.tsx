'use client';

// Etapas 1 a 3 da importação (desenho do Stitch "Homelab hakoniwa - Importar dados (取込)", 11/11/2026):
// escolher o bloco, baixar o modelo ou copiar o prompt para a IA, e colar/enviar o .md para conferir.

import { useMemo, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { MODELOS, gerarModelo, gerarPrompt, type Bloco } from '@/lib/homelab/importacao/modelos';
import { BLOCOS_TELA, Cartao, NumeroSecao, baixarArquivo } from './comum';

const MAX_BYTES = 5 * 1024 * 1024;

/** Contagem que aparece no chip de cada cartão. */
function rotuloContagem(b: Bloco, n: number | undefined, projetoNome: string): string {
  if (b === 'projeto') return projetoNome;
  if (n === undefined) return '…';
  const p = (um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;
  switch (b) {
    case 'etapas': return p('etapa', 'etapas');
    case 'itens': return p('item cadastrado', 'itens cadastrados');
    case 'compras': return p('compra', 'compras');
    case 'precos': return p('preço registrado', 'preços registrados');
    case 'documento': return p('documento', 'documentos');
    case 'etiquetas': return p('etiqueta', 'etiquetas');
    case 'catalogo': return p('produto', 'produtos');
    case 'proposta': return p('necessidade', 'necessidades');
  }
}

/** Uma linha do modelo com as cores do bloco de código do desenho. */
function LinhaCodigo({ n, texto, emTabela, cabecalho }: { n: number; texto: string; emTabela: boolean; cabecalho: boolean }) {
  const num = <span className="select-none text-[#484f58] mr-3">{String(n).padStart(2, '0')}</span>;
  if (texto === '---') return <div className="text-[#8b949e]">{num}---</div>;
  if (/^#{1,3} /.test(texto)) return <div className="text-[#ffa657] font-bold">{num}{texto}</div>;
  const meta = /^([\w-]+):\s*(.*)$/.exec(texto);
  if (meta && !emTabela) return <div className="text-[#79c0ff]">{num}{meta[1]}: <span className="text-[#a5d6ff]">{meta[2]}</span></div>;
  if (cabecalho) return <div className="text-[#7ee787] bg-white/5 py-0.5">{num}{texto}</div>;
  if (/^\|?\s*:?-{2,}/.test(texto)) return <div className="text-[#7ee787] opacity-60">{num}{texto}</div>;
  if (texto.startsWith('|')) {
    const cels = texto.split('|').slice(1, -1);
    return (
      <div className="whitespace-pre">{num}|{cels.map((c, i) => (
        <span key={i}>
          <span className={i === 0 ? 'text-[#ff7b72] font-semibold' : /^\s*\d+([.,]\d+)?\s*$/.test(c) ? 'text-[#79c0ff]' : ''}>{c}</span>|
        </span>
      ))}</div>
    );
  }
  return <div className="text-[#e6edf3] whitespace-pre-wrap">{num}{texto}</div>;
}

export function TelaEnvio({ bloco, setBloco, contagens, projetoNome, texto, setTexto, arquivo, setArquivo, erro, conferindo, onConferir, lateral }: {
  bloco: Bloco; setBloco: (b: Bloco) => void; contagens: Partial<Record<Bloco, number>>; projetoNome: string;
  texto: string; setTexto: (t: string) => void; arquivo: { nome: string; tamanho: number } | null; setArquivo: (a: { nome: string; tamanho: number } | null) => void;
  erro: string | null; conferindo: boolean; onConferir: () => void; lateral: React.ReactNode;
}) {
  const [aba, setAba] = useState<'colar' | 'arquivo'>('colar');
  const [copiado, setCopiado] = useState(false);
  const [verColunas, setVerColunas] = useState(false);
  const [arrastando, setArrastando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const entrada = useRef<HTMLInputElement>(null);
  const modelo = MODELOS[bloco];
  const textoModelo = useMemo(() => gerarModelo(bloco, projetoNome), [bloco, projetoNome]);
  const nomeArquivo = `modelo-homelab-${bloco}.md`;
  const linhasModelo = textoModelo.split('\n');
  const nLinhas = texto ? texto.split('\n').filter((l) => l.trim()).length : 0;
  const chaves = modelo.documento ? ['título da seção (##)'] : Array.from(new Set(modelo.tabelas.flatMap((t) => t.chave)));

  const lerArquivoLocal = async (f: File) => {
    setAviso(null);
    if (!/\.(md|markdown|txt)$/i.test(f.name)) { setAviso('Envie um arquivo .md (Markdown).'); return; }
    if (f.size > MAX_BYTES) { setAviso('O arquivo passa de 5 MB.'); return; }
    setTexto(await f.text());
    setArquivo({ nome: f.name, tamanho: f.size });
    setAba('colar');
  };

  const copiarPrompt = async () => {
    await navigator.clipboard.writeText(gerarPrompt(bloco, projetoNome));
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2500);
  };

  // linhas do modelo: marca o cabeçalho de cada tabela (primeira linha "|" depois de um título)
  let emTabela = false;
  let esperandoCabecalho = false;

  return (
    <>
      {/* Seção 1 — O que você quer importar? */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <NumeroSecao n={1} />
            <h2 className="font-bold text-base sm:text-lg text-hl-on-surface">O que você quer importar?</h2>
            <span className="text-xs text-hl-on-surface-variant">(Escolha 1 bloco por lote)</span>
          </div>
          <span className="text-xs text-hl-on-surface-variant font-mono">{BLOCOS_TELA.length} modelos disponíveis</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5" role="radiogroup" aria-label="Bloco a importar">
          {BLOCOS_TELA.map((b) => {
            const sel = b.bloco === bloco;
            return (
              <button key={b.bloco} type="button" role="radio" aria-checked={sel} onClick={() => setBloco(b.bloco)}
                className={cn('text-left rounded-2xl p-4 flex flex-col justify-between relative overflow-hidden transition-all duration-200 group',
                  sel ? 'border-2 border-hl-primary bg-hl-surface-low shadow-md'
                    : 'border border-hl-outline-variant bg-hl-card hover:border-[#8eaaf1] hover:-translate-y-px hover:shadow-[0_6px_14px_-3px_rgba(70,98,164,0.08)]')}>
                {sel && (
                  <div className="absolute top-0 right-0 bg-hl-primary text-hl-on-primary text-[10px] font-bold px-3 py-0.5 rounded-bl-lg tracking-wider uppercase flex items-center gap-1 shadow-sm">
                    <span className="material-symbols-outlined text-[13px]" aria-hidden>check_circle</span>Selecionado
                  </div>
                )}
                <div className={cn('space-y-2', sel && 'pt-1')}>
                  <div className="flex items-center justify-between gap-2">
                    <div className={cn('w-9 h-9 rounded-xl flex items-center justify-center transition-colors',
                      sel ? 'bg-hl-primary-container text-hl-on-primary-container' : 'bg-hl-surface-low text-hl-on-surface-variant group-hover:text-hl-primary')}>
                      <span className="material-symbols-outlined text-xl" aria-hidden>{b.icone}</span>
                    </div>
                    <span className={cn('text-[11px] font-mono px-2 py-0.5 rounded-full truncate max-w-[60%]',
                      sel ? 'font-semibold bg-hl-card text-hl-primary border border-hl-primary/30 mr-20' : 'bg-hl-surface-high text-hl-on-surface-variant')}>
                      {rotuloContagem(b.bloco, contagens[b.bloco], projetoNome)}
                    </span>
                  </div>
                  <h3 className={cn('text-sm transition-colors', sel ? 'font-extrabold text-hl-primary' : 'font-bold text-hl-on-surface group-hover:text-hl-primary')}>{b.nome}</h3>
                  <p className={cn('text-xs leading-snug', sel ? 'text-hl-on-surface' : 'text-hl-on-surface-variant')}>{b.descricao}</p>
                </div>
                <div className={cn('pt-3 mt-2 border-t flex items-center justify-between text-[11px]',
                  sel ? 'border-hl-primary/20 text-hl-primary font-medium' : 'border-hl-outline-variant/40 text-hl-on-surface-variant')}>
                  <span className="flex items-center gap-1">{sel && <span className="w-1.5 h-1.5 rounded-full bg-hl-primary" />}Destino: {b.destino}</span>
                  {sel ? <span className="text-[10px] font-mono bg-hl-primary/10 px-1.5 py-0.5 rounded">Modelo ativo</span>
                    : <span className="material-symbols-outlined text-sm opacity-50" aria-hidden>arrow_forward</span>}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-8 space-y-6 min-w-0">
          {/* Seção 2 — Modelo */}
          <Cartao className="p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-hl-outline-variant/50">
              <NumeroSecao n={2} />
              <div>
                <h2 className="font-bold text-base text-hl-on-surface">Modelo de importação: <span className="text-hl-primary">{BLOCOS_TELA.find((b) => b.bloco === bloco)?.nome}</span></h2>
                <p className="text-xs text-hl-on-surface-variant">Use a estrutura exata de colunas abaixo para o app ler sem erro.</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button type="button" onClick={() => baixarArquivo(nomeArquivo, textoModelo)}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-hl-primary text-hl-primary hover:bg-hl-surface-low transition-colors font-bold text-xs shadow-sm">
                <span className="material-symbols-outlined text-base" aria-hidden>download</span>Baixar modelo (.md)
              </button>
              <button type="button" onClick={copiarPrompt}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-hl-primary text-hl-on-primary hover:bg-hl-primary-hover transition-colors font-bold text-xs shadow-sm">
                <span className="material-symbols-outlined text-base" aria-hidden>{copiado ? 'check' : 'smart_toy'}</span>
                {copiado ? 'Prompt copiado' : 'Copiar prompt pronto para IA'}
                <span className="px-1.5 py-0.5 rounded text-[10px] bg-hl-ok text-white font-mono font-medium">Recomendado</span>
              </button>
              <button type="button" onClick={() => setVerColunas((v) => !v)} aria-expanded={verColunas}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-hl-on-surface-variant hover:text-hl-on-surface transition-colors font-medium text-xs sm:ml-auto">
                <span className="material-symbols-outlined text-base" aria-hidden>menu_book</span>{verColunas ? 'Esconder a documentação' : 'Ver documentação das colunas'}
              </button>
            </div>

            {verColunas && (
              <div className="rounded-xl border border-hl-outline-variant/60 overflow-hidden">
                {modelo.documento ? (
                  <p className="p-3 text-xs text-hl-on-surface-variant">Cada <span className="font-mono text-hl-on-surface">## Título</span> é uma seção do documento. Seção com título novo entra no fim; título que já existe tem o conteúdo atualizado (a versão anterior fica guardada).</p>
                ) : modelo.tabelas.map((t) => (
                  <div key={t.id} className="border-b last:border-b-0 border-hl-outline-variant/40">
                    <p className="px-3 py-2 bg-hl-surface-low text-[11px] font-mono font-bold text-hl-on-surface"># {t.titulo} <span className="font-normal text-hl-on-surface-variant">· chave: {t.chave.join(' + ')}</span></p>
                    <dl className="divide-y divide-hl-outline-variant/30">
                      {t.campos.map((c) => (
                        <div key={c.col} className="grid grid-cols-[minmax(90px,140px)_1fr] gap-2 px-3 py-1.5 text-[11px]">
                          <dt className="font-mono text-hl-primary">{c.col}{c.obrigatorio && <span className="text-hl-shu" title="Obrigatório para criar"> *</span>}</dt>
                          <dd className="text-hl-on-surface-variant">{c.ajuda}{c.opcoes && <span className="font-mono"> ({c.opcoes.join(', ')})</span>}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                ))}
              </div>
            )}

            <div className="rounded-xl overflow-hidden border border-hl-outline-variant bg-[#21262d] text-[#e6edf3] font-mono text-xs shadow-inner">
              <div className="bg-[#161b22] px-4 py-2 border-b border-[#30363d] flex items-center justify-between text-[11px] text-[#8b949e]">
                <div className="flex items-center gap-2">
                  <span className="inline-block w-2.5 h-2.5 rounded-full bg-[#f85149]" /><span className="inline-block w-2.5 h-2.5 rounded-full bg-[#d29922]" /><span className="inline-block w-2.5 h-2.5 rounded-full bg-[#3fb950]" />
                  <span className="ml-2 font-semibold text-slate-200">{nomeArquivo}</span>
                </div>
                <span>UTF-8 · {modelo.documento ? 'Seções ##' : 'Tabela Markdown'}</span>
              </div>
              <div className="p-4 overflow-x-auto text-[11.5px] leading-relaxed space-y-1 max-h-[360px] overflow-y-auto">
                {linhasModelo.map((l, i) => {
                  if (/^#{1,3} /.test(l)) { emTabela = true; esperandoCabecalho = true; }
                  const cab = esperandoCabecalho && l.startsWith('|');
                  if (cab) esperandoCabecalho = false;
                  return <LinhaCodigo key={i} n={i + 1} texto={l} emTabela={emTabela} cabecalho={cab} />;
                })}
              </div>
            </div>

            <div className="rounded-xl p-4 bg-hl-surface-high/60 border border-hl-outline-variant/50 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-hl-on-surface">
                <span className="material-symbols-outlined text-hl-primary text-base" aria-hidden>verified_user</span>Regras de ouro da importação Hakoniwa:
              </div>
              <ul className="text-xs text-hl-on-surface-variant space-y-1.5 pl-6 list-disc">
                <li><strong className="text-hl-on-surface">A {chaves.length > 1 ? 'combinação' : 'coluna'} {chaves.map((c) => `'${c}'`).join(' + ')} identifica o registro:</strong> chave nova cria registro inédito; chave existente atualiza os atributos preenchidos.</li>
                <li><strong className="text-hl-on-surface">Célula vazia ou omitida</strong> não apaga o valor atual já salvo no app.</li>
                <li><strong className="text-hl-on-surface">Nada é apagado</strong> pela importação (comportamento aditivo e rastreável).</li>
                <li><strong className="text-hl-on-surface">Formatos padrão:</strong> datas em dd/mm/aaaa, valores em reais (aceita 900.00 ou 900,00).</li>
                {modelo.regras.filter((r) => !/chave|vazia|apagad|dd\/mm|sim\/não/i.test(r)).map((r) => <li key={r}>{r}</li>)}
              </ul>
            </div>
          </Cartao>

          {/* Seção 3 — Enviar */}
          <Cartao className="p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-hl-outline-variant/50">
              <div className="flex items-center gap-2">
                <NumeroSecao n={3} />
                <h2 className="font-bold text-base text-hl-on-surface">Enviar Markdown para conferência</h2>
              </div>
              <span className="text-[11px] font-mono text-hl-on-surface-variant">Nada é gravado ainda</span>
            </div>
            <div className="flex items-center gap-2 border-b border-hl-outline-variant/40" role="tablist">
              {([['colar', 'edit_note', 'Colar texto Markdown'], ['arquivo', 'upload_file', 'Arrastar arquivo .md']] as const).map(([id, ic, rot]) => (
                <button key={id} type="button" role="tab" aria-selected={aba === id} onClick={() => setAba(id)}
                  className={cn('px-4 py-2 text-xs flex items-center gap-1.5 -mb-px border-b-2',
                    aba === id ? 'font-bold text-hl-primary border-hl-primary' : 'font-medium text-hl-on-surface-variant border-transparent hover:text-hl-on-surface')}>
                  <span className="material-symbols-outlined text-base" aria-hidden>{ic}</span>{rot}
                  {aba === id && <span className="w-1.5 h-1.5 rounded-full bg-hl-primary" />}
                </button>
              ))}
            </div>

            {aba === 'colar' && (
              <div className="relative">
                <textarea value={texto} onChange={(e) => { setTexto(e.target.value); if (!e.target.value) setArquivo(null); }} rows={9} spellCheck={false}
                  aria-label="Conteúdo Markdown"
                  placeholder={`Cole aqui o conteúdo Markdown (.md) gerado pela IA ou baixado do modelo… Comece com o cabeçalho (---) ou direto na tabela. Exemplo:\n${linhasModelo.filter((l) => l.startsWith('|')).slice(0, 3).join('\n')}`}
                  className="w-full rounded-xl border border-hl-outline-variant bg-hl-card text-hl-on-surface font-mono text-xs p-4 pb-9 focus:ring-2 focus:ring-hl-primary focus:border-hl-primary focus:outline-none placeholder:text-hl-on-surface-variant/60 resize-y shadow-inner leading-relaxed" />
                <div className="absolute bottom-3 right-3 text-[10px] font-mono text-hl-on-surface-variant bg-hl-surface-low px-2 py-0.5 rounded border border-hl-outline-variant/50">
                  {arquivo ? `${arquivo.nome} · ` : ''}{nLinhas} {nLinhas === 1 ? 'linha' : 'linhas'} · UTF-8
                </div>
              </div>
            )}

            <div onClick={() => entrada.current?.click()} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') entrada.current?.click(); }} role="button" tabIndex={0}
              onDragOver={(e) => { e.preventDefault(); setArrastando(true); }} onDragLeave={() => setArrastando(false)}
              onDrop={(e) => { e.preventDefault(); setArrastando(false); const f = e.dataTransfer.files?.[0]; if (f) void lerArquivoLocal(f); }}
              className={cn('border-2 border-dashed rounded-xl p-4 text-center transition-colors cursor-pointer flex flex-col sm:flex-row items-center justify-center gap-3',
                arrastando ? 'border-hl-primary bg-hl-primary-container/40' : 'border-hl-outline-variant bg-hl-surface-low/40 hover:bg-hl-surface-low', aba === 'arquivo' && 'py-10')}>
              <div className="w-8 h-8 rounded-full bg-hl-surface-low flex items-center justify-center text-hl-primary">
                <span className="material-symbols-outlined text-lg" aria-hidden>cloud_upload</span>
              </div>
              <div className="text-xs text-hl-on-surface">
                <span className="font-semibold text-hl-primary">Clique para escolher</span> ou arraste o arquivo <code className="font-mono bg-hl-surface-high px-1.5 py-0.5 rounded text-[11px]">.md</code> do computador
              </div>
              <span className="text-[11px] text-hl-on-surface-variant">(Máximo: 5 MB)</span>
              <input ref={entrada} type="file" accept=".md,.markdown,.txt,text/markdown,text/plain" className="hidden"
                onChange={(e) => { const f = e.target.files?.[0]; if (f) void lerArquivoLocal(f); e.target.value = ''; }} />
            </div>

            {(aviso || erro) && (
              <p role="alert" className="rounded-xl bg-hl-shu-container/60 border border-hl-shu/30 px-3 py-2 text-xs text-hl-shu-escuro">{aviso || erro}</p>
            )}

            <div className="pt-3 border-t border-hl-outline-variant/50 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-hl-on-surface-variant">
                <span className="material-symbols-outlined text-base" aria-hidden>info</span>
                <span>{texto ? `${arquivo ? arquivo.nome : 'Texto colado'} pronto. A conferência não altera seus dados.` : 'Nenhum arquivo enviado ainda. A conferência não altera seus dados.'}</span>
              </div>
              <div className="flex items-center gap-2 justify-end">
                <button type="button" onClick={() => { setTexto(''); setArquivo(null); setAviso(null); }}
                  className="px-4 py-2.5 rounded-xl border border-hl-outline-variant text-hl-on-surface-variant hover:text-hl-on-surface hover:bg-hl-surface-low transition-colors font-semibold text-xs">Limpar</button>
                <button type="button" onClick={onConferir} disabled={!texto.trim() || conferindo}
                  className="px-5 py-2.5 rounded-xl bg-hl-primary text-hl-on-primary hover:bg-hl-primary-hover transition-colors font-bold text-xs shadow-md flex items-center gap-2 disabled:opacity-50">
                  <span className={cn('material-symbols-outlined text-base', conferindo && 'animate-spin')} aria-hidden>{conferindo ? 'progress_activity' : 'rule'}</span>
                  {conferindo ? 'Conferindo…' : 'Conferir importação (Passo 4 →)'}
                </button>
              </div>
            </div>
          </Cartao>
        </section>
        {lateral}
      </div>
    </>
  );
}
