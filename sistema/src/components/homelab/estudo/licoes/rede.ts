// Trilha "Fundamentos de rede": lições 8 a 12 e as abas "Por que assim" e "Na prática" das lições de base.
// Fonte: Guia do homelab (seções 3, 9, 16 e 20), Manual (seki, hashi, michi) e o guia da Starlink.
// Cada passo de "Na prática" é o que se faz de verdade no projeto, na ordem do Guia.

import type { Decisao, Licao, Pratica } from '../guias';

const SEKI = { id: 'seki', forma: 'roteador', x: 350, y: 85, titulo: 'roteador seki', linhas: ['192.168.10.1 · ER706W'], cor: 'indigo', lado: 'esq' } as const;
const HASHI = { id: 'hashi', forma: 'switch', x: 350, y: 215, titulo: 'switch hashi (ES205G)', linhas: ['192.168.10.4 · 802.1Q'], cor: 'indigo', lado: 'dir' } as const;
const KURA = { id: 'kura', forma: 'servidor', x: 140, y: 345, titulo: 'servidor kura', linhas: ['192.168.10.10', 'VLAN 10 (servidores)'], cor: 'indigo', lado: 'baixo' } as const;
const M6 = { id: 'm6', forma: 'lampada', x: 350, y: 372, titulo: 'Hub M6 (Zigbee)', linhas: ['192.168.20.x', 'VLAN 20 (IoT)'], cor: 'amber', lado: 'baixo' } as const;
const CEL = { id: 'cel', forma: 'celular', x: 560, y: 345, titulo: 'Celular', linhas: ['192.168.30.x (DHCP)', 'VLAN 30 (pessoal)'], cor: 'matcha', lado: 'baixo' } as const;

// ---------- Abas novas das lições de base ----------

const DECISAO_VLANS: Decisao = {
  escolhido: 'Cinco redes separadas por VLAN no mesmo cabo: 10 servidores, 20 IoT, 30 pessoal, 40 visitas e 50 laboratório',
  data: '29/10/2026', adr: 'Guia · seção 3',
  restricoes: [
    { icone: 'shield', texto: 'IoT e visitas sem caminho até os servidores' },
    { icone: 'cable', texto: 'Só 3 cabos chegam aos cômodos' },
    { icone: 'savings', texto: 'Sem comprar um switch por rede' },
  ],
  nota: 'O DNS só traduz nomes; quem decide quem acessa o quê é o firewall do seki. As regras valem com o rack ligado ou desligado.',
  criterios: ['Isola a IoT dos servidores', 'Isola as visitas', 'Cabos novos', 'Custo', 'Se o rack cair'],
  opcoes: [
    { rotulo: 'Escolhida', nome: '5 VLANs no seki e nos switches', escolhida: true, valores: [['sim, pelo firewall do seki', 'ok'], ['sim, Wi-Fi de visitas isolado', 'ok'], ['nenhum: tronco no cabo que já existe', 'ok'], ['switches gerenciáveis (hashi e michi)', 'meio'], ['regras continuam no seki', 'ok']] },
    { rotulo: 'A', nome: 'Uma rede só, sem VLAN', valores: [['não', 'nao'], ['não', 'nao'], ['nenhum', 'ok'], ['o mais barato', 'ok'], ['tudo continua igual', 'ok']], descartada: 'Um aparelho IoT invadido enxergaria o NAS, o cofre de senhas e o painel do roteador.' },
    { rotulo: 'B', nome: 'Só a rede de convidados do roteador', valores: [['não', 'nao'], ['sim', 'ok'], ['nenhum', 'ok'], ['grátis', 'ok'], ['igual', 'ok']], descartada: 'Resolve as visitas, mas o hub M6 e os servidores continuam na mesma rede.' },
    { rotulo: 'C', nome: 'Um switch físico por rede', valores: [['sim', 'ok'], ['sim', 'ok'], ['um cabo por rede em cada cômodo', 'nao'], ['4 switches e cabos novos', 'nao'], ['igual', 'ok']], descartada: 'Exigiria passar cabos novos pela casa e ocuparia o rack de cima.' },
  ],
  ganhos: ['A IoT e as visitas só alcançam a internet', 'Um cabo leva todas as redes até o rack (tronco)', 'O laboratório (VLAN 50) fica isolado atrás do OPNsense', 'As regras sobrevivem a reinício e falta de luz'],
  custos: ['Switches precisam ser gerenciáveis (hashi e michi)', 'Uma mudança errada pode trancar você fora: exige a porta de socorro', 'Tráfego entre VLANs passa pelo seki, a 1 Gb'],
  reavaliar: ['Se aparecer um aparelho que precise falar com outra VLAN (abrir só a porta dele, nunca a VLAN toda)', 'Se ativar IPv6 na IoT ou nas visitas: conferir as regras também em IPv6'],
  fonte: 'Guia do homelab · seção 3, Separação das VLANs (29/10/2026)', secaoGuia: '3',
  ficha: [['VLANs', '10, 20, 30, 40 e 50'], ['Firewall da casa', 'seki (ACL do gateway)'], ['Firewall do laboratório', 'OPNsense (VM mon)'], ['Etiqueta', '802.1Q, 4 bytes']],
  anotacao: 'A 50 não existe no seki nem no hashi: ela é criada só nos dois michi do rack.',
};

const PRATICA_VLANS: Pratica = {
  passos: [
    {
      titulo: 'Criar as redes no Omada', onde: ['Omada Controller', 'Settings', 'Wired Networks', 'LAN', 'Networks', 'Create New LAN'],
      tabela: { colunas: ['Rede', 'VLAN', 'Faixa', 'Gateway'], linhas: [['Servidores', '10', '192.168.10.0/24', '192.168.10.1'], ['IoT', '20', '192.168.20.0/24', '192.168.20.1'], ['Pessoal', '30', '192.168.30.0/24', '192.168.30.1'], ['Visitas', '40', '192.168.40.0/24', '192.168.40.1']] },
      porque: 'Cada VLAN é uma rede /24 própria, e o seki é o gateway (.1) de todas. A 50 fica fora: quem cuida dela é o OPNsense no rack.',
      conferir: { resultado: 'As quatro redes aparecem na lista de LAN com o ID da VLAN e o gateway .1.' },
      erro: 'Se a faixa da WAN (a rede do Nokia) coincidir com 192.168.10.0 a 192.168.40.0, troque a numeração das VLANs antes de seguir.',
      antes: 'Uma rede só (VLAN 1), como vem de fábrica.', depois: 'Quatro redes criadas no seki, ainda sem portas nem Wi-Fi.',
      foco: { no: 'seki', rotulo: 'As redes nascem aqui' },
    },
    {
      titulo: 'Definir DHCP e DNS de cada VLAN', onde: ['Settings', 'Wired Networks', 'LAN', 'Networks', 'editar cada rede', 'DHCP Server'],
      tabela: { colunas: ['Rede', 'DNS entregue pelo DHCP'], linhas: [['10 e 30', '192.168.10.21 e 192.168.10.10 (os dois AdGuards)'], ['20 IoT', '1.1.1.1 e 1.0.0.1 (Cloudflare)'], ['40 Visitas', '94.140.14.14 e 94.140.15.15 (AdGuard DNS público)']] },
      itens: ['Domínio do DHCP: lan.exemplo.com.br', 'Reservas: os IPs da tabela de nomes (servidores de .10 a .30)'],
      porque: 'IoT e visitas usam DNS público para não depender do rack e para não abrir a VLAN 10 para elas.',
      conferir: { titulo: 'Num celular no Wi-Fi pessoal', comando: 'nslookup kura.lan.exemplo.com.br', resultado: 'Server: 192.168.10.21 · Address: 192.168.10.10' },
      antes: 'As redes existem, mas ninguém recebe endereço nelas.', depois: 'Cada VLAN entrega IP, gateway e o DNS certo.',
      foco: { no: 'seki', rotulo: 'DHCP de cada VLAN' },
    },
    {
      titulo: 'Marcar as portas do hashi', onde: ['Omada Controller', 'Devices', 'hashi', 'Ports', 'Profile'],
      tabela: { colunas: ['Porta', 'Vai para', 'Perfil', 'VLANs'], linhas: [['1', 'seki', 'Tronco', '10, 20, 30 e 40 com etiqueta'], ['2', 'Sala (TV)', 'Acesso', '30 sem etiqueta'], ['3', 'Suíte (TV)', 'Acesso', '30 sem etiqueta'], ['4', 'Escritório (rack)', 'Tronco', '10, 20 e 30 com etiqueta'], ['5', 'Hub M6', 'Acesso', '20 sem etiqueta']], destaque: 0 },
      porque: 'Porta tronco leva várias redes com etiqueta; porta de acesso entrega uma só, sem etiqueta, porque a TV e o hub não entendem etiqueta.',
      conferir: { titulo: 'Num notebook ligado no cabo da sala', comando: 'ip -4 addr', resultado: 'inet 192.168.30.x/24 (o cabo da sala está na VLAN 30)' },
      erro: 'Mudar a porta pela qual você está conectado tranca você fora. Configure pela porta de socorro do seki, na VLAN 10, e mude uma porta por vez.',
      antes: 'Todas as portas na VLAN 1, sem etiqueta.', depois: 'Porta 1 é tronco para o seki; cada cômodo recebe só a sua rede.',
      foco: { no: 'hashi', rotulo: 'É aqui que você está mexendo agora' },
    },
    {
      titulo: 'Regras de bloqueio entre redes (ACL)', onde: ['Settings', 'Network Security', 'ACL', 'Gateway ACL'],
      tabela: { colunas: ['Origem', 'Destino', 'Ação'], linhas: [['IoT (20)', 'Servidores, pessoal, visitas e o painel do roteador', 'Bloquear'], ['Visitas (40)', 'Todas as redes da casa e o painel do roteador', 'Bloquear'], ['Pessoal (30)', 'IoT e visitas', 'Bloquear']] },
      porque: 'Sem regra, o seki roteia entre as VLANs: a VLAN separa o tráfego, a ACL decide quem pode cruzar.',
      conferir: { titulo: 'No Wi-Fi de visitas', comando: 'ping 192.168.10.10', resultado: 'Sem resposta (a regra descarta no seki)' },
      antes: 'Redes separadas, mas o seki deixa uma falar com a outra.', depois: 'IoT e visitas só chegam à internet.',
      foco: { no: 'seki', rotulo: 'As regras ficam no gateway' },
    },
    {
      titulo: 'Wi-Fi por VLAN', onde: ['Settings', 'Wireless Networks', 'WLAN'],
      tabela: { colunas: ['Wi-Fi', 'VLAN', 'Detalhe'], linhas: [['Pessoal', '30', '2,4 e 5 GHz'], ['IoT', '20', 'só 2,4 GHz (Tuya e Neo Avant)'], ['Visitas', '40', 'marcar "Guest Network"']] },
      porque: '"Guest Network" isola um convidado do outro e bloqueia o painel do roteador, além da ACL.',
      conferir: { resultado: 'O celular no Wi-Fi pessoal recebe 192.168.30.x; no de visitas, 192.168.40.x.' },
      erro: 'Não conecte nada no Wi-Fi da operadora: ele fica fora das VLANs e do AdGuard.',
      antes: 'Cabos separados por rede, Wi-Fi ainda de fábrica.', depois: 'Cada Wi-Fi cai na sua VLAN.',
      foco: { no: 'cel', rotulo: 'Wi-Fi pessoal = VLAN 30' },
    },
    {
      titulo: 'Testar o isolamento', onde: ['Celular no Wi-Fi de visitas'],
      itens: ['Abrir https://kura.lan.exemplo.com.br: não pode abrir', 'Abrir o painel do roteador (192.168.40.1): não pode abrir', 'Abrir um site com anúncio: os anúncios somem (AdGuard DNS público)', 'Exportar o backup do Omada e guardar no kura'],
      porque: 'O teste é a prova de que as regras funcionam; o backup é o que salva se um aparelho for resetado.',
      conferir: { resultado: 'Os dois painéis falham e a internet funciona normal.' },
      antes: 'Regras feitas, ainda sem prova.', depois: 'Isolamento conferido e configuração guardada.',
      foco: { no: 'm6', rotulo: 'IoT sem caminho para o kura' },
    },
  ],
};

