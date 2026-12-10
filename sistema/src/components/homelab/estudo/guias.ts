// Estante de guias (nov10): trilhas de estudo e lições do projeto. Desenho: Stitch "Guia · Estante de guias"
// e "Lição Interativa · VLANs" (docs/stitch-telas/homelab-redesign/html/guia-estante.html e licao-vlans.html).
//
// O conteúdo é do projeto hakoniwa: endereços, nomes e aparelhos vêm do Guia e do Manual
// (supabase/seeds/homelab/hakoniwa/docs/). O que é simulação está escrito como simulação.
// Trilha sem lições prontas aparece como "em preparação" com a lista do que vai ter.

import type { Cena } from './cena';
import { EXTRAS, LICOES_REDE } from './licoes/rede';
import { LICOES_RACK } from './licoes/rack';
import { LICOES_SERVIDORES } from './licoes/servidores';
import { LICOES_SEGURANCA } from './licoes/seguranca';
import { LICOES_AUTOMACAO } from './licoes/automacao';
import { LICOES_IA } from './licoes/ia';
import { LICOES_JOGOS } from './licoes/jogos';
import { LICOES_DEVOPS } from './licoes/devops';

export type Nivel = 'Básico' | 'Intermediário' | 'Avançado';
export type CorTrilha = 'indigo' | 'matcha' | 'amber' | 'hanko' | 'indigo-suave' | 'grafite' | 'hanko-escuro';

export interface Trilha {
  slug: string;
  nome: string;
  resumo: string;
  icone: string;
  nivel: Nivel;
  cor: CorTrilha;
  /** Lições previstas que ainda não foram escritas. */
  planejadas?: string[];
}

export interface Quiz {
  pergunta: string;
  opcoes: string[];
  certa: number;
  explicacao: string;
}

export interface Experimente {
  titulo: string;
  rotulo: string;
  de: { texto: string; cor: 'amber' | 'indigo' | 'matcha' | 'hanko' | 'grafite' };
  para: { texto: string; cor: 'amber' | 'indigo' | 'matcha' | 'hanko' | 'grafite' };
  opcoes: { nome: string; destaque: 'hanko' | 'matcha' | 'indigo'; monitor: string; /** aparelho cujo cabo aparece cortado na cena */ corta?: string; linhas: { ok: boolean | null; texto: string }[] }[];
  /** Comando para copiar (o equivalente real, quando existe). */
  comando?: string;
}

export interface Licao {
  /** trilha/slug */
  id: string;
  trilha: string;
  n: number;
  titulo: string;
  curto: string;
  sub: string;
  kanji?: string;
  nivel: Nivel;
  minutos: number;
  resumo: string[];
  acoes?: string[];
  ligacoes: { titulo: string; texto: string; host?: string }[];
  exemplo: { titulo: string; codigo: string; nota: string };
  especificacoes: [string, string][];
  chamada: { titulo: string; texto: string };
  experimente: Experimente;
  quiz: Quiz;
  conceitos: string[];
  fixado: string;
  cena: Cena;
  /** Aba "Por que assim": a decisão do projeto e as alternativas descartadas. */
  decisao?: Decisao;
  /** Aba "Na prática": a configuração real, passo a passo, com a cena acompanhando. */
  pratica?: Pratica;
}

export type Marca = 'ok' | 'nao' | 'meio';
export interface Decisao {
  /** frase da escolha, ex.: "Cudy HS105 versão 3.0 (Easy-Managed), 5 portas de 2,5 Gb com VLAN" */
  escolhido: string;
  data: string;
  adr?: string;
  restricoes: { icone: string; texto: string }[];
  nota: string;
  criterios: string[];
  opcoes: { rotulo: string; nome: string; escolhida?: boolean; valores: [string, Marca][]; descartada?: string }[];
  ganhos: string[];
  custos: string[];
  reavaliar: string[];
  fonte: string;
  secaoGuia?: string;
  ficha?: [string, string][];
  anotacao?: string;
}

export interface PassoPratica {
  titulo: string;
  onde: string[];
  tabela?: { colunas: string[]; linhas: string[][]; destaque?: number };
  itens?: string[];
  porque: string;
  conferir: { titulo?: string; comando?: string; resultado: string };
  erro?: string;
  antes: string;
  depois: string;
  /** aparelho da cena em foco e o balão que aparece nele */
  foco?: { no: string; rotulo: string };
}
export interface Pratica { passos: PassoPratica[] }

export const TRILHAS: Trilha[] = [
  { slug: 'rede', nome: 'Fundamentos de rede', resumo: 'IP, DHCP, DNS, VLAN, NAT e CGNAT', icone: 'lan', nivel: 'Básico', cor: 'indigo' },
  {
    slug: 'hardware', nome: 'Hardware do rack', resumo: 'Racks TT, switch, patch panel, energia, mini PCs, NAS e KVM', icone: 'memory', nivel: 'Básico', cor: 'matcha',
  },
  {
    slug: 'servidores', nome: 'Servidores', resumo: 'Proxmox, TrueNAS, backups, Docker e Caddy', icone: 'dns', nivel: 'Intermediário', cor: 'amber',
  },
  {
    slug: 'ia', nome: 'IA local', resumo: 'Modelos, memória, Ollama, Open WebUI e LiteLLM', icone: 'psychology', nivel: 'Intermediário', cor: 'hanko',
  },
  {
    slug: 'automacao', nome: 'Automação', resumo: 'Zigbee, Matter, Home Assistant e o painel do rack', icone: 'home_iot_device', nivel: 'Básico', cor: 'indigo-suave',
  },
  {
    slug: 'jogos', nome: 'Jogos', resumo: 'Sunshine, Moonlight, Wake on LAN e controles', icone: 'sports_esports', nivel: 'Básico', cor: 'grafite',
  },
  {
    slug: 'seguranca', nome: 'Segurança', resumo: 'Acesso, senhas, Git, atualizações e OPNsense', icone: 'shield_lock', nivel: 'Intermediário', cor: 'hanko-escuro',
  },
  {
    slug: 'devops', nome: 'DevOps', resumo: 'Git, configuração como código, monitoramento e k3s', icone: 'terminal', nivel: 'Avançado', cor: 'amber',
  },
  { slug: 'eletricidade', nome: 'Eletricidade básica', resumo: 'Tensão, potência, autonomia do nobreak', icone: 'bolt', nivel: 'Básico', cor: 'matcha' },
];

/** Livros do projeto (os documentos do Guia, abertos no leitor). */
export const LIVROS: { slug: string; volume: string; titulo: string; texto: string }[] = [
  { slug: 'guia', volume: 'Volume I · Referência', titulo: 'Guia do homelab', texto: 'As decisões do projeto e o porquê delas: rede, servidores, energia, backup e o plano de compras.' },
  { slug: 'estudo', volume: 'Volume II · Fundamentos', titulo: 'Estudo do homelab', texto: 'Por que cada sistema existe e como tudo se liga: rede, energia, backup, virtualização, serviços e rotinas.' },
  { slug: 'starlink', volume: 'Manual · Contingência WAN', titulo: 'Starlink no homelab', texto: 'Internet reserva na WAN 2 do seki: bypass, CGNAT, failover e o plano Modo Espera.' },
  { slug: 'estudo-ia', volume: 'Estudo · IA da casa', titulo: 'IA local no homelab', texto: 'Como a IA da casa funciona: Ollama, LiteLLM e Open WebUI, as IAs por pessoa, conversas, limites e qual Mac mini comprar.' },
  { slug: 'ia-local', volume: 'Catálogo · IA local', titulo: 'IA local: o que roda', texto: 'Todos os modelos grátis de 2026, de 1B a 3T: o que cabe no Mac mini M6 de 32 GB, a que velocidade e para quê.' },
  { slug: 'manual', volume: 'Runbooks · Operação', titulo: 'Manual do homelab', texto: 'Um manual por aparelho e por software: como liga, configuração, manutenção e problemas comuns.' },
];

