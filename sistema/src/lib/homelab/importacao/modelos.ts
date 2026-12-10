// Modelos de importação por Markdown do módulo Homelab (10/11/2026).
// Cada bloco descreve as tabelas do arquivo, as colunas aceitas, a chave que identifica cada registro e um exemplo
// com dados reais do hakoniwa. O mesmo modelo gera o arquivo para baixar e o prompt para a IA externa.
// Regras comuns: chave nova cria, chave existente atualiza, célula vazia não apaga, nada é apagado.

export type Bloco = 'projeto' | 'etapas' | 'itens' | 'compras' | 'precos' | 'documento' | 'etiquetas' | 'catalogo' | 'proposta';
export type TipoCampo = 'texto' | 'inteiro' | 'numero' | 'moeda' | 'data' | 'simnao' | 'ip' | 'vlan' | 'lista' | 'opcao' | 'ref';

export interface Campo {
  col: string;            // nome da coluna no arquivo
  rotulo: string;
  tipo: TipoCampo;
  ajuda: string;
  obrigatorio?: boolean;  // obrigatório só para criar; na atualização, vazio mantém o valor atual
  opcoes?: string[];
  ref?: 'etapa' | 'item' | 'produto' | 'funcao';
  padrao?: string;        // valor usado quando a célula vem vazia (na chave e ao criar)
}

export interface Tabela {
  id: string;
  titulo: string;         // texto do "# Título" que abre a tabela no arquivo
  chave: string[];        // colunas que identificam o registro
  campos: Campo[];
  exemplo: string[][];
}

export interface ModeloBloco {
  bloco: Bloco;
  nome: string;
  descricao: string;
  destino: string;
  icone: string;
  versao: 1;
  tabelas: Tabela[];
  documento?: boolean;    // bloco "documento": seções ## em vez de tabelas
  regras: string[];
}

export const MUNDOS = ['Rede', 'Servidores', 'Armazenamento', 'Energia', 'Automação', 'IA', 'Jogos', 'Rack'];
const LOJAS = ['amazon', 'mercadolivre', 'aliexpress', 'outra'];

const REGRAS_COMUNS = [
  'A coluna chave identifica o registro: chave nova cria, chave existente atualiza.',
  'Célula vazia (ou "—") mantém o valor atual: a importação nunca apaga um valor.',
  'Nada é apagado pela importação; o que mudou fica no histórico.',
  'Datas em dd/mm/aaaa; valores em reais, com vírgula ou ponto (1.224,90 ou 1224.90).',
  'Sim/não: escreva "sim" ou "não".',
];

const ETAPAS: Tabela = {
  id: 'etapas', titulo: 'Etapas', chave: ['ordem'],
  campos: [
    { col: 'ordem', rotulo: 'Ordem', tipo: 'inteiro', obrigatorio: true, ajuda: 'Número da etapa (1, 2, 3…); identifica a etapa.' },
    { col: 'nome', rotulo: 'Nome', tipo: 'texto', obrigatorio: true, ajuda: 'Nome curto da etapa.' },
    { col: 'descricao', rotulo: 'Descrição', tipo: 'texto', ajuda: 'O que entra nesta etapa.' },
  ],
  exemplo: [
    ['1', 'Parte de cima', 'Roteador seki, switch hashi, nobreak hori e o rack de parede de cima.'],
    ['2', 'Estrutura dos racks', 'Os dois RackMate TT, parafusos de união, patch panels, keystones, bandejas e cabos.'],
  ],
};

