// Trilha "DevOps": 6 lições com a decisão (Por que assim) e a configuração (Na prática). 10/11/2026.
// Fonte: Guia do homelab (seções 4, 16, 19 e 22) e Manual (Monitoramento e alertas, Laboratório, ronin).

import type { Licao } from '../guias';

type Forma = 'roteador' | 'switch' | 'servidor' | 'lampada' | 'celular' | 'tv' | 'nuvem' | 'patch';
type Cor = 'indigo' | 'amber' | 'matcha' | 'hanko' | 'grafite';
const n = (id: string, forma: Forma, x: number, y: number, titulo: string, linhas: string[], cor: Cor, lado: 'esq' | 'dir' | 'baixo') => ({ id, forma, x, y, titulo, linhas, cor, lado });

export const LICOES_DEVOPS: Licao[] = [
  // 1 ─────────────────────────────────────────────────────────────
  {
    id: 'devops/forgejo', trilha: 'devops', n: 1, titulo: 'Git e Forgejo em casa', curto: 'Git e Forgejo', sub: 'O repositório "homelab"', kanji: '記録', nivel: 'Intermediário', minutos: 12,
    resumo: [
      'Toda a configuração da casa vive no repositório **"homelab"**: docs (guia e **diário de bordo**), um **compose.yml** por serviço do kura e do brabinho/apps, scripts do sensei e do ronin, o **Ansible** e o **.env.example**.',
      'O **Forgejo** é o Git próprio, numa **VM lab** no brabinho, na **VLAN 50**, ligado sob demanda. A trilha de DevOps também aceita **um GitHub privado** no lugar dele.',
      'O **diário de bordo** anota toda mudança com data e motivo. É o primeiro lugar para olhar quando algo quebra: **o que mudou antes do problema?**',
    ],
    acoes: ['Clique no repositório e nas pastas'],
    ligacoes: [
      { titulo: 'brabinho · VM lab', texto: 'Forgejo na VLAN 50, sob demanda.', host: 'brabinho' },
    ],
    exemplo: { titulo: 'Repositório "homelab"', codigo: 'docs/            guia, diário de bordo, inventário (sem senhas)\nkura/            um compose.yml por serviço\nbrabinho/apps/   um compose.yml por serviço\nsensei/ ronin/   scripts, Quadlets e configurações\nansible/         configuração por código\n.env.example     modelo das variáveis (sem valores)', nota: 'Seção 16 do Guia.' },
    especificacoes: [['Repositório', '"homelab"'], ['Servidor', 'Forgejo (VM lab, VLAN 50) ou GitHub privado'], ['Diário', 'toda mudança, com data e motivo'], ['Segredos', 'nunca: Vaultwarden'], ['Etapa da trilha', '3 de 11']],
    chamada: { titulo: 'O Forgejo também é laboratório', texto: 'Na VLAN 50, atrás do OPNsense: desligar o laboratório não derruba nada da casa.' },
    experimente: {
      titulo: 'Algo quebrou', rotulo: 'Onde olhar → resposta', de: { texto: 'problema', cor: 'hanko' }, para: { texto: 'repositório', cor: 'matcha' },
      opcoes: [
        { nome: 'DIÁRIO DE BORDO', destaque: 'matcha', monitor: 'git log', linhas: [{ ok: true, texto: 'Mostra o que mudou antes do problema' }, { ok: null, texto: 'Data e motivo de cada mudança.' }] },
        { nome: 'GIT DIFF', destaque: 'indigo', monitor: 'git diff', linhas: [{ ok: true, texto: 'Mostra a linha exata que mudou no compose' }, { ok: null, texto: 'Volta é um git revert.' }] },
        { nome: 'SEM REPOSITÓRIO', destaque: 'hanko', monitor: '—', corta: 'git', linhas: [{ ok: false, texto: 'Ninguém lembra o que mudou' }, { ok: null, texto: 'Refazer de memória.' }] },
      ],
      comando: 'git log --oneline -- brabinho/apps',
    },
    quiz: { pergunta: 'Qual é a primeira pergunta quando algo quebra?', opcoes: ['Quem foi?', 'O que mudou antes do problema?', 'Qual o preço?'], certa: 1, explicacao: 'O diário de bordo e o histórico do Git respondem isso.' },
    conceitos: ['Configuração versionada', 'Diário de bordo', 'Git próprio'], fixado: 'Você sabe onde está a receita da casa e como achar o que mudou.',
    cena: { nos: [n('git', 'nuvem', 350, 85, 'Repositório "homelab"', ['Forgejo ou GitHub privado'], 'matcha', 'esq'), n('lab', 'servidor', 350, 215, 'VM lab · Forgejo', ['VLAN 50'], 'hanko', 'dir'), n('docs', 'patch', 140, 345, 'docs/', ['guia · diário'], 'matcha', 'baixo'), n('apps', 'servidor', 350, 372, 'brabinho/apps/', ['compose.yml'], 'indigo', 'baixo'), n('kura', 'servidor', 560, 345, 'kura/', ['compose.yml'], 'indigo', 'baixo')], ligas: [{ de: 'git', para: 'lab', cor: 'matcha', tronco: true }, { de: 'git', para: 'docs', cor: 'matcha', tag: 'diário' }, { de: 'git', para: 'apps', cor: 'indigo', tag: 'receitas' }, { de: 'git', para: 'kura', cor: 'indigo', tag: 'receitas' }], rotuloTronco: 'GIT', marcas: ['REPO: HOMELAB', 'DIÁRIO: SEMPRE', 'SEGREDOS: NUNCA'] },
    decisao: {
      escolhido: 'Repositório "homelab" no Forgejo da casa (VM lab, VLAN 50), com diário de bordo',
      data: '04/11/2026', adr: 'Guia · seção 19',
      restricoes: [{ icone: 'code', texto: 'Tudo refazível do Git' }, { icone: 'school', texto: 'Aprender CI depois' }, { icone: 'memory', texto: 'brabinho perto do limite' }],
      nota: 'Etapa 3 da trilha de DevOps: "Git: toda a configuração no Forgejo (ou num GitHub privado)."',
      criterios: ['Fica em casa', 'CI própria', 'Memória'],
      opcoes: [
        { rotulo: 'Escolhida', nome: 'Forgejo na VLAN 50', escolhida: true, valores: [['sim', 'ok'], ['Forgejo Actions', 'ok'], ['sob demanda', 'meio']] },
        { rotulo: 'A', nome: 'GitHub privado', valores: [['não', 'meio'], ['sim', 'ok'], ['nenhuma', 'ok']], descartada: 'Também vale pela trilha; o Forgejo ensina a hospedar o próprio Git.' },
        { rotulo: 'B', nome: 'Sem Git', valores: [['—', 'meio'], ['não', 'nao'], ['nenhuma', 'ok']], descartada: 'Nada seria refazível nem rastreável.' },
      ],
      ganhos: ['A casa pode ser refeita do repositório', 'Histórico de cada mudança'],
      custos: ['O Forgejo pesa no brabinho quando ligado'],
      reavaliar: ['Se a memória do brabinho não comportar o laboratório'],
      fonte: 'Guia · seções 16 e 19; Manual (Laboratório)', secaoGuia: '19',
    },
    pratica: {
      passos: [
        { titulo: 'Criar a VM do Forgejo', onde: ['Proxmox', 'Create VM', 'VLAN 50'], itens: ['Placa na vmbr0 com tag 50'], porque: 'O Forgejo fica no laboratório, atrás do OPNsense.', conferir: { resultado: 'O Forgejo abre por 192.168.50.x.' }, antes: '—', depois: 'Git próprio.', foco: { no: 'lab', rotulo: 'VLAN 50' } },
        { titulo: 'Estrutura do repositório', onde: ['Forgejo', 'novo repositório "homelab"'], itens: ['docs, kura, brabinho/apps, sensei, ronin, ansible', '.gitignore com .env antes do primeiro commit'], porque: 'A mesma estrutura do Guia, sem segredos.', conferir: { comando: 'git ls-files | head', resultado: 'pastas da estrutura, nenhum .env' }, antes: '—', depois: 'Repositório organizado.', foco: { no: 'git', rotulo: 'estrutura' } },
        { titulo: 'Diário de bordo', onde: ['docs/diario.md'], itens: ['Uma linha por mudança: data, o quê, por quê'], porque: 'Responde "o que mudou antes do problema?".', conferir: { resultado: 'Cada mudança da semana anotada.' }, antes: 'Memória.', depois: 'Histórico escrito.', foco: { no: 'docs', rotulo: 'diário' } },
      ],
    },
  },
  // 2 ─────────────────────────────────────────────────────────────
  {
    id: 'devops/iac', trilha: 'devops', n: 2, titulo: 'Configuração como código: Ansible e OpenTofu', curto: 'Configuração como código', sub: 'Descrever, não clicar', kanji: '設計', nivel: 'Avançado', minutos: 12,
    resumo: [
      'Clicar num painel funciona uma vez; **descrever em arquivo** funciona sempre. Na trilha, o **Ansible** configura os servidores por código (etapa 4) e o **OpenTofu** cria as VMs do Proxmox por código (etapa 5).',
      'O que já é código no projeto: os **compose.yml** do Dockge, os **Quadlets** do ronin, o **Caddyfile** e os YAML do **Homepage**, todos no repositório "homelab".',
      'A ideia é poder **refazer uma máquina do zero**: o repositório diz o que instalar e como configurar, e o Vaultwarden fornece os segredos.',
    ],
    acoes: ['Compare clicar e descrever abaixo'],
    ligacoes: [
      { titulo: 'brabinho', texto: 'Alvo do Ansible e do OpenTofu (API do Proxmox).', host: 'brabinho' },
    ],
    exemplo: { titulo: 'Playbook do Ansible (ilustrativo)', codigo: '- hosts: brabinho\n  become: true\n  tasks:\n    - name: nut-client instalado\n      ansible.builtin.apt:\n        name: nut-client\n        state: present', nota: 'O mesmo arquivo roda de novo sem estragar nada: só muda o que estiver diferente.' },
    especificacoes: [['Ansible', 'configura servidores (etapa 4)'], ['OpenTofu', 'cria VMs do Proxmox (etapa 5)'], ['Já é código', 'compose, Quadlets, Caddyfile, Homepage'], ['Segredos', 'Vaultwarden; SOPS na etapa 10'], ['Onde roda', 'do seu computador ou do runner']],
    chamada: { titulo: 'Rodar duas vezes não estraga', texto: 'Ferramentas de configuração descrevem o estado final: se já está certo, não fazem nada.' },
    experimente: {
      titulo: 'O brabinho morreu', rotulo: 'Como foi configurado → como refazer', de: { texto: 'EQ14 novo', cor: 'amber' }, para: { texto: 'brabinho de volta', cor: 'matcha' },
      opcoes: [
        { nome: 'TUDO EM CÓDIGO', destaque: 'matcha', monitor: 'ansible-playbook', linhas: [{ ok: true, texto: 'Rodar os arquivos e restaurar os dados' }, { ok: null, texto: 'Mesma máquina, sem lembrar de nada.' }] },
        { nome: 'SÓ BACKUP', destaque: 'indigo', monitor: 'Proxmox', linhas: [{ ok: true, texto: 'Restaurar as VMs do backup' }, { ok: null, texto: 'Funciona, mas o host do Proxmox é refeito à mão.' }] },
        { nome: 'TUDO NO CLIQUE', destaque: 'hanko', monitor: '—', corta: 'brabinho', linhas: [{ ok: false, texto: 'Refazer de memória' }, { ok: null, texto: 'Algo sempre fica para trás.' }] },
      ],
      comando: 'ansible-playbook -i inventario.yml site.yml --check',
    },
    quiz: { pergunta: 'O que o OpenTofu faz na trilha?', opcoes: ['Configura os pacotes', 'Cria as VMs do Proxmox por código', 'Faz backup'], certa: 1, explicacao: 'Ansible configura; OpenTofu cria a infraestrutura (VMs).' },
    conceitos: ['Estado desejado', 'Idempotência', 'Refazer do zero'], fixado: 'Você sabe por que descrever em arquivo é melhor que clicar.',
    cena: { nos: [n('git', 'nuvem', 350, 85, 'Repositório "homelab"', ['ansible/ · tofu/'], 'matcha', 'esq'), n('pc', 'celular', 350, 215, 'Seu computador', ['roda os arquivos'], 'amber', 'dir'), n('brabinho', 'servidor', 140, 345, 'brabinho', ['Ansible configura'], 'indigo', 'baixo'), n('vms', 'servidor', 350, 372, 'VMs do Proxmox', ['OpenTofu cria'], 'hanko', 'baixo'), n('cofre', 'servidor', 560, 345, 'Vaultwarden', ['segredos'], 'grafite', 'baixo')], ligas: [{ de: 'git', para: 'pc', cor: 'matcha', tronco: true }, { de: 'pc', para: 'brabinho', cor: 'indigo', tag: 'SSH' }, { de: 'pc', para: 'vms', cor: 'hanko', tag: 'API' }, { de: 'cofre', para: 'pc', cor: 'grafite', tag: 'segredos' }], rotuloTronco: 'CÓDIGO', marcas: ['ANSIBLE: ETAPA 4', 'OPENTOFU: ETAPA 5', 'CLIQUE: SÓ PARA APRENDER'] },
    decisao: {
      escolhido: 'Ansible para configurar e OpenTofu para criar VMs, depois do básico funcionando à mão',
      data: '29/10/2026', adr: 'Guia · seção 19',
      restricoes: [{ icone: 'school', texto: 'Aprender passo a passo' }, { icone: 'restart_alt', texto: 'Refazer máquinas do zero' }, { icone: 'key', texto: 'Segredos fora do Git' }],
      nota: 'Etapas 4 e 5 da trilha: "Ansible: configurar os servidores por código, em vez de clicar. OpenTofu: criar as VMs do Proxmox por código."',
      criterios: ['Refazer do zero', 'Curva de aprendizado', 'Já usado no projeto'],
      opcoes: [
        { rotulo: 'Escolhida', nome: 'Ansible + OpenTofu, por etapas', escolhida: true, valores: [['sim', 'ok'], ['gradual', 'ok'], ['compose e Quadlets já são código', 'ok']] },
        { rotulo: 'A', nome: 'Só clicar nos painéis', valores: [['não', 'nao'], ['nenhuma', 'ok'], ['—', 'meio']], descartada: 'Bom para aprender o que cada tela faz, ruim para refazer.' },
        { rotulo: 'B', nome: 'Tudo em código desde o primeiro dia', valores: [['sim', 'ok'], ['íngreme', 'nao'], ['—', 'meio']], descartada: 'Primeiro entender à mão; depois descrever.' },
      ],
      ganhos: ['Máquinas refeitas sem lembrar de nada', 'Mudanças revisáveis no Git'],
      custos: ['Mais tempo para escrever do que para clicar, no começo'],
      reavaliar: ['Quando a casa estiver estável: etapa 4 da trilha'],
      fonte: 'Guia · seções 16 e 19', secaoGuia: '19',
    },
    pratica: {
      passos: [
        { titulo: 'Inventário', onde: ['ansible/inventario.yml'], itens: ['kura, brabinho, sensei e ronin pelos IPs da tabela'], porque: 'O Ansible precisa saber em quem mexer.', conferir: { comando: 'ansible all -i inventario.yml -m ping', resultado: 'pong de cada máquina' }, antes: '—', depois: 'Máquinas alcançáveis.', foco: { no: 'brabinho', rotulo: 'inventário' } },
        { titulo: 'Primeiro playbook', onde: ['ansible/site.yml'], itens: ['Algo pequeno: nut-client no brabinho'], porque: 'Começar pelo que já foi feito à mão e comparar.', conferir: { comando: 'ansible-playbook -i inventario.yml site.yml --check', resultado: 'changed=0 se já estiver certo' }, antes: 'Configuração à mão.', depois: 'Configuração descrita.', foco: { no: 'pc', rotulo: '--check' } },
        { titulo: 'Uma VM pelo OpenTofu', onde: ['tofu/', 'provedor do Proxmox'], itens: ['Uma VM de teste na VLAN 50', 'Token da API no Vaultwarden'], porque: 'Criar e apagar uma VM sem tocar no painel.', conferir: { resultado: 'A VM aparece no Proxmox e some no destroy.' }, antes: '—', depois: 'VM por código.', foco: { no: 'vms', rotulo: 'OpenTofu' } },
      ],
    },
  },
  // 3 ─────────────────────────────────────────────────────────────
  {
    id: 'devops/metricas', trilha: 'devops', n: 3, titulo: 'Prometheus, Grafana e alertas', curto: 'Métricas e alertas', sub: 'Números que avisam antes', kanji: '計測', nivel: 'Intermediário', minutos: 12,
    resumo: [
      'O **LXC monitor** roda **Prometheus**, **Alertmanager** e **Grafana**. O Prometheus coleta números das máquinas pelo **node-exporter**: disco, temperatura, memória, nobreak.',
      'O **Alertmanager** avisa no celular (**Telegram ou ntfy**) quando algo sai do normal: **disco acima de 80%**, **SSD com desgaste**, temperatura alta, **aparelho fora**, **nobreak na bateria**.',
      'O **Grafana** mostra os gráficos (também na aba Monitor do painel do rack). O **Beszel** é um painel mais leve de CPU, memória, disco e temperatura, com hub no LXC apps e agente em cada máquina.',
    ],
    acoes: ['Siga uma métrica até o alerta'],
    ligacoes: [
      { titulo: 'LXC monitor', texto: 'Prometheus, Alertmanager e Grafana · 192.168.10.23.', host: 'brabinho' },
      { titulo: 'kura', texto: 'node-exporter e Scrutiny (SSDs).', host: 'kura' },
    ],
    exemplo: { titulo: 'Regra de alerta (ilustrativa)', codigo: '- alert: DiscoAcimaDe80\n  expr: (1 - node_filesystem_avail_bytes / node_filesystem_size_bytes) > 0.8\n  for: 10m\n  labels:\n    severity: aviso', nota: 'O "for: 10m" evita alerta por um pico rápido.' },
    especificacoes: [['Coleta', 'Prometheus + node-exporter'], ['Avisos', 'Alertmanager → Telegram ou ntfy'], ['Gráficos', 'Grafana · grafana.lan.exemplo.com.br'], ['Leve', 'Beszel · saude.lan.exemplo.com.br'], ['Limites', 'disco 80%, temperatura, aparelho fora, nobreak']],
    chamada: { titulo: 'Sem internet, alerta não sai', texto: 'Com o failover, os alertas saem pela Starlink; se as duas caírem, um aviso local do HA, no painel do rack, mostra o problema.' },
    experimente: {
      titulo: 'O disco do kura encheu', rotulo: 'Configuração → aviso', de: { texto: 'node-exporter', cor: 'amber' }, para: { texto: 'celular', cor: 'matcha' },
      opcoes: [
        { nome: 'COM "FOR: 10M"', destaque: 'matcha', monitor: 'Alertmanager', linhas: [{ ok: true, texto: 'Um aviso, depois de 10 min acima de 80%' }, { ok: null, texto: 'Picos rápidos não incomodam.' }] },
        { nome: 'SEM TOLERÂNCIA', destaque: 'hanko', monitor: 'Alertmanager', linhas: [{ ok: false, texto: 'Aviso a cada pico' }, { ok: null, texto: 'Sintoma do Manual: muitos alertas falsos.' }] },
        { nome: 'BOT QUEBRADO', destaque: 'indigo', monitor: 'Alertmanager', corta: 'cel', linhas: [{ ok: false, texto: 'O alerta dispara, mas não chega' }, { ok: null, texto: 'Teste um alerta de cada vigia.' }] },
      ],
      comando: 'curl -s http://192.168.10.23:9090/-/healthy',
    },
    quiz: { pergunta: 'Para que serve o "for: 10m" numa regra de alerta?', opcoes: ['Para repetir a cada 10 min', 'Para só avisar se a condição durar 10 minutos', 'Para apagar depois de 10 min'], certa: 1, explicacao: 'Tolerância evita alerta falso por um pico rápido.' },
    conceitos: ['Métrica', 'Regra com tolerância', 'Canal de aviso'], fixado: 'Você sabe como um número vira um aviso no celular.',
    cena: { nos: [n('monitor', 'servidor', 350, 85, 'LXC monitor', ['Prometheus · Alertmanager · Grafana'], 'indigo', 'esq'), n('michi1', 'switch', 350, 215, 'michi1', ['VLAN 10'], 'grafite', 'dir'), n('kura', 'servidor', 140, 345, 'kura', ['node-exporter'], 'indigo', 'baixo'), n('brabinho', 'servidor', 350, 372, 'brabinho', ['node-exporter'], 'indigo', 'baixo'), n('cel', 'celular', 560, 345, 'Celular', ['Telegram ou ntfy'], 'amber', 'baixo')], ligas: [{ de: 'monitor', para: 'michi1', cor: 'indigo', tronco: true }, { de: 'michi1', para: 'kura', cor: 'indigo', tag: 'coleta' }, { de: 'michi1', para: 'brabinho', cor: 'indigo', tag: 'coleta' }, { de: 'monitor', para: 'cel', cor: 'amber', tag: 'alerta' }], rotuloTronco: 'MÉTRICAS', marcas: ['DISCO: 80%', 'AVISO: TELEGRAM / NTFY', 'PAINEL: HA'] },
    decisao: {
      escolhido: 'Prometheus + Alertmanager + Grafana no LXC monitor; Beszel como painel leve ao lado',
      data: '31/10/2026', adr: 'Guia · seções 4 e 22',
      restricoes: [{ icone: 'notifications', texto: 'Avisar antes de quebrar' }, { icone: 'memory', texto: 'Pouca memória no brabinho' }, { icone: 'school', texto: 'Etapa 9 da trilha' }],
      nota: 'O Beszel entrou na auditoria de 31/10/2026 como alternativa mais leve ao Grafana; o hub foi para o LXC apps porque o LXC monitor não tem Docker.',
      criterios: ['Alertas por regra', 'Gráficos', 'Leveza'],
      opcoes: [
        { rotulo: 'Escolhida', nome: 'Prometheus/Grafana + Beszel', escolhida: true, valores: [['sim', 'ok'], ['sim', 'ok'], ['Beszel leve', 'ok']] },
        { rotulo: 'A', nome: 'Só o Beszel', valores: [['simples', 'meio'], ['sim', 'ok'], ['muito leve', 'ok']], descartada: 'Bom para olhar; o Alertmanager dá as regras finas e é parte da trilha.' },
        { rotulo: 'B', nome: 'Só o Uptime Kuma', valores: [['no ar / fora', 'meio'], ['não', 'nao'], ['leve', 'ok']], descartada: 'Diz se está no ar, não se o disco está enchendo.' },
      ],
      ganhos: ['Aviso antes da falha (disco, SSD, temperatura)', 'Gráficos no painel do rack'],
      custos: ['Mais um LXC para manter'],
      reavaliar: ['Se o brabinho precisar da memória do LXC monitor'],
      fonte: 'Manual (Monitoramento e alertas) e Guia · seções 4 e 22', secaoGuia: '4',
    },
    pratica: {
      passos: [
        { titulo: 'node-exporter nas máquinas', onde: ['kura, brabinho, sensei, ronin'], porque: 'É o que entrega os números ao Prometheus.', conferir: { comando: 'curl -s http://192.168.10.11:9100/metrics | head', resultado: 'linhas node_…' }, antes: '—', depois: 'Máquinas medidas.', foco: { no: 'brabinho', rotulo: 'node-exporter' } },
        { titulo: 'Regras e canal', onde: ['LXC monitor', 'Alertmanager'], itens: ['Disco > 80%, temperatura, aparelho fora, nobreak na bateria', 'Bot do Telegram ou tópico do ntfy'], porque: 'Um aviso só quando importa.', conferir: { resultado: 'Um alerta de teste chega ao celular.' }, antes: '—', depois: 'Alertas no celular.', foco: { no: 'cel', rotulo: 'teste' } },
        { titulo: 'Painel no Grafana', onde: ['Grafana', 'Dashboards'], itens: ['Disco, memória e temperatura de cada máquina', 'Os mesmos gráficos na aba Monitor do painel do rack'], porque: 'Ver a tendência antes do alerta.', conferir: { resultado: 'grafana.lan.exemplo.com.br com os gráficos.' }, antes: '—', depois: 'Tendências à vista.', foco: { no: 'monitor', rotulo: 'Grafana' } },
      ],
    },
  },
  // 4 ─────────────────────────────────────────────────────────────
  {
    id: 'devops/kuma', trilha: 'devops', n: 4, titulo: 'Uptime Kuma e o aviso de fora', curto: 'Uptime Kuma', sub: 'Quem vigia o vigia', kanji: '見張', nivel: 'Intermediário', minutos: 10,
    resumo: [
      'O **Uptime Kuma** testa **cada serviço e a internet a cada minuto**. São **duas cópias**: uma no **kura** e outra no **LXC apps**, e **cada uma vigia a outra**.',
      'Cada **backup** avisa o Uptime Kuma (ou o Healthchecks.io) quando termina; a **falta do aviso vira alerta**.',
      'Se o rack inteiro ficar isolado, nenhum vigia de dentro consegue avisar. Por isso o **Healthchecks.io** fica **fora de casa**: o rack manda **"estou vivo" a cada 5 minutos**; se parar, chega **e-mail**. O plano gratuito cobre 20 verificações.',
    ],
    acoes: ['Derrube uma peça abaixo e veja quem avisa'],
    ligacoes: [
      { titulo: 'kura', texto: 'Uptime Kuma 1.', host: 'kura' },
      { titulo: 'LXC apps', texto: 'Uptime Kuma 2.', host: 'brabinho' },
    ],
    exemplo: { titulo: 'Quem avisa o quê', codigo: 'serviço fora        Uptime Kuma (o que estiver no ar)\nKuma 1 fora         Kuma 2\nbackup não terminou falta do aviso → alerta\nrack isolado        Healthchecks.io → e-mail', nota: 'Manual (Monitoramento e alertas).' },
    especificacoes: [['Frequência', 'a cada minuto'], ['Cópias', 'kura e LXC apps, uma vigia a outra'], ['Backups', 'aviso ao terminar'], ['De fora', 'Healthchecks.io, "estou vivo" a cada 5 min'], ['Plano', 'gratuito, 20 verificações']],
    chamada: { titulo: 'Tolerância', texto: 'Muitos alertas falsos? Aumente a tolerância antes de avisar, por exemplo 3 falhas seguidas.' },
    experimente: {
      titulo: 'O que caiu?', rotulo: 'Falha → quem avisa', de: { texto: 'falha', cor: 'hanko' }, para: { texto: 'seu celular', cor: 'matcha' },
      opcoes: [
        { nome: 'IMMICH FORA', destaque: 'matcha', monitor: 'Uptime Kuma', linhas: [{ ok: true, texto: 'Kuma avisa em ~1 min' }, { ok: null, texto: 'Teste a cada minuto.' }] },
        { nome: 'KURA FORA', destaque: 'indigo', monitor: 'Uptime Kuma 2', corta: 'kura', linhas: [{ ok: true, texto: 'O Kuma do LXC apps avisa' }, { ok: null, texto: 'Uma cópia vigia a outra.' }] },
        { nome: 'RACK ISOLADO', destaque: 'hanko', monitor: 'Healthchecks.io', corta: 'michi1', linhas: [{ ok: true, texto: 'O "estou vivo" para: chega e-mail' }, { ok: null, texto: 'Só um vigia de fora percebe isso.' }] },
      ],
    },
    quiz: { pergunta: 'Por que o Healthchecks.io fica fora de casa?', opcoes: ['Porque é mais barato', 'Porque, se o rack ficar isolado, nenhum vigia de dentro consegue avisar', 'Porque o Kuma não testa a internet'], certa: 1, explicacao: 'O vigia de fora percebe a ausência do "estou vivo".' },
    conceitos: ['Teste ativo', 'Vigia mútuo', 'Aviso por ausência'], fixado: 'Você sabe quem avisa quando cada parte cai, até o rack inteiro.',
    cena: { nos: [n('nuvem', 'nuvem', 350, 85, 'Healthchecks.io', ['de fora', 'e-mail'], 'grafite', 'esq'), n('michi1', 'switch', 350, 215, 'rack', ['"estou vivo" a cada 5 min'], 'indigo', 'dir'), n('kura', 'servidor', 140, 345, 'Kuma 1 · kura', ['a cada minuto'], 'matcha', 'baixo'), n('apps', 'servidor', 350, 372, 'Kuma 2 · LXC apps', ['vigia o Kuma 1'], 'matcha', 'baixo'), n('cel', 'celular', 560, 345, 'Celular', ['alertas'], 'amber', 'baixo')], ligas: [{ de: 'michi1', para: 'nuvem', cor: 'grafite', tronco: true }, { de: 'kura', para: 'apps', cor: 'matcha', tag: 'vigiam-se' }, { de: 'apps', para: 'cel', cor: 'amber', tag: 'alerta' }, { de: 'michi1', para: 'kura', cor: 'indigo', tag: 'serviços' }], rotuloTronco: 'ESTOU VIVO', marcas: ['TESTE: 1 MIN', 'DUAS CÓPIAS', 'VIGIA DE FORA'] },
    decisao: {
      escolhido: 'Duas cópias do Uptime Kuma vigiando-se, mais o Healthchecks.io de fora',
      data: '29/10/2026', adr: 'Guia · seção 4',
      restricoes: [{ icone: 'notifications', texto: 'Saber quando algo cai' }, { icone: 'lan', texto: 'O rack pode ficar isolado' }, { icone: 'savings', texto: 'Sem mensalidade' }],
      nota: 'Ponto crítico 5 da seção 3: os alertas do rack saem pela internet e não saem se o rack estiver isolado. Proteção: o aviso de fora.',
      criterios: ['Serviço fora', 'Vigia fora', 'Rack isolado'],
      opcoes: [
        { rotulo: 'Escolhida', nome: '2 Kumas + Healthchecks.io', escolhida: true, valores: [['avisa', 'ok'], ['o outro avisa', 'ok'], ['e-mail de fora', 'ok']] },
        { rotulo: 'A', nome: 'Um Kuma só', valores: [['avisa', 'ok'], ['ninguém avisa', 'nao'], ['ninguém avisa', 'nao']], descartada: 'Se ele cair, o silêncio parece "tudo bem".' },
        { rotulo: 'B', nome: 'Só o Healthchecks.io', valores: [['não', 'nao'], ['—', 'meio'], ['avisa', 'ok']], descartada: 'Não testa cada serviço; só diz se o rack está vivo.' },
      ],
      ganhos: ['Nenhuma falha fica em silêncio', 'Grátis'],
      custos: ['Manter as duas cópias com os mesmos testes'],
      reavaliar: ['Se as verificações passarem de 20 no Healthchecks.io'],
      fonte: 'Guia · seções 3 e 4; Manual (Monitoramento e alertas)', secaoGuia: '4',
    },
    pratica: {
      passos: [
        { titulo: 'Duas cópias', onde: ['kura (app do TrueNAS)', 'LXC apps (Dockge)'], itens: ['Os mesmos testes nas duas', 'Cada uma testa a outra'], porque: 'Quem vigia o vigia.', conferir: { resultado: 'Parando o Kuma 1, o Kuma 2 avisa.' }, antes: 'Um vigia.', depois: 'Dois que se vigiam.', foco: { no: 'apps', rotulo: 'Kuma 2' } },
        { titulo: 'Avisos dos backups', onde: ['Uptime Kuma', 'Push monitor'], itens: ['Um monitor "push" por backup', 'A tarefa chama a URL ao terminar'], porque: 'A falta do aviso vira alerta.', conferir: { resultado: 'Depois do backup das 01h00, o monitor fica verde.' }, antes: 'Backup em silêncio.', depois: 'Backup que avisa.', foco: { no: 'kura', rotulo: 'push' } },
        { titulo: 'Healthchecks.io', onde: ['healthchecks.io', 'conta gratuita'], itens: ['Uma verificação por aparelho do rack e uma por backup', '"Estou vivo" a cada 5 minutos'], porque: 'Percebe o rack isolado.', conferir: { titulo: 'Teste', resultado: 'Tirando o cabo do escritório, chega o e-mail.' }, antes: '—', depois: 'Vigia de fora.', foco: { no: 'nuvem', rotulo: '5 min' } },
      ],
    },
  },
  // 5 ─────────────────────────────────────────────────────────────
  {
    id: 'devops/k3s', trilha: 'devops', n: 5, titulo: 'k3s no ronin: Kubernetes de laboratório', curto: 'k3s no ronin', sub: 'Cluster de 3 VMs na VLAN 50', kanji: '群', nivel: 'Avançado', minutos: 14,
    resumo: [
      'O **k3s** é um **Kubernetes leve**. No projeto, é um cluster de **3 VMs** no **ronin**, na **VLAN 50**, atrás do OPNsense: não cabe nos 16 GB do brabinho.',
      'Ali se pratica **Helm**, **Traefik** e **cert-manager** (etapa 7) e **GitOps** com **Argo CD ou Flux** (etapa 8): o cluster passa a seguir o que está no Git.',
      'Roda **sob demanda, nunca durante o jogo**: ~6 GB fora do jogo. Ao começar uma sessão, o Sunshine faz **virsh managedsave** das VMs do laboratório; ao terminar, elas voltam.',
    ],
    acoes: ['Comece um jogo abaixo e veja o cluster'],
    ligacoes: [
      { titulo: 'ronin', texto: '3 VMs do k3s (libvirt), VLAN 50, fase 4.', host: 'ronin' },
    ],
    exemplo: { titulo: 'Conferir o cluster', codigo: 'kubectl get nodes\nNAME     STATUS   ROLES\nk3s-1    Ready    control-plane\nk3s-2    Ready    <none>\nk3s-3    Ready    <none>', nota: 'Nomes ilustrativos; os reais são definidos na criação.' },
    especificacoes: [['Onde', 'ronin, 3 VMs'], ['Rede', 'VLAN 50 (laboratório)'], ['Memória', '~6 GB, fora do jogo'], ['Etapas', '7 (k3s, Helm, Traefik, cert-manager) e 8 (GitOps)'], ['No jogo', 'virsh managedsave']],
    chamada: { titulo: 'Por que no ronin', texto: 'O k3s e o runner do Forgejo não cabem nos 16 GB do brabinho; o ronin tem 32 GB.' },
    experimente: {
      titulo: 'Alguém foi jogar', rotulo: 'Momento → cluster', de: { texto: 'Sunshine', cor: 'hanko' }, para: { texto: 'VMs do k3s', cor: 'indigo' },
      opcoes: [
        { nome: 'SEM JOGO', destaque: 'matcha', monitor: 'virsh list', linhas: [{ ok: true, texto: '3 VMs rodando' }, { ok: null, texto: 'Laboratório disponível.' }] },
        { nome: 'JOGO COMEÇOU', destaque: 'hanko', monitor: 'virsh list', corta: 'k3s1', linhas: [{ ok: null, texto: 'virsh managedsave de cada VM' }, { ok: true, texto: 'O estado é salvo; a memória fica para o jogo' }] },
        { nome: 'JOGO TERMINOU', destaque: 'indigo', monitor: 'virsh list', linhas: [{ ok: true, texto: 'As VMs voltam de onde pararam' }, { ok: null, texto: 'Nada é perdido.' }] },
      ],
      comando: 'kubectl get nodes',
    },
    quiz: { pergunta: 'O que acontece com as VMs do k3s quando o jogo começa?', opcoes: ['São apagadas', 'São salvas (managedsave) e voltam depois', 'Continuam rodando'], certa: 1, explicacao: 'O estado é salvo em disco e restaurado quando o jogo termina.' },
    conceitos: ['Kubernetes leve', 'GitOps', 'Pausar VMs'], fixado: 'Você sabe onde o cluster roda e como ele convive com o jogo.',
    cena: { nos: [n('ronin', 'servidor', 350, 85, 'ronin', ['libvirt', '32 GB'], 'hanko', 'esq'), n('mon', 'servidor', 350, 215, 'OPNsense', ['gateway da VLAN 50'], 'amber', 'dir'), n('k3s1', 'servidor', 140, 345, 'k3s · VM 1', ['VLAN 50'], 'indigo', 'baixo'), n('k3s2', 'servidor', 350, 372, 'k3s · VM 2', ['VLAN 50'], 'indigo', 'baixo'), n('k3s3', 'servidor', 560, 345, 'k3s · VM 3', ['VLAN 50'], 'indigo', 'baixo')], ligas: [{ de: 'ronin', para: 'mon', cor: 'hanko', tronco: true }, { de: 'mon', para: 'k3s1', cor: 'indigo', tag: 'VLAN 50' }, { de: 'mon', para: 'k3s2', cor: 'indigo', tag: 'VLAN 50' }, { de: 'mon', para: 'k3s3', cor: 'indigo', tag: 'VLAN 50' }], rotuloTronco: 'LABORATÓRIO', marcas: ['3 VMS', '~6 GB', 'NUNCA NO JOGO'] },
    decisao: {
      escolhido: 'k3s em 3 VMs no ronin, na VLAN 50, sob demanda e salvo durante o jogo',
      data: '31/10/2026', adr: 'Guia · seção 22',
      restricoes: [{ icone: 'memory', texto: 'brabinho sem memória para isso' }, { icone: 'sports_esports', texto: 'Jogo sempre primeiro' }, { icone: 'shield', texto: 'Longe da casa' }],
      nota: 'O ronin tem 32 GB: jogo, madrugada e laboratório não acontecem juntos, então cabe com folga.',
      criterios: ['Memória', 'Isolamento', 'Convive com o jogo'],
      opcoes: [
        { rotulo: 'Escolhida', nome: '3 VMs no ronin, VLAN 50', escolhida: true, valores: [['32 GB', 'ok'], ['atrás do OPNsense', 'ok'], ['managedsave', 'ok']] },
        { rotulo: 'A', nome: 'k3s no brabinho', valores: [['16 GB, já cheio', 'nao'], ['sim', 'ok'], ['não joga', 'ok']], descartada: 'O brabinho já fica em ~14 de 16 GB.' },
        { rotulo: 'B', nome: 'Raspberry Pis em cluster', valores: [['compra', 'nao'], ['sim', 'ok'], ['não joga', 'ok']], descartada: 'Compra extra; o projeto preferiu mini PCs.' },
      ],
      ganhos: ['Kubernetes de verdade sem compra', 'Nada da casa depende dele'],
      custos: ['Só funciona com o ronin acordado e sem jogo'],
      reavaliar: ['Se o laboratório precisar ficar sempre ligado'],
      fonte: 'Guia · seções 19 e 22; Manual (Laboratório e ronin)', secaoGuia: '19',
    },
    pratica: {
      passos: [
        { titulo: 'Três VMs na VLAN 50', onde: ['ronin', 'virt-manager'], itens: ['VMs pequenas, rede na VLAN 50 (tag 50 na ponte do ronin)'], porque: 'O laboratório fica atrás do OPNsense.', conferir: { resultado: 'Cada VM com IP 192.168.50.x.' }, antes: '—', depois: 'Máquinas do cluster.', foco: { no: 'k3s1', rotulo: 'VLAN 50' } },
        { titulo: 'Instalar o k3s', onde: ['VM 1 (servidor) e VMs 2 e 3 (agentes)'], itens: ['Servidor na primeira', 'Agentes com o token do servidor'], porque: 'Um controle e dois trabalhadores.', conferir: { comando: 'kubectl get nodes', resultado: '3 nós Ready' }, antes: '—', depois: 'Cluster no ar.', foco: { no: 'k3s2', rotulo: 'agentes' } },
        { titulo: 'Salvar no jogo', onde: ['Sunshine', 'Command Preparations'], itens: ['Início: virsh managedsave de cada VM do laboratório', 'Fim: virsh start'], porque: 'O jogo fica com a memória toda.', conferir: { comando: 'virsh list --all', resultado: 'VMs "shut off" com estado salvo durante o jogo' }, antes: '—', depois: 'Cluster que dá lugar ao jogo.', foco: { no: 'ronin', rotulo: 'managedsave' } },
      ],
    },
  },
  // 6 ─────────────────────────────────────────────────────────────
  {
    id: 'devops/runner', trilha: 'devops', n: 6, titulo: 'Runner do Forgejo: CI em casa', curto: 'Runner do Forgejo', sub: 'Testes e publicações automáticas', kanji: '走者', nivel: 'Avançado', minutos: 12,
    resumo: [
      'O **Forgejo Actions** roda tarefas a cada mudança no repositório "homelab": testar um compose, validar o Caddyfile, publicar. Quem executa é o **runner**, no **ronin**, na **VLAN 50**.',
      'O runner espera **Docker**, e o Bazzite usa **Podman**. A solução: apontar **DOCKER_HOST** para o **podman.socket** do usuário. O runner é registrado com o **token do Forgejo**.',
      'Como o resto do laboratório, roda **sob demanda e nunca durante o jogo** (etapa 6 da trilha: CI/CD).',
    ],
    acoes: ['Faça um push abaixo e siga a tarefa'],
    ligacoes: [
      { titulo: 'ronin', texto: 'Runner (code.forgejo.org/forgejo/runner) em Podman.', host: 'ronin' },
      { titulo: 'brabinho · VM lab', texto: 'Forgejo, que distribui as tarefas.', host: 'brabinho' },
    ],
    exemplo: { titulo: '.forgejo/workflows/validar.yml (ilustrativo)', codigo: 'on: [push]\njobs:\n  compose:\n    runs-on: docker\n    steps:\n      - uses: actions/checkout@v4\n      - run: docker compose -f brabinho/apps/caddy/compose.yml config', nota: 'A sintaxe segue a do GitHub Actions; "config" só valida o arquivo.' },
    especificacoes: [['Onde', 'ronin, Podman'], ['Imagem', 'code.forgejo.org/forgejo/runner'], ['Docker', 'DOCKER_HOST → podman.socket do usuário'], ['Registro', 'token do Forgejo (Vaultwarden)'], ['Rede', 'VLAN 50']],
    chamada: { titulo: 'Erros antes de chegar à casa', texto: 'Um compose quebrado é pego no push, não na janela de manutenção.' },
    experimente: {
      titulo: 'Push com um erro no compose', rotulo: 'Configuração → resultado', de: { texto: 'git push', cor: 'amber' }, para: { texto: 'runner', cor: 'hanko' },
      opcoes: [
        { nome: 'RUNNER NO AR', destaque: 'matcha', monitor: 'Forgejo · Actions', linhas: [{ ok: false, texto: 'Tarefa falha: compose inválido' }, { ok: true, texto: 'O erro aparece antes de ir para o servidor' }] },
        { nome: 'SEM DOCKER_HOST', destaque: 'hanko', monitor: 'Forgejo · Actions', corta: 'ronin', linhas: [{ ok: false, texto: 'O runner não acha o Docker' }, { ok: null, texto: 'Apontar para o podman.socket.' }] },
        { nome: 'RONIN DORMINDO', destaque: 'indigo', monitor: 'Forgejo · Actions', linhas: [{ ok: null, texto: 'Tarefa fica na fila' }, { ok: null, texto: 'Roda quando o ronin acordar (botão Laboratório).' }] },
      ],
      comando: 'systemctl --user status podman.socket',
    },
    quiz: { pergunta: 'Como o runner, que espera Docker, funciona no Bazzite?', opcoes: ['Instalando o Docker por cima', 'Apontando DOCKER_HOST para o podman.socket', 'Não funciona'], certa: 1, explicacao: 'O Podman oferece um socket compatível com a API do Docker.' },
    conceitos: ['CI', 'Runner', 'Podman compatível com Docker'], fixado: 'Você sabe montar a CI da casa e por que ela roda no ronin.',
    cena: { nos: [n('lab', 'servidor', 350, 85, 'Forgejo · VM lab', ['distribui as tarefas'], 'matcha', 'esq'), n('mon', 'servidor', 350, 215, 'OPNsense', ['VLAN 50'], 'amber', 'dir'), n('pc', 'celular', 140, 345, 'Seu computador', ['git push'], 'amber', 'baixo'), n('ronin', 'servidor', 350, 372, 'ronin · runner', ['Podman'], 'hanko', 'baixo'), n('socket', 'patch', 560, 345, 'podman.socket', ['DOCKER_HOST'], 'grafite', 'baixo')], ligas: [{ de: 'lab', para: 'mon', cor: 'matcha', tronco: true }, { de: 'pc', para: 'lab', cor: 'amber', tag: 'push' }, { de: 'mon', para: 'ronin', cor: 'hanko', tag: 'tarefa' }, { de: 'ronin', para: 'socket', cor: 'grafite', tag: 'Docker API' }], rotuloTronco: 'VLAN 50', marcas: ['CI: FORGEJO ACTIONS', 'RUNNER: PODMAN', 'NUNCA NO JOGO'] },
    decisao: {
      escolhido: 'Runner do Forgejo no ronin, em Podman, com DOCKER_HOST no podman.socket',
      data: '31/10/2026', adr: 'Guia · seção 22',
      restricoes: [{ icone: 'memory', texto: 'brabinho sem folga' }, { icone: 'sports_esports', texto: 'Jogo primeiro' }, { icone: 'code', texto: 'Bazzite usa Podman' }],
      nota: 'Verificação de 31/10/2026: "O runner do Forgejo usa o Podman", com DOCKER_HOST apontando para o podman.socket.',
      criterios: ['Memória', 'Compatível com o Bazzite', 'Isolado da casa'],
      opcoes: [
        { rotulo: 'Escolhida', nome: 'Runner no ronin com Podman', escolhida: true, valores: [['32 GB', 'ok'], ['podman.socket', 'ok'], ['VLAN 50', 'ok']] },
        { rotulo: 'A', nome: 'Runner no brabinho', valores: [['sem folga', 'nao'], ['Docker no LXC', 'ok'], ['—', 'meio']], descartada: 'O brabinho já está perto do limite de memória.' },
        { rotulo: 'B', nome: 'Instalar o Docker no Bazzite', valores: [['32 GB', 'ok'], ['contra o sistema', 'nao'], ['VLAN 50', 'ok']], descartada: 'O Bazzite é baseado em imagens e usa o Podman; o socket resolve sem mexer nele.' },
      ],
      ganhos: ['Erros pegos no push', 'Nada a instalar contra o sistema'],
      custos: ['Tarefas esperam o ronin acordar'],
      reavaliar: ['Se as tarefas precisarem rodar a qualquer hora'],
      fonte: 'Guia · seções 19 e 22; Manual (Laboratório e ronin)', secaoGuia: '22',
    },
    pratica: {
      passos: [
        { titulo: 'Ligar o podman.socket', onde: ['ronin', 'Terminal'], itens: ['systemctl --user enable --now podman.socket'], porque: 'É a "API do Docker" que o runner vai usar.', conferir: { comando: 'systemctl --user status podman.socket', resultado: 'active (listening)' }, antes: '—', depois: 'Socket pronto.', foco: { no: 'socket', rotulo: 'podman.socket' } },
        { titulo: 'Registrar o runner', onde: ['Forgejo', 'Settings', 'Actions', 'Runners'], itens: ['Gerar o token (guardar no Vaultwarden)', 'Quadlet do runner com DOCKER_HOST=unix:///run/user/<uid>/podman/podman.sock'], porque: 'O Forgejo só manda tarefas para runners registrados.', conferir: { resultado: 'O runner aparece "Idle" no Forgejo.' }, antes: '—', depois: 'Runner pronto.', foco: { no: 'ronin', rotulo: 'registro' } },
        { titulo: 'Primeira tarefa', onde: ['Repositório homelab', '.forgejo/workflows/'], itens: ['Validar os compose a cada push'], porque: 'Pega o erro antes da janela de manutenção.', conferir: { resultado: 'A tarefa aparece verde em Actions.' }, antes: '—', depois: 'CI funcionando.', foco: { no: 'lab', rotulo: 'Actions' } },
      ],
    },
  },
];