// ---------- Cenas reaproveitadas ----------

const SEKI = { id: 'seki', forma: 'roteador', x: 350, y: 85, titulo: 'roteador seki', linhas: ['192.168.10.1 · ER706W'], cor: 'indigo', lado: 'esq' } as const;
const HASHI = { id: 'hashi', forma: 'switch', x: 350, y: 215, titulo: 'switch hashi (ES205G)', linhas: ['192.168.10.4 · 802.1Q'], cor: 'indigo', lado: 'dir' } as const;
const KURA = { id: 'kura', forma: 'servidor', x: 140, y: 345, titulo: 'servidor kura', linhas: ['192.168.10.10', 'VLAN 10 (servidores)'], cor: 'indigo', lado: 'baixo' } as const;
const M6 = { id: 'm6', forma: 'lampada', x: 350, y: 372, titulo: 'Hub M6 (Zigbee)', linhas: ['192.168.20.x', 'VLAN 20 (IoT)'], cor: 'amber', lado: 'baixo' } as const;
const CEL = { id: 'cel', forma: 'celular', x: 560, y: 345, titulo: 'Celular', linhas: ['192.168.30.x (DHCP)', 'VLAN 30 (pessoal)'], cor: 'matcha', lado: 'baixo' } as const;

// ---------- Lições ----------