const DECISAO_DNS: Decisao = {
  escolhido: 'AdGuard Home em duas cópias (brabinho e kura) para servidores e pessoal; DNS público para IoT e visitas',
  data: '29/10/2026', adr: 'Guia · seção 3',
  restricoes: [{ icone: 'dns', texto: 'Nomes .lan só existem dentro de casa' }, { icone: 'power_off', texto: 'A internet não pode depender do rack' }, { icone: 'block', texto: 'VLAN 10 fechada para IoT e visitas' }],
  nota: 'As duas cópias ficam no rack. Se ele ficar isolado, a casa navega, mas ninguém da VLAN 30 acha os sites: por isso IoT e visitas usam DNS de fora.',
  criterios: ['Nomes .lan.hakoniwa', 'Bloqueia anúncios', 'Depende do rack', 'Abre a VLAN 10'],
  opcoes: [
    { rotulo: 'Escolhida', nome: 'AdGuard da casa (10 e 30) + DNS público (20 e 40)', escolhida: true, valores: [['sim, para quem precisa', 'ok'], ['sim (casa e visitas)', 'ok'], ['só servidores e pessoal', 'meio'], ['não', 'ok']] },
    { rotulo: 'A', nome: 'AdGuard da casa para todas as redes', valores: [['sim', 'ok'], ['sim', 'ok'], ['todas as redes', 'nao'], ['sim, para IoT e visitas', 'nao']], descartada: 'Exigiria abrir a VLAN 10 para IoT e visitas e faria a internet delas depender do rack.' },
    { rotulo: 'B', nome: 'Só o DNS do roteador', valores: [['não', 'nao'], ['não', 'nao'], ['não', 'ok'], ['não', 'ok']], descartada: 'Sem os nomes .lan e sem bloqueio de anúncios.' },
    { rotulo: 'C', nome: 'Uma cópia só do AdGuard', valores: [['sim', 'ok'], ['sim', 'ok'], ['sim', 'nao'], ['não', 'ok']], descartada: 'Um reinício do brabinho deixaria a casa sem DNS.' },
  ],
  ganhos: ['Nomes como fotos.lan.exemplo.com.br em vez de IP e porta', 'Anúncios bloqueados na casa e nas visitas', 'IoT nunca quebra por filtro (a nuvem da Tuya continua livre)'],
  custos: ['Duas cópias para manter sincronizadas (adguardhome-sync a cada 10 min)', 'Se o rack ficar isolado, a VLAN 30 fica sem DNS até trocar no Omada'],
  reavaliar: ['Se os dois AdGuards caírem juntos com frequência: pôr um terceiro DNS fora do rack'],
  fonte: 'Guia do homelab · seção 3 e Perguntas (29/10/2026)', secaoGuia: '3',
};

const DECISAO_TAILSCALE: Decisao = {
  escolhido: 'Tailscale no LXC rede como roteador de sub-rede; o WireGuard do seki fica de reserva',
  data: '07/11/2026', adr: 'Guia · Perguntas',
  restricoes: [{ icone: 'block', texto: 'CGNAT na fibra e na Starlink' }, { icone: 'lock', texto: 'Nenhuma porta aberta' }, { icone: 'phone_iphone', texto: 'Mesmos nomes .lan na rua' }],
  nota: 'Com CGNAT, nenhuma conexão de fora chega até a casa. O Tailscale funciona porque a conexão sai de dentro.',
  criterios: ['Funciona com CGNAT', 'Porta aberta', 'Nomes .lan na rua', 'Se o rack cair'],
  opcoes: [
    { rotulo: 'Escolhida', nome: 'Tailscale (WireGuard por baixo)', escolhida: true, valores: [['sim', 'ok'], ['nenhuma', 'ok'], ['sim (split DNS)', 'ok'], ['cai junto', 'meio']] },
    { rotulo: 'A', nome: 'Abrir portas + DDNS', valores: [['não', 'nao'], ['várias', 'nao'], ['não', 'nao'], ['—', 'meio']], descartada: 'Com CGNAT não há IP público: a porta aberta nunca recebe nada.' },
    { rotulo: 'B', nome: 'WireGuard do seki', valores: [['só com IP público', 'nao'], ['uma', 'meio'], ['manual', 'meio'], ['funciona', 'ok']], descartada: 'Fica de reserva: funciona com o rack desligado, mas só no dia em que a fibra der IP público.' },
    { rotulo: 'C', nome: 'VPN de assinatura', valores: [['—', 'nao'], ['nenhuma', 'ok'], ['não', 'nao'], ['—', 'nao']], descartada: 'Serve para esconder a navegação, não para entrar em casa.' },
  ],
  ganhos: ['Entrar em casa pela rua sem abrir nada', 'Funciona também na Starlink (reserva)', 'Criptografia de ponta a ponta'],
  custos: ['Depende do LXC rede no brabinho', 'Quem chega pelo Tailscale aparece no Caddy com o IP do LXC rede'],
  reavaliar: ['Se a fibra passar a ter IP público fixo: o WireGuard do seki vira uma segunda entrada útil'],
  fonte: 'Guia do homelab · seção 3 (CGNAT) e Perguntas (07/11/2026)',
};

const PRATICA_TAILSCALE: Pratica = {
  passos: [
    { titulo: 'Instalar no LXC rede', onde: ['Proxmox', 'brabinho', 'LXC rede', 'Console'], itens: ['Liberar o /dev/net/tun no LXC', 'Instalar o Tailscale e entrar na conta'], porque: 'Sem o /dev/net/tun o contêiner não consegue criar o túnel.', conferir: { comando: 'tailscale status', resultado: 'O LXC rede aparece como conectado, com um IP 100.x' }, antes: 'O brabinho só existe dentro de casa.', depois: 'O LXC rede está na rede do Tailscale.', foco: { no: 'brabinho', rotulo: 'O túnel começa aqui' } },
    { titulo: 'Anunciar a rede da casa', onde: ['LXC rede', 'Console'], itens: ['tailscale up --advertise-routes=192.168.10.0/24', 'No painel do Tailscale: aprovar a rota'], porque: 'O celular só alcança 192.168.10.x se alguém dentro de casa anunciar a rota.', conferir: { resultado: 'A rota 192.168.10.0/24 aparece aprovada no painel do Tailscale.' }, antes: 'Só o LXC rede é alcançável pelo túnel.', depois: 'Toda a VLAN 10 é alcançável pelo túnel.', foco: { no: 'brabinho', rotulo: 'Roteador de sub-rede' } },
    { titulo: 'Split DNS', onde: ['Painel do Tailscale', 'DNS'], itens: ['Servidor de nomes: 192.168.10.21', 'Restrito ao domínio lan.exemplo.com.br'], porque: 'Assim os mesmos nomes funcionam na rua, e o resto da navegação não passa por casa.', conferir: { titulo: 'No celular, no 4G, com o Tailscale ligado', comando: 'abrir painel.lan.exemplo.com.br', resultado: 'O painel abre com cadeado' }, erro: 'A regra "só administradores" do admin.lan precisa considerar o IP do LXC rede (192.168.10.21).', antes: 'Na rua, os nomes .lan não existem.', depois: 'Na rua, os nomes .lan funcionam como em casa.', foco: { no: 'apps', rotulo: 'O Caddy recebe pelo túnel' } },
  ],
};


// ---------- Abas das lições 1 a 3, 5 e 6 e da trilha Eletricidade (10/11/2026) ----------

const DECISAO_IP: Decisao = {
  escolhido: 'Uma rede /24 por VLAN, com o número da VLAN no terceiro número do IP (192.168.VLAN.x) e o gateway sempre no .1',
  data: '28/10/2026', adr: 'Guia · seção 16',
  restricoes: [{ icone: 'lan', texto: 'Cinco VLANs' }, { icone: 'dns', texto: 'Servidores com IP fixo' }, { icone: 'router', texto: 'Não colidir com a rede do Nokia' }],
  nota: 'Os servidores já nascem nos endereços definitivos, porque o seki chega antes deles. A tabela de nomes e endereços fica no Guia, seção 16.',
  criterios: ['Ler a VLAN pelo IP', 'Endereços por rede', 'Separação entre redes', 'Risco de colisão com o Nokia'],
  opcoes: [
    { rotulo: 'Escolhida', nome: '192.168.VLAN.0/24 por VLAN', escolhida: true, valores: [['sim: .10. é a VLAN 10', 'ok'], ['254', 'ok'], ['uma rede por VLAN', 'ok'], ['conferir no dia', 'meio']] },
    { rotulo: 'A', nome: 'Uma rede grande só (/16)', valores: [['não', 'nao'], ['65 mil', 'ok'], ['nenhuma', 'nao'], ['alto', 'nao']], descartada: 'Sem separação, as VLANs não teriam sentido: todo mundo na mesma rede.' },
    { rotulo: 'B', nome: 'Faixas sem relação com a VLAN', valores: [['não', 'nao'], ['254', 'ok'], ['sim', 'ok'], ['igual', 'meio']], descartada: 'Funciona, mas obriga a decorar qual faixa é de qual rede.' },
  ],
  ganhos: ['Olhando o IP você sabe a rede: 192.168.20.x é IoT', 'O gateway é sempre o .1: fácil de lembrar e de conferir', '254 endereços por rede sobram para a casa'],
  custos: ['Se a rede do Nokia usar uma dessas faixas, é preciso trocar a numeração no dia da instalação'],
  reavaliar: ['Se a WAN do seki receber um IP dentro de 192.168.10.0 a 192.168.40.0'],
  fonte: 'Guia do homelab · seções 3 e 16', secaoGuia: '16',
};

const PRATICA_IP: Pratica = {
  passos: [
    { titulo: 'Conferir a rede do Nokia', onde: ['Omada', 'Devices', 'seki', 'WAN 1'], itens: ['Anotar o IP e o gateway que a WAN 1 recebeu'], porque: 'Duas redes com a mesma faixa dos dois lados do seki não se acham.', conferir: { resultado: 'O IP da WAN 1 fica fora de 192.168.10.0 a 192.168.40.0.' }, erro: 'Se coincidir, troque a numeração das VLANs antes de criar as redes.', antes: 'Faixas ainda não conferidas.', depois: 'Plano de endereços livre de colisão.', foco: { no: 'seki', rotulo: 'IP da WAN 1' } },
    { titulo: 'Reservar os IPs da tabela', onde: ['Omada', 'Clients', 'cada servidor', 'Use Fixed IP Address'], tabela: { colunas: ['Nome', 'IP'], linhas: [['kura', '192.168.10.10'], ['brabinho', '192.168.10.11'], ['sensei', '192.168.10.12'], ['ronin', '192.168.10.13'], ['casa · rede · apps · monitor', '192.168.10.20 a .23'], ['mon', '192.168.10.24'], ['shinobi', '192.168.10.30']] }, porque: 'Nomes, proxy e pastas de rede apontam para esses IPs.', conferir: { titulo: 'No kura', comando: 'ip -4 addr', resultado: 'inet 192.168.10.10/24' }, antes: 'Servidores com IP qualquer.', depois: 'Cada servidor sempre no IP da tabela.', foco: { no: 'kura', rotulo: '192.168.10.10' } },
    { titulo: 'Testar quem está em qual rede', onde: ['Notebook ou celular'], itens: ['No Wi-Fi pessoal: o IP começa com 192.168.30.', 'No cabo da sala: também 192.168.30.', 'Gateway sempre o .1 da rede'], porque: 'O terceiro número do IP mostra a VLAN sem abrir nenhum painel.', conferir: { comando: 'ip route', resultado: 'default via 192.168.30.1' }, antes: '—', depois: 'Você lê a rede pelo IP.', foco: { no: 'cel', rotulo: '192.168.30.x' } },
  ],
};