const ITENS: Tabela = {
  id: 'itens', titulo: 'Itens', chave: ['chave'],
  campos: [
    { col: 'chave', rotulo: 'Chave', tipo: 'texto', obrigatorio: true, ajuda: 'Identificador curto e único do item no projeto (ex.: er706w).' },
    { col: 'item', rotulo: 'Item', tipo: 'texto', obrigatorio: true, ajuda: 'Nome do item no projeto (ex.: Roteador seki).' },
    { col: 'modelo', rotulo: 'Modelo', tipo: 'texto', ajuda: 'Marca e modelo exatos.' },
    { col: 'codigo', rotulo: 'Código para conferir', tipo: 'texto', ajuda: 'O que conferir no anúncio para não comprar errado.' },
    { col: 'etapa', rotulo: 'Etapa', tipo: 'ref', ref: 'etapa', ajuda: 'Número (ordem) de uma etapa que já existe no projeto.' },
    { col: 'qtd', rotulo: 'Quantidade', tipo: 'inteiro', ajuda: 'Quantidade (padrão 1).' },
    { col: 'preco_alvo', rotulo: 'Preço-alvo', tipo: 'moeda', ajuda: 'Preço que vale a pena pagar, em reais.' },
    { col: 'mundo', rotulo: 'Mundo', tipo: 'opcao', opcoes: MUNDOS, ajuda: `Um de: ${MUNDOS.join(', ')}.` },
    { col: 'produto', rotulo: 'Produto do catálogo', tipo: 'ref', ref: 'produto', ajuda: 'Chave de um produto do catálogo (opcional).' },
    { col: 'pesquisar', rotulo: 'Coletar preço', tipo: 'simnao', ajuda: '"sim" para entrar na coleta de preços.' },
    { col: 'hostname', rotulo: 'Hostname', tipo: 'texto', ajuda: 'Nome do aparelho na rede.' },
    { col: 'ip', rotulo: 'IP', tipo: 'ip', ajuda: 'IPv4 fixo (ex.: 192.168.10.1).' },
    { col: 'vlan', rotulo: 'VLAN', tipo: 'vlan', ajuda: 'Número da VLAN (1 a 4094).' },
    { col: 'porta', rotulo: 'Porta', tipo: 'texto', ajuda: 'Onde o cabo liga (ex.: michi1 · 2).' },
    { col: 'tomada', rotulo: 'Tomada', tipo: 'texto', ajuda: 'Onde liga na energia (ex.: hori · 1).' },
    { col: 'obs', rotulo: 'Observações', tipo: 'texto', ajuda: 'Observações livres.' },
  ],
  exemplo: [
    ['er706w', 'Roteador seki', 'TP-Link Omada ER706W', 'ER706W', '1', '1', '900,00', 'Rede', '', 'sim', 'seki', '192.168.10.1', '10', '', '', ''],
    ['eq14', 'Servidor brabinho', 'Beelink EQ14 N150 16 GB / 500 GB', 'EQ14 N150', '5', '1', '2000,00', 'Servidores', '', 'sim', 'brabinho', '192.168.10.11', '10', '', '', ''],
  ],
};

