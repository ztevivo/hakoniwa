// Trilha "IA local": 6 lições com a decisão (Por que assim) e a configuração (Na prática). 10/11/2026.
// Fonte: Guia do homelab (seções 1 e 22), Manual (sensei, IA local, ronin) e o estudo
// docs/homelab/hakoniwa/estudos/ia-local-no-homelab.md (tamanhos de modelo e velocidades citados com fonte).

import type { Licao } from '../guias';

type Forma = 'roteador' | 'switch' | 'servidor' | 'lampada' | 'celular' | 'tv' | 'nuvem' | 'patch';
type Cor = 'indigo' | 'amber' | 'matcha' | 'hanko' | 'grafite';
const n = (id: string, forma: Forma, x: number, y: number, titulo: string, linhas: string[], cor: Cor, lado: 'esq' | 'dir' | 'baixo') => ({ id, forma, x, y, titulo, linhas, cor, lado });

export const LICOES_IA: Licao[] = [
  // 1 ─────────────────────────────────────────────────────────────
  {
    id: 'ia/memoria', trilha: 'ia', n: 1, titulo: 'Parâmetros, quantização e memória', curto: 'Quanto cabe', sub: 'A conta que decide o modelo', kanji: '記憶', nivel: 'Intermediário', minutos: 12,
    resumo: [
      'Um modelo é um arquivo de **2 a 50 GB** com bilhões de números (**parâmetros**). **8B** = 8 bilhões. Mais parâmetros = mais conhecimento e raciocínio, e mais memória.',
      '**Quantização** guarda cada número com menos bits. **Q4** (4 bits) é o padrão: perde pouco e cabe em 1/4 da memória do original. Abaixo de Q4 a qualidade cai rápido; **Q8** ocupa o dobro do Q4.',
      'A conta prática: em Q4, **~0,6 GB por bilhão de parâmetros**, mais **2 a 6 GB de contexto**, e o macOS precisa de **4 a 6 GB** para ele mesmo. Modelos **MoE** (como o Qwen3 30B-A3B) ocupam o tamanho total, mas respondem com a velocidade de um pequeno.',
    ],
    acoes: ['Escolha um tamanho de modelo abaixo e veja se cabe no sensei'],
    ligacoes: [{ titulo: 'sensei', texto: 'Mac mini M6, 32 GB de memória unificada.', host: 'sensei' }],
    exemplo: { titulo: 'Como ler o nome no Ollama', codigo: 'qwen3-coder:30b-a3b-q4_K_M\n│      │     │   │    └ quantização Q4\n│      │     │   └ 3 bilhões ativos (MoE)\n│      │     └ 30 bilhões de parâmetros\n│      └ versão de código\n└ família Qwen3', nota: 'Do estudo "IA local no homelab".' },
    especificacoes: [['Regra (Q4)', '~0,6 GB por bilhão + 2 a 6 GB de contexto'], ['macOS', '4 a 6 GB'], ['7B a 9B', '~5 a 6 GB'], ['12B a 14B', '~8 a 9 GB'], ['20B a 35B', '~14 a 24 GB']],
    chamada: { titulo: 'Paralelo custa memória', texto: 'Cada pedido simultâneo reserva contexto próprio: 4 pedidos de 32K reservam como um de 128K.' },
    experimente: {
      titulo: 'Cabe no sensei (32 GB)?', rotulo: 'Modelo em Q4 → memória', de: { texto: 'modelo', cor: 'amber' }, para: { texto: 'sensei · 32 GB', cor: 'matcha' },
      opcoes: [
        { nome: '8B', destaque: 'matcha', monitor: 'calculadora', linhas: [{ ok: true, texto: '~5 a 6 GB: sobra muito' }, { ok: null, texto: 'Conversa, resumo e e-mail.' }] },
        { nome: '27B', destaque: 'indigo', monitor: 'calculadora', linhas: [{ ok: true, texto: '~16 GB + contexto + macOS ≈ 25 GB' }, { ok: null, texto: 'É o uso planejado: ~25 de 32 GB.' }] },
        { nome: '70B', destaque: 'hanko', monitor: 'calculadora', corta: 'sensei', linhas: [{ ok: false, texto: '~42 GB só o modelo: não cabe' }, { ok: null, texto: 'Só num M5 Pro de 64 GB.' }] },
      ],
    },
    quiz: { pergunta: 'Quanto ocupa, mais ou menos, um modelo de 30B em Q4?', opcoes: ['~6 GB', '~18 GB, mais o contexto', '~60 GB'], certa: 1, explicacao: '0,6 GB × 30 ≈ 18 GB, mais 2 a 6 GB de contexto.' },
    conceitos: ['Parâmetros (B)', 'Quantização Q4', 'MoE'], fixado: 'Você sabe calcular se um modelo cabe antes de baixar.',
    cena: { nos: [n('sensei', 'servidor', 350, 85, 'sensei · 32 GB', ['memória unificada'], 'matcha', 'esq'), n('mem', 'patch', 350, 215, 'memória', ['~25 de 32 GB', 'com um 27B'], 'indigo', 'dir'), n('modelo', 'servidor', 140, 345, 'modelo 27B (Q4)', ['~16 GB'], 'amber', 'baixo'), n('contexto', 'servidor', 350, 372, 'contexto', ['2 a 6 GB'], 'grafite', 'baixo'), n('macos', 'servidor', 560, 345, 'macOS', ['4 a 6 GB'], 'grafite', 'baixo')], ligas: [{ de: 'sensei', para: 'mem', cor: 'matcha', tronco: true }, { de: 'mem', para: 'modelo', cor: 'amber', tag: '0,6 GB/B' }, { de: 'mem', para: 'contexto', cor: 'grafite', tag: 'por pedido' }, { de: 'mem', para: 'macos', cor: 'grafite', tag: 'sistema' }], rotuloTronco: 'SOMA', marcas: ['Q4: PADRÃO', '0,6 GB POR BILHÃO', 'CONTEXTO CONTA'] },
    decisao: {
      escolhido: 'Modelos em Q4, um grande por vez no sensei (27B a 35B), poucos modelos base',
      data: '03/11/2026', adr: 'Estudo · IA local no homelab',
      restricoes: [{ icone: 'memory', texto: '32 GB para tudo' }, { icone: 'speed', texto: 'Velocidade de conversa' }, { icone: 'swap_horiz', texto: 'Troca de modelo leva 5 a 30 s' }],
      nota: 'Pedir um modelo que não está carregado tira outro da memória e leva de 5 a 30 s: por isso poucos modelos base.',
      criterios: ['Qualidade', 'Memória', 'Velocidade'],
      opcoes: [
        { rotulo: 'Escolhida', nome: 'Q4, 27B a 35B, um por vez', escolhida: true, valores: [['boa', 'ok'], ['~25 de 32 GB', 'ok'], ['~9,7 tok/s num 27B', 'meio']] },
        { rotulo: 'A', nome: 'Q8', valores: [['quase o original', 'ok'], ['o dobro', 'nao'], ['mais lenta', 'nao']], descartada: 'O dobro de memória: um 27B em Q8 não sobra espaço para nada.' },
        { rotulo: 'B', nome: 'Abaixo de Q4', valores: [['cai rápido', 'nao'], ['menos', 'ok'], ['mais rápida', 'ok']], descartada: 'A qualidade cai rápido abaixo de 4 bits.' },
      ],
      ganhos: ['Modelos grandes num Mac de 32 GB', 'Pouca perda de qualidade'],
      custos: ['Dois modelos grandes juntos não cabem'],
      reavaliar: ['Se um dia for um M5 Pro de 48 ou 64 GB'],
      fonte: 'Estudo IA local no homelab (morphllm e klymentiev, out/2026; starryhope)', secaoGuia: '1',
    },
    pratica: {
      passos: [
        { titulo: 'Ver o que está carregado', onde: ['sensei', 'Terminal'], porque: 'Mostra quanto cada modelo ocupa agora.', conferir: { comando: 'ollama ps', resultado: 'NAME · SIZE · PROCESSOR (100% GPU)' }, antes: '—', depois: 'Memória conhecida.', foco: { no: 'mem', rotulo: 'ollama ps' } },
        { titulo: 'Escolher pelo tamanho', onde: ['ollama.com', 'tags do modelo'], itens: ['Preferir a tag q4_K_M', 'Conferir o tamanho do download antes'], porque: 'O tamanho do download em Q4 é quase a memória que o modelo vai usar.', conferir: { comando: 'ollama show <modelo>', resultado: 'parameters e quantization' }, antes: '—', depois: 'Modelo que cabe.', foco: { no: 'modelo', rotulo: 'q4_K_M' } },
        { titulo: 'Limitar modelos carregados', onde: ['sensei', 'variáveis do Ollama'], itens: ['OLLAMA_MAX_LOADED_MODELS baixo'], porque: 'Cada modelo a mais disputa os 32 GB.', conferir: { resultado: 'ollama ps mostra um modelo grande por vez.' }, antes: 'Modelos se acumulando.', depois: 'Um por vez.', foco: { no: 'sensei', rotulo: 'um por vez' } },
      ],
    },
  },
  // 2 ─────────────────────────────────────────────────────────────
  {
    id: 'ia/32gb', trilha: 'ia', n: 2, titulo: 'Por que 32 GB no sensei', curto: 'Por que 32 GB', sub: 'Memória unificada decide', kanji: '先生', nivel: 'Intermediário', minutos: 10,
    resumo: [
      'No Mac, a **memória unificada** serve ao mesmo tempo como RAM e memória de vídeo: é ela que decide o tamanho do modelo. E **não aumenta depois**: a escolha é na compra.',
      'Com **32 GB**, o sensei roda modelos de **27B a 35B**, ou dois médios ao mesmo tempo, e geração de imagem revezando com o texto. Com 16 GB, um modelo de até 14B; com 24 GB, até 27B, apertado.',
      'Velocidade esperada num M6: **~27 tokens/s** num 9B e **~9,7 tokens/s** num 27B em 4 bits; **~35 s** por imagem FLUX. O M5 Pro, com o dobro da largura de banda, deve ficar perto do dobro.',
      'O sensei é também a **estação de trabalho e o computador principal** do dono, com a tela no **mado** (LG 29"). Navegador, live (**OBS**) e o modelo de **27B** juntos deixam os 32 GB **apertados**: enquanto trabalha, use o **14B** ou descarregue o 27B. Os **256 GB** são pouco para vídeo: arquivos no **kura** ou num **SSD externo** (ou um Mac de 512 GB).',
    ],
    acoes: ['Troque a memória abaixo e veja o que roda'],
    ligacoes: [{ titulo: 'sensei', texto: 'Mac mini M6, CPU 12 / GPU 12, 32 GB, 256 GB; topo do yagura; 192.168.10.12; tela no mado (HDMI de 3 m) e hub USB da mesa (USB 3 de 3 m).', host: 'sensei' }],
    exemplo: { titulo: 'O que cada memória roda (M6)', codigo: '16 GB  um modelo de até 14B; imagem só sem texto carregado\n24 GB  até 27B, apertado\n32 GB  27B a 35B, ou dois médios; imagem revezando\n64 GB  70B, ou tudo da casa junto (M5 Pro)', nota: 'Tabela do estudo "IA local no homelab".' },
    especificacoes: [['Modelo', 'Mac mini M6 · 12 CPU / 12 GPU'], ['Memória', '32 GB unificada'], ['Disco', '256 GB: só os modelos em uso'], ['Largura de banda', '170 GB/s'], ['Uso planejado', '~25 de 32 GB com um 27B']],
    chamada: { titulo: 'Confira no anúncio', texto: '"32 GB de memória unificada": lojas costumam vender só a versão básica de 16 GB.' },
    experimente: {
      titulo: 'Qual Mac?', rotulo: 'Memória → o que roda', de: { texto: 'memória', cor: 'amber' }, para: { texto: 'IAs da casa', cor: 'matcha' },
      opcoes: [
        { nome: '16 GB', destaque: 'hanko', monitor: 'estudo', linhas: [{ ok: false, texto: 'Até 14B; imagem só sem texto' }, { ok: null, texto: 'Não serve para duas pessoas com texto, imagem e código.' }] },
        { nome: '32 GB', destaque: 'matcha', monitor: 'estudo', linhas: [{ ok: true, texto: '27B a 35B, ou dois médios' }, { ok: null, texto: 'A escolha do projeto (03/11/2026).' }] },
        { nome: '64 GB (M5 PRO)', destaque: 'indigo', monitor: 'estudo', linhas: [{ ok: true, texto: '70B, ou tudo carregado junto, com o dobro da velocidade' }, { ok: null, texto: 'O salto que vale se o orçamento deixar.' }] },
      ],
    },
    quiz: { pergunta: 'Por que a memória do sensei precisa ser escolhida na compra?', opcoes: ['Porque é cara', 'Porque a memória unificada do Mac não aumenta depois', 'Porque o Ollama exige'], certa: 1, explicacao: 'A memória é soldada no chip: o que comprar é o que terá para sempre.' },
    conceitos: ['Memória unificada', 'Largura de banda', 'Tokens por segundo'], fixado: 'Você sabe por que 32 GB é o mínimo para o que a casa quer.',
    cena: { nos: [n('sensei', 'servidor', 350, 85, 'sensei · M6 32 GB', ['192.168.10.12'], 'matcha', 'esq'), n('ollama', 'servidor', 350, 215, 'Ollama', ['27B a 35B'], 'indigo', 'dir'), n('texto', 'servidor', 140, 345, 'Texto e código', ['~9,7 tok/s (27B)'], 'indigo', 'baixo'), n('imagem', 'servidor', 350, 372, 'Imagem (ComfyUI)', ['~35 s por imagem'], 'amber', 'baixo'), n('fotos', 'servidor', 560, 345, 'Immich ML', ['sempre ligado'], 'matcha', 'baixo')], ligas: [{ de: 'sensei', para: 'ollama', cor: 'matcha', tronco: true }, { de: 'ollama', para: 'texto', cor: 'indigo', tag: 'principal' }, { de: 'sensei', para: 'imagem', cor: 'amber', tag: 'revezando' }, { de: 'sensei', para: 'fotos', cor: 'matcha', tag: 'OrbStack' }], rotuloTronco: '32 GB', marcas: ['MEMÓRIA: SOLDADA', 'BANDA: 170 GB/S', 'USO: ~25 GB'] },
    decisao: {
      escolhido: 'Mac mini M6 de 32 GB como motor principal; M5 Pro de 48 ou 64 GB só se o orçamento deixar',
      data: '03/11/2026', adr: 'Estudo · IA local no homelab',
      restricoes: [{ icone: 'group', texto: 'Duas pessoas: texto, imagem e código' }, { icone: 'bolt', texto: 'Pouca energia ligado 24/7' }, { icone: 'lock', texto: 'Memória não aumenta' }],
      nota: 'O guia previa o M6 de 16 GB; desde 03/11/2026 o guia, o painel de preços e o 3D do rack usam o de 32 GB.',
      criterios: ['Modelo de 27B', 'Texto + imagem', 'Velocidade'],
      opcoes: [
        { rotulo: 'Escolhida', nome: 'M6 32 GB', escolhida: true, valores: [['sim', 'ok'], ['revezando', 'meio'], ['~9,7 tok/s', 'meio']] },
        { rotulo: 'A', nome: 'M6 16 GB', valores: [['não', 'nao'], ['só um por vez', 'nao'], ['—', 'meio']], descartada: 'Não tem memória para o que a casa quer.' },
        { rotulo: 'B', nome: 'M5 Pro 64 GB', valores: [['sim, até 70B', 'ok'], ['juntos', 'ok'], ['~o dobro', 'ok']], descartada: 'O salto que vale a pena, mas bem mais caro: fica como opção.' },
      ],
      ganhos: ['Modelos de 27B a 35B em casa', 'Baixo consumo para ficar sempre ligado'],
      custos: ['Pedidos simultâneos entram em fila', 'Imagem e texto grandes revezam'],
      reavaliar: ['Se texto, imagem e tarefas precisarem rodar juntos sempre'],
      fonte: 'Estudo IA local no homelab e Manual (sensei)', secaoGuia: '1',
      ficha: [['Chip', 'M6 · 12 CPU / 12 GPU'], ['Memória', '32 GB'], ['Disco', '256 GB'], ['Tamanho', '127 × 127 × 50 mm']],
    },
    pratica: {
      passos: [
        { titulo: 'Conferir antes de comprar', onde: ['Anúncio'], itens: ['"32 GB de memória unificada"', 'Não o de 16 GB nem o de 24 GB'], porque: 'A memória não aumenta depois.', conferir: { resultado: 'Sobre este Mac → Memória: 32 GB.' }, antes: '—', depois: 'Mac certo.', foco: { no: 'sensei', rotulo: '32 GB' } },
        { titulo: 'Preparar para ficar ligado', onde: ['Ajustes do Sistema', 'Energia'], itens: ['Religar sozinho após falta de energia', 'Nunca entrar em repouso', 'Tela desligada'], porque: 'O portal de IA não acha um Mac dormindo.', conferir: { resultado: 'O sensei responde de madrugada.' }, antes: 'Mac de mesa.', depois: 'Servidor de IA.', foco: { no: 'sensei', rotulo: 'sem repouso' } },
        { titulo: 'Medir a velocidade', onde: ['sensei', 'Terminal'], porque: 'Confirma o que o estudo prevê.', conferir: { comando: 'ollama run <modelo 27B> --verbose', resultado: 'eval rate: ~9 a 10 tokens/s' }, antes: '—', depois: 'Velocidade conhecida.', foco: { no: 'texto', rotulo: 'tok/s' } },
      ],
    },
  },
  // 3 ─────────────────────────────────────────────────────────────
  {
    id: 'ia/ollama', trilha: 'ia', n: 3, titulo: 'Ollama: baixar e servir modelos', curto: 'Ollama', sub: 'O motor das IAs', kanji: '炉', nivel: 'Intermediário', minutos: 12,
    resumo: [
      'O **Ollama** é o **motor**: carrega o modelo na memória e responde aos pedidos. No sensei ele roda **nativo**, abre no login e fica **sempre** ligado.',
      'Para atender a rede (e não só o próprio Mac), defina **OLLAMA_HOST=0.0.0.0**. Sem isso, o portal de IA no brabinho não acha o sensei.',
      'Depois de baixado, o modelo roda **sem internet e sem mensalidade**. Com 256 GB de disco, guarde só os modelos em uso: os outros podem ser baixados de novo.',
    ],
    acoes: ['Siga um pedido até o Ollama', 'Escolha uma configuração abaixo'],
    ligacoes: [
      { titulo: 'sensei', texto: 'Ollama nativo, principal.', host: 'sensei' },
      { titulo: 'ronin', texto: 'Ollama em Podman com Vulkan, reserva.', host: 'ronin' },
    ],
    exemplo: { titulo: 'Comandos do dia a dia', codigo: 'ollama pull <modelo>    baixa\nollama list             lista os baixados\nollama ps               mostra os carregados\nollama rm <modelo>      apaga\ncurl http://192.168.10.12:11434/api/tags', nota: '11434 é a porta padrão do Ollama.' },
    especificacoes: [['Onde', 'sensei (principal) · ronin (reserva)'], ['Como', 'nativo no sensei; Podman no ronin'], ['Rede', 'OLLAMA_HOST=0.0.0.0'], ['Porta', '11434'], ['Disco', 'só os modelos em uso']],
    chamada: { titulo: 'Fase 1, sem Mac', texto: 'Até o sensei chegar, o brabinho roda modelos de 1B a 3B só com CPU: lentos, mas bons para montar e aprender o sistema.' },
    experimente: {
      titulo: 'O portal chama o sensei', rotulo: 'Configuração → resposta', de: { texto: 'LiteLLM', cor: 'indigo' }, para: { texto: 'Ollama · sensei', cor: 'matcha' },
      opcoes: [
        { nome: 'OLLAMA_HOST=0.0.0.0', destaque: 'matcha', monitor: 'curl', linhas: [{ ok: true, texto: 'Responde em 192.168.10.12:11434' }, { ok: null, texto: 'O portal usa o sensei.' }] },
        { nome: 'SEM A VARIÁVEL', destaque: 'hanko', monitor: 'curl', corta: 'sensei', linhas: [{ ok: false, texto: 'Só atende o próprio Mac' }, { ok: null, texto: 'Sintoma do Manual: portal não acha o sensei.' }] },
        { nome: 'MAC EM REPOUSO', destaque: 'indigo', monitor: 'curl', corta: 'sensei', linhas: [{ ok: false, texto: 'Sem resposta' }, { ok: null, texto: 'O LiteLLM manda para o ronin, se ele estiver acordado.' }] },
      ],
      comando: 'curl http://192.168.10.12:11434/api/tags',
    },
    quiz: { pergunta: 'O que faz OLLAMA_HOST=0.0.0.0?', opcoes: ['Baixa os modelos', 'Faz o Ollama atender a rede, e não só o próprio Mac', 'Liga a GPU'], certa: 1, explicacao: 'Por padrão o Ollama só escuta o próprio computador.' },
    conceitos: ['Motor de modelos', 'Escutar a rede', 'Modelos em disco'], fixado: 'Você sabe deixar o sensei servindo modelos para a casa.',
    cena: { nos: [n('sensei', 'servidor', 350, 85, 'sensei · Ollama', ['192.168.10.12:11434'], 'matcha', 'esq'), n('michi2', 'switch', 350, 215, 'michi2', ['porta 2'], 'grafite', 'dir'), n('apps', 'servidor', 140, 345, 'LiteLLM · LXC apps', ['chama o Ollama'], 'indigo', 'baixo'), n('ronin', 'servidor', 350, 372, 'ronin · Ollama', ['reserva · Vulkan'], 'hanko', 'baixo'), n('disco', 'patch', 560, 345, 'disco 256 GB', ['só os modelos em uso'], 'amber', 'baixo')], ligas: [{ de: 'sensei', para: 'michi2', cor: 'matcha', tronco: true }, { de: 'michi2', para: 'apps', cor: 'indigo', tag: 'pedido' }, { de: 'michi2', para: 'ronin', cor: 'hanko', tag: 'reserva' }, { de: 'sensei', para: 'disco', cor: 'amber', tag: 'pull' }], rotuloTronco: 'VLAN 10', marcas: ['PORTA: 11434', 'HOST: 0.0.0.0', 'SEM INTERNET DEPOIS'] },
    decisao: {
      escolhido: 'Ollama nativo no sensei como motor principal; Ollama no ronin como reserva',
      data: '31/10/2026', adr: 'Manual · IA local',
      restricoes: [{ icone: 'memory', texto: 'GPU do Mac pela memória unificada' }, { icone: 'cloud_off', texto: 'Sem mensalidade' }, { icone: 'swap_horiz', texto: 'Reserva se o Mac cair' }],
      nota: 'Seção 1 do Guia: quatro peças gratuitas dentro de casa: modelo, motor (Ollama), portal (LiteLLM) e chat (Open WebUI).',
      criterios: ['Usa a GPU do Mac', 'Sem custo', 'Simples'],
      opcoes: [
        { rotulo: 'Escolhida', nome: 'Ollama nativo no sensei', escolhida: true, valores: [['sim', 'ok'], ['grátis', 'ok'], ['sim', 'ok']] },
        { rotulo: 'A', nome: 'Ollama em contêiner no Mac', valores: [['não: contêiner no Mac não usa a GPU', 'nao'], ['grátis', 'ok'], ['sim', 'ok']], descartada: 'No Mac, o desempenho vem de rodar nativo, perto da memória unificada.' },
        { rotulo: 'B', nome: 'Só API paga', valores: [['—', 'meio'], ['por uso', 'nao'], ['sim', 'ok']], descartada: 'O projeto não usa API paga; o Claude Pro fica no app, à mão.' },
      ],
      ganhos: ['Modelos rodando em casa, sem mensalidade', 'Reserva no ronin'],
      custos: ['Disco de 256 GB pede faxina de modelos'],
      reavaliar: ['Se o Ollama deixar de suportar os modelos usados'],
      fonte: 'Manual (sensei e IA local) e Guia · seção 1', secaoGuia: '1',
    },
    pratica: {
      passos: [
        { titulo: 'Instalar e abrir para a rede', onde: ['sensei', 'Ollama'], itens: ['Instalar o Ollama nativo, abrindo no login', 'OLLAMA_HOST=0.0.0.0'], porque: 'O portal no brabinho precisa alcançar o sensei.', conferir: { comando: 'curl http://192.168.10.12:11434/api/tags', resultado: '{"models":[...]}' }, antes: 'Só local.', depois: 'Servindo a rede.', foco: { no: 'sensei', rotulo: '0.0.0.0' } },
        { titulo: 'Baixar os modelos escolhidos', onde: ['sensei', 'Terminal'], itens: ['Os do estudo "IA local no homelab"'], porque: 'Baixa uma vez e roda sem internet.', conferir: { comando: 'ollama list', resultado: 'os modelos e o tamanho de cada um' }, antes: 'Sem modelos.', depois: 'Modelos prontos.', foco: { no: 'disco', rotulo: 'pull' } },
        { titulo: 'Faxina de disco', onde: ['sensei', 'Terminal'], itens: ['A cada 3 meses: apagar os que não usa'], porque: '256 GB acabam rápido com modelos.', conferir: { comando: 'ollama rm <modelo>', resultado: 'deleted' }, antes: 'Disco enchendo.', depois: 'Só os em uso.', foco: { no: 'disco', rotulo: 'faxina' } },
      ],
    },
  },
  // 4 ─────────────────────────────────────────────────────────────
  {
    id: 'ia/portal', trilha: 'ia', n: 4, titulo: 'Open WebUI e LiteLLM: o chat e o portal', curto: 'Open WebUI e LiteLLM', sub: 'Uma porta para todos os motores', kanji: '門', nivel: 'Intermediário', minutos: 12,
    resumo: [
      'O **Open WebUI** (ia.lan.exemplo.com.br) é o chat: parecido com o ChatGPT, com **conta por pessoa**, histórico e conversa com documentos. Ele fala só com o **LiteLLM**.',
      'O **LiteLLM** é o **portal único**, compatível com a API da OpenAI: sabe **quem usa o quê**, e manda o pedido para o **sensei** ou, se ele cair, para o **ronin**. Os dois estão cadastrados com o **mesmo nome de modelo**, com prioridade para o sensei.',
      'Com pesquisa, o Open WebUI consulta o **SearXNG** antes de responder. O **Claude Pro** fica como reserva **manual**, no app: a assinatura não vira API, então o portal não o chama.',
    ],
    acoes: ['Siga uma pergunta do chat ao modelo', 'Derrube um motor abaixo'],
    ligacoes: [
      { titulo: 'LXC apps', texto: 'Open WebUI, LiteLLM (com Postgres) e SearXNG.', host: 'brabinho' },
      { titulo: 'sensei', texto: 'Motor principal.', host: 'sensei' },
      { titulo: 'ronin', texto: 'Motor reserva, se estiver acordado.', host: 'ronin' },
    ],
    exemplo: { titulo: 'Como uma pergunta anda', codigo: 'Open WebUI → LiteLLM → Ollama do sensei → resposta\n                      ↘ Ollama do ronin (se o sensei estiver fora)\ncom pesquisa: Open WebUI → SearXNG → LiteLLM → …', nota: 'Manual (IA local).' },
    especificacoes: [['Chat', 'Open WebUI · ia.lan.exemplo.com.br'], ['Portal', 'LiteLLM + Postgres'], ['Busca', 'SearXNG'], ['Motores', 'sensei (1º) · ronin (2º)'], ['Por pessoa', 'uma chave com orçamento no LiteLLM']],
    chamada: { titulo: 'Documentos sensíveis ficam em casa', texto: 'O que vai para o Claude sai da rede. Contratos e notas fiscais: só no modelo local.' },
    experimente: {
      titulo: 'Quem responde?', rotulo: 'Situação → motor', de: { texto: 'Open WebUI', cor: 'amber' }, para: { texto: 'LiteLLM', cor: 'indigo' },
      opcoes: [
        { nome: 'TUDO NO AR', destaque: 'matcha', monitor: 'LiteLLM', linhas: [{ ok: true, texto: 'sensei responde' }, { ok: null, texto: 'Prioridade 1.' }] },
        { nome: 'SENSEI FORA', destaque: 'indigo', monitor: 'LiteLLM', corta: 'sensei', linhas: [{ ok: true, texto: 'ronin responde, se estiver acordado' }, { ok: null, texto: 'Mais lento: modelos de até 14B.' }] },
        { nome: 'OS DOIS FORA', destaque: 'hanko', monitor: 'LiteLLM', corta: 'ronin', linhas: [{ ok: false, texto: '"Nenhum motor disponível"' }, { ok: null, texto: 'Acorde o ronin pelo Home Assistant ou use o Claude Pro no app.' }] },
      ],
    },
    quiz: { pergunta: 'Por que o LiteLLM não chama o Claude Pro sozinho?', opcoes: ['Porque é lento', 'Porque a assinatura Pro não vira API', 'Porque está bloqueado no seki'], certa: 1, explicacao: 'Apps e o portal só chamariam o Claude com a API paga, cobrada à parte; ela fica desligada.' },
    conceitos: ['Portal compatível com OpenAI', 'Motor reserva', 'Busca local (SearXNG)'], fixado: 'Você sabe o caminho de uma pergunta e quem responde quando um motor cai.',
    cena: { nos: [n('cel', 'celular', 350, 85, 'Open WebUI', ['ia.lan', 'conta por pessoa'], 'amber', 'esq'), n('apps', 'servidor', 350, 215, 'LiteLLM · LXC apps', ['portal único'], 'indigo', 'dir'), n('searx', 'servidor', 140, 345, 'SearXNG', ['busca sem rastreio'], 'grafite', 'baixo'), n('sensei', 'servidor', 350, 372, 'sensei', ['prioridade 1'], 'matcha', 'baixo'), n('ronin', 'servidor', 560, 345, 'ronin', ['prioridade 2'], 'hanko', 'baixo')], ligas: [{ de: 'cel', para: 'apps', cor: 'amber', tronco: true }, { de: 'cel', para: 'searx', cor: 'grafite', tag: 'pesquisa' }, { de: 'apps', para: 'sensei', cor: 'matcha', tag: '1º' }, { de: 'apps', para: 'ronin', cor: 'hanko', tag: '2º' }], rotuloTronco: 'API OPENAI', marcas: ['CHAT: OPEN WEBUI', 'PORTAL: LITELLM', 'CLAUDE: SÓ NO APP'] },
    decisao: {
      escolhido: 'Open WebUI para pessoas, LiteLLM como portal único com sensei e ronin; Claude Pro só no app',
      data: '29/10/2026', adr: 'Guia · seção 1',
      restricoes: [{ icone: 'group', texto: 'Conta por pessoa' }, { icone: 'swap_horiz', texto: 'Trocar de motor sem mudar os apps' }, { icone: 'money_off', texto: 'Sem API paga' }],
      nota: 'Seus apps podem usar a IA local trocando o endereço da API da OpenAI pelo do LiteLLM.',
      criterios: ['Contas e controle', 'Troca de motor', 'Custo'],
      opcoes: [
        { rotulo: 'Escolhida', nome: 'Open WebUI + LiteLLM', escolhida: true, valores: [['sim', 'ok'], ['automática', 'ok'], ['grátis', 'ok']] },
        { rotulo: 'A', nome: 'Open WebUI direto no Ollama', valores: [['sim', 'ok'], ['manual', 'nao'], ['grátis', 'ok']], descartada: 'Sem portal, cada app teria de saber de cada motor.' },
        { rotulo: 'B', nome: 'Ligar a API paga do Claude', valores: [['sim', 'ok'], ['automática', 'ok'], ['por uso', 'nao']], descartada: 'A conexão da API fica desligada; pode ser ativada no futuro se valer a pena.' },
      ],
      ganhos: ['Um endereço só para todos os apps', 'O sensei pode cair sem parar o chat'],
      custos: ['Mais uma peça (LiteLLM + Postgres) no LXC apps'],
      reavaliar: ['Se um dia contratar uma API: o LiteLLM a coloca no mesmo portal'],
      fonte: 'Guia · seção 1 e Manual (IA local)', secaoGuia: '1',
    },
    pratica: {
      passos: [
        { titulo: 'Subir as pilhas', onde: ['Dockge', 'LXC apps'], itens: ['LiteLLM com Postgres', 'Open WebUI', 'SearXNG'], porque: 'As três peças do portal ficam juntas no LXC apps.', conferir: { comando: 'docker ps', resultado: 'litellm, postgres, open-webui e searxng em Up' }, antes: '—', depois: 'Portal no ar.', foco: { no: 'apps', rotulo: 'pilhas' } },
        { titulo: 'Cadastrar os motores', onde: ['LiteLLM', 'Models'], itens: ['sensei e ronin com o mesmo nome de modelo', 'Prioridade: sensei primeiro', 'Uma chave por usuário'], porque: 'Mesmo nome = o LiteLLM troca sozinho quando um cai.', conferir: { comando: 'curl http://192.168.10.22:<porta do LiteLLM>/v1/models -H "Authorization: Bearer <chave>"', resultado: 'o nome do modelo listado' }, antes: '—', depois: 'Dois motores, um nome.', foco: { no: 'apps', rotulo: 'mesmo nome' } },
        { titulo: 'Configurar o chat', onde: ['Open WebUI', 'Admin'], itens: ['Apontar para o LiteLLM', 'Busca pelo SearXNG', 'Contas da família e modelos por conta'], porque: 'Cada pessoa com o seu histórico.', conferir: { resultado: 'ia.lan.exemplo.com.br responde com o modelo do sensei.' }, antes: '—', depois: 'Chat da casa.', foco: { no: 'cel', rotulo: 'ia.lan' } },
        { titulo: 'Testar a reserva', onde: ['sensei'], itens: ['Fechar o Ollama do sensei com o ronin acordado', 'Fazer uma pergunta'], porque: 'Prova que a troca de motor funciona.', conferir: { resultado: 'A resposta vem, mais lenta, do ronin.' }, antes: 'Sem prova.', depois: 'Reserva provada.', foco: { no: 'ronin', rotulo: '2º motor' } },
      ],
    },
  },
  // 5 ─────────────────────────────────────────────────────────────
  {
    id: 'ia/fotos-voz', trilha: 'ia', n: 5, titulo: 'Immich ML e Whisper: fotos e voz', curto: 'Immich ML e Whisper', sub: 'IA a serviço dos apps', kanji: '写声', nivel: 'Intermediário', minutos: 10,
    resumo: [
      'O **Immich** guarda as fotos no kura, mas a **análise** (rostos, busca por texto) é pesada. Ela roda no **Immich ML**, um contêiner no **sensei** (OrbStack), e o Immich do kura aponta para ele. Isso libera ~2 GB da memória do NAS.',
      'Se o sensei estiver fora, o **ronin** é a reserva do Immich ML, **de madrugada** (02h30 às 05h30), na **mesma versão** do Immich do kura.',
      'O **Whisper** transcreve áudio: reuniões, ditados e legendas. No sensei ele é chamado **sob demanda** pelo **n8n**. Com o **Piper**, ele também é a base de um assistente de voz local no Home Assistant.',
    ],
    acoes: ['Siga uma foto nova até a análise'],
    ligacoes: [
      { titulo: 'kura', texto: 'Immich guarda as fotos e chama o Immich ML.', host: 'kura' },
      { titulo: 'sensei', texto: 'Immich ML (OrbStack) e Whisper.', host: 'sensei' },
      { titulo: 'ronin', texto: 'Immich ML reserva, de madrugada.', host: 'ronin' },
    ],
    exemplo: { titulo: 'Quem faz o quê', codigo: 'kura    Immich: guarda, mostra, faz backup\nsensei  Immich ML: rostos e busca (sempre)\nronin   Immich ML reserva (02h30 a 05h30)\nsensei  Whisper: transcrição (sob demanda, via n8n)', nota: 'A versão do Immich ML tem que ser a mesma do Immich.' },
    especificacoes: [['Immich', 'kura (TrueNAS)'], ['Immich ML', 'sensei, contêiner no OrbStack'], ['Reserva', 'ronin, de madrugada'], ['Whisper', 'sensei, chamado pelo n8n'], ['Ganho no kura', '~2 GB de memória livres na fase 3']],
    chamada: { titulo: 'Fotos do celular', texto: 'O app Immich envia fotos e vídeos ao kura continuamente, em casa: é uma das camadas do backup.' },
    experimente: {
      titulo: 'Foto nova no Immich', rotulo: 'Situação → quem analisa', de: { texto: 'kura · Immich', cor: 'indigo' }, para: { texto: 'Immich ML', cor: 'matcha' },
      opcoes: [
        { nome: 'SENSEI NO AR', destaque: 'matcha', monitor: 'Immich · Jobs', linhas: [{ ok: true, texto: 'sensei analisa na hora' }, { ok: null, texto: 'Rostos e busca prontos em seguida.' }] },
        { nome: 'SENSEI FORA', destaque: 'indigo', monitor: 'Immich · Jobs', corta: 'sensei', linhas: [{ ok: null, texto: 'Fica na fila até a madrugada' }, { ok: true, texto: 'O ronin analisa entre 02h30 e 05h30' }] },
        { nome: 'VERSÕES DIFERENTES', destaque: 'hanko', monitor: 'Immich · Jobs', corta: 'ronin', linhas: [{ ok: false, texto: 'Immich ML de outra versão falha' }, { ok: null, texto: 'Atualize o Immich e o ML juntos.' }] },
      ],
    },
    quiz: { pergunta: 'Por que a análise de fotos sai do kura?', opcoes: ['Porque o kura não tem disco', 'Para liberar memória do NAS e usar o chip do Mac', 'Porque o Immich exige'], certa: 1, explicacao: 'O kura tem 16 GB apertados; o sensei faz a análise com folga.' },
    conceitos: ['Serviço de ML separado', 'Mesma versão', 'Transcrição local'], fixado: 'Você sabe onde cada IA de apoio roda e o que acontece se o sensei cair.',
    cena: { nos: [n('kura', 'servidor', 350, 85, 'kura · Immich', ['guarda as fotos'], 'indigo', 'esq'), n('michi1', 'switch', 350, 215, 'michi1 → michi2', ['ponte 2,5 Gb'], 'grafite', 'dir'), n('cel', 'celular', 140, 345, 'App Immich', ['envia em casa'], 'amber', 'baixo'), n('sensei', 'servidor', 350, 372, 'sensei · Immich ML', ['+ Whisper'], 'matcha', 'baixo'), n('ronin', 'servidor', 560, 345, 'ronin · ML reserva', ['02h30 a 05h30'], 'hanko', 'baixo')], ligas: [{ de: 'kura', para: 'michi1', cor: 'indigo', tronco: true }, { de: 'cel', para: 'kura', cor: 'amber', tag: 'fotos' }, { de: 'michi1', para: 'sensei', cor: 'matcha', tag: 'análise' }, { de: 'michi1', para: 'ronin', cor: 'hanko', tag: 'reserva' }], rotuloTronco: 'ML REMOTO', marcas: ['FOTOS: NO KURA', 'ANÁLISE: SENSEI', 'RESERVA: RONIN'] },
    decisao: {
      escolhido: 'Immich ML no sensei (OrbStack), reserva no ronin de madrugada; Whisper no sensei sob demanda',
      data: '31/10/2026', adr: 'Guia · seção 22',
      restricoes: [{ icone: 'memory', texto: 'kura com ~14,6 de 16 GB' }, { icone: 'photo_library', texto: 'Fotos chegam todo dia' }, { icone: 'bedtime', texto: 'ronin só de madrugada' }],
      nota: 'Até o Mac chegar, a análise de fotos roda no kura e aperta a memória; ela sai do NAS na fase 3.',
      criterios: ['Memória do kura', 'Velocidade', 'Reserva'],
      opcoes: [
        { rotulo: 'Escolhida', nome: 'ML no sensei, reserva no ronin', escolhida: true, valores: [['libera ~2 GB', 'ok'], ['rápida', 'ok'], ['madrugada', 'meio']] },
        { rotulo: 'A', nome: 'ML no próprio kura', valores: [['apertada', 'nao'], ['lenta', 'nao'], ['—', 'meio']], descartada: 'Só até a fase 3: o kura fica sem folga.' },
        { rotulo: 'B', nome: 'Desligar a análise', valores: [['libera', 'ok'], ['—', 'meio'], ['—', 'meio']], descartada: 'Perderia rostos e busca por texto nas fotos.' },
      ],
      ganhos: ['kura com folga de memória', 'Análise rápida no chip do Mac'],
      custos: ['Duas versões para manter iguais (Immich e ML)'],
      reavaliar: ['Se o sensei não for comprado: o ronin vira o principal'],
      fonte: 'Guia · seções 21 e 22; Manual (sensei e kura)', secaoGuia: '22',
    },
    pratica: {
      passos: [
        { titulo: 'Immich ML no sensei', onde: ['sensei', 'OrbStack'], itens: ['Contêiner do Immich ML na mesma versão do Immich do kura'], porque: 'Versões diferentes falham.', conferir: { resultado: 'Contêiner em execução no OrbStack.' }, antes: 'Análise no kura.', depois: 'Análise no sensei.', foco: { no: 'sensei', rotulo: 'Immich ML' } },
        { titulo: 'Apontar o Immich', onde: ['Immich', 'Administração', 'Machine Learning'], itens: ['URL do ML no sensei', 'Desligar a análise local do kura'], porque: 'Libera a memória do NAS.', conferir: { resultado: 'Os jobs de rostos rodam e o kura fica com memória livre.' }, antes: '—', depois: 'kura com folga.', foco: { no: 'kura', rotulo: 'URL do ML' } },
        { titulo: 'Whisper sob demanda', onde: ['n8n', 'fluxo de transcrição'], itens: ['O n8n chama o Whisper no sensei com o áudio'], porque: 'Transcrever sem mandar nada para fora.', conferir: { resultado: 'O texto do áudio volta no fluxo.' }, antes: '—', depois: 'Transcrição local.', foco: { no: 'sensei', rotulo: 'Whisper' } },
      ],
    },
  },
  // 6 ─────────────────────────────────────────────────────────────
  {
    id: 'ia/ronin', trilha: 'ia', n: 6, titulo: 'O ronin como segundo motor (Vulkan)', curto: 'ronin e Vulkan', sub: 'Reserva que dá lugar ao jogo', kanji: '浪人', nivel: 'Avançado', minutos: 12,
    resumo: [
      'O ronin (**SER7**, Ryzen 7 7840HS, **Radeon 780M**, 32 GB) roda o **Ollama em Podman** com modelos de **até 14B** (~9 GB). Ele entra no LiteLLM **depois do sensei**.',
      'O **780M não está na lista do ROCm**: o Ollama usa o **Vulkan**, que liga sozinho. O ROCm com HSA_OVERRIDE_GFX_VERSION fica só como teste. Na BIOS, **8 GB de memória para o gráfico** (UMA frame buffer).',
      '**O jogo tem prioridade**: quando uma sessão do Sunshine começa, o Ollama é **pausado**; ao terminar, volta. Antes da fase 3, ou se o Mac não for comprado, o ronin é o **motor principal**.',
    ],
    acoes: ['Comece um jogo abaixo e veja o Ollama'],
    ligacoes: [{ titulo: 'ronin', texto: 'Bazzite, Ollama em Podman com /dev/dri.', host: 'ronin' }],
    exemplo: { titulo: 'Quadlet do Ollama (trecho, ilustrativo)', codigo: '[Container]\nImage=docker.io/ollama/ollama\nAddDevice=/dev/dri\nVolume=ollama:/root/.ollama\nPublishPort=11434:11434\n\n[Install]\nWantedBy=default.target', nota: 'O usuário precisa estar no grupo render; o arquivo fica em ~/.config/containers/systemd/, guardado no Git.' },
    especificacoes: [['Gráfico', 'Radeon 780M · Vulkan'], ['Memória do gráfico', '8 GB (UMA, na BIOS)'], ['Modelos', 'até 14B (~9 GB)'], ['Como roda', 'Podman (Quadlet) com /dev/dri'], ['Prioridade', 'o jogo pausa o Ollama']],
    chamada: { titulo: 'Memória sem briga', texto: 'Jogo, madrugada e laboratório não acontecem juntos: os 32 GB do ronin cabem com folga.' },
    experimente: {
      titulo: 'Alguém começou a jogar', rotulo: 'Momento → Ollama do ronin', de: { texto: 'Sunshine', cor: 'hanko' }, para: { texto: 'Ollama', cor: 'indigo' },
      opcoes: [
        { nome: 'SEM JOGO', destaque: 'matcha', monitor: 'systemctl --user', linhas: [{ ok: true, texto: 'ollama ativo: reserva do sensei' }, { ok: null, texto: 'Modelos de até 14B.' }] },
        { nome: 'JOGO COMEÇOU', destaque: 'hanko', monitor: 'systemctl --user', corta: 'ollama', linhas: [{ ok: null, texto: 'Sunshine roda: systemctl --user stop ollama tdarr-node immich-ml' }, { ok: true, texto: 'Toda a GPU para o jogo' }] },
        { nome: 'JOGO TERMINOU', destaque: 'indigo', monitor: 'systemctl --user', linhas: [{ ok: true, texto: 'Os serviços voltam' }, { ok: null, texto: 'Repouso depois de 30 min sem uso.' }] },
      ],
      comando: 'systemctl --user status ollama',
    },
    quiz: { pergunta: 'Por que o Ollama do ronin usa Vulkan, e não ROCm?', opcoes: ['Porque é mais novo', 'Porque o 780M não está na lista do ROCm', 'Porque o Bazzite não tem ROCm'], certa: 1, explicacao: 'O Ollama usa o Vulkan sozinho no 780M; o ROCm forçado fica só como teste.' },
    conceitos: ['Vulkan × ROCm', 'Memória UMA', 'Prioridade do jogo'], fixado: 'Você sabe por que o ronin é um bom reserva e como ele dá lugar ao jogo.',
    cena: { nos: [n('ronin', 'servidor', 350, 85, 'ronin · SER7', ['780M · Vulkan', '32 GB'], 'hanko', 'esq'), n('sunshine', 'servidor', 350, 215, 'Sunshine', ['prioridade máxima'], 'amber', 'dir'), n('ollama', 'servidor', 140, 345, 'Ollama (Podman)', ['até 14B'], 'indigo', 'baixo'), n('tdarr', 'servidor', 350, 372, 'Tdarr e Immich ML', ['madrugada'], 'grafite', 'baixo'), n('apps', 'servidor', 560, 345, 'LiteLLM', ['ronin = 2º motor'], 'indigo', 'baixo')], ligas: [{ de: 'ronin', para: 'sunshine', cor: 'hanko', tronco: true }, { de: 'sunshine', para: 'ollama', cor: 'indigo', tag: 'pausa no jogo' }, { de: 'sunshine', para: 'tdarr', cor: 'grafite', tag: 'pausa no jogo' }, { de: 'apps', para: 'ollama', cor: 'indigo', tag: '2º' }], rotuloTronco: 'JOGO 1º', marcas: ['GPU: VULKAN', 'UMA: 8 GB', 'ATÉ 14B'] },
    decisao: {
      escolhido: 'Ollama no ronin com Vulkan, modelos de até 14B, pausado durante o jogo',
      data: '31/10/2026', adr: 'Guia · seção 22',
      restricoes: [{ icone: 'sports_esports', texto: 'Jogo sempre em primeiro' }, { icone: 'memory', texto: '780M fora do ROCm' }, { icone: 'bedtime', texto: 'Dorme fora das janelas' }],
      nota: 'Verificação de 31/10/2026: "A IA do ronin usa o Vulkan, porque o 780M não está na lista do ROCm."',
      criterios: ['Funciona no 780M', 'Convive com o jogo', 'Manutenção'],
      opcoes: [
        { rotulo: 'Escolhida', nome: 'Vulkan, Ollama pausado no jogo', escolhida: true, valores: [['sim, sozinho', 'ok'], ['sim', 'ok'], ['simples', 'ok']] },
        { rotulo: 'A', nome: 'ROCm forçado (HSA_OVERRIDE)', valores: [['não garantido', 'meio'], ['sim', 'ok'], ['frágil', 'nao']], descartada: 'Fica só como teste.' },
        { rotulo: 'B', nome: 'Só CPU', valores: [['sim', 'ok'], ['sim', 'ok'], ['lenta', 'nao']], descartada: 'Desperdiça o gráfico do Ryzen.' },
      ],
      ganhos: ['Um segundo motor sem compra', 'O jogo nunca disputa a GPU'],
      custos: ['Só responde com o ronin acordado', 'Modelos menores que os do sensei'],
      reavaliar: ['Se o 780M entrar na lista do ROCm'],
      fonte: 'Guia · seção 22 e Manual (ronin, IA local)', secaoGuia: '22',
    },
    pratica: {
      passos: [
        { titulo: 'BIOS: memória do gráfico', onde: ['BIOS do ronin'], itens: ['UMA frame buffer = 8 GB'], porque: 'O Ollama e o Tdarr usam essa memória do gráfico.', conferir: { resultado: 'O sistema mostra 8 GB reservados para o gráfico.' }, antes: 'Pouca memória de vídeo.', depois: '8 GB para a GPU.', foco: { no: 'ronin', rotulo: 'UMA 8 GB' } },
        { titulo: 'Ollama em Podman', onde: ['ronin', '~/.config/containers/systemd/'], itens: ['Quadlet com ollama/ollama e /dev/dri', 'Usuário no grupo render'], porque: 'Vira um serviço do sistema, guardado no Git.', conferir: { comando: 'systemctl --user status ollama', resultado: 'active (running)' }, antes: '—', depois: 'Ollama com GPU.', foco: { no: 'ollama', rotulo: 'Podman' } },
        { titulo: 'Pausa no jogo', onde: ['Sunshine', 'Command Preparations'], itens: ['Início: systemctl --user stop ollama tdarr-node immich-ml', 'Fim: os comandos inversos'], porque: 'O jogo tem prioridade máxima.', conferir: { resultado: 'Durante o jogo, ollama inativo; depois, ativo.' }, antes: 'IA disputando a GPU.', depois: 'Jogo com a GPU toda.', foco: { no: 'sunshine', rotulo: 'stop / start' } },
        { titulo: 'Cadastrar no LiteLLM', onde: ['LiteLLM', 'Models'], itens: ['ronin com o mesmo nome de modelo do sensei, prioridade 2'], porque: 'A troca é automática quando o sensei cai.', conferir: { resultado: 'Com o sensei fora, a resposta vem do ronin.' }, antes: '—', depois: '2º motor.', foco: { no: 'apps', rotulo: 'prioridade 2' } },
      ],
    },
  },
];
