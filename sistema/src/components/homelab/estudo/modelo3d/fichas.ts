// Ficha de cada modelo 3D (sem three.js, para o modal não carregar a biblioteca antes da hora).
export interface Ficha {
  modelo: string;
  medidas: string;
  frente: string;
  verso: string;
  fonte: string;
  reconstrucao?: string;
}

export const FICHAS: Record<string, Ficha> = {
  seki: { modelo: 'TP-Link Omada ER706W', medidas: '226 × 131 × 35 mm (sem as antenas)', frente: 'LEDs (SYS, WLAN, SFP, USB e portas), USB 3.0, SFP (porta 1), WAN (porta 2) e portas 3 a 6 (WAN/LAN)', verso: '5 antenas destacáveis, entrada 12 V / 2 A, reset, trava Kensington e aterramento', fonte: 'Ficha técnica e guia de instalação do ER706W (TP-Link)', reconstrucao: 'A ficha não diz a ordem das portas da frente nem onde ficam as antenas: segue o padrão dos roteadores Omada. Confira com o seki real.' },
  hashi: { modelo: 'TP-Link Omada ES205G', medidas: '99,8 × 98 × 25 mm, carcaça de metal', frente: '5 portas RJ45 de 1 Gb/s com LEDs', verso: 'entrada 5 V / 0,6 A', fonte: 'Ficha técnica do ES205G (TP-Link)', reconstrucao: 'A ficha não diz a cor nem onde ficam os LEDs: confira com o hashi real.' },
  michi1: { modelo: 'Cudy HS105 V3.0 (× 2)', medidas: '119 × 85 × 28 mm', frente: '5 portas RJ45 de 2,5 Gb/s e LED de energia', verso: 'entrada 12 V / 1 A', fonte: 'Ficha técnica do HS105 V3.0 (Cudy)' },
  kura: { modelo: 'Beelink ME mini', medidas: '99 × 99 × 99 mm', frente: 'USB-C, botão e LEDs, USB-A 3', verso: 'energia, USB-A, 2 RJ45 de 2,5 Gb/s e HDMI', fonte: 'Página Rack TT 3D (mesmo modelo)' },
  brabinho: { modelo: 'Beelink EQ14', medidas: '126 × 126 × 39 mm', frente: 'USB-A 3, áudio, USB-C e botão', verso: '3 USB-A, 2 HDMI, 2 RJ45 de 2,5 Gb/s e energia', fonte: 'Página Rack TT 3D (mesmo modelo)' },
  sensei: { modelo: 'Mac mini M6', medidas: '127 × 127 × 50 mm', frente: '2 USB-C, LED e áudio', verso: 'energia, RJ45, HDMI e 3 Thunderbolt', fonte: 'Página Rack TT 3D (mesmo modelo)' },
  ronin: { modelo: 'Beelink SER7', medidas: '126 × 113 × 49 mm', frente: 'áudio, USB-C, USB-A 3 e botão', verso: 'RJ45, 2 USB-A, DisplayPort, 2 USB4, HDMI, áudio e energia', fonte: 'Página Rack TT 3D (mesmo modelo)' },
  shinobi: { modelo: 'JetKVM Mini', medidas: '42 × 42 × 23 mm', frente: 'tela', verso: 'RJ45, HDMI e 2 USB-C', fonte: 'Página Rack TT 3D (mesmo modelo)' },
};
