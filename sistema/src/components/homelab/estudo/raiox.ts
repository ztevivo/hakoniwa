// Raio-x do aparelho (nov10): as camadas de cada aparelho do hakoniwa, do hardware aos serviços.
// Desenho: Stitch "Modal Raio-x do aparelho: kura" (docs/stitch-telas/homelab-redesign/html/raio-x-aparelho.html).
// Fonte: Manual do homelab (equipamentos) e Guia, seção 14 (energia, com a tarifa de R$ 1,11/kWh).
// O IP, a VLAN, a porta e a tomada mostrados no modal vêm do cadastro do item (Rede e instalação).
// Nada aqui é medição ao vivo: uptime, temperatura e ping só existem depois da instalação.

export interface Camada { titulo: string; detalhe?: string; texto: string; chips?: string[]; lateral?: string }
export interface RaioX {
  host: string;
  kanji?: string;
  papel: string;
  icone: string;
  etapa: string;
  hardware: Camada;
  sistema: Camada;
  armazenamento?: Camada & { foco?: boolean };
  apps: { nome: string; desc: string }[];
  servicos: { url: string; desc: string }[];
  conexoes: { icone: string; rotulo: string; titulo: string; sub: string }[];
  energia: { media: string; kwh: string; rs: string; estimativa: boolean };
  estudar: { rotulo: string; trilha: string };
}

