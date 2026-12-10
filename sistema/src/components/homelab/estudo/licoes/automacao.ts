// Trilha "Automação": 6 lições com a decisão (Por que assim) e a configuração (Na prática). 10/11/2026.
// Fonte: Guia do homelab (seções 3 e 18) e Manual (Home Assistant e hub M6). A lição da tela andon virou a do painel do rack (09/12/2026).
// A lição "Primeiros passos com ESP32" foi trocada pela fase B (coordenador Zigbee): o projeto não tem ESP32.

import type { Licao } from '../guias';

type Forma = 'roteador' | 'switch' | 'servidor' | 'lampada' | 'celular' | 'tv' | 'nuvem' | 'patch';
type Cor = 'indigo' | 'amber' | 'matcha' | 'hanko' | 'grafite';
const n = (id: string, forma: Forma, x: number, y: number, titulo: string, linhas: string[], cor: Cor, lado: 'esq' | 'dir' | 'baixo') => ({ id, forma, x, y, titulo, linhas, cor, lado });

export const LICOES_AUTOMACAO: Licao[] = [
  // 1 ─────────────────────────────────────────────────────────────
  {
    id: 'automacao/protocolos', trilha: 'automacao', n: 1, titulo: 'Zigbee, Wi-Fi e Matter: quem fala com quem', curto: 'Zigbee, Wi-Fi e Matter', sub: 'Rádio, rede e ponte', kanji: '電波', nivel: 'Básico', minutos: 12,
    resumo: [
      'Os interruptores **Nova Digital** falam **Zigbee**: um rádio próprio, sem IP. Eles conversam só com o hub deles, o **Zemismart M6**, e **só o hub entra na rede**.',
      'A tomada **Neo Avant** é **Wi-Fi**: ela tem IP e entra direto na rede, na VLAN 20 (IoT).',
      'O **Matter** é uma língua comum entre plataformas. O M6 é uma **ponte Matter**: ele mostra os interruptores Zigbee para o Home Assistant pela rede, sem mudar nada no app Tuya. O Matter acha os aparelhos por mensagens que **não passam de uma VLAN para outra**.',
    ],
    acoes: ['Clique no hub e nos interruptores', 'Escolha um aparelho abaixo e veja como ele fala'],
    ligacoes: [
      { titulo: 'hub M6', texto: 'Central Zigbee e ponte Matter; porta 5 do hashi, VLAN 20.', host: 'm6' },
    ],
    exemplo: { titulo: 'Quem tem IP', codigo: 'interruptor Nova Digital  Zigbee   sem IP   fala com o M6\nhub M6                    cabo     VLAN 20  ponte Matter\ntomada Neo Avant          Wi-Fi    VLAN 20  Tuya Local\nHome Assistant (placa 2)  virtual  VLAN 20  controlador Matter', nota: 'Os interruptores nunca aparecem na lista de clientes do Omada.' },
    especificacoes: [['Interruptores', 'Nova Digital · Zigbee'], ['Hub', 'Zemismart M6 · Zigbee + ponte Matter'], ['Tomada', 'Neo Avant 20 A · Wi-Fi 2,4 GHz'], ['Rede da automação', 'VLAN 20 (IoT)'], ['Descoberta do Matter', 'não atravessa VLANs']],
    chamada: { titulo: 'Por isso o HA tem duas placas', texto: 'Como a descoberta do Matter não passa de uma VLAN para outra, a VM do Home Assistant ganha uma placa dentro da VLAN 20.' },
    experimente: {
      titulo: 'Como ele fala?', rotulo: 'Aparelho → caminho', de: { texto: 'aparelho', cor: 'amber' }, para: { texto: 'Home Assistant', cor: 'indigo' },
      opcoes: [
        { nome: 'INTERRUPTOR', destaque: 'matcha', monitor: 'Home Assistant', linhas: [{ ok: true, texto: 'Zigbee → M6 → Matter → HA' }, { ok: null, texto: 'Sem IP: o M6 traduz.' }] },
        { nome: 'TOMADA NEO', destaque: 'indigo', monitor: 'Home Assistant', linhas: [{ ok: true, texto: 'Wi-Fi na VLAN 20 → Tuya Local → HA' }, { ok: null, texto: 'Funciona sem a nuvem, pela chave local.' }] },
        { nome: 'HA SÓ NA VLAN 10', destaque: 'hanko', monitor: 'Home Assistant', corta: 'casa', linhas: [{ ok: false, texto: 'O HA não acha o M6 pelo Matter' }, { ok: null, texto: 'A descoberta não atravessa VLANs.' }] },
      ],
    },
    quiz: { pergunta: 'Por que os interruptores Nova Digital não aparecem no Omada?', opcoes: ['Porque estão desligados', 'Porque são Zigbee: não têm IP, só o hub entra na rede', 'Porque estão na VLAN 40'], certa: 1, explicacao: 'Zigbee é um rádio próprio; quem tem IP é o hub M6.' },
    conceitos: ['Zigbee: rádio sem IP', 'Wi-Fi: aparelho com IP', 'Matter: ponte entre plataformas'], fixado: 'Você sabe por que cada aparelho da automação aparece (ou não) na rede.',
    cena: { nos: [n('casa', 'servidor', 350, 85, 'Home Assistant', ['placa na VLAN 20', 'controlador Matter'], 'indigo', 'esq'), n('m6', 'switch', 350, 215, 'hub M6', ['VLAN 20', 'ponte Matter'], 'amber', 'dir'), n('int1', 'lampada', 140, 345, 'Interruptor Nova Digital', ['Zigbee', 'sem IP'], 'matcha', 'baixo'), n('int2', 'lampada', 350, 372, 'Interruptor Nova Digital', ['Zigbee', 'sem IP'], 'matcha', 'baixo'), n('neo', 'lampada', 560, 345, 'Tomada Neo Avant', ['Wi-Fi · VLAN 20'], 'hanko', 'baixo')], ligas: [{ de: 'casa', para: 'm6', cor: 'indigo', tronco: true }, { de: 'm6', para: 'int1', cor: 'matcha', tag: 'Zigbee' }, { de: 'm6', para: 'int2', cor: 'matcha', tag: 'Zigbee' }, { de: 'casa', para: 'neo', cor: 'hanko', tag: 'Wi-Fi local' }], rotuloTronco: 'MATTER', marcas: ['VLAN: 20 · IOT', 'ZIGBEE: SEM IP', 'PONTE: M6'] },
    decisao: {
      escolhido: 'Fase A: o Home Assistant vê os interruptores pelo Matter do M6, sem trocar nada',
      data: '29/10/2026', adr: 'Guia · seção 18',
      restricoes: [{ icone: 'home', texto: 'A automação atual é a principal' }, { icone: 'savings', texto: 'Usar o que já existe' }, { icone: 'lan', texto: 'IoT isolada na VLAN 20' }],
      nota: 'Se o Home Assistant cair, nada da casa para: o M6, o app e a Alexa continuam mandando.',
      criterios: ['Muda o app atual', 'Compra', 'Depende do HA'],
      opcoes: [
        { rotulo: 'Escolhida', nome: 'Matter do M6 (fase A)', escolhida: true, valores: [['não', 'ok'], ['nenhuma', 'ok'], ['não: o M6 segue dono', 'ok']] },
        { rotulo: 'A', nome: 'Trocar tudo para um coordenador do HA', valores: [['sim: sai do app Tuya', 'nao'], ['coordenador', 'nao'], ['sim', 'nao']], descartada: 'A casa passaria a depender do HA; fica como fase B, só para aparelhos novos.' },
        { rotulo: 'B', nome: 'Integração pela nuvem da Tuya', valores: [['não', 'ok'], ['nenhuma', 'ok'], ['da internet', 'nao']], descartada: 'O Matter funciona só pela rede local, sem depender da nuvem.' },
      ],
      ganhos: ['Interruptores no HA sem trocar nada', 'Nada da casa depende do rack'],
      custos: ['O M6 continua dependendo da nuvem para o app e a Alexa'],
      reavaliar: ['Quando entrarem aparelhos novos: fase B'],
      fonte: 'Guia · seção 18 e Manual (Home Assistant e hub M6)', secaoGuia: '18',
    },
    pratica: {
      passos: [
        { titulo: 'Ativar o Matter do M6', onde: ['App Tuya', 'hub M6', 'Matter'], itens: ['Ativar a ponte Matter', 'Anotar o código de pareamento'], porque: 'O código é o que o HA usa para entrar na ponte.', conferir: { resultado: 'O app mostra o código de pareamento Matter.' }, antes: 'M6 só no app.', depois: 'M6 pronto para o HA.', foco: { no: 'm6', rotulo: 'ponte Matter' } },
        { titulo: 'Parear no Home Assistant', onde: ['Home Assistant', 'Configurações', 'Dispositivos', 'Matter'], itens: ['Adicionar dispositivo com o código'], porque: 'A placa na VLAN 20 acha o M6 sem abrir o firewall.', conferir: { resultado: 'Os interruptores aparecem como entidades no HA.' }, antes: 'HA sem os interruptores.', depois: 'Interruptores no HA, e o app segue igual.', foco: { no: 'casa', rotulo: 'Matter' } },
        { titulo: 'Testar os três controles', onde: ['App Tuya', 'Alexa', 'Home Assistant'], itens: ['Ligar a mesma luz por cada um'], porque: 'O M6 é o dono; o HA é só mais um controle.', conferir: { resultado: 'A luz responde aos três.' }, antes: '—', depois: 'Três controles, um dono.', foco: { no: 'int1', rotulo: 'mesma luz' } },
      ],
    },
  },
  // 2 ─────────────────────────────────────────────────────────────
  {
    id: 'automacao/m6', trilha: 'automacao', n: 2, titulo: 'O hub M6 na VLAN 20', curto: 'M6 na VLAN 20', sub: 'IoT isolada, com internet', kanji: '隔離', nivel: 'Básico', minutos: 10,
    resumo: [
      'O **M6** fica na **porta 5 do hashi**, na **VLAN 20 (IoT)**, junto com a tomada **Neo Avant**. A IoT **não acessa** servidores, pessoal, visitas nem o painel do roteador.',
      'Enquanto usar o M6, a VLAN 20 **precisa de internet**: o app e a Alexa passam pela nuvem da Tuya. O DNS da IoT é a **Cloudflare** (1.1.1.1 e 1.0.0.1), **sem filtro**, para não bloquear algum endereço da Tuya.',
      'O Home Assistant tem uma **placa na VLAN 20** e outra na 10. Ele **não repassa** tráfego entre as duas: a IoT continua sem caminho para os servidores.',
    ],
    acoes: ['Clique na porta 5 do hashi', 'Escolha para onde o M6 tenta ir'],
    ligacoes: [
      { titulo: 'hashi · porta 5', texto: 'Hub M6, VLAN 20 sem etiqueta.', host: 'hashi' },
      { titulo: 'seki', texto: 'ACL: IoT só para a internet.', host: 'seki' },
    ],
    exemplo: { titulo: 'Regras da VLAN 20', codigo: 'pode     internet (nuvem da Tuya)\nnão pode servidores (10), pessoal (30), visitas (40)\nnão pode painel do roteador\nDNS      1.1.1.1 e 1.0.0.1 (sem filtro)', nota: 'Seção 3 do Guia (separação das VLANs).' },
    especificacoes: [['Porta', 'hashi · 5'], ['VLAN', '20 (IoT)'], ['DNS', 'Cloudflare 1.1.1.1 e 1.0.0.1'], ['Acesso', 'só a internet'], ['HA', 'placa extra na VLAN 20, sem repasse']],
    chamada: { titulo: 'Sem filtro de anúncios na IoT', texto: 'Aparelhos de automação não mostram anúncios, e um filtro poderia quebrar o app do M6.' },
    experimente: {
      titulo: 'O M6 tenta ir para…', rotulo: 'Destino → seki', de: { texto: 'M6 · VLAN 20', cor: 'amber' }, para: { texto: 'seki', cor: 'indigo' },
      opcoes: [
        { nome: 'NUVEM TUYA', destaque: 'matcha', monitor: 'ACL do seki', linhas: [{ ok: true, texto: 'Liberado: internet' }, { ok: null, texto: 'App e Alexa funcionam.' }] },
        { nome: 'KURA', destaque: 'hanko', monitor: 'ACL do seki', corta: 'kura', linhas: [{ ok: false, texto: 'Bloqueado: IoT → servidores' }, { ok: null, texto: 'Um aparelho invadido não alcança os dados.' }] },
        { nome: 'HA NA VLAN 20', destaque: 'indigo', monitor: 'rede local', linhas: [{ ok: true, texto: 'Mesma VLAN: conversa direto, sem firewall' }, { ok: null, texto: 'É assim que o Matter funciona.' }] },
      ],
    },
    quiz: { pergunta: 'Por que a VLAN 20 precisa de internet?', opcoes: ['Para o Home Assistant', 'Porque o app e a Alexa do M6 passam pela nuvem da Tuya', 'Para o Matter'], certa: 1, explicacao: 'O Matter é local; quem precisa da nuvem é o app Tuya e a Alexa.' },
    conceitos: ['IoT isolada', 'DNS sem filtro na IoT', 'HA sem repasse'], fixado: 'Você sabe o que o M6 alcança e o que não alcança.',
    cena: { nos: [n('seki', 'roteador', 350, 85, 'seki', ['ACL: IoT só internet'], 'indigo', 'esq'), n('hashi', 'switch', 350, 215, 'hashi · porta 5', ['VLAN 20'], 'indigo', 'dir'), n('m6', 'lampada', 140, 345, 'hub M6', ['VLAN 20', 'nuvem Tuya'], 'amber', 'baixo'), n('casa', 'servidor', 350, 372, 'HA · placa 2', ['VLAN 20', 'sem repasse'], 'matcha', 'baixo'), n('kura', 'servidor', 560, 345, 'kura', ['VLAN 10', 'bloqueado'], 'grafite', 'baixo')], ligas: [{ de: 'seki', para: 'hashi', cor: 'indigo', tronco: true }, { de: 'hashi', para: 'm6', cor: 'amber', tag: 'VLAN 20' }, { de: 'm6', para: 'casa', cor: 'matcha', tag: 'Matter' }, { de: 'hashi', para: 'kura', cor: 'grafite', tag: 'bloqueado' }], rotuloTronco: 'TRONCO', marcas: ['IOT: VLAN 20', 'DNS: 1.1.1.1', 'IOT → CASA: NÃO'] },
    decisao: {
      escolhido: 'M6 e Neo Avant na VLAN 20, só com internet; o HA entra nela por uma segunda placa',
      data: '29/10/2026', adr: 'Guia · seções 3 e 18',
      restricoes: [{ icone: 'cloud', texto: 'App e Alexa precisam da nuvem' }, { icone: 'shield', texto: 'Aparelho barato não alcança os dados' }, { icone: 'hub', texto: 'Matter não atravessa VLANs' }],
      nota: 'O Matter funciona dentro da VLAN 20, sem nenhuma exceção no firewall.',
      criterios: ['Isola a IoT', 'Matter funciona', 'Regras no firewall'],
      opcoes: [
        { rotulo: 'Escolhida', nome: 'VLAN 20 + segunda placa do HA', escolhida: true, valores: [['sim', 'ok'], ['sim', 'ok'], ['nenhuma exceção', 'ok']] },
        { rotulo: 'A', nome: 'M6 na rede pessoal (30)', valores: [['não', 'nao'], ['precisa do HA na 30', 'meio'], ['—', 'meio']], descartada: 'O M6 ficaria ao lado dos celulares e notebooks.' },
        { rotulo: 'B', nome: 'Exceções no firewall entre 10 e 20', valores: [['em parte', 'meio'], ['não: a descoberta não passa', 'nao'], ['várias', 'nao']], descartada: 'A descoberta do Matter não atravessa VLANs, mesmo com regra.' },
      ],
      ganhos: ['IoT isolada sem quebrar o Matter', 'Nenhuma porta aberta entre as VLANs'],
      custos: ['A VLAN 20 continua com internet enquanto houver M6'],
      reavaliar: ['Se o M6 sair: a VLAN 20 poderia ficar sem internet'],
      fonte: 'Guia · seções 3 e 18', secaoGuia: '3',
    },
    pratica: {
      passos: [
        { titulo: 'Porta 5 do hashi', onde: ['Omada', 'Devices', 'hashi', 'Ports'], tabela: { colunas: ['Porta', 'Perfil'], linhas: [['5', 'VLAN 20 sem etiqueta (hub M6)']] }, porque: 'O M6 não entende etiquetas: a porta entrega a VLAN 20 direto.', conferir: { resultado: 'O M6 aparece em Clients com IP 192.168.20.x.' }, antes: 'M6 na rede errada.', depois: 'M6 na IoT.', foco: { no: 'hashi', rotulo: 'porta 5' } },
        { titulo: 'DNS e regras da IoT', onde: ['Omada', 'LAN', 'IoT', 'DHCP Server'], itens: ['DNS 1.1.1.1 e 1.0.0.1', 'ACL: IoT sem acesso às outras redes nem ao painel'], porque: 'IoT com internet, mas isolada.', conferir: { resultado: 'App Tuya funcionando; ping do M6 para 192.168.10.10 falha.' }, antes: '—', depois: 'IoT isolada.', foco: { no: 'seki', rotulo: 'ACL' } },
        { titulo: 'Placa 2 do HA', onde: ['Proxmox', 'VM casa', 'Hardware'], itens: ['net1 na vmbr0 com tag 20'], porque: 'É por ela que o Matter acha o M6.', conferir: { resultado: 'O HA recebe um IP 192.168.20.x na segunda placa.' }, antes: 'HA só na VLAN 10.', depois: 'HA também na 20.', foco: { no: 'casa', rotulo: 'tag 20' } },
      ],
    },
  },
  // 3 ─────────────────────────────────────────────────────────────
  {
    id: 'automacao/convivencia', trilha: 'automacao', n: 3, titulo: 'Home Assistant ao lado do app Tuya', curto: 'HA ao lado do Tuya', sub: 'Uma automação, um sistema', kanji: '共存', nivel: 'Básico', minutos: 10,
    resumo: [
      'A automação atual (**M6, interruptores Nova Digital, app e Alexa**) continua sendo a **principal**. O **Home Assistant** entra **ao lado**: se ele cair, nada da casa para.',
      'Um interruptor pode ser acionado pelo app, pela Alexa e pelo HA ao mesmo tempo: o **M6 continua sendo o dono**. O HA é só mais um controle.',
      '**Regra para não dar briga:** cada automação mora num sistema só. Se a cena "Dormir" está no app Tuya, **não** crie outra "Dormir" no HA para os mesmos interruptores.',
    ],
    acoes: ['Clique em cada sistema', 'Escolha onde criar a cena abaixo'],
    ligacoes: [
      { titulo: 'VM casa · Home Assistant', texto: 'casa.lan.exemplo.com.br · 192.168.10.20 · 2º a ligar.', host: 'casa' },
    ],
    exemplo: { titulo: 'O que mora onde', codigo: 'app Tuya   cenas dos interruptores (ex.: "Dormir")\nAlexa      comandos de voz\nHA         painel do rack, Neo Avant, botões Jogar e Laboratório,\n           avisos (internet na reserva, nobreak na bateria)', nota: 'Cada automação num sistema só.' },
    especificacoes: [['Principal', 'M6 + app Tuya + Alexa'], ['Ao lado', 'Home Assistant (VM casa)'], ['Se o HA cair', 'nada da casa para'], ['Regra', 'cada automação num sistema só'], ['Revisão', 'automações a cada 3 meses']],
    chamada: { titulo: 'O que só o HA faz', texto: 'Reiniciar o Nokia, acordar o ronin, o painel do rack e os avisos do homelab: isso o app Tuya não faz.' },
    experimente: {
      titulo: 'Onde criar a cena "Dormir"?', rotulo: 'Lugar → resultado', de: { texto: 'cena', cor: 'amber' }, para: { texto: 'interruptores', cor: 'matcha' },
      opcoes: [
        { nome: 'SÓ NO APP TUYA', destaque: 'matcha', monitor: 'casa', linhas: [{ ok: true, texto: 'Uma cena, um dono' }, { ok: null, texto: 'Funciona mesmo com o rack desligado.' }] },
        { nome: 'NOS DOIS', destaque: 'hanko', monitor: 'casa', corta: 'int1', linhas: [{ ok: false, texto: 'Duas cenas mexem nas mesmas luzes' }, { ok: null, texto: 'Simulação: uma liga, a outra desliga.' }] },
        { nome: 'SÓ NO HA', destaque: 'indigo', monitor: 'casa', linhas: [{ ok: null, texto: 'Funciona, mas para se o HA cair' }, { ok: null, texto: 'A casa passa a depender do rack para essa cena.' }] },
      ],
    },
    quiz: { pergunta: 'Se o Home Assistant cair, o que acontece com os interruptores?', opcoes: ['Param de funcionar', 'Nada: o M6, o app e a Alexa continuam', 'Só a Alexa para'], certa: 1, explicacao: 'O M6 é o dono dos interruptores; o HA é só mais um controle.' },
    conceitos: ['Sistema principal × ao lado', 'Um dono por aparelho', 'Uma automação, um sistema'], fixado: 'Você sabe decidir onde cada automação deve morar.',
    cena: { nos: [n('nuvem', 'nuvem', 350, 85, 'Nuvem Tuya', ['app · Alexa'], 'grafite', 'esq'), n('m6', 'switch', 350, 215, 'hub M6', ['dono dos interruptores'], 'amber', 'dir'), n('int1', 'lampada', 140, 345, 'Interruptores', ['Nova Digital'], 'matcha', 'baixo'), n('casa', 'servidor', 350, 372, 'Home Assistant', ['mais um controle'], 'indigo', 'baixo'), n('cel', 'celular', 560, 345, 'App Tuya', ['cenas'], 'hanko', 'baixo')], ligas: [{ de: 'nuvem', para: 'm6', cor: 'grafite', tronco: true }, { de: 'm6', para: 'int1', cor: 'matcha', tag: 'Zigbee' }, { de: 'casa', para: 'm6', cor: 'indigo', tag: 'Matter' }, { de: 'cel', para: 'nuvem', cor: 'hanko', tag: 'cenas' }], rotuloTronco: 'TUYA', marcas: ['PRINCIPAL: M6', 'AO LADO: HA', 'UMA CENA, UM SISTEMA'] },
    decisao: {
      escolhido: 'O HA entra ao lado do app Tuya, sem substituir; cada automação mora num sistema só',
      data: '29/10/2026', adr: 'Guia · seção 18',
      restricoes: [{ icone: 'family_restroom', texto: 'A família já usa o app e a Alexa' }, { icone: 'dns', texto: 'O rack pode cair' }, { icone: 'school', texto: 'Aprender sem quebrar' }],
      nota: 'Fase A sem mudar nada no app atual; fase B só com aparelhos novos.',
      criterios: ['Família continua igual', 'Rack fora', 'Aprendizado'],
      opcoes: [
        { rotulo: 'Escolhida', nome: 'HA ao lado, regra de um sistema', escolhida: true, valores: [['sim', 'ok'], ['casa segue', 'ok'], ['sim', 'ok']] },
        { rotulo: 'A', nome: 'Migrar tudo para o HA', valores: [['muda tudo', 'nao'], ['casa para', 'nao'], ['sim', 'ok']], descartada: 'A casa passaria a depender do rack.' },
        { rotulo: 'B', nome: 'Automações duplicadas nos dois', valores: [['sim', 'ok'], ['em parte', 'meio'], ['—', 'meio']], descartada: 'Duas automações nos mesmos interruptores brigam.' },
      ],
      ganhos: ['Nada muda para a família', 'O HA faz o que o app não faz'],
      custos: ['Dois lugares para olhar as automações'],
      reavaliar: ['A cada 3 meses, na revisão das automações'],
      fonte: 'Guia · seção 18 e Manual (Home Assistant e hub M6)', secaoGuia: '18',
    },
    pratica: {
      passos: [
        { titulo: 'Listar as cenas do app', onde: ['App Tuya', 'Cenas'], itens: ['Anotar cada cena e os interruptores que ela usa'], porque: 'Para nunca criar a mesma no HA.', conferir: { resultado: 'Lista de cenas anotada no diário de bordo.' }, antes: '—', depois: 'Mapa do que mora no app.', foco: { no: 'cel', rotulo: 'cenas do app' } },
        { titulo: 'Automações só do HA', onde: ['Home Assistant', 'Automações'], itens: ['Neo Avant (internet fora)', 'Botões Jogar e Laboratório', 'Avisos: internet na reserva, nobreak na bateria'], porque: 'São coisas que o app não faz.', conferir: { resultado: 'Nenhuma automação do HA mexe nos interruptores das cenas do app.' }, antes: '—', depois: 'Cada uma no seu sistema.', foco: { no: 'casa', rotulo: 'só o que o app não faz' } },
        { titulo: 'Teste com o HA desligado', onde: ['Proxmox', 'VM casa', 'Shutdown'], itens: ['Desligar a VM casa por alguns minutos', 'Usar o app e a Alexa'], porque: 'Prova que a casa não depende do HA.', conferir: { resultado: 'Interruptores respondem pelo app e pela Alexa.' }, antes: 'Sem prova.', depois: 'Casa independente do rack.', foco: { no: 'm6', rotulo: 'M6 segue' } },
      ],
    },
  },
  // 4 ─────────────────────────────────────────────────────────────
  {
    id: 'automacao/neo', trilha: 'automacao', n: 4, titulo: 'Reiniciar o Nokia pela tomada Neo Avant', curto: 'Tomada Neo Avant', sub: 'Internet fora, religa sozinha', kanji: '再起動', nivel: 'Intermediário', minutos: 12,
    resumo: [
      'A tomada inteligente **Neo Avant** (20 A, Wi-Fi 2,4 GHz) fica no filtro de linha e **só o roteador da Você Telecom (Nokia)** liga nela. Seki, hashi e M6 ficam sempre ligados: desligar um deles cortaria o próprio caminho para religar.',
      'Ela entra no **Wi-Fi IoT do seki (VLAN 20)**, nunca no Wi-Fi do Nokia. Para reiniciar, usa a **contagem regressiva**: desliga agora e **religa em 30 s**, e quem religa é a própria tomada, mesmo sem internet.',
      'O Home Assistant automatiza: se o ping para **1.1.1.1 e 8.8.8.8** falhar por **5 minutos**, ele desliga a tomada, espera 30 s, religa e avisa, **no máximo 1 vez a cada 30 minutos**. Sem internet, a nuvem Tuya não funciona: o HA fala com a tomada pela **Tuya Local**.',
    ],
    acoes: ['Derrube a internet abaixo e veja o que acontece'],
    ligacoes: [
      { titulo: 'Home Assistant', texto: 'Automação de reinício e integração Tuya Local (HACS).', host: 'casa' },
    ],
    exemplo: { titulo: 'A automação', codigo: 'quando  ping 1.1.1.1 e 8.8.8.8 falham por 5 min\nse      a última vez foi há mais de 30 min\nfaça    desligar a Neo Avant\n        esperar 30 s\n        religar\n        avisar no celular', nota: 'No app da tomada: "estado ao religar" = ligado.' },
    especificacoes: [['Tomada', 'Neo Avant 20 A · Wi-Fi 2,4 GHz · Tuya'], ['Liga nela', 'só o roteador Nokia'], ['Rede', 'Wi-Fi IoT do seki (VLAN 20)'], ['Gatilho', '5 min sem ping para 1.1.1.1 e 8.8.8.8'], ['Limite', '1 vez a cada 30 min'], ['Integração', 'Tuya Local (HACS), sem nuvem']],
    chamada: { titulo: 'Por que não no Wi-Fi do Nokia', texto: 'Ao desligar o Nokia, a tomada perderia a própria rede e não receberia mais comandos.' },
    experimente: {
      titulo: 'A fibra caiu', rotulo: 'Situação → o que a automação faz', de: { texto: 'Home Assistant', cor: 'indigo' }, para: { texto: 'Neo Avant', cor: 'hanko' },
      opcoes: [
        { nome: 'NOKIA TRAVADO', destaque: 'matcha', monitor: 'Home Assistant', corta: 'nokia', linhas: [{ ok: true, texto: '5 min sem ping → desliga, 30 s, religa' }, { ok: null, texto: 'A fibra volta sem ninguém ir até o rack de cima.' }] },
        { nome: 'QUEDA NA OPERADORA', destaque: 'indigo', monitor: 'Home Assistant', linhas: [{ ok: null, texto: 'Reinicia uma vez e espera 30 min' }, { ok: null, texto: 'O limite evita reiniciar sem parar; a Starlink segura a casa.' }] },
        { nome: 'TOMADA NO WI-FI DO NOKIA', destaque: 'hanko', monitor: 'Home Assistant', corta: 'neo', linhas: [{ ok: false, texto: 'Desligou o Nokia e perdeu a rede' }, { ok: null, texto: 'A contagem regressiva ainda religa, mas o HA perde o controle.' }] },
      ],
    },
    quiz: { pergunta: 'Quem religa o Nokia depois dos 30 segundos?', opcoes: ['O Home Assistant', 'A própria tomada, pela contagem regressiva', 'O seki'], certa: 1, explicacao: 'A contagem regressiva fica gravada na tomada e roda mesmo sem internet.' },
    conceitos: ['Contagem regressiva', 'Tuya Local', 'Limite de repetição'], fixado: 'Você sabe por que a tomada religa sozinha e por que só o Nokia liga nela.',
    cena: { nos: [n('nokia', 'roteador', 350, 85, 'Nokia (Você Telecom)', ['ligado na Neo Avant'], 'grafite', 'esq'), n('seki', 'roteador', 350, 215, 'seki', ['Wi-Fi IoT · VLAN 20'], 'indigo', 'dir'), n('neo', 'lampada', 140, 345, 'Tomada Neo Avant', ['20 A · Wi-Fi'], 'hanko', 'baixo'), n('casa', 'servidor', 350, 372, 'Home Assistant', ['ping 1.1.1.1 / 8.8.8.8'], 'indigo', 'baixo'), n('star', 'nuvem', 560, 345, 'Starlink', ['segura a casa'], 'amber', 'baixo')], ligas: [{ de: 'nokia', para: 'seki', cor: 'grafite', tronco: true }, { de: 'seki', para: 'neo', cor: 'hanko', tag: 'Wi-Fi IoT' }, { de: 'casa', para: 'neo', cor: 'indigo', tag: 'Tuya Local' }, { de: 'star', para: 'seki', cor: 'amber', tag: 'WAN 2' }, { de: 'neo', para: 'nokia', cor: 'hanko', tag: 'energia' }], rotuloTronco: 'WAN 1', marcas: ['TOMADA: SÓ O NOKIA', 'RELIGA: 30 S', 'LIMITE: 1 / 30 MIN'] },
    decisao: {
      escolhido: 'Tomada Neo Avant só no Nokia, no Wi-Fi IoT do seki, com contagem regressiva e automação do HA',
      data: '03/11/2026', adr: 'Guia · seção 3',
      restricoes: [{ icone: 'savings', texto: 'Tomada que já existe' }, { icone: 'wifi_off', texto: 'Sem internet, sem nuvem' }, { icone: 'router', texto: 'Seki, hashi e M6 sempre ligados' }],
      nota: 'Um filtro de linha inteligente não serve: os vendidos no Brasil são quase todos Wi-Fi, e alguns, como o Intelbras EWS 305, desligam as tomadas todas juntas.',
      criterios: ['Compra', 'Religa sem internet', 'Desliga só o Nokia'],
      opcoes: [
        { rotulo: 'Escolhida', nome: 'Neo Avant + contagem regressiva', escolhida: true, valores: [['nenhuma', 'ok'], ['sim', 'ok'], ['sim', 'ok']] },
        { rotulo: 'A', nome: 'Filtro de linha inteligente', valores: [['compra', 'nao'], ['depende', 'meio'], ['alguns desligam tudo', 'nao']], descartada: 'Alguns desligam todas as tomadas juntas.' },
        { rotulo: 'B', nome: 'Tomada também no seki', valores: [['—', 'meio'], ['—', 'meio'], ['corta o próprio caminho', 'nao']], descartada: 'O seki reinicia pelo painel Omada; desligá-lo cortaria o caminho para religar.' },
      ],
      ganhos: ['A fibra volta sozinha quando o Nokia trava', 'Nada a comprar'],
      custos: ['Depende do HA para o automático (a agenda da tomada é a reserva)'],
      reavaliar: ['Se a operadora trocar o roteador'],
      fonte: 'Guia · seção 3 (03/11/2026)', secaoGuia: '3',
    },
    pratica: {
      passos: [
        { titulo: 'Tomada no Wi-Fi IoT', onde: ['App da tomada', 'Wi-Fi'], itens: ['Rede IoT do seki (2,4 GHz)', '"Estado ao religar" = ligado'], porque: 'Ao desligar o Nokia, a tomada continua na rede.', conferir: { resultado: 'A tomada aparece no Omada com IP 192.168.20.x.' }, antes: 'Tomada no Wi-Fi do Nokia.', depois: 'Tomada na IoT.', foco: { no: 'neo', rotulo: 'VLAN 20' } },
        { titulo: 'Testar a contagem regressiva', onde: ['App da tomada', 'Timer'], itens: ['Desligar agora e religar em 30 s'], porque: 'Quem religa é a tomada, mesmo sem internet.', conferir: { resultado: 'O Nokia volta e a fibra reconecta.' }, antes: '—', depois: 'Reinício provado.', foco: { no: 'nokia', rotulo: '30 s' } },
        { titulo: 'Tuya Local no HA', onde: ['Home Assistant', 'HACS', 'Tuya Local'], itens: ['Adicionar a tomada com a chave local'], porque: 'Sem internet, a nuvem Tuya não responde.', conferir: { resultado: 'A tomada liga e desliga pelo HA com a internet fora.' }, antes: 'Só pela nuvem.', depois: 'Pela rede local.', foco: { no: 'casa', rotulo: 'Tuya Local' } },
        { titulo: 'A automação', onde: ['Home Assistant', 'Automações'], itens: ['Gatilho: ping falha 5 min', 'Condição: última vez há mais de 30 min', 'Ações: desliga, 30 s, liga, avisa'], porque: 'O limite evita reiniciar sem parar numa queda da operadora.', conferir: { titulo: 'Teste', resultado: 'Tirando o cabo da fibra, o reinício acontece uma vez e chega o aviso.' }, antes: '—', depois: 'Reinício automático.', foco: { no: 'casa', rotulo: '5 min · 1 / 30 min' } },
      ],
    },
  },
  // 5 ─────────────────────────────────────────────────────────────
  {
    id: 'automacao/painel', trilha: 'automacao', n: 5, titulo: 'O painel do rack: Home Assistant no mado', curto: 'Painel do rack', sub: 'Quatro abas, numa janela do Mac', kanji: '窓', nivel: 'Básico', minutos: 8,
    resumo: [
      'O painel **"Tela do rack"** do Home Assistant reúne a casa e o homelab em **quatro abas**: **Casa**, **Homelab**, **Monitor** e **Alertas**. Os dados e os comandos ficam nos servidores; o painel só mostra.',
      'O lugar principal é o **mado**, o LG 29" ultrawide da mesa: o painel fica numa **aba ou janela do sensei** (o Mac mini, computador do dono), ao lado do trabalho. No **celular**, o mesmo painel. Endereço: `casa.lan.exemplo.com.br/tela-rack/casa`. A ideia da tela andon continua, só que no mado: a tela de 7" com Raspberry Pi foi cancelada em 09/12/2026.',
      'Como o acesso passa pelo Caddy, o HA precisa de `use_x_forwarded_for` e `trusted_proxies: 192.168.10.22`. O login é o normal, com usuário e senha.',
    ],
    acoes: ['Siga o celular até o Home Assistant', 'Tire uma peça abaixo'],
    ligacoes: [
      { titulo: 'sensei no mado', texto: 'Uma janela do navegador do Mac no ultrawide (HDMI 1).', host: 'sensei' },
      { titulo: 'Celular', texto: 'Wi-Fi pessoal (VLAN 30) ou VPN fora de casa.' },
      { titulo: 'Home Assistant', texto: 'Painel tela-rack: Casa, Homelab, Monitor e Alertas.', host: 'casa' },
    ],
    exemplo: { titulo: 'configuration.yaml (trecho)', codigo: 'http:\n  use_x_forwarded_for: true\n  trusted_proxies:\n    - 192.168.10.22', nota: 'Sem trusted_proxies, o HA recusa os pedidos que chegam pelo Caddy.' },
    especificacoes: [['Painel', 'tela-rack · 4 abas'], ['Onde abrir', 'janela do Mac no mado (29") e celular'], ['Endereço', 'casa.lan.exemplo.com.br/tela-rack/casa'], ['Login', 'usuário e senha do HA'], ['Proxy', 'Caddy · 192.168.10.22']],
    chamada: { titulo: 'Sem aparelho a mais', texto: 'O painel mora numa janela do Mac e no celular. Nada da casa depende de uma tela no rack.' },
    experimente: {
      titulo: 'O painel não abriu', rotulo: 'Causa → o que fazer', de: { texto: 'Mac ou celular', cor: 'matcha' }, para: { texto: 'Home Assistant', cor: 'indigo' },
      opcoes: [
        { nome: 'TUDO CERTO', destaque: 'matcha', monitor: 'painel', linhas: [{ ok: true, texto: 'Caddy confiável → o HA lê o IP real' }, { ok: null, texto: 'Pede usuário e senha uma vez por aparelho.' }] },
        { nome: 'SEM TRUSTED_PROXIES', destaque: 'hanko', monitor: 'painel', corta: 'casa', linhas: [{ ok: false, texto: 'O HA recusa o pedido (erro 400)' }, { ok: null, texto: 'Inclua 192.168.10.22 em trusted_proxies.' }] },
        { nome: 'FORA DE CASA', destaque: 'indigo', monitor: 'painel', linhas: [{ ok: false, texto: 'casa.lan só existe dentro de casa' }, { ok: null, texto: 'Ligue a VPN (Tailscale) e abra de novo.' }] },
      ],
    },
    quiz: { pergunta: 'Por que o HA precisa de trusted_proxies?', opcoes: ['Para o HTTPS', 'Porque o painel passa pelo Caddy, e sem isso o HA recusa o pedido', 'Para o Wi-Fi'], certa: 1, explicacao: 'Com trusted_proxies, o HA aceita o cabeçalho que o Caddy envia e lê o IP real de quem abriu o painel.' },
    conceitos: ['Painel do Home Assistant', 'Proxy e IP real', 'Nada depende de uma tela'], fixado: 'Você sabe deixar o painel no mado e no celular e por que ele passa pelo Caddy.',
    cena: { nos: [n('cel', 'tv', 350, 85, 'mado · janela do Mac', ['LG 29" · HDMI 1', 'e no celular'], 'matcha', 'esq'), n('seki', 'roteador', 350, 215, 'seki', ['VLAN 10 (sensei) · 30 (celular)'], 'indigo', 'dir'), n('rede', 'servidor', 140, 345, 'AdGuard', ['casa.lan → .22'], 'matcha', 'baixo'), n('apps', 'servidor', 350, 372, 'Caddy', ['192.168.10.22'], 'hanko', 'baixo'), n('casa', 'servidor', 560, 345, 'Home Assistant', ['trusted_proxies', 'painel tela-rack'], 'indigo', 'baixo')], ligas: [{ de: 'cel', para: 'seki', cor: 'matcha', tronco: true }, { de: 'seki', para: 'rede', cor: 'matcha', tag: 'DNS' }, { de: 'seki', para: 'apps', cor: 'hanko', tag: 'HTTPS' }, { de: 'apps', para: 'casa', cor: 'indigo', tag: 'X-Forwarded-For' }], rotuloTronco: 'REDE', marcas: ['4 ABAS', 'NO MADO', 'E NO CELULAR'] },
    decisao: {
      escolhido: 'Painel do Home Assistant numa janela do sensei no mado (LG 29") e no celular; sem tela no rack',
      data: '09/12/2026', adr: 'Guia · seção 17',
      restricoes: [{ icone: 'dns', texto: 'Nada pode depender de uma tela' }, { icone: 'savings', texto: 'Sem compra nova' }, { icone: 'cable', texto: 'Switches sem porta livre' }],
      nota: 'Até 09/12/2026 o plano era uma tela de toque de 7" com Raspberry Pi 5 sobre o tenshu (a andon). O dono cancelou: o painel vai para o mado, o monitor da mesa que já é a tela do sensei, e para o celular.',
      criterios: ['Custo', 'Aparelho a mais para manter', 'Mostra a casa e o homelab'],
      opcoes: [
        { rotulo: 'Escolhida', nome: 'Janela do Mac no mado + celular', escolhida: true, valores: [['zero', 'ok'], ['nenhum', 'ok'], ['sim: mesmo painel', 'ok']] },
        { rotulo: 'A', nome: 'Tela andon (7" + Pi 5)', valores: [['R$ 1,1 a 1,6 mil', 'nao'], ['Pi, cartão e fonte', 'nao'], ['sim', 'ok']], descartada: 'Cancelada em 09/12/2026: custo e mais um aparelho, para algo que o mado e o celular já mostram.' },
        { rotulo: 'B', nome: 'Painel com lógica própria', valores: [['—', 'meio'], ['—', 'meio'], ['não', 'nao']], descartada: 'Os dados e comandos ficam nos servidores; o painel só mostra.' },
      ],
      ganhos: ['Sem compra e sem aparelho a mais', 'O painel ao lado do trabalho, no ultrawide'],
      custos: ['Com o Mac desligado, só no celular'],
      reavaliar: ['Se fizer falta um painel sempre aceso com o Mac desligado'],
      fonte: 'Guia · seção 17', secaoGuia: '17',
    },
    pratica: {
      passos: [
        { titulo: 'Proxy no HA', onde: ['Home Assistant', 'configuration.yaml'], itens: ['use_x_forwarded_for: true', 'trusted_proxies: 192.168.10.22'], porque: 'O painel passa pelo Caddy.', conferir: { resultado: 'casa.lan.exemplo.com.br abre sem erro 400.' }, antes: 'Erro 400.', depois: 'Abre pelo Caddy.', foco: { no: 'casa', rotulo: 'trusted_proxies' } },
        { titulo: 'Painel tela-rack', onde: ['Home Assistant', 'Painéis'], itens: ['Abas Casa, Homelab, Monitor e Alertas', 'Cartões que funcionam no ultrawide e no celular'], porque: 'Um painel só para as duas telas.', conferir: { resultado: 'As quatro abas abrem no Mac e no celular.' }, antes: '—', depois: 'Painel pronto.', foco: { no: 'casa', rotulo: 'tela-rack' } },
        { titulo: 'Janela fixa no mado', onde: ['sensei', 'navegador'], itens: ['Abrir o painel como app ("Adicionar ao Dock")', 'Deixar num canto do ultrawide'], porque: 'O estado da casa e do rack fica à vista enquanto trabalha.', conferir: { resultado: 'A janela abre com o Mac, na aba Casa.' }, antes: '—', depois: 'Painel no mado.', foco: { no: 'cel', rotulo: 'janela no mado' } },
        { titulo: 'Atalho no celular', onde: ['Celular', 'navegador ou app do HA'], itens: ['Adicionar o painel à tela inicial'], porque: 'Um toque abre a casa e o homelab.', conferir: { resultado: 'O atalho abre direto a aba Casa.' }, antes: '—', depois: 'Atalho pronto.', foco: { no: 'cel', rotulo: 'atalho' } },
      ],
    },
  },
  // 6 ─────────────────────────────────────────────────────────────
  {
    id: 'automacao/zigbee', trilha: 'automacao', n: 6, titulo: 'Fase B: um coordenador Zigbee do Home Assistant', curto: 'Coordenador Zigbee', sub: 'Segunda rede, só aparelhos novos', kanji: '網', nivel: 'Intermediário', minutos: 10,
    resumo: [
      'A **fase B é opcional**: um **coordenador Zigbee próprio** do HA (por exemplo, o **SLZB-06**) com **Zigbee2MQTT**, para **aparelhos novos**, cômodo por cômodo. Ela cria uma **segunda rede Zigbee** e não toca na rede do M6.',
      'Um aparelho Zigbee **só entra numa rede por vez**: o que for pareado no coordenador do HA **sai do app Tuya**, e o que fica no M6 não entra no coordenador. As duas redes de rádio convivem na casa sem conflito.',
      'O projeto não usa PoE: o coordenador com cabo recebe energia pela **USB-C** e fica numa **porta livre do seki configurada na VLAN 20**, porque as 5 portas do hashi estão ocupadas. O modelo exato só entra na lista de compras quando a fase B for decidida.',
    ],
    acoes: ['Compare as duas redes Zigbee', 'Escolha onde parear um aparelho novo'],
    ligacoes: [
      { titulo: 'seki · porta livre', texto: 'Configurada na VLAN 20 para o coordenador.', host: 'seki' },
      { titulo: 'Home Assistant', texto: 'Zigbee2MQTT recebe os aparelhos novos.', host: 'casa' },
    ],
    exemplo: { titulo: 'Duas redes Zigbee', codigo: 'rede do M6        interruptores Nova Digital   app Tuya + Alexa\nrede do HA (B)    aparelhos novos              Zigbee2MQTT\n                  um aparelho em uma rede só', nota: 'Fase B não decidida: nada comprado.' },
    especificacoes: [['Situação', 'opcional, não decidida'], ['Exemplo', 'SLZB-06 + Zigbee2MQTT'], ['Energia', 'USB-C (sem PoE)'], ['Rede', 'porta livre do seki na VLAN 20'], ['Regra', 'um aparelho, uma rede Zigbee']],
    chamada: { titulo: 'Não mexe no que funciona', texto: 'Os interruptores atuais continuam no M6: a fase B é só para o que for novo.' },
    experimente: {
      titulo: 'Sensor novo chegou', rotulo: 'Onde parear → resultado', de: { texto: 'aparelho novo', cor: 'amber' }, para: { texto: 'rede Zigbee', cor: 'matcha' },
      opcoes: [
        { nome: 'NO COORDENADOR DO HA', destaque: 'matcha', monitor: 'Zigbee2MQTT', linhas: [{ ok: true, texto: 'Local, sem nuvem' }, { ok: null, texto: 'Não aparece no app Tuya.' }] },
        { nome: 'NO M6', destaque: 'indigo', monitor: 'app Tuya', linhas: [{ ok: true, texto: 'Aparece no app e na Alexa' }, { ok: null, texto: 'Chega ao HA pelo Matter, se o M6 expuser.' }] },
        { nome: 'NOS DOIS', destaque: 'hanko', monitor: 'Zigbee', corta: 'z2m', linhas: [{ ok: false, texto: 'Não existe: um aparelho só entra numa rede' }, { ok: null, texto: 'Parear no segundo tira do primeiro.' }] },
      ],
    },
    quiz: { pergunta: 'Um interruptor do M6 pode ficar também no coordenador do HA?', opcoes: ['Sim, nos dois ao mesmo tempo', 'Não: um aparelho Zigbee só entra numa rede por vez', 'Só com Matter'], certa: 1, explicacao: 'Parear no coordenador do HA tira o aparelho do M6. Por isso a fase B é só para aparelhos novos.' },
    conceitos: ['Coordenador Zigbee', 'Zigbee2MQTT', 'Uma rede por aparelho'], fixado: 'Você sabe quando a fase B vale a pena e como ela convive com o M6.',
    cena: { nos: [n('casa', 'servidor', 350, 85, 'Home Assistant', ['Zigbee2MQTT'], 'indigo', 'esq'), n('seki', 'roteador', 350, 215, 'seki · porta livre', ['VLAN 20'], 'indigo', 'dir'), n('m6', 'switch', 140, 345, 'hub M6', ['rede Zigbee 1', 'interruptores'], 'amber', 'baixo'), n('z2m', 'switch', 350, 372, 'coordenador (fase B)', ['ex.: SLZB-06', 'rede Zigbee 2'], 'matcha', 'baixo'), n('sensor', 'lampada', 560, 345, 'Aparelho novo', ['só na rede 2'], 'matcha', 'baixo')], ligas: [{ de: 'casa', para: 'seki', cor: 'indigo', tronco: true }, { de: 'seki', para: 'z2m', cor: 'matcha', tag: 'VLAN 20' }, { de: 'z2m', para: 'sensor', cor: 'matcha', tag: 'Zigbee 2' }, { de: 'casa', para: 'm6', cor: 'amber', tag: 'Matter' }], rotuloTronco: 'MQTT', marcas: ['FASE B: OPCIONAL', 'DUAS REDES ZIGBEE', 'SEM POE'] },
    decisao: {
      escolhido: 'Fase B opcional: coordenador próprio só para aparelhos novos, numa porta do seki na VLAN 20',
      data: '29/10/2026', adr: 'Guia · seção 18',
      restricoes: [{ icone: 'home', texto: 'Não mexer nos interruptores atuais' }, { icone: 'power', texto: 'Sem PoE' }, { icone: 'settings_ethernet', texto: 'hashi com 5 portas ocupadas' }],
      nota: 'O modelo exato entra na lista de compras só quando a fase B for decidida.',
      criterios: ['Interruptores atuais', 'Funciona sem nuvem', 'Porta e energia'],
      opcoes: [
        { rotulo: 'Escolhida', nome: 'Coordenador com cabo, porta do seki', escolhida: true, valores: [['intocados', 'ok'], ['sim', 'ok'], ['USB-C + porta livre do seki', 'ok']] },
        { rotulo: 'A', nome: 'Migrar os interruptores para o HA', valores: [['saem do app', 'nao'], ['sim', 'ok'], ['—', 'meio']], descartada: 'A casa passaria a depender do HA.' },
        { rotulo: 'B', nome: 'Coordenador no hashi', valores: [['intocados', 'ok'], ['sim', 'ok'], ['sem porta livre', 'nao']], descartada: 'As 5 portas do hashi estão ocupadas (seki, 3 cômodos e M6).' },
      ],
      ganhos: ['Aparelhos novos sem nuvem', 'Nada muda no que já funciona'],
      custos: ['Duas redes Zigbee para acompanhar'],
      reavaliar: ['Quando houver aparelhos novos suficientes para valer a compra'],
      fonte: 'Guia · seção 18', secaoGuia: '18',
    },
    pratica: {
      passos: [
        { titulo: 'Porta do seki na VLAN 20', onde: ['Omada', 'Devices', 'seki', 'Ports'], itens: ['Uma porta livre com a VLAN 20 sem etiqueta'], porque: 'O coordenador fica na IoT, como o M6.', conferir: { resultado: 'O coordenador recebe 192.168.20.x.' }, antes: '—', depois: 'Porta pronta.', foco: { no: 'seki', rotulo: 'VLAN 20' } },
        { titulo: 'Zigbee2MQTT', onde: ['Home Assistant', 'Complementos'], itens: ['Broker MQTT', 'Zigbee2MQTT apontando para o coordenador pela rede'], porque: 'O Zigbee2MQTT traduz o rádio para o HA.', conferir: { resultado: 'Zigbee2MQTT mostra o coordenador conectado.' }, antes: '—', depois: 'Rede Zigbee 2 no ar.', foco: { no: 'z2m', rotulo: 'Zigbee2MQTT' } },
        { titulo: 'Parear só aparelhos novos', onde: ['Zigbee2MQTT', 'Permit join'], itens: ['Liberar o pareamento por pouco tempo', 'Nunca parear um interruptor do M6'], porque: 'Parear tira o aparelho da outra rede.', conferir: { resultado: 'O aparelho novo aparece no HA; o app Tuya segue igual.' }, antes: '—', depois: 'Aparelho novo local.', foco: { no: 'sensor', rotulo: 'só novos' } },
      ],
    },
  },
];
