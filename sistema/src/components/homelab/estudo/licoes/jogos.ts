// Trilha "Jogos": 5 lições com a decisão (Por que assim) e a configuração (Na prática). 10/11/2026.
// Fonte: Guia do homelab (seções 12, 21 e 22) e Manual (ronin, Jogos).

import type { Licao } from '../guias';

type Forma = 'roteador' | 'switch' | 'servidor' | 'lampada' | 'celular' | 'tv' | 'nuvem' | 'patch';
type Cor = 'indigo' | 'amber' | 'matcha' | 'hanko' | 'grafite';
const n = (id: string, forma: Forma, x: number, y: number, titulo: string, linhas: string[], cor: Cor, lado: 'esq' | 'dir' | 'baixo') => ({ id, forma, x, y, titulo, linhas, cor, lado });

export const LICOES_JOGOS: Licao[] = [
  // 1 ─────────────────────────────────────────────────────────────
  {
    id: 'jogos/wol', trilha: 'jogos', n: 1, titulo: 'Wake on LAN: o pacote mágico', curto: 'Wake on LAN', sub: 'Acordar o ronin pela rede', kanji: '目覚', nivel: 'Básico', minutos: 10,
    resumo: [
      'O ronin fica em **repouso (~1,5 W)** e acorda por um **pacote mágico**: uma mensagem com o **endereço MAC** dele, que a placa de rede escuta mesmo dormindo.',
      'O pacote mágico **não passa de uma VLAN para outra**: as TVs ficam na VLAN 30 e o ronin na 10. Por isso quem acorda o ronin é o **Home Assistant**, que está na VLAN 10, pelos botões **"Jogar"** e **"Laboratório"** (também no painel do rack, no celular).',
      'Em alguns mini PCs AMD, o Wake on LAN **só funciona com o aparelho desligado**, não em repouso. Se o teste falhar, troque o repouso por **desligar** (systemctl poweroff), com o Wake on LAN da BIOS ligado: desligado, ele gasta ainda menos.',
    ],
    acoes: ['Aperte "Jogar" abaixo e siga o pacote'],
    ligacoes: [
      { titulo: 'Home Assistant', texto: 'Integração Wake on LAN com o MAC do ronin; botões Jogar e Laboratório.', host: 'casa' },
      { titulo: 'ronin', texto: 'BIOS e nmcli com wake-on-lan magic.', host: 'ronin' },
    ],
    exemplo: { titulo: 'No ronin', codigo: 'nmcli connection modify <conexão> 802-3-ethernet.wake-on-lan magic\nnmcli connection show <conexão> | grep wake-on-lan', nota: '<conexão> é o nome da conexão cabeada no NetworkManager.' },
    especificacoes: [['Repouso', '~1,5 W'], ['Quem acorda', 'Home Assistant (VLAN 10)'], ['Botões', 'Jogar e Laboratório (HA e painel do rack)'], ['BIOS', 'Wake on LAN ligado'], ['Se falhar do repouso', 'desligar em vez de repousar']],
    chamada: { titulo: 'Por que não pela TV', texto: 'O pedido do Moonlight não passa da VLAN 30 das TVs para a VLAN 10 do ronin.' },
    experimente: {
      titulo: 'Acordar o ronin', rotulo: 'Quem manda o pacote → resultado', de: { texto: 'pacote mágico', cor: 'amber' }, para: { texto: 'ronin', cor: 'hanko' },
      opcoes: [
        { nome: 'HOME ASSISTANT', destaque: 'matcha', monitor: 'ronin', linhas: [{ ok: true, texto: 'Mesma VLAN 10: o ronin acorda' }, { ok: null, texto: 'Botão "Jogar".' }] },
        { nome: 'TV (VLAN 30)', destaque: 'hanko', monitor: 'ronin', corta: 'tv', linhas: [{ ok: false, texto: 'O pacote não atravessa a VLAN' }, { ok: null, texto: 'O ronin continua dormindo.' }] },
        { nome: 'DO REPOUSO, SEM SUPORTE', destaque: 'indigo', monitor: 'ronin', linhas: [{ ok: false, texto: 'Alguns AMD não acordam do repouso' }, { ok: null, texto: 'Desligar em vez de repousar resolve.' }] },
      ],
      comando: 'nmcli connection show <conexão> | grep wake-on-lan',
    },
    quiz: { pergunta: 'Por que o Home Assistant acorda o ronin, e não a TV?', opcoes: ['Porque a TV não tem Moonlight', 'Porque o pacote mágico não passa da VLAN 30 para a 10', 'Porque o HA é mais rápido'], certa: 1, explicacao: 'O HA está na VLAN 10, a mesma do ronin.' },
    conceitos: ['Pacote mágico', 'Endereço MAC', 'Não atravessa VLANs'], fixado: 'Você sabe acordar o ronin e o que fazer se ele não acordar do repouso.',
    cena: { nos: [n('casa', 'servidor', 350, 85, 'Home Assistant', ['VLAN 10', 'botão Jogar'], 'indigo', 'esq'), n('michi2', 'switch', 350, 215, 'michi2', ['porta 3'], 'grafite', 'dir'), n('tv', 'tv', 140, 345, 'TV da sala', ['VLAN 30', 'Moonlight'], 'amber', 'baixo'), n('ronin', 'servidor', 350, 372, 'ronin', ['repouso ~1,5 W', '192.168.10.13'], 'hanko', 'baixo'), n('cel', 'celular', 560, 345, 'Celular', ['painel do rack', 'botão Jogar'], 'matcha', 'baixo')], ligas: [{ de: 'casa', para: 'michi2', cor: 'indigo', tronco: true }, { de: 'michi2', para: 'ronin', cor: 'hanko', tag: 'pacote mágico' }, { de: 'cel', para: 'casa', cor: 'matcha', tag: 'toque' }, { de: 'tv', para: 'ronin', cor: 'amber', tag: 'depois de acordado' }], rotuloTronco: 'VLAN 10', marcas: ['REPOUSO: ~1,5 W', 'WOL: SÓ NA VLAN', 'QUEM ACORDA: HA'] },
    decisao: {
      escolhido: 'ronin na VLAN 10, acordado por um botão do Home Assistant (integração Wake on LAN)',
      data: '31/10/2026', adr: 'Guia · seção 21',
      restricoes: [{ icone: 'lan', texto: 'TVs na VLAN 30, ronin na 10' }, { icone: 'bolt', texto: 'Dormir quando não joga' }, { icone: 'settings_ethernet', texto: 'Sem mudar o mapa de portas' }],
      nota: 'Decisão 4 da auditoria de 31/10/2026: ronin na VLAN 10, sem mudar o mapa de portas; acorda por um botão do Home Assistant.',
      criterios: ['Acorda pela TV', 'Mapa de portas', 'Regras no seki'],
      opcoes: [
        { rotulo: 'Escolhida', nome: 'Botão do HA na VLAN 10', escolhida: true, valores: [['pelo botão', 'meio'], ['igual', 'ok'], ['só as portas do Sunshine', 'ok']] },
        { rotulo: 'A', nome: 'ronin na VLAN 30, com as TVs', valores: [['sim', 'ok'], ['muda', 'nao'], ['ronin longe dos servidores', 'nao']], descartada: 'O ronin também guarda backups e roda o laboratório: fica com os servidores.' },
        { rotulo: 'B', nome: 'ronin sempre ligado', valores: [['sim', 'ok'], ['igual', 'ok'], ['—', 'ok']], descartada: 'Parado ligado gasta ~22 W: ~R$ 7 por mês a mais.' },
      ],
      ganhos: ['ronin dorme quase o dia todo', 'Nenhuma VLAN mudou'],
      custos: ['Um toque a mais antes de jogar'],
      reavaliar: ['Se o Wake on LAN do repouso falhar: desligar em vez de repousar'],
      fonte: 'Guia · seções 12, 21 e 22; Manual (ronin)', secaoGuia: '22',
    },
    pratica: {
      passos: [
        { titulo: 'BIOS', onde: ['BIOS do ronin'], itens: ['Wake on LAN ligado', 'Ligar quando a energia voltar'], porque: 'A placa de rede precisa ficar escutando.', conferir: { resultado: 'Opção de Wake on LAN ativa.' }, antes: '—', depois: 'Placa escutando.', foco: { no: 'ronin', rotulo: 'BIOS' } },
        { titulo: 'No Bazzite', onde: ['ronin', 'Terminal'], itens: ['nmcli … 802-3-ethernet.wake-on-lan magic'], porque: 'O sistema também precisa deixar a placa acordável.', conferir: { comando: 'nmcli connection show <conexão> | grep wake-on-lan', resultado: '802-3-ethernet.wake-on-lan: magic' }, antes: '—', depois: 'Sistema pronto.', foco: { no: 'ronin', rotulo: 'magic' } },
        { titulo: 'Botões no HA', onde: ['Home Assistant', 'Integrações', 'Wake on LAN'], itens: ['MAC do ronin', 'Botões "Jogar" e "Laboratório"'], porque: 'O HA está na mesma VLAN do ronin.', conferir: { resultado: 'Aperte "Jogar": o ronin responde ao ping em segundos.' }, antes: 'Acordar pelo botão físico.', depois: 'Acordar pela casa.', foco: { no: 'casa', rotulo: 'botão Jogar' } },
        { titulo: 'Testar do repouso', onde: ['ronin'], itens: ['systemctl suspend', 'Apertar "Jogar"'], porque: 'Alguns mini PCs AMD não acordam do repouso.', conferir: { resultado: 'Acordou: ótimo. Não acordou: trocar o repouso por systemctl poweroff.' }, antes: 'Sem prova.', depois: 'Modo de dormir escolhido.', foco: { no: 'ronin', rotulo: 'suspend' } },
      ],
    },
  },
  // 2 ─────────────────────────────────────────────────────────────
  {
    id: 'jogos/streaming', trilha: 'jogos', n: 2, titulo: 'Sunshine e Moonlight: o jogo vai pela rede', curto: 'Sunshine e Moonlight', sub: 'Uma central, três TVs', kanji: '配信', nivel: 'Intermediário', minutos: 12,
    resumo: [
      'O jogo roda no **ronin**, no rack. O **Sunshine** (que já vem no Bazzite) captura a imagem, comprime e transmite. Na TV, o **Moonlight** recebe a imagem e manda os comandos do controle de volta.',
      'A descoberta automática do Moonlight **não passa da VLAN 30 para a 10**: em cada TV, o ronin é cadastrado **pelo IP 192.168.10.13**, e o pareamento é por **PIN** no painel do Sunshine.',
      'No seki, a VLAN 30 é liberada para o ronin **só nas portas do Sunshine**: TCP 47984, 47989, 47990 e 48010; UDP 47998 a 48010. **Uma TV por vez**, a 1080p e 60 quadros, ~20 a 40 Mb/s.',
      'Na **mesa do escritório**, o jogo também chega ao **mado** (LG 29" ultrawide): o **sensei** (Mac mini) roda o **Moonlight** e recebe o ronin pela VLAN 10, sem precisar da exceção do seki.',
    ],
    acoes: ['Siga a imagem do ronin até a TV'],
    ligacoes: [
      { titulo: 'ronin', texto: 'Sunshine, 192.168.10.13.', host: 'ronin' },
      { titulo: 'seki', texto: 'Exceção: VLAN 30 → ronin só nas portas do Sunshine.', host: 'seki' },
      { titulo: 'sensei no mado', texto: 'Moonlight no Mac, mesma VLAN 10 do ronin.', host: 'sensei' },
    ],
    exemplo: { titulo: 'Exceção no seki', codigo: 'origem   VLAN 30 (pessoal)\ndestino  192.168.10.13 (ronin)\nTCP      47984, 47989, 47990, 48010\nUDP      47998 a 48010\nação     permitir', nota: 'Seção 21 do Guia (conflitos e soluções).' },
    especificacoes: [['Servidor', 'Sunshine no ronin'], ['Cliente', 'Moonlight (Tizen ou Google TV)'], ['Cadastro', 'pelo IP 192.168.10.13 + PIN'], ['Qualidade', '1080p · 60 quadros · ~20 a 40 Mb/s'], ['Simultâneo', 'uma TV por vez']],
    chamada: { titulo: 'O jogo tem prioridade', texto: 'Ao começar a sessão, o Sunshine pausa Ollama, Tdarr, Immich ML e as VMs do laboratório; ao terminar, retoma.' },
    experimente: {
      titulo: 'A TV tenta conectar', rotulo: 'Configuração → resultado', de: { texto: 'Moonlight · VLAN 30', cor: 'amber' }, para: { texto: 'Sunshine · ronin', cor: 'hanko' },
      opcoes: [
        { nome: 'IP + EXCEÇÃO', destaque: 'matcha', monitor: 'Moonlight', linhas: [{ ok: true, texto: 'Conecta e transmite' }, { ok: null, texto: 'Só as portas do Sunshine abertas.' }] },
        { nome: 'BUSCA AUTOMÁTICA', destaque: 'indigo', monitor: 'Moonlight', linhas: [{ ok: false, texto: 'O ronin não aparece na lista' }, { ok: null, texto: 'A descoberta não atravessa a VLAN: cadastre pelo IP.' }] },
        { nome: 'SEM EXCEÇÃO NO SEKI', destaque: 'hanko', monitor: 'Moonlight', corta: 'ronin', linhas: [{ ok: false, texto: 'Conexão recusada' }, { ok: null, texto: 'A pessoal não alcança os servidores sem a regra.' }] },
      ],
    },
    quiz: { pergunta: 'Por que o ronin é cadastrado pelo IP no Moonlight?', opcoes: ['Porque é mais rápido', 'Porque a descoberta automática não passa da VLAN 30 para a 10', 'Porque o Sunshine exige'], certa: 1, explicacao: 'As TVs e o ronin estão em VLANs diferentes.' },
    conceitos: ['Servidor e cliente de streaming', 'Exceção por porta', 'Pareamento por PIN'], fixado: 'Você sabe como o jogo sai do rack e chega à TV.',
    cena: { nos: [n('ronin', 'servidor', 350, 85, 'ronin · Sunshine', ['192.168.10.13'], 'hanko', 'esq'), n('seki', 'roteador', 350, 215, 'seki', ['exceção: portas do Sunshine'], 'indigo', 'dir'), n('tv', 'tv', 140, 345, 'TV da sala', ['Moonlight · VLAN 30'], 'amber', 'baixo'), n('tv2', 'tv', 350, 372, 'TV da suíte', ['espera a vez'], 'grafite', 'baixo'), n('tv3', 'tv', 560, 345, 'TV do escritório', ['espera a vez'], 'grafite', 'baixo')], ligas: [{ de: 'ronin', para: 'seki', cor: 'hanko', tronco: true }, { de: 'seki', para: 'tv', cor: 'amber', tag: '~20 a 40 Mb/s' }, { de: 'seki', para: 'tv2', cor: 'grafite', tag: '—' }, { de: 'seki', para: 'tv3', cor: 'grafite', tag: '—' }], rotuloTronco: 'VLAN 10 → 30', marcas: ['1080P · 60', 'UMA TV POR VEZ', 'CADASTRO: PELO IP'] },
    decisao: {
      escolhido: 'Central no rack (ronin) transmitindo pelo Sunshine para o Moonlight das TVs',
      data: '31/10/2026', adr: 'Guia · seção 12',
      restricoes: [{ icone: 'tv', texto: '3 TVs Samsung por cabo Cat6' }, { icone: 'sports_esports', texto: 'De 8 bits até PS2, GameCube e Wii' }, { icone: 'memory', texto: 'IA não pode disputar com o jogo' }],
      nota: 'O Mac é ótimo em emulação, mas o PS3 tem mais problemas no macOS, e jogo e IA disputariam a mesma memória. Por isso o Mac fica na IA.',
      criterios: ['Emulação pesada', 'Disputa com a IA', 'Chega às 3 TVs'],
      opcoes: [
        { rotulo: 'Escolhida', nome: 'ronin + Sunshine/Moonlight', escolhida: true, valores: [['PS2/GC em 4K, Switch em 1080p', 'ok'], ['IA pausada no jogo', 'ok'], ['uma por vez', 'meio']] },
        { rotulo: 'A', nome: 'Navegador da TV (RomM)', valores: [['até 16 bits', 'nao'], ['não disputa', 'ok'], ['sim', 'ok']], descartada: 'Quem emula é o processador da TV: só vai bem até 16 bits.' },
        { rotulo: 'B', nome: 'Mac mini (sensei)', valores: [['ótima', 'ok'], ['disputa a memória', 'nao'], ['sim', 'ok']], descartada: 'Jogo e IA disputariam a mesma memória; PS3 pior no macOS.' },
      ],
      ganhos: ['Uma central para as 3 TVs', 'Saves no NAS, no backup'],
      custos: ['Uma TV por vez', 'Depende da rede por cabo'],
      reavaliar: ['Se duas TVs quiserem jogar ao mesmo tempo'],
      fonte: 'Guia · seções 12 e 21; Manual (Jogos)', secaoGuia: '12',
    },
    pratica: {
      passos: [
        { titulo: 'Sunshine no ronin', onde: ['ronin', 'Terminal'], itens: ['ujust setup-sunshine', 'Usuário e senha do Sunshine no Vaultwarden'], porque: 'O Bazzite já traz o Sunshine.', conferir: { resultado: 'Painel do Sunshine abre no ronin.' }, antes: '—', depois: 'Sunshine no ar.', foco: { no: 'ronin', rotulo: 'Sunshine' } },
        { titulo: 'Exceção no seki', onde: ['Omada', 'Settings', 'Network Security', 'ACL', 'Gateway ACL'], tabela: { colunas: ['Protocolo', 'Portas'], linhas: [['TCP', '47984, 47989, 47990, 48010'], ['UDP', '47998 a 48010']] }, porque: 'Só o necessário: a VLAN 30 continua sem acesso ao resto dos servidores.', conferir: { resultado: 'Da TV, a conexão com 192.168.10.13 abre.' }, antes: 'Bloqueado.', depois: 'Só as portas do Sunshine.', foco: { no: 'seki', rotulo: 'exceção' } },
        { titulo: 'Parear cada TV', onde: ['Moonlight', 'Adicionar host'], itens: ['IP 192.168.10.13', 'Digitar o PIN no painel do Sunshine'], porque: 'A busca automática não atravessa a VLAN.', conferir: { resultado: 'O ronin aparece na TV com o cadeado aberto.' }, antes: '—', depois: 'TV pareada.', foco: { no: 'tv', rotulo: 'PIN' } },
        { titulo: 'Qualidade', onde: ['Moonlight', 'Configurações'], itens: ['1080p, 60 quadros', '~20 a 40 Mb/s'], porque: 'Se travar, reduza a taxa de bits.', conferir: { resultado: 'Jogo sem travar.' }, antes: '—', depois: 'Transmissão ajustada.', foco: { no: 'tv', rotulo: '1080p60' } },
      ],
    },
  },
  // 3 ─────────────────────────────────────────────────────────────
  {
    id: 'jogos/rede', trilha: 'jogos', n: 3, titulo: 'Rede para jogar: cabo, UDP e travamentos', curto: 'Rede para jogar', sub: 'Por que a TV vai no cabo', kanji: '有線', nivel: 'Básico', minutos: 10,
    resumo: [
      'As 3 TVs ficam **no cabo Cat6** (um ponto em cada caixa 4x2), e o Wi-Fi só como último recurso. O caminho é **ronin → michi2 → michi1 → parede → hashi → TV**.',
      'O vídeo do jogo vai em **UDP** (portas 47998 a 48010): um pacote perdido não é reenviado, a imagem segue. Por isso uma rede estável importa mais que uma rede "rápida".',
      'O cabo da parede vem do **ES205G, de 1 Gb**: sobra para ~20 a 40 Mb/s por TV. **Imagem travando** quase sempre é TV no Wi-Fi ou outra tarefa rodando no ronin.',
    ],
    acoes: ['Troque a ligação da TV abaixo'],
    ligacoes: [
      { titulo: 'hashi', texto: 'Portas 2 e 3: TVs da sala e da suíte, VLAN 30.', host: 'hashi' },
      { titulo: 'ronin', texto: 'Pausa tudo no jogo para não disputar.', host: 'ronin' },
    ],
    exemplo: { titulo: 'O caminho', codigo: 'ronin → michi2 → ponte 2,5 Gb → michi1 → cabo da parede\n      → hashi (1 Gb) → porta da TV (VLAN 30) → TV', nota: 'Cada trecho por cabo; o seki só entra porque o ronin e a TV estão em VLANs diferentes.' },
    especificacoes: [['TVs', 'Cat6 nas caixas 4x2'], ['Vídeo', 'UDP 47998 a 48010'], ['Por TV', '~20 a 40 Mb/s'], ['Parede', 'ES205G, 1 Gb'], ['Wi-Fi', 'último recurso']],
    chamada: { titulo: 'Precisa de mais um aparelho no cômodo?', texto: 'Cada cômodo tem um único ponto Cat6: um switch simples de 5 portas resolve (por exemplo, para um Google TV).' },
    experimente: {
      titulo: 'Como a TV está ligada?', rotulo: 'Ligação → jogo', de: { texto: 'ronin', cor: 'hanko' }, para: { texto: 'TV', cor: 'amber' },
      opcoes: [
        { nome: 'CABO CAT6', destaque: 'matcha', monitor: 'Moonlight · estatísticas', linhas: [{ ok: true, texto: 'Estável' }, { ok: null, texto: 'O padrão do projeto.' }] },
        { nome: 'WI-FI', destaque: 'hanko', monitor: 'Moonlight · estatísticas', corta: 'tv', linhas: [{ ok: false, texto: 'Pacotes UDP perdidos: imagem travando' }, { ok: null, texto: 'Sintoma do Manual: TV no Wi-Fi.' }] },
        { nome: 'TDARR RODANDO', destaque: 'indigo', monitor: 'Moonlight · estatísticas', linhas: [{ ok: false, texto: 'O ronin dividido: quadros atrasados' }, { ok: null, texto: 'Conferir os comandos de pausa do Sunshine.' }] },
      ],
    },
    quiz: { pergunta: 'Por que um pacote de vídeo perdido não é reenviado?', opcoes: ['Porque a rede é lenta', 'Porque o vídeo vai em UDP: a imagem segue em frente', 'Porque o seki bloqueia'], certa: 1, explicacao: 'No UDP não há reenvio: para jogo, chegar na hora vale mais que chegar tudo.' },
    conceitos: ['UDP × TCP', 'Estabilidade > velocidade', 'Cabo primeiro'], fixado: 'Você sabe por que a TV joga melhor no cabo.',
    cena: { nos: [n('ronin', 'servidor', 350, 85, 'ronin', ['Sunshine'], 'hanko', 'esq'), n('michi1', 'switch', 350, 215, 'michi2 → michi1', ['2,5 Gb'], 'indigo', 'dir'), n('hashi', 'switch', 140, 345, 'hashi', ['1 Gb · VLAN 30'], 'indigo', 'baixo'), n('tv', 'tv', 350, 372, 'TV (cabo)', ['UDP estável'], 'matcha', 'baixo'), n('tvw', 'tv', 560, 345, 'TV (Wi-Fi)', ['perde pacotes'], 'grafite', 'baixo')], ligas: [{ de: 'ronin', para: 'michi1', cor: 'hanko', tronco: true }, { de: 'michi1', para: 'hashi', cor: 'indigo', tag: 'parede' }, { de: 'hashi', para: 'tv', cor: 'matcha', tag: 'Cat6' }, { de: 'hashi', para: 'tvw', cor: 'grafite', tag: 'Wi-Fi' }], rotuloTronco: 'CABO', marcas: ['VÍDEO: UDP', 'TVS: CAT6', '~20 A 40 MB/S'] },
    decisao: {
      escolhido: 'TVs no cabo Cat6 da casa; Wi-Fi só como último recurso',
      data: '31/10/2026', adr: 'Guia · seção 12',
      restricoes: [{ icone: 'cable', texto: 'As 3 TVs já têm Cat6' }, { icone: 'sports_esports', texto: 'Jogo não pode travar' }, { icone: 'wifi', texto: 'Wi-Fi divide o ar com a casa' }],
      nota: 'Como as 3 TVs Samsung estão ligadas por cabo Cat6, a central pode ficar no rack e transmitir para qualquer uma delas.',
      criterios: ['Estabilidade', 'Já instalado', 'Compra'],
      opcoes: [
        { rotulo: 'Escolhida', nome: 'Cabo Cat6', escolhida: true, valores: [['alta', 'ok'], ['sim', 'ok'], ['nada', 'ok']] },
        { rotulo: 'A', nome: 'Wi-Fi 6 do seki', valores: [['varia', 'meio'], ['sim', 'ok'], ['nada', 'ok']], descartada: 'Perda de pacotes UDP vira imagem travando.' },
      ],
      ganhos: ['Jogo estável em qualquer TV', 'Nenhuma compra'],
      custos: ['Um aparelho extra no cômodo pede um switch simples'],
      reavaliar: ['Se uma TV mudar de lugar sem ponto de rede'],
      fonte: 'Guia · seção 12 e Manual (Jogos)', secaoGuia: '12',
    },
    pratica: {
      passos: [
        { titulo: 'Conferir a porta da TV', onde: ['Omada', 'Devices', 'hashi', 'Ports'], itens: ['Portas 2 e 3: VLAN 30 sem etiqueta'], porque: 'A TV precisa estar na rede pessoal.', conferir: { resultado: 'A TV aparece com IP 192.168.30.x e "wired".' }, antes: '—', depois: 'TV no cabo, VLAN 30.', foco: { no: 'hashi', rotulo: 'VLAN 30' } },
        { titulo: 'Desligar o Wi-Fi da TV', onde: ['TV', 'Configurações', 'Rede'], porque: 'Evita a TV trocar sozinha para o Wi-Fi.', conferir: { resultado: 'Rede: cabo.' }, antes: 'Cabo e Wi-Fi.', depois: 'Só cabo.', foco: { no: 'tv', rotulo: 'só cabo' } },
        { titulo: 'Ver as estatísticas', onde: ['Moonlight', 'durante o jogo'], itens: ['Ativar as estatísticas na tela'], porque: 'Mostra perda de quadros e atraso de rede.', conferir: { resultado: 'Perda perto de zero no cabo.' }, antes: '—', depois: 'Rede conferida.', foco: { no: 'tv', rotulo: 'estatísticas' } },
      ],
    },
  },
  // 4 ─────────────────────────────────────────────────────────────
  {
    id: 'jogos/controles', trilha: 'jogos', n: 4, titulo: 'Controles Bluetooth na TV', curto: 'Controles', sub: 'Pareados perto de quem joga', kanji: '操作', nivel: 'Básico', minutos: 8,
    resumo: [
      'No streaming, os controles **Bluetooth** são pareados **na TV** (ou no aparelho ligado nela), e **não no rack**, que fica longe. O Moonlight manda os comandos do controle pela rede até o ronin.',
      'Use controles **Bluetooth sem receptor USB**. Se a TV Samsung não aceitar bem vários controles, ou não rodar o Moonlight, um **aparelho Google TV com o Moonlight** naquela TV resolve.',
      'Antes de comprar, confira em cada TV: **Configurações → Suporte → Sobre esta TV**. O Moonlight Tizen precisa do **Tizen 5.5 ou superior**, instalado pelo modo desenvolvedor.',
    ],
    acoes: ['Escolha onde parear o controle abaixo'],
    ligacoes: [{ titulo: 'ronin', texto: 'Recebe os comandos pelo Moonlight.', host: 'ronin' }],
    exemplo: { titulo: 'Teste antes de comprar', codigo: '1. Configurações → Suporte → Sobre esta TV\n2. Tizen 5.5 ou superior?\n   sim → instalar o Moonlight Tizen (modo desenvolvedor)\n   não → Google TV com Moonlight nessa TV\n3. Testar transmitindo do Mac ou de um PC', nota: 'Seção 12 do Guia.' },
    especificacoes: [['Controles', 'Bluetooth, sem receptor USB'], ['Onde parear', 'na TV ou no Google TV'], ['Moonlight Tizen', 'Tizen 5.5+'], ['Alternativa', 'Google TV com Moonlight'], ['Teste', 'antes da fase 4']],
    chamada: { titulo: 'Bônus', texto: 'A ferramenta Jellyfin2Samsung instala o app do Jellyfin nas TVs Samsung.' },
    experimente: {
      titulo: 'Onde parear?', rotulo: 'Lugar → resultado', de: { texto: 'controle', cor: 'amber' }, para: { texto: 'ronin', cor: 'hanko' },
      opcoes: [
        { nome: 'NA TV', destaque: 'matcha', monitor: 'Moonlight', linhas: [{ ok: true, texto: 'Perto de quem joga' }, { ok: null, texto: 'O Moonlight leva os comandos ao ronin.' }] },
        { nome: 'NO RONIN', destaque: 'hanko', monitor: 'Bluetooth', corta: 'ronin', linhas: [{ ok: false, texto: 'O rack fica longe: o sinal não chega' }, { ok: null, texto: 'Por isso o controle fica na TV.' }] },
        { nome: 'GOOGLE TV', destaque: 'indigo', monitor: 'Moonlight', linhas: [{ ok: true, texto: 'Vários controles com facilidade' }, { ok: null, texto: 'Para a TV que não rodar bem o Moonlight Tizen.' }] },
      ],
    },
    quiz: { pergunta: 'Onde os controles são pareados?', opcoes: ['No ronin, no rack', 'Na TV ou no Google TV ligado nela', 'No Home Assistant'], certa: 1, explicacao: 'O rack fica longe; o Moonlight leva os comandos pela rede.' },
    conceitos: ['Controle perto da tela', 'Moonlight leva os comandos', 'Testar a TV antes'], fixado: 'Você sabe onde parear os controles e quando precisa de um Google TV.',
    cena: { nos: [n('ronin', 'servidor', 350, 85, 'ronin', ['recebe os comandos'], 'hanko', 'esq'), n('rede30', 'switch', 350, 215, 'rede da casa', ['VLAN 30'], 'indigo', 'dir'), n('tv', 'tv', 140, 345, 'TV Samsung', ['Moonlight Tizen'], 'amber', 'baixo'), n('controle', 'celular', 350, 372, 'Controle', ['Bluetooth'], 'matcha', 'baixo'), n('gtv', 'tv', 560, 345, 'Google TV', ['se a TV não der conta'], 'grafite', 'baixo')], ligas: [{ de: 'ronin', para: 'rede30', cor: 'hanko', tronco: true }, { de: 'rede30', para: 'tv', cor: 'amber', tag: 'Moonlight' }, { de: 'controle', para: 'tv', cor: 'matcha', tag: 'Bluetooth' }, { de: 'rede30', para: 'gtv', cor: 'grafite', tag: 'alternativa' }], rotuloTronco: 'COMANDOS', marcas: ['BLUETOOTH NA TV', 'TIZEN 5.5+', 'SEM RECEPTOR USB'] },
    decisao: {
      escolhido: 'Controles Bluetooth pareados na TV; Google TV com Moonlight só na TV que precisar',
      data: '31/10/2026', adr: 'Guia · seção 12',
      restricoes: [{ icone: 'bluetooth', texto: 'Rack longe das TVs' }, { icone: 'tv', texto: 'TVs Samsung com Tizen' }, { icone: 'savings', texto: 'Comprar só o necessário' }],
      nota: 'Teste antes de comprar o Google TV: se a TV rodar o Moonlight Tizen bem, ele não é necessário.',
      criterios: ['Alcance', 'Vários controles', 'Compra'],
      opcoes: [
        { rotulo: 'Escolhida', nome: 'Pareados na TV', escolhida: true, valores: [['perto', 'ok'], ['depende da TV', 'meio'], ['nada', 'ok']] },
        { rotulo: 'A', nome: 'Pareados no ronin', valores: [['longe', 'nao'], ['sim', 'ok'], ['nada', 'ok']], descartada: 'O rack fica no escritório; as TVs, em outros cômodos.' },
        { rotulo: 'B', nome: 'Google TV em todas as TVs', valores: [['perto', 'ok'], ['sim', 'ok'], ['3 aparelhos', 'nao']], descartada: 'Só na TV que não der conta, depois do teste.' },
      ],
      ganhos: ['Nenhuma compra se as TVs derem conta', 'Controle sempre perto'],
      custos: ['Moonlight Tizen pelo modo desenvolvedor'],
      reavaliar: ['Depois do teste em cada TV'],
      fonte: 'Guia · seção 12 e Manual (Jogos)', secaoGuia: '12',
    },
    pratica: {
      passos: [
        { titulo: 'Ver a versão do Tizen', onde: ['TV', 'Configurações', 'Suporte', 'Sobre esta TV'], porque: 'O Moonlight Tizen precisa do 5.5 ou superior.', conferir: { resultado: 'Versão anotada para cada TV.' }, antes: '—', depois: 'Sabe qual TV precisa de Google TV.', foco: { no: 'tv', rotulo: 'Tizen 5.5+' } },
        { titulo: 'Instalar o Moonlight', onde: ['TV', 'modo desenvolvedor'], itens: ['Moonlight Tizen (versão comunitária)'], porque: 'A TV vira o cliente do streaming.', conferir: { resultado: 'O Moonlight abre na TV.' }, antes: '—', depois: 'TV pronta.', foco: { no: 'tv', rotulo: 'Moonlight' } },
        { titulo: 'Parear os controles', onde: ['TV', 'Bluetooth'], itens: ['Um controle por vez', 'Testar dentro do Moonlight'], porque: 'O comando precisa chegar ao jogo, não só à TV.', conferir: { resultado: 'Os botões respondem no jogo.' }, erro: 'Controle com receptor USB: não serve aqui.', antes: '—', depois: 'Controles prontos.', foco: { no: 'controle', rotulo: 'Bluetooth' } },
      ],
    },
  },
  // 5 ─────────────────────────────────────────────────────────────
  {
    id: 'jogos/janelas', trilha: 'jogos', n: 5, titulo: 'Repouso e a janela da madrugada', curto: 'Janelas do ronin', sub: 'Dormir, jogar, trabalhar', kanji: '時間割', nivel: 'Intermediário', minutos: 10,
    resumo: [
      'O ronin vive em **janelas**: **de dia** dorme (~1,5 W) e acorda pelo botão "Jogar" ou "Laboratório"; **depois do jogo**, volta ao repouso após **30 min sem uso**.',
      'Na **madrugada**: às **02h30** o Home Assistant o acorda; às **03h00** recebe o backup do brabinho (PBS); das **03h15 às 05h30** o Tdarr converte vídeos e o Immich ML analisa fotos, se o Mac estiver fora; às **05h30** um timer confere se ninguém está usando e suspende.',
      'A janela soma **~0,12 kWh por dia**, cerca de **R$ 4 por mês**. No Uptime Kuma, o ronin fica em **"manutenção"** fora da madrugada, para não chegar alerta dele dormindo de propósito.',
    ],
    acoes: ['Avance o relógio abaixo e veja o que o ronin faz'],
    ligacoes: [
      { titulo: 'ronin', texto: 'Timer às 05h30 e repouso.', host: 'ronin' },
      { titulo: 'Home Assistant', texto: 'Acorda às 02h30.', host: 'casa' },
    ],
    exemplo: { titulo: 'O dia do ronin', codigo: '02h30  HA acorda (Wake on LAN)\n03h00  backup do brabinho → PBS\n03h15  Tdarr e Immich ML (até 05h30)\n05h30  timer: ninguém usando? → suspend\ndia    repouso; "Jogar" ou "Laboratório" acordam\njogo   pausa tudo; 30 min depois, repouso', nota: 'Seção 22 do Guia.' },
    especificacoes: [['Repouso', '~1,5 W'], ['Madrugada', '02h30 às 05h30'], ['Custo da janela', '~0,12 kWh/dia · ~R$ 4/mês'], ['Depois do jogo', 'repouso após 30 min'], ['Alertas', '"manutenção" fora da madrugada']],
    chamada: { titulo: 'O timer confere antes', texto: 'Às 05h30 ele só suspende se não houver sessão do Sunshine, VM do laboratório ou conversão em andamento.' },
    experimente: {
      titulo: 'Que horas são?', rotulo: 'Hora → ronin', de: { texto: 'relógio', cor: 'amber' }, para: { texto: 'ronin', cor: 'hanko' },
      opcoes: [
        { nome: '03H00', destaque: 'indigo', monitor: 'ronin', linhas: [{ ok: true, texto: 'Acordado: recebendo o backup no PBS' }, { ok: null, texto: 'Depois, Tdarr e Immich ML.' }] },
        { nome: '05H30 COM JOGO', destaque: 'hanko', monitor: 'ronin', linhas: [{ ok: null, texto: 'O timer vê a sessão do Sunshine' }, { ok: true, texto: 'Não suspende' }] },
        { nome: '14H00', destaque: 'matcha', monitor: 'ronin', corta: 'ronin', linhas: [{ ok: null, texto: 'Repouso, ~1,5 W' }, { ok: null, texto: 'Uptime Kuma em "manutenção": nenhum alerta.' }] },
      ],
      comando: 'systemctl list-timers',
    },
    quiz: { pergunta: 'Por que o ronin fica em "manutenção" no Uptime Kuma de dia?', opcoes: ['Porque está quebrado', 'Para não chegar alerta dele dormindo de propósito', 'Porque o Kuma não alcança a VLAN 10'], certa: 1, explicacao: 'Dormir é o normal dele fora da madrugada.' },
    conceitos: ['Janelas de trabalho', 'Timer que confere', 'Alerta que respeita o repouso'], fixado: 'Você sabe o que o ronin faz a cada hora e quanto isso custa.',
    cena: { nos: [n('casa', 'servidor', 350, 85, 'Home Assistant', ['02h30: acorda'], 'indigo', 'esq'), n('ronin', 'servidor', 350, 215, 'ronin', ['janelas'], 'hanko', 'dir'), n('pbs', 'servidor', 140, 345, 'PBS', ['03h00'], 'indigo', 'baixo'), n('tdarr', 'servidor', 350, 372, 'Tdarr e Immich ML', ['03h15 a 05h30'], 'amber', 'baixo'), n('kuma', 'servidor', 560, 345, 'Uptime Kuma', ['manutenção de dia'], 'grafite', 'baixo')], ligas: [{ de: 'casa', para: 'ronin', cor: 'indigo', tronco: true }, { de: 'ronin', para: 'pbs', cor: 'indigo', tag: '03h00' }, { de: 'ronin', para: 'tdarr', cor: 'amber', tag: 'madrugada' }, { de: 'kuma', para: 'ronin', cor: 'grafite', tag: 'sem alerta de dia' }], rotuloTronco: 'WAKE ON LAN', marcas: ['MADRUGADA: 02H30–05H30', '~R$ 4 POR MÊS', 'REPOUSO: ~1,5 W'] },
    decisao: {
      escolhido: 'ronin em repouso fora das janelas; acordado às 02h30 pelo HA e suspenso às 05h30 por um timer que confere',
      data: '31/10/2026', adr: 'Guia · seção 22',
      restricoes: [{ icone: 'bolt', texto: 'Parado ligado: ~22 W' }, { icone: 'sports_esports', texto: 'Jogo nunca interrompido' }, { icone: 'backup', texto: 'Backup das 03h00' }],
      nota: 'A janela da madrugada soma ~0,12 kWh por dia, cerca de R$ 4 por mês, além dos ~R$ 10,50 da seção 14.',
      criterios: ['Energia', 'Tarefas da madrugada', 'Interrompe o jogo'],
      opcoes: [
        { rotulo: 'Escolhida', nome: 'Janelas com timer que confere', escolhida: true, valores: [['baixa', 'ok'], ['sim', 'ok'], ['nunca', 'ok']] },
        { rotulo: 'A', nome: 'Sempre ligado', valores: [['~R$ 7/mês a mais', 'nao'], ['sim', 'ok'], ['nunca', 'ok']], descartada: 'Gasta energia esperando.' },
        { rotulo: 'B', nome: 'Suspender em hora fixa, sem conferir', valores: [['baixa', 'ok'], ['sim', 'ok'], ['pode cortar um jogo', 'nao']], descartada: 'Cortaria um jogo ou uma conversão no meio.' },
      ],
      ganhos: ['Tarefas pesadas fora do horário de uso', 'Energia só quando há trabalho'],
      custos: ['Depende do Wake on LAN funcionar'],
      reavaliar: ['Se o Wake on LAN do repouso falhar: desligar em vez de repousar'],
      fonte: 'Guia · seção 22 e Manual (ronin)', secaoGuia: '22',
    },
    pratica: {
      passos: [
        { titulo: 'Acordar às 02h30', onde: ['Home Assistant', 'Automações'], itens: ['Todo dia às 02h30: botão Wake on LAN do ronin'], porque: 'O backup das 03h00 precisa dele acordado.', conferir: { resultado: 'Às 02h31 o ronin responde ao ping.' }, antes: '—', depois: 'Madrugada garantida.', foco: { no: 'casa', rotulo: '02h30' } },
        { titulo: 'Timer das 05h30', onde: ['ronin', 'systemd'], itens: ['Timer às 05h30 que roda um script', 'Script: sem Sunshine, VM ou conversão → systemctl suspend'], porque: 'Nunca corta um jogo ou uma conversão.', conferir: { comando: 'systemctl list-timers', resultado: 'o timer das 05h30 listado' }, antes: '—', depois: 'Repouso automático.', foco: { no: 'ronin', rotulo: '05h30' } },
        { titulo: 'Manutenção no Uptime Kuma', onde: ['Uptime Kuma', 'Maintenance'], itens: ['ronin e os serviços dele em manutenção fora de 02h30 a 05h30'], porque: 'Sem alertas falsos de dia.', conferir: { resultado: 'Nenhum alerta do ronin às 14h.' }, antes: 'Alertas o dia todo.', depois: 'Só alertas reais.', foco: { no: 'kuma', rotulo: 'manutenção' } },
      ],
    },
  },
];