const MODELOS_LISTA: ModeloBloco[] = [
  {
    bloco: 'projeto', nome: 'Projeto completo', icone: 'deployed_code', versao: 1,
    descricao: 'Projeto, etapas e itens de uma vez. Ideal para começar o projeto de um cliente.',
    destino: 'Cria um projeto novo (ou completa um projeto com o mesmo nome).',
    tabelas: [
      {
        id: 'projeto', titulo: 'Projeto', chave: ['campo'],
        campos: [
          { col: 'campo', rotulo: 'Campo', tipo: 'opcao', obrigatorio: true, opcoes: ['nome', 'tipo', 'cliente', 'local', 'tensao', 'descricao', 'objetivo', 'mundos', 'comodos'], ajuda: 'Um campo por linha: nome, tipo (proprio ou cliente), cliente, local, tensao, descricao, objetivo, mundos, comodos.' },
          { col: 'valor', rotulo: 'Valor', tipo: 'texto', ajuda: 'Valor do campo. Em mundos e comodos, separe por ponto e vírgula.' },
        ],
        exemplo: [['nome', 'Casa automatizada'], ['tipo', 'cliente'], ['cliente', 'Nome do cliente'], ['objetivo', 'Rede separada para aparelhos inteligentes'], ['mundos', 'Rede; Automação'], ['comodos', 'Sala; Suíte; Escritório']],
      },
      ETAPAS, ITENS,
    ],
    regras: [...REGRAS_COMUNS, 'Se já existir um projeto com o mesmo nome, ele é completado, não duplicado.'],
  },
  {
    bloco: 'etapas', nome: 'Etapas', icone: 'format_list_numbered', versao: 1,
    descricao: 'As fases de compra e montagem do projeto.', destino: 'Etapas do projeto.',
    tabelas: [ETAPAS], regras: REGRAS_COMUNS,
  },
  {
    bloco: 'itens', nome: 'Itens e equipamentos', icone: 'inventory_2', versao: 1,
    descricao: 'Lista de compras e equipamentos, com os dados de rede.', destino: 'Itens do projeto (e a ficha de rede de cada um).',
    tabelas: [ITENS], regras: [...REGRAS_COMUNS, 'A etapa precisa existir no projeto (importe as etapas antes).'],
  },
  {
    bloco: 'compras', nome: 'Compras', icone: 'shopping_bag', versao: 1,
    descricao: 'O que já foi comprado: data, loja e valor pago.', destino: 'Compras do projeto. O item comprado sai da coleta de preços.',
    tabelas: [{
      id: 'compras', titulo: 'Compras', chave: ['item', 'data', 'loja'],
      campos: [
        { col: 'item', rotulo: 'Item', tipo: 'ref', ref: 'item', obrigatorio: true, ajuda: 'Chave do item no projeto.' },
        { col: 'data', rotulo: 'Data', tipo: 'data', obrigatorio: true, ajuda: 'Data da compra (dd/mm/aaaa).' },
        { col: 'loja', rotulo: 'Loja', tipo: 'texto', obrigatorio: true, ajuda: 'Onde comprou.' },
        { col: 'qtd', rotulo: 'Quantidade', tipo: 'inteiro', ajuda: 'Quantidade (padrão 1).' },
        { col: 'valor_pago', rotulo: 'Valor pago', tipo: 'moeda', ajuda: 'Total pago, em reais.' },
        { col: 'forma_pagamento', rotulo: 'Forma de pagamento', tipo: 'texto', ajuda: 'Pix, cartão, boleto…' },
        { col: 'parcelas', rotulo: 'Parcelas', tipo: 'inteiro', ajuda: 'Número de parcelas.' },
        { col: 'vendedor', rotulo: 'Vendedor', tipo: 'texto', ajuda: 'Vendedor ou loja parceira.' },
        { col: 'obs', rotulo: 'Observações', tipo: 'texto', ajuda: 'Observações livres.' },
      ],
      exemplo: [
        ['es205g', '05/11/2026', 'Amazon', '1', '218,90', '', '', '', ''],
        ['hori', '08/11/2026', 'Amazon', '1', '374,90', '', '', '', ''],
      ],
    }],
    regras: [...REGRAS_COMUNS, 'Item, data e loja juntos identificam a compra.'],
  },
  {
    bloco: 'precos', nome: 'Preços coletados à mão', icone: 'sell', versao: 1,
    descricao: 'Preços que você viu nas lojas: loja, preço, data e link.', destino: 'Coletas de preço do item ou do produto do catálogo.',
    tabelas: [{
      id: 'precos', titulo: 'Preços', chave: ['item', 'produto', 'loja', 'data'],
      campos: [
        { col: 'item', rotulo: 'Item', tipo: 'ref', ref: 'item', ajuda: 'Chave do item no projeto (ou deixe vazio e use produto).' },
        { col: 'produto', rotulo: 'Produto', tipo: 'ref', ref: 'produto', ajuda: 'Chave do produto do catálogo (ou deixe vazio e use item).' },
        { col: 'loja', rotulo: 'Loja', tipo: 'texto', obrigatorio: true, ajuda: 'Amazon, Mercado Livre, AliExpress, KaBuM…' },
        { col: 'data', rotulo: 'Data', tipo: 'data', obrigatorio: true, ajuda: 'Dia em que viu o preço.' },
        { col: 'preco_avista', rotulo: 'Preço à vista', tipo: 'moeda', obrigatorio: true, ajuda: 'Menor preço à vista.' },
        { col: 'parcelas', rotulo: 'Parcelas', tipo: 'inteiro', ajuda: 'Parcelas sem juros, se houver.' },
        { col: 'valor_parcela', rotulo: 'Valor da parcela', tipo: 'moeda', ajuda: 'Valor de cada parcela.' },
        { col: 'link', rotulo: 'Link', tipo: 'texto', ajuda: 'Link do anúncio.' },
        { col: 'anuncio', rotulo: 'Título do anúncio', tipo: 'texto', ajuda: 'Como o anúncio se chama.' },
        { col: 'codigo_conferido', rotulo: 'Código conferido', tipo: 'texto', ajuda: 'O código que aparece no anúncio.' },
      ],
      exemplo: [['er706w', '', 'Amazon', '31/10/2026', '1.224,00', '', '', '', '', 'ER706W']],
    }],
    regras: [...REGRAS_COMUNS, 'Cada linha precisa de item ou produto.', 'Item comprado não recebe preço novo (regra de 08/11/2026).'],
  },
  {
    bloco: 'documento', nome: 'Documentos', icone: 'menu_book', versao: 1, documento: true,
    descricao: 'Guia, Manual e estudos: seções ## que se somam ao documento.', destino: 'Seções do documento (a versão anterior fica no histórico).',
    tabelas: [], regras: [
      'No cabeçalho, informe documento (slug), titulo e tipo (guia, manual ou apoio).',
      'Cada "## Título" é uma seção. Seção com título novo entra; com título existente, ganha a versão nova e a anterior fica no histórico.',
      'Seções que não estão no arquivo continuam no documento: nada é apagado.',
    ],
  },
  {
    bloco: 'etiquetas', nome: 'Etiquetas', icone: 'label', versao: 1,
    descricao: 'Etiquetas para imprimir: equipamentos, cabos e portas.', destino: 'Etiquetas do projeto.',
    tabelas: [{
      id: 'etiquetas', titulo: 'Etiquetas', chave: ['titulo', 'tipo'],
      campos: [
        { col: 'titulo', rotulo: 'Título', tipo: 'texto', obrigatorio: true, ajuda: 'Texto principal da etiqueta.' },
        { col: 'tipo', rotulo: 'Tipo', tipo: 'opcao', opcoes: ['equipamento', 'cabo', 'porta', 'livre'], padrao: 'equipamento', ajuda: 'equipamento, cabo, porta ou livre (padrão: equipamento).' },
        { col: 'item', rotulo: 'Item', tipo: 'ref', ref: 'item', ajuda: 'Chave do item (opcional).' },
        { col: 'linha2', rotulo: 'Linha 2', tipo: 'texto', ajuda: 'Segunda linha.' },
        { col: 'linha3', rotulo: 'Linha 3', tipo: 'texto', ajuda: 'Terceira linha.' },
        { col: 'linha4', rotulo: 'Linha 4', tipo: 'texto', ajuda: 'Quarta linha.' },
        { col: 'qr', rotulo: 'QR', tipo: 'simnao', ajuda: '"sim" para imprimir o QR.' },
        { col: 'copias', rotulo: 'Cópias', tipo: 'inteiro', ajuda: 'De 1 a 50.' },
      ],
      exemplo: [['seki', 'equipamento', 'er706w', 'Roteador', 'TP-Link Omada ER706W', '', 'sim', '1']],
    }],
    regras: [...REGRAS_COMUNS, 'Título e tipo juntos identificam a etiqueta.'],
  },
  {
    bloco: 'catalogo', nome: 'Catálogo', icone: 'category', versao: 1,
    descricao: 'Funções, produtos e lojas associadas (link de pesquisa e de associado).', destino: 'Catálogo da sua conta, usado em todos os projetos.',
    tabelas: [
      {
        id: 'funcoes', titulo: 'Funções', chave: ['chave'],
        campos: [
          { col: 'chave', rotulo: 'Chave', tipo: 'texto', obrigatorio: true, ajuda: 'Identificador da função (ex.: ssd-nvme-2tb).' },
          { col: 'nome', rotulo: 'Nome', tipo: 'texto', obrigatorio: true, ajuda: 'O que faz (ex.: SSD NVMe 2 TB).' },
          { col: 'mundo', rotulo: 'Mundo', tipo: 'opcao', opcoes: MUNDOS, ajuda: `Um de: ${MUNDOS.join(', ')}.` },
          { col: 'descricao', rotulo: 'Descrição', tipo: 'texto', ajuda: 'Para que serve.' },
          { col: 'unidade', rotulo: 'Unidade', tipo: 'texto', ajuda: 'unidade, metro, kit…' },
        ],
        exemplo: [['ssd-nvme-2tb', 'SSD NVMe 2 TB', 'Armazenamento', 'SSD M.2 2280 para o NAS', 'unidade']],
      },
      {
        id: 'produtos', titulo: 'Produtos', chave: ['chave'],
        campos: [
          { col: 'chave', rotulo: 'Chave', tipo: 'texto', obrigatorio: true, ajuda: 'Identificador do produto (ex.: kingston-nv3-2tb).' },
          { col: 'funcao', rotulo: 'Função', tipo: 'ref', ref: 'funcao', ajuda: 'Chave da função (desta tabela de funções ou já existente).' },
          { col: 'marca', rotulo: 'Marca', tipo: 'texto', obrigatorio: true, ajuda: 'Marca.' },
          { col: 'modelo', rotulo: 'Modelo', tipo: 'texto', obrigatorio: true, ajuda: 'Modelo exato.' },
          { col: 'codigo_conferir', rotulo: 'Código para conferir', tipo: 'texto', ajuda: 'O que conferir no anúncio.' },
          { col: 'preco_alvo', rotulo: 'Preço-alvo', tipo: 'moeda', ajuda: 'Em reais.' },
          { col: 'especificacoes', rotulo: 'Especificações', tipo: 'lista', ajuda: 'Pares "Nome: valor" separados por ponto e vírgula.' },
          { col: 'obs', rotulo: 'Observações', tipo: 'texto', ajuda: 'Observações livres.' },
        ],
        exemplo: [['kingston-nv3-2tb', 'ssd-nvme-2tb', 'Kingston', 'NV3 2 TB', 'SNV3S/2000G', '1.300,00', 'Formato: M.2 2280; Interface: NVMe', '']],
      },
      {
        id: 'lojas', titulo: 'Lojas', chave: ['produto', 'loja', 'loja_nome'],
        campos: [
          { col: 'produto', rotulo: 'Produto', tipo: 'ref', ref: 'produto', obrigatorio: true, ajuda: 'Chave do produto.' },
          { col: 'loja', rotulo: 'Loja', tipo: 'opcao', opcoes: LOJAS, obrigatorio: true, ajuda: 'amazon, mercadolivre, aliexpress ou outra.' },
          { col: 'loja_nome', rotulo: 'Nome da loja', tipo: 'texto', ajuda: 'Só quando loja = outra (ex.: KaBuM).' },
          { col: 'link_pesquisa', rotulo: 'Link de pesquisa', tipo: 'texto', ajuda: 'Página usada para coletar o preço.' },
          { col: 'link_associado', rotulo: 'Link de associado', tipo: 'texto', ajuda: 'Seu link de associado (o cliente compra por ele).' },
        ],
        exemplo: [['kingston-nv3-2tb', 'amazon', '', '', '']],
      },
    ],
    regras: [...REGRAS_COMUNS, 'Funções, produtos e lojas podem vir no mesmo arquivo, nessa ordem.'],
  },
  {
    bloco: 'proposta', nome: 'Proposta de cliente', icone: 'request_quote', versao: 1,
    descricao: 'Necessidades por cômodo (com produto recomendado e econômico) e mão de obra.', destino: 'Proposta do projeto do cliente.',
    tabelas: [
      {
        id: 'necessidades', titulo: 'Necessidades', chave: ['chave'],
        campos: [
          { col: 'chave', rotulo: 'Chave', tipo: 'texto', obrigatorio: true, ajuda: 'Identificador da necessidade (ex.: roteador).' },
          { col: 'funcao', rotulo: 'Função', tipo: 'ref', ref: 'funcao', ajuda: 'Chave da função do catálogo.' },
          { col: 'descricao', rotulo: 'Descrição', tipo: 'texto', ajuda: 'Use quando ainda não houver função no catálogo.' },
          { col: 'mundo', rotulo: 'Mundo', tipo: 'opcao', opcoes: MUNDOS, ajuda: `Um de: ${MUNDOS.join(', ')}.` },
          { col: 'comodo', rotulo: 'Cômodo', tipo: 'texto', ajuda: 'Sala, Suíte, Escritório…' },
          { col: 'qtd', rotulo: 'Quantidade', tipo: 'inteiro', ajuda: 'Quantidade (padrão 1).' },
          { col: 'recomendado', rotulo: 'Recomendado', tipo: 'ref', ref: 'produto', ajuda: 'Chave do produto recomendado.' },
          { col: 'economico', rotulo: 'Econômico', tipo: 'ref', ref: 'produto', ajuda: 'Chave do produto econômico.' },
          { col: 'obs', rotulo: 'Observações', tipo: 'texto', ajuda: 'Observações internas (o cliente não vê).' },
        ],
        exemplo: [['roteador', 'roteador-firewall-vlan', '', 'Rede', 'Escritório', '1', 'tplink-er706w', '', '']],
      },
      {
        id: 'mao_obra', titulo: 'Mão de obra', chave: ['chave'],
        campos: [
          { col: 'chave', rotulo: 'Chave', tipo: 'texto', obrigatorio: true, ajuda: 'Identificador do serviço (ex.: planejamento).' },
          { col: 'servico', rotulo: 'Serviço', tipo: 'texto', obrigatorio: true, ajuda: 'Planejamento, Organização, Instalação e configuração…' },
          { col: 'descricao', rotulo: 'Descrição', tipo: 'texto', ajuda: 'O que é feito.' },
          { col: 'entrega', rotulo: 'Entrega', tipo: 'texto', ajuda: 'O que o cliente recebe.' },
          { col: 'cobranca', rotulo: 'Cobrança', tipo: 'opcao', opcoes: ['fechado', 'horas'], ajuda: 'fechado ou horas.' },
          { col: 'valor_fechado', rotulo: 'Valor fechado', tipo: 'moeda', ajuda: 'Quando cobrança = fechado.' },
          { col: 'horas', rotulo: 'Horas', tipo: 'numero', ajuda: 'Quando cobrança = horas.' },
          { col: 'valor_hora', rotulo: 'Valor da hora', tipo: 'moeda', ajuda: 'Quando cobrança = horas.' },
        ],
        exemplo: [['planejamento', 'Planejamento', 'Levantamento, desenho da rede e lista de compras', 'Documento e diagrama em PDF', 'fechado', '', '', '']],
      },
    ],
    regras: [...REGRAS_COMUNS, 'Importe o catálogo antes: funções e produtos precisam existir.'],
  },
];