export const RAIOX: RaioX[] = [
  {
    host: 'seki', kanji: '関', papel: 'Roteador e firewall', icone: 'router', etapa: '1',
    hardware: { titulo: 'TP-Link Omada ER706W', detalhe: '(com o W: versão com Wi-Fi)', texto: 'Roteador VPN com Wi-Fi 6 AX3000. É a peça mais crítica da casa: se ele parar, param a internet, o Wi-Fi e as VLANs.', chips: ['1 WAN Gigabit', '4 LAN/WAN Gigabit', '1 SFP', 'Wi-Fi 6 AX3000', 'NAT ~937 Mb/s'] },
    sistema: { titulo: 'Firmware Omada', texto: 'Gerenciado pela página própria e, depois, pelo Omada Controller no LXC rede do brabinho.', lateral: 'Omada' },
    apps: [{ nome: 'Firewall entre VLANs', desc: '10, 20, 30 e 40 (a 50 ele não conhece)' }, { nome: 'Duas internets', desc: 'fibra na WAN 1, Starlink na WAN 2' }, { nome: 'DHCP', desc: 'um por VLAN, com IPs reservados' }, { nome: 'WireGuard', desc: 'VPN de reserva com o rack desligado' }],
    servicos: [{ url: 'omada.lan.exemplo.com.br', desc: 'Painel Omada' }],
    conexoes: [
      { icone: 'cable', rotulo: 'WAN 1', titulo: 'Nokia da Você Telecom', sub: 'tudo repassado ao seki pela DMZ' },
      { icone: 'router', rotulo: 'LAN', titulo: 'Porta 1 do hashi', sub: 'VLANs 10, 20, 30 e 40 com etiqueta' },
      { icone: 'battery_charging_full', rotulo: 'ENERGIA', titulo: 'Tomada 1 do hori', sub: 'fonte 12 V / 2 A' },
    ],
    energia: { media: '~10 W', kwh: '7,3', rs: '8,10', estimativa: true },
    estudar: { rotulo: 'Guia › Fundamentos de rede', trilha: 'rede' },
  },
  {
    host: 'hashi', kanji: '橋', papel: 'Switch de cima', icone: 'hub', etapa: '1 (comprado)',
    hardware: { titulo: 'TP-Link Omada ES205G', texto: 'Switch gerenciável de 5 portas. Leva cada VLAN aos cômodos e um cabo-tronco ao rack. Comprado em 05/11/2026.', chips: ['5 × 1 Gb/s', 'VLAN 802.1Q', 'até 3,1 W'] },
    sistema: { titulo: 'Firmware Omada', texto: 'Configurado pela página própria ou pelo Omada Controller.', lateral: 'Omada' },
    apps: [{ nome: 'Porta 1', desc: 'seki: 10, 20, 30 e 40 com etiqueta' }, { nome: 'Portas 2 e 3', desc: 'TVs da sala e da suíte: VLAN 30' }, { nome: 'Porta 4', desc: 'escritório: 10, 20 e 30 com etiqueta' }, { nome: 'Porta 5', desc: 'hub M6: VLAN 20' }],
    servicos: [],
    conexoes: [
      { icone: 'router', rotulo: 'TRONCO', titulo: 'seki (LAN)', sub: 'todas as VLANs da casa' },
      { icone: 'battery_charging_full', rotulo: 'ENERGIA', titulo: 'Tomada 2 do hori', sub: 'fonte de 5 V' },
    ],
    energia: { media: 'até 3,1 W', kwh: '2,3', rs: '2,51', estimativa: false },
    estudar: { rotulo: 'Guia › Fundamentos de rede › VLANs', trilha: 'rede' },
  },
  {
    host: 'michi1', kanji: '道', papel: 'Switches dos racks', icone: 'hub', etapa: '3',
    hardware: { titulo: 'Cudy HS105 3.0 (Easy-Managed)', detalhe: '× 2: michi1 e michi2', texto: 'Switches de 2,5 Gb/s com VLAN. O HS105 1.0 não é gerenciável: confira "3.0" no anúncio.', chips: ['5 × 2,5 Gb/s', 'VLAN 802.1Q', '119 × 85 × 28 mm', 'fonte 12 V'] },
    sistema: { titulo: 'Página de gerência', texto: 'VLANs configuradas na página de cada switch. A VLAN 50 existe só neles: o seki e o hashi não a conhecem.' },
    apps: [{ nome: 'michi1 · 1', desc: 'parede (todas as VLANs)' }, { nome: 'michi1 · 2 e 3', desc: 'kura e brabinho' }, { nome: 'michi1 · 5', desc: 'ponte até o michi2' }, { nome: 'michi2', desc: 'sensei, ronin e shinobi' }],
    servicos: [],
    conexoes: [
      { icone: 'battery_charging_full', rotulo: 'ENERGIA', titulo: 'michi1: tomada 4 do ishigaki', sub: 'michi2: tomada 3' },
      { icone: 'settings_ethernet', rotulo: 'IPS', titulo: '192.168.10.2 e 192.168.10.3', sub: 'michi1 (TT 1) e michi2 (TT 2)' },
    ],
    energia: { media: '~5 W cada', kwh: '3,6', rs: '4,05', estimativa: true },
    estudar: { rotulo: 'Guia › Fundamentos de rede › VLANs', trilha: 'rede' },
  },
  {
    host: 'kura', kanji: '蔵', papel: 'NAS primário', icone: 'dns', etapa: '5',
    hardware: { titulo: 'Beelink ME mini', detalhe: '(Intel N150 · 16 GB soldados · eMMC 64 GB)', texto: 'Mini PC em forma de cubo, feito para ser NAS: 6 encaixes M.2 NVMe, sem disco SATA.', chips: ['2 × 2,5 Gb/s', '6 × M.2 NVMe', 'fonte interna 45 W'] },
    sistema: { titulo: 'TrueNAS', texto: 'Cuida do espelho dos SSDs, dos snapshots e dos apps, e compartilha as pastas na rede (SMB). Teste a versão atual na eMMC antes de copiar dados.', lateral: 'na eMMC' },
    armazenamento: { titulo: '3 × Kingston NV3 2 TB', detalhe: '(M.2 NVMe, sem dissipador)', texto: 'Conjunto "dados" com 2 SSDs em espelho (~1,8 TB úteis): se um morrer, o outro mantém tudo. Conjunto "midia" com 1 SSD sozinho. Snapshots de hora em hora e replicação noturna.', foco: true },
    apps: [{ nome: 'Immich', desc: 'fotos' }, { nome: 'Jellyfin', desc: 'filmes e séries' }, { nome: 'Paperless', desc: 'documentos' }, { nome: 'Nextcloud', desc: 'arquivos' }, { nome: 'AdGuard reserva', desc: 'DNS se o brabinho cair' }, { nome: 'NUT (mestre)', desc: 'falta de luz' }],
    servicos: [{ url: 'fotos.lan.exemplo.com.br', desc: 'Immich' }, { url: 'filmes.lan.exemplo.com.br', desc: 'Jellyfin' }, { url: 'docs.lan.exemplo.com.br', desc: 'Paperless' }, { url: 'nuvem.lan.exemplo.com.br', desc: 'Nextcloud' }],
    conexoes: [
      { icone: 'router', rotulo: 'REDE', titulo: 'musubi1 · 2 → michi1 · 2', sub: 'só VLAN 10, sem etiqueta' },
      { icone: 'battery_charging_full', rotulo: 'ENERGIA', titulo: 'Tomada 2 do ishigaki', sub: 'USB de dados do nobreak na USB 2.0 de trás' },
    ],
    energia: { media: '~10 W', kwh: '7,3', rs: '8,10', estimativa: false },
    estudar: { rotulo: 'Guia › Servidores › TrueNAS', trilha: 'servidores' },
  },
  {
    host: 'brabinho', papel: 'Servidor Proxmox', icone: 'computer', etapa: '5',
    hardware: { titulo: 'Beelink EQ14', detalhe: '(Intel N150 · 16 GB DDR4 · SSD 500 GB)', texto: 'Mini PC silencioso e econômico que divide uma máquina em várias: VMs e contêineres LXC.', chips: ['2 × 2,5 Gb/s', 'fonte interna'] },
    sistema: { titulo: 'Proxmox VE', texto: 'Memória estimada: ~14 GB dos 16 GB com tudo ligado. A ponte vmbr0 fica com "VLAN aware" ligado.', lateral: 'VMs e LXCs' },
    apps: [{ nome: 'LXC rede (.21)', desc: 'AdGuard, Omada Controller, Tailscale' }, { nome: 'VM casa (.20)', desc: 'Home Assistant OS' }, { nome: 'LXC apps (.22)', desc: 'Caddy, Homepage, Vaultwarden, Open WebUI' }, { nome: 'LXC monitor (.23)', desc: 'Prometheus, Grafana' }, { nome: 'VM mon (.24)', desc: 'OPNsense do laboratório, sob demanda' }],
    servicos: [{ url: 'painel.lan.exemplo.com.br', desc: 'Homepage' }, { url: 'casa.lan.exemplo.com.br', desc: 'Home Assistant' }, { url: 'senhas.lan.exemplo.com.br', desc: 'Vaultwarden' }, { url: 'dns.lan.exemplo.com.br', desc: 'AdGuard' }],
    conexoes: [
      { icone: 'router', rotulo: 'REDE', titulo: 'musubi1 · 3 → michi1 · 3', sub: 'VLAN 10 sem etiqueta; 20 e 50 com etiqueta' },
      { icone: 'battery_charging_full', rotulo: 'ENERGIA', titulo: 'Tomada 3 do ishigaki', sub: 'fonte interna' },
      { icone: 'keyboard', rotulo: 'ATRÁS', titulo: 'HDMI e USB-A para o shinobi', sub: 'fase 3' },
    ],
    energia: { media: '~8 W', kwh: '5,8', rs: '6,48', estimativa: false },
    estudar: { rotulo: 'Guia › Servidores', trilha: 'servidores' },
  },
  {
    host: 'sensei', kanji: '先生', papel: 'IA, estação de trabalho e computador principal do dono', icone: 'psychology', etapa: 'Depois',
    hardware: { titulo: 'Mac mini M6', detalhe: '(CPU 12 núcleos · GPU 12 núcleos · 32 GB · 256 GB)', texto: 'A memória não aumenta depois: o de 32 GB é o alvo. Navegador, live (OBS) e o modelo de 27B juntos deixam os 32 GB apertados: enquanto trabalha, use o 14B ou descarregue o 27B. Os 256 GB são pouco para vídeo: arquivos no kura ou num SSD externo.', chips: ['127 × 127 × 50 mm', 'fonte interna', 'tela: mado (LG 29")'] },
    sistema: { titulo: 'macOS', texto: 'Ollama nativo, abre no login; Immich ML num contêiner do OrbStack.', lateral: 'nativo' },
    apps: [{ nome: 'Ollama', desc: 'texto e código das IAs da casa' }, { nome: 'ComfyUI', desc: 'imagem (FLUX), sob demanda' }, { nome: 'Immich ML', desc: 'análise das fotos' }, { nome: 'Whisper', desc: 'transcrição, chamado pelo n8n' }],
    servicos: [{ url: 'ia.lan.exemplo.com.br', desc: 'Open WebUI (no LXC apps)' }],
    conexoes: [
      { icone: 'router', rotulo: 'REDE', titulo: 'musubi2 · 1 → michi2 · 2', sub: 'VLAN 10 sem etiqueta' },
      { icone: 'battery_charging_full', rotulo: 'ENERGIA', titulo: 'Tomada 1 do ishigaki (TT 2)', sub: 'fonte interna' },
      { icone: 'settings_input_hdmi', rotulo: 'TELA', titulo: 'HDMI de 3 m → entrada 1 do mado', sub: 'pelo canal atrás dos móveis' },
      { icone: 'usb', rotulo: 'MESA', titulo: 'USB 3 de 3 m → hub USB da mesa', sub: 'teclado, mouse, webcam, microfone, celular' },
    ],
    energia: { media: '~6 W', kwh: '4,4', rs: '4,86', estimativa: false },
    estudar: { rotulo: 'Guia › IA local', trilha: 'ia' },
  },
  {
    host: 'ronin', kanji: '浪人', papel: 'Jogos e laboratório', icone: 'sports_esports', etapa: 'Depois',
    hardware: { titulo: 'Beelink SER7', detalhe: '(Ryzen 7 7840HS · Radeon 780M · 32 GB / 1 TB)', texto: 'Não compre o SER8: tem 135 mm e não cabe nos 130 mm do TT.', chips: ['126 × 113 × 49 mm', 'fonte externa 19 V'] },
    sistema: { titulo: 'Sistema de jogos + VMs', texto: 'Acorda pelo botão "Jogar" do Home Assistant (Wake on LAN) e volta ao repouso depois.', lateral: 'repouso ~1,5 W' },
    apps: [{ nome: 'Sunshine', desc: 'jogos nas TVs (Moonlight)' }, { nome: 'Ollama (Vulkan)', desc: 'segundo motor de IA' }, { nome: 'Tdarr e Immich ML', desc: '02h30 às 05h30' }, { nome: 'PBS (VM .14)', desc: 'segunda cópia dos backups' }, { nome: 'k3s e Forgejo', desc: 'laboratório (VLAN 50)' }],
    servicos: [],
    conexoes: [
      { icone: 'router', rotulo: 'REDE', titulo: 'musubi2 · 2 → michi2 · 3', sub: 'VLAN 10 sem etiqueta, 50 com etiqueta' },
      { icone: 'battery_charging_full', rotulo: 'ENERGIA', titulo: 'Tomada 2 do ishigaki (TT 2)', sub: 'extensão curta (fonte de tomada)' },
    ],
    energia: { media: '~13 W na média', kwh: '9,5', rs: '10,53', estimativa: true },
    estudar: { rotulo: 'Guia › Jogos', trilha: 'jogos' },
  },
  {
    host: 'shinobi', kanji: '忍', papel: 'KVM do brabinho', icone: 'keyboard', etapa: 'Depois',
    hardware: { titulo: 'JetKVM Mini', detalhe: '(versão Ethernet, com RJ45)', texto: 'Mostra a tela do brabinho no navegador e deixa usar o teclado e o mouse dele de longe, até na BIOS.', chips: ['42 × 42 × 23 mm', '1080p a 30 qps', 'rede 100 Mb/s', '5 V / 500 mA'] },
    sistema: { titulo: 'Sistema do JetKVM', texto: 'À venda desde 26/10/2026: espere as primeiras avaliações antes de comprar.' },
    apps: [{ nome: 'KVM pelo navegador', desc: 'tela, teclado e mouse do brabinho' }],
    servicos: [{ url: 'shinobi.lan.exemplo.com.br', desc: 'painel do KVM' }],
    conexoes: [
      { icone: 'router', rotulo: 'REDE', titulo: 'musubi2 · 3 → michi2 · 4', sub: 'VLAN 10 sem etiqueta' },
      { icone: 'usb', rotulo: 'ENERGIA', titulo: 'USB-A de trás do brabinho', sub: 'nenhuma tomada' },
    ],
    energia: { media: '~1,5 W', kwh: '1,1', rs: '1,22', estimativa: true },
    estudar: { rotulo: 'Guia › Servidores', trilha: 'servidores' },
  },
  {
    host: 'mado', kanji: '窓', papel: 'Tela do sensei e console do rack', icone: 'desktop_windows', etapa: 'Já tem',
    hardware: { titulo: 'LG 29" ultrawide', detalhe: '(29WQ600-W, já comprado)', texto: 'Fica na mesa do escritório, no mesmo cômodo dos racks (a 1 a 2 m). É o monitor principal do sensei, o computador do dono, e também o console dos servidores.', chips: ['29" ultrawide', '2 entradas HDMI', 'na mesa', 'tomada comum'] },
    sistema: { titulo: 'Sem sistema', texto: 'É só uma tela: não tem IP nem entra na rede. Entrada 1: o sensei. Entrada 2: o cabo HDMI volante do rack, encaixado no servidor que precisar de tela.' },
    apps: [{ nome: 'Mesa do dono', desc: 'macOS do sensei, painel do Home Assistant numa janela' }, { nome: 'Console', desc: 'cabo volante + teclado USB reserva: instalar o TrueNAS, BIOS' }, { nome: 'Jogos', desc: 'o ronin transmite para o Mac pelo Moonlight' }],
    servicos: [],
    conexoes: [
      { icone: 'settings_input_hdmi', rotulo: 'HDMI 1', titulo: 'sensei · cabo de 3 m', sub: 'canal de cabos atrás dos móveis' },
      { icone: 'settings_input_hdmi', rotulo: 'HDMI 2', titulo: 'Cabo volante do rack', sub: 'no servidor que precisar de tela' },
      { icone: 'power', rotulo: 'ENERGIA', titulo: 'Tomada da mesa', sub: 'fora do nobreak' },
    ],
    energia: { media: 'só com a mesa em uso', kwh: '—', rs: '—', estimativa: true },
    estudar: { rotulo: 'Guia › Automação', trilha: 'automacao' },
  },
];

export const raioxDe = (host: string | null | undefined) => (host ? RAIOX.find((r) => r.host === host) : undefined);