const DECISAO_DHCP: Decisao = {
  escolhido: 'Todos os IPs vêm do DHCP do seki; os servidores têm reserva por MAC, não IP digitado no aparelho',
  data: '28/10/2026', adr: 'Guia · seção 16',
  restricoes: [{ icone: 'dns', texto: 'IP dos servidores não pode mudar' }, { icone: 'tune', texto: 'Um lugar só para mudar' }, { icone: 'router', texto: 'O seki chega antes dos servidores' }],
  nota: '"Os IPs são reservados no ER706W" (Guia, seção 16). O DHCP entrega também o gateway, os DNS da rede e o domínio lan.exemplo.com.br.',
  criterios: ['IP sempre igual', 'Onde muda', 'DNS e domínio', 'Risco de IP duplicado'],
  opcoes: [
    { rotulo: 'Escolhida', nome: 'DHCP com reserva no seki', escolhida: true, valores: [['sim', 'ok'], ['só no Omada', 'ok'], ['vêm junto', 'ok'], ['baixo', 'ok']] },
    { rotulo: 'A', nome: 'IP fixo digitado em cada aparelho', valores: [['sim', 'ok'], ['em cada aparelho', 'nao'], ['digitar à mão', 'meio'], ['alto: o DHCP pode entregar o mesmo IP', 'nao']], descartada: 'A configuração fica espalhada, e um IP fora da reserva pode ser entregue a outro aparelho.' },
    { rotulo: 'B', nome: 'DHCP sem reserva', valores: [['não', 'nao'], ['—', 'meio'], ['vêm junto', 'ok'], ['—', 'meio']], descartada: 'Um servidor que volta com outro IP quebra nomes, proxy e pastas.' },
  ],
  ganhos: ['Mudar um IP é mudar uma linha no Omada', 'Todo aparelho recebe DNS e domínio certos sem configurar nada'],
  custos: ['Se o seki estiver fora, um aparelho novo não ganha endereço (os que já têm continuam até a validade)'],
  reavaliar: ['Se um aparelho não aceitar DHCP: aí sim IP fixo nele, fora da faixa do DHCP'],
  fonte: 'Guia do homelab · seção 16 e Manual (seki)', secaoGuia: '16',
};

const PRATICA_DHCP: Pratica = {
  passos: [
    { titulo: 'Ligar o DHCP de cada VLAN', onde: ['Omada', 'Settings', 'Wired Networks', 'LAN', 'Networks', 'DHCP Server'], tabela: { colunas: ['Campo', 'Valor'], linhas: [['DHCP Server', 'ligado'], ['Domínio', 'lan.exemplo.com.br'], ['Validade', '24 h'], ['DNS (10 e 30)', '192.168.10.21 e 192.168.10.10']] }, porque: 'O DHCP entrega IP, gateway, DNS e domínio de uma vez.', conferir: { titulo: 'Num celular novo no Wi-Fi pessoal', resultado: 'IP 192.168.30.x, gateway 192.168.30.1, DNS 192.168.10.21' }, antes: 'Aparelho novo sem endereço.', depois: 'Aparelho novo pronto para navegar.', foco: { no: 'seki', rotulo: 'DHCP de cada VLAN' } },
    { titulo: 'Reservar os servidores', onde: ['Omada', 'Clients', 'kura', 'Use Fixed IP Address'], itens: ['Reserva pelo MAC da placa de rede', 'IP da tabela do Guia'], porque: 'O mesmo aparelho recebe sempre o mesmo IP, sem digitar nada nele.', conferir: { titulo: 'Reiniciar o kura', resultado: 'Volta em 192.168.10.10' }, antes: 'O kura pode voltar com outro IP.', depois: 'O kura volta sempre no .10.', foco: { no: 'kura', rotulo: 'Reserva por MAC' } },
    { titulo: 'Ver o DORA acontecer', onde: ['Notebook', 'terminal'], itens: ['Desconectar e reconectar o Wi-Fi'], porque: 'Discover, Offer, Request e Ack aparecem no registro do sistema.', conferir: { comando: 'journalctl -u NetworkManager | grep -i dhcp', resultado: 'state changed ... lease 192.168.30.x' }, antes: '—', depois: 'Você viu o DORA na prática.', foco: { no: 'cel', rotulo: 'Discover → Ack' } },
  ],
};

const PRATICA_DNS: Pratica = {
  passos: [
    { titulo: 'Instalar os dois AdGuards', onde: ['brabinho', 'LXC rede'], itens: ['Principal no LXC rede (script oficial), 192.168.10.21', 'Reserva como app no TrueNAS do kura, 192.168.10.10'], porque: 'Duas cópias: uma pode cair ou atualizar sem a casa ficar sem DNS.', conferir: { comando: 'dig +short google.com @192.168.10.21', resultado: 'um IP público' }, antes: 'Sem DNS da casa.', depois: 'Dois DNS respondendo.', foco: { no: 'brabinho', rotulo: 'AdGuard principal' } },
    { titulo: 'Saída criptografada e listas', onde: ['AdGuard', 'Settings', 'DNS settings', 'Upstream DNS servers'], itens: ['Servidores com DNS-over-HTTPS (Cloudflare e Quad9)', 'Lista padrão do AdGuard e mais uma ou duas brasileiras'], porque: 'O que vai para fora não é lido no caminho; listas demais quebram sites.', conferir: { comando: 'dig +short ads.exemplo.com @192.168.10.21', resultado: '0.0.0.0 (bloqueado)' }, antes: 'Consultas em texto aberto.', depois: 'Consultas criptografadas e anúncios bloqueados.', foco: { no: 'brabinho', rotulo: 'DoH para fora' } },
    { titulo: 'Reescritas da casa', onde: ['AdGuard', 'Filters', 'DNS rewrites'], tabela: { colunas: ['Nome', 'Responde'], linhas: [['*.lan.exemplo.com.br', '192.168.10.22 (Caddy)'], ['kura.lan.exemplo.com.br', '192.168.10.10'], ['brabinho.lan.exemplo.com.br', '192.168.10.11']] }, porque: 'Os serviços passam pelo Caddy (HTTPS); as máquinas têm o nome próprio para SSH e pastas.', conferir: { comando: 'dig +short fotos.lan.exemplo.com.br @192.168.10.21', resultado: '192.168.10.22' }, antes: 'Nomes .lan não existem.', depois: 'Nomes .lan respondem.', foco: { no: 'brabinho', rotulo: '*.lan → Caddy' } },
    { titulo: 'Sincronizar e entregar pelo DHCP', onde: ['LXC apps', 'adguardhome-sync'], itens: ['Cópia do principal para o reserva a cada 10 minutos', 'No seki: DNS das VLANs 10 e 30 = 192.168.10.21 e 192.168.10.10'], porque: 'As duas cópias respondem igual; o DHCP manda os aparelhos usarem as duas.', conferir: { comando: 'dig +short fotos.lan.exemplo.com.br @192.168.10.10', resultado: '192.168.10.22 (a reserva responde igual)' }, antes: 'A reserva desatualizada.', depois: 'As duas cópias iguais e em uso.', foco: { no: 'brabinho', rotulo: 'Sincroniza a cada 10 min' } },
  ],
};

const DECISAO_FIREWALL: Decisao = {
  escolhido: 'O seki é o firewall da casa; o OPNsense (VM mon) cuida só do laboratório, na VLAN 50',
  data: '04/11/2026', adr: 'Guia · Perguntas',
  restricoes: [{ icone: 'wifi', texto: 'A casa não pode cair com o rack' }, { icone: 'school', texto: 'Aprender firewall de verdade' }, { icone: 'savings', texto: 'Sem comprar nada' }],
  nota: 'Pergunta de 04/11/2026: vale um firewall dedicado para aprender? Sim, mas só para o laboratório. Se o brabinho reiniciar, só o laboratório fica sem internet.',
  criterios: ['Se o brabinho cair', 'Aprendizado', 'Compra', 'Regras da casa'],
  opcoes: [
    { rotulo: 'Escolhida', nome: 'seki na casa + OPNsense no laboratório', escolhida: true, valores: [['casa segue', 'ok'], ['regras, NAT, IDS, VPN', 'ok'], ['nenhuma', 'ok'], ['no seki', 'ok']] },
    { rotulo: 'A', nome: 'OPNsense como roteador principal', valores: [['casa sem internet', 'nao'], ['total', 'ok'], ['nenhuma (VM)', 'ok'], ['no brabinho', 'nao']], descartada: 'Um reinício do brabinho derrubaria a casa inteira.' },
    { rotulo: 'B', nome: 'Só o seki, sem laboratório', valores: [['casa segue', 'ok'], ['pouco', 'nao'], ['nenhuma', 'ok'], ['no seki', 'ok']], descartada: 'Seguro, mas sem onde praticar sem risco.' },
  ],
  ganhos: ['A casa nunca depende do laboratório', 'Um lugar para errar à vontade (VLAN 50)', 'Nenhuma compra: as VLANs passam pela porta que o EQ14 já usa'],
  custos: ['Dois firewalls para entender', 'O OPNsense usa 2 GB do brabinho quando ligado'],
  reavaliar: ['Se o seki deixar de dar conta das regras da casa'],
  fonte: 'Guia do homelab · Perguntas (04/11/2026) e seção 3', secaoGuia: '3',
};

const PRATICA_FIREWALL: Pratica = {
  passos: [
    { titulo: 'Bloquear IoT e visitas', onde: ['Omada', 'Settings', 'Network Security', 'ACL', 'Gateway ACL'], tabela: { colunas: ['Origem', 'Destino', 'Ação'], linhas: [['IoT (20)', 'redes da casa e painel do roteador', 'Deny'], ['Visitas (40)', 'redes da casa e painel do roteador', 'Deny'], ['Pessoal (30)', 'IoT e visitas', 'Deny']] }, porque: 'Sem regra, o seki roteia entre todas as VLANs.', conferir: { titulo: 'No Wi-Fi de visitas', comando: 'ping 192.168.10.10', resultado: 'Sem resposta' }, antes: 'Todas as redes se alcançam pelo seki.', depois: 'Só a pessoal alcança os servidores.', foco: { no: 'seki', rotulo: 'Gateway ACL' } },
    { titulo: 'Wi-Fi de visitas como Guest Network', onde: ['Omada', 'Settings', 'Wireless Networks', 'WLAN', 'Visitas'], itens: ['Marcar "Guest Network"'], porque: 'Isola um convidado do outro e bloqueia o painel do roteador, além da ACL.', conferir: { resultado: 'Dois celulares de visita não se enxergam.' }, antes: 'Visitas se enxergam.', depois: 'Cada visita isolada.', foco: { no: 'visita', rotulo: 'Guest Network' } },
    { titulo: 'Testar com IPv6 também', onde: ['Omada', 'Settings', 'Wired Networks', 'LAN'], itens: ['Deixar o IPv6 só nas VLANs 10 e 30 até conferir as regras em IPv6'], porque: 'Uma regra só em IPv4 deixaria uma porta aberta pelo IPv6.', conferir: { resultado: 'VLANs 20 e 40 sem endereço IPv6.' }, antes: '—', depois: 'Isolamento valendo em IPv4 e IPv6.', foco: { no: 'seki', rotulo: 'IPv6 só em 10 e 30' } },
  ],
};

const DECISAO_NAT: Decisao = {
  escolhido: 'Nenhuma porta aberta e nenhum DDNS: o acesso de fora é só pelo Tailscale',
  data: '28/10/2026', adr: 'Guia · seção 3',
  restricoes: [{ icone: 'public_off', texto: 'CGNAT na fibra e na Starlink' }, { icone: 'lock', texto: 'Nada exposto na internet' }, { icone: 'swap_horiz', texto: 'Funcionar nas duas WANs' }],
  nota: 'A Você Telecom não entrega IP público e a Starlink também usa CGNAT: nenhuma conexão de fora chega, em nenhuma rota.',
  criterios: ['Funciona com CGNAT', 'Exposição', 'Funciona na Starlink', 'Custo'],
  opcoes: [
    { rotulo: 'Escolhida', nome: 'Sem portas, só Tailscale', escolhida: true, valores: [['sim', 'ok'], ['nenhuma', 'ok'], ['sim', 'ok'], ['grátis', 'ok']] },
    { rotulo: 'A', nome: 'Redirecionar portas + DDNS', valores: [['não', 'nao'], ['serviços expostos', 'nao'], ['não', 'nao'], ['grátis', 'ok']], descartada: 'Com CGNAT a porta aberta nunca recebe nada; e, se recebesse, exporia os serviços.' },
    { rotulo: 'B', nome: 'Plano com IP público fixo', valores: [['sim', 'ok'], ['depende', 'meio'], ['não (Starlink segue CGNAT)', 'nao'], ['mais caro', 'nao']], descartada: 'Não é preciso para entrar em casa; fica como possibilidade futura.' },
  ],
  ganhos: ['Nada da casa aparece na internet', 'O mesmo acesso nas duas internets'],
  custos: ['Jogos online podem mostrar NAT moderado ou restrito, e nenhuma rota resolve isso'],
  reavaliar: ['Se a fibra passar a ter IP público fixo'],
  fonte: 'Guia do homelab · seção 3 (CGNAT)', secaoGuia: '3',
};

