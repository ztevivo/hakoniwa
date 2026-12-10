// Trilha "Segurança": 6 lições com a decisão (Por que assim) e a configuração (Na prática). 10/11/2026.
// Fonte: Guia do homelab (seções 3, 7, 8, 16, 19 e Perguntas) e Manual (seki, Omada Controller, Tailscale,
// Vaultwarden, Laboratório). As regras de VLAN e o Tailscale básico ficam na trilha de rede (lições 5, 7 e 12).

import type { Licao } from '../guias';

type Forma = 'roteador' | 'switch' | 'servidor' | 'lampada' | 'celular' | 'tv' | 'nuvem' | 'patch';
type Cor = 'indigo' | 'amber' | 'matcha' | 'hanko' | 'grafite';
const n = (id: string, forma: Forma, x: number, y: number, titulo: string, linhas: string[], cor: Cor, lado: 'esq' | 'dir' | 'baixo') => ({ id, forma, x, y, titulo, linhas, cor, lado });

export const LICOES_SEGURANCA: Licao[] = [
  // 1 ─────────────────────────────────────────────────────────────
  {
    id: 'seguranca/acesso', trilha: 'seguranca', n: 1, titulo: 'Família e administrador: quem abre o quê', curto: 'Família × admin', sub: 'Dois painéis e a regra do proxy', kanji: '鍵', nivel: 'Intermediário', minutos: 12,
    resumo: [
      'A família usa o **painel.lan.exemplo.com.br** (Jellyfin, Immich, Home Assistant, IA, Vaultwarden). Você usa o **admin.lan.exemplo.com.br**, com tudo, inclusive Proxmox, TrueNAS, Omada e Dockge.',
      'A separação **não é por VLAN**: os aparelhos da família ficam na VLAN 30, como os seus. Ela vem do **login de cada app** (usuário comum para a família) e de uma **regra no Caddy** que só abre os endereços técnicos para os IPs reservados do seu celular e, na fase 3, do Mac.',
      'O Homepage não tem login, por isso são **dois painéis**. Depois, o **Authentik** (etapa 10 da trilha de DevOps) dá um login único, com os grupos "familia" e "admin".',
    ],
    acoes: ['Clique no Caddy e veja a regra', 'Escolha quem tenta abrir o admin.lan abaixo'],
    ligacoes: [
      { titulo: 'Caddy · LXC apps', texto: 'Regra: admin.lan só para os IPs reservados dos seus aparelhos.', host: 'brabinho' },
    ],
    exemplo: { titulo: 'Caddyfile (trecho, ilustrativo)', codigo: '@admin host admin.lan.exemplo.com.br\nhandle @admin {\n    @fora not remote_ip <IP do seu celular> <IP do Mac>\n    respond @fora 403\n    reverse_proxy <Homepage do admin>\n}', nota: 'Os IPs entram quando forem reservados no seki; o Tailscale chega como 192.168.10.21.' },
    especificacoes: [['Família', 'painel.lan · usuário comum em cada app'], ['Administrador', 'admin.lan · administrador em todos'], ['Rede', 'todos na VLAN 30'], ['Separação', 'login + regra do Caddy'], ['Depois', 'Authentik, login único']],
    chamada: { titulo: 'Pelo Tailscale, o IP é outro', texto: 'Quem chega de fora aparece no Caddy com o IP do LXC rede (192.168.10.21): a regra do admin.lan precisa considerar isso.' },
    experimente: {
      titulo: 'Quem abre o admin.lan?', rotulo: 'Aparelho → resposta do Caddy', de: { texto: 'aparelho', cor: 'amber' }, para: { texto: 'admin.lan', cor: 'hanko' },
      opcoes: [
        { nome: 'SEU CELULAR', destaque: 'matcha', monitor: 'Caddy', linhas: [{ ok: true, texto: 'IP reservado na lista → abre' }, { ok: null, texto: 'Proxmox, TrueNAS, Omada e Dockge à mão.' }] },
        { nome: 'CELULAR DA FAMÍLIA', destaque: 'hanko', monitor: 'Caddy', corta: 'apps', linhas: [{ ok: false, texto: 'IP fora da lista → 403' }, { ok: null, texto: 'Mesmo digitando o endereço, as telas técnicas não abrem.' }] },
        { nome: 'VOCÊ NA RUA', destaque: 'indigo', monitor: 'Caddy', linhas: [{ ok: null, texto: 'Chega pelo Tailscale como 192.168.10.21' }, { ok: null, texto: 'A regra precisa tratar esse IP, ou você fica de fora na rua.' }] },
      ],
    },
    quiz: { pergunta: 'O que separa a família das telas técnicas?', opcoes: ['Uma VLAN só para a família', 'O login de cada app e a regra do Caddy', 'Um Wi-Fi diferente'], certa: 1, explicacao: 'Todos ficam na VLAN 30; a separação é feita pelo login e pela regra do proxy.' },
    conceitos: ['Dois painéis', 'Regra por IP no proxy', 'Login único depois (Authentik)'], fixado: 'Você sabe por que a família não vê o Proxmox, mesmo na mesma rede.',
    cena: { nos: [n('apps', 'servidor', 350, 85, 'Caddy · LXC apps', ['192.168.10.22', 'regra do admin.lan'], 'hanko', 'esq'), n('seki', 'roteador', 350, 215, 'seki', ['VLAN 30', 'IPs reservados'], 'indigo', 'dir'), n('meu', 'celular', 140, 345, 'Seu celular', ['IP reservado'], 'matcha', 'baixo'), n('familia', 'celular', 350, 372, 'Celular da família', ['VLAN 30'], 'amber', 'baixo'), n('rede', 'servidor', 560, 345, 'LXC rede · Tailscale', ['192.168.10.21'], 'grafite', 'baixo')], ligas: [{ de: 'seki', para: 'apps', cor: 'indigo', tronco: true }, { de: 'meu', para: 'seki', cor: 'matcha', tag: 'admin.lan ✓' }, { de: 'familia', para: 'seki', cor: 'amber', tag: 'painel.lan' }, { de: 'rede', para: 'apps', cor: 'grafite', tag: 'de fora' }], rotuloTronco: 'PROXY', marcas: ['FAMÍLIA: PAINEL.LAN', 'ADMIN: ADMIN.LAN', 'MESMA VLAN 30'] },
    decisao: {
      escolhido: 'Fase 1: dois painéis, um usuário por pessoa em cada app e regra no Caddy por IP; depois, login único com o Authentik',
      data: '29/10/2026', adr: 'Guia · seção 16',
      restricoes: [{ icone: 'family_restroom', texto: 'Família na mesma VLAN 30' }, { icone: 'lock', texto: 'Telas técnicas só para você' }, { icone: 'school', texto: 'Começar simples' }],
      nota: 'O Homepage não tem login próprio: por isso dois painéis, o da família e o seu.',
      criterios: ['Família não vê telas técnicas', 'Simples de montar agora', 'Login único'],
      opcoes: [
        { rotulo: 'Escolhida', nome: 'Login + regra do Caddy (fase 1)', escolhida: true, valores: [['sim', 'ok'], ['sim', 'ok'], ['depois, Authentik', 'meio']] },
        { rotulo: 'A', nome: 'Uma VLAN só para a família', valores: [['não sozinha: os apps são os mesmos', 'nao'], ['mais regras no seki', 'nao'], ['não', 'nao']], descartada: 'Os serviços são os mesmos para todos; a diferença é o login, não a rede.' },
        { rotulo: 'B', nome: 'Authentik desde o começo', valores: [['sim', 'ok'], ['mais uma peça agora', 'nao'], ['sim', 'ok']], descartada: 'Fica para a etapa 10 da trilha de DevOps, quando o básico estiver estável.' },
      ],
      ganhos: ['Telas técnicas protegidas sem mudar a rede', 'Família com biblioteca e fotos próprias'],
      custos: ['Dois painéis para manter', 'A regra precisa ser revista quando entrar um aparelho seu'],
      reavaliar: ['Quando o Authentik entrar'],
      fonte: 'Guia · seção 16 (família e administrador)', secaoGuia: '16',
    },
    pratica: {
      passos: [
        { titulo: 'Reservar os seus IPs', onde: ['Omada', 'Clients', 'seu celular', 'Use Fixed IP Address'], itens: ['Seu celular agora; o Mac na fase 3'], porque: 'A regra do Caddy precisa de IPs que não mudam.', conferir: { resultado: 'O celular sempre com o mesmo 192.168.30.x.' }, antes: 'IP qualquer.', depois: 'IP reservado.', foco: { no: 'meu', rotulo: 'IP reservado' } },
        { titulo: 'Regra do admin.lan', onde: ['Caddyfile', 'bloco admin.lan'], itens: ['Liberar só os seus IPs', 'Tratar o 192.168.10.21 (Tailscale) com cuidado'], porque: 'Quem não está na lista recebe 403, mesmo digitando o endereço.', conferir: { titulo: 'No celular da família', resultado: 'admin.lan responde 403.' }, antes: 'admin.lan aberto na rede.', depois: 'Só para você.', foco: { no: 'apps', rotulo: 'regra por IP' } },
        { titulo: 'Contas da família', onde: ['Jellyfin', 'Immich', 'Home Assistant'], itens: ['Usuário comum por pessoa', 'Home Assistant sem menus de configuração'], porque: 'Cada um vê o que é seu e não muda o que é da casa.', conferir: { resultado: 'Login da família sem telas de administração.' }, antes: 'Uma conta para todos.', depois: 'Uma conta por pessoa.', foco: { no: 'familia', rotulo: 'usuário comum' } },
      ],
    },
  },
  // 2 ─────────────────────────────────────────────────────────────
  {
    id: 'seguranca/fora', trilha: 'seguranca', n: 2, titulo: 'Entradas de fora: Tailscale e WireGuard', curto: 'Entradas de fora', sub: 'Redundância do acesso remoto', kanji: '裏口', nivel: 'Intermediário', minutos: 12,
    resumo: [
      'A entrada principal é o **Tailscale** no LXC rede, anunciando 192.168.10.0/24. O **sensei** anuncia a mesma rede como **reserva**: se o brabinho cair, o acesso de fora continua.',
      'A conta do Tailscale tem **dois fatores**, as **chaves dos servidores não expiram** e as **listas de acesso (ACL)** deixam familiares e visitas verem só o que precisam. Todo ano, os aparelhos antigos são removidos.',
      'O seki tem um **servidor WireGuard** próprio como entrada de reserva: funciona com o rack desligado, **mas só se a fibra der IP público**. Hoje a Você Telecom usa CGNAT; o perfil fica pronto no Vaultwarden para quando isso mudar.',
    ],
    acoes: ['Derrube uma peça abaixo e veja qual entrada sobra'],
    ligacoes: [
      { titulo: 'LXC rede', texto: 'Roteador de sub-rede principal do Tailscale.', host: 'rede' },
      { titulo: 'sensei', texto: 'Reserva: anuncia a mesma rede.', host: 'sensei' },
      { titulo: 'seki', texto: 'Servidor WireGuard de reserva (~393 Mb/s), depende de IP público.', host: 'seki' },
    ],
    exemplo: { titulo: 'As entradas', codigo: 'principal  Tailscale · LXC rede   192.168.10.0/24\nreserva    Tailscale · sensei     192.168.10.0/24\nemergência WireGuard · seki       só com IP público', nota: 'O limite real de velocidade de fora é o upload da fibra, não a VPN.' },
    especificacoes: [['Principal', 'Tailscale no LXC rede'], ['Reserva', 'Tailscale no sensei'], ['Emergência', 'WireGuard do seki (~393 Mb/s)'], ['Conta', 'dois fatores; chaves de servidor sem expirar'], ['Revisão', 'todo ano, remover aparelhos antigos']],
    chamada: { titulo: 'Nenhuma porta aberta', texto: 'O Tailscale atravessa o CGNAT saindo de dentro para fora: nada precisa ser aberto no seki.' },
    experimente: {
      titulo: 'O que sobra?', rotulo: 'Peça fora → entrada que funciona', de: { texto: 'celular na rua', cor: 'amber' }, para: { texto: 'casa', cor: 'indigo' },
      opcoes: [
        { nome: 'BRABINHO FORA', destaque: 'matcha', monitor: 'Tailscale', corta: 'rede', linhas: [{ ok: true, texto: 'O sensei anuncia a rota: o acesso continua' }, { ok: null, texto: 'Os nomes .lan dependem do AdGuard reserva no kura.' }] },
        { nome: 'RACK DESLIGADO', destaque: 'hanko', monitor: 'Tailscale', corta: 'sensei', linhas: [{ ok: false, texto: 'Nenhum Tailscale no ar' }, { ok: false, texto: 'WireGuard do seki: só com IP público, que a fibra não dá hoje' }] },
        { nome: 'TUDO NO AR', destaque: 'indigo', monitor: 'Tailscale', linhas: [{ ok: true, texto: 'LXC rede atende' }, { ok: null, texto: 'O sensei fica de reserva, sem fazer nada.' }] },
      ],
      comando: 'tailscale status',
    },
    quiz: { pergunta: 'Por que o WireGuard do seki não resolve hoje o acesso de fora?', opcoes: ['Porque é lento', 'Porque a fibra não entrega IP público (CGNAT)', 'Porque o seki não tem VPN'], certa: 1, explicacao: 'Com CGNAT, nenhuma conexão de fora chega ao seki; ele vira útil só se a fibra passar a ter IP público.' },
    conceitos: ['Roteador de sub-rede reserva', 'ACL do Tailscale', 'WireGuard depende de IP público'], fixado: 'Você sabe qual entrada sobra quando cada peça cai.',
    cena: { nos: [n('cel', 'celular', 350, 85, 'Celular na rua', ['4G', 'Tailscale ligado'], 'amber', 'esq'), n('seki', 'roteador', 350, 215, 'seki', ['WireGuard de reserva', 'CGNAT na fibra'], 'indigo', 'dir'), n('rede', 'servidor', 140, 345, 'LXC rede', ['principal', '10.0/24'], 'matcha', 'baixo'), n('sensei', 'servidor', 350, 372, 'sensei', ['reserva', '10.0/24'], 'matcha', 'baixo'), n('kura', 'servidor', 560, 345, 'kura', ['AdGuard reserva'], 'grafite', 'baixo')], ligas: [{ de: 'cel', para: 'seki', cor: 'amber', tronco: true }, { de: 'seki', para: 'rede', cor: 'matcha', tag: 'principal' }, { de: 'seki', para: 'sensei', cor: 'matcha', tag: 'reserva' }, { de: 'seki', para: 'kura', cor: 'grafite', tag: 'DNS reserva' }], rotuloTronco: 'TÚNEL', marcas: ['PORTAS ABERTAS: 0', 'ENTRADAS: 2 + 1', 'CONTA: 2 FATORES'] },
    decisao: {
      escolhido: 'Tailscale no LXC rede com reserva no sensei; WireGuard do seki só como emergência',
      data: '07/11/2026', adr: 'Guia · Perguntas',
      restricoes: [{ icone: 'public_off', texto: 'CGNAT na fibra e na Starlink' }, { icone: 'dns', texto: 'O brabinho pode cair' }, { icone: 'lock', texto: 'Nada exposto' }],
      nota: 'Pergunta de 07/11/2026: o seki tem WireGuard próprio (~390 Mb/s), que funciona mesmo com o rack desligado, desde que a fibra dê IP público.',
      criterios: ['Funciona com CGNAT', 'Sobrevive ao brabinho fora', 'Sobrevive ao rack desligado'],
      opcoes: [
        { rotulo: 'Escolhida', nome: 'Tailscale + reserva no sensei + WireGuard do seki', escolhida: true, valores: [['sim', 'ok'], ['sim (sensei)', 'ok'], ['só com IP público', 'meio']] },
        { rotulo: 'A', nome: 'Só o Tailscale no LXC rede', valores: [['sim', 'ok'], ['não', 'nao'], ['não', 'nao']], descartada: 'Com o brabinho fora, ninguém entra de fora.' },
        { rotulo: 'B', nome: 'Só o WireGuard do seki', valores: [['não', 'nao'], ['sim', 'ok'], ['sim', 'ok']], descartada: 'Com o CGNAT de hoje, não recebe conexão nenhuma.' },
      ],
      ganhos: ['Acesso de fora sem porta aberta', 'Uma falha não tira o acesso'],
      custos: ['Duas máquinas anunciando a mesma rota', 'Perfil de reserva parado até haver IP público'],
      reavaliar: ['Se a fibra passar a ter IP público fixo'],
      fonte: 'Manual (Tailscale e seki) e Guia · Perguntas (07/11/2026)', secaoGuia: '16',
    },
    pratica: {
      passos: [
        { titulo: 'Reserva no sensei', onde: ['sensei', 'Tailscale'], itens: ['Instalar o Tailscale', 'Anunciar 192.168.10.0/24'], porque: 'Se o brabinho cair, o acesso continua.', conferir: { comando: 'tailscale status', resultado: 'sensei com a rota 192.168.10.0/24' }, antes: 'Uma entrada só.', depois: 'Principal + reserva.', foco: { no: 'sensei', rotulo: 'reserva' } },
        { titulo: 'Proteger a conta', onde: ['Painel do Tailscale', 'Machines'], itens: ['Dois fatores na conta', 'Desativar a expiração da chave do LXC rede e do sensei', 'Aprovar as rotas'], porque: 'Chave expirada derruba o acesso sem aviso.', conferir: { resultado: 'Servidores com "Key expiry disabled".' }, antes: 'Chaves que expiram.', depois: 'Servidores sempre conectados.', foco: { no: 'rede', rotulo: 'chave sem expirar' } },
        { titulo: 'Listas de acesso', onde: ['Painel do Tailscale', 'Access controls'], itens: ['Familiares e visitas só com o que precisam'], porque: 'Entrar na tailnet não precisa dar acesso a tudo.', conferir: { resultado: 'O aparelho da família não abre o Proxmox de fora.' }, antes: 'Todos veem tudo.', depois: 'Cada um vê o seu.', foco: { no: 'rede', rotulo: 'ACL' } },
        { titulo: 'WireGuard do seki', onde: ['Omada', 'Settings', 'VPN', 'WireGuard'], itens: ['Criar o servidor e um perfil para o celular', 'Guardar o perfil no Vaultwarden'], porque: 'Fica pronto para quando houver IP público.', conferir: { resultado: 'Perfil salvo no Vaultwarden.' }, antes: '—', depois: 'Entrada de emergência preparada.', foco: { no: 'seki', rotulo: 'WireGuard' } },
      ],
    },
  },
  // 3 ─────────────────────────────────────────────────────────────
  {
    id: 'seguranca/vaultwarden', trilha: 'seguranca', n: 3, titulo: 'Vaultwarden: o cofre da casa', curto: 'Vaultwarden', sub: 'Senhas, tokens e a folha de emergência', kanji: '金庫', nivel: 'Intermediário', minutos: 12,
    resumo: [
      'O **Vaultwarden** (senhas.lan.exemplo.com.br) é um servidor compatível com o **Bitwarden**: você usa os apps oficiais apontando para a casa. Ele roda no LXC apps, atrás do Caddy (HTTPS obrigatório).',
      'Uma coleção **"Homelab"** só sua (senhas de administrador, token da Cloudflare, chaves do Tailscale, códigos de recuperação) e uma **"Família"** compartilhada (Wi-Fi, streaming). Cadastro aberto **desligado** depois de criar as contas.',
      'Os apps guardam uma **cópia criptografada**: com o servidor fora, as senhas continuam visíveis. A **senha mestra** só existe na sua cabeça e num envelope lacrado, junto da **folha de emergência** impressa.',
    ],
    acoes: ['Clique no cofre e nas cópias', 'Escolha um problema abaixo'],
    ligacoes: [
      { titulo: 'LXC apps', texto: 'Contêiner vaultwarden/server, no backup noturno.', host: 'brabinho' },
      { titulo: 'kura', texto: 'Exportação mensal criptografada no SSD de mídia.', host: 'kura' },
    ],
    exemplo: { titulo: 'compose.yml (trecho)', codigo: 'services:\n  vaultwarden:\n    image: vaultwarden/server\n    environment:\n      SIGNUPS_ALLOWED: "false"\n      ADMIN_TOKEN: ${ADMIN_TOKEN}\n    volumes:\n      - ./data:/data', nota: 'O ADMIN_TOKEN vem do .env, que não vai para o Git.' },
    especificacoes: [['Endereço', 'senhas.lan.exemplo.com.br'], ['Onde', 'LXC apps, atrás do Caddy'], ['Coleções', '"Homelab" (só você) e "Família"'], ['Backup', 'noturno (LXC apps) + exportação mensal criptografada'], ['Senha mestra', 'cabeça + envelope lacrado']],
    chamada: { titulo: 'Sem recuperação', texto: 'Se a senha mestra for perdida, o cofre não abre. Por isso o envelope e a folha de emergência impressa.' },
    experimente: {
      titulo: 'Deu problema', rotulo: 'Situação → o que acontece', de: { texto: 'app Bitwarden', cor: 'amber' }, para: { texto: 'Vaultwarden', cor: 'indigo' },
      opcoes: [
        { nome: 'SERVIDOR FORA', destaque: 'matcha', monitor: 'app Bitwarden', corta: 'apps', linhas: [{ ok: true, texto: 'As senhas salvas continuam aparecendo' }, { ok: false, texto: 'Não dá para criar novas até voltar' }] },
        { nome: 'NA RUA, SEM TAILSCALE', destaque: 'indigo', monitor: 'app Bitwarden', linhas: [{ ok: false, texto: 'Não sincroniza: o nome só existe em casa' }, { ok: null, texto: 'Ligue o Tailscale.' }] },
        { nome: 'SENHA MESTRA PERDIDA', destaque: 'hanko', monitor: 'app Bitwarden', linhas: [{ ok: false, texto: 'O cofre não abre' }, { ok: null, texto: 'Só o envelope lacrado resolve.' }] },
      ],
    },
    quiz: { pergunta: 'Onde fica a senha mestra do cofre?', opcoes: ['No próprio Vaultwarden', 'Na sua cabeça e num envelope lacrado', 'No repositório Git'], certa: 1, explicacao: 'Não há recuperação: a cópia física guardada junto da folha de emergência é a única saída.' },
    conceitos: ['Compatível com Bitwarden', 'Cópia criptografada no app', 'Folha de emergência'], fixado: 'Você sabe onde fica cada segredo da casa e o que fazer se o cofre falhar.',
    cena: { nos: [n('apps', 'servidor', 350, 85, 'Vaultwarden · LXC apps', ['senhas.lan', 'atrás do Caddy'], 'hanko', 'esq'), n('caddy', 'servidor', 350, 215, 'Caddy', ['HTTPS obrigatório'], 'indigo', 'dir'), n('cel', 'celular', 140, 345, 'App Bitwarden', ['cópia criptografada'], 'amber', 'baixo'), n('kura', 'servidor', 350, 372, 'kura · SSD de mídia', ['exportação mensal'], 'grafite', 'baixo'), n('folha', 'patch', 560, 345, 'Folha de emergência', ['impressa', 'envelope lacrado'], 'matcha', 'baixo')], ligas: [{ de: 'apps', para: 'caddy', cor: 'hanko', tronco: true }, { de: 'caddy', para: 'cel', cor: 'amber', tag: 'sincroniza' }, { de: 'apps', para: 'kura', cor: 'grafite', tag: 'todo mês' }, { de: 'apps', para: 'folha', cor: 'matcha', tag: 'impressa' }], rotuloTronco: 'HTTPS', marcas: ['COFRE: VAULTWARDEN', 'CADASTRO: FECHADO', 'MESTRA: OFFLINE'] },
    decisao: {
      escolhido: 'Vaultwarden no LXC apps com os apps do Bitwarden; senha mestra fora de qualquer sistema',
      data: '29/10/2026', adr: 'Guia · seção 16',
      restricoes: [{ icone: 'key', texto: 'Segredos fora do Git' }, { icone: 'family_restroom', texto: 'Senhas compartilhadas com a família' }, { icone: 'cloud_off', texto: 'Tudo em casa' }],
      nota: 'O que não é segredo (IPs, portas, modelos, números de série) fica no inventário do Git; o que é segredo, só no cofre.',
      criterios: ['Apps no celular e no navegador', 'Fica em casa', 'Funciona com o servidor fora'],
      opcoes: [
        { rotulo: 'Escolhida', nome: 'Vaultwarden + apps do Bitwarden', escolhida: true, valores: [['oficiais', 'ok'], ['sim', 'ok'], ['cópia no app', 'ok']] },
        { rotulo: 'A', nome: 'Senhas no Git ou em arquivo de texto', valores: [['não', 'nao'], ['sim', 'ok'], ['sim', 'ok']], descartada: 'Segredo no Git vaza com o repositório: regra do projeto é nunca.' },
        { rotulo: 'B', nome: 'Gerenciador na nuvem', valores: [['sim', 'ok'], ['não', 'nao'], ['sim', 'ok']], descartada: 'Os segredos da casa ficariam fora dela.' },
      ],
      ganhos: ['Um lugar só para todos os segredos', 'Família com as senhas da casa sem pedir'],
      custos: ['Senha mestra sem recuperação', 'Nomes .lan: fora de casa precisa do Tailscale'],
      reavaliar: ['Todo ano, na revisão de senhas e chaves'],
      fonte: 'Manual (Vaultwarden) e Guia · seções 8 e 16', secaoGuia: '16',
    },
    pratica: {
      passos: [
        { titulo: 'Subir o cofre', onde: ['Dockge', 'pilha vaultwarden'], itens: ['Imagem vaultwarden/server', 'ADMIN_TOKEN forte no .env', 'Pasta de dados no backup'], porque: 'O token abre o painel de administração: fica fora do Git.', conferir: { comando: 'docker ps | grep vaultwarden', resultado: 'Up' }, antes: '—', depois: 'Cofre no ar.', foco: { no: 'apps', rotulo: 'ADMIN_TOKEN no .env' } },
        { titulo: 'Contas e fechar o cadastro', onde: ['Vaultwarden', 'compose'], itens: ['Criar as contas da família', 'SIGNUPS_ALLOWED=false', 'Dois fatores em cada conta'], porque: 'Ninguém mais cria conta no cofre da casa.', conferir: { resultado: 'A tela de cadastro avisa que está desativado.' }, antes: 'Cadastro aberto.', depois: 'Só as contas da casa.', foco: { no: 'apps', rotulo: 'cadastro fechado' } },
        { titulo: 'Apps nos aparelhos', onde: ['Bitwarden', 'Auto-hospedado'], itens: ['URL https://senhas.lan.exemplo.com.br', 'Organização "Casa", coleções "Homelab" e "Família"'], porque: 'Os apps oficiais guardam a cópia criptografada.', conferir: { resultado: 'O app sincroniza em casa.' }, antes: '—', depois: 'Senhas em todos os aparelhos.', foco: { no: 'cel', rotulo: 'auto-hospedado' } },
        { titulo: 'Folha de emergência e exportação', onde: ['Vaultwarden', 'Tools', 'Export'], itens: ['Folha: IPs, senhas de administrador do seki, switches e Omada, suporte da Você Telecom, contrato da Starlink', 'Imprimir e guardar com a senha mestra', 'Exportação criptografada todo mês para o SSD de mídia'], porque: 'Se tudo cair, a folha traz a casa de volta.', conferir: { resultado: 'Folha impressa e exportação do mês no SSD de mídia.' }, antes: 'Segredos só no servidor.', depois: 'Cópia em papel e no SSD de mídia.', foco: { no: 'folha', rotulo: 'impressa' } },
      ],
    },
  },
  // 4 ─────────────────────────────────────────────────────────────
  {
    id: 'seguranca/git', trilha: 'seguranca', n: 4, titulo: 'O que nunca vai para o Git', curto: 'Segredos e Git', sub: '.env.example e o cofre', kanji: '秘密', nivel: 'Intermediário', minutos: 10,
    resumo: [
      'O repositório **"homelab"** guarda a receita da casa: o guia e o diário de bordo (docs), um **compose.yml** por serviço (kura e brabinho/apps), scripts do sensei e do ronin e, depois, o Ansible.',
      'O que **não é segredo** vai para o Git: IPs, portas, modelos, números de série e garantias. O que **é segredo** fica no **Vaultwarden**: senhas, o token da Cloudflare, as chaves do Tailscale, o ADMIN_TOKEN e a senha do NUT.',
      'No Git vai só o **.env.example**, o modelo das variáveis com valores vazios. O .env de verdade fica no servidor. Na etapa 10 da trilha de DevOps, entra o **SOPS** para guardar segredos criptografados.',
    ],
    acoes: ['Clique em cada pasta do repositório', 'Escolha um arquivo abaixo: vai ou não vai?'],
    ligacoes: [
      { titulo: 'brabinho/apps', texto: 'compose.yml de cada serviço do LXC apps.', host: 'brabinho' },
      { titulo: 'kura', texto: 'compose.yml dos apps do TrueNAS.', host: 'kura' },
    ],
    exemplo: { titulo: '.env.example', codigo: '# copie para .env e preencha com os valores do Vaultwarden\nCF_API_TOKEN=\nADMIN_TOKEN=\nNUT_USER=\nNUT_PASSWORD=', nota: 'Nomes das variáveis ilustrativos; o .env real nunca é enviado.' },
    especificacoes: [['Vai para o Git', 'compose.yml, Caddyfile, Quadlets, docs, inventário sem senhas'], ['Nunca vai', 'senhas, tokens, chaves, .env'], ['Modelo', '.env.example'], ['Segredos', 'Vaultwarden'], ['Depois', 'SOPS (etapa 10 da trilha de DevOps)']],
    chamada: { titulo: 'Repositório vazou?', texto: 'Se só há .env.example, vazam a estrutura e os IPs internos, que não abrem nada de fora. Um token no Git precisaria ser trocado na hora.' },
    experimente: {
      titulo: 'Vai ou não vai?', rotulo: 'Arquivo → Git', de: { texto: 'arquivo', cor: 'grafite' }, para: { texto: 'repositório homelab', cor: 'matcha' },
      opcoes: [
        { nome: 'COMPOSE.YML', destaque: 'matcha', monitor: 'git status', linhas: [{ ok: true, texto: 'Vai: é a receita do serviço' }, { ok: null, texto: 'Com ${VARIÁVEL} no lugar dos segredos.' }] },
        { nome: '.ENV', destaque: 'hanko', monitor: 'git status', linhas: [{ ok: false, texto: 'Nunca: tem os valores reais' }, { ok: null, texto: 'Fica no .gitignore; os valores vêm do Vaultwarden.' }] },
        { nome: 'TABELA DE IPS', destaque: 'indigo', monitor: 'git status', linhas: [{ ok: true, texto: 'Vai: não é segredo' }, { ok: null, texto: 'Inventário em docs, sem nenhuma senha.' }] },
      ],
      comando: 'git check-ignore -v .env',
    },
    quiz: { pergunta: 'Onde fica o token da API da Cloudflare?', opcoes: ['No Caddyfile, no Git', 'No Vaultwarden e no .env do servidor', 'No .env.example'], certa: 1, explicacao: 'O Caddyfile lê a variável; o valor só existe no .env do servidor e no cofre.' },
    conceitos: ['.env.example no Git', '.env fora do Git', 'Segredo no cofre'], fixado: 'Você sabe separar a receita da casa dos segredos dela.',
    cena: { nos: [n('git', 'nuvem', 350, 85, 'Repositório "homelab"', ['docs · compose · scripts', '.env.example'], 'matcha', 'esq'), n('apps', 'servidor', 350, 215, 'LXC apps', ['.env real', 'fora do Git'], 'hanko', 'dir'), n('docs', 'patch', 140, 345, 'docs', ['guia · diário · inventário'], 'matcha', 'baixo'), n('kura', 'servidor', 350, 372, 'kura', ['compose dos apps'], 'indigo', 'baixo'), n('cofre', 'servidor', 560, 345, 'Vaultwarden', ['tokens · senhas'], 'amber', 'baixo')], ligas: [{ de: 'git', para: 'apps', cor: 'matcha', tronco: true }, { de: 'git', para: 'docs', cor: 'matcha', tag: 'vai' }, { de: 'git', para: 'kura', cor: 'indigo', tag: 'vai' }, { de: 'cofre', para: 'apps', cor: 'amber', tag: 'valores do .env' }], rotuloTronco: 'RECEITA', marcas: ['SEGREDOS NO GIT: 0', 'MODELO: .ENV.EXAMPLE', 'COFRE: VAULTWARDEN'] },
    decisao: {
      escolhido: 'Git com a receita da casa e só o .env.example; segredos no Vaultwarden; SOPS depois',
      data: '29/10/2026', adr: 'Guia · seção 16',
      restricoes: [{ icone: 'code', texto: 'Toda configuração refazível do Git' }, { icone: 'key', texto: 'Nenhum segredo no repositório' }, { icone: 'school', texto: 'Trilha de DevOps' }],
      nota: 'Seção 16 do Guia: ".env.example: modelo das senhas. As senhas reais ficam no Vaultwarden, nunca no Git."',
      criterios: ['Refazer um serviço do zero', 'Risco se o repositório vazar', 'Esforço agora'],
      opcoes: [
        { rotulo: 'Escolhida', nome: '.env.example + Vaultwarden', escolhida: true, valores: [['sim, com o cofre', 'ok'], ['baixo', 'ok'], ['baixo', 'ok']] },
        { rotulo: 'A', nome: 'Segredos dentro do compose no Git', valores: [['sim', 'ok'], ['alto', 'nao'], ['nenhum', 'ok']], descartada: 'Qualquer vazamento do repositório entregaria as chaves da casa.' },
        { rotulo: 'B', nome: 'SOPS desde o começo', valores: [['sim', 'ok'], ['baixo', 'ok'], ['alto', 'nao']], descartada: 'Entra na etapa 10 da trilha de DevOps, depois do básico.' },
      ],
      ganhos: ['Repositório pode ser compartilhado sem medo', 'Qualquer serviço refeito do Git + cofre'],
      custos: ['Preencher o .env à mão em cada servidor'],
      reavaliar: ['Quando o SOPS entrar'],
      fonte: 'Guia · seções 16 e 19', secaoGuia: '16',
    },
    pratica: {
      passos: [
        { titulo: '.gitignore primeiro', onde: ['Repositório homelab', '.gitignore'], itens: ['.env', '**/.env', 'pastas de dados dos contêineres'], porque: 'O .gitignore tem que existir antes do primeiro .env.', conferir: { comando: 'git check-ignore -v .env', resultado: '.gitignore:1:.env	.env' }, antes: '.env pode ir junto.', depois: '.env nunca entra.', foco: { no: 'git', rotulo: '.gitignore' } },
        { titulo: '.env.example em cada serviço', onde: ['Pasta de cada serviço'], itens: ['Só os nomes das variáveis, sem valores', 'Comentário: "valores no Vaultwarden"'], porque: 'Quem refaz o serviço sabe o que preencher.', conferir: { resultado: '.env.example sem nenhum valor real.' }, antes: '—', depois: 'Modelo no Git.', foco: { no: 'docs', rotulo: '.env.example' } },
        { titulo: 'Conferir antes de enviar', onde: ['Terminal'], itens: ['Olhar o que vai no commit'], porque: 'Um token enviado precisa ser trocado na hora.', conferir: { comando: 'git diff --cached --name-only', resultado: 'Nenhum .env na lista' }, erro: 'Usar "git add ." sem olhar.', antes: '—', depois: 'Commit sem segredo.', foco: { no: 'apps', rotulo: '.env fica aqui' } },
      ],
    },
  },
  // 5 ─────────────────────────────────────────────────────────────
  {
    id: 'seguranca/atualizacoes', trilha: 'seguranca', n: 5, titulo: 'Atualizações sem susto: a janela mensal', curto: 'Atualizações', sub: 'Um por vez, com volta garantida', kanji: '更新', nivel: 'Intermediário', minutos: 10,
    resumo: [
      'Atualização é segurança, mas também é o que mais quebra a casa. Por isso existe a **janela mensal** (30 min): os serviços são atualizados **um por vez**, e só depois de **conferir o backup da noite**.',
      'Antes de mexer: **snapshot** da máquina no Proxmox e **backup do Omada**. O TrueNAS nunca é atualizado **no meio de uma replicação**. O **Omada Controller vem antes** dos firmwares.',
      'O **Diun** avisa quando sai versão nova de um contêiner, sem atualizar sozinho. Firmware do roteador e dos switches: **a cada 6 meses**, depois de ler as notas da versão.',
    ],
    acoes: ['Siga a ordem da janela', 'Escolha um jeito de atualizar abaixo'],
    ligacoes: [
      { titulo: 'brabinho', texto: 'apt update && apt full-upgrade na janela; snapshot antes.', host: 'brabinho' },
      { titulo: 'kura', texto: 'TrueNAS na janela, nunca durante a replicação.', host: 'kura' },
      { titulo: 'seki', texto: 'Firmware a cada 6 meses, depois do controller.', host: 'seki' },
    ],
    exemplo: { titulo: 'Rotina', codigo: 'todo dia    backups, snapshots, alertas (automático)\ntoda semana olhar alertas e espaço (5 min)\ntodo mês    atualizar serviços, um por vez (30 min)\n6 meses     firmware do roteador e dos switches\ntodo ano    revisar senhas e chaves', nota: 'Seção 7 do Guia (rotina de manutenção).' },
    especificacoes: [['Serviços', 'todo mês, um por vez'], ['Proxmox', 'apt full-upgrade na janela'], ['TrueNAS', 'na janela, fora da replicação'], ['Firmware', 'a cada 6 meses'], ['Avisos', 'Diun (contêineres) e TrueNAS (apps do kura)']],
    chamada: { titulo: 'Uma coisa por vez', texto: 'Regra do Manual: mude uma coisa por vez e nunca a porta pela qual você está conectado.' },
    experimente: {
      titulo: 'Atualizar o Proxmox', rotulo: 'Preparo → se der errado', de: { texto: 'janela', cor: 'amber' }, para: { texto: 'brabinho', cor: 'indigo' },
      opcoes: [
        { nome: 'COM SNAPSHOT', destaque: 'matcha', monitor: 'Proxmox', linhas: [{ ok: true, texto: 'Deu errado? Volta ao snapshot em minutos' }, { ok: null, texto: 'O backup da noite foi conferido antes.' }] },
        { nome: 'SEM SNAPSHOT', destaque: 'hanko', monitor: 'Proxmox', corta: 'brabinho', linhas: [{ ok: false, texto: 'Deu errado? Restaurar do backup, mais lento' }, { ok: null, texto: 'Simulação: perde o que mudou desde 01h00.' }] },
        { nome: 'TUDO JUNTO', destaque: 'indigo', monitor: 'Proxmox', linhas: [{ ok: false, texto: 'Três coisas mudaram: qual quebrou?' }, { ok: null, texto: 'Um por vez é mais lento, mas mostra a causa.' }] },
      ],
      comando: 'apt update && apt full-upgrade',
    },
    quiz: { pergunta: 'O que vem primeiro: o Omada Controller ou o firmware do seki?', opcoes: ['O firmware do seki', 'O Omada Controller', 'Tanto faz'], certa: 1, explicacao: 'O Manual manda atualizar o controller antes dos firmwares, na janela mensal.' },
    conceitos: ['Janela mensal', 'Snapshot antes', 'Um por vez'], fixado: 'Você sabe atualizar a casa sem perder o caminho de volta.',
    cena: { nos: [n('seki', 'roteador', 350, 85, 'seki', ['firmware: 6 meses'], 'indigo', 'esq'), n('rede', 'servidor', 350, 215, 'Omada Controller', ['antes dos firmwares'], 'matcha', 'dir'), n('brabinho', 'servidor', 140, 345, 'brabinho', ['snapshot → apt'], 'indigo', 'baixo'), n('kura', 'servidor', 350, 372, 'kura', ['fora da replicação'], 'indigo', 'baixo'), n('apps', 'servidor', 560, 345, 'LXC apps', ['Diun avisa · um por vez'], 'hanko', 'baixo')], ligas: [{ de: 'rede', para: 'seki', cor: 'matcha', tronco: true }, { de: 'rede', para: 'brabinho', cor: 'indigo', tag: '1 · backup ok' }, { de: 'rede', para: 'kura', cor: 'indigo', tag: '2' }, { de: 'rede', para: 'apps', cor: 'hanko', tag: '3 · um por vez' }], rotuloTronco: 'CONTROLLER 1º', marcas: ['JANELA: MENSAL', 'FIRMWARE: 6 MESES', 'UM POR VEZ'] },
    decisao: {
      escolhido: 'Janela mensal, um por vez, com snapshot e backup conferido antes; nada atualiza sozinho',
      data: '31/10/2026', adr: 'Guia · seções 7 e 22',
      restricoes: [{ icone: 'family_restroom', texto: 'A família usa tudo todo dia' }, { icone: 'shield', texto: 'Falhas de segurança precisam de correção' }, { icone: 'schedule', texto: '30 minutos por mês' }],
      nota: 'Na auditoria de 31/10/2026 entrou o Diun: avisa quando sai versão nova de uma imagem, sem atualizar sozinho.',
      criterios: ['Saber o que quebrou', 'Volta rápida', 'Esforço'],
      opcoes: [
        { rotulo: 'Escolhida', nome: 'Janela mensal, um por vez', escolhida: true, valores: [['sim', 'ok'], ['snapshot', 'ok'], ['30 min por mês', 'meio']] },
        { rotulo: 'A', nome: 'Atualização automática dos contêineres', valores: [['não', 'nao'], ['depende', 'meio'], ['nenhum', 'ok']], descartada: 'Um serviço pode quebrar no meio do dia sem ninguém saber por quê.' },
        { rotulo: 'B', nome: 'Só quando der problema', valores: [['—', 'meio'], ['—', 'meio'], ['nenhum', 'ok']], descartada: 'Falhas de segurança conhecidas ficariam abertas por meses.' },
      ],
      ganhos: ['Causa clara quando algo quebra', 'Sempre com caminho de volta'],
      custos: ['Uma janela por mês na agenda'],
      reavaliar: ['Se sair uma falha grave: atualizar fora da janela, com o mesmo cuidado'],
      fonte: 'Guia · seções 7 e 22; Manual (seki, Omada, Proxmox, TrueNAS)', secaoGuia: '7',
    },
    pratica: {
      passos: [
        { titulo: 'Conferir os backups da noite', onde: ['Uptime Kuma', 'Proxmox', 'TrueNAS'], itens: ['Backup do brabinho (01h00) concluído', 'Replicação dados → midia concluída'], porque: 'Só se mexe com a volta garantida.', conferir: { resultado: 'Todos os avisos de backup verdes.' }, antes: '—', depois: 'Volta garantida.', foco: { no: 'kura', rotulo: 'backup ok' } },
        { titulo: 'Snapshot e atualização do Proxmox', onde: ['Proxmox', 'máquina', 'Snapshots'], itens: ['Snapshot da máquina que vai mudar', 'apt update && apt full-upgrade no host'], porque: 'O snapshot volta em minutos.', conferir: { comando: 'pveversion', resultado: 'versão nova' }, antes: 'Versão antiga.', depois: 'Atualizado, com volta.', foco: { no: 'brabinho', rotulo: 'snapshot antes' } },
        { titulo: 'Contêineres um por vez', onde: ['Dockge', 'pilha', 'Update'], itens: ['Só os que o Diun avisou', 'Conferir cada um antes do próximo'], porque: 'Se algo quebrar, você sabe qual foi.', conferir: { resultado: 'Uptime Kuma verde depois de cada um.' }, antes: '—', depois: 'Contêineres em dia.', foco: { no: 'apps', rotulo: 'um por vez' } },
        { titulo: 'Rede: controller, depois firmware', onde: ['Omada', 'Settings', 'Maintenance'], itens: ['Exportar o backup do Omada', 'Atualizar o controller', 'A cada 6 meses: firmware do seki e do hashi, depois de ler as notas'], porque: 'Firmware novo pode exigir controller novo.', conferir: { resultado: 'Aparelhos "Connected" no Omada e internet no ar.' }, antes: '—', depois: 'Rede atualizada.', foco: { no: 'seki', rotulo: 'firmware: 6 meses' } },
      ],
    },
  },
  // 6 ─────────────────────────────────────────────────────────────
  {
    id: 'seguranca/opnsense', trilha: 'seguranca', n: 6, titulo: 'OPNsense no laboratório (VLAN 50)', curto: 'OPNsense', sub: 'Firewall para aprender sem risco', kanji: '砦', nivel: 'Avançado', minutos: 14,
    resumo: [
      'O laboratório vive na **VLAN 50**, que só existe nos michi. O **OPNsense** (VM mon, 2 GB) tem uma placa na **VLAN 10** (192.168.10.24, saída pela internet do seki) e outra na **VLAN 50** (192.168.50.1, gateway do laboratório).',
      'Regra principal: o laboratório **só acessa a internet**. O próprio OPNsense **bloqueia 192.168.0.0/16**, menos o painel dele. O DNS do laboratório é o **Unbound**, encaminhando para a Cloudflare.',
      'Ali se pratica regras, NAT, **IDS/IPS com Suricata**, **CrowdSec**, WireGuard e logs no Grafana. Liga só pelo botão **"Laboratório"** do Home Assistant: desligar o laboratório não pode derrubar nada da casa.',
    ],
    acoes: ['Siga o pacote de uma VM do laboratório', 'Tente alcançar a casa abaixo'],
    ligacoes: [
      { titulo: 'VM mon · brabinho', texto: 'Placa 1 sem tag (VLAN 10) e placa 2 com tag 50.', host: 'brabinho' },
      { titulo: 'seki', texto: 'Não conhece a VLAN 50: vê só o 192.168.10.24.', host: 'seki' },
    ],
    exemplo: { titulo: 'Regras na interface do laboratório', codigo: 'ação   origem          destino          observação\npass   LAB net         firewall (painel) acesso ao OPNsense\nblock  LAB net         192.168.0.0/16   nada da casa\npass   LAB net         any              só a internet', nota: 'O OPNsense lê as regras de cima para baixo: o bloqueio vem antes da liberação geral.' },
    especificacoes: [['VM', 'mon · 2 GB · brabinho'], ['Fora', '192.168.10.24 (VLAN 10)'], ['Dentro', '192.168.50.1 (VLAN 50)'], ['DNS', 'Unbound → Cloudflare'], ['Estudo', 'regras, NAT, Suricata, CrowdSec, WireGuard'], ['Liga', 'botão "Laboratório" no Home Assistant']],
    chamada: { titulo: 'O firewall da casa continua sendo o seki', texto: 'Se o brabinho reiniciar, só o laboratório fica sem internet.' },
    experimente: {
      titulo: 'Uma VM do laboratório tenta…', rotulo: 'Destino → regra do OPNsense', de: { texto: 'VM lab · VLAN 50', cor: 'hanko' }, para: { texto: 'OPNsense', cor: 'amber' },
      opcoes: [
        { nome: 'A INTERNET', destaque: 'matcha', monitor: 'OPNsense · Live log', linhas: [{ ok: true, texto: 'pass · sai por 192.168.10.24 e pelo seki' }, { ok: null, texto: 'O seki vê só o OPNsense, não a VM.' }] },
        { nome: 'O KURA', destaque: 'hanko', monitor: 'OPNsense · Live log', corta: 'kura', linhas: [{ ok: false, texto: 'block · 192.168.10.10 está em 192.168.0.0/16' }, { ok: null, texto: 'O laboratório não enxerga a casa.' }] },
        { nome: 'O PAINEL DO OPNSENSE', destaque: 'indigo', monitor: 'OPNsense · Live log', linhas: [{ ok: true, texto: 'pass · exceção da regra' }, { ok: null, texto: 'Única porta da casa aberta para o laboratório.' }] },
      ],
      comando: 'curl -m 5 http://192.168.10.10',
    },
    quiz: { pergunta: 'O que acontece com a casa se a VM mon for desligada?', opcoes: ['A casa fica sem internet', 'Nada: só o laboratório perde a internet', 'O seki perde as VLANs'], certa: 1, explicacao: 'O OPNsense cuida só da VLAN 50; o firewall da casa é o seki.' },
    conceitos: ['Firewall em VM', 'Bloquear 192.168.0.0/16', 'IDS/IPS'], fixado: 'Você sabe montar um firewall de verdade sem arriscar a casa.',
    cena: { nos: [n('seki', 'roteador', 350, 85, 'seki', ['firewall da casa', 'não conhece a VLAN 50'], 'indigo', 'esq'), n('mon', 'servidor', 350, 215, 'OPNsense · VM mon', ['.10.24 fora', '.50.1 dentro'], 'amber', 'dir'), n('lab', 'servidor', 140, 345, 'VM lab', ['VLAN 50', 'Forgejo · testes'], 'hanko', 'baixo'), n('k3s', 'servidor', 350, 372, 'k3s no ronin', ['VLAN 50 · fase 4'], 'hanko', 'baixo'), n('kura', 'servidor', 560, 345, 'kura', ['192.168.10.10', 'bloqueado'], 'grafite', 'baixo')], ligas: [{ de: 'seki', para: 'mon', cor: 'indigo', tronco: true }, { de: 'mon', para: 'lab', cor: 'hanko', tag: 'gateway .50.1' }, { de: 'mon', para: 'k3s', cor: 'hanko', tag: 'VLAN 50' }, { de: 'mon', para: 'kura', cor: 'grafite', tag: 'block' }], rotuloTronco: 'VLAN 10', marcas: ['LAB: VLAN 50', 'BLOQUEIO: 192.168.0.0/16', 'LIGA: SOB DEMANDA'] },
    decisao: {
      escolhido: 'OPNsense numa VM do brabinho cuidando só da VLAN 50; o seki segue como firewall da casa',
      data: '04/11/2026', adr: 'Guia · Perguntas',
      restricoes: [{ icone: 'wifi', texto: 'A casa não pode depender do laboratório' }, { icone: 'memory', texto: 'brabinho perto do limite' }, { icone: 'savings', texto: 'Sem compra' }],
      nota: 'Aprovado e implementado em 04/11/2026: 2 núcleos e 2 a 4 GB, VLAN 50 nova, sem compra: as VLANs passam por etiqueta na porta que o EQ14 já usa.',
      criterios: ['Se o brabinho cair', 'Firewall de verdade', 'Memória'],
      opcoes: [
        { rotulo: 'Escolhida', nome: 'OPNsense só no laboratório', escolhida: true, valores: [['casa segue', 'ok'], ['sim', 'ok'], ['2 GB, sob demanda', 'meio']] },
        { rotulo: 'A', nome: 'OPNsense como roteador da casa', valores: [['casa sem internet', 'nao'], ['sim', 'ok'], ['sempre ligado', 'nao']], descartada: 'Um reinício do brabinho derrubaria a casa.' },
        { rotulo: 'B', nome: 'Aparelho de firewall dedicado', valores: [['casa segue', 'ok'], ['sim', 'ok'], ['compra', 'nao']], descartada: 'Exigiria compra e porta nos switches, que estão contadas.' },
      ],
      ganhos: ['Um lugar para errar à vontade', 'Suricata e CrowdSec na prática'],
      custos: ['Com o laboratório ligado, o brabinho fica perto do limite de memória'],
      reavaliar: ['Se o laboratório precisar ficar sempre ligado'],
      fonte: 'Manual (Laboratório) e Guia · seções 3, 19 e Perguntas (04/11/2026)', secaoGuia: '19',
    },
    pratica: {
      passos: [
        { titulo: 'Criar a VM mon', onde: ['Proxmox', 'Create VM', 'ISO do OPNsense'], tabela: { colunas: ['Placa', 'Ponte', 'Tag', 'IP'], linhas: [['1 (WAN)', 'vmbr0', '—', '192.168.10.24'], ['2 (LAN)', 'vmbr0', '50', '192.168.50.1/24']] }, porque: 'Uma perna na casa para sair, outra no laboratório para cuidar.', conferir: { resultado: 'Painel do OPNsense em 192.168.10.24.' }, antes: 'Sem laboratório.', depois: 'OPNsense no ar.', foco: { no: 'mon', rotulo: 'duas placas' } },
        { titulo: 'DHCP e DNS do laboratório', onde: ['OPNsense', 'Services', 'DHCPv4', 'Unbound DNS'], itens: ['DHCP na VLAN 50', 'Unbound encaminhando para a Cloudflare'], porque: 'O laboratório não usa o AdGuard da casa.', conferir: { titulo: 'Numa VM lab', comando: 'ip -4 addr', resultado: 'inet 192.168.50.x/24' }, antes: 'VM sem rede.', depois: 'VM com IP e DNS.', foco: { no: 'lab', rotulo: '192.168.50.x' } },
        { titulo: 'A regra principal', onde: ['OPNsense', 'Firewall', 'Rules', 'LAN'], itens: ['pass para o painel do OPNsense', 'block para 192.168.0.0/16', 'pass para a internet'], porque: 'O laboratório não pode enxergar a casa.', conferir: { titulo: 'Numa VM lab', comando: 'curl -m 5 http://192.168.10.10', resultado: 'tempo esgotado (bloqueado)' }, erro: 'Pôr o "pass any" antes do bloqueio.', antes: 'Laboratório enxerga a casa.', depois: 'Só a internet.', foco: { no: 'kura', rotulo: 'block' } },
        { titulo: 'Suricata e CrowdSec', onde: ['OPNsense', 'Services', 'Intrusion Detection'], itens: ['Suricata no modo detecção primeiro', 'CrowdSec', 'Logs no Grafana'], porque: 'Ver os alertas antes de bloquear evita derrubar o próprio laboratório.', conferir: { resultado: 'Alertas aparecendo no painel.' }, antes: '—', depois: 'IDS rodando.', foco: { no: 'mon', rotulo: 'IDS' } },
      ],
    },
  },
];