const LICOES_BASE: Licao[] = [
  {
    id: 'rede/ip', trilha: 'rede', n: 1, titulo: 'Endereço IP e máscara', curto: 'Endereço IP', sub: 'IPv4, máscaras e CIDR', kanji: '住所', nivel: 'Básico', minutos: 12,
    resumo: [
      'Cada aparelho da rede tem um **endereço IP**, como 192.168.10.10 (o kura). São quatro números de 0 a 255, e o começo diz em que rede ele está.',
      'A **máscara** separa a parte da rede da parte do aparelho. No hakoniwa todas as redes são **/24** (255.255.255.0): os três primeiros números são a rede e o último é o aparelho. 192.168.10.x é a VLAN 10; 192.168.20.x é a VLAN 20.',
      'Dois aparelhos da mesma /24 conversam direto. Para falar com outra rede, o pacote vai ao **gateway**, o seki (192.168.10.1 na VLAN 10), que decide se deixa passar.',
    ],
    acoes: ['Clique num aparelho da maquete para ver o endereço dele', 'Troque a máscara abaixo e veja quem fica na mesma rede'],
    ligacoes: [
      { titulo: 'seki', texto: 'Gateway de cada VLAN: 192.168.10.1, 192.168.20.1, 192.168.30.1 e 192.168.40.1.', host: 'seki' },
      { titulo: 'kura', texto: 'IP fixo 192.168.10.10, reservado no seki.', host: 'kura' },
      { titulo: 'brabinho', texto: '192.168.10.11; os contêineres dele têm IPs próprios (.20 a .24).', host: 'brabinho' },
    ],
    exemplo: { titulo: 'Ver o seu IP no Linux', codigo: '$ ip -4 addr show\ninet 192.168.10.10/24 brd 192.168.10.255\n\n# /24 = 255.255.255.0 → 254 endereços úteis (.1 a .254)', nota: 'O /24 depois do IP é a máscara escrita no formato CIDR.' },
    especificacoes: [['Formato', 'IPv4, 32 bits'], ['Máscara das VLANs', '/24 (255.255.255.0)'], ['Endereços úteis por VLAN', '254'], ['Faixa privada usada', '192.168.0.0/16'], ['Gateway', 'sempre o .1 de cada VLAN (seki)']],
    chamada: { titulo: 'Como ler 192.168.10.10/24', texto: 'Os 24 primeiros bits (192.168.10) são a rede; os 8 últimos (.10) são o aparelho. Por isso o kura (.10) e o brabinho (.11) estão na mesma rede, e o celular (192.168.30.x) não.' },
    experimente: {
      titulo: 'Máscara', rotulo: 'Mesma rede que o kura (192.168.10.10)?', de: { texto: 'kura .10.10', cor: 'indigo' }, para: { texto: 'aparelho', cor: 'grafite' },
      opcoes: [
        { nome: '/24', destaque: 'indigo', monitor: 'calculadora de rede', linhas: [{ ok: true, texto: 'brabinho 192.168.10.11 → mesma rede (192.168.10.0/24)' }, { ok: false, texto: 'celular 192.168.30.x → outra rede: passa pelo seki' }, { ok: null, texto: 'Rede 192.168.10.0 · 254 aparelhos possíveis.' }] },
        { nome: '/28', destaque: 'hanko', monitor: 'calculadora de rede', linhas: [{ ok: true, texto: 'brabinho 192.168.10.11 → mesma rede (192.168.10.0/28)' }, { ok: false, texto: 'sensei 192.168.10.12 → mesma rede, mas a casa usa /24' }, { ok: null, texto: '/28 só tem 14 endereços: .1 a .14. O apps (.22) ficaria de fora.' }] },
      ],
      comando: 'ipcalc 192.168.10.10/24',
    },
    quiz: { pergunta: 'O celular (192.168.30.x) quer abrir o kura (192.168.10.10). Por onde passa o pacote?', opcoes: ['Direto, porque os dois começam com 192.168', 'Pelo gateway seki, porque estão em redes /24 diferentes', 'Pelo DNS, que entrega o pacote ao kura'], certa: 1, explicacao: 'Com /24, 192.168.30 e 192.168.10 são redes diferentes. Quem liga as duas é o gateway, o seki.' },
    conceitos: ['IPv4 (4 números)', 'Máscara /24', 'Gateway .1'], fixado: 'Você sabe ler um IP com máscara e entende por que o seki está no meio de redes diferentes.',
    cena: { nos: [SEKI, HASHI, KURA, { ...CEL }, { id: 'brabinho', forma: 'servidor', x: 350, y: 372, titulo: 'brabinho', linhas: ['192.168.10.11', 'VLAN 10'], cor: 'indigo', lado: 'baixo' }], ligas: [{ de: 'seki', para: 'hashi', cor: 'indigo', tronco: true }, { de: 'hashi', para: 'kura', cor: 'indigo', tag: '/24 · .10' }, { de: 'hashi', para: 'brabinho', cor: 'indigo', tag: '/24 · .11' }, { de: 'hashi', para: 'cel', cor: 'matcha', tag: '/24 · .30' }], rotuloTronco: 'GATEWAY .1', marcas: ['CANVAS: REDE 192.168.0.0/16', 'MÁSCARA: /24 POR VLAN', 'GATEWAY: SEKI'] },
  },
  {
    id: 'rede/dhcp', trilha: 'rede', n: 2, titulo: 'DHCP e o DORA', curto: 'DHCP e DORA', sub: 'Atribuição dinâmica', kanji: '配布', nivel: 'Básico', minutos: 10,
    resumo: [
      'Quando o celular entra no Wi-Fi, ele ainda não tem endereço. Ele grita para a rede inteira (broadcast) pedindo um: é o **DHCP**.',
      'São quatro mensagens, o **DORA**: Discover ("alguém me dá um IP?"), Offer (o seki oferece um livre), Request ("quero esse") e Ack (confirmado). Junto do IP vêm o gateway, o DNS e o domínio lan.exemplo.com.br.',
      'Servidores não podem mudar de endereço. Por isso o kura, o brabinho e os outros têm **reserva de IP** no seki: o DHCP sempre entrega o mesmo IP para o mesmo aparelho.',
    ],
    acoes: ['Clique no celular para ver o pedido de endereço', 'Ligue e desligue a reserva abaixo'],
    ligacoes: [
      { titulo: 'seki', texto: 'Servidor DHCP de cada VLAN, com os IPs reservados dos servidores.', host: 'seki' },
      { titulo: 'kura', texto: 'Reserva 192.168.10.10 no seki, pelo MAC da placa de rede.', host: 'kura' },
    ],
    exemplo: { titulo: 'Oferta do seki (o que o celular recebe)', codigo: 'IP oferecido   192.168.30.x\nMáscara        255.255.255.0 (/24)\nGateway        192.168.30.1\nDNS            192.168.10.21 e 192.168.10.10 (AdGuards)\nDomínio        lan.exemplo.com.br\nValidade       24 h (renova em 12 h)', nota: 'Dados da história "Celular entra no Wi-Fi" do Mundo Rede.' },
    especificacoes: [['Transporte', 'UDP 67 (servidor) e 68 (cliente)'], ['Mensagens', 'Discover, Offer, Request, Ack'], ['Servidor', 'seki, um por VLAN'], ['Validade', '24 h, renova na metade'], ['Reservas', 'servidores, switches e KVM']],
    chamada: { titulo: 'Por que o primeiro pedido vai para todos', texto: 'Sem IP, o celular não sabe quem é o servidor. Ele manda de 0.0.0.0 para 255.255.255.255 (todos). O switch hashi entrega o grito a todos da mesma VLAN, e só o seki responde.' },
    experimente: {
      titulo: 'Reserva de IP', rotulo: 'kura liga depois de uma falta de luz', de: { texto: 'kura', cor: 'indigo' }, para: { texto: 'DHCP do seki', cor: 'matcha' },
      opcoes: [
        { nome: 'COM RESERVA', destaque: 'matcha', monitor: 'log do DHCP', linhas: [{ ok: true, texto: 'kura (MAC reservado) → ACK 192.168.10.10' }, { ok: true, texto: 'fotos.lan.exemplo.com.br continua abrindo' }, { ok: null, texto: 'O AdGuard e o Caddy apontam para o mesmo IP de sempre.' }] },
        { nome: 'SEM RESERVA', destaque: 'hanko', monitor: 'log do DHCP', corta: 'kura', linhas: [{ ok: false, texto: 'kura → ACK 192.168.10.1xx (qualquer IP livre)' }, { ok: false, texto: 'Caddy → 192.168.10.10:2283 não responde' }, { ok: null, texto: 'Simulação: sem reserva, o servidor pode voltar com outro IP.' }] },
      ],
    },
    quiz: { pergunta: 'Por que os servidores têm reserva de IP no seki?', opcoes: ['Para o DHCP ficar mais rápido', 'Porque os nomes e serviços da casa apontam para um IP fixo', 'Porque o DHCP não funciona na VLAN 10'], certa: 1, explicacao: 'O AdGuard, o Caddy e as pastas de rede usam os IPs da tabela do Guia. Se o IP mudasse, tudo quebraria.' },
    conceitos: ['DORA', 'Broadcast UDP 67/68', 'Reserva de IP'], fixado: 'Você sabe como um aparelho ganha endereço e por que os servidores têm IP reservado.',
    cena: { nos: [SEKI, HASHI, KURA, M6, CEL], ligas: [{ de: 'seki', para: 'hashi', cor: 'indigo', tronco: true }, { de: 'hashi', para: 'kura', cor: 'indigo', tag: 'reserva' }, { de: 'hashi', para: 'm6', cor: 'amber', tag: 'DHCP' }, { de: 'hashi', para: 'cel', cor: 'matcha', tag: 'DORA' }], rotuloTronco: 'DHCP (UDP 67)', marcas: ['SERVIDOR DHCP: SEKI', 'MENSAGENS: D · O · R · A', 'VALIDADE: 24 H'] },
  },
  {
    id: 'rede/dns', trilha: 'rede', n: 3, titulo: 'DNS e o AdGuard', curto: 'DNS e AdGuard', sub: 'Nomes viram endereços', kanji: '名前', nivel: 'Básico', minutos: 12,
    resumo: [
      'Ninguém decora IP. O **DNS** traduz nomes em endereços: fotos.lan.exemplo.com.br vira 192.168.10.22.',
      'Na casa, quem responde é o **AdGuard Home**, no LXC rede do brabinho (192.168.10.21), com uma cópia reserva no kura. Ele tem uma regra: todo *.lan.exemplo.com.br aponta para o **Caddy** (192.168.10.22), que encaminha ao serviço certo.',
      'O AdGuard também **bloqueia anúncios**: responde 0.0.0.0 para domínios de propaganda. O que ele não sabe, pergunta lá fora por DNS criptografado (DoH).',
    ],
    acoes: ['Clique no brabinho para ver quem responde o DNS', 'Desligue o AdGuard abaixo e veja o que acontece'],
    ligacoes: [
      { titulo: 'brabinho', texto: 'LXC rede (192.168.10.21): AdGuard principal.', host: 'brabinho' },
      { titulo: 'kura', texto: 'AdGuard reserva, sincronizado a cada 10 min.', host: 'kura' },
    ],
    exemplo: { titulo: 'Perguntar ao AdGuard', codigo: '$ dig +short fotos.lan.exemplo.com.br @192.168.10.21\n192.168.10.22\n\n$ dig +short ads.exemplo.com @192.168.10.21\n0.0.0.0', nota: 'O primeiro é a reescrita da casa; o segundo, um domínio da lista de bloqueio.' },
    especificacoes: [['Porta', 'UDP/TCP 53'], ['Principal', 'LXC rede, 192.168.10.21'], ['Reserva', 'kura, 192.168.10.10'], ['Reescrita', '*.lan.exemplo.com.br → 192.168.10.22'], ['Lá fora', 'DNS over HTTPS (1.1.1.1)'], ['Visitas', 'AdGuard DNS público 94.140.14.14']],
    chamada: { titulo: 'Dois AdGuards', texto: 'O DHCP entrega dois DNS: 192.168.10.21 e 192.168.10.10. Se o brabinho reiniciar, os aparelhos perguntam ao kura e a casa continua navegando.' },
    experimente: {
      titulo: 'AdGuard', rotulo: 'Celular abre fotos.lan.exemplo.com.br', de: { texto: 'celular', cor: 'matcha' }, para: { texto: 'DNS', cor: 'indigo' },
      opcoes: [
        { nome: 'BRABINHO NO AR', destaque: 'matcha', monitor: 'consultas DNS', linhas: [{ ok: true, texto: 'celular → 192.168.10.21:53 A fotos.lan… = 192.168.10.22' }, { ok: false, texto: 'celular → ads.exemplo.com = 0.0.0.0 (bloqueado)' }, { ok: null, texto: 'Resposta da reescrita local, TTL 300 s.' }] },
        { nome: 'BRABINHO FORA', destaque: 'hanko', monitor: 'consultas DNS', corta: 'brabinho', linhas: [{ ok: false, texto: 'celular → 192.168.10.21:53 sem resposta' }, { ok: true, texto: 'celular → 192.168.10.10:53 (kura) = 192.168.10.22' }, { ok: null, texto: 'Simulação: o DNS reserva no kura responde; o Caddy também está no brabinho, então o site não abre até ele voltar.' }] },
      ],
      comando: 'dig fotos.lan.exemplo.com.br @192.168.10.21',
    },
    quiz: { pergunta: 'Para onde aponta qualquer nome *.lan.exemplo.com.br?', opcoes: ['Para o IP de cada aparelho', 'Para o Caddy, em 192.168.10.22', 'Para a Cloudflare'], certa: 1, explicacao: 'O AdGuard reescreve todos para o Caddy, que sabe para qual serviço encaminhar e cuida do HTTPS.' },
    conceitos: ['DNS porta 53', 'Reescrita para o Caddy', 'Bloqueio de anúncios'], fixado: 'Você entende como um nome da casa vira endereço e por que existem dois AdGuards.',
    cena: { nos: [SEKI, HASHI, { id: 'brabinho', forma: 'servidor', x: 140, y: 345, titulo: 'brabinho · AdGuard', linhas: ['192.168.10.21:53', 'LXC rede'], cor: 'indigo', lado: 'baixo' }, { id: 'kura', forma: 'servidor', x: 350, y: 372, titulo: 'kura · reserva', linhas: ['192.168.10.10:53', 'AdGuard 2'], cor: 'amber', lado: 'baixo' }, CEL], ligas: [{ de: 'seki', para: 'hashi', cor: 'indigo', tronco: true }, { de: 'hashi', para: 'brabinho', cor: 'indigo', tag: 'DNS 53' }, { de: 'hashi', para: 'kura', cor: 'amber', tag: 'reserva' }, { de: 'hashi', para: 'cel', cor: 'matcha', tag: 'pergunta' }], rotuloTronco: 'VLAN 30 → 10', marcas: ['RESOLVER: ADGUARD HOME', 'REESCRITA: *.LAN → CADDY', 'TTL: 300 S'] },
  },
  {
    id: 'rede/vlans', trilha: 'rede', n: 4, titulo: 'VLANs: várias redes num só cabo', curto: 'VLANs 802.1Q', sub: 'Isolamento virtual', kanji: '仮想LAN', nivel: 'Básico', minutos: 18,
    resumo: [
      'Comprar um switch para cada rede seria caro e ocuparia o rack. Uma **VLAN (Virtual Local Area Network)** divide um único switch em vários switches virtuais, isolados entre si.',
      'Com o padrão **IEEE 802.1Q**, o switch coloca uma etiqueta de 4 bytes no quadro, logo depois do endereço MAC de origem. Dentro dela vai o **VLAN ID (VID)**: 10 servidores, 20 IoT, 30 pessoal, 40 visitas e 50 laboratório.',
      'Assim, o hub M6 (VLAN 20) não enxerga a interface do kura nem o cofre de senhas (VLAN 10), mesmo ligados à mesma caixa física. Para cruzar de uma VLAN para outra, o pacote passa pelo firewall do seki.',
    ],
    acoes: ['Clique num aparelho da maquete para ver a VLAN dele', 'Troque a regra do firewall abaixo para testar o isolamento'],
    ligacoes: [
      { titulo: 'seki → hashi', texto: 'Porta 1 do hashi: VLANs 10, 20, 30 e 40, com etiqueta (tronco).', host: 'hashi' },
      { titulo: 'hashi → rack', texto: 'Porta 4: 10, 20 e 30 com etiqueta até o michi1.', host: 'michi1' },
      { titulo: 'hub M6', texto: 'Porta 5 do hashi: VLAN 20 sem etiqueta (acesso).', host: 'hashi' },
      { titulo: 'kura', texto: 'Porta 2 do michi1: só a VLAN 10, sem etiqueta.', host: 'kura' },
    ],
    exemplo: { titulo: 'Portas do hashi (Omada)', codigo: 'Porta 1  seki         tagged   10,20,30,40\nPorta 2  Sala (TV)    untagged 30\nPorta 3  Suíte (TV)   untagged 30\nPorta 4  Escritório   tagged   10,20,30\nPorta 5  Hub M6       untagged 20', nota: 'Tagged = leva a etiqueta (tronco). Untagged = a etiqueta sai antes de entregar ao aparelho (acesso).' },
    especificacoes: [['Padrão', 'IEEE 802.1Q'], ['Tamanho da etiqueta', '4 bytes (32 bits)'], ['VLAN ID', '12 bits: 1 a 4094'], ['VLANs da casa', '10, 20, 30, 40 e 50'], ['Firewall entre VLANs', 'seki (a 50 fica atrás do OPNsense)']],
    chamada: { titulo: 'O padrão IEEE 802.1Q no cabo tronco', texto: 'No cabo físico entre o roteador seki e o switch hashi, os pacotes das redes coexistem. O cabeçalho ganha uma etiqueta de 4 bytes com o VLAN ID (10, 20 ou 30). Quando o quadro chega à porta de destino (modo acesso), a etiqueta é removida antes de entregar o sinal ao aparelho.' },
    experimente: {
      titulo: 'Regra de firewall', rotulo: 'Definição de tráfego entre VLANs:', de: { texto: 'VLAN 20 (IoT)', cor: 'amber' }, para: { texto: 'VLAN 10 (NAS)', cor: 'indigo' },
      opcoes: [
        { nome: 'BLOQUEAR', destaque: 'hanko', monitor: 'tcpdump vlan', corta: 'm6', linhas: [{ ok: false, texto: 'hub M6 192.168.20.x → kura 192.168.10.10:443 [descartado pela regra do seki]' }, { ok: true, texto: 'celular 192.168.30.x → kura 192.168.10.10:443 [permitido, conexão estabelecida]' }, { ok: null, texto: '0 broadcasts vazados entre domínios L2 isolados.' }] },
        { nome: 'PERMITIR', destaque: 'matcha', monitor: 'tcpdump vlan', linhas: [{ ok: true, texto: 'hub M6 192.168.20.x → kura 192.168.10.10:443 [permitido]' }, { ok: true, texto: 'celular 192.168.30.x → kura 192.168.10.10:443 [permitido]' }, { ok: null, texto: 'Simulação: assim um aparelho IoT invadido alcançaria os servidores. O plano da casa bloqueia.' }] },
      ],
      comando: 'tcpdump -i eth0 -e vlan',
    },
    quiz: { pergunta: 'Por que o hub M6 (IoT) não deve ter acesso direto ao NAS kura?', opcoes: ['Aparelhos IoT usam muita banda e podem esgotar as portas do NAS.', 'Aparelhos IoT raramente recebem correções de segurança; isolá-los impede que uma invasão alcance arquivos críticos.', 'O 802.1Q desliga sozinho aparelhos que usam Wi-Fi compartilhado.'], certa: 1, explicacao: 'O isolamento é de segurança: a VLAN 20 fica fora dos servidores, e só o Home Assistant tem uma placa nela para achar o M6.' },
    conceitos: ['Tag 802.1Q (4 bytes)', 'Isolamento de sub-redes (VLAN 10/20/30)', 'Regras de firewall entre VLANs'], fixado: 'Você separou a casa em redes e bloqueou a IoT de chegar aos servidores. Cada quadro agora carrega uma etiqueta de 12 bits indicando seu domínio de confiança.',
    cena: { nos: [SEKI, HASHI, KURA, M6, CEL], ligas: [{ de: 'seki', para: 'hashi', cor: 'indigo', tronco: true }, { de: 'hashi', para: 'kura', cor: 'indigo', tag: 'tag: 10' }, { de: 'hashi', para: 'm6', cor: 'amber', tag: 'tag: 20' }, { de: 'hashi', para: 'cel', cor: 'matcha', tag: 'tag: 30' }], rotuloTronco: 'TRONCO (802.1Q)', marcas: ['CANVAS: AXIS X:30° Y:150° Z:90°', 'ENCODER: 802.1Q ETHERNET FRAME', 'VLAN_TAG_SIZE: 32_BITS (4_OCTETS)'] },
  },
  {
    id: 'rede/firewall', trilha: 'rede', n: 5, titulo: 'Firewall entre VLANs', curto: 'Entre VLANs', sub: 'Roteamento e regras', kanji: '関所', nivel: 'Básico', minutos: 12,
    resumo: [
      'As VLANs só se falam passando pelo **seki**, que é roteador e firewall. Ele decide, regra por regra, quem pode ir aonde.',
      'O plano da casa: a rede **pessoal (30)** acessa os servidores (10); a **IoT (20)** não acessa nada da casa; as **visitas (40)** só vão à internet, e o Wi-Fi delas isola um convidado do outro.',
      'A **VLAN 50**, do laboratório, nem passa pelo seki: fica atrás do OPNsense (VM mon no brabinho), que bloqueia as redes da casa e só deixa sair para a internet.',
    ],
    acoes: ['Clique no seki para ver as regras', 'Mude a origem abaixo e veja a decisão do firewall'],
    ligacoes: [
      { titulo: 'seki', texto: 'Firewall das VLANs 10, 20, 30 e 40.', host: 'seki' },
      { titulo: 'brabinho', texto: 'VM mon (OPNsense): firewall da VLAN 50, 192.168.50.1.', host: 'brabinho' },
    ],
    exemplo: { titulo: 'Regras do seki (resumo do Guia)', codigo: 'VLAN 30 pessoal  → VLAN 10   permitir\nVLAN 30 pessoal  → internet  permitir\nVLAN 20 IoT      → casa      bloquear\nVLAN 40 visitas  → casa      bloquear\nVLAN 40 visitas  → internet  permitir', nota: 'A ordem importa: a primeira regra que combina decide.' },
    especificacoes: [['Firewall da casa', 'seki (ER706W)'], ['Firewall do laboratório', 'OPNsense, VM mon'], ['Padrão', 'bloquear o que não foi liberado'], ['Registro', 'log do firewall do seki']],
    chamada: { titulo: 'Visitas só com internet', texto: 'Do Wi-Fi de visitas, um pedido a \\\\192.168.10.10 (SMB, porta 445) é descartado no seki e nunca chega ao rack. Para a internet está tudo liberado.' },
    experimente: {
      titulo: 'Decisão do firewall', rotulo: 'Pedido para o kura (192.168.10.10:445)', de: { texto: 'origem', cor: 'grafite' }, para: { texto: 'VLAN 10 (kura)', cor: 'indigo' },
      opcoes: [
        { nome: 'VISITA (40)', destaque: 'hanko', monitor: 'log do firewall', corta: 'visita', linhas: [{ ok: false, texto: 'visita 192.168.40.x → 192.168.10.10:445 [VLAN 40 → casa: bloquear]' }, { ok: true, texto: 'visita 192.168.40.x → internet :443 [permitido]' }, { ok: null, texto: 'O pacote é descartado no seki.' }] },
        { nome: 'PESSOAL (30)', destaque: 'matcha', monitor: 'log do firewall', linhas: [{ ok: true, texto: 'celular 192.168.30.x → 192.168.10.10:445 [VLAN 30 → 10: permitir]' }, { ok: null, texto: 'As pastas do kura abrem pelo nome kura.lan.exemplo.com.br.' }] },
      ],
    },
    quiz: { pergunta: 'O que uma visita no Wi-Fi da VLAN 40 consegue acessar?', opcoes: ['A internet e as pastas do kura', 'Só a internet', 'Tudo, se souber o IP'], certa: 1, explicacao: 'A regra do seki bloqueia a VLAN 40 para as redes da casa e libera só a internet.' },
    conceitos: ['Roteamento entre VLANs', 'Regra de bloqueio', 'VLAN 50 atrás do OPNsense'], fixado: 'Você sabe quem decide a passagem entre redes e quais são as regras da casa.',
    cena: { nos: [SEKI, HASHI, KURA, { id: 'visita', forma: 'celular', x: 350, y: 372, titulo: 'Visita', linhas: ['192.168.40.x', 'VLAN 40 (visitas)'], cor: 'hanko', lado: 'baixo' }, CEL], ligas: [{ de: 'seki', para: 'hashi', cor: 'indigo', tronco: true }, { de: 'hashi', para: 'kura', cor: 'indigo', tag: 'VLAN 10' }, { de: 'hashi', para: 'visita', cor: 'hanko', tag: 'bloqueado' }, { de: 'hashi', para: 'cel', cor: 'matcha', tag: 'permitido' }], rotuloTronco: 'FIREWALL SEKI', marcas: ['ACL: GATEWAY SEKI', 'PADRÃO: BLOQUEAR', 'LOG: ATIVO'] },
  },
  {
    id: 'rede/nat', trilha: 'rede', n: 6, titulo: 'NAT e CGNAT', curto: 'NAT e CGNAT', sub: 'Saída para a internet', kanji: '変換', nivel: 'Básico', minutos: 12,
    resumo: [
      'Os IPs 192.168.x.x não existem na internet. Na saída, o seki troca o IP interno pelo dele na WAN 1: é o **NAT**.',
      'O Nokia da operadora faz uma segunda troca, para o IP da Você Telecom, que pode ser **compartilhado com outros clientes (CGNAT)**. Por isso ninguém de fora consegue abrir uma conexão direta para dentro de casa.',
      'A Starlink, na WAN 2, também usa CGNAT (100.64.x.x). A saída para entrar em casa pela rua é o Tailscale, na próxima lição.',
    ],
    acoes: ['Clique no seki para ver as duas WANs', 'Troque a WAN abaixo e veja o endereço de saída'],
    ligacoes: [
      { titulo: 'seki', texto: 'WAN 1: Nokia (fibra 400 Mb, DMZ). WAN 2: Starlink Mini, em bypass.', host: 'seki' },
    ],
    exemplo: { titulo: 'O caminho de um pedido', codigo: 'celular   192.168.30.x : 52300\n  ↓ NAT no seki\nWAN 1     IP da WAN 1 : 40122\n  ↓ NAT no Nokia (CGNAT)\ninternet  IP da operadora → www.exemplo.com.br:443', nota: 'Da história "Site com anúncio" do Mundo Rede.' },
    especificacoes: [['NAT 1', 'seki (WAN 1 ou WAN 2)'], ['NAT 2', 'Nokia, para o IP da operadora'], ['CGNAT', 'IP público compartilhado'], ['Starlink', '100.64.x.x (CGNAT)'], ['Portas abertas', 'nenhuma: acesso de fora pelo Tailscale']],
    chamada: { titulo: 'Por que não abrir portas', texto: 'Com CGNAT, abrir porta no seki não adianta: o IP público nem é só da casa. E nem é preciso: o Tailscale atravessa os dois NATs sem expor nada.' },
    experimente: {
      titulo: 'Saída para a internet', rotulo: 'Celular abre um site', de: { texto: 'VLAN 30', cor: 'matcha' }, para: { texto: 'internet', cor: 'grafite' },
      opcoes: [
        { nome: 'WAN 1 (FIBRA)', destaque: 'indigo', monitor: 'tabela NAT', linhas: [{ ok: true, texto: '192.168.30.x:52300 → IP da WAN 1:40122 → IP da operadora' }, { ok: null, texto: 'Fibra de 400 Mb pela DMZ do Nokia.' }] },
        { nome: 'WAN 2 (STARLINK)', destaque: 'hanko', monitor: 'tabela NAT', linhas: [{ ok: true, texto: '192.168.30.x:52300 → WAN 2 → 100.64.x.x (CGNAT Starlink)' }, { ok: null, texto: 'No plano Modo Espera, ~0,5 Mbps: mensagens e Tailscale funcionam; vídeo não.' }] },
      ],
    },
    quiz: { pergunta: 'Por que ninguém de fora consegue abrir uma conexão direta para o kura?', opcoes: ['Porque o kura não tem IP', 'Porque há dois NATs no caminho, e o IP público é compartilhado (CGNAT)', 'Porque o DNS esconde o kura'], certa: 1, explicacao: 'O seki e o Nokia traduzem os endereços, e o IP da operadora é compartilhado. Sem porta aberta, nada de fora entra.' },
    conceitos: ['NAT no seki', 'CGNAT da operadora', 'Duas WANs'], fixado: 'Você entende o caminho de saída para a internet e por que a casa não abre portas.',
    cena: { nos: [{ id: 'net', forma: 'nuvem', x: 350, y: 70, titulo: 'Internet', linhas: ['IP da operadora (CGNAT)'], cor: 'grafite', lado: 'esq' }, { id: 'seki', forma: 'roteador', x: 350, y: 215, titulo: 'roteador seki', linhas: ['NAT · WAN 1 e WAN 2'], cor: 'indigo', lado: 'dir' }, { id: 'nokia', forma: 'switch', x: 140, y: 345, titulo: 'Nokia (fibra)', linhas: ['WAN 1 · DMZ', '400 Mb'], cor: 'indigo', lado: 'baixo' }, { id: 'star', forma: 'nuvem', x: 350, y: 372, titulo: 'Starlink Mini', linhas: ['WAN 2 · bypass', '100.64.x.x'], cor: 'hanko', lado: 'baixo' }, CEL], ligas: [{ de: 'net', para: 'seki', cor: 'grafite', tronco: true }, { de: 'seki', para: 'nokia', cor: 'indigo', tag: 'WAN 1' }, { de: 'seki', para: 'star', cor: 'hanko', tag: 'WAN 2' }, { de: 'seki', para: 'cel', cor: 'matcha', tag: 'LAN' }], rotuloTronco: 'NAT + CGNAT', marcas: ['WAN 1: FIBRA (NOKIA)', 'WAN 2: STARLINK MINI', 'PORTAS ABERTAS: 0'] },
  },
  {
    id: 'rede/tailscale', trilha: 'rede', n: 7, titulo: 'Tailscale: entrar em casa pela rua', curto: 'CGNAT e túneis', sub: 'Tailscale (WireGuard)', kanji: '通路', nivel: 'Básico', minutos: 14,
    resumo: [
      'O **Tailscale** cria uma rede privada entre os seus aparelhos usando **WireGuard**. Os dois lados abrem caminho ao mesmo tempo (hole punching) e atravessam os NATs; se não der, passam por um retransmissor (DERP), sempre criptografados.',
      'Em casa, o Tailscale roda no **LXC rede** do brabinho como **roteador de sub-rede**: anuncia 192.168.10.0/24, então o celular na rua alcança os servidores como se estivesse em casa.',
      'O DNS do Tailscale aponta para o AdGuard (split DNS), e os mesmos nomes funcionam fora: painel.lan.exemplo.com.br abre no 4G.',
    ],
    acoes: ['Clique no brabinho para ver o roteador de sub-rede', 'Troque o caminho abaixo: direto ou retransmitido'],
    ligacoes: [
      { titulo: 'brabinho', texto: 'LXC rede (192.168.10.21): Tailscale como roteador de sub-rede.', host: 'brabinho' },
      { titulo: 'sensei', texto: 'Tailscale reserva, direto no Mac.', host: 'sensei' },
    ],
    exemplo: { titulo: 'No LXC rede', codigo: '$ tailscale up --advertise-routes=192.168.10.0/24\n# libere a rota no painel do Tailscale\n# DNS: 192.168.10.21, só para lan.exemplo.com.br', nota: 'O LXC precisa do /dev/net/tun liberado (Guia, seção 21).' },
    especificacoes: [['Protocolo', 'WireGuard (UDP 41641)'], ['Criptografia', 'ChaCha20-Poly1305'], ['Rota anunciada', '192.168.10.0/24'], ['DNS', 'AdGuard 192.168.10.21 (split DNS)'], ['Reserva', 'servidor WireGuard do seki']],
    chamada: { titulo: 'Atenção no Caddy', texto: 'Quem chega pelo Tailscale aparece no Caddy com o IP do LXC rede (192.168.10.21). A regra "só administradores" do admin.lan precisa considerar isso.' },
    experimente: {
      titulo: 'Caminho do túnel', rotulo: 'Celular no 4G abre painel.lan', de: { texto: 'celular 4G', cor: 'matcha' }, para: { texto: 'LXC rede', cor: 'indigo' },
      opcoes: [
        { nome: 'DIRETO', destaque: 'matcha', monitor: 'tailscale status', linhas: [{ ok: true, texto: 'celular 100.x → 192.168.10.22:443 via direto (hole punching)' }, { ok: null, texto: 'Menor atraso: os dois NATs foram atravessados.' }] },
        { nome: 'VIA DERP', destaque: 'indigo', monitor: 'tailscale status', linhas: [{ ok: true, texto: 'celular 100.x → 192.168.10.22:443 via relay DERP' }, { ok: null, texto: 'Funciona, com mais atraso. A criptografia continua de ponta a ponta.' }] },
      ],
      comando: 'tailscale status',
    },
    quiz: { pergunta: 'Como o celular na rua alcança 192.168.10.22?', opcoes: ['Por uma porta aberta no seki', 'Pelo túnel do Tailscale, com o LXC rede anunciando 192.168.10.0/24', 'Pelo DNS público'], certa: 1, explicacao: 'O roteador de sub-rede no LXC rede entrega o pacote dentro de casa; nenhuma porta é aberta.' },
    conceitos: ['WireGuard', 'Roteador de sub-rede', 'Split DNS'], fixado: 'Você sabe entrar em casa pela rua sem abrir portas, mesmo com CGNAT.',
    cena: { nos: [{ id: 'fora', forma: 'celular', x: 560, y: 95, titulo: 'Celular na rua', linhas: ['4G · Tailscale'], cor: 'matcha', lado: 'esq' }, { id: 'seki', forma: 'roteador', x: 350, y: 215, titulo: 'roteador seki', linhas: ['NAT (sem porta aberta)'], cor: 'indigo', lado: 'dir' }, { id: 'brabinho', forma: 'servidor', x: 140, y: 345, titulo: 'brabinho · LXC rede', linhas: ['192.168.10.21', 'roteador de sub-rede'], cor: 'indigo', lado: 'baixo' }, { id: 'apps', forma: 'servidor', x: 350, y: 372, titulo: 'LXC apps · Caddy', linhas: ['192.168.10.22:443'], cor: 'amber', lado: 'baixo' }, { id: 'net', forma: 'nuvem', x: 560, y: 345, titulo: 'DERP', linhas: ['retransmissor'], cor: 'grafite', lado: 'baixo' }], ligas: [{ de: 'fora', para: 'seki', cor: 'matcha', tronco: true }, { de: 'seki', para: 'brabinho', cor: 'indigo', tag: 'WireGuard' }, { de: 'brabinho', para: 'apps', cor: 'amber', tag: 'HTTPS' }, { de: 'seki', para: 'net', cor: 'grafite', tag: 'relay' }], rotuloTronco: 'TÚNEL UDP 41641', marcas: ['VPN: TAILSCALE (WIREGUARD)', 'ROTA: 192.168.10.0/24', 'DNS: SPLIT (ADGUARD)'] },
  },
  // ---------- Eletricidade básica ----------
  {
    id: 'eletricidade/potencia', trilha: 'eletricidade', n: 1, titulo: 'Tensão, corrente e potência', curto: 'Potência', sub: 'V, A, W e VA', kanji: '電力', nivel: 'Básico', minutos: 10,
    resumo: [
      'A tomada da casa, em muitas cidades, é de **127 V** (tensão). O aparelho puxa uma **corrente** (A), e a **potência** é o produto das duas: W = V × A.',
      'Nobreak é vendido em **VA**, não em W. O hori é de 720 VA, mas entrega no máximo **360 W**: é o número em watts que importa para a soma dos aparelhos.',
      'Somando as médias do Guia, a parte de cima (seki ~10 W, hashi até 3,1 W) fica muito abaixo do limite do hori, que sobra para segurar a internet na falta de luz.',
    ],
    ligacoes: [
      { titulo: 'hori', texto: 'Intelbras XNB 720 BI: 720 VA / 360 W, saída 120 V, 6 tomadas.' },
      { titulo: 'seki', texto: 'Fonte 12 V / 2 A; 18 a 23 W de pico na versão de 127 V.', host: 'seki' },
      { titulo: 'hashi', texto: 'Fonte de 5 V; até 3,1 W.', host: 'hashi' },
    ],
    exemplo: { titulo: 'Conta rápida', codigo: 'seki   12 V × 2 A  = 24 W (máximo da fonte)\nhashi   até 3,1 W (ficha da TP-Link)\n\nhori: 720 VA × 0,5 (fator de potência) = 360 W', nota: 'O fator de potência de nobreaks de linha como o hori fica perto de 0,5.' },
    especificacoes: [['Tensão da casa', '127 V'], ['Potência', 'W = V × A'], ['hori', '720 VA / 360 W'], ['Média da parte de cima', '~16 W (seki, hashi, hori)']],
    chamada: { titulo: 'VA não é W', texto: 'Ao escolher o ishigaki, some os watts de todos os aparelhos do rack e compare com os watts do nobreak, nunca com os VA.' },
    experimente: {
      titulo: 'Carga no hori', rotulo: 'Quanto o hori segura', de: { texto: 'aparelhos', cor: 'grafite' }, para: { texto: 'hori 360 W', cor: 'matcha' },
      opcoes: [
        { nome: 'PARTE DE CIMA', destaque: 'matcha', monitor: 'soma de potência', linhas: [{ ok: true, texto: 'seki ~10 W + hashi ~3,1 W + Nokia = bem abaixo de 360 W' }, { ok: null, texto: 'Médias do Guia, seção 14 (as do seki e do hori são estimativas).' }] },
        { nome: 'RACK INTEIRO', destaque: 'hanko', monitor: 'soma de potência', linhas: [{ ok: false, texto: 'O rack não vai no hori: tem o ishigaki próprio' }, { ok: null, texto: 'O hori fica no andar de cima, só para a internet.' }] },
      ],
    },
    quiz: { pergunta: 'Um nobreak de 720 VA aguenta quantos watts no hori?', opcoes: ['720 W', '360 W', '127 W'], certa: 1, explicacao: 'A ficha do XNB 720 BI informa 360 W. É esse o limite para a soma dos aparelhos.' },
    conceitos: ['W = V × A', 'VA × W', '127 V'], fixado: 'Você sabe somar a potência dos aparelhos e comparar com o nobreak certo.',
    cena: { nos: [{ id: 'hori', forma: 'servidor', x: 350, y: 85, titulo: 'nobreak hori', linhas: ['720 VA / 360 W'], cor: 'amber', lado: 'esq' }, { id: 'seki', forma: 'roteador', x: 350, y: 215, titulo: 'seki', linhas: ['~10 W (estimativa)'], cor: 'indigo', lado: 'dir' }, { id: 'hashi', forma: 'switch', x: 140, y: 345, titulo: 'hashi', linhas: ['até 3,1 W'], cor: 'indigo', lado: 'baixo' }, { id: 'nokia', forma: 'switch', x: 350, y: 372, titulo: 'Nokia', linhas: ['fibra'], cor: 'grafite', lado: 'baixo' }, { id: 'neo', forma: 'lampada', x: 560, y: 345, titulo: 'Neo Avant', linhas: ['tomada inteligente'], cor: 'amber', lado: 'baixo' }], ligas: [{ de: 'hori', para: 'seki', cor: 'amber', tronco: true }, { de: 'seki', para: 'hashi', cor: 'indigo', tag: 'tomada 2' }, { de: 'seki', para: 'nokia', cor: 'grafite', tag: 'tomada' }, { de: 'seki', para: 'neo', cor: 'amber', tag: 'Wi-Fi' }], rotuloTronco: 'TOMADA 1 (HORI)', marcas: ['REDE ELÉTRICA: 127 V', 'NOBREAK: HORI 360 W', 'ANDAR DE CIMA'] },
  },
  {
    id: 'eletricidade/consumo', trilha: 'eletricidade', n: 2, titulo: 'Consumo 24/7 e a conta de luz', curto: 'kWh e tarifa', sub: 'Quanto custa ficar ligado', kanji: '電気代', nivel: 'Básico', minutos: 10,
    resumo: [
      'O que pesa na conta é a **energia**: potência × tempo, em **kWh**. Um aparelho de 10 W ligado o mês todo gasta 10 × 24 × 30 = 7,2 kWh.',
      'Pela fatura de outubro de 2026 da distribuidora de energia, o kWh com tributos custa **R$ 1,11** na bandeira verde. Então 10 W o mês todo custam cerca de R$ 8.',
      'Com tudo do projeto ligado, o Guia calcula **~70 W** sem a Starlink (~51 kWh e ~R$ 56 por mês) e **~100 W** com ela (~73 kWh e ~R$ 81).',
    ],
    ligacoes: [
      { titulo: 'kura', texto: '~10 W com 3 SSDs: ~7,3 kWh e ~R$ 8,10 por mês.', host: 'kura' },
      { titulo: 'brabinho', texto: '~8 W: ~5,8 kWh e ~R$ 6,48 por mês.', host: 'brabinho' },
      { titulo: 'ronin', texto: '~13 W na média (4 h de jogo a ~70 W, repouso no resto).', host: 'ronin' },
    ],
    exemplo: { titulo: 'A conta', codigo: 'kWh/mês = W × 24 × 30 / 1000\nR$/mês  = kWh × 1,11\n\n70 W  → 50,4 kWh → R$ 55,94\n100 W → 72,0 kWh → R$ 79,92', nota: 'O Guia arredonda para ~R$ 56 e ~R$ 81 (30,4 dias por mês).' },
    especificacoes: [['Tarifa (verde, com tributos)', 'R$ 1,11/kWh'], ['Sem tributos', 'R$ 0,825/kWh'], ['Total sem Starlink', '~70 W · ~R$ 56/mês'], ['Total com Starlink', '~100 W · ~R$ 81/mês'], ['Maior item', 'Starlink Mini, ~30 W']],
    chamada: { titulo: 'Conferir de verdade', texto: 'Com o ishigaki ligado ao NUT, a carga em watts aparece no Grafana. Compare depois com a fatura do mês seguinte.' },
    experimente: {
      titulo: 'Starlink ligada', rotulo: 'Custo mensal do homelab', de: { texto: 'homelab', cor: 'grafite' }, para: { texto: 'conta de luz', cor: 'amber' },
      opcoes: [
        { nome: 'SEM STARLINK', destaque: 'matcha', monitor: 'calculadora', linhas: [{ ok: true, texto: '~70 W · ~51 kWh · ~R$ 56 por mês' }, { ok: null, texto: 'Compare com o consumo da sua fatura.' }] },
        { nome: 'COM STARLINK', destaque: 'hanko', monitor: 'calculadora', linhas: [{ ok: false, texto: '~100 W · ~73 kWh · ~R$ 81 por mês' }, { ok: null, texto: 'A Starlink sozinha custa quase o mesmo que o rack da fase 1.' }] },
      ],
    },
    quiz: { pergunta: 'Quanto custa por mês um aparelho de 10 W ligado direto, a R$ 1,11 o kWh?', opcoes: ['Cerca de R$ 1', 'Cerca de R$ 8', 'Cerca de R$ 30'], certa: 1, explicacao: '10 W × 24 h × 30 dias = 7,2 kWh; × R$ 1,11 ≈ R$ 8.' },
    conceitos: ['kWh = W × horas', 'Tarifa R$ 1,11', '~70 W no total'], fixado: 'Você sabe transformar watts em reais na conta de luz.',
    cena: { nos: [{ id: 'ishigaki', forma: 'servidor', x: 350, y: 85, titulo: 'nobreak ishigaki', linhas: ['NUT mostra a carga'], cor: 'amber', lado: 'esq' }, { id: 'michi1', forma: 'switch', x: 350, y: 215, titulo: 'michi1', linhas: ['~5 W (estimativa)'], cor: 'indigo', lado: 'dir' }, { id: 'kura', forma: 'servidor', x: 140, y: 345, titulo: 'kura', linhas: ['~10 W', '~R$ 8,10/mês'], cor: 'indigo', lado: 'baixo' }, { id: 'brabinho', forma: 'servidor', x: 350, y: 372, titulo: 'brabinho', linhas: ['~8 W', '~R$ 6,48/mês'], cor: 'indigo', lado: 'baixo' }, { id: 'sensei', forma: 'servidor', x: 560, y: 345, titulo: 'sensei', linhas: ['~6 W', '~R$ 4,86/mês'], cor: 'matcha', lado: 'baixo' }], ligas: [{ de: 'ishigaki', para: 'michi1', cor: 'amber', tronco: true }, { de: 'michi1', para: 'kura', cor: 'amber', tag: 'tomada 2' }, { de: 'michi1', para: 'brabinho', cor: 'amber', tag: 'tomada 3' }, { de: 'michi1', para: 'sensei', cor: 'amber', tag: 'TT 2 · tomada 1' }], rotuloTronco: 'SAÍDAS DO ISHIGAKI', marcas: ['TARIFA: R$ 1,11/KWH', 'BANDEIRA: VERDE', 'FONTE: FATURA OUT/2026'] },
  },
  {
    id: 'eletricidade/autonomia', trilha: 'eletricidade', n: 3, titulo: 'Falta de luz e desligamento em ordem', curto: 'NUT e autonomia', sub: 'Nobreak avisa os servidores', kanji: '停電', nivel: 'Básico', minutos: 12,
    resumo: [
      'Quando a luz cai, o **ishigaki** passa para a bateria e avisa o kura pelo cabo USB de dados: estado **OB** (on battery).',
      'O kura é o mestre do **NUT**: os outros perguntam o estado pela rede, na porta 3493. Com a bateria baixa (**LB**), o mestre manda o **FSD** e todos desligam em ordem: ronin e sensei, depois o brabinho (as VMs antes) e por último o kura.',
      'Quando a energia volta, a BIOS de cada aparelho liga sozinha, e o Uptime Kuma confere se tudo voltou.',
    ],
    ligacoes: [
      { titulo: 'ishigaki', texto: 'USB de dados até a USB 2.0 de trás do kura.' },
      { titulo: 'kura', texto: 'Mestre do NUT (driver usbhid-ups).', host: 'kura' },
      { titulo: 'brabinho', texto: 'Cliente upsmon: desliga as VMs antes de si.', host: 'brabinho' },
    ],
    exemplo: { titulo: 'Estados do NUT', codigo: 'OL   na tomada (online)\nOB   na bateria (on battery)\nLB   bateria baixa (low battery)\nFSD  desligamento forçado\n\n$ upsc ishigaki@192.168.10.10', nota: 'Da história "Falta de luz" do Mundo Rede.' },
    especificacoes: [['Protocolo', 'NUT, TCP 3493'], ['Mestre', 'kura'], ['Ordem', 'ronin, sensei → brabinho → kura'], ['Tempo', '~2 min'], ['Volta', 'BIOS liga ao receber energia']],
    chamada: { titulo: 'Regra do rack', texto: 'Nenhum servidor liga fora do nobreak. É por isso que o ishigaki é a etapa 4, antes dos computadores.' },
    experimente: {
      titulo: 'Falta de luz', rotulo: 'A luz cai às 21h', de: { texto: 'ishigaki', cor: 'amber' }, para: { texto: 'servidores', cor: 'indigo' },
      opcoes: [
        { nome: 'COM NUT', destaque: 'matcha', monitor: 'upsmon', linhas: [{ ok: true, texto: 'ishigaki OB → kura avisa os clientes (TCP 3493)' }, { ok: true, texto: 'LB → FSD: ronin, sensei, brabinho, kura desligam em ordem' }, { ok: null, texto: 'Nada perdido: discos e VMs fechados corretamente.' }] },
        { nome: 'SEM NUT', destaque: 'hanko', monitor: 'upsmon', linhas: [{ ok: false, texto: 'bateria acaba → todos desligam de uma vez' }, { ok: null, texto: 'Simulação: risco de corromper dados e o pool do TrueNAS.' }] },
      ],
      comando: 'upsc ishigaki@192.168.10.10',
    },
    quiz: { pergunta: 'Quem desliga por último numa falta de luz longa?', opcoes: ['O ronin', 'O brabinho', 'O kura, que é o mestre do NUT'], certa: 2, explicacao: 'O kura avisa todo mundo e só depois desliga, porque guarda os dados e é o mestre.' },
    conceitos: ['Estados OB e LB', 'FSD do NUT', 'Ordem de desligar'], fixado: 'Você sabe como o rack se protege de uma falta de luz.',
    cena: { nos: [{ id: 'ishigaki', forma: 'servidor', x: 350, y: 85, titulo: 'nobreak ishigaki', linhas: ['USB de dados'], cor: 'amber', lado: 'esq' }, { id: 'kura', forma: 'servidor', x: 350, y: 215, titulo: 'kura (mestre NUT)', linhas: ['192.168.10.10:3493'], cor: 'indigo', lado: 'dir' }, { id: 'brabinho', forma: 'servidor', x: 140, y: 345, titulo: 'brabinho', linhas: ['upsmon', '3º a desligar'], cor: 'indigo', lado: 'baixo' }, { id: 'sensei', forma: 'servidor', x: 350, y: 372, titulo: 'sensei', linhas: ['1º a desligar'], cor: 'matcha', lado: 'baixo' }, { id: 'ronin', forma: 'servidor', x: 560, y: 345, titulo: 'ronin', linhas: ['1º a desligar'], cor: 'hanko', lado: 'baixo' }], ligas: [{ de: 'ishigaki', para: 'kura', cor: 'amber', tronco: true }, { de: 'kura', para: 'brabinho', cor: 'indigo', tag: 'NUT' }, { de: 'kura', para: 'sensei', cor: 'matcha', tag: 'FSD' }, { de: 'kura', para: 'ronin', cor: 'hanko', tag: 'FSD' }], rotuloTronco: 'USB HID (OB)', marcas: ['UPS: ISHIGAKI', 'DRIVER: USBHID-UPS', 'MESTRE: KURA'] },
  },
];

/** Todas as lições: as de base deste arquivo e as das trilhas em arquivos próprios (licoes/). */
export const LICOES: Licao[] = [...LICOES_BASE, ...LICOES_REDE, ...LICOES_RACK, ...LICOES_SERVIDORES, ...LICOES_SEGURANCA, ...LICOES_AUTOMACAO, ...LICOES_IA, ...LICOES_JOGOS, ...LICOES_DEVOPS].map((l) => ({ ...l, ...(EXTRAS[l.id] || {}) }));

export const trilhaDe = (slug: string) => TRILHAS.find((t) => t.slug === slug);
export const licoesDa = (trilha: string) => LICOES.filter((l) => l.trilha === trilha).sort((a, b) => a.n - b.n);
export const licaoPorId = (id: string) => LICOES.find((l) => l.id === id);
/** Total de lições da trilha (prontas + planejadas). */
export const totalDa = (t: Trilha) => licoesDa(t.slug).length + (t.planejadas?.length || 0);
