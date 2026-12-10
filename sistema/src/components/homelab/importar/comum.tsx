'use client';

// Importação por Markdown do Homelab — peças comuns às etapas (desenho do Stitch "Importar dados" e
// "Conferir importação", 11/11/2026): fluxo das 6 etapas, os 9 blocos com nome, ícone e destino do desenho.

import { cn } from '@/lib/utils';
import type { Bloco } from '@/lib/homelab/importacao/modelos';

/** Os 9 blocos como aparecem no desenho. A descrição foi ajustada ao que cada modelo realmente aceita. */
export const BLOCOS_TELA: { bloco: Bloco; nome: string; icone: string; descricao: string; destino: string }[] = [
  { bloco: 'projeto', nome: 'Projeto completo', icone: 'account_tree', destino: 'Raiz & Fases',
    descricao: 'Projeto, etapas e itens de uma vez; ideal para a montagem inicial e para projetos de clientes.' },
  { bloco: 'etapas', nome: 'Etapas da montagem', icone: 'timeline', destino: 'Planejamento',
    descricao: 'As fases de compra e montagem do projeto, na ordem, com o que entra em cada uma.' },
  { bloco: 'itens', nome: 'Itens e equipamentos', icone: 'dns', destino: 'Inventário & Topologia',
    descricao: 'Inventário com rede: hostname, IP, VLAN, porta no switch, tomada, mundos e notas técnicas de bancada.' },
  { bloco: 'compras', nome: 'Compras e aquisições', icone: 'shopping_bag', destino: 'Financeiro',
    descricao: 'Compras feitas: data, loja, forma de pagamento, parcelas e valor pago.' },
  { bloco: 'precos', nome: 'Preços coletados manualmente', icone: 'query_stats', destino: 'Radar de Preços',
    descricao: 'Cotações de bancada: loja, preço à vista/parcelado, data de checagem e link direto de conferência.' },
  { bloco: 'documento', nome: 'Documentos e Manuais', icone: 'auto_stories', destino: 'Livro Técnico',
    descricao: 'Guia, Manual e estudos: seções ## que se somam e expandem o livro.' },
  { bloco: 'etiquetas', nome: 'Etiquetas de bancada', icone: 'label', destino: 'Impressão',
    descricao: 'Etiquetas para imprimir: equipamentos, cabos, portas e avisos, com QR opcional.' },
  { bloco: 'catalogo', nome: 'Catálogo técnico', icone: 'menu_book', destino: 'Biblioteca de Referência',
    descricao: 'Funções e produtos homologados com links de associados Amazon, Mercado Livre e AliExpress.' },
  { bloco: 'proposta', nome: 'Proposta de cliente', icone: 'contract', destino: 'Exportação Comercial',
    descricao: 'Necessidades por cômodo, com produto recomendado e econômico, e os serviços de mão de obra.' },
];
export const nomeBloco = (b: Bloco) => BLOCOS_TELA.find((x) => x.bloco === b)?.nome ?? b;

const ETAPAS_FLUXO: [string, string][] = [
  ['Escolher', 'Bloco ativo'], ['Modelo', 'Modelo .md'], ['Enviar', 'Colar ou enviar'],
  ['Conferir', 'Diferenças e validação'], ['Gravar', 'Linha a linha'], ['Resultado', 'Histórico'],
];

/** Faixa das 6 etapas no topo. `subs` troca o texto de baixo de cada etapa (ex.: o modelo escolhido). */
export function FluxoImportacao({ passo, titulo, selo, subs }: { passo: number; titulo: string; selo: React.ReactNode; subs?: Partial<Record<number, string>> }) {
  return (
    <header className="rounded-[20px] border border-hl-outline-variant bg-hl-card p-5 sm:p-6 shadow-[0_2px_6px_-1px_rgba(56,56,48,0.04)]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-5 border-b border-hl-outline-variant/50">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-hl-primary text-xl" aria-hidden>alt_route</span>
          <span className="text-xs font-semibold uppercase tracking-wider text-hl-on-surface-variant">{titulo}</span>
        </div>
        <div className="flex items-center gap-2 text-xs text-hl-on-surface-variant font-mono">{selo}</div>
      </div>
      <nav aria-label="Etapas da importação" className="relative">
        <div className="hidden md:block absolute top-4 left-6 right-6 h-[2px] bg-hl-surface-high" aria-hidden />
        <ol className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3 sm:gap-2 relative">
          {ETAPAS_FLUXO.map(([nome, sub], i) => {
            const n = i + 1;
            const feito = n < passo;
            const atual = n === passo;
            return (
              <li key={n} aria-current={atual ? 'step' : undefined}
                className={cn('flex items-center gap-2.5 p-2 rounded-xl md:flex-col md:text-center',
                  atual && 'bg-hl-surface-low border border-hl-primary/40 md:bg-transparent md:border-transparent',
                  !atual && !feito && (n === passo + 1 ? 'opacity-75' : 'opacity-50'))}>
                <div className="flex items-center gap-2">
                  {feito ? (
                    <span className="w-8 h-8 rounded-full bg-hl-ok-container border border-hl-ok/30 text-hl-ok flex items-center justify-center shadow-sm">
                      <span className="material-symbols-outlined text-base">check</span>
                    </span>
                  ) : (
                    <span className={cn('w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold',
                      atual ? 'bg-hl-primary text-hl-on-primary shadow-sm ring-4 ring-hl-primary-container' : 'bg-hl-surface-high border border-hl-outline-variant text-hl-on-surface-variant font-semibold')}>
                      {n}
                    </span>
                  )}
                  {feito && <span className="hidden lg:inline text-[11px] font-mono uppercase text-hl-ok font-semibold md:hidden">OK</span>}
                  {atual && passo >= 4 && <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-hl-shu text-white font-bold uppercase tracking-wider">Atual</span>}
                </div>
                <div className="min-w-0">
                  <span className={cn('block text-xs', atual ? 'font-bold text-hl-primary' : feito ? 'font-semibold text-hl-on-surface' : 'font-medium text-hl-on-surface-variant')}>{n}. {nome}</span>
                  <span className={cn('text-[10px]', atual ? (passo >= 4 ? 'text-hl-shu font-medium' : 'text-hl-primary font-medium') : 'text-hl-on-surface-variant')}>{subs?.[n] ?? sub}</span>
                </div>
              </li>
            );
          })}
        </ol>
      </nav>
    </header>
  );
}

/** Número redondo das seções ("1 O que você quer importar?"). */
export function NumeroSecao({ n }: { n: number }) {
  return <span className="w-6 h-6 shrink-0 rounded-full bg-hl-primary text-hl-on-primary text-xs font-bold flex items-center justify-center">{n}</span>;
}

/** Cartão branco do desenho (contorno quente, sombra leve). */
export function Cartao({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn('rounded-[20px] border border-hl-outline-variant bg-hl-card shadow-[0_2px_6px_-1px_rgba(56,56,48,0.04)]', className)}>{children}</div>;
}

export function baixarArquivo(nome: string, conteudo: string) {
  const url = URL.createObjectURL(new Blob([conteudo], { type: 'text/markdown;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url; a.download = nome; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const fmtQuando = (iso: string) => {
  const d = new Date(iso);
  const hoje = new Date();
  const ontem = new Date(Date.now() - 86400000);
  const hm = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  if (d.toDateString() === hoje.toDateString()) return `Hoje, ${hm}`;
  if (d.toDateString() === ontem.toDateString()) return `Ontem, ${hm}`;
  return `${d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}, ${hm}`;
};
