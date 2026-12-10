// Capítulos do projeto (o projeto é lido como um livro). Usado pela barra de leitura e pelo seletor de páginas.

export const CAPITULOS = [
  { rota: '', nome: 'Visão geral', titulo: 'Visão geral', icone: 'dashboard' },
  { rota: '/compras', nome: 'Compras e preços', titulo: 'Compras e preços', icone: 'shopping_cart' },
  { rota: '/etapas', nome: 'Etapas', titulo: 'Etapas da montagem', icone: 'route' },
  { rota: '/guia', nome: 'Guia', titulo: 'Guia do homelab', icone: 'menu_book' },
  { rota: '/rede', nome: 'Rede e 3D', titulo: 'Rede e modelos 3D', icone: 'view_in_ar' },
  { rota: '/etiquetas', nome: 'Etiquetas', titulo: 'Etiquetas', icone: 'label' },
  { rota: '/datas', nome: 'Datas comerciais', titulo: 'Preços e datas comerciais', icone: 'event' },
  { rota: '/decisoes', nome: 'Decisões', titulo: 'Decisões e mudanças', icone: 'history_edu' },
  { rota: '/proposta', nome: 'Proposta', titulo: 'Proposta para o cliente', icone: 'contract' },
  { rota: '/importar', nome: 'Importar', titulo: 'Importar dados', icone: 'upload_file' },
] as const;

/** Índice do capítulo pelo caminho dentro do projeto (a página de um item conta como Compras). */
export function capituloDe(resto: string): number {
  if (/^\/itens\//.test(resto)) return 1;
  return Math.max(0, CAPITULOS.findIndex((c) => (c.rota ? resto.startsWith(c.rota) : resto === '' || resto === '/')));
}

/** Estado do livro aberto no Guia, contado pelo componente Livro (evento "hl-livro"). */
export type EstadoLivro = { pag: number; total: number; nome: string; inicio: boolean; fim: boolean } | null;
