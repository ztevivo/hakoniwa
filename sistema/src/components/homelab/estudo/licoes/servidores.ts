// Trilha "Servidores": 8 lições com a decisão (Por que assim) e a configuração (Na prática). 10/11/2026.
// Fonte: Manual do homelab (kura, brabinho, Proxmox VE, TrueNAS, Caddy/Homepage/Dockge, Backup, NUT) e
// Guia do homelab (seções 5, 16, 17, 20 e 22). O que é simulação está escrito como simulação.

import type { Licao } from '../guias';

type Forma = 'roteador' | 'switch' | 'servidor' | 'lampada' | 'celular' | 'tv' | 'nuvem' | 'patch';
type Cor = 'indigo' | 'amber' | 'matcha' | 'hanko' | 'grafite';
const n = (id: string, forma: Forma, x: number, y: number, titulo: string, linhas: string[], cor: Cor, lado: 'esq' | 'dir' | 'baixo') => ({ id, forma, x, y, titulo, linhas, cor, lado });

export const LICOES_SERVIDORES: Licao[] = [
  // 1 ─────────────────────────────────────────────────────────────
  {
    id: 'servidores/virtualizacao', trilha: 'servidores', n: 1, titulo: 'VM, LXC e contêiner: um servidor que vira vários', curto: 'VM × LXC × contêiner', sub: 'O Proxmox do brabinho', kanji: '仮想', nivel: 'Intermediário', minutos: 14,
    resumo: [
      'O brabinho (EQ14, 16 GB) roda o **Proxmox VE**, que divide uma máquina em várias. Cada serviço importante fica isolado na sua máquina, com backup noturno e ordem de inicialização.',
      'Uma **VM** é um computador inteiro simulado, com o seu próprio sistema: usada para o **Home Assistant OS** (VM casa) e o **OPNsense** (VM mon). Um **LXC** é um contêiner leve que divide o sistema do Proxmox: usado para **rede**, **apps** e **monitor**.',
      'Dentro do LXC apps roda o **Docker**: cada aplicativo (Caddy, Homepage, Vaultwarden, Uptime Kuma…) é um **contêiner** criado a partir de um arquivo compose. Com tudo ligado, o brabinho usa **~14 GB dos 16 GB**.',
    ],
    acoes: ['Clique em cada máquina para ver o que roda nela', 'Troque o serviço abaixo e veja onde ele vai morar'],
    ligacoes: [
      { titulo: 'LXC rede · 192.168.10.21', texto: 'AdGuard principal, Omada Controller e Tailscale. Ordem 1.', host: 'rede' },
      { titulo: 'VM casa · 192.168.10.20', texto: 'Home Assistant OS, com uma placa na VLAN 10 e outra na 20. Ordem 2.', host: 'casa' },
      { titulo: 'LXC apps · 192.168.10.22', texto: 'Docker + Dockge: Caddy, Homepage, Vaultwarden e os apps leves. Ordem 3.', host: 'brabinho' },
      { titulo: 'LXC monitor · 192.168.10.23', texto: 'Prometheus, Grafana e Alertmanager. Ordem 4.', host: 'vmbr0' },
    ],
    exemplo: { titulo: 'O que roda no brabinho', codigo: 'ID  TIPO  NOME     IP              ORDEM\n--  ----  -------  --------------  -----------\n    LXC   rede     192.168.10.21   1\n    VM    casa     192.168.10.20   2\n    LXC   apps     192.168.10.22   3\n    LXC   monitor  192.168.10.23   4\n    VM    mon      192.168.10.24   sob demanda', nota: 'Os números de ID nascem na criação de cada máquina: não estão no plano.' },
    especificacoes: [['Servidor', 'brabinho · Beelink EQ14 (N150, 16 GB, SSD 500 GB)'], ['Sistema', 'Proxmox VE, disco em ext4'], ['VMs', 'casa (Home Assistant OS) e mon (OPNsense)'], ['LXCs', 'rede, apps e monitor'], ['Memória', '~14 GB de 16 GB com tudo ligado'], ['Painel', 'brabinho.lan.exemplo.com.br:8006']],
    chamada: { titulo: 'O OPNsense só liga no laboratório', texto: 'A VM mon (2 GB) fica desligada no dia a dia: é ela a primeira a sair quando a memória aperta.' },
    experimente: {
      titulo: 'Onde mora cada serviço?', rotulo: 'Serviço → tipo de máquina', de: { texto: 'serviço', cor: 'grafite' }, para: { texto: 'brabinho', cor: 'indigo' },
      opcoes: [
        { nome: 'HOME ASSISTANT', destaque: 'matcha', monitor: 'Proxmox · casa', linhas: [{ ok: true, texto: 'VM casa: o Home Assistant OS é um sistema inteiro' }, { ok: null, texto: 'Precisa de duas placas de rede: VLAN 10 e VLAN 20 (IoT).' }] },
        { nome: 'ADGUARD', destaque: 'indigo', monitor: 'Proxmox · rede', linhas: [{ ok: true, texto: 'LXC rede: leve, divide o sistema do Proxmox' }, { ok: null, texto: 'Sobe primeiro: sem DNS, os nomes .lan não funcionam.' }] },
        { nome: 'CADDY', destaque: 'hanko', monitor: 'Dockge · apps', linhas: [{ ok: true, texto: 'Contêiner Docker dentro do LXC apps' }, { ok: null, texto: 'Criado por um compose.yml guardado no Git.' }] },
      ],
      comando: 'pct list && qm list',
    },
    quiz: { pergunta: 'Qual destes roda como VM, e não como LXC, no brabinho?', opcoes: ['O AdGuard principal', 'O Home Assistant OS', 'O Caddy'], certa: 1, explicacao: 'O Home Assistant OS é um sistema completo: precisa de uma VM. AdGuard fica no LXC rede e o Caddy é um contêiner no LXC apps.' },
    conceitos: ['VM: computador simulado', 'LXC: contêiner leve', 'Docker dentro do LXC apps'], fixado: 'Você sabe por que cada serviço do brabinho mora numa VM, num LXC ou num contêiner.',
    cena: { nos: [n('brabinho', 'servidor', 350, 85, 'brabinho · Proxmox', ['192.168.10.11', 'EQ14 · 16 GB'], 'indigo', 'esq'), n('vmbr0', 'switch', 350, 215, 'ponte vmbr0', ['switch virtual do Proxmox', 'monitor e mon também ligam aqui'], 'grafite', 'dir'), n('rede', 'servidor', 140, 345, 'LXC rede', ['192.168.10.21', 'AdGuard · Omada · Tailscale'], 'matcha', 'baixo'), n('casa', 'servidor', 350, 372, 'VM casa', ['192.168.10.20', 'Home Assistant OS'], 'amber', 'baixo'), n('apps', 'servidor', 560, 345, 'LXC apps', ['192.168.10.22', 'Docker + Dockge'], 'hanko', 'baixo')], ligas: [{ de: 'brabinho', para: 'vmbr0', cor: 'indigo', tronco: true }, { de: 'vmbr0', para: 'rede', cor: 'matcha', tag: 'LXC · 1º' }, { de: 'vmbr0', para: 'casa', cor: 'amber', tag: 'VM · 2º' }, { de: 'vmbr0', para: 'apps', cor: 'hanko', tag: 'LXC · 3º' }], rotuloTronco: 'PROXMOX VE', marcas: ['HOST: BRABINHO', 'MEMÓRIA: ~14 DE 16 GB', 'DISCO: EXT4'] },
    decisao: {
      escolhido: 'Proxmox VE no brabinho (EQ14 N150), com VMs para sistemas inteiros e LXCs para o resto',
      data: '29/10/2026', adr: 'Guia · Perguntas',
      restricoes: [{ icone: 'bolt', texto: 'Ligado 24/7: precisa gastar pouco' }, { icone: 'memory', texto: '16 GB para tudo' }, { icone: 'backup', texto: 'Backup por máquina, toda noite' }],
      nota: 'Pergunta do Guia: "Raspberry Pi em cluster ou mini PC?" Um mini PC N150 com Proxmox entrega mais por menos que um cluster de Pis e roda VMs e contêineres. A tela do rack com Pi 5 foi cancelada em 09/12/2026.',
      criterios: ['Roda VM (Home Assistant OS, OPNsense)', 'Isola cada serviço', 'Backup e restauração por máquina', 'Peças para comprar'],
      opcoes: [
        { rotulo: 'Escolhida', nome: 'Proxmox num mini PC N150', escolhida: true, valores: [['sim', 'ok'], ['VM ou LXC por papel', 'ok'], ['backup noturno de cada uma', 'ok'], ['um aparelho', 'ok']] },
        { rotulo: 'A', nome: 'Cluster de Raspberry Pi', valores: [['limitado', 'nao'], ['por placa', 'meio'], ['por placa', 'meio'], ['várias placas e fontes', 'nao']], descartada: 'Entrega menos por mais dinheiro e não roda as VMs do projeto com folga.' },
        { rotulo: 'B', nome: 'CasaOS ou Umbrel', valores: [['não é o foco', 'nao'], ['apps', 'meio'], ['—', 'meio'], ['um aparelho', 'ok']], descartada: 'Repetiriam ou substituiriam o TrueNAS, o Dockge e o Homepage.' },
      ],
      ganhos: ['Cada serviço na sua máquina: um problema não derruba os outros', 'Restaurar uma máquina inteira do backup', 'Ordem de subida depois da falta de luz'],
      custos: ['Memória no limite (~14 de 16 GB)', 'Mais uma camada para aprender'],
      reavaliar: ['Se a memória passar de 16 GB com tudo ligado'],
      fonte: 'Manual (brabinho e Proxmox VE) e Guia · Perguntas', secaoGuia: '15',
      ficha: [['Modelo', 'Beelink EQ14'], ['Processador', 'Intel N150'], ['Memória', '16 GB DDR4'], ['Disco', 'SSD 500 GB']],
    },
    pratica: {
      passos: [
        { titulo: 'Instalar o Proxmox', onde: ['Computador de mesa', 'pendrive'], tabela: { colunas: ['Campo', 'Valor'], linhas: [['Disco', 'SSD do brabinho, ext4'], ['IP', '192.168.10.11'], ['Gateway', '192.168.10.1'], ['DNS (no começo)', '192.168.10.1']] }, porque: 'ext4 e não ZFS: o ZFS reserva memória, e o brabinho tem 16 GB para tudo.', conferir: { comando: 'pveversion', resultado: 'pve-manager/… (a versão instalada)' }, erro: 'Deixar o ZFS, que é o padrão do instalador.', antes: 'EQ14 vazio.', depois: 'Painel em 192.168.10.11:8006.', foco: { no: 'brabinho', rotulo: 'Proxmox · ext4' } },
        { titulo: 'Repositório e atualização', onde: ['Proxmox', 'brabinho', 'Updates', 'Repositories'], itens: ['Desativar o repositório enterprise (pago)', 'Ativar o no-subscription', 'Atualizar'], porque: 'Sem assinatura, o enterprise dá erro de atualização.', conferir: { comando: 'apt update && apt full-upgrade', resultado: 'Atualização sem erro 401' }, antes: 'Erros de repositório.', depois: 'Proxmox atualizado.', foco: { no: 'brabinho', rotulo: 'no-subscription' } },
        { titulo: 'Criar as máquinas', onde: ['Proxmox', 'Create VM / Create CT'], tabela: { colunas: ['Nome', 'Tipo', 'Ordem'], linhas: [['rede', 'LXC', '1'], ['casa', 'VM', '2'], ['apps', 'LXC', '3'], ['monitor', 'LXC', '4'], ['mon', 'VM', 'sob demanda']] }, porque: 'Sistemas inteiros viram VM; o resto, LXC, que gasta menos.', conferir: { comando: 'pct list && qm list', resultado: 'Os 3 LXCs e as 2 VMs listados' }, erro: 'Rodar um script comunitário sem ler antes.', antes: 'Proxmox vazio.', depois: 'Cada serviço na sua máquina.', foco: { no: 'vmbr0', rotulo: 'VM ou LXC?' } },
        { titulo: 'Proteger a conta root', onde: ['Proxmox', 'Datacenter', 'Permissions', 'Two Factor'], itens: ['Ativar a autenticação em dois fatores'], porque: 'Quem entra no root controla todas as máquinas.', conferir: { resultado: 'O login pede o segundo fator.' }, antes: 'Só senha.', depois: 'Senha + segundo fator.', foco: { no: 'brabinho', rotulo: '2FA no root' } },
      ],
    },
  },
  // 2 ─────────────────────────────────────────────────────────────
  {
    id: 'servidores/vmbr0', trilha: 'servidores', n: 2, titulo: 'A ponte vmbr0: VLANs dentro do Proxmox', curto: 'Ponte vmbr0', sub: 'VLAN aware e etiquetas', kanji: '橋渡', nivel: 'Intermediário', minutos: 12,
    resumo: [
      'O brabinho tem **um cabo só**: porta azul **musubi1 · 3 → michi1 · 3**, com a **VLAN 10 sem etiqueta** e as **VLANs 20 e 50 com etiqueta**.',
      'No Proxmox, a placa física vira a ponte **vmbr0**, um switch virtual onde as VMs e os LXCs se ligam. Com **VLAN aware** ligado, cada placa virtual escolhe a sua VLAN pela etiqueta (tag).',
      'Sem tag, a placa fica na VLAN 10 (servidores). A segunda placa do **Home Assistant** usa a **tag 20** (IoT, onde está o hub M6). A placa de laboratório do **OPNsense** usa a **tag 50**, que só os michi conhecem.',
    ],
    acoes: ['Clique no michi1 para ver a porta 3', 'Troque a etiqueta abaixo e veja em que rede a placa cai'],
    ligacoes: [
      { titulo: 'michi1 · porta 3', texto: 'VLAN 10 sem etiqueta; 20 e 50 com etiqueta.', host: 'michi1' },
      { titulo: 'VM casa', texto: 'net0 sem tag (VLAN 10) e net1 com tag 20 (IoT).', host: 'casa' },
    ],
    exemplo: { titulo: '/etc/network/interfaces (trecho)', codigo: 'auto vmbr0\niface vmbr0 inet static\n    address 192.168.10.11/24\n    gateway 192.168.10.1\n    bridge-ports <placa física>\n    bridge-stp off\n    bridge-fd 0\n    bridge-vlan-aware yes\n    bridge-vids 2-4094', nota: 'O nome da placa física aparece na instalação; bridge-vids é o padrão do Proxmox.' },
    especificacoes: [['Ponte', 'vmbr0, VLAN aware'], ['Sem etiqueta', 'VLAN 10 · servidores'], ['Tag 20', 'IoT · segunda placa do Home Assistant'], ['Tag 50', 'laboratório · OPNsense'], ['Porta do switch', 'michi1 · 3 (via musubi1 · 3)']],
    chamada: { titulo: 'A VLAN 50 não sai do rack', texto: 'O seki e o hashi não conhecem a VLAN 50: o laboratório vive só nos michi e no OPNsense.' },
    experimente: {
      titulo: 'Em que rede cai a placa?', rotulo: 'Tag da placa virtual → VLAN', de: { texto: 'placa da VM', cor: 'amber' }, para: { texto: 'michi1 · 3', cor: 'indigo' },
      opcoes: [
        { nome: 'SEM TAG', destaque: 'indigo', monitor: 'qm config', linhas: [{ ok: true, texto: 'VLAN 10 · recebe 192.168.10.x' }, { ok: null, texto: 'É a rede dos servidores, sem etiqueta na porta.' }] },
        { nome: 'TAG 20', destaque: 'matcha', monitor: 'qm config', linhas: [{ ok: true, texto: 'VLAN 20 · IoT' }, { ok: null, texto: 'O Home Assistant enxerga o hub M6 sem passar pelo firewall.' }] },
        { nome: 'TAG 30', destaque: 'hanko', monitor: 'qm config', corta: 'casa', linhas: [{ ok: false, texto: 'A porta 3 do michi1 não leva a VLAN 30' }, { ok: null, texto: 'Simulação: a placa fica sem rede. Só 10, 20 e 50 chegam ao brabinho.' }] },
      ],
      comando: 'qm config <id da VM casa> | grep net',
    },
    quiz: { pergunta: 'O que faz a placa virtual do Home Assistant entrar na VLAN 20?', opcoes: ['Uma segunda ponte física', 'A tag 20 na placa, com a vmbr0 VLAN aware', 'Um IP 192.168.20.x digitado no Proxmox'], certa: 1, explicacao: 'Com a vmbr0 VLAN aware, a etiqueta da placa virtual decide a VLAN; o IP vem do DHCP daquela VLAN.' },
    conceitos: ['vmbr0: switch virtual', 'VLAN aware', 'Tag por placa virtual'], fixado: 'Você sabe levar cada VM para a VLAN certa por um cabo só.',
    cena: { nos: [n('michi1', 'switch', 350, 85, 'michi1 · porta 3', ['10 sem etiqueta', '20 e 50 com etiqueta'], 'indigo', 'esq'), n('brabinho', 'servidor', 350, 215, 'brabinho · vmbr0', ['192.168.10.11', 'VLAN aware'], 'indigo', 'dir'), n('rede', 'servidor', 140, 345, 'LXC rede', ['sem tag', 'VLAN 10'], 'matcha', 'baixo'), n('casa', 'servidor', 350, 372, 'VM casa', ['net0 sem tag', 'net1 tag 20'], 'amber', 'baixo'), n('mon', 'servidor', 560, 345, 'VM mon (OPNsense)', ['tag 50', '192.168.50.1'], 'hanko', 'baixo')], ligas: [{ de: 'michi1', para: 'brabinho', cor: 'indigo', tronco: true }, { de: 'brabinho', para: 'rede', cor: 'matcha', tag: 'VLAN 10' }, { de: 'brabinho', para: 'casa', cor: 'amber', tag: '10 + 20' }, { de: 'brabinho', para: 'mon', cor: 'hanko', tag: 'VLAN 50' }], rotuloTronco: '10 · 20 · 50', marcas: ['UM CABO SÓ', 'PONTE: VMBR0', 'VLAN AWARE: SIM'] },
    decisao: {
      escolhido: 'Uma ponte vmbr0 com VLAN aware ligado; cada placa virtual escolhe a VLAN pela tag',
      data: '04/11/2026', adr: 'Manual · Proxmox VE',
      restricoes: [{ icone: 'cable', texto: 'Um cabo do brabinho ao michi1' }, { icone: 'lan', texto: 'Três VLANs: 10, 20 e 50' }, { icone: 'settings_ethernet', texto: 'michi1 sem porta sobrando' }],
      nota: 'O laboratório (VLAN 50) entrou em 04/11/2026 sem compra: as VLANs passam por etiqueta na porta que o EQ14 já usa.',
      criterios: ['Cabos e portas', 'Nova VLAN', 'Configuração'],
      opcoes: [
        { rotulo: 'Escolhida', nome: 'vmbr0 VLAN aware + tag por placa', escolhida: true, valores: [['1 cabo', 'ok'], ['só a tag na placa', 'ok'], ['uma ponte só', 'ok']] },
        { rotulo: 'A', nome: 'Uma ponte por VLAN (vmbr10, vmbr20…)', valores: [['1 cabo', 'ok'], ['nova ponte no host', 'meio'], ['várias pontes', 'meio']], descartada: 'Funciona, mas cada VLAN nova exige mexer na rede do host.' },
        { rotulo: 'B', nome: 'Segunda placa do EQ14 num cabo próprio', valores: [['2 cabos', 'nao'], ['—', 'meio'], ['—', 'meio']], descartada: 'Ocuparia mais uma porta do michi1, que tem as portas contadas.' },
      ],
      ganhos: ['Um cabo só para três redes', 'VLAN nova = uma tag na placa'],
      custos: ['A porta do michi1 precisa levar exatamente as VLANs certas'],
      reavaliar: ['Se o brabinho precisar de mais de 2,5 Gb/s'],
      fonte: 'Manual (brabinho, Proxmox VE) e Guia · Perguntas (04/11/2026)', secaoGuia: '16',
    },
    pratica: {
      passos: [
        { titulo: 'Ligar o VLAN aware', onde: ['Proxmox', 'brabinho', 'System', 'Network', 'vmbr0'], itens: ['Marcar "VLAN aware"', 'Apply Configuration'], porque: 'Sem isso a ponte ignora as etiquetas e tudo cai na VLAN 10.', conferir: { comando: 'grep vlan /etc/network/interfaces', resultado: 'bridge-vlan-aware yes' }, antes: 'Ponte sem VLAN.', depois: 'Ponte que entende etiquetas.', foco: { no: 'brabinho', rotulo: 'VLAN aware' } },
        { titulo: 'Porta 3 do michi1', onde: ['Página de configuração do michi1', '802.1Q VLAN'], tabela: { colunas: ['VLAN', 'Porta 3'], linhas: [['10', 'sem etiqueta (PVID 10)'], ['20', 'com etiqueta'], ['50', 'com etiqueta']] }, porque: 'A ponte só recebe as VLANs que o switch manda.', conferir: { resultado: 'A porta 3 aparece em 10 (untagged), 20 e 50 (tagged).' }, antes: 'Só a VLAN 10 chega.', depois: '10, 20 e 50 chegam ao brabinho.', foco: { no: 'michi1', rotulo: 'Porta 3' } },
        { titulo: 'Placas do Home Assistant', onde: ['Proxmox', 'VM casa', 'Hardware', 'Network Device'], tabela: { colunas: ['Placa', 'Ponte', 'Tag'], linhas: [['net0', 'vmbr0', '— (VLAN 10)'], ['net1', 'vmbr0', '20']], destaque: 1 }, porque: 'Na VLAN 20 o Home Assistant fala direto com o hub M6.', conferir: { comando: 'qm config <id> | grep net', resultado: 'net1: virtio=…,bridge=vmbr0,tag=20' }, antes: 'HA só na VLAN 10.', depois: 'HA nas VLANs 10 e 20.', foco: { no: 'casa', rotulo: 'net1 · tag 20' } },
        { titulo: 'Placa do laboratório', onde: ['Proxmox', 'VM mon', 'Hardware', 'Network Device'], itens: ['Placa de laboratório com tag 50', 'OPNsense em 192.168.50.1 nessa placa'], porque: 'O laboratório fica atrás do OPNsense, longe da casa.', conferir: { resultado: 'Uma VM de teste na tag 50 recebe 192.168.50.x.' }, antes: 'Sem laboratório.', depois: 'VLAN 50 atrás do OPNsense.', foco: { no: 'mon', rotulo: 'tag 50' } },
      ],
    },
  },
  // 3 ─────────────────────────────────────────────────────────────
  {
    id: 'servidores/truenas', trilha: 'servidores', n: 3, titulo: 'TrueNAS: conjuntos, datasets e pastas na rede', curto: 'TrueNAS', sub: 'Pools, espelho e datasets', kanji: '蔵', nivel: 'Intermediário', minutos: 14,
    resumo: [
      'O kura roda o **TrueNAS Community Edition** (antigo SCALE), baseado no **ZFS**: um sistema de arquivos que confere cada bloco gravado, faz espelho entre discos e tira snapshots instantâneos.',
      'Os dados ficam em dois **conjuntos (pools)**: **dados**, com 2 SSDs de 2 TB em espelho (~1,8 TB úteis), e **midia**, com 1 SSD sozinho. Use até **80%** de cada um.',
      'Dentro de cada conjunto ficam os **datasets** (pastas com regras próprias), por tipo e por pessoa, compartilhados por **SMB** para Windows, Mac e TV. A Time Machine tem compartilhamento próprio, com cota.',
    ],
    acoes: ['Clique no kura e nos conjuntos', 'Escolha um problema abaixo e veja o que acontece'],
    ligacoes: [
      { titulo: 'kura · 192.168.10.10', texto: 'TrueNAS na eMMC de 64 GB; versão 24.10 ou mais nova.', host: 'kura' },
    ],
    exemplo: { titulo: 'zpool status dados', codigo: '  pool: dados\n state: ONLINE\nconfig:\n\tNAME        STATE\n\tdados       ONLINE\n\t  mirror-0  ONLINE\n\t    nvme0n1 ONLINE\n\t    nvme1n1 ONLINE', nota: 'Formato da saída do ZFS; os nomes dos SSDs dependem dos encaixes usados.' },
    especificacoes: [['Conjunto dados', '2 × 2 TB em espelho · ~1,8 TB úteis'], ['Conjunto midia', '1 × 2 TB sozinho'], ['Limite de uso', '80% (~1,45 TB)'], ['Sistema', 'eMMC de 64 GB (ou SSD no slot 4)'], ['Pastas', 'SMB por pessoa e por tipo'], ['Cotas', '300 GB backups de PCs · 200 GB downloads']],
    chamada: { titulo: 'Nunca a versão 24.04', texto: 'Os apps em Docker (Scrutiny, Bazarr, AdGuard reserva) exigem o TrueNAS 24.10 ou mais novo.' },
    experimente: {
      titulo: 'Um SSD falhou', rotulo: 'Conjunto → o que acontece', de: { texto: 'SSD', cor: 'hanko' }, para: { texto: 'kura', cor: 'indigo' },
      opcoes: [
        { nome: 'NO ESPELHO', destaque: 'matcha', monitor: 'zpool status', linhas: [{ ok: true, texto: 'dados: DEGRADED, mas tudo continua acessível' }, { ok: null, texto: 'Troque o SSD e use "Replace": o espelho se reconstrói.' }] },
        { nome: 'NO MIDIA', destaque: 'hanko', monitor: 'zpool status', corta: 'midia', linhas: [{ ok: false, texto: 'midia: filmes, séries e a cópia noturna se perdem' }, { ok: null, texto: 'Fotos e documentos seguem no espelho; o catálogo é baixado de novo.' }] },
        { nome: 'ACIMA DE 80%', destaque: 'indigo', monitor: 'espaço livre', linhas: [{ ok: false, texto: 'dados passou de ~1,45 TB' }, { ok: null, texto: 'Hora dos SSDs de 4 TB, trocados um por vez, sem apagar nada.' }] },
      ],
      comando: 'zpool status dados',
    },
    quiz: { pergunta: 'Onde ficam as fotos e os documentos da família?', opcoes: ['No conjunto midia', 'No conjunto dados, em espelho', 'Na eMMC do sistema'], certa: 1, explicacao: 'O conjunto dados tem 2 SSDs iguais: se um falhar, o outro segura. O midia é um SSD sozinho.' },
    conceitos: ['Pool: conjunto de discos', 'Dataset: pasta com regras', 'SMB: pasta na rede'], fixado: 'Você sabe como os dados se organizam no kura e o que acontece se um SSD falhar.',
    cena: { nos: [n('kura', 'servidor', 350, 85, 'kura · TrueNAS', ['192.168.10.10', 'sistema na eMMC'], 'indigo', 'esq'), n('dados', 'patch', 350, 215, 'conjunto "dados"', ['2 × 2 TB espelho', 'fotos · documentos'], 'matcha', 'dir'), n('pessoas', 'servidor', 140, 345, 'datasets', ['por pessoa e tipo', 'SMB'], 'matcha', 'baixo'), n('tm', 'servidor', 350, 372, 'Time Machine', ['compartilhamento', 'com cota'], 'grafite', 'baixo'), n('midia', 'switch', 560, 345, 'conjunto "midia"', ['1 × 2 TB', 'filmes + cópia noturna'], 'amber', 'baixo')], ligas: [{ de: 'kura', para: 'dados', cor: 'indigo', tronco: true }, { de: 'dados', para: 'pessoas', cor: 'matcha', tag: 'SMB' }, { de: 'dados', para: 'tm', cor: 'grafite', tag: 'cota' }, { de: 'dados', para: 'midia', cor: 'amber', tag: 'noturna' }], rotuloTronco: 'ZFS', marcas: ['NAS: KURA', 'USO MÁXIMO: 80%', 'TRUENAS ≥ 24.10'] },
    decisao: {
      escolhido: 'TrueNAS Community Edition no kura, com ZFS: espelho de dados e um conjunto de mídia',
      data: '31/10/2026', adr: 'Guia · seção 21',
      restricoes: [{ icone: 'storage', texto: 'Sem backup fora do kura' }, { icone: 'memory', texto: '16 GB soldados' }, { icone: 'apps', texto: 'Apps de mídia no próprio NAS' }],
      nota: 'Na auditoria de 31/10/2026, o "TrueNAS ou OpenMediaVault" das seções 2 e 12 foi corrigido para TrueNAS, já decidido.',
      criterios: ['ZFS (espelho, conferência, snapshots)', 'Apps em contêiner', 'Pastas na rede e Time Machine'],
      opcoes: [
        { rotulo: 'Escolhida', nome: 'TrueNAS Community Edition', escolhida: true, valores: [['nativo', 'ok'], ['sim (24.10+)', 'ok'], ['sim', 'ok']] },
        { rotulo: 'A', nome: 'OpenMediaVault', valores: [['por complemento', 'meio'], ['sim', 'ok'], ['sim', 'ok']], descartada: 'Também serve, mas o ZFS, base do backup do projeto, não é o centro dele.' },
        { rotulo: 'B', nome: 'CasaOS ou Umbrel', valores: [['não', 'nao'], ['sim', 'ok'], ['parcial', 'meio']], descartada: 'Repetiriam ou substituiriam o TrueNAS, o Dockge e o Homepage.' },
      ],
      ganhos: ['Snapshots e espelho no próprio sistema de arquivos', 'Arquivo apagado volta pelas "Versões anteriores" do Windows'],
      custos: ['O ZFS usa a memória livre como cache (normal)', 'Teste da instalação na eMMC antes de copiar dados'],
      reavaliar: ['Se o TrueNAS não instalar na eMMC: sistema num SSD no slot 4'],
      fonte: 'Manual (kura e TrueNAS) e Guia · seções 21 e 22', secaoGuia: '10',
    },
    pratica: {
      passos: [
        { titulo: 'Instalar na eMMC', onde: ['Pendrive', 'kura'], itens: ['TrueNAS 24.10 ou mais novo', 'IP 192.168.10.10, gateway 192.168.10.1, nome kura'], porque: 'Há relato de o 25.04 não instalar na eMMC do ME mini: teste antes de copiar dados.', conferir: { resultado: 'Painel abrindo em 192.168.10.10.' }, erro: 'Usar a 24.04, que tem outro sistema de apps.', antes: 'ME mini vazio.', depois: 'TrueNAS no ar.', foco: { no: 'kura', rotulo: 'eMMC de 64 GB' } },
        { titulo: 'Criar os conjuntos', onde: ['TrueNAS', 'Storage', 'Create Pool'], tabela: { colunas: ['Conjunto', 'SSDs', 'Layout'], linhas: [['dados', '2 × 2 TB', 'Mirror'], ['midia', '1 × 2 TB', 'Stripe (sozinho)']], destaque: 0 }, porque: 'O que importa vai para o espelho; o que pode ser baixado de novo vai para o midia.', conferir: { comando: 'zpool status dados', resultado: 'mirror-0 ONLINE' }, antes: 'SSDs soltos.', depois: 'Dois conjuntos.', foco: { no: 'dados', rotulo: 'Mirror' } },
        { titulo: 'Datasets, usuários e SMB', onde: ['TrueNAS', 'Datasets', 'Shares', 'SMB'], itens: ['Datasets por tipo e por pessoa', 'Usuários da família', 'Cota de 300 GB para backups de PCs e 200 GB para downloads'], porque: 'Cada pasta com o seu dono e o seu limite.', conferir: { titulo: 'No Windows', comando: '\\\\kura.lan.exemplo.com.br', resultado: 'As pastas da pessoa aparecem.' }, antes: 'Um disco grande.', depois: 'Pastas organizadas na rede.', foco: { no: 'pessoas', rotulo: 'SMB' } },
        { titulo: 'Time Machine com cota', onde: ['TrueNAS', 'Shares', 'SMB', 'Time Machine'], porque: 'Sem cota, a Time Machine ocupa todo o espaço livre.', conferir: { titulo: 'No Mac', resultado: 'O kura aparece como disco de backup.' }, antes: '—', depois: 'Mac com backup no kura.', foco: { no: 'tm', rotulo: 'cota' } },
      ],
    },
  },
  // 4 ─────────────────────────────────────────────────────────────
  {
    id: 'servidores/snapshots', trilha: 'servidores', n: 4, titulo: 'Snapshots e a cópia noturna: as camadas do backup', curto: 'Snapshots e replicação', sub: 'Espelho não é backup', kanji: '写し', nivel: 'Intermediário', minutos: 14,
    resumo: [
      'O **espelho não é backup**: ele copia na hora também o que for apagado ou corrompido. Por isso entram mais camadas, todas dentro de casa (decisão de 31/10/2026).',
      '**Snapshots** do TrueNAS de hora em hora (guarda 24 h) e por dia (guarda 30 dias): são somente leitura e trazem de volta arquivo apagado ou estragado por vírus.',
      '**Replicação noturna** do conjunto dados para o midia (~1 TB: fotos, documentos, configurações e backups das VMs), levando os snapshots junto. E o **backup do Proxmox**, toda noite, das máquinas do brabinho para o kura.',
    ],
    acoes: ['Clique em cada camada', 'Escolha um desastre abaixo e veja qual camada salva'],
    ligacoes: [
      { titulo: 'kura', texto: 'Snapshots (hora e dia) e replicação de dados para midia.', host: 'kura' },
      { titulo: 'brabinho', texto: 'Backup das VMs e LXCs para o kura às 01h00: 7 diários e 4 semanais.', host: 'brabinho' },
    ],
    exemplo: { titulo: 'As camadas', codigo: 'espelho        na hora        2 SSDs iguais\nsnapshots      hora / dia     24 h e 30 dias\ncópia noturna  toda noite     dados → midia\nVMs e LXCs     01h00          brabinho → kura\nsegunda cópia  03h00 (fase 4) brabinho → ronin (PBS)', nota: 'Filmes, séries e roms ficam fora do backup: podem ser baixados de novo.' },
    especificacoes: [['Snapshots', 'a cada hora (24 h) e por dia (30 dias)'], ['Replicação', 'dados → midia, toda noite'], ['Proxmox', '01h00 para o kura · 7 diários e 4 semanais'], ['Teste', 'restaurar a cada 3 meses'], ['Aviso', 'cada tarefa avisa o Uptime Kuma ao terminar']],
    chamada: { titulo: 'O risco aceito', texto: 'Tudo fica no kura: raio, defeito elétrico, furto ou incêndio levam o original e as cópias juntos. O ishigaki e o NUT reduzem o risco elétrico.' },
    experimente: {
      titulo: 'Qual camada salva?', rotulo: 'Desastre → camada que resolve', de: { texto: 'problema', cor: 'hanko' }, para: { texto: 'kura', cor: 'matcha' },
      opcoes: [
        { nome: 'ARQUIVO APAGADO', destaque: 'matcha', monitor: 'Versões anteriores', linhas: [{ ok: true, texto: 'Snapshot da hora anterior' }, { ok: null, texto: 'No Windows: botão direito na pasta → Versões anteriores.' }] },
        { nome: 'RANSOMWARE', destaque: 'indigo', monitor: 'Versões anteriores', linhas: [{ ok: true, texto: 'Snapshots são somente leitura: o vírus não os altera' }, { ok: null, texto: 'Restaure a pasta de antes da criptografia.' }] },
        { nome: 'RAIO NO KURA', destaque: 'hanko', monitor: 'kura', corta: 'kura', linhas: [{ ok: false, texto: 'Nenhuma camada: as cópias estão no mesmo aparelho' }, { ok: null, texto: 'Risco aceito em 31/10/2026; só as VMs têm a segunda cópia no ronin (fase 4).' }] },
      ],
      comando: 'zfs list -t snapshot dados',
    },
    quiz: { pergunta: 'Por que o espelho sozinho não é backup?', opcoes: ['Porque é lento', 'Porque copia na hora também o que foi apagado ou corrompido', 'Porque usa só um SSD'], certa: 1, explicacao: 'O espelho protege contra a falha de um SSD, não contra erro humano ou vírus: isso é com os snapshots.' },
    conceitos: ['Espelho ≠ backup', 'Snapshot somente leitura', 'Replicação noturna'], fixado: 'Você sabe qual camada traz de volta cada tipo de perda.',
    cena: { nos: [n('kura', 'servidor', 350, 85, 'kura · TrueNAS', ['192.168.10.10'], 'indigo', 'esq'), n('dados', 'patch', 350, 215, 'dados (espelho)', ['2 × 2 TB', 'cópia na hora'], 'matcha', 'dir'), n('snap', 'switch', 140, 345, 'snapshots', ['24 h · 30 dias', 'somente leitura'], 'matcha', 'baixo'), n('brabinho', 'servidor', 350, 372, 'brabinho', ['backup 01h00', '7 diários · 4 semanais'], 'grafite', 'baixo'), n('midia', 'switch', 560, 345, 'midia', ['cópia noturna', '~1 TB'], 'amber', 'baixo')], ligas: [{ de: 'kura', para: 'dados', cor: 'indigo', tronco: true }, { de: 'dados', para: 'snap', cor: 'matcha', tag: 'hora e dia' }, { de: 'brabinho', para: 'dados', cor: 'grafite', tag: 'VMs · 01h00' }, { de: 'dados', para: 'midia', cor: 'amber', tag: 'toda noite' }], rotuloTronco: 'CAMADAS', marcas: ['BACKUP: SÓ LOCAL', 'TESTE: A CADA 3 MESES', 'ESPELHO ≠ BACKUP'] },
    decisao: {
      escolhido: 'Backup só local: espelho, snapshots e cópia noturna no SSD de mídia, sem HD externo nem nuvem',
      data: '31/10/2026', adr: 'Guia · Perguntas',
      restricoes: [{ icone: 'savings', texto: 'Sem comprar nada além dos SSDs' }, { icone: 'storage', texto: 'Três SSDs no kura' }, { icone: 'shield', texto: 'Proteger contra vírus e erro' }],
      nota: 'Pergunta de 31/10/2026: "Vamos ter HD externo ou nuvem?" Não. Saíram o HD externo, o Backblaze B2 e o Backrest; a compra do item 6 ficou ~R$ 700 mais barata.',
      criterios: ['Erro e vírus', 'Falha do espelho inteiro', 'Raio, furto, incêndio', 'Custo'],
      opcoes: [
        { rotulo: 'Escolhida', nome: 'Só local, em camadas', escolhida: true, valores: [['snapshots', 'ok'], ['cópia no SSD de mídia', 'ok'], ['não cobre', 'nao'], ['nenhum extra', 'ok']] },
        { rotulo: 'A', nome: 'HD externo', valores: [['sim', 'ok'], ['sim', 'ok'], ['só se ficar fora de casa', 'meio'], ['compra extra', 'nao']], descartada: 'Retirado em 31/10/2026 para economizar.' },
        { rotulo: 'B', nome: 'Nuvem (Backblaze B2)', valores: [['sim', 'ok'], ['sim', 'ok'], ['sim', 'ok'], ['mensalidade', 'nao']], descartada: 'Retirado em 31/10/2026; o risco de perder o kura inteiro foi aceito.' },
      ],
      ganhos: ['Nada de mensalidade nem aparelho extra', 'Arquivo apagado volta em minutos'],
      custos: ['Raio, furto ou incêndio levam tudo junto'],
      reavaliar: ['Se as fotos da família não puderem correr esse risco'],
      fonte: 'Manual (Backup) e Guia · Perguntas (31/10/2026)', secaoGuia: '10',
    },
    pratica: {
      passos: [
        { titulo: 'Tarefas de snapshot', onde: ['TrueNAS', 'Data Protection', 'Periodic Snapshot Tasks'], tabela: { colunas: ['Frequência', 'Guarda'], linhas: [['A cada hora', '24 horas'], ['Por dia', '30 dias']] }, porque: 'Volta à hora anterior no dia, ou ao dia anterior no mês.', conferir: { comando: 'zfs list -t snapshot dados', resultado: 'snapshots com data e hora' }, antes: 'Sem pontos de volta.', depois: 'Um ponto por hora e por dia.', foco: { no: 'snap', rotulo: 'hora e dia' } },
        { titulo: 'Replicação noturna', onde: ['TrueNAS', 'Data Protection', 'Replication Tasks'], itens: ['Origem: dados · destino: midia (local)', 'Toda noite, levando os snapshots junto'], porque: 'Se o espelho inteiro falhar, a cópia está no terceiro SSD.', conferir: { comando: 'zfs list -t snapshot midia', resultado: 'os mesmos snapshots no midia' }, antes: 'Tudo só no espelho.', depois: 'Cópia no SSD de mídia.', foco: { no: 'midia', rotulo: 'toda noite' } },
        { titulo: 'Backup das máquinas do brabinho', onde: ['Proxmox', 'Datacenter', 'Backup'], itens: ['Destino: o kura (NFS ou SMB)', 'Todas as máquinas, às 01h00', 'Guardar 7 diários e 4 semanais'], porque: 'Uma VM ou LXC volta inteira do backup.', conferir: { resultado: 'Tarefa concluída e aviso no Uptime Kuma.' }, antes: 'Máquinas sem cópia.', depois: 'Cópia noturna no kura.', foco: { no: 'brabinho', rotulo: '01h00' } },
        { titulo: 'Teste de restauração', onde: ['Windows', 'Proxmox'], itens: ['A cada 3 meses: restaurar um arquivo da cópia no SSD de mídia', 'E uma VM pequena numa máquina de teste'], porque: 'Backup que nunca foi restaurado não está provado.', conferir: { resultado: 'O arquivo abre e a VM sobe.' }, antes: 'Sem prova.', depois: 'Backup provado.', foco: { no: 'kura', rotulo: 'a cada 3 meses' } },
      ],
    },
  },
  // 5 ─────────────────────────────────────────────────────────────
  {
    id: 'servidores/docker', trilha: 'servidores', n: 5, titulo: 'Docker e Dockge no LXC apps', curto: 'Docker e Dockge', sub: 'Pilhas compose no Git', kanji: '箱', nivel: 'Intermediário', minutos: 12,
    resumo: [
      'O LXC **apps** do brabinho (192.168.10.22) roda o **Docker**. Cada aplicativo é uma **pilha** descrita num arquivo **compose.yml**, guardado no **Git**.',
      'O **Dockge** é o painel das pilhas: cria, atualiza e mostra os registros (admin.lan.exemplo.com.br). O **Diun** avisa quando sai versão nova de uma imagem, sem atualizar sozinho.',
      'Todo serviço novo segue o mesmo caminho (Guia, seção 11): **compose no Git → pilha no Dockge → nome no Caddy e no AdGuard → cartão no Homepage e no Uptime Kuma**.',
    ],
    acoes: ['Clique em cada contêiner', 'Escolha um jeito de atualizar abaixo'],
    ligacoes: [
      { titulo: 'LXC apps', texto: 'Caddy, Homepage, Dockge, Vaultwarden, Open WebUI, LiteLLM, SearXNG, n8n, Uptime Kuma e os apps leves.', host: 'brabinho' },
    ],
    exemplo: { titulo: 'O caminho de um serviço novo', codigo: '1. compose.yml no repositório "homelab" (Git)\n2. pilha no Dockge (LXC apps)\n3. nome no Caddy e no AdGuard\n4. cartão no Homepage\n5. monitor no Uptime Kuma', nota: 'Senhas e tokens ficam no .env e no Vaultwarden, nunca no Git.' },
    especificacoes: [['Onde', 'LXC apps · 192.168.10.22'], ['Painel', 'Dockge · admin.lan.exemplo.com.br'], ['Avisos de versão', 'Diun, 1 vez por dia às 09h00'], ['Atualização', 'na janela mensal, um por vez'], ['Serviços novos (31/10)', '~1,4 GB no LXC apps']],
    chamada: { titulo: 'Os apps do kura são outro caminho', texto: 'Immich, Jellyfin, Scrutiny e Bazarr rodam como apps do TrueNAS; o Diun só vê o LXC apps, e o kura usa o aviso do próprio TrueNAS.' },
    experimente: {
      titulo: 'Saiu versão nova', rotulo: 'Jeito de atualizar → resultado', de: { texto: 'Diun', cor: 'amber' }, para: { texto: 'Dockge', cor: 'indigo' },
      opcoes: [
        { nome: 'UM POR VEZ', destaque: 'matcha', monitor: 'Dockge', linhas: [{ ok: true, texto: 'Atualiza, confere, passa para o próximo' }, { ok: null, texto: 'Se algo quebrar, você sabe qual foi.' }] },
        { nome: 'TODOS JUNTOS', destaque: 'hanko', monitor: 'Dockge', corta: 'apps', linhas: [{ ok: false, texto: 'Dois serviços quebram ao mesmo tempo' }, { ok: null, texto: 'Simulação: fica difícil achar a causa.' }] },
        { nome: 'SÓ O AVISO', destaque: 'indigo', monitor: 'Diun', linhas: [{ ok: true, texto: 'O Diun avisa e espera a janela mensal' }, { ok: null, texto: 'Nada atualiza sozinho no meio do dia.' }] },
      ],
      comando: 'docker ps --format "table {{.Names}}\\t{{.Status}}"',
    },
    quiz: { pergunta: 'Onde fica o compose.yml de cada serviço?', opcoes: ['Só no Dockge', 'No Git (repositório homelab)', 'No Homepage'], certa: 1, explicacao: 'O Git guarda a receita de cada serviço; o Dockge executa. Senhas ficam fora do Git.' },
    conceitos: ['Contêiner a partir de imagem', 'compose.yml no Git', 'Atualizar um por vez'], fixado: 'Você sabe o caminho completo para colocar um serviço novo no ar.',
    cena: { nos: [n('brabinho', 'servidor', 350, 85, 'brabinho', ['Proxmox'], 'indigo', 'esq'), n('apps', 'servidor', 350, 215, 'LXC apps · Docker', ['192.168.10.22', 'Dockge'], 'hanko', 'dir'), n('caddy', 'servidor', 140, 345, 'Caddy', ['proxy com HTTPS'], 'indigo', 'baixo'), n('homepage', 'servidor', 350, 372, 'Homepage', ['painel.lan'], 'matcha', 'baixo'), n('vault', 'servidor', 560, 345, 'Vaultwarden', ['cofre de senhas'], 'amber', 'baixo')], ligas: [{ de: 'brabinho', para: 'apps', cor: 'indigo', tronco: true }, { de: 'apps', para: 'caddy', cor: 'indigo', tag: 'pilha' }, { de: 'apps', para: 'homepage', cor: 'matcha', tag: 'pilha' }, { de: 'apps', para: 'vault', cor: 'amber', tag: 'pilha' }], rotuloTronco: 'LXC APPS', marcas: ['PAINEL: DOCKGE', 'RECEITAS: GIT', 'AVISO: DIUN'] },
    decisao: {
      escolhido: 'Docker no LXC apps, com pilhas compose no Git e o Dockge como painel',
      data: '29/10/2026', adr: 'Guia · seção 11',
      restricoes: [{ icone: 'backup', texto: 'Entrar no backup noturno do brabinho' }, { icone: 'code', texto: 'Receita de cada serviço versionada' }, { icone: 'memory', texto: '~14 GB de 16 no brabinho' }],
      nota: 'Pergunta de 29/10/2026: acessar por IP ou por uma plataforma como CasaOS ou Umbrel? Nenhum dos dois: o dia a dia é pelo Homepage e pelos nomes .lan.',
      criterios: ['Backup junto com a máquina', 'Receita no Git', 'Separado do sistema do Proxmox'],
      opcoes: [
        { rotulo: 'Escolhida', nome: 'Docker + Dockge no LXC apps', escolhida: true, valores: [['sim: o LXC inteiro', 'ok'], ['compose.yml', 'ok'], ['sim', 'ok']] },
        { rotulo: 'A', nome: 'CasaOS ou Umbrel', valores: [['depende', 'meio'], ['loja própria', 'meio'], ['sim', 'ok']], descartada: 'Repetiriam ou substituiriam o TrueNAS, o Dockge e o Homepage.' },
        { rotulo: 'B', nome: 'Docker direto no Proxmox', valores: [['não: fica fora das máquinas', 'nao'], ['compose.yml', 'ok'], ['não', 'nao']], descartada: 'Misturaria os apps com o sistema que roda as VMs, fora do backup por máquina.' },
      ],
      ganhos: ['Restaurar o LXC apps traz todos os apps juntos', 'Qualquer serviço pode ser refeito do Git'],
      custos: ['Atualizar exige atenção: um por vez, na janela'],
      reavaliar: ['Se o LXC apps passar a disputar memória com o Home Assistant'],
      fonte: 'Manual (Caddy, Homepage e Dockge) e Guia · seções 11 e 22', secaoGuia: '11',
    },
    pratica: {
      passos: [
        { titulo: 'Docker e Dockge no LXC apps', onde: ['Proxmox', 'LXC apps', 'Console'], itens: ['Instalar o Docker', 'Subir o Dockge'], porque: 'O Dockge é o painel das pilhas.', conferir: { comando: 'docker ps', resultado: 'o contêiner do Dockge em "Up"' }, antes: 'LXC vazio.', depois: 'Dockge no ar.', foco: { no: 'apps', rotulo: 'Docker + Dockge' } },
        { titulo: 'Criar a pilha', onde: ['Dockge', '+ Compose'], itens: ['Colar o compose.yml do Git', 'Variáveis sensíveis no .env (valores do Vaultwarden)'], porque: 'O Git é a receita; o .env guarda os segredos fora dele.', conferir: { resultado: 'Pilha "active" no Dockge.' }, erro: 'Colocar token ou senha no compose que vai para o Git.', antes: 'Serviço só no papel.', depois: 'Serviço rodando.', foco: { no: 'homepage', rotulo: 'compose.yml' } },
        { titulo: 'Nome, painel e monitor', onde: ['Caddy', 'AdGuard', 'Homepage', 'Uptime Kuma'], itens: ['Bloco do serviço no Caddyfile', 'Nome no AdGuard (a regra *.lan já aponta para o Caddy)', 'Cartão no Homepage', 'Monitor no Uptime Kuma'], porque: 'Nada de IP e porta no dia a dia.', conferir: { resultado: 'O serviço abre pelo nome, com cadeado.' }, antes: 'Só pelo IP.', depois: 'Pelo nome .lan.', foco: { no: 'caddy', rotulo: 'nome .lan' } },
        { titulo: 'Atualizar na janela', onde: ['Dockge', 'pilha', 'Update'], itens: ['O Diun avisa às 09h00', 'Na janela mensal, um por vez'], porque: 'Se algo quebrar, você sabe qual foi.', conferir: { resultado: 'Serviço de volta e Uptime Kuma verde.' }, antes: 'Versão antiga.', depois: 'Versão nova, conferida.', foco: { no: 'apps', rotulo: 'um por vez' } },
      ],
    },
  },
  // 6 ─────────────────────────────────────────────────────────────
  {
    id: 'servidores/caddy', trilha: 'servidores', n: 6, titulo: 'Caddy: nomes com HTTPS, sem nada exposto', curto: 'Caddy e HTTPS', sub: 'Proxy reverso e certificado curinga', kanji: '門', nivel: 'Intermediário', minutos: 12,
    resumo: [
      'Você digita **fotos.lan.exemplo.com.br**. O **AdGuard** responde com o IP do **Caddy** (192.168.10.22). O Caddy mostra o certificado e repassa ao **Immich**, no kura.',
      'O certificado é um **curinga** (*.lan.exemplo.com.br), pedido pelo Caddy por **verificação de DNS** na Cloudflare, e renovado sozinho. O token da API fica no .env, nunca no Git.',
      '**Nada fica exposto**: na Cloudflare não há registros dos serviços. Os nomes só existem no AdGuard, dentro de casa ou pelo Tailscale. O curinga evita que os nomes apareçam nos registros públicos de certificados.',
    ],
    acoes: ['Siga o caminho do celular até o Immich', 'Quebre uma peça abaixo e veja o sintoma'],
    ligacoes: [
      { titulo: 'LXC rede · AdGuard', texto: 'Regra que manda *.lan.exemplo.com.br para 192.168.10.22.', host: 'rede' },
      { titulo: 'LXC apps · Caddy', texto: 'Um bloco por serviço no Caddyfile; certificado curinga.', host: 'brabinho' },
      { titulo: 'kura · Immich', texto: 'O destino final de fotos.lan.exemplo.com.br.', host: 'kura' },
    ],
    exemplo: { titulo: 'Caddyfile (trecho)', codigo: '*.lan.exemplo.com.br {\n    tls {\n        dns cloudflare {env.CF_API_TOKEN}\n    }\n\n    @fotos host fotos.lan.exemplo.com.br\n    handle @fotos {\n        reverse_proxy 192.168.10.10:<porta do Immich>\n    }\n}', nota: 'A porta de cada app vem da instalação dele; o token vem do .env.' },
    especificacoes: [['Domínio', 'exemplo.com.br (Registro.br, R$ 40 por ano)'], ['DNS público', 'Cloudflare (gratuito)'], ['Certificado', 'curinga *.lan.exemplo.com.br, verificação de DNS'], ['Proxy', 'Caddy · 192.168.10.22'], ['Exposição', 'nenhuma: nomes só no AdGuard']],
    chamada: { titulo: 'Pelo Tailscale, o IP muda', texto: 'Quem chega pelo Tailscale aparece no Caddy com o IP do LXC rede (192.168.10.21): a regra "só administradores" do admin.lan precisa considerar isso.' },
    experimente: {
      titulo: 'Quebre uma peça', rotulo: 'Peça → o que você vê', de: { texto: 'celular', cor: 'matcha' }, para: { texto: 'Immich', cor: 'indigo' },
      opcoes: [
        { nome: 'TUDO CERTO', destaque: 'matcha', monitor: 'navegador', linhas: [{ ok: true, texto: 'fotos.lan.exemplo.com.br abre com cadeado' }, { ok: null, texto: 'AdGuard → Caddy → Immich.' }] },
        { nome: 'SEM NOME NO CADDY', destaque: 'indigo', monitor: 'navegador', corta: 'kura', linhas: [{ ok: false, texto: 'O nome resolve, mas o Caddy não sabe para onde mandar' }, { ok: null, texto: 'Sintoma do Manual: o serviço só abre pelo IP.' }] },
        { nome: 'TOKEN VENCIDO', destaque: 'hanko', monitor: 'navegador', corta: 'nuvem', linhas: [{ ok: false, texto: 'Aviso de certificado inválido quando vencer' }, { ok: null, texto: 'Conferir o token da Cloudflare e os registros do Caddy.' }] },
      ],
      comando: 'dig +short fotos.lan.exemplo.com.br @192.168.10.21',
    },
    quiz: { pergunta: 'Por que o projeto usa um domínio público, se nada fica exposto?', opcoes: ['Para abrir os serviços na internet', 'Para ter certificado válido sem instalar nada nos aparelhos', 'Porque o home.arpa é pago'], certa: 1, explicacao: 'O home.arpa não recebe certificado público; com o domínio, o Caddy pega um certificado válido pela verificação de DNS.' },
    conceitos: ['Proxy reverso', 'Certificado curinga', 'Verificação por DNS'], fixado: 'Você sabe o caminho de um nome .lan até o serviço, com HTTPS e sem porta aberta.',
    cena: { nos: [n('nuvem', 'nuvem', 350, 85, 'Cloudflare', ['só o desafio do certificado', 'nenhum registro de serviço'], 'grafite', 'esq'), n('apps', 'servidor', 350, 215, 'Caddy · LXC apps', ['192.168.10.22', '*.lan.exemplo.com.br'], 'hanko', 'dir'), n('rede', 'servidor', 140, 345, 'AdGuard · LXC rede', ['192.168.10.21', '*.lan → .22'], 'matcha', 'baixo'), n('kura', 'servidor', 350, 372, 'kura · Immich', ['192.168.10.10'], 'indigo', 'baixo'), n('cel', 'celular', 560, 345, 'Celular', ['VLAN 30', 'fotos.lan…'], 'amber', 'baixo')], ligas: [{ de: 'nuvem', para: 'apps', cor: 'grafite', tronco: true }, { de: 'cel', para: 'rede', cor: 'matcha', tag: '1 · DNS' }, { de: 'apps', para: 'cel', cor: 'amber', tag: '2 · HTTPS' }, { de: 'apps', para: 'kura', cor: 'indigo', tag: '3 · repassa' }], rotuloTronco: 'CERTIFICADO', marcas: ['DOMÍNIO: exemplo.com.br', 'PORTAS ABERTAS: 0', 'CURINGA: *.LAN'] },
    decisao: {
      escolhido: 'Domínio próprio exemplo.com.br, com certificado curinga *.lan pelo Caddy, sem nenhum registro público dos serviços',
      data: '30/10/2026', adr: 'Guia · seção 16 (opção B)',
      restricoes: [{ icone: 'lock', texto: 'HTTPS válido em qualquer app' }, { icone: 'public_off', texto: 'Nada exposto na internet' }, { icone: 'smartphone', texto: 'Sem instalar certificado nos celulares' }],
      nota: 'O home.arpa não recebe certificado público. Alguns apps de Android não aceitam certificado instalado pelo usuário, o que atrapalharia o Bitwarden.',
      criterios: ['Certificado aceito por todos os apps', 'Instalar algo em cada aparelho', 'Custo', 'Depende da internet'],
      opcoes: [
        { rotulo: 'Escolhida', nome: 'Domínio próprio (opção B do Guia)', escolhida: true, valores: [['sim', 'ok'], ['nada', 'ok'], ['R$ 40 por ano', 'meio'], ['só para renovar o certificado', 'meio']] },
        { rotulo: 'A', nome: 'home.arpa com certificado próprio do Caddy', valores: [['não em todos', 'nao'], ['certificado raiz em cada aparelho', 'nao'], ['grátis', 'ok'], ['não', 'ok']], descartada: 'Apps de Android que não aceitam o certificado instalado atrapalhariam o Bitwarden e outros.' },
        { rotulo: 'B', nome: 'IP e porta', valores: [['não', 'nao'], ['decorar endereços', 'nao'], ['grátis', 'ok'], ['não', 'ok']], descartada: 'Só em emergência, quando o AdGuard ou o Caddy param.' },
      ],
      ganhos: ['Cadeado válido em todo app', 'Um nome por serviço, fácil de lembrar'],
      custos: ['Renovar o domínio todo ano (renovação automática ligada)', 'Se o AdGuard parar, os nomes param: use o IP'],
      reavaliar: ['Se o domínio for trocado: só os endereços mudam'],
      fonte: 'Guia · seção 16 e Perguntas (29 e 30/10/2026); Manual (Caddy)', secaoGuia: '16',
    },
    pratica: {
      passos: [
        { titulo: 'Domínio e Cloudflare', onde: ['Registro.br', 'Cloudflare'], itens: ['Registrar exemplo.com.br (renovação automática)', 'Trocar os servidores DNS pelos da Cloudflare', 'Criar um token com permissão só de editar o DNS desse domínio'], porque: 'O Caddy usa o token para provar que o domínio é seu.', conferir: { resultado: 'Domínio ativo na Cloudflare, sem registros de serviços.' }, erro: 'Criar registros públicos para os serviços.', antes: 'Sem domínio.', depois: 'Domínio pronto para o certificado.', foco: { no: 'nuvem', rotulo: 'token só de DNS' } },
        { titulo: 'Caddy com o módulo da Cloudflare', onde: ['Dockge', 'pilha caddy'], itens: ['Imagem do Caddy com o módulo de DNS da Cloudflare', 'Token no .env (CF_API_TOKEN)', 'Certificado curinga *.lan.exemplo.com.br'], porque: 'O curinga cobre todos os serviços e não revela os nomes.', conferir: { comando: 'docker logs caddy 2>&1 | grep -i "certificate obtained"', resultado: 'certificado obtido para *.lan.exemplo.com.br' }, antes: 'Sem HTTPS.', depois: 'Certificado válido.', foco: { no: 'apps', rotulo: 'curinga' } },
        { titulo: 'Regra no AdGuard', onde: ['AdGuard', 'Filters', 'DNS rewrites'], itens: ['*.lan.exemplo.com.br → 192.168.10.22'], porque: 'Todos os nomes de serviço vão para o Caddy.', conferir: { comando: 'dig +short fotos.lan.exemplo.com.br @192.168.10.21', resultado: '192.168.10.22' }, antes: 'Nomes não existem.', depois: 'Nomes apontam para o Caddy.', foco: { no: 'rede', rotulo: '*.lan → .22' } },
        { titulo: 'Um bloco por serviço', onde: ['Caddyfile'], itens: ['fotos → Immich no kura', 'painel → Homepage', 'admin → Dockge (só administradores)'], porque: 'O Caddy decide para onde vai cada nome.', conferir: { titulo: 'No celular', resultado: 'fotos.lan.exemplo.com.br abre com cadeado.' }, antes: 'Só pelo IP.', depois: 'Cada nome no seu serviço.', foco: { no: 'kura', rotulo: 'fotos → Immich' } },
      ],
    },
  },
  // 7 ─────────────────────────────────────────────────────────────
  {
    id: 'servidores/pbs', trilha: 'servidores', n: 7, titulo: 'Proxmox Backup Server no ronin: a cópia fora do kura', curto: 'Backup Server no ronin', sub: 'Segunda cópia, verificada', kanji: '守', nivel: 'Avançado', minutos: 14,
    resumo: [
      'Na fase 4, o ronin ganha uma VM **pbs** com o **Proxmox Backup Server**. Toda noite, às **03h00**, ela recebe uma cópia das VMs e dos LXCs do brabinho, com **deduplicação** e **verificação** aos domingos.',
      'É a **única cópia do projeto fora do kura**: se o NAS perder tudo, as máquinas do brabinho continuam no ronin. O backup para o kura continua, às **01h00**, para os dois não disputarem o disco.',
      'O ronin dorme de dia. Às **02h30** o Home Assistant o acorda pela rede (Wake on LAN); se ele não acordar, o job falha, chega o aviso, e a cópia do kura continua valendo.',
    ],
    acoes: ['Siga a madrugada: 01h00, 02h30, 03h00', 'Escolha um cenário abaixo'],
    ligacoes: [
      { titulo: 'ronin · VM pbs', texto: '2 núcleos, 2 GB, disco de 300 GB, IP 192.168.10.14, ponte br0.', host: 'ronin' },
      { titulo: 'brabinho', texto: 'Dois jobs: kura às 01h00 e pbs às 03h00.', host: 'brabinho' },
    ],
    exemplo: { titulo: 'A madrugada', codigo: '01h00  brabinho → kura      backup noturno\n02h30  Home Assistant      acorda o ronin (Wake on LAN)\n03h00  brabinho → pbs       segunda cópia\n05h30  ronin               volta ao repouso', nota: 'Domingo: verificação dos backups no pbs.' },
    especificacoes: [['VM', 'pbs no ronin (Bazzite + libvirt)'], ['Recursos', '2 núcleos · 2 GB · 300 GB'], ['IP', '192.168.10.14 (ponte br0)'], ['Retenção', '7 diários · 4 semanais · 3 mensais'], ['Verificação', 'aos domingos'], ['Fase', '4']],
    chamada: { titulo: 'Por que a ponte br0', texto: 'A rede padrão do libvirt é NAT, sem IP na VLAN 10. Com a br0, a VM pbs ganha o seu próprio 192.168.10.14.' },
    experimente: {
      titulo: 'Noite de backup', rotulo: 'Cenário → onde está a cópia', de: { texto: 'brabinho', cor: 'indigo' }, para: { texto: 'cópias', cor: 'matcha' },
      opcoes: [
        { nome: 'NOITE NORMAL', destaque: 'matcha', monitor: 'Proxmox · Backup', linhas: [{ ok: true, texto: '01h00 kura · 03h00 pbs' }, { ok: null, texto: 'Duas cópias, em dois aparelhos.' }] },
        { nome: 'RONIN NÃO ACORDOU', destaque: 'indigo', monitor: 'Uptime Kuma', corta: 'ronin', linhas: [{ ok: false, texto: 'Job das 03h00 falha e chega o aviso' }, { ok: true, texto: 'A cópia das 01h00 no kura vale' }] },
        { nome: 'KURA PERDIDO', destaque: 'hanko', monitor: 'Proxmox Backup Server', corta: 'kura', linhas: [{ ok: true, texto: 'As VMs e LXCs do brabinho estão no pbs' }, { ok: null, texto: 'Fotos e arquivos do kura não estão: só as máquinas.' }] },
      ],
      comando: 'proxmox-backup-manager datastore list',
    },
    quiz: { pergunta: 'Por que o backup para o kura continua existindo com o pbs?', opcoes: ['Porque o pbs só guarda fotos', 'Porque o pbs só funciona com o ronin acordado', 'Porque o kura é mais rápido'], certa: 1, explicacao: 'Se o ronin não acordar, o job das 03h00 falha; a cópia das 01h00 no kura garante a noite.' },
    conceitos: ['Deduplicação', 'Verificação de backup', 'Cópia fora do NAS'], fixado: 'Você sabe por que há duas cópias das máquinas e o que cada uma cobre.',
    cena: { nos: [n('brabinho', 'servidor', 350, 85, 'brabinho', ['VMs e LXCs', 'dois jobs'], 'indigo', 'esq'), n('michi1', 'switch', 350, 215, 'michi1 → michi2', ['ponte 2,5 Gb'], 'grafite', 'dir'), n('kura', 'servidor', 140, 345, 'kura', ['01h00', '7 diários · 4 semanais'], 'indigo', 'baixo'), n('casa', 'servidor', 350, 372, 'Home Assistant', ['02h30: Wake on LAN'], 'amber', 'baixo'), n('ronin', 'servidor', 560, 345, 'ronin · VM pbs', ['192.168.10.14', '03h00'], 'hanko', 'baixo')], ligas: [{ de: 'brabinho', para: 'michi1', cor: 'indigo', tronco: true }, { de: 'michi1', para: 'kura', cor: 'indigo', tag: '01h00' }, { de: 'casa', para: 'ronin', cor: 'amber', tag: '02h30' }, { de: 'michi1', para: 'ronin', cor: 'hanko', tag: '03h00' }], rotuloTronco: 'BACKUP', marcas: ['FASE 4', 'CÓPIA FORA DO KURA', 'VERIFICAÇÃO: DOMINGO'] },
    decisao: {
      escolhido: 'Proxmox Backup Server numa VM do ronin, como segunda cópia das máquinas do brabinho',
      data: '31/10/2026', adr: 'Guia · seção 22',
      restricoes: [{ icone: 'storage', texto: 'Nenhuma cópia fora do kura' }, { icone: 'bedtime', texto: 'ronin dorme de dia' }, { icone: 'savings', texto: 'Sem comprar nada' }],
      nota: 'Na auditoria de 31/10/2026, o PBS foi sugerido "em contêiner ou VM, gravando no NAS". Ficou no ronin (32 GB, SSD de 1 TB): fora do kura e acordado toda madrugada.',
      criterios: ['Cópia fora do kura', 'Deduplicação e verificação', 'Depende do ronin acordado'],
      opcoes: [
        { rotulo: 'Escolhida', nome: 'PBS numa VM do ronin', escolhida: true, valores: [['sim', 'ok'], ['sim', 'ok'], ['sim (02h30 acorda)', 'meio']] },
        { rotulo: 'A', nome: 'Só o backup para o kura', valores: [['não', 'nao'], ['não', 'nao'], ['não', 'ok']], descartada: 'Se o kura perder tudo, as máquinas do brabinho vão junto.' },
        { rotulo: 'B', nome: 'PBS gravando no próprio NAS', valores: [['não', 'nao'], ['sim', 'ok'], ['não', 'ok']], descartada: 'Verificado, mas ainda dentro do kura.' },
      ],
      ganhos: ['As máquinas do brabinho sobrevivem à perda do kura', 'Backups menores (só o que mudou) e verificados'],
      custos: ['Só funciona com o ronin acordado', '2 GB do ronin para a VM'],
      reavaliar: ['Se o Wake on LAN do ronin falhar a partir do repouso: desligar em vez de repousar'],
      fonte: 'Guia · seção 22 (o papel do ronin) e Manual (Backup)', secaoGuia: '22',
    },
    pratica: {
      passos: [
        { titulo: 'Ponte br0 no ronin', onde: ['ronin', 'Bazzite', 'nmcli'], itens: ['ujust setup-virtualization', 'Criar a ponte br0 na placa do ronin'], porque: 'Sem a ponte, a VM ficaria na rede NAT do libvirt, sem IP na VLAN 10.', conferir: { comando: 'nmcli connection show', resultado: 'br0 ativa' }, antes: 'VMs só em NAT.', depois: 'VMs com IP da VLAN 10.', foco: { no: 'ronin', rotulo: 'br0' } },
        { titulo: 'Criar a VM pbs', onde: ['ronin', 'virt-manager'], tabela: { colunas: ['Campo', 'Valor'], linhas: [['Núcleos', '2'], ['Memória', '2 GB'], ['Disco', '300 GB'], ['IP', '192.168.10.14'], ['ISO', 'Proxmox Backup Server']] }, porque: 'Pequena: fica ligada até durante o jogo.', conferir: { resultado: 'Painel do PBS em 192.168.10.14:8007.' }, antes: 'Sem segunda cópia.', depois: 'PBS no ar.', foco: { no: 'ronin', rotulo: 'VM pbs' } },
        { titulo: 'Datastore e retenção', onde: ['PBS', 'Datastore', 'Add Datastore'], itens: ['Datastore "brabinho" no disco de 300 GB', 'Retenção: 7 diários, 4 semanais, 3 mensais', 'Verificação aos domingos'], porque: 'Backup verificado é backup que restaura.', conferir: { comando: 'proxmox-backup-manager datastore list', resultado: 'brabinho' }, antes: '—', depois: 'Datastore pronto.', foco: { no: 'ronin', rotulo: 'datastore brabinho' } },
        { titulo: 'Ligar no brabinho', onde: ['Proxmox', 'Datacenter', 'Storage', 'Add', 'Proxmox Backup Server'], itens: ['IP 192.168.10.14 e a impressão digital do certificado', 'Job das 03h00 com todas as VMs e LXCs', 'Mudar o job do kura para 01h00'], porque: 'Dois jobs no mesmo horário disputam o disco.', conferir: { titulo: 'Teste', resultado: 'Restaurar o LXC apps como cópia nova, com outro número, e ver se sobe.' }, antes: 'Uma cópia.', depois: 'Duas cópias, em horários diferentes.', foco: { no: 'brabinho', rotulo: '01h00 e 03h00' } },
      ],
    },
  },
  // 8 ─────────────────────────────────────────────────────────────
  {
    id: 'servidores/ordem', trilha: 'servidores', n: 8, titulo: 'Ordem de ligar e desligar', curto: 'Ordem de ligar', sub: 'Depois da falta de luz', kanji: '順序', nivel: 'Intermediário', minutos: 10,
    resumo: [
      'Na falta de luz, o **NUT** (mestre no kura) desliga em ordem: **ronin e sensei**, depois o **brabinho** (as VMs primeiro) e **por último o kura**, que guarda os dados.',
      'Quando a luz volta, a BIOS de cada aparelho **liga sozinha**. No brabinho, o Proxmox sobe as máquinas na ordem: **1 rede** (DNS), **2 casa** (Home Assistant), **3 apps** (proxy e aplicativos), **4 monitor**.',
      'O DNS vem primeiro porque os outros dependem de nomes. A VM **mon** e as do laboratório **não** sobem sozinhas: são sob demanda.',
    ],
    acoes: ['Clique em cada máquina para ver a ordem', 'Escolha um erro de configuração abaixo'],
    ligacoes: [
      { titulo: 'kura', texto: 'Mestre do NUT: desliga por último.', host: 'kura' },
      { titulo: 'brabinho', texto: '"Start at boot" e a ordem 1 a 4 em cada máquina.', host: 'brabinho' },
    ],
    exemplo: { titulo: 'Subida do brabinho', codigo: 'ordem 1  LXC rede     AdGuard · Omada · Tailscale\nordem 2  VM casa     Home Assistant OS\nordem 3  LXC apps    Caddy · Homepage · apps\nordem 4  LXC monitor Prometheus · Grafana\n—        VM mon      sob demanda (laboratório)', nota: 'Desligar é a ordem inversa: as VMs do brabinho caem antes dele.' },
    especificacoes: [['Desliga primeiro', 'ronin e sensei'], ['Depois', 'brabinho (VMs primeiro)'], ['Por último', 'kura (mestre do NUT)'], ['Volta da luz', 'BIOS: ligar com a energia'], ['Subida no brabinho', 'rede → casa → apps → monitor']],
    chamada: { titulo: 'O IP, não o nome', texto: 'Os clientes do NUT apontam para 192.168.10.10: na hora da falta de luz, o DNS pode já ter caído.' },
    experimente: {
      titulo: 'Depois da falta de luz', rotulo: 'Configuração → o que sobe', de: { texto: 'luz volta', cor: 'amber' }, para: { texto: 'brabinho', cor: 'indigo' },
      opcoes: [
        { nome: 'TUDO CERTO', destaque: 'matcha', monitor: 'Proxmox · Tasks', linhas: [{ ok: true, texto: 'rede → casa → apps → monitor' }, { ok: null, texto: 'Os nomes .lan voltam junto com o Caddy.' }] },
        { nome: 'SEM START AT BOOT', destaque: 'hanko', monitor: 'Proxmox · Tasks', corta: 'apps', linhas: [{ ok: false, texto: 'O LXC apps fica parado' }, { ok: null, texto: 'Sintoma do Manual: nomes .lan fora. Conferir "Start at boot".' }] },
        { nome: 'SEM BIOS', destaque: 'indigo', monitor: 'tela', corta: 'brabinho', linhas: [{ ok: false, texto: 'O brabinho não liga sozinho' }, { ok: null, texto: 'Alguém precisa apertar o botão: ligue "ligar com a energia" na BIOS.' }] },
      ],
      comando: 'grep -E "onboot|startup" /etc/pve/lxc/*.conf /etc/pve/qemu-server/*.conf',
    },
    quiz: { pergunta: 'Por que o LXC rede sobe primeiro no brabinho?', opcoes: ['Porque é o menor', 'Porque tem o DNS, e os outros dependem de nomes', 'Porque tem o Home Assistant'], certa: 1, explicacao: 'Sem o AdGuard, os nomes .lan não resolvem; por isso rede é a ordem 1.' },
    conceitos: ['NUT: desligar em ordem', 'BIOS: ligar com a energia', 'Start at boot e ordem'], fixado: 'Você sabe em que ordem a casa desliga e volta, e por quê.',
    cena: { nos: [n('kura', 'servidor', 350, 85, 'kura · mestre NUT', ['desliga por último'], 'indigo', 'esq'), n('brabinho', 'servidor', 350, 215, 'brabinho', ['VMs primeiro', 'depois ele'], 'indigo', 'dir'), n('rede', 'servidor', 140, 345, 'LXC rede', ['ordem 1 · DNS'], 'matcha', 'baixo'), n('casa', 'servidor', 350, 372, 'VM casa', ['ordem 2'], 'amber', 'baixo'), n('apps', 'servidor', 560, 345, 'LXC apps', ['ordem 3 · Caddy'], 'hanko', 'baixo')], ligas: [{ de: 'kura', para: 'brabinho', cor: 'indigo', tronco: true }, { de: 'brabinho', para: 'rede', cor: 'matcha', tag: '1º' }, { de: 'brabinho', para: 'casa', cor: 'amber', tag: '2º' }, { de: 'brabinho', para: 'apps', cor: 'hanko', tag: '3º' }], rotuloTronco: 'NUT', marcas: ['DESLIGA: RONIN, SENSEI → BRABINHO → KURA', 'LIGA: BIOS', 'SUBIDA: 1 A 4'] },
    decisao: {
      escolhido: 'Desligar ronin e sensei → brabinho → kura; subir no brabinho rede → casa → apps → monitor',
      data: '31/10/2026', adr: 'Manual · NUT e Proxmox VE',
      restricoes: [{ icone: 'dns', texto: 'Os nomes dependem do AdGuard' }, { icone: 'database', texto: 'Os dados e o NUT ficam no kura' }, { icone: 'power', texto: 'Ninguém em casa para apertar botão' }],
      nota: 'Seção 5 do Guia: na falta de luz, o NUT desliga com segurança o brabinho, o sensei, o ronin e o próprio kura; tudo religa sozinho quando a luz volta.',
      criterios: ['Sem perder dados', 'Nomes voltam junto', 'Sem intervenção'],
      opcoes: [
        { rotulo: 'Escolhida', nome: 'Ordem definida + Start at boot', escolhida: true, valores: [['kura por último', 'ok'], ['DNS primeiro', 'ok'], ['BIOS + NUT', 'ok']] },
        { rotulo: 'A', nome: 'Todas sobem juntas, sem ordem', valores: [['—', 'meio'], ['apps podem subir antes do DNS', 'nao'], ['sim', 'ok']], descartada: 'Serviços que dependem de nomes podem subir antes do AdGuard.' },
        { rotulo: 'B', nome: 'Sem NUT: deixar a bateria acabar', valores: [['risco', 'nao'], ['—', 'meio'], ['sim', 'ok']], descartada: 'Tudo desliga de uma vez quando a bateria acaba: risco para os dados.' },
      ],
      ganhos: ['A casa volta sozinha depois da falta de luz', 'O kura grava tudo antes de desligar'],
      custos: ['Configurar a ordem em cada máquina nova'],
      reavaliar: ['Quando entrar uma máquina nova que precise subir sozinha'],
      fonte: 'Manual (NUT, brabinho e Proxmox VE) e Guia · seções 5 e 22', secaoGuia: '5',
    },
    pratica: {
      passos: [
        { titulo: 'Start at boot e ordem', onde: ['Proxmox', 'cada máquina', 'Options', 'Start at boot / Start/Shutdown order'], tabela: { colunas: ['Máquina', 'Start at boot', 'Ordem'], linhas: [['rede', 'sim', '1'], ['casa', 'sim', '2'], ['apps', 'sim', '3'], ['monitor', 'sim', '4'], ['mon e lab', 'não', '—']] }, porque: 'DNS primeiro; laboratório só quando você quiser.', conferir: { comando: 'grep -E "onboot|startup" /etc/pve/lxc/*.conf', resultado: 'onboot: 1 e startup: order=1 a 3 nos LXCs' }, antes: 'Máquinas paradas depois do boot.', depois: 'Sobem sozinhas, em ordem.', foco: { no: 'brabinho', rotulo: 'ordem 1 a 4' } },
        { titulo: 'Cliente do NUT no Proxmox', onde: ['brabinho', 'nut-client', 'upsmon'], itens: ['Apontar para 192.168.10.10', 'Usuário e senha do NUT (Vaultwarden)'], porque: 'O kura avisa e o Proxmox desliga as VMs antes de si mesmo.', conferir: { comando: 'upsc ishigaki@192.168.10.10 ups.status', resultado: 'OL' }, antes: 'O brabinho não sabe da falta de luz.', depois: 'Desliga em ordem.', foco: { no: 'kura', rotulo: 'mestre NUT' } },
        { titulo: 'BIOS: ligar com a energia', onde: ['BIOS do brabinho e do kura'], porque: 'Quando a luz volta, ninguém precisa apertar o botão.', conferir: { resultado: 'Tirando e voltando a energia, o aparelho liga.' }, antes: 'Precisa apertar o botão.', depois: 'Liga sozinho.', foco: { no: 'brabinho', rotulo: 'Power On' } },
        { titulo: 'Testar a volta', onde: ['Depois do teste do ishigaki'], itens: ['Conferir que rede, casa, apps e monitor subiram', 'Abrir um nome .lan'], porque: 'Sintoma comum: uma VM não subiu depois da falta de luz.', conferir: { resultado: 'painel.lan.exemplo.com.br abre e o Uptime Kuma fica verde.' }, antes: 'Sem prova.', depois: 'Volta conferida.', foco: { no: 'apps', rotulo: 'nomes .lan de volta' } },
      ],
    },
  },
];
