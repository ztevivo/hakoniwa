// Glossário japonês do Homelab (12/11/2026; desenho do Stitch "Glossário japonês (辞 dicionário)" e "Ficha da palavra no
// celular (QR) e balão na tela"). Leituras e significados de dicionário; "No Hakoniwa" diz por que o nome foi escolhido
// ou onde a marca aparece. Dados estáticos e públicos: a mesma lista serve a tela do app, a ficha pública aberta pelo QR
// (/p/glossario/<id>) e o balão das telas.

export type CategoriaPalavra = 'aparelho' | 'marca';
export interface Parte { k: string; s: string }
export interface Palavra {
  id: string;           // romaji, usado no link e no QR
  kanji: string;
  kana: string;         // leitura em hiragana (é o que a voz lê)
  romaji: string;
  silabas: string;      // ex.: "se·ki"
  significado: string;
  noHakoniwa: string;
  categoria: CategoriaPalavra;
  tipo: string;         // rótulo curto do cartão
  mundo?: string;
  partes: Parte[];      // significado de cada caractere
  telas: { nome: string; rota?: string }[];
}

export const PALAVRAS: Palavra[] = [
  { id: 'hakoniwa', kanji: '箱庭', kana: 'はこにわ', romaji: 'hakoniwa', silabas: 'ha·ko·ni·wa', significado: 'jardim em miniatura dentro de uma caixa', noHakoniwa: 'O nome do projeto: a casa inteira como um pequeno mundo organizado.', categoria: 'aparelho', tipo: 'Projeto',
    partes: [{ k: '箱', s: 'caixa' }, { k: '庭', s: 'jardim' }], telas: [{ nome: 'Todas as telas do módulo Homelab' }] },
  { id: 'seki', kanji: '関', kana: 'せき', romaji: 'seki', silabas: 'se·ki', significado: 'barreira, posto de controle', noHakoniwa: 'O roteador com firewall: decide o que passa entre as redes (VLANs) e a internet.', categoria: 'aparelho', tipo: 'Aparelho · Roteador', mundo: 'Rede',
    partes: [{ k: '関', s: 'barreira, ligação' }], telas: [{ nome: 'Mundo Rede', rota: 'guia' }, { nome: 'Etiquetas', rota: 'etiquetas' }, { nome: 'Itens e preços', rota: 'compras' }] },
  { id: 'hashi', kanji: '橋', kana: 'はし', romaji: 'hashi', silabas: 'ha·shi', significado: 'ponte', noHakoniwa: 'O switch que leva cada VLAN aos cômodos e um cabo-tronco ao rack.', categoria: 'aparelho', tipo: 'Aparelho · Switch', mundo: 'Rede',
    partes: [{ k: '橋', s: 'ponte' }], telas: [{ nome: 'Mundo Rede', rota: 'guia' }, { nome: 'Etiquetas', rota: 'etiquetas' }] },
  { id: 'michi', kanji: '道', kana: 'みち', romaji: 'michi', silabas: 'mi·chi', significado: 'caminho', noHakoniwa: 'Os switches dos racks (michi1 e michi2), por onde passa o tráfego entre os servidores.', categoria: 'aparelho', tipo: 'Aparelho · Switch', mundo: 'Rede',
    partes: [{ k: '道', s: 'caminho, estrada' }], telas: [{ nome: 'Mundo Rede', rota: 'guia' }, { nome: 'Etiquetas', rota: 'etiquetas' }] },
  { id: 'kura', kanji: '蔵', kana: 'くら', romaji: 'kura', silabas: 'ku·ra', significado: 'depósito, armazém', noHakoniwa: 'O NAS da casa, onde ficam fotos, filmes e backups.', categoria: 'aparelho', tipo: 'Aparelho · NAS', mundo: 'Armazenamento',
    partes: [{ k: '蔵', s: 'guardar, depósito' }], telas: [{ nome: 'Mundo Rede', rota: 'guia' }, { nome: 'Etiquetas', rota: 'etiquetas' }] },
  { id: 'sensei', kanji: '先生', kana: 'せんせい', romaji: 'sensei', silabas: 'sen·sei', significado: 'professor, mestre', noHakoniwa: 'O Mac mini que roda as IAs da casa e é o computador principal do dono, com a tela no mado.', categoria: 'aparelho', tipo: 'Aparelho · IA', mundo: 'IA',
    partes: [{ k: '先', s: 'antes, à frente' }, { k: '生', s: 'nascer, vida' }], telas: [{ nome: 'Mundo Rede', rota: 'guia' }, { nome: 'Etiquetas', rota: 'etiquetas' }] },
  { id: 'ronin', kanji: '浪人', kana: 'ろうにん', romaji: 'rōnin', silabas: 'rō·nin', significado: 'samurai sem mestre', noHakoniwa: 'O PC de jogos que transmite para as TVs e trabalha de madrugada.', categoria: 'aparelho', tipo: 'Aparelho · PC', mundo: 'Jogos',
    partes: [{ k: '浪', s: 'onda, vagar' }, { k: '人', s: 'pessoa' }], telas: [{ nome: 'Mundo Rede', rota: 'guia' }, { nome: 'Etiquetas', rota: 'etiquetas' }] },
  { id: 'hori', kanji: '堀', kana: 'ほり', romaji: 'hori', silabas: 'ho·ri', significado: 'fosso', noHakoniwa: 'O nobreak de cima, que protege a internet na falta de luz.', categoria: 'aparelho', tipo: 'Aparelho · Nobreak', mundo: 'Energia',
    partes: [{ k: '堀', s: 'fosso, vala' }], telas: [{ nome: 'Mundo Rede', rota: 'guia' }, { nome: 'Etiquetas', rota: 'etiquetas' }] },
  { id: 'ishigaki', kanji: '石垣', kana: 'いしがき', romaji: 'ishigaki', silabas: 'i·shi·ga·ki', significado: 'muralha de pedra', noHakoniwa: 'O nobreak dos racks; pela USB avisa o kura, que desliga tudo em ordem.', categoria: 'aparelho', tipo: 'Aparelho · Nobreak', mundo: 'Energia',
    partes: [{ k: '石', s: 'pedra' }, { k: '垣', s: 'cerca, muro' }], telas: [{ nome: 'Mundo Rede', rota: 'guia' }, { nome: 'Etiquetas', rota: 'etiquetas' }] },
  { id: 'torikomi', kanji: '取込', kana: 'とりこみ', romaji: 'torikomi', silabas: 'to·ri·ko·mi', significado: 'importação, trazer para dentro', noHakoniwa: 'Marca da tela Importar dados.', categoria: 'marca', tipo: 'Marca de tela',
    partes: [{ k: '取', s: 'pegar' }, { k: '込', s: 'pôr dentro' }], telas: [{ nome: 'Importar dados', rota: 'importar' }] },
  { id: 'shogo', kanji: '照合', kana: 'しょうごう', romaji: 'shōgō', silabas: 'shō·gō', significado: 'conferência, comparação', noHakoniwa: 'Marca da etapa “Conferir antes de gravar” da importação.', categoria: 'marca', tipo: 'Marca de tela',
    partes: [{ k: '照', s: 'iluminar, comparar' }, { k: '合', s: 'juntar, combinar' }], telas: [{ nome: 'Importar dados', rota: 'importar' }] },
  { id: 'tenken', kanji: '点検', kana: 'てんけん', romaji: 'tenken', silabas: 'ten·ken', significado: 'inspeção, revisão', noHakoniwa: 'Marca da etapa “Conferir antes de gravar”, ao lado de 照合.', categoria: 'marca', tipo: 'Marca de tela',
    partes: [{ k: '点', s: 'ponto' }, { k: '検', s: 'examinar' }], telas: [{ nome: 'Importar dados', rota: 'importar' }] },
  { id: 'dan', kanji: '段', kana: 'だん', romaji: 'dan', silabas: 'dan', significado: 'degrau, etapa', noHakoniwa: 'Marca do cadastro de nova etapa.', categoria: 'marca', tipo: 'Marca de tela',
    partes: [{ k: '段', s: 'degrau, nível' }], telas: [{ nome: 'Etapas', rota: 'etapas' }] },
  { id: 'atai', kanji: '値', kana: 'あたい', romaji: 'atai', silabas: 'a·ta·i', significado: 'valor, preço', noHakoniwa: 'Marca do registro de preço visto.', categoria: 'marca', tipo: 'Marca de tela',
    partes: [{ k: '値', s: 'valor' }], telas: [{ nome: 'Compras e preços', rota: 'compras' }] },
  { id: 'sho', kanji: '章', kana: 'しょう', romaji: 'shō', silabas: 'shō', significado: 'capítulo', noHakoniwa: 'Marca da nova seção do documento no Guia.', categoria: 'marca', tipo: 'Marca de tela',
    partes: [{ k: '章', s: 'capítulo, emblema' }], telas: [{ nome: 'Guia', rota: 'guia' }] },
  { id: 'mokuroku', kanji: '目録', kana: 'もくろく', romaji: 'mokuroku', silabas: 'mo·ku·ro·ku', significado: 'catálogo, inventário', noHakoniwa: 'Marca do catálogo de produtos.', categoria: 'marca', tipo: 'Marca de tela',
    partes: [{ k: '目', s: 'olho, item' }, { k: '録', s: 'registro' }], telas: [{ nome: 'Catálogo' }] },
  { id: 'anken', kanji: '案件', kana: 'あんけん', romaji: 'anken', silabas: 'an·ken', significado: 'caso, projeto (de trabalho)', noHakoniwa: 'Marca da proposta para o cliente.', categoria: 'marca', tipo: 'Marca de tela',
    partes: [{ k: '案', s: 'plano, proposta' }, { k: '件', s: 'assunto, caso' }], telas: [{ nome: 'Proposta', rota: 'proposta' }] },
  { id: 'ka', kanji: '価', kana: 'か', romaji: 'ka', silabas: 'ka', significado: 'preço, valor', noHakoniwa: 'Marca da tela Preços e datas comerciais (também lido “atai”).', categoria: 'marca', tipo: 'Marca de tela',
    partes: [{ k: '価', s: 'preço, valor' }], telas: [{ nome: 'Datas comerciais', rota: 'datas' }] },
  { id: 'koyomi', kanji: '暦', kana: 'こよみ', romaji: 'koyomi', silabas: 'ko·yo·mi', significado: 'calendário', noHakoniwa: 'Marca do guia “Datas que mexem nos preços”.', categoria: 'marca', tipo: 'Marca de tela',
    partes: [{ k: '暦', s: 'calendário' }], telas: [{ nome: 'Datas comerciais', rota: 'datas' }] },
  { id: 'sumi', kanji: '済', kana: 'すみ', romaji: 'sumi (zumi)', silabas: 'su·mi', significado: 'concluído, resolvido', noHakoniwa: 'Carimbo de importação concluída; depois de outra palavra vira “zumi” (ex.: 処理済み).', categoria: 'marca', tipo: 'Marca de tela',
    partes: [{ k: '済', s: 'terminar, resolver' }], telas: [{ nome: 'Importar dados', rota: 'importar' }] },
  { id: 'ji', kanji: '辞', kana: 'じ', romaji: 'ji', silabas: 'ji', significado: 'palavra; usado em 辞書 (jisho), dicionário', noHakoniwa: 'Marca deste glossário.', categoria: 'marca', tipo: 'Marca de tela',
    partes: [{ k: '辞', s: 'palavra, termo' }], telas: [{ nome: 'Glossário' }] },
];

export const palavraPorId = (id: string) => PALAVRAS.find((p) => p.id === id);
export const palavraPorKanji = (k: string) => PALAVRAS.find((p) => p.kanji === k);

/** Fala a palavra em japonês com a voz do navegador (de graça, sem servidor). Devolve false se o aparelho não tiver voz. */
export function ouvir(p: Palavra): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
  const u = new SpeechSynthesisUtterance(p.kana);
  u.lang = 'ja-JP';
  u.rate = 0.8;
  const voz = window.speechSynthesis.getVoices().find((v) => v.lang?.toLowerCase().startsWith('ja'));
  if (voz) u.voice = voz;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(u);
  return true;
}

export const linkFicha = (id: string, origem?: string) => `${origem ?? (typeof window !== 'undefined' ? window.location.origin : '')}/p/glossario/${id}`;
