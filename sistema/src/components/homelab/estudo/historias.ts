// Mundo Rede · histórias da casa (nov10). Desenho: Stitch "Mundo Rede · História da Casa" e a gaveta
// "Escolher história" (docs/stitch-telas/homelab-redesign/html/mundo-rede-historia.html e sobreposicoes.html).
//
// Fonte: docs/homelab/hakoniwa/desenhos/animado/hakoniwa-em-movimento.html (9 cenários), com os endereços
// conferidos com a tabela "Nomes e endereços" do Guia (seção 16). IPs terminados em .x são exemplos de DHCP.

export type Camada = 'l2' | 'l3' | 'l4' | 'l7';
export const OSI: Record<Camada, { n: number; nome: string; cor: string }> = {
  l2: { n: 2, nome: 'Enlace', cor: '#5b6876' },
  l3: { n: 3, nome: 'Rede', cor: '#2c4a8a' },
  l4: { n: 4, nome: 'Transporte', cor: '#b86a04' },
  l7: { n: 7, nome: 'Aplicação', cor: '#2f7d4f' },
};

export type Zona = 'net' | 'cima' | 'casa' | 'rack';
export interface NoMapa { t: string; s: string; z: Zona; x: number; y: number; host?: string; info: string }

/** Aparelhos do mapa da casa (coordenadas no desenho isométrico de 740 × 440; as linhas do rack ficam dentro do gabinete). */
export const NOS: Record<string, NoMapa> = {
  fora: { t: 'Celular na rua', s: '4G · Tailscale', z: 'net', x: 470, y: 62, info: 'Você fora de casa, no 4G. Entra na rede de casa pelo Tailscale.' },
  net: { t: 'Internet', s: '1.1.1.1 · sites', z: 'net', x: 585, y: 40, info: 'A internet. Dois caminhos levam a ela: a fibra (Nokia) e a Starlink.' },
  star: { t: 'Starlink Mini', s: 'WAN 2 · bypass', z: 'net', x: 680, y: 78, info: 'Internet reserva na WAN 2 do seki, em modo bypass, no plano Modo Espera.' },
  neo: { t: 'Neo Avant', s: 'tomada · VLAN 20', z: 'cima', x: 105, y: 125, info: 'Tomada inteligente onde só o Nokia liga. O Home Assistant reinicia o Nokia por ela.' },
  nokia: { t: 'Nokia', s: 'fibra 400 Mb · DMZ', z: 'cima', x: 205, y: 95, info: 'Roteador da Você Telecom. Recebe a fibra e repassa tudo ao seki pela DMZ.' },
  seki: { t: 'seki 関', s: '192.168.10.1', z: 'cima', x: 305, y: 118, host: 'seki', info: 'O roteador da casa: firewall entre as VLANs, Wi-Fi, DHCP, duas internets e VPN.' },
  hori: { t: 'hori 堀', s: 'nobreak 360 W', z: 'cima', x: 415, y: 140, info: 'Nobreak de cima: segura a internet na falta de luz. Comprado em 08/11/2026.' },
  hashi: { t: 'hashi 橋', s: '192.168.10.4', z: 'cima', x: 295, y: 172, host: 'hashi', info: 'Leva cada VLAN aos cômodos e um cabo-tronco ao rack. Comprado em 05/11/2026.' },
  cel: { t: 'Celular', s: 'VLAN 30', z: 'casa', x: 85, y: 300, info: 'Um celular da família, no Wi-Fi pessoal (VLAN 30).' },
  visita: { t: 'Visita', s: 'VLAN 40', z: 'casa', x: 120, y: 346, info: 'O celular de uma visita, no Wi-Fi de visitas (VLAN 40): só internet.' },
  m6: { t: 'Hub M6', s: 'VLAN 20', z: 'casa', x: 172, y: 384, info: 'Hub Zigbee dos interruptores, na VLAN 20 (IoT), isolado dos servidores.' },
  tv: { t: 'TV da sala', s: 'VLAN 30', z: 'casa', x: 210, y: 296, info: 'TV da sala, no cabo da VLAN 30 (porta 2 do hashi). Recebe filmes do Jellyfin e jogos do ronin.' },
  michi1: { t: 'michi1 道', s: '192.168.10.2', z: 'rack', x: 555, y: 248, host: 'michi1', info: 'Switch do rack 1 (TT 1): kura, brabinho e o tronco que vem do hashi.' },
  kura: { t: 'kura 蔵', s: '192.168.10.10', z: 'rack', x: 555, y: 272, host: 'kura', info: 'NAS: fotos (Immich), filmes (Jellyfin), arquivos, backups e o NUT.' },
  brabinho: { t: 'brabinho', s: '192.168.10.11', z: 'rack', x: 555, y: 296, host: 'brabinho', info: 'Proxmox: AdGuard e Tailscale (LXC rede), Caddy (LXC apps), Home Assistant, OPNsense.' },
  michi2: { t: 'michi2 道', s: '192.168.10.3', z: 'rack', x: 555, y: 320, host: 'michi1', info: 'Switch do rack 2 (TT 2): sensei, ronin e shinobi.' },
  sensei: { t: 'sensei 先生', s: '192.168.10.12', z: 'rack', x: 555, y: 344, host: 'sensei', info: 'Mac mini: as IAs da casa e o computador principal, com a tela no mado.' },
  ronin: { t: 'ronin 浪人', s: '192.168.10.13', z: 'rack', x: 555, y: 368, host: 'ronin', info: 'PC de jogos que transmite para as TVs; de madrugada trabalha; à tarde, laboratório.' },
  ishigaki: { t: 'ishigaki 石垣', s: 'nobreak · USB', z: 'rack', x: 692, y: 352, info: 'Nobreak dos racks. Pela USB avisa o kura, que desliga tudo em ordem.' },
};