export const MODELOS: Record<Bloco, ModeloBloco> = Object.fromEntries(MODELOS_LISTA.map((m) => [m.bloco, m])) as Record<Bloco, ModeloBloco>;
export const BLOCOS: Bloco[] = MODELOS_LISTA.map((m) => m.bloco);

const linhaTabela = (cels: string[]) => `| ${cels.map((c) => c.replace(/\|/g, '/')).join(' | ')} |`;

/** Arquivo .md do modelo, pronto para baixar. */
export function gerarModelo(bloco: Bloco, projeto?: string): string {
  const m = MODELOS[bloco];
  const cab = ['---', `modelo: homelab/${bloco}`, `versao: ${m.versao}`];
  if (bloco !== 'catalogo') cab.push(`projeto: ${projeto || '<nome do projeto>'}`);
  if (m.documento) cab.push('documento: guia', 'titulo: Guia do homelab', 'tipo: guia');
  cab.push('---', '');
  if (m.documento) {
    return [...cab, '# Guia do homelab', '', '## 3. Internet que não cai', '', 'Texto da seção em Markdown…', '', '## 16. Organização e convenções', '', 'Texto da seção…', ''].join('\n');
  }
  const partes = [...cab];
  for (const t of m.tabelas) {
    partes.push(`# ${t.titulo}`, '', linhaTabela(t.campos.map((c) => c.col)), linhaTabela(t.campos.map(() => '---')));
    for (const ex of t.exemplo) partes.push(linhaTabela(t.campos.map((_, i) => ex[i] ?? '')));
    partes.push('');
  }
  return partes.join('\n');
}