const PRATICA_NAT: Pratica = {
  passos: [
    { titulo: 'Ver o NAT funcionando', onde: ['Celular na VLAN 30'], itens: ['Abrir um site que mostra o seu IP público'], porque: 'O site vê o IP da operadora, não o 192.168.30.x: é o NAT.', conferir: { resultado: 'O IP mostrado não começa com 192.168.' }, antes: '—', depois: 'Você viu a tradução de endereço.', foco: { no: 'seki', rotulo: 'NAT na saída' } },
    { titulo: 'Conferir que não há portas abertas', onde: ['Omada', 'Settings', 'Transmission', 'NAT', 'Port Forwarding'], porque: 'A lista vazia é a regra do projeto.', conferir: { resultado: 'Nenhuma regra de redirecionamento.' }, antes: '—', depois: 'Nada exposto.', foco: { no: 'seki', rotulo: 'Port Forwarding vazio' } },
    { titulo: 'Comparar as duas WANs', onde: ['Omada', 'Dashboard', 'Internet'], itens: ['Anotar o IP da WAN 1 (rede do Nokia)', 'Anotar o IP da WAN 2 (100.64.x.x da Starlink)'], porque: '100.64.0.0/10 é a faixa reservada para CGNAT: prova de que não há IP público.', conferir: { resultado: 'WAN 2 em 100.64.x.x.' }, antes: '—', depois: 'Você sabe por que portas abertas não funcionariam.', foco: { no: 'star', rotulo: 'CGNAT 100.64.x.x' } },
  ],
};

const DECISAO_POTENCIA: Decisao = {
  escolhido: 'hori = Intelbras XNB 720 BI (720 VA / 360 W, bivolt, 6 tomadas), cada fonte direto numa tomada',
  data: '06/11/2026', adr: 'Guia · seções 3 e 9',
  restricoes: [{ icone: 'bolt', texto: 'Carga de ~25 W hoje, ~55 a 65 W com a Starlink' }, { icone: 'power', texto: '6 aparelhos no andar de cima' }, { icone: 'straighten', texto: 'Cabe em pé no rack de 5U' }],
  nota: 'Em 29/10 a referência era o APC BVX600BI-BR, de 4 tomadas, com um filtro de linha numa delas. Com 6 tomadas, cada fonte vai direto no nobreak.',
  criterios: ['Tomadas', 'Folga de potência', 'Filtro de linha', 'Comprado'],
  opcoes: [
    { rotulo: 'Escolhida', nome: 'Intelbras XNB 720 BI', escolhida: true, valores: [['6', 'ok'], ['360 W para ~65 W', 'ok'], ['não precisa', 'ok'], ['08/11/2026, R$ 374,90', 'ok']] },
    { rotulo: 'A', nome: 'APC BVX600BI-BR', valores: [['4', 'nao'], ['sim', 'ok'], ['precisa', 'nao'], ['—', 'meio']], descartada: 'Com 4 tomadas, exigia um filtro de linha para o ES205G e o M6.' },
    { rotulo: 'B', nome: 'Sem nobreak no andar de cima', valores: [['direto na parede', 'meio'], ['não se aplica', 'meio'], ['—', 'meio'], ['nada a comprar', 'ok']], descartada: 'Na falta de luz, a internet cai junto: o roteador e a ONU ficam sem energia.' },
  ],
  ganhos: ['Uma fonte por tomada, sem filtro', 'Folga grande: a carga fica abaixo de 20% dos 360 W'],
  custos: ['Sem USB: o hori não avisa ninguém (fica fora do NUT)', 'As 6 tomadas ficam em uso'],
  reavaliar: ['Quando a bateria perder autonomia (2 a 3 anos)'],
  fonte: 'Guia do homelab · seção 9 e Manual (hori)', secaoGuia: '9',
};

const PRATICA_POTENCIA: Pratica = {
  passos: [
    { titulo: 'Carregar antes de usar', onde: ['Tomada do teto', 'entrada 1'], itens: ['Ligar o hori sozinho e deixar a bateria carregar por ~8 horas', 'Conferir que a saída é de 120 V'], porque: 'Bateria cheia antes do primeiro teste.', conferir: { resultado: 'Luz de rede normal, sem alarme.' }, antes: 'Nobreak novo.', depois: 'Bateria pronta.', foco: { no: 'hori', rotulo: '8 h carregando' } },
    { titulo: 'Somar as cargas', onde: ['Ficha de cada aparelho'], tabela: { colunas: ['Aparelho', 'Potência'], linhas: [['seki', '~10 W (estimativa)'], ['hashi', 'até 3,1 W'], ['hub M6 e Nokia', 'pouco'], ['Starlink (fase 2)', '~30 W'], ['Total com Starlink', '~55 a 65 W de 360 W']] }, porque: 'O limite que vale é em watts, não em VA.', conferir: { resultado: 'Bem abaixo de 360 W.' }, antes: '—', depois: 'Carga conhecida.', foco: { no: 'seki', rotulo: '~10 W' } },
    { titulo: 'Teste de aceitação', onde: ['Disjuntor da tomada do teto'], itens: ['Desligar por 2 minutos com tudo ligado', 'Num fim de semana, um teste mais longo para medir a autonomia'], porque: 'A internet não pode cair na falta de luz.', conferir: { resultado: 'A internet não cai; o hori apita (normal: está na bateria).' }, antes: 'Sem prova.', depois: 'Autonomia anotada.', foco: { no: 'hori', rotulo: 'Desligue o disjuntor' } },
  ],
};

const DECISAO_CONSUMO: Decisao = {
  escolhido: 'O ronin fica em repouso fora das janelas de uso (madrugada, jogo e laboratório)',
  data: '31/10/2026', adr: 'Guia · seções 14 e 21',
  restricoes: [{ icone: 'bolt', texto: 'R$ 1,11 por kWh' }, { icone: 'sports_esports', texto: 'Jogo acorda pelo Home Assistant' }, { icone: 'bedtime', texto: 'Repouso ~1,5 W' }],
  nota: 'Parado ligado, o SER7 gasta ~22 W; com 4 h de jogo por dia a ~70 W e repouso de verdade no resto, a média fica em ~13 W.',
  criterios: ['Média', 'R$ por mês', 'Pronto para jogar', 'Tarefas da madrugada'],
  opcoes: [
    { rotulo: 'Escolhida', nome: 'Repouso fora das janelas', escolhida: true, valores: [['~13 W', 'ok'], ['~R$ 10,53', 'ok'], ['Wake on LAN pelo HA', 'meio'], ['02h30 às 05h30', 'ok']] },
    { rotulo: 'A', nome: 'Ligado o tempo todo', valores: [['~22 W parado', 'nao'], ['~R$ 7 a mais', 'nao'], ['na hora', 'ok'], ['sim', 'ok']], descartada: 'Gasta energia esperando, sem ganho no dia a dia.' },
  ],
  ganhos: ['~R$ 7 por mês a menos', 'Menos calor no yagura'],
  custos: ['Leva alguns segundos para acordar antes de jogar'],
  reavaliar: ['Se o ronin passar a rodar algo que precise ficar sempre ligado'],
  fonte: 'Guia do homelab · seções 14 e 21', secaoGuia: '14',
};

const PRATICA_CONSUMO: Pratica = {
  passos: [
    { titulo: 'Fazer a conta de cada aparelho', onde: ['Guia', 'seção 14'], itens: ['kWh/mês = W × 24 × 30 / 1000', 'R$/mês = kWh × 1,11'], porque: 'É a mesma conta da fatura.', conferir: { resultado: 'kura: 10 W → 7,3 kWh → ~R$ 8,10' }, antes: '—', depois: 'Custo de cada aparelho.', foco: { no: 'kura', rotulo: '~R$ 8,10/mês' } },
    { titulo: 'Medir de verdade pelo NUT', onde: ['Grafana', 'painel do ishigaki'], porque: 'Os números do Guia são estimativas; o nobreak mede a carga real em watts.', conferir: { comando: 'upsc ishigaki@192.168.10.10 ups.load', resultado: 'percentual da carga do nobreak' }, antes: 'Só estimativas.', depois: 'Carga medida.', foco: { no: 'ishigaki', rotulo: 'Carga real' } },
    { titulo: 'Comparar com a fatura', onde: ['Fatura da distribuidora de energia'], itens: ['Comparar o kWh do mês seguinte com o consumo do mês anterior'], porque: 'A diferença deve ficar perto de 55 kWh sem a Starlink.', conferir: { resultado: 'Aumento de ~11% a 15%.' }, antes: '—', depois: 'Estimativa conferida.', foco: { no: 'ishigaki', rotulo: 'Comparar' } },
  ],
};

const DECISAO_AUTONOMIA: Decisao = {
  escolhido: 'O kura é o mestre do NUT: recebe o USB do ishigaki e avisa os outros pela rede',
  data: '31/10/2026', adr: 'Guia · seção 17 e Manual (NUT)',
  restricoes: [{ icone: 'usb', texto: 'O nobreak tem uma USB só' }, { icone: 'format_list_numbered', texto: 'Ordem: ronin, sensei → brabinho → kura' }, { icone: 'database', texto: 'Os dados ficam no kura' }],
  nota: 'Pela ordem de desligamento, o kura é o último: por isso é ele quem fica com o cabo e manda os outros desligarem.',
  criterios: ['Desliga por último', 'Serviço nativo', 'Cabo curto'],
  opcoes: [
    { rotulo: 'Escolhida', nome: 'Mestre no kura', escolhida: true, valores: [['sim', 'ok'], ['UPS do TrueNAS', 'ok'], ['TT 1', 'ok']] },
    { rotulo: 'A', nome: 'Mestre no brabinho', valores: [['não: desliga antes do kura', 'nao'], ['nut no Proxmox', 'ok'], ['TT 1', 'ok']], descartada: 'Desligaria antes do kura e ninguém mais avisaria.' },
    { rotulo: 'B', nome: 'Sem NUT', valores: [['—', 'nao'], ['—', 'nao'], ['—', 'meio']], descartada: 'Na bateria vazia, tudo desliga de uma vez: risco para os dados.' },
  ],
  ganhos: ['Desligamento em ordem, sem perder dados', 'Religa sozinho quando a luz volta'],
  custos: ['Cada cliente precisa do usuário e da senha do NUT (no Vaultwarden)'],
  reavaliar: ['Se a ordem de desligamento mudar'],
  fonte: 'Manual (NUT e ishigaki) e Guia, seção 17', secaoGuia: '17',
};

const PRATICA_AUTONOMIA: Pratica = {
  passos: [
    { titulo: 'Mestre no TrueNAS', onde: ['TrueNAS', 'System Settings', 'Services', 'UPS'], itens: ['Modo mestre, driver detectado pela USB', 'Usuário e senha para os clientes (Vaultwarden)', 'Desligar com a bateria num nível seguro'], porque: 'O kura recebe o estado do nobreak e repassa pela rede.', conferir: { comando: 'upsc ishigaki@localhost ups.status', resultado: 'OL' }, antes: 'O nobreak não avisa ninguém.', depois: 'O kura sabe quando a luz cai.', foco: { no: 'kura', rotulo: 'Mestre do NUT' } },
    { titulo: 'Clientes', onde: ['brabinho, sensei, ronin', 'upsmon'], itens: ['Apontar para 192.168.10.10 (IP, não nome)', 'Mesmo usuário e senha'], porque: 'Pelo IP, o aviso funciona mesmo sem DNS.', conferir: { titulo: 'No brabinho', comando: 'upsc ishigaki@192.168.10.10 ups.status', resultado: 'OL' }, antes: 'Só o kura sabe.', depois: 'Todos recebem o aviso.', foco: { no: 'brabinho', rotulo: 'Cliente upsmon' } },
    { titulo: 'BIOS: ligar com a energia', onde: ['BIOS de cada aparelho'], porque: 'Quando a luz volta, tudo religa sozinho.', conferir: { resultado: 'Tirando e voltando a energia, o aparelho liga.' }, antes: 'Precisa apertar o botão.', depois: 'Religa sozinho.', foco: { no: 'sensei', rotulo: 'Ligar ao receber energia' } },
    { titulo: 'Teste de falta de luz', onde: ['Tomada da parede do ishigaki'], itens: ['A cada 6 meses'], porque: 'Só o teste prova a ordem de desligamento.', conferir: { resultado: 'ronin e sensei desligam, depois o brabinho, por último o kura.' }, antes: 'Sem prova.', depois: 'Ordem conferida.', foco: { no: 'ishigaki', rotulo: 'Teste a cada 6 meses' } },
  ],
};