/** Cabos e enlaces (para o Raio-X de VLANs e cabos). */
export const LIGAS: { a: string; b: string; tipo?: 'wifi' | 'energia'; vlan?: string }[] = [
  { a: 'net', b: 'nokia', vlan: 'fibra' }, { a: 'net', b: 'star', vlan: 'satélite' }, { a: 'net', b: 'fora', tipo: 'wifi', vlan: '4G' },
  { a: 'nokia', b: 'seki', vlan: 'WAN 1' }, { a: 'star', b: 'seki', vlan: 'WAN 2' }, { a: 'seki', b: 'hashi', vlan: '10·20·30·40' },
  { a: 'seki', b: 'cel', tipo: 'wifi', vlan: '30' }, { a: 'seki', b: 'visita', tipo: 'wifi', vlan: '40' }, { a: 'seki', b: 'neo', tipo: 'wifi', vlan: '20' },
  { a: 'hori', b: 'seki', tipo: 'energia' }, { a: 'hashi', b: 'm6', vlan: '20' }, { a: 'hashi', b: 'tv', vlan: '30' },
  { a: 'hashi', b: 'michi1', vlan: '10·20·30' }, { a: 'michi1', b: 'kura', vlan: '10' }, { a: 'michi1', b: 'brabinho', vlan: '10 + 20·50' },
  { a: 'michi1', b: 'michi2', vlan: 'todas' }, { a: 'michi2', b: 'sensei', vlan: '10' }, { a: 'michi2', b: 'ronin', vlan: '10 + 50' },
  { a: 'ishigaki', b: 'kura', tipo: 'energia' },
];

export interface Passo {
  p: string[];
  l: Camada;
  pr: string;
  t: string;
  x: string;
  f: Record<string, string>;
  v?: ['ok' | 'bad', string];
  drop?: boolean;
  /** lição do Guia que explica este passo */
  licao?: string;
}
export type Mundo = 'rede' | 'armazenamento' | 'servidores' | 'ia' | 'jogos' | 'automacao' | 'energia';
export type Categoria = 'Dia a dia' | 'Falhas e failover' | 'Acesso remoto' | 'Segurança';
export interface Historia { id: string; t: string; d: string; chip: string; cat: Categoria; mundos: Mundo[]; passos: Passo[] }

export const MUNDOS: { id: Mundo; nome: string; icone: string }[] = [
  { id: 'rede', nome: 'Rede', icone: 'hub' },
  { id: 'armazenamento', nome: 'Armazenamento', icone: 'dns' },
  { id: 'servidores', nome: 'Servidores', icone: 'computer' },
  { id: 'ia', nome: 'IA', icone: 'smart_toy' },
  { id: 'jogos', nome: 'Jogos', icone: 'sports_esports' },
  { id: 'automacao', nome: 'Automação', icone: 'sensors' },
  { id: 'energia', nome: 'Energia', icone: 'bolt' },
];

const toKura = ['cel', 'seki', 'hashi', 'michi1', 'brabinho'];
const daTv = ['tv', 'hashi', 'seki', 'hashi', 'michi1', 'brabinho'];