/** Prompt para a IA externa transformar o conteúdo bruto no modelo. */
export function gerarPrompt(bloco: Bloco, projeto?: string): string {
  const m = MODELOS[bloco];
  const colunas = m.tabelas.map((t) => [
    `Tabela "# ${t.titulo}" (a chave é ${t.chave.join(' + ')}):`,
    ...t.campos.map((c) => `- ${c.col}${c.obrigatorio ? ' (obrigatório para criar)' : ''}: ${c.ajuda}`),
  ].join('\n')).join('\n\n');
  return [
    `Converta o conteúdo abaixo no modelo de importação "${m.nome}" do módulo Homelab (app MochiMoney).`,
    'Responda somente com o arquivo Markdown, sem explicações antes ou depois, e sem bloco de código em volta.',
    '',
    'Formato:',
    '1. Comece pelo cabeçalho entre linhas "---", exatamente como no modelo.',
    m.documento
      ? '2. Depois, "# Título do documento" e uma seção "## Título" para cada parte, com o texto em Markdown.'
      : '2. Depois, cada tabela começa com a linha "# Título" e segue em tabela Markdown com as colunas na ordem do modelo.',
    '3. Não invente dados: se uma informação não estiver no conteúdo, deixe a célula vazia.',
    '4. Não use o caractere "|" dentro das células.',
    '',
    'Regras:',
    ...m.regras.map((r) => `- ${r}`),
    ...(colunas ? ['', 'Colunas:', colunas] : []),
    '',
    'Modelo (com exemplo):',
    gerarModelo(bloco, projeto),
    '',
    'Conteúdo para converter:',
    '<cole aqui o conteúdo>',
  ].join('\n');
}