export const EXTRAS: Record<string, Partial<Licao>> = {
  'rede/ip': { decisao: DECISAO_IP, pratica: PRATICA_IP },
  'rede/dhcp': { decisao: DECISAO_DHCP, pratica: PRATICA_DHCP },
  'rede/firewall': { decisao: DECISAO_FIREWALL, pratica: PRATICA_FIREWALL },
  'rede/nat': { decisao: DECISAO_NAT, pratica: PRATICA_NAT },
  'eletricidade/potencia': { decisao: DECISAO_POTENCIA, pratica: PRATICA_POTENCIA },
  'eletricidade/consumo': { decisao: DECISAO_CONSUMO, pratica: PRATICA_CONSUMO },
  'eletricidade/autonomia': { decisao: DECISAO_AUTONOMIA, pratica: PRATICA_AUTONOMIA },
  'rede/vlans': { decisao: DECISAO_VLANS, pratica: PRATICA_VLANS },
  'rede/dns': { decisao: DECISAO_DNS, pratica: PRATICA_DNS },
  'rede/tailscale': { decisao: DECISAO_TAILSCALE, pratica: PRATICA_TAILSCALE },
};

// ---------- Lições 8 a 12 ----------

export const LICOES_REDE: Licao[] = [
  {
    id: 'rede/entrada', trilha: 'rede', n: 8, titulo: 'A entrada da internet: DMZ e as rotas A, B e C', curto: 'Entrada e DMZ', sub: 'Nokia → seki pela DMZ', kanji: '門', nivel: 'Básico', minutos: 14,
    resumo: [
      'A fibra chega no roteador da **Você Telecom** (o Nokia, em comodato). Ele não sai: a operadora não libera modo bridge nem a senha de administrador.',
      'Por isso o caminho é a **Rota B**: o suporte aponta a **DMZ** do Nokia para o seki. Tudo o que chega da internet sem ter sido pedido vai direto para o seki, e o firewall que vale é o dele.',
      'A DMZ não abre a casa para a internet: com **CGNAT** nada de fora chega nem ao Nokia. Ela só deixa o caminho mais simples e evita o NAT duplo.',
    ],
    acoes: ['Clique no Nokia e no seki para ver o papel de cada um', 'Troque a rota abaixo e veja o caminho do pacote'],
    ligacoes: [{ titulo: 'Nokia → seki', texto: 'WAN 1 do seki recebe o cabo do Nokia; a DMZ aponta para o IP que ela recebeu.', host: 'seki' }, { titulo: 'Wi-Fi da operadora', texto: 'Fica ligado (o suporte não desliga) como Wi-Fi de emergência; ninguém usa no dia a dia.' }],
    exemplo: { titulo: 'No dia da instalação', codigo: '1. Ligar o seki no Nokia\n2. Anotar no Omada o IP da WAN 1 e o gateway\n3. Pedir a DMZ para esse IP (0800 701 2005)\n4. Testar a internet pelo seki', nota: 'O suporte atende de segunda a sexta, das 8h às 18h, e sábado das 8h às 12h.' },
    especificacoes: [['Rota escolhida', 'B (DMZ para o seki)'], ['Rota A', 'bridge: a operadora não libera'], ['Rota C', 'NAT duplo, se a DMZ falhar'], ['IP público', 'não (CGNAT)'], ['IP do seki na WAN', 'não pode ser reservado']],
    chamada: { titulo: 'DMZ só para o seki', texto: 'Nunca aponte a DMZ para um computador, o NAS ou um servidor: eles ficariam sem firewall na frente. O seki é um roteador com firewall; é o único lugar certo.' },
    experimente: {
      titulo: 'Rota da entrada', rotulo: 'Como o pacote passa pelo Nokia', de: { texto: 'internet', cor: 'grafite' }, para: { texto: 'seki', cor: 'indigo' },
      opcoes: [
        { nome: 'ROTA B (DMZ)', destaque: 'matcha', monitor: 'caminho', linhas: [{ ok: true, texto: 'Nokia repassa tudo ao seki (DMZ) → um NAT só no caminho de dentro' }, { ok: null, texto: 'O firewall que decide é o do seki, com as VLANs.' }] },
        { nome: 'ROTA C (NAT DUPLO)', destaque: 'indigo', monitor: 'caminho', linhas: [{ ok: true, texto: 'Internet funciona: seki → NAT → Nokia → NAT → operadora' }, { ok: false, texto: 'Jogos online e chamadas podem mostrar NAT restrito' }, { ok: null, texto: 'Reserva, se a DMZ não funcionar.' }] },
        { nome: 'DMZ NO NAS', destaque: 'hanko', monitor: 'caminho', corta: 'kura', linhas: [{ ok: false, texto: 'Nokia → kura direto, sem firewall na frente' }, { ok: null, texto: 'Simulação do erro a evitar: nunca aponte a DMZ para um servidor.' }] },
      ],
    },
    quiz: { pergunta: 'Por que a DMZ não deixa ninguém de fora entrar em casa?', opcoes: ['Porque o seki bloqueia tudo', 'Porque a operadora usa CGNAT: nenhuma conexão de fora chega nem ao Nokia', 'Porque a DMZ só funciona no Wi-Fi'], certa: 1, explicacao: 'Sem IP público, nada de fora chega. A DMZ só simplifica o caminho e evita o NAT duplo.' },
    conceitos: ['Rota B (DMZ)', 'NAT duplo', 'CGNAT'], fixado: 'Você sabe por que o seki fica atrás do Nokia pela DMZ e o que a DMZ faz e não faz.',
    cena: { nos: [{ id: 'net', forma: 'nuvem', x: 350, y: 70, titulo: 'Internet (CGNAT)', linhas: ['sem IP público'], cor: 'grafite', lado: 'esq' }, { id: 'nokia', forma: 'roteador', x: 350, y: 205, titulo: 'Nokia (Você Telecom)', linhas: ['fibra 400 Mb · DMZ → seki'], cor: 'grafite', lado: 'dir' }, { ...SEKI, x: 140, y: 345, lado: 'baixo', linhas: ['WAN 1 · firewall'] }, { id: 'wifiop', forma: 'celular', x: 350, y: 372, titulo: 'Wi-Fi da operadora', linhas: ['emergência', 'fora das VLANs'], cor: 'amber', lado: 'baixo' }, { ...KURA, x: 560, y: 345 }], ligas: [{ de: 'net', para: 'nokia', cor: 'grafite', tronco: true }, { de: 'nokia', para: 'seki', cor: 'indigo', tag: 'DMZ' }, { de: 'nokia', para: 'wifiop', cor: 'amber', tag: 'não usar' }, { de: 'seki', para: 'kura', cor: 'indigo', tag: 'VLAN 10' }], rotuloTronco: 'FIBRA', marcas: ['ENTRADA: NOKIA (COMODATO)', 'ROTA: B (DMZ)', 'CGNAT: SIM'] },
    decisao: {
      escolhido: 'Rota B: o Nokia continua na frente e manda tudo ao seki pela DMZ',
      data: '28/10/2026', adr: 'Guia · seção 3',
      restricoes: [{ icone: 'lock', texto: 'Operadora não libera bridge nem senha' }, { icone: 'public_off', texto: 'CGNAT: sem IP público' }, { icone: 'router', texto: 'O Nokia é comodato e fica' }],
      nota: 'Resposta da Você Telecom em 28/10/2026: sem bridge, sem senha de administrador, sem outro roteador com bridge; o suporte configura DMZ e ela continua depois de reinícios.',
      criterios: ['Possível com a operadora', 'Um firewall só decide', 'NAT duplo', 'Trabalho no dia'],
      opcoes: [
        { rotulo: 'Escolhida', nome: 'Rota B · DMZ para o seki', escolhida: true, valores: [['sim (suporte faz)', 'ok'], ['sim, o do seki', 'ok'], ['não no caminho de entrada', 'ok'], ['uma ligação ao suporte', 'meio']] },
        { rotulo: 'A', nome: 'Rota A · Nokia em bridge (PPPoE no seki)', valores: [['não', 'nao'], ['sim', 'ok'], ['não', 'ok'], ['—', 'meio']], descartada: 'Dependia do modo bridge e do usuário PPPoE, que a operadora não libera.' },
        { rotulo: 'C', nome: 'Rota C · seki atrás do Nokia, sem DMZ', valores: [['sim', 'ok'], ['dois firewalls em série', 'meio'], ['sim', 'nao'], ['nenhum', 'ok']], descartada: 'Fica de reserva: funciona, mas jogos online e chamadas podem mostrar NAT restrito.' },
      ],
      ganhos: ['O seki é o único roteador que decide o que entra', 'Pronto para o dia em que houver IP público', 'A DMZ sobrevive a reinícios do Nokia'],
      custos: ['O IP do seki na WAN não pode ser reservado: se mudar, pedir a DMZ de novo', 'O Wi-Fi da operadora continua ligado'],
      reavaliar: ['Se a operadora liberar bridge ou trocar o roteador', 'Se o plano passar a ter IP público fixo'],
      fonte: 'Guia do homelab · seção 3 (resposta da Você Telecom, 28/10/2026)', secaoGuia: '3',
    },
    pratica: {
      passos: [
        { titulo: 'Ligar o seki atrás do Nokia', onde: ['Andar de cima', 'cabo do Nokia', 'WAN 1 do seki'], itens: ['Antes: adotar o seki e o hashi no Omada Controller do computador de mesa'], porque: 'O painel Omada começa no computador e depois migra para o LXC rede do brabinho.', conferir: { resultado: 'No Omada, a WAN 1 mostra um IP da rede do Nokia e o gateway dele.' }, erro: 'Se a faixa do Nokia coincidir com 192.168.10.0 a 192.168.40.0, troque a numeração das VLANs.', antes: 'Nokia ligado direto no switch antigo.', depois: 'Nokia → seki; o seki tem internet em NAT duplo (Rota C).', foco: { no: 'seki', rotulo: 'WAN 1 recebe o cabo do Nokia' } },
        { titulo: 'Pedir a DMZ ao suporte', onde: ['Você Telecom', '0800 701 2005 ou falecom@vocetelecom.vc'], itens: ['Informar o IP que a WAN 1 recebeu', 'Pedir a DMZ para esse IP'], porque: 'Só o suporte mexe no Nokia; a DMZ continua depois de reinícios e atualizações.', conferir: { resultado: 'O suporte confirma a DMZ apontando para o IP do seki.' }, antes: 'Dois NATs em série.', depois: 'O Nokia repassa tudo ao seki (Rota B).', foco: { no: 'nokia', rotulo: 'DMZ → seki' } },
        { titulo: 'Afastar o Wi-Fi da operadora', onde: ['Omada', 'Settings', 'Wireless Networks', 'WLAN'], itens: ['Apagar a rede da operadora dos celulares e TVs', 'Usar canais diferentes dos dela (2,4 GHz: 1, 6 ou 11)'], porque: 'O suporte não desliga esse Wi-Fi; aparelho nele fica fora das VLANs e do AdGuard.', conferir: { resultado: 'Nenhum aparelho da casa aparece conectado no Wi-Fi da operadora.' }, antes: 'Dois Wi-Fi brigando pelo mesmo canal.', depois: 'O Wi-Fi da operadora vira só o de emergência.', foco: { no: 'wifiop', rotulo: 'Não conectar nada aqui' } },
        { titulo: 'Testar o IPv6', onde: ['Omada', 'Settings', 'Wired Networks', 'Internet', 'IPv6'], porque: 'A conexão entrega IPv6. Não é obrigatório, mas melhora o Tailscale.', conferir: { resultado: 'A WAN 1 recebe um endereço IPv6 do Nokia.' }, erro: 'Antes de ligar o IPv6 nas VLANs 20 e 40, conferir que as regras também bloqueiam por IPv6.', antes: 'Só IPv4.', depois: 'IPv6 testado na WAN; nas VLANs, só 10 e 30 por enquanto.', foco: { no: 'seki', rotulo: 'IPv6 na WAN' } },
      ],
    },
  },
  {
    id: 'rede/failover', trilha: 'rede', n: 9, titulo: 'Duas internets: a Starlink de reserva', curto: 'Failover', sub: 'Link Backup na WAN 2', kanji: '予備', nivel: 'Básico', minutos: 12,
    resumo: [
      'A **Starlink Mini** entra na **WAN 2** do seki, em **modo bypass**: o Wi-Fi da antena desliga e o seki recebe a conexão direto.',
      'No modo **Link Backup**, a fibra é a principal. A cada poucos segundos o seki testa 1.1.1.1 e 8.8.8.8 pelas duas WANs (**detecção online**); quando a fibra falha, troca sozinho para a Starlink em menos de um minuto e volta quando ela retorna.',
      'A Starlink fica **sempre ligada** no plano **Modo Espera** (~0,5 Mbps): mensagens, chamadas, Tailscale e avisos funcionam; vídeo não. Numa queda longa, troca-se o plano no app.',
    ],
    acoes: ['Clique na Starlink para ver como ela liga no seki', 'Derrube a fibra abaixo e veja a troca'],
    ligacoes: [{ titulo: 'Starlink → seki', texto: 'Cabo Ethernet oficial de 15 m até a WAN 2; fonte na tomada 4 do hori.', host: 'seki' }, { titulo: 'Rota para a antena', texto: 'Rota estática 192.168.100.1/32 pela WAN 2, para o Home Assistant ver a antena em bypass.' }],
    exemplo: { titulo: 'Configuração no seki (Omada)', codigo: 'Settings › Wired Networks › Internet\n  WAN 2: DHCP (Starlink em bypass)\n  Modo: Link Backup\n    principal: WAN 1 (fibra)\n    reserva:   WAN 2 (Starlink)\n  Detecção online: 1.1.1.1 e 8.8.8.8', nota: 'Do guia "Starlink no homelab", passo 6.' },
    especificacoes: [['Modo', 'Link Backup (failover)'], ['Troca', 'menos de 1 minuto'], ['Plano', 'Modo Espera, R$ 49/mês, ~0,5 Mbps'], ['Energia', '~30 W, ~R$ 24/mês'], ['IP', 'CGNAT da Starlink (100.64.x.x)']],
    chamada: { titulo: 'A Neo Avant não é da Starlink', texto: 'A tomada inteligente fica no Nokia: o Home Assistant reinicia o Nokia quando a fibra trava. A Starlink fica direto na tomada 4 do hori e reinicia pelo app dela.' },
    experimente: {
      titulo: 'Queda da fibra', rotulo: 'Estado da WAN 1', de: { texto: 'casa', cor: 'matcha' }, para: { texto: 'internet', cor: 'grafite' },
      opcoes: [
        { nome: 'FIBRA NO AR', destaque: 'matcha', monitor: 'detecção online', linhas: [{ ok: true, texto: 'WAN 1 → 1.1.1.1 responde' }, { ok: null, texto: 'Casa navega pela fibra; a Starlink espera.' }] },
        { nome: 'FIBRA CAIU', destaque: 'hanko', monitor: 'detecção online', corta: 'nokia', linhas: [{ ok: false, texto: 'WAN 1 → 1.1.1.1 sem resposta (várias seguidas)' }, { ok: true, texto: 'seki troca para a WAN 2 (Starlink) em menos de 1 minuto' }, { ok: null, texto: '~0,5 Mbps no Modo Espera. O app Omada avisa no celular.' }] },
      ],
    },
    quiz: { pergunta: 'Por que a Starlink fica sempre ligada, e não só quando a fibra cai?', opcoes: ['Porque ela só funciona ligada direto', 'Porque ligar na hora dependeria do Home Assistant no rack e a antena leva minutos para subir', 'Porque o Modo Espera exige'], certa: 1, explicacao: 'Ligar na hora seria lento e dependeria do rack. Sempre ligada, a troca leva menos de um minuto.' },
    conceitos: ['WAN 2 em bypass', 'Link Backup', 'Detecção online'], fixado: 'Você sabe como a casa troca de internet sozinha e por que a Starlink fica sempre ligada.',
    cena: { nos: [{ id: 'net', forma: 'nuvem', x: 350, y: 70, titulo: 'Internet', linhas: ['1.1.1.1 · 8.8.8.8'], cor: 'grafite', lado: 'esq' }, { ...SEKI, y: 215, lado: 'dir', linhas: ['Link Backup · WAN 1 + WAN 2'] }, { id: 'nokia', forma: 'roteador', x: 140, y: 345, titulo: 'Nokia (fibra)', linhas: ['WAN 1 · principal'], cor: 'indigo', lado: 'baixo' }, { id: 'star', forma: 'nuvem', x: 350, y: 372, titulo: 'Starlink Mini', linhas: ['WAN 2 · bypass', 'Modo Espera'], cor: 'hanko', lado: 'baixo' }, { id: 'hori', forma: 'servidor', x: 560, y: 345, titulo: 'nobreak hori', linhas: ['tomada 4 = Starlink'], cor: 'amber', lado: 'baixo' }], ligas: [{ de: 'net', para: 'seki', cor: 'grafite', tronco: true }, { de: 'seki', para: 'nokia', cor: 'indigo', tag: 'WAN 1' }, { de: 'seki', para: 'star', cor: 'hanko', tag: 'WAN 2' }, { de: 'seki', para: 'hori', cor: 'amber', tag: 'energia' }], rotuloTronco: 'DETECÇÃO ONLINE', marcas: ['WAN 1: FIBRA 400 MB', 'WAN 2: STARLINK (BYPASS)', 'MODO: LINK BACKUP'] },
    decisao: {
      escolhido: 'Starlink Mini sempre ligada, em bypass na WAN 2, no plano Modo Espera',
      data: '28/10/2026', adr: 'Guia · seção 3 e Starlink no homelab',
      restricoes: [{ icone: 'bolt', texto: 'Antena leva minutos para subir' }, { icone: 'dns', texto: 'Home Assistant fica no rack' }, { icone: 'payments', texto: 'Reserva barata no dia a dia' }],
      nota: 'Ligar a Starlink só na queda dependeria do Home Assistant (no rack) e de minutos de espera. Sempre ligada, a troca é automática no seki.',
      criterios: ['Troca automática', 'Depende do rack', 'Custo por mês', 'Velocidade na queda'],
      opcoes: [
        { rotulo: 'Escolhida', nome: 'Sempre ligada · Modo Espera', escolhida: true, valores: [['sim, < 1 min', 'ok'], ['não', 'ok'], ['R$ 49 + ~R$ 24 de energia', 'meio'], ['~0,5 Mbps (troca de plano no app)', 'meio']] },
        { rotulo: 'A', nome: 'Ligar só quando a fibra cair', valores: [['não: minutos', 'nao'], ['sim (Home Assistant)', 'nao'], ['menor energia', 'ok'], ['~0,5 Mbps', 'meio']], descartada: 'Lento e preso ao rack: se o rack cair junto, a reserva nunca liga.' },
        { rotulo: 'B', nome: 'Sempre ligada · plano Residencial', valores: [['sim', 'ok'], ['não', 'ok'], ['bem mais caro', 'nao'], ['80 a 200 Mbps', 'ok']], descartada: 'Paga velocidade cheia todo mês para uma reserva que quase não trabalha.' },
        { rotulo: 'C', nome: 'Sem reserva', valores: [['não', 'nao'], ['—', 'meio'], ['zero', 'ok'], ['nenhuma', 'nao']], descartada: 'Com a fibra fora, a casa e o acesso pelo Tailscale param.' },
      ],
      ganhos: ['A casa não fica sem internet quando a fibra cai', 'Tailscale e avisos continuam funcionando', 'Volta sozinha para a fibra'],
      custos: ['~R$ 73 por mês (plano e energia) por uma reserva', 'No Modo Espera não dá para ver vídeo'],
      reavaliar: ['Se as quedas da fibra ficarem longas e frequentes: plano maior', 'Se a Starlink encerrar o Modo Espera'],
      fonte: 'Guia do homelab · seção 3 e guia Starlink no homelab', secaoGuia: '3',
    },
    pratica: {
      passos: [
        { titulo: 'Bypass no app da Starlink', onde: ['App Starlink', 'Configurações', 'Roteador', 'Modo bypass'], porque: 'Sem bypass, o roteador da antena faria um NAT a mais e um Wi-Fi a mais.', conferir: { resultado: 'O Wi-Fi da Mini desaparece; a internet sai só pela porta Ethernet.' }, erro: 'Para desfazer o bypass, só com reset de fábrica.', antes: 'A Mini com Wi-Fi próprio.', depois: 'A Mini entrega a conexão direto no cabo.', foco: { no: 'star', rotulo: 'Bypass: sem Wi-Fi da antena' } },
        { titulo: 'WAN 2 e Link Backup', onde: ['Omada', 'Settings', 'Wired Networks', 'Internet'], tabela: { colunas: ['Campo', 'Valor'], linhas: [['Duas WANs', 'ligado; uma porta LAN/WAN vira WAN 2'], ['WAN 2', 'DHCP'], ['Modo', 'Link Backup'], ['Principal / reserva', 'WAN 1 fibra / WAN 2 Starlink'], ['Detecção online', '1.1.1.1 e 8.8.8.8, nas duas WANs']] }, porque: 'Link Backup deixa a Starlink parada até a fibra falhar; a detecção online é o que percebe a falha.', conferir: { resultado: 'As duas WANs aparecem conectadas; a ativa é a WAN 1.' }, antes: 'Uma WAN só.', depois: 'Duas WANs, com a fibra como principal.', foco: { no: 'seki', rotulo: 'Link Backup' } },
        { titulo: 'Rota para a antena', onde: ['Omada', 'Settings', 'Transmission', 'Routing', 'Static Route'], itens: ['Destino 192.168.100.1/32 pela WAN 2'], porque: 'Em bypass, o painel da antena só é alcançável por essa rota; sem ela o Home Assistant não vê a Starlink.', conferir: { resultado: 'O Home Assistant mostra o estado da Starlink.' }, antes: 'A antena some da rede de casa.', depois: 'A antena é vista pelo Home Assistant.', foco: { no: 'star', rotulo: '192.168.100.1 pela WAN 2' } },
        { titulo: 'Teste de queda', onde: ['Andar de cima', 'cabo da fibra no Nokia'], itens: ['Desligar o cabo da fibra', 'Esperar até ~1 minuto', 'Religar e conferir a volta'], porque: 'A reserva só é reserva se foi testada.', conferir: { resultado: 'O seki passa para a Starlink e depois volta para a fibra sozinho.' }, antes: 'Configurado, sem prova.', depois: 'Failover testado.', foco: { no: 'nokia', rotulo: 'Desligue a fibra aqui' } },
      ],
    },
  },
  {
    id: 'rede/wifi', trilha: 'rede', n: 10, titulo: 'Wi-Fi por VLAN', curto: 'Wi-Fi por VLAN', sub: 'Um Wi-Fi para cada rede', kanji: '無線', nivel: 'Básico', minutos: 10,
    resumo: [
      'O Wi-Fi da casa é o do **seki** (Wi-Fi 6 AX3000). Ele tem **um Wi-Fi para cada VLAN** de pessoas e aparelhos: pessoal (30), IoT (20) e visitas (40).',
      'Quem entra num Wi-Fi cai direto na VLAN dele, com o DHCP e o DNS daquela rede. O Wi-Fi de IoT é só de **2,4 GHz**, porque os aparelhos Tuya e a Neo Avant não usam 5 GHz.',
      'O de visitas é marcado como **Guest Network**: um convidado não enxerga o outro e ninguém abre o painel do roteador.',
    ],
    acoes: ['Clique no celular e na visita', 'Troque o Wi-Fi abaixo'],
    ligacoes: [{ titulo: 'seki', texto: 'Antenas em pé, em cima do rack de cima, fora do metal, para o sinal alcançar a casa.', host: 'seki' }],
    exemplo: { titulo: 'Os três Wi-Fi', codigo: 'Pessoal  → VLAN 30 · 2,4 e 5 GHz\nIoT      → VLAN 20 · só 2,4 GHz\nVisitas  → VLAN 40 · Guest Network', nota: 'Manual do homelab, seki, configuração inicial, passo 5.' },
    especificacoes: [['Padrão', 'Wi-Fi 6 AX3000'], ['5 GHz', '2402 Mb/s'], ['2,4 GHz', '574 Mb/s'], ['Antenas', '5, removíveis'], ['Canais em 2,4 GHz', '1, 6 ou 11, sem repetir o da operadora']],
    chamada: { titulo: 'Antenas fora do metal', texto: 'Dentro do rack de metal o Wi-Fi perde alcance. Por isso o seki fica deitado em cima do rack, com as antenas em pé.' },
    experimente: {
      titulo: 'Qual Wi-Fi', rotulo: 'Aparelho que conecta', de: { texto: 'aparelho', cor: 'grafite' }, para: { texto: 'Wi-Fi do seki', cor: 'indigo' },
      opcoes: [
        { nome: 'PESSOAL', destaque: 'matcha', monitor: 'DHCP', linhas: [{ ok: true, texto: 'celular → 192.168.30.x · DNS 192.168.10.21' }, { ok: true, texto: 'acessa servidores e internet' }] },
        { nome: 'VISITAS', destaque: 'hanko', monitor: 'DHCP', corta: 'kura', linhas: [{ ok: true, texto: 'visita → 192.168.40.x · DNS 94.140.14.14' }, { ok: false, texto: 'kura e painel do roteador bloqueados' }, { ok: null, texto: 'Guest Network isola um convidado do outro.' }] },
        { nome: 'OPERADORA', destaque: 'indigo', monitor: 'DHCP', linhas: [{ ok: false, texto: 'aparelho fora das VLANs e do AdGuard' }, { ok: null, texto: 'Só para emergência, se o seki parar.' }] },
      ],
    },
    quiz: { pergunta: 'Por que o Wi-Fi de IoT é só 2,4 GHz?', opcoes: ['Porque é mais rápido', 'Porque os aparelhos Tuya e a Neo Avant só usam 2,4 GHz', 'Porque o seki não faz 5 GHz'], certa: 1, explicacao: 'Esses aparelhos só conectam em 2,4 GHz.' },
    conceitos: ['Wi-Fi por VLAN', 'Guest Network', 'Canais 1, 6 e 11'], fixado: 'Você sabe como cada Wi-Fi cai na sua rede e por que a IoT é só 2,4 GHz.',
    cena: { nos: [SEKI, { ...HASHI, linhas: ['cabos dos cômodos'] }, { ...M6, titulo: 'Neo Avant e Tuya', linhas: ['Wi-Fi IoT · 2,4 GHz', 'VLAN 20'] }, { id: 'visita', forma: 'celular', x: 140, y: 345, titulo: 'Visita', linhas: ['192.168.40.x', 'Guest Network'], cor: 'hanko', lado: 'baixo' }, CEL], ligas: [{ de: 'seki', para: 'hashi', cor: 'indigo', tronco: true }, { de: 'seki', para: 'visita', cor: 'hanko', tag: 'Wi-Fi 40' }, { de: 'seki', para: 'm6', cor: 'amber', tag: 'Wi-Fi 20' }, { de: 'seki', para: 'cel', cor: 'matcha', tag: 'Wi-Fi 30' }], rotuloTronco: 'CABO', marcas: ['WI-FI 6 AX3000', 'SSIDS: 3', 'IOT: 2,4 GHZ'] },
    decisao: {
      escolhido: 'O Wi-Fi da casa é o do seki, com um Wi-Fi por VLAN; o da operadora fica só de emergência',
      data: '28/10/2026', adr: 'Guia · seção 3',
      restricoes: [{ icone: 'wifi_off', texto: 'Operadora não desliga o Wi-Fi dela' }, { icone: 'lan', texto: 'Wi-Fi precisa respeitar as VLANs' }, { icone: 'home', texto: 'Alcance na casa' }],
      nota: 'O Wi-Fi da operadora fica fora das VLANs e do AdGuard; por isso ninguém usa no dia a dia.',
      criterios: ['Respeita as VLANs', 'AdGuard', 'Isola visitas', 'Aparelho a mais'],
      opcoes: [
        { rotulo: 'Escolhida', nome: 'Wi-Fi do seki, um por VLAN', escolhida: true, valores: [['sim', 'ok'], ['sim (10 e 30)', 'ok'], ['sim (Guest)', 'ok'], ['nenhum', 'ok']] },
        { rotulo: 'A', nome: 'Wi-Fi da operadora', valores: [['não', 'nao'], ['não', 'nao'], ['não', 'nao'], ['nenhum', 'ok']], descartada: 'Fica fora de tudo o que o projeto controla.' },
        { rotulo: 'B', nome: 'Pontos de acesso separados', valores: [['sim', 'ok'], ['sim', 'ok'], ['sim', 'ok'], ['APs e cabos', 'nao']], descartada: 'Não é preciso hoje: o seki alcança a casa com as antenas fora do rack.' },
      ],
      ganhos: ['Cada aparelho na rede certa sem configurar nada nele', 'Visitas isoladas', 'Um painel só (Omada)'],
      custos: ['Se o seki parar, o Wi-Fi para (o da operadora vira o de emergência)'],
      reavaliar: ['Se algum cômodo ficar com sinal fraco: um ponto de acesso Omada no cabo daquele cômodo'],
      fonte: 'Guia do homelab · seção 3 e Manual (seki)', secaoGuia: '3',
    },
  },
  {
    id: 'rede/tronco', trilha: 'rede', n: 11, titulo: 'Do andar de cima ao rack: o tronco', curto: 'O tronco', sub: 'hashi → michi1 → michi2', kanji: '幹線', nivel: 'Básico', minutos: 14,
    resumo: [
      'O rack fica no escritório. Um único cabo Cat6 que já existe vai da **porta 4 do hashi** até a caixa 4x2 do escritório e chega por trás à **porta 1 do patch panel musubi1**; na frente, um cabo curto amarelo leva à **porta 1 do michi1**.',
      'Esse cabo é um **tronco**: leva as VLANs 10, 20 e 30 com etiqueta. O **michi2** recebe tudo pela **ponte amarela** da porta 5 do michi1. A **VLAN 50** nasce só nos dois michi.',
      'Dentro do rack tudo conversa a **2,5 Gb**. Entre VLANs diferentes, o tráfego sobe até o seki e volta, a **1 Gb**.',
    ],
    acoes: ['Clique no michi1 para ver as portas', 'Ligue um segundo cabo abaixo e veja o que acontece'],
    ligacoes: [{ titulo: 'michi1', texto: '1 parede (todas) · 2 kura (10) · 3 brabinho (10 + 20 e 50) · 5 ponte.', host: 'michi1' }, { titulo: 'michi2', texto: '1 ponte · 2 sensei (10) · 3 ronin (10 + 50) · 4 shinobi (10) · 5 TV do escritório (30).', host: 'michi1' }],
    exemplo: { titulo: 'Caminho da internet até o michi1', codigo: 'fibra → Nokia (DMZ) → seki → hashi porta 4\n  → Cat6 até a caixa 4x2 do escritório\n  → musubi1 · 1 (atrás) → cabo amarelo → michi1 · 1', nota: 'Guia, Perguntas: "Onde a internet entra no switch michi1?" (30/10/2026).' },
    especificacoes: [['Tronco', 'hashi 4 → michi1 1: VLANs 10, 20, 30'], ['Ponte', 'michi1 5 → michi2 1, cabo amarelo 0,3 m'], ['Dentro do rack', '2,5 Gb'], ['Entre VLANs', 'pelo seki, 1 Gb'], ['VLAN 50', 'só nos michi']],
    chamada: { titulo: 'Nunca dois cabos entre os switches', texto: 'Dois cabos entre michi1 e michi2 formam um laço: os pacotes de broadcast giram sem parar e derrubam a rede. A ponte é um cabo só.' },
    experimente: {
      titulo: 'Ponte entre os racks', rotulo: 'Cabos entre michi1 e michi2', de: { texto: 'michi1', cor: 'indigo' }, para: { texto: 'michi2', cor: 'indigo' },
      opcoes: [
        { nome: 'UM CABO', destaque: 'matcha', monitor: 'switch', linhas: [{ ok: true, texto: 'michi1 · 5 ↔ michi2 · 1, todas as VLANs' }, { ok: null, texto: 'sensei, ronin e shinobi alcançam o resto do rack a 2,5 Gb.' }] },
        { nome: 'DOIS CABOS', destaque: 'hanko', monitor: 'switch', corta: 'michi2', linhas: [{ ok: false, texto: 'broadcast em laço: a rede do rack para' }, { ok: null, texto: 'Simulação do erro: switches simples não protegem contra laço.' }] },
      ],
    },
    quiz: { pergunta: 'Por que o tráfego do celular (VLAN 30) até o kura passa pelo seki?', opcoes: ['Porque o kura fica na VLAN 10 e só o seki roteia entre VLANs', 'Porque o michi1 não tem porta livre', 'Porque o celular usa Wi-Fi'], certa: 0, explicacao: 'Redes diferentes só se falam pelo roteador. Dentro da mesma VLAN, fica no rack a 2,5 Gb.' },
    conceitos: ['Tronco com etiqueta', 'Ponte sem laço', '2,5 Gb × 1 Gb'], fixado: 'Você sabe como a rede chega ao rack e por que nunca se liga dois cabos entre os switches.',
    cena: { nos: [{ ...HASHI, y: 85, lado: 'esq', linhas: ['porta 4 → escritório'] }, { id: 'michi1', forma: 'switch', x: 350, y: 215, titulo: 'michi1 (TT 1)', linhas: ['192.168.10.2 · 2,5 Gb'], cor: 'indigo', lado: 'dir' }, { ...KURA, linhas: ['michi1 · 2', 'VLAN 10'] }, { id: 'brabinho', forma: 'servidor', x: 350, y: 372, titulo: 'brabinho', linhas: ['michi1 · 3', '10 + 20 e 50'], cor: 'indigo', lado: 'baixo' }, { id: 'michi2', forma: 'switch', x: 560, y: 345, titulo: 'michi2 (TT 2)', linhas: ['192.168.10.3', 'ponte na porta 1'], cor: 'indigo', lado: 'baixo' }], ligas: [{ de: 'hashi', para: 'michi1', cor: 'amber', tronco: true }, { de: 'michi1', para: 'kura', cor: 'indigo', tag: '10' }, { de: 'michi1', para: 'brabinho', cor: 'indigo', tag: '10 +20,50' }, { de: 'michi1', para: 'michi2', cor: 'amber', tag: 'ponte' }], rotuloTronco: 'TRONCO 10·20·30', marcas: ['CABO: CAT6 DA PAREDE', 'RACK: 2,5 GB', 'ENTRE VLANS: 1 GB'] },
    decisao: {
      escolhido: 'O kura fica só na VLAN 10; quem é de outra VLAN chega a ele pelo seki, a 1 Gb',
      data: '31/10/2026', adr: 'Guia · seção 9',
      restricoes: [{ icone: 'desktop_access_disabled', texto: 'Nenhum PC ligado ao rack' }, { icone: 'speed', texto: 'Seki roteia a 1 Gb' }, { icone: 'shield', texto: 'Menos redes no NAS' }],
      nota: 'Em 29/10 o kura ia ter também um IP na VLAN 30 para um PC copiar a 2,5 Gb. Em 31/10 ficou decidido que não há PC ligado ao rack: o kura voltou a ficar só na VLAN 10.',
      criterios: ['Velocidade para celular e TV', 'Velocidade dentro do rack', 'Superfície de ataque do NAS', 'Configuração'],
      opcoes: [
        { rotulo: 'Escolhida', nome: 'kura só na VLAN 10', escolhida: true, valores: [['1 Gb (sobra)', 'ok'], ['2,5 Gb', 'ok'], ['uma rede só', 'ok'], ['simples', 'ok']] },
        { rotulo: 'A', nome: 'kura nas VLANs 10 e 30', valores: [['2,5 Gb', 'ok'], ['2,5 Gb', 'ok'], ['duas redes', 'meio'], ['dois IPs no TrueNAS', 'meio']], descartada: 'Só fazia sentido com um PC no rack, que não existe mais.' },
        { rotulo: 'B', nome: 'Tudo numa VLAN só no rack', valores: [['2,5 Gb', 'ok'], ['2,5 Gb', 'ok'], ['ruim: IoT perto', 'nao'], ['simples', 'ok']], descartada: 'Perderia o isolamento que as VLANs dão.' },
      ],
      ganhos: ['O NAS fica numa rede só, protegida', 'Celulares e TVs não precisam de mais de 1 Gb'],
      custos: ['Uma cópia grande de um aparelho da VLAN 30 fica limitada a 1 Gb'],
      reavaliar: ['Se um PC voltar a ser ligado no rack'],
      fonte: 'Guia do homelab · seção 9 e Perguntas (29 e 31/10/2026)', secaoGuia: '9',
    },
    pratica: {
      passos: [
        { titulo: 'Criar as VLANs no michi1', onde: ['Página de configuração do michi1', '802.1Q VLAN'], itens: ['Entrar pelo IP de fábrica do manual com o switch sozinho no notebook e trocar a senha', 'Criar as VLANs 10, 20, 30, 40 e 50'], porque: 'Os Cudy são configurados pela página própria, fora do Omada.', conferir: { resultado: 'As cinco VLANs aparecem na lista do switch.' }, antes: 'Switch de fábrica, VLAN 1.', depois: 'VLANs criadas, portas ainda sem perfil.', foco: { no: 'michi1', rotulo: 'Página do switch' } },
        { titulo: 'Perfil de cada porta', onde: ['Página de configuração do michi1', '802.1Q VLAN', 'portas'], tabela: { colunas: ['Porta', 'Aparelho', 'Sem etiqueta', 'Com etiqueta'], linhas: [['1', 'parede (hashi)', '—', '10, 20, 30'], ['2', 'kura', '10', '—'], ['3', 'brabinho', '10', '20 e 50'], ['5', 'ponte → michi2', '—', 'todas']], destaque: 0 }, porque: 'O brabinho leva a 20 para a VM do Home Assistant achar o M6 e a 50 para o OPNsense; o kura só precisa da 10.', conferir: { titulo: 'No brabinho', comando: 'ip -4 addr show vmbr0', resultado: 'inet 192.168.10.11/24' }, erro: 'Mexer na porta do notebook tranca você fora: use uma porta azul livre (tire o kura por um minuto).', antes: 'Todas as portas na VLAN 1.', depois: 'Cada aparelho recebe só as redes que usa.', foco: { no: 'michi1', rotulo: 'É aqui que você está mexendo agora' } },
        { titulo: 'IP de gerência e backup', onde: ['Página de configuração do michi1', 'IP e backup'], itens: ['IP 192.168.10.2 na VLAN 10 (michi2: 192.168.10.3)', 'Reservar no seki', 'Exportar a configuração e guardar no kura e no Git'], porque: 'Com o IP fixo o switch é achado pelo nome; o backup salva se ele for resetado.', conferir: { comando: 'ping michi1.lan.exemplo.com.br', resultado: 'Resposta de 192.168.10.2' }, antes: 'Switch sem endereço fixo.', depois: 'michi1 em 192.168.10.2, com backup.', foco: { no: 'michi1', rotulo: '192.168.10.2' } },
        { titulo: 'A ponte para o michi2', onde: ['Frente do rack', 'michi1 · 5 → michi2 · 1'], itens: ['Cabo amarelo de 0,3 m', 'As duas portas com todas as VLANs com etiqueta'], porque: 'Um cabo só: dois cabos fariam um laço.', conferir: { resultado: 'As luzes das duas portas acendem a 2,5 Gb; o sensei responde em 192.168.10.12.' }, antes: 'O TT 2 isolado.', depois: 'Os dois racks na mesma rede a 2,5 Gb.', foco: { no: 'michi2', rotulo: 'Ponte: um cabo só' } },
      ],
    },
  },
  {
    id: 'rede/criticos', trilha: 'rede', n: 12, titulo: 'Pontos críticos e a porta de socorro', curto: 'Pontos críticos', sub: 'O que derruba o quê', kanji: '要所', nivel: 'Básico', minutos: 12,
    resumo: [
      'Internet, VLANs e serviços dependem de peças diferentes. O caminho da internet é **Nokia → seki → hashi**; o rack **não fica nele**. O rack pode desligar inteiro e a casa continua navegando.',
      'A peça mais crítica é o **seki**: se ele parar, param internet, Wi-Fi e VLANs. As VLANs ficam gravadas em cada aparelho e sobrevivem a falta de luz e ao brabinho desligado.',
      'O único laço escondido é o **DNS**: as duas cópias do AdGuard ficam no rack. Por isso IoT e visitas usam DNS público, e existe uma **porta de socorro** na VLAN 10 para nunca ficar trancado fora.',
    ],
    acoes: ['Clique em cada aparelho para ver o que para se ele cair', 'Derrube uma peça abaixo'],
    ligacoes: [{ titulo: 'seki', texto: 'Uma porta LAN livre fica de socorro, na VLAN 10, sem etiqueta.', host: 'seki' }, { titulo: 'brabinho', texto: 'Painel Omada e AdGuard principal. Backup do Omada toda semana no kura.', host: 'brabinho' }],
    exemplo: { titulo: 'Se o seki queimar', codigo: '1. Ligar o hashi direto no Nokia\n2. A casa volta a navegar pelo cabo, sem VLANs\n3. O Wi-Fi da operadora serve no intervalo\n4. Trocar o seki e restaurar o backup do Omada', nota: 'Guia, seção 6: "Internet de volta se o roteador Omada queimar".' },
    especificacoes: [['Mais crítico', 'seki'], ['Rack no caminho da internet', 'não'], ['DNS', '2 cópias (brabinho e kura)'], ['Backup do Omada', 'semanal, no kura e no SSD de mídia'], ['Aviso de fora', 'Healthchecks.io']],
    chamada: { titulo: 'Os sete pontos que não podem acontecer', texto: 'Os dois DNS caírem juntos; ficar sem o painel Omada; uma mudança de VLAN trancar você fora; duas redes misturadas; o rack isolado sem aviso; a Starlink desligada na queda; o IP do seki mudar (pedir a DMZ de novo).' },
    experimente: {
      titulo: 'O que cai junto', rotulo: 'Peça que parou', de: { texto: 'peça', cor: 'hanko' }, para: { texto: 'casa', cor: 'matcha' },
      opcoes: [
        { nome: 'RACK', destaque: 'indigo', monitor: 'impacto', corta: 'brabinho', linhas: [{ ok: true, texto: 'internet e Wi-Fi continuam' }, { ok: false, texto: 'serviços e DNS da VLAN 30 param' }, { ok: true, texto: 'IoT (Cloudflare) e visitas (DNS público) navegam' }] },
        { nome: 'SEKI', destaque: 'hanko', monitor: 'impacto', corta: 'hashi', linhas: [{ ok: false, texto: 'internet, Wi-Fi e VLANs param' }, { ok: null, texto: 'Ligar o hashi no Nokia até trocar o seki.' }] },
        { nome: 'BRABINHO', destaque: 'matcha', monitor: 'impacto', corta: 'brabinho', linhas: [{ ok: true, texto: 'DNS responde pelo kura (192.168.10.10)' }, { ok: false, texto: 'sem painel Omada: a rede funciona, mas não dá para mudar nada' }] },
      ],
    },
    quiz: { pergunta: 'Se o rack inteiro desligar, a casa fica sem internet?', opcoes: ['Sim, porque o seki está no rack', 'Não: o caminho da internet não passa pelo rack; só os serviços e o DNS da casa param', 'Só o Wi-Fi para'], certa: 1, explicacao: 'O caminho é Nokia → seki → hashi, no andar de cima.' },
    conceitos: ['Caminho da internet', 'DNS duplo', 'Porta de socorro'], fixado: 'Você sabe o que derruba o quê e como não ficar trancado fora.',
    cena: { nos: [{ id: 'nokia', forma: 'roteador', x: 350, y: 85, titulo: 'Nokia', linhas: ['entrada'], cor: 'grafite', lado: 'esq' }, { ...SEKI, y: 215, lado: 'dir', linhas: ['peça mais crítica'] }, { ...HASHI, x: 140, y: 345, lado: 'baixo', linhas: ['cômodos'] }, { id: 'socorro', forma: 'celular', x: 350, y: 372, titulo: 'Notebook de socorro', linhas: ['porta livre do seki', 'VLAN 10'], cor: 'hanko', lado: 'baixo' }, { id: 'brabinho', forma: 'servidor', x: 560, y: 345, titulo: 'rack (brabinho, kura)', linhas: ['DNS e Omada', 'fora do caminho'], cor: 'indigo', lado: 'baixo' }], ligas: [{ de: 'nokia', para: 'seki', cor: 'grafite', tronco: true }, { de: 'seki', para: 'hashi', cor: 'indigo', tag: 'tronco' }, { de: 'seki', para: 'socorro', cor: 'hanko', tag: 'socorro' }, { de: 'hashi', para: 'brabinho', cor: 'indigo', tag: 'porta 4' }], rotuloTronco: 'CAMINHO DA INTERNET', marcas: ['CRÍTICO: SEKI', 'RACK: FORA DO CAMINHO', 'LAÇO ESCONDIDO: DNS'] },
    decisao: {
      escolhido: 'Nada do rack fica no caminho da internet; DNS em duas cópias e DNS público para IoT e visitas',
      data: '28/10/2026', adr: 'Guia · seção 3',
      restricoes: [{ icone: 'wifi', texto: 'A casa não pode ficar sem internet' }, { icone: 'build', texto: 'O rack vai ser desligado para mexer' }, { icone: 'dns', texto: 'DNS é o laço escondido' }],
      nota: 'Separar internet, VLANs e serviços deixa mexer no rack sem derrubar a casa.',
      criterios: ['Rack desligado: internet', 'Rack desligado: IoT', 'Um ponto único', 'Complexidade'],
      opcoes: [
        { rotulo: 'Escolhida', nome: 'Rack fora do caminho', escolhida: true, valores: [['continua', 'ok'], ['continua', 'ok'], ['só o seki', 'meio'], ['moderada', 'meio']] },
        { rotulo: 'A', nome: 'Firewall principal no rack (OPNsense)', valores: [['para', 'nao'], ['para', 'nao'], ['brabinho', 'nao'], ['alta', 'nao']], descartada: 'Um reinício do brabinho derrubaria a casa. O OPNsense ficou só no laboratório (VLAN 50).' },
        { rotulo: 'B', nome: 'DNS da casa para todo mundo', valores: [['continua', 'ok'], ['sem DNS', 'nao'], ['rack', 'nao'], ['baixa', 'ok']], descartada: 'O hub M6 e as visitas parariam junto com o rack.' },
      ],
      ganhos: ['Mexer no rack sem derrubar a casa', 'IoT e visitas nunca dependem do rack', 'Um caminho de socorro sempre aberto'],
      custos: ['O seki continua sendo ponto único: precisa de backup e do plano de troca'],
      reavaliar: ['Se o seki mostrar defeito: ter um segundo roteador de reserva configurado'],
      fonte: 'Guia do homelab · seção 3, Regras para a internet não cair', secaoGuia: '3',
    },
    pratica: {
      passos: [
        { titulo: 'Porta de socorro no seki', onde: ['Omada', 'Devices', 'seki', 'Ports'], itens: ['Uma porta LAN livre: VLAN 10 sem etiqueta', 'Etiqueta na porta: "socorro"'], porque: 'Um notebook ligado nela sempre alcança o seki e os switches, mesmo depois de um erro de VLAN.', conferir: { titulo: 'Notebook na porta de socorro', comando: 'ip -4 addr', resultado: 'inet 192.168.10.x/24' }, antes: 'Um erro de VLAN tranca você fora.', depois: 'Sempre há um caminho de volta.', foco: { no: 'socorro', rotulo: 'Porta de socorro' } },
        { titulo: 'Backup automático do Omada', onde: ['Omada', 'Settings', 'Maintenance', 'Backup & Restore'], itens: ['Backup semanal para o kura', 'Cópia no SSD de mídia'], porque: 'Com o brabinho fora, a rede funciona mas não dá para mudar nada; o backup permite restaurar o Omada num PC.', conferir: { resultado: 'O arquivo de backup aparece na pasta do kura toda semana.' }, antes: 'O painel existe só no brabinho.', depois: 'O painel pode ser restaurado em qualquer PC.', foco: { no: 'brabinho', rotulo: 'Omada no LXC rede' } },
        { titulo: 'Aviso de fora', onde: ['Healthchecks.io'], itens: ['Uma verificação que o rack chama de tempos em tempos', 'Aviso por e-mail ou celular quando parar de chamar'], porque: 'Os alertas do rack saem pela internet; se o rack ficar isolado, só um aviso de fora percebe.', conferir: { resultado: 'Desligando o cabo do rack, o aviso chega.' }, antes: 'Rack isolado em silêncio.', depois: 'Rack isolado gera aviso.', foco: { no: 'brabinho', rotulo: 'Quem avisa se o rack sumir' } },
      ],
    },
  },
];