export const HISTORIAS: Historia[] = [
  {
    id: 'filme', t: 'A TV da sala abre um filme no Jellyfin', d: 'DNS, firewall entre VLANs e proxy até o kura', chip: 'Rede local', cat: 'Dia a dia', mundos: ['rede', 'armazenamento', 'servidores'],
    passos: [
      { p: daTv, l: 'l7', pr: 'DNS (pergunta)', t: 'O nome vira endereço', x: 'A TV não conhece o IP do servidor de mídia. Antes de qualquer vídeo, ela pergunta ao AdGuard, o DNS que o DHCP da VLAN 30 entregou. O pacote sai da VLAN 30 e entra na VLAN 10 pelo seki.', f: { 'Quem pergunta': 'TV da sala · 192.168.30.x (VLAN 30)', 'Quem responde': 'AdGuard no brabinho · 192.168.10.21:53', 'Consulta': 'A filmes.lan.exemplo.com.br', 'Roteamento VLAN': '30 → 10 permitido (regra no seki)' }, licao: 'rede/dns' },
      { p: daTv.slice().reverse(), l: 'l7', pr: 'DNS (resposta)', t: '"Fale com 192.168.10.22"', x: 'A reescrita do AdGuard aponta todo *.lan.exemplo.com.br para o Caddy, no LXC apps do brabinho.', f: { 'Origem': '192.168.10.21:53', 'Resposta': 'A 192.168.10.22 (Caddy)', 'TTL': '300 s', 'Origem da resposta': 'reescrita local do AdGuard' }, licao: 'rede/dns' },
      { p: daTv, l: 'l4', pr: 'TCP + TLS 1.3', t: 'Conexão segura com o Caddy', x: 'A TV abre a conexão TCP na porta 443 (SYN, SYN-ACK, ACK) e o Caddy mostra o certificado curinga *.lan.exemplo.com.br. Daqui em diante, tudo vai criptografado.', f: { 'Destino': '192.168.10.22:443 (Caddy)', 'Transporte': 'TCP', 'SNI': 'filmes.lan.exemplo.com.br', 'Certificado': '*.lan.exemplo.com.br (Let\'s Encrypt, desafio DNS)' }, licao: 'rede/vlans' },
      { p: ['brabinho', 'michi1', 'kura'], l: 'l7', pr: 'HTTP (proxy reverso)', t: 'O Caddy repassa ao Jellyfin', x: 'Dentro do rack, o Caddy abre a página no Jellyfin, que roda no kura. Esse trecho anda a 2,5 Gb/s pelo michi1 e não passa pelo seki.', f: { 'Origem': '192.168.10.22 (Caddy)', 'Destino': '192.168.10.10 (Jellyfin no kura)', 'Velocidade': '2,5 Gb/s no rack' } },
      { p: ['kura', 'michi1', 'brabinho', 'michi1', 'hashi', 'seki', 'hashi', 'tv'], l: 'l7', pr: 'HTTPS (vídeo)', t: 'O filme chega à TV', x: 'O Jellyfin entrega o vídeo ao Caddy, que criptografa e devolve à TV pelo cabo da VLAN 30.', f: { 'Caminho': 'kura → Caddy → seki → TV', 'Status': '200 OK' }, v: ['ok', 'Filme rodando'] },
    ],
  },
  {
    id: 'dhcp', t: 'Celular entra no Wi-Fi', d: 'DHCP: como o celular ganha um endereço', chip: 'Rede local', cat: 'Dia a dia', mundos: ['rede'],
    passos: [
      { p: ['cel', 'seki'], l: 'l7', pr: 'DHCP Discover', t: '"Alguém me dá um endereço?"', x: 'O celular acabou de conectar no Wi-Fi pessoal e ainda não tem IP. Ele grita para a rede inteira (broadcast) procurando um servidor DHCP. Quem responde é o seki.', f: { 'Origem': '0.0.0.0 : 68', 'Destino': '255.255.255.255 : 67 (todos)', 'Transporte': 'UDP', 'VLAN': '30 (Wi-Fi pessoal)', 'Mensagem': 'DISCOVER' }, licao: 'rede/dhcp' },
      { p: ['seki', 'cel'], l: 'l7', pr: 'DHCP Offer', t: 'O seki oferece um endereço', x: 'O seki separa um IP livre da faixa da VLAN 30 e manda junto o que o celular precisa para navegar: gateway, DNS e o domínio da casa.', f: { 'Origem': '192.168.30.1 : 67 (seki)', 'IP oferecido': '192.168.30.x', 'Máscara': '255.255.255.0 (/24)', 'Gateway': '192.168.30.1', 'DNS': '192.168.10.21 e 192.168.10.10 (AdGuards)', 'Domínio': 'lan.exemplo.com.br', 'Validade': '24 h' }, licao: 'rede/dhcp' },
      { p: ['cel', 'seki'], l: 'l7', pr: 'DHCP Request', t: '"Quero esse"', x: 'O celular aceita formalmente a oferta. Como o pedido também vai para todos, se houvesse dois servidores DHCP o outro saberia que perdeu.', f: { 'Origem': '0.0.0.0 : 68', 'Destino': '255.255.255.255 : 67', 'Pedido': '192.168.30.x', 'Servidor escolhido': '192.168.30.1' }, licao: 'rede/dhcp' },
      { p: ['seki', 'cel'], l: 'l7', pr: 'DHCP ACK', t: 'Endereço confirmado', x: 'O seki confirma. O celular fica com o endereço por 24 horas e renova sozinho na metade do prazo. As quatro mensagens formam o "DORA": Discover, Offer, Request, Ack.', f: { 'Origem': '192.168.30.1 : 67', 'Mensagem': 'ACK', 'Renovação': 'em 12 h' }, v: ['ok', 'Celular na rede'], licao: 'rede/dhcp' },
    ],
  },
  {
    id: 'fotos', t: 'Abrir as fotos no NAS', d: 'DNS, TCP, TLS e proxy até o Immich', chip: 'Rede local', cat: 'Dia a dia', mundos: ['rede', 'armazenamento', 'servidores'],
    passos: [
      { p: toKura, l: 'l7', pr: 'DNS (pergunta)', t: 'Qual é o IP de fotos.lan.exemplo.com.br?', x: 'O celular pergunta ao AdGuard, que mora no LXC rede do brabinho. O pacote sai da VLAN 30 e entra na VLAN 10: quem deixa passar é o firewall do seki, porque a rede pessoal pode acessar os servidores.', f: { 'Origem': '192.168.30.x : 51834', 'Destino': '192.168.10.21 : 53 (AdGuard)', 'Transporte': 'UDP', 'Pergunta': 'A fotos.lan.exemplo.com.br', 'Firewall do seki': 'VLAN 30 → 10 permitido' }, licao: 'rede/dns' },
      { p: toKura.slice().reverse(), l: 'l7', pr: 'DNS (resposta)', t: '"Fale com 192.168.10.22"', x: 'O AdGuard tem uma reescrita: todo *.lan.exemplo.com.br aponta para o Caddy, o porteiro dos serviços, no LXC apps. O celular guarda a resposta por alguns minutos (TTL).', f: { 'Origem': '192.168.10.21 : 53', 'Resposta': 'A 192.168.10.22', 'TTL': '300 s', 'Origem da resposta': 'reescrita local do AdGuard' }, licao: 'rede/dns' },
      { p: toKura, l: 'l4', pr: 'TCP SYN → SYN-ACK → ACK', t: 'Aperto de mão TCP', x: 'Antes de mandar dados, os dois lados combinam a conexão em três mensagens: SYN (quero conversar), SYN-ACK (pode), ACK (combinado). A porta 443 é a do HTTPS.', f: { 'Origem': '192.168.30.x : 52011', 'Destino': '192.168.10.22 : 443 (Caddy)', 'Transporte': 'TCP', 'Flags': 'SYN · SYN-ACK · ACK' } },
      { p: toKura, l: 'l7', pr: 'TLS 1.3', t: 'Cadeado: certificado e chaves', x: 'O celular diz qual site quer (SNI) e o Caddy mostra o certificado curinga *.lan.exemplo.com.br, emitido para o domínio da casa. Os dois combinam uma chave e, daqui em diante, tudo vai criptografado.', f: { 'SNI': 'fotos.lan.exemplo.com.br', 'Certificado': '*.lan.exemplo.com.br', 'Emissor': "Let's Encrypt (desafio DNS)", 'Versão': 'TLS 1.3' } },
      { p: ['brabinho', 'michi1', 'kura'], l: 'l7', pr: 'HTTP (proxy reverso)', t: 'O Caddy repassa ao Immich', x: 'Dentro do rack, o Caddy abre a página no Immich, que roda no kura. Esse trecho anda a 2,5 Gb/s pelo michi1 e não passa pelo seki.', f: { 'Origem': '192.168.10.22 (Caddy)', 'Destino': '192.168.10.10 : 2283 (Immich)', 'Pedido': 'GET /photos', 'Velocidade': '2,5 Gb/s no rack' } },
      { p: ['kura', 'michi1', 'brabinho', 'michi1', 'hashi', 'seki', 'cel'], l: 'l7', pr: 'HTTPS (resposta)', t: 'As fotos chegam ao celular', x: 'O Immich responde ao Caddy, que criptografa e devolve ao celular. Para o celular, só existiu fotos.lan.exemplo.com.br com cadeado.', f: { 'Status': '200 OK', 'Conteúdo': 'miniaturas das fotos', 'Caminho': 'kura → Caddy → seki → celular' }, v: ['ok', 'Fotos abertas'] },
    ],
  },
  {
    id: 'site', t: 'Site com anúncio', d: 'AdGuard bloqueia; NAT leva o resto à internet', chip: 'Rede local', cat: 'Dia a dia', mundos: ['rede'],
    passos: [
      { p: toKura, l: 'l7', pr: 'DNS (pergunta)', t: 'Pergunta pelo servidor de anúncios', x: 'A página pede um script de anúncio. Antes, o celular precisa do IP de ads.exemplo.com e pergunta ao AdGuard.', f: { 'Origem': '192.168.30.x', 'Destino': '192.168.10.21 : 53', 'Pergunta': 'A ads.exemplo.com' }, licao: 'rede/dns' },
      { p: ['brabinho', 'michi1', 'hashi', 'seki', 'cel'], l: 'l7', pr: 'DNS (bloqueado)', t: 'AdGuard responde 0.0.0.0', x: 'O domínio está numa lista de bloqueio. O AdGuard responde um endereço que não leva a lugar nenhum, e o anúncio simplesmente não carrega.', f: { 'Resposta': 'A 0.0.0.0', 'Motivo': 'lista de bloqueio', 'Efeito': 'anúncio não aparece' }, v: ['bad', 'Anúncio bloqueado'], drop: true, licao: 'rede/dns' },
      { p: ['brabinho', 'michi1', 'hashi', 'seki', 'nokia', 'net'], l: 'l7', pr: 'DNS over HTTPS', t: 'O AdGuard consulta lá fora', x: 'Para o site de verdade, o AdGuard não sabe a resposta e pergunta a um servidor público, por DNS criptografado (DoH), para ninguém no caminho ler.', f: { 'Origem': '192.168.10.21', 'Destino': '1.1.1.1 : 443 (Cloudflare)', 'Protocolo': 'DoH (DNS dentro de HTTPS)', 'Pergunta': 'A www.exemplo.com.br' } },
      { p: ['cel', 'seki', 'nokia', 'net'], l: 'l3', pr: 'IP + NAT', t: 'O seki traduz o endereço (NAT)', x: 'O celular manda o pedido ao site. Na saída, o seki troca o IP interno pelo dele na WAN 1 (NAT); o Nokia faz de novo a troca para o IP da operadora, que pode ser compartilhado (CGNAT).', f: { 'Origem interna': '192.168.30.x : 52300', 'Após NAT no seki': 'IP da WAN 1', 'Após o Nokia': 'IP da operadora', 'Destino': 'www.exemplo.com.br : 443', 'Firewall': 'VLAN 30 → internet permitido' }, v: ['ok', 'Página carregada'], licao: 'rede/nat' },
    ],
  },
  {
    id: 'failover', t: 'A fibra caiu: a Starlink assume', d: 'Detecção pelo ping e troca para a WAN 2', chip: 'Alta disponibilidade', cat: 'Falhas e failover', mundos: ['rede', 'automacao'],
    passos: [
      { p: ['seki', 'nokia'], l: 'l3', pr: 'ICMP Echo', t: 'O seki testa a fibra', x: 'A cada poucos segundos, o seki manda um ping a 1.1.1.1 e 8.8.8.8 pela WAN 1. A fibra caiu: o Nokia não tem para onde mandar, e as respostas não chegam.', f: { 'Origem': 'WAN 1 do seki', 'Destino': '1.1.1.1 e 8.8.8.8', 'Tipo': 'ICMP echo request', 'Resultado': 'sem resposta' }, v: ['bad', 'Fibra fora'], drop: true },
      { p: ['seki', 'star', 'net'], l: 'l3', pr: 'Link Backup', t: 'Troca para a WAN 2', x: 'Depois de algumas falhas seguidas, o seki marca a WAN 1 como fora e passa a usar a WAN 2, a Starlink. O app Omada avisa no celular.', f: { 'WAN 1': 'fora', 'WAN 2': 'ativa (Starlink)', 'Modo': 'Link Backup (failover)', 'Tempo': 'menos de 1 minuto', 'Aviso': 'app Omada' }, licao: 'rede/nat' },
      { p: ['cel', 'seki', 'star', 'net'], l: 'l3', pr: 'IP + NAT (Starlink)', t: 'A casa navega pela Starlink', x: 'O tráfego sai pela antena. No Modo Espera passam ~0,5 Mbps: mensagens, chamadas, Tailscale e avisos funcionam; vídeo não. Numa queda longa, troque o plano no app para o Residencial.', f: { 'Saída': 'WAN 2', 'IP público': 'CGNAT da Starlink (100.64.x.x)', 'Velocidade': '~0,5 Mbps (Modo Espera)' }, licao: 'rede/nat' },
      { p: ['brabinho', 'michi1', 'hashi', 'seki', 'neo'], l: 'l7', pr: 'Tuya local', t: 'Home Assistant reinicia o Nokia', x: 'Com 5 minutos sem resposta da fibra, o Home Assistant desliga a tomada Neo Avant, espera 30 s e religa, pela rede local (sem nuvem). Às vezes o Nokia só estava travado.', f: { 'Origem': '192.168.10.20 (Home Assistant)', 'Destino': 'Neo Avant, VLAN 20', 'Comando': 'desligar · 30 s · ligar', 'Limite': '1 vez a cada 30 min' } },
      { p: ['seki', 'nokia', 'net'], l: 'l3', pr: 'ICMP Echo Reply', t: 'A fibra volta', x: 'Os pings pela WAN 1 voltam a responder. O seki devolve a casa para a fibra sozinho.', f: { 'Destino': '1.1.1.1', 'Resultado': 'resposta', 'WAN ativa': 'WAN 1 (fibra)' }, v: ['ok', 'De volta à fibra'] },
    ],
  },
  {
    id: 'tailscale', t: 'Fotos do celular na rua pelo Tailscale', d: 'WireGuard atravessando o CGNAT, sem abrir portas', chip: 'VPN e túnel', cat: 'Acesso remoto', mundos: ['rede'],
    passos: [
      { p: ['fora', 'net'], l: 'l4', pr: 'WireGuard handshake', t: 'O celular procura a casa', x: 'O app Tailscale pergunta ao servidor de coordenação onde está o roteador de sub-rede da casa. Os dois lados estão atrás de CGNAT, então nenhum aceita conexão direta de fora.', f: { 'Origem': 'celular no 4G', 'Transporte': 'UDP 41641', 'Protocolo': 'WireGuard (Noise IK)', 'Coordenação': 'servidor do Tailscale' }, licao: 'rede/tailscale' },
      { p: ['net', 'nokia', 'seki', 'hashi', 'michi1', 'brabinho'], l: 'l4', pr: 'Furo no NAT', t: 'Os dois lados abrem caminho', x: 'Os dois lados mandam pacotes um para o outro ao mesmo tempo (hole punching). Se der certo, a conexão é direta; se não, passa por um retransmissor (DERP). Em ambos, criptografada de ponta a ponta.', f: { 'Destino': 'LXC rede, 192.168.10.21', 'Caminho': 'direto ou via DERP', 'Criptografia': 'ChaCha20-Poly1305' }, licao: 'rede/tailscale' },
      { p: ['fora', 'net', 'nokia', 'seki', 'hashi', 'michi1', 'brabinho'], l: 'l7', pr: 'HTTPS dentro do túnel', t: 'painel.lan.exemplo.com.br na rua', x: 'O DNS do Tailscale aponta para o AdGuard, então os mesmos nomes funcionam. O LXC rede tira o pacote do túnel e entrega ao Caddy, como se o celular estivesse em casa.', f: { 'Dentro do túnel': '100.x (celular) → 192.168.10.22 : 443', 'DNS': 'AdGuard 192.168.10.21 (split DNS)', 'Rota anunciada': '192.168.10.0/24' }, v: ['ok', 'Em casa, de longe'], licao: 'rede/tailscale' },
    ],
  },
  {
    id: 'visita', t: 'A visita tenta abrir o NAS e é barrada', d: 'Firewall entre VLANs em ação', chip: 'Segurança', cat: 'Segurança', mundos: ['rede'],
    passos: [
      { p: ['visita', 'seki'], l: 'l4', pr: 'TCP SYN', t: 'A visita tenta as pastas do NAS', x: 'Do Wi-Fi de visitas, alguém tenta abrir \\\\192.168.10.10 (SMB, porta 445).', f: { 'Origem': '192.168.40.x', 'Destino': '192.168.10.10 : 445 (SMB)', 'VLAN': '40 (visitas)', 'Flags': 'SYN' }, licao: 'rede/firewall' },
      { p: ['seki'], l: 'l3', pr: 'ACL do gateway', t: 'O seki descarta', x: 'A regra diz: visitas só acessam a internet. O pacote é descartado ali mesmo e nunca chega ao rack. O Wi-Fi de visitas também isola um convidado do outro.', f: { 'Regra': 'VLAN 40 → redes da casa: bloquear', 'Ação': 'descartar', 'Registro': 'log do firewall' }, v: ['bad', 'Bloqueado no seki'], drop: true, licao: 'rede/firewall' },
      { p: ['visita', 'seki', 'nokia', 'net'], l: 'l7', pr: 'DNS público + HTTPS', t: 'Internet funciona normal', x: 'Para a internet está tudo liberado. O DNS das visitas é o AdGuard DNS público (94.140.14.14), que bloqueia anúncios sem depender do rack.', f: { 'DNS': '94.140.14.14 e 94.140.15.15', 'Destino': 'internet', 'Firewall': 'VLAN 40 → internet permitido' }, v: ['ok', 'Só internet'] },
    ],
  },
  {
    id: 'luz', t: 'O nobreak avisa falta de luz e os servidores desligam em ordem', d: 'NUT desliga os servidores em ordem', chip: 'Energia NUT', cat: 'Falhas e failover', mundos: ['energia', 'servidores'],
    passos: [
      { p: ['ishigaki', 'kura'], l: 'l2', pr: 'USB HID', t: 'O nobreak avisa o kura', x: 'A luz caiu. O ishigaki passa para a bateria e informa pelo cabo USB de dados: estado "OB" (on battery).', f: { 'Ligação': 'USB 2.0 de trás do kura', 'Driver': 'usbhid-ups', 'Estado': 'OB (na bateria)' }, licao: 'eletricidade/autonomia' },
      { p: ['kura', 'michi1', 'brabinho'], l: 'l4', pr: 'NUT (TCP 3493)', t: 'O kura avisa o brabinho', x: 'O kura é o mestre do NUT. Os clientes perguntam o estado pela rede, na porta 3493, e recebem o aviso.', f: { 'Origem': '192.168.10.10 : 3493', 'Destino': 'brabinho (upsmon)', 'Estado': 'OB → LB (bateria baixa)' }, licao: 'eletricidade/autonomia' },
      { p: ['kura', 'michi1', 'michi2', 'sensei'], l: 'l4', pr: 'NUT FSD', t: 'Ordem de desligar', x: 'Com a bateria baixa, o mestre manda o FSD (forced shutdown). Primeiro desligam ronin e sensei, depois o brabinho (as VMs antes), e por último o próprio kura.', f: { 'Comando': 'FSD', 'Ordem': 'ronin, sensei → brabinho → kura', 'Tempo': '~2 min' }, licao: 'eletricidade/autonomia' },
      { p: ['ishigaki', 'kura'], l: 'l2', pr: 'Energia volta', t: 'Tudo religa sozinho', x: 'Quando a luz volta, a BIOS de cada aparelho liga sozinha. Os switches e o kura sobem primeiro, depois o brabinho com as VMs em ordem, e o Uptime Kuma confere se tudo voltou.', f: { 'BIOS': 'ligar ao receber energia', 'Ordem': 'kura → brabinho (rede, casa, apps, monitor)', 'Conferência': 'Uptime Kuma' }, v: ['ok', 'Nada perdido'] },
    ],
  },
  {
    id: 'jogo', t: 'Jogar na TV', d: 'Wake on LAN e streaming do Sunshine', chip: 'Jogos', cat: 'Dia a dia', mundos: ['jogos', 'rede'],
    passos: [
      { p: ['brabinho', 'michi1', 'michi2', 'ronin'], l: 'l2', pr: 'Wake on LAN', t: 'Acordar o ronin', x: 'Você aperta "Jogar" no Home Assistant. Ele manda o pacote mágico: o MAC do ronin repetido 16 vezes. A placa de rede, mesmo em repouso, reconhece e liga o PC.', f: { 'Origem': '192.168.10.20 (Home Assistant)', 'Destino': 'broadcast : 9', 'Transporte': 'UDP', 'Conteúdo': 'FF×6 + MAC×16' } },
      { p: ['tv', 'hashi', 'seki', 'hashi', 'michi1', 'michi2', 'ronin'], l: 'l4', pr: 'RTSP (TCP 48010)', t: 'A TV combina a sessão', x: 'O Moonlight da TV fala com o Sunshine: resolução, quadros e codec. O Sunshine pausa a IA, o Tdarr e o laboratório para o jogo ter o PC inteiro.', f: { 'Origem': 'TV 192.168.30.x', 'Destino': '192.168.10.13 : 48010', 'Sessão': '1080p · 60 qps · HEVC', 'Firewall': 'VLAN 30 → 10 permitido' }, licao: 'rede/firewall' },
      { p: ['ronin', 'michi2', 'michi1', 'hashi', 'seki', 'hashi', 'tv'], l: 'l4', pr: 'Vídeo (UDP 47998)', t: 'O jogo chega à TV', x: 'O vídeo vem em UDP: se um pacote se perde, é melhor seguir em frente do que esperar. São ~20 a 40 Mb/s pelo cabo.', f: { 'Origem': '192.168.10.13 : 47998', 'Transporte': 'UDP', 'Taxa': '~30 Mb/s', 'Atraso': '~5 a 10 ms em casa' } },
      { p: ['tv', 'hashi', 'seki', 'hashi', 'michi1', 'michi2', 'ronin'], l: 'l4', pr: 'Controle (UDP 47999)', t: 'Os botões voltam ao ronin', x: 'O controle Bluetooth está pareado na TV; cada botão vira um pacote pequeno de volta ao ronin.', f: { 'Destino': '192.168.10.13 : 47999', 'Conteúdo': 'botão A, analógico', 'Tamanho': '~40 bytes' }, v: ['ok', 'Jogando'] },
    ],
  },
  // ----- Mundos IA e Servidores (12/11/2026). Fonte: estudos "IA local no homelab" (seção "Como encaixa no
  // homelab") e "Estudo do homelab" (seções 3, 8 e 9: serviços, observação e rotinas). As portas 11434 (Ollama) e
  // 4000 (LiteLLM) são as padrão dos programas.
  {
    id: 'ia-conversa', t: 'A esposa pergunta ao "ChatGPT da casa"', d: 'Open WebUI, LiteLLM e o Ollama no Mac', chip: 'IA local', cat: 'Dia a dia', mundos: ['ia', 'servidores', 'rede'],
    passos: [
      { p: toKura, l: 'l7', pr: 'DNS + TLS', t: 'O celular acha o Open WebUI', x: 'O Open WebUI tem um nome em lan.exemplo.com.br. Como todo nome da casa, o AdGuard responde com o IP do Caddy, e a conexão sai com cadeado (HTTPS). De fora de casa, o mesmo caminho passa pelo Tailscale.', f: { 'Quem pergunta': 'celular · VLAN 30', 'DNS': 'AdGuard 192.168.10.21', 'Resposta': '192.168.10.22 (Caddy, LXC apps)', 'Porta': '443 (HTTPS)' }, licao: 'rede/dns' },
      { p: ['brabinho'], l: 'l7', pr: 'HTTP (proxy reverso)', t: 'O Caddy entrega ao Open WebUI', x: 'O Caddy e o Open WebUI moram no mesmo LXC apps do brabinho. O Open WebUI confere o login: cada pessoa tem a sua conta, o seu histórico e só vê as IAs liberadas para o seu grupo.', f: { 'Onde': 'LXC apps do brabinho', 'Login': 'conta da esposa', 'IA escolhida': 'modelo personalizado “Texto”' } },
      { p: ['brabinho'], l: 'l7', pr: 'API no formato OpenAI', t: 'O pedido passa pelo LiteLLM', x: 'O Open WebUI não fala direto com o Mac: manda o pedido ao LiteLLM, o portal único dos modelos. Ele decide qual máquina responde e conta o uso por pessoa.', f: { 'De': 'Open WebUI', 'Para': 'LiteLLM : 4000 (LXC apps)', 'Formato': 'API compatível com a da OpenAI', 'Conteúdo': 'histórico da conversa + nova pergunta' } },
      { p: ['brabinho', 'michi1', 'michi2', 'sensei'], l: 'l4', pr: 'HTTP (TCP 11434)', t: 'O Mac gera a resposta', x: 'O LiteLLM manda o pedido ao Ollama do sensei pela VLAN 10, dentro do rack. O modelo não lembra de nada: recebe o histórico inteiro a cada mensagem e devolve o texto palavra por palavra.', f: { 'Destino': 'sensei · 192.168.10.12 : 11434 (Ollama)', 'Modelo': 'Qwen3.6 27B (ou Gemma 4 12B no Mac de 16 GB)', 'Motor': 'llama.cpp / MLX na GPU do chip M', 'Caminho': 'brabinho → michi1 → michi2 → sensei' } },
      { p: ['sensei', 'michi2', 'michi1', 'brabinho', 'michi1', 'hashi', 'seki', 'cel'], l: 'l7', pr: 'Resposta em fluxo', t: 'A resposta aparece aos poucos', x: 'As palavras voltam pelo mesmo caminho e aparecem no celular enquanto são geradas. A conversa fica no banco do Open WebUI, no brabinho, separada por usuário, e entra no backup da madrugada.', f: { 'Onde fica a conversa': 'banco do Open WebUI (brabinho)', 'Quem vê': 'só a esposa', 'Backup': 'VMs e LXC à 01h00, para o kura' }, v: ['ok', 'Resposta na tela'] },
    ],
  },
  {
    id: 'ia-reserva', t: 'O Mac está desligado: o ronin responde', d: 'O LiteLLM troca de motor sozinho', chip: 'IA local', cat: 'Falhas e failover', mundos: ['ia', 'servidores'],
    passos: [
      { p: ['brabinho', 'michi1', 'michi2', 'sensei'], l: 'l4', pr: 'HTTP (TCP 11434)', t: 'O LiteLLM tenta o sensei', x: 'O pedido vai primeiro ao Mac, que faz quase tudo. Desta vez ele está desligado (manutenção ou atualização do macOS) e não responde.', f: { 'Destino': '192.168.10.12 : 11434', 'Resultado': 'sem resposta', 'Ordem do LiteLLM': 'sensei → ronin' }, v: ['bad', 'Mac fora'], drop: true },
      { p: ['brabinho', 'michi1', 'michi2', 'ronin'], l: 'l4', pr: 'HTTP (TCP 11434)', t: 'Reserva: o Ollama do ronin', x: 'O LiteLLM passa o mesmo pedido ao próximo motor da lista, o Ollama do ronin (SER7). A pessoa não precisa trocar nada na tela.', f: { 'Destino': 'ronin · 192.168.10.13 : 11434', 'Motor': 'Ollama', 'Quem decide': 'LiteLLM' } },
      { p: ['ronin', 'michi2', 'michi1', 'brabinho'], l: 'l7', pr: 'Resposta', t: 'A conversa segue', x: 'A resposta volta ao LiteLLM e ao Open WebUI como se nada tivesse mudado. O modelo pago (hoje o Claude Pro, no app, sem API) não entra nesse caminho.', f: { 'Motor usado': 'ronin', 'Modelo pago': 'fora do caminho' }, v: ['ok', 'Respondido pelo ronin'] },
    ],
  },
  {
    id: 'madrugada', t: 'A madrugada do rack: backups e trabalho pesado', d: 'Backup das VMs, cópia no PBS, vídeos e fotos', chip: 'Rotina noturna', cat: 'Dia a dia', mundos: ['servidores', 'armazenamento', 'ia'],
    passos: [
      { p: ['brabinho', 'michi1', 'kura'], l: 'l7', pr: 'Backup do Proxmox', t: '01h00: as VMs e LXC vão para o kura', x: 'O Proxmox do brabinho copia cada VM e cada LXC (rede, apps, monitor, Home Assistant) para o kura, sem desligar nada.', f: { 'Horário': '01h00', 'Origem': 'brabinho (Proxmox VE)', 'Destino': 'kura · 192.168.10.10', 'O que vai': 'VMs e LXC, com as conversas da IA' } },
      { p: ['brabinho', 'michi1', 'michi2', 'ronin'], l: 'l2', pr: 'Wake on LAN', t: '02h30: o Home Assistant acorda o ronin', x: 'O ronin dorme de propósito fora das janelas de trabalho. O Home Assistant manda o pacote mágico e ele liga.', f: { 'Horário': '02h30', 'Origem': 'Home Assistant (VM no brabinho)', 'Destino': 'MAC do ronin (broadcast : 9)' } },
      { p: ['brabinho', 'michi1', 'michi2', 'ronin'], l: 'l7', pr: 'Proxmox Backup Server', t: '03h00: a segunda cópia', x: 'O Proxmox Backup Server, numa VM do ronin, guarda uma segunda cópia do brabinho. Assim, um backup ruim no kura não é a única saída.', f: { 'Horário': '03h00', 'Origem': 'brabinho', 'Destino': 'Proxmox Backup Server (VM no ronin)' } },
      { p: ['kura', 'michi1', 'michi2', 'ronin'], l: 'l7', pr: 'NFS', t: '03h15 a 05h30: vídeos e fotos pendentes', x: 'O nó do Tdarr no ronin lê os vídeos grandes do kura pela rede (NFS) e converte para formatos menores; as fotos novas ganham a análise de rostos e busca. Às 05h30 a janela fecha.', f: { 'Janela': '03h15 a 05h30', 'Leitura': 'mídia do kura por NFS', 'Tarefas': 'Tdarr (vídeos) e análise das fotos', 'Servidor do Tdarr': 'brabinho' } },
      { p: ['kura'], l: 'l7', pr: 'ZFS', t: 'Toda noite: réplica no SSD de mídia', x: 'Além dos snapshots de hora em hora, o kura copia os dados para o SSD de mídia. Se o pool de dados corromper, há outra cópia dentro da casa.', f: { 'Snapshots': 'de hora em hora', 'Replicação': 'toda noite, para o SSD de mídia', 'Risco aceito': 'perder tudo num raio, incêndio ou furto' }, v: ['ok', 'Tudo em dois lugares'] },
    ],
  },
  {
    id: 'servico-caiu', t: 'As fotos saem do ar e o Uptime Kuma avisa', d: 'Do alerta ao diagnóstico', chip: 'Monitoramento', cat: 'Falhas e failover', mundos: ['servidores', 'armazenamento'],
    passos: [
      { p: ['brabinho', 'michi1', 'kura'], l: 'l7', pr: 'HTTP (teste)', t: 'O vigia testa o Immich', x: 'O Uptime Kuma abre cada serviço a cada minuto. Há dois vigias, um no kura e outro no brabinho, para que um aparelho fora não esconda o próprio problema. O Immich não respondeu.', f: { 'Vigias': 'Uptime Kuma no kura e no brabinho', 'Frequência': 'a cada minuto', 'Serviço': 'Immich (fotos) no kura', 'Resultado': 'sem resposta' }, v: ['bad', 'Fotos fora do ar'], drop: true },
      { p: ['brabinho', 'michi1', 'hashi', 'seki', 'nokia', 'net', 'fora'], l: 'l7', pr: 'Notificação', t: 'O alerta chega ao celular', x: 'O alerta bom diz o que está errado e onde: "fotos fora do ar". O ronin fica em manutenção fora das janelas para não gerar alerta à toa.', f: { 'Mensagem': 'fotos fora do ar', 'Regra': 'alerta só quando importa' } },
      { p: ['brabinho'], l: 'l7', pr: 'Beszel · Dozzle · Grafana', t: 'O diagnóstico', x: 'No Beszel: o kura está ligado e com memória livre? No Dozzle: o que o contêiner do Immich escreveu antes de parar? No Grafana: o que mudou na hora (disco cheio, memória no limite, queda de energia)?', f: { '1º': 'Beszel (máquina de pé?)', '2º': 'Dozzle (registro do contêiner)', '3º': 'Grafana (o que mudou)' } },
      { p: ['kura'], l: 'l7', pr: 'Docker', t: 'O serviço volta', x: 'Achada a causa, o contêiner sobe de novo com a mesma imagem e o mesmo volume de dados. Se uma atualização foi a culpada, volta-se para a imagem anterior. O Uptime Kuma confirma e o alerta some.', f: { 'Volta atrás': 'imagem anterior + mesmo volume', 'Conferência': 'Uptime Kuma' }, v: ['ok', 'Fotos de volta'] },
    ],
  },
];

export const CATEGORIAS: Categoria[] = ['Dia a dia', 'Falhas e failover', 'Acesso remoto', 'Segurança'];
export const CHIP_COR: Record<string, string> = {
  'Rede local': 'bg-[#2c4a8a]/10 text-[#2c4a8a] border border-[#2c4a8a]/20',
  'Alta disponibilidade': 'bg-[#5b6876]/10 text-[#5b6876]',
  'VPN e túnel': 'bg-[#2f7d4f]/10 text-[#2f7d4f]',
  'Segurança': 'bg-[#c8553d]/10 text-[#c8553d]',
  'Energia NUT': 'bg-[#b86a04]/10 text-[#b86a04]',
  'Jogos': 'bg-[#5d6478]/10 text-[#5d6478]',
  'IA local': 'bg-[#7a3e9d]/10 text-[#7a3e9d]',
  'Rotina noturna': 'bg-[#1e3463]/10 text-[#1e3463]',
  'Monitoramento': 'bg-[#2f7d4f]/10 text-[#2f7d4f]',
};
