// Modelos 3D dos aparelhos do hakoniwa (10/11/2026).
// Mesma modelagem da página "Rack TT 3D" (docs/homelab/hakoniwa/3d/rack3d.html): cada aparelho é montado em
// three.js a partir das medidas da ficha técnica, com as portas no lugar e a etiqueta da D11. Não são arquivos
// CAD do fabricante: é uma reconstrução. Medidas em milímetros.
// seki (ER706W) e hashi (ES205G) são novos: medidas e portas das fichas da TP-Link; a ordem das portas na frente
// e a posição das antenas não constam da ficha e seguem o padrão dos roteadores Omada (ver fichas.ts).
import * as THREE from 'three';

type Lado = 'frente' | 'verso';

// ---------- Materiais e formas básicas ----------
const portMat = new THREE.MeshStandardMaterial({ color: 0x07080a, roughness: 0.85 });
const rimMat = new THREE.MeshStandardMaterial({ color: 0xaab0b8, metalness: 0.85, roughness: 0.3 });
const darkRim = new THREE.MeshStandardMaterial({ color: 0x3a3e45, metalness: 0.6, roughness: 0.4 });
const shellMat = new THREE.MeshStandardMaterial({ color: 0xc9ced4, metalness: 0.9, roughness: 0.25 });
const ouro = new THREE.MeshStandardMaterial({ color: 0xc9a64a, metalness: 0.9, roughness: 0.3 });

function box(w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); parent.add(m); return m;
}
function cyl(r: number, len: number, mat: THREE.Material, parent: THREE.Object3D, seg = 20) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, seg), mat); parent.add(m); return m;
}
function rboxGeo(w: number, h: number, d: number, r: number, bev?: number) {
  const b = bev === undefined ? Math.min(1.6, h * 0.08) : bev;
  const rr = Math.max(0.5, Math.min(r, w / 2 - b - 0.1, d / 2 - b - 0.1));
  const s = new THREE.Shape(), x0 = -w / 2 + b, y0 = -d / 2 + b, x1 = w / 2 - b, y1 = d / 2 - b;
  s.moveTo(x0 + rr, y0); s.lineTo(x1 - rr, y0); s.quadraticCurveTo(x1, y0, x1, y0 + rr); s.lineTo(x1, y1 - rr); s.quadraticCurveTo(x1, y1, x1 - rr, y1);
  s.lineTo(x0 + rr, y1); s.quadraticCurveTo(x0, y1, x0, y1 - rr); s.lineTo(x0, y0 + rr); s.quadraticCurveTo(x0, y0, x0 + rr, y0);
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.1, h - 2 * b), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: 3, curveSegments: 10 });
  g.rotateX(-Math.PI / 2); g.translate(0, -h / 2 + b, 0);
  return g;
}
function rbox(w: number, h: number, d: number, r: number, mat: THREE.Material, parent: THREE.Object3D, bev?: number) {
  const m = new THREE.Mesh(rboxGeo(w, h, d, r, bev), mat); parent.add(m); return m;
}
function roundRect(w: number, h: number, r: number) {
  const rr = Math.min(r, w / 2, h / 2); const s = new THREE.Shape();
  s.moveTo(-w / 2 + rr, -h / 2); s.lineTo(w / 2 - rr, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + rr); s.lineTo(w / 2, h / 2 - rr); s.quadraticCurveTo(w / 2, h / 2, w / 2 - rr, h / 2);
  s.lineTo(-w / 2 + rr, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - rr); s.lineTo(-w / 2, -h / 2 + rr); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + rr, -h / 2); return s;
}
function flat(shape: THREE.Shape, mat: THREE.Material, parent: THREE.Object3D, z = 0) {
  const m = new THREE.Mesh(new THREE.ShapeGeometry(shape, 8), mat); m.position.z = z; parent.add(m); return m;
}
function poly(pts: number[][]) {
  const s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]); pts.slice(1).forEach((p) => s.lineTo(p[0], p[1])); s.closePath(); return s;
}

// ---------- Texturas ----------
function makeTex(w: number, h: number, draw: (x: CanvasRenderingContext2D, W: number, H: number) => void) {
  const W = 512, H = Math.max(48, Math.min(512, Math.round((512 * h) / w)));
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d')!; draw(x, W, H);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function textPlane(txt: string, w: number, h: number, fg: string, bg: string) {
  const t = makeTex(w, h, (x, W, H) => {
    x.fillStyle = bg; x.fillRect(0, 0, W, H); x.fillStyle = fg;
    let fs = Math.round(H * 0.62); x.font = `600 ${fs}px Arial, sans-serif`;
    while (x.measureText(txt).width > W * 0.92 && fs > 4) { fs--; x.font = `600 ${fs}px Arial, sans-serif`; }
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, W / 2, H / 2 + 1);
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t }));
}
// etiqueta da D11 (30 × 15 mm), a mesma colada em cada aparelho
function labelPlane(kanji: string, name: string, role: string) {
  const t = makeTex(30, 15, (x, W, H) => {
    x.fillStyle = '#fbfbf7'; x.fillRect(0, 0, W, H); x.fillStyle = '#111';
    x.font = `700 ${Math.round(H * 0.62)}px 'Noto Sans CJK JP', 'Hiragino Sans', sans-serif`; x.textBaseline = 'middle'; x.fillText(kanji, W * 0.05, H * 0.52);
    const kx = W * 0.05 + (kanji ? x.measureText(kanji).width + W * 0.04 : 0);
    let fs = Math.round(H * 0.36); x.font = `700 ${fs}px Arial, sans-serif`;
    while (x.measureText(name).width > W - kx - W * 0.03 && fs > 8) { fs--; x.font = `700 ${fs}px Arial, sans-serif`; }
    x.fillText(name, kx, H * 0.36);
    fs = Math.round(H * 0.2); x.font = `500 ${fs}px Arial, sans-serif`;
    while (x.measureText(role).width > W - kx - W * 0.03 && fs > 6) { fs--; x.font = `500 ${fs}px Arial, sans-serif`; }
    x.fillText(role, kx, H * 0.74);
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(30, 15), new THREE.MeshBasicMaterial({ map: t }));
}
function patternTex(size: number, draw: (x: CanvasRenderingContext2D, S: number) => void, rep: [number, number]) {
  const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d')!, size);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = 4; return t;
}

// ---------- Portas ----------
type Porta = 'rj45' | 'sfp' | 'usba' | 'usba3' | 'usbc' | 'usbcv' | 'hdmi' | 'dp' | 'c8' | 'audio' | 'dc' | 'btn' | 'led' | 'ledw' | 'pin' | 'mag' | 'reset' | 'sma' | 'kensington' | 'terra';
function portMesh(type: Porta) {
  const p = new THREE.Group();
  const led = (x: number, y: number, col: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.6), new THREE.MeshBasicMaterial({ color: col })); m.position.set(x, y, 0.45); p.add(m); };
  switch (type) {
    case 'rj45':
      flat(roundRect(15.4, 13.2, 0.6), rimMat, p, 0); flat(roundRect(12, 10, 0.4), portMat, p, 0.2);
      box(5, 2.2, 0.3, portMat, 0, -6, 0.25, p);
      for (let i = 0; i < 8; i++) box(0.6, 1.4, 0.2, ouro, -3.5 + i, 3.6, 0.35, p);
      led(-5.4, 5.8, 0x3ddc84); led(5.4, 5.8, 0xf2a33a); break;
    case 'sfp':
      flat(roundRect(15, 10.6, 0.4), rimMat, p, 0); flat(roundRect(13.6, 9, 0.3), portMat, p, 0.2);
      box(11, 0.8, 0.3, shellMat, 0, 3.6, 0.3, p); break;
    case 'usba': case 'usba3':
      flat(roundRect(12.4, 5.4, 0.4), rimMat, p, 0); flat(roundRect(11.6, 4.6, 0.3), portMat, p, 0.2);
      box(10.4, 1.7, 0.4, new THREE.MeshStandardMaterial({ color: type === 'usba3' ? 0x1e5bd6 : 0x15171a }), 0, 0.9, 0.3, p); break;
    case 'usbc': case 'usbcv':
      flat(roundRect(9, 3.3, 1.6), rimMat, p, 0); flat(roundRect(7.8, 2.3, 1.1), portMat, p, 0.2);
      box(5.4, 0.6, 0.3, new THREE.MeshStandardMaterial({ color: 0x2a2d33 }), 0, 0, 0.3, p);
      if (type === 'usbcv') p.rotation.z = Math.PI / 2; break;
    case 'hdmi':
      flat(poly([[-7.1, 2.9], [7.1, 2.9], [7.1, -0.6], [5.2, -2.9], [-5.2, -2.9], [-7.1, -0.6]]), rimMat, p, 0);
      flat(poly([[-6.4, 2.2], [6.4, 2.2], [6.4, -0.4], [4.7, -2.2], [-4.7, -2.2], [-6.4, -0.4]]), portMat, p, 0.2);
      box(10, 1.2, 0.3, new THREE.MeshStandardMaterial({ color: 0x2a2d33 }), 0, 0.6, 0.3, p); break;
    case 'dp':
      flat(poly([[-8, 2.8], [8, 2.8], [8, -1], [6.2, -2.8], [-8, -2.8]]), rimMat, p, 0);
      flat(poly([[-7.2, 2.1], [7.2, 2.1], [7.2, -0.8], [5.6, -2.1], [-7.2, -2.1]]), portMat, p, 0.2); break;
    case 'c8':
      flat(roundRect(15, 9.4, 2.5), new THREE.MeshStandardMaterial({ color: 0x16181b, roughness: 0.7 }), p, 0);
      flat(roundRect(12, 7, 3.4), portMat, p, 0.2);
      [-2.8, 2.8].forEach((x) => { const c = new THREE.Mesh(new THREE.CircleGeometry(1.3, 12), new THREE.MeshStandardMaterial({ color: 0x2a2d33 })); c.position.set(x, 0, 0.35); p.add(c); }); break;
    case 'audio':
      flat(roundRect(6.4, 6.4, 3.2), darkRim, p, 0); flat(roundRect(3.6, 3.6, 1.8), portMat, p, 0.2); break;
    case 'dc':
      flat(roundRect(8, 8, 4), rimMat, p, 0); flat(roundRect(5.6, 5.6, 2.8), portMat, p, 0.2);
      { const c = new THREE.Mesh(new THREE.CircleGeometry(0.9, 10), shellMat); c.position.z = 0.3; p.add(c); } break;
    case 'btn':
      { const b = cyl(3.4, 1.2, darkRim, p, 24); b.rotation.x = Math.PI / 2; b.position.z = 0.5; const ring = new THREE.Mesh(new THREE.RingGeometry(3.6, 4.1, 24), new THREE.MeshBasicMaterial({ color: 0x8a9099 })); ring.position.z = 0.2; p.add(ring); } break;
    case 'led': case 'ledw':
      { const m = new THREE.Mesh(new THREE.CircleGeometry(1.1, 12), new THREE.MeshBasicMaterial({ color: type === 'led' ? 0x5ab0ff : 0xffffff })); m.position.z = 0.3; p.add(m); } break;
    case 'pin': case 'reset':
      { const m = new THREE.Mesh(new THREE.CircleGeometry(type === 'reset' ? 1.2 : 0.8, 10), portMat); m.position.z = 0.3; p.add(m); } break;
    case 'mag':
      flat(roundRect(11, 6, 3), portMat, p, 0); break;
    case 'sma':
      { const c = cyl(3.2, 6, shellMat, p, 16); c.rotation.x = Math.PI / 2; c.position.z = 3; } break;
    case 'kensington':
      flat(roundRect(7, 3.2, 0.6), portMat, p, 0.2); break;
    case 'terra':
      { const c = cyl(2.6, 3, shellMat, p, 6); c.rotation.x = Math.PI / 2; c.position.z = 1.5; } break;
  }
  return p;
}

// ---------- Catálogo ----------
// w × h × d em mm; as portas usam x a partir do centro na frente e, no verso, a distância a partir da esquerda de quem olha o verso.
interface Modelo {
  w: number; h: number; d: number; body: string; r: number; bev: number; metal?: boolean; top?: string; baseRing?: boolean;
  front?: [Porta, number, number][]; rear?: [Porta, number, number][]; vent?: { y0: number; y1: number; u0: number; u1: number };
  label?: [string, string, string];
}
const MODELOS: Record<string, Modelo> = {
  nas: { w: 99, h: 99, d: 99, body: '#eceef0', r: 8, bev: 2, top: 'meMini', label: ['蔵', 'kura', 'NAS · 10.10'],
    front: [['usbc', -32, 11], ['led', -12, 11], ['btn', 0, 11], ['led', 12, 11], ['usba3', 32, 11]],
    rear: [['c8', 18, 12], ['usba', 36, 12], ['rj45', 52, 13], ['rj45', 68, 13], ['hdmi', 83, 12]] },
  eq14: { w: 126, h: 39, d: 126, body: '#2b3856', r: 3, bev: 1.6, top: 'weave', label: ['猫', 'brabinho', 'Proxmox · 10.11'],
    front: [['usba3', -31, 15], ['audio', -11, 15], ['pin', -3, 15], ['usbc', 8, 15], ['btn', 24, 15], ['led', 35, 15]],
    rear: [['usba3', 11, 12], ['usba3', 24, 12], ['usba', 37, 12], ['hdmi', 50.5, 12], ['hdmi', 65.5, 12], ['rj45', 81.5, 13], ['rj45', 97.5, 13], ['c8', 114.5, 13]],
    vent: { y0: 22, y1: 33, u0: 16, u1: 104 } },
  mac: { w: 127, h: 50, d: 127, body: '#d9dcdf', r: 18, bev: 2, top: 'alu', baseRing: true, label: ['先生', 'sensei', 'IA · 10.12'],
    front: [['usbcv', -42, 27], ['usbcv', -30, 27], ['ledw', 15, 27], ['audio', 28, 27]],
    rear: [['c8', 26, 27], ['rj45', 48, 27], ['hdmi', 67, 27], ['usbcv', 87, 27], ['usbcv', 95, 27], ['usbcv', 103, 27]] },
  ser7: { w: 126, h: 49, d: 113, body: '#5a5e66', r: 9, bev: 1.6, top: 'mesh', label: ['浪人', 'ronin', 'jogos · 10.13'],
    front: [['pin', -30, 22], ['audio', -17, 22], ['usbc', 4, 22], ['usba3', 20, 22], ['btn', 44, 22]],
    rear: [['rj45', 19, 14], ['usba', 33, 11], ['usba', 33, 20], ['dp', 56, 15], ['usbc', 75, 23], ['usbc', 86, 23], ['hdmi', 80, 12], ['audio', 107, 18], ['mag', 63, 3]],
    vent: { y0: 33, y1: 44, u0: 14, u1: 112 } },
  kvm: { w: 42, h: 23, d: 42, body: '#3a3e45', r: 2, bev: 1.2, top: 'jetkvm', metal: true, label: ['忍', 'shinobi', 'KVM · 10.30'],
    rear: [['rj45', 12, 15.5], ['hdmi', 30, 16], ['usbc', 12, 5.5], ['usbc', 30, 5.5]] },
};


function topTex(kind: string, w: number, d: number, col: string) {
  return makeTex(w, d, (x, W, H) => {
    x.fillStyle = col; x.fillRect(0, 0, W, H);
    if (kind === 'meMini') {
      x.fillStyle = '#d4d7db'; const cx = W / 2, cy = H / 2, R = Math.min(W, H) * 0.42;
      for (let r = R * 0.25; r < R; r += R * 0.07) { const n = Math.round(r * 0.55); for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; x.beginPath(); x.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 2.6, 0, 7); x.fill(); } }
      x.strokeStyle = '#9aa0a6'; x.lineWidth = 4; x.beginPath(); x.arc(cx, cy, R * 0.16, 0, 7); x.stroke();
    } else if (kind === 'weave') {
      for (let y = 0; y < H; y += 8) for (let xx = 0; xx < W; xx += 8) { x.fillStyle = ((xx + y) / 8) % 2 ? 'rgba(255,255,255,.06)' : 'rgba(0,0,0,.12)'; x.fillRect(xx, y, 8, 8); }
    } else if (kind === 'mesh') {
      x.fillStyle = '#2b2e33'; x.fillRect(W * 0.04, H * 0.04, W * 0.92, H * 0.92);
      x.fillStyle = '#3c4047'; for (let y = H * 0.06; y < H * 0.94; y += 6) for (let xx = W * 0.06; xx < W * 0.94; xx += 6) x.fillRect(xx, y, 3, 3);
      x.strokeStyle = '#6a6f77'; x.lineWidth = 10; x.beginPath(); x.arc(W * 0.5, H * 0.5, H * 0.26, Math.PI * 0.15, Math.PI * 1.85); x.stroke();
    } else if (kind === 'alu') {
      const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#e4e6e9'); g.addColorStop(1, '#cfd2d6'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    } else if (kind === 'jetkvm') {
      x.fillStyle = '#0b0c0e'; x.fillRect(W * 0.06, H * 0.06, W * 0.88, H * 0.88);
      x.fillStyle = '#3b82f6'; x.beginPath(); x.arc(W * 0.16, H * 0.2, H * 0.06, 0, 7); x.fill();
      x.fillStyle = '#e8eaed'; x.font = `600 ${Math.round(H * 0.09)}px Arial`; x.fillText('JetKVM', W * 0.26, H * 0.24);
      x.font = `700 ${Math.round(H * 0.12)}px Arial`; x.fillText('192.168.10.30', W * 0.12, H * 0.46);
    } else if (kind === 'omada') {
      x.fillStyle = 'rgba(255,255,255,.05)'; for (let y = 0; y < H; y += 10) x.fillRect(0, y, W, 4);
      x.fillStyle = '#cfd4da'; x.font = `600 ${Math.round(H * 0.08)}px Arial`; x.textAlign = 'center'; x.fillText('omada', W / 2, H * 0.55);
    }
  });
}
const ventTex = () => patternTex(64, (x, S) => { x.fillStyle = '#26292e'; x.fillRect(0, 0, S, S); x.fillStyle = '#0b0c0e'; x.fillRect(6, S * 0.2, S - 12, S * 0.6); }, [24, 1]);

function addPorts(g: THREE.Group, M: { w: number; h: number; d: number }, list: [Porta, number, number][] | undefined, side: Lado) {
  (list || []).forEach(([type, a, y]) => {
    const m = portMesh(type);
    let x: number, z: number;
    if (side === 'frente') { x = a; z = M.d / 2 + 0.05; }
    else { x = M.w / 2 - a; z = -M.d / 2 - 0.05; m.rotation.y = Math.PI; if (type === 'usbcv') m.rotation.z = Math.PI / 2; }
    m.position.set(x, -M.h / 2 + y, z); g.add(m);
  });
}

function aparelho(M: Modelo) {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: M.body, roughness: M.metal ? 0.38 : 0.5, metalness: M.metal ? 0.6 : M.top === 'alu' ? 0.75 : 0.15 });
  if (M.baseRing) {
    const b = rbox(M.w, M.h - 6, M.d, M.r, bodyMat, g, M.bev); b.position.y = 3;
    const ring = rbox(M.w - 18, 6, M.d - 18, M.r - 6, new THREE.MeshStandardMaterial({ color: 0x111214, roughness: 0.8 }), g, 0); ring.position.y = -M.h / 2 + 3;
  } else rbox(M.w, M.h, M.d, M.r, bodyMat, g, M.bev);
  if (M.top) {
    const tw = M.w - 2 * M.r * 0.6, td = M.d - 2 * M.r * 0.6;
    const t = new THREE.Mesh(new THREE.PlaneGeometry(tw, td), new THREE.MeshStandardMaterial({ map: topTex(M.top, tw, td, M.body), roughness: M.top === 'jetkvm' ? 0.15 : 0.6, metalness: M.top === 'alu' ? 0.6 : 0.1 }));
    t.rotation.x = -Math.PI / 2; t.position.y = M.h / 2 + 0.15; g.add(t);
  }
  if (M.vent) {
    const v = M.vent, vw = v.u1 - v.u0, vh = v.y1 - v.y0;
    const vt = ventTex(); vt.repeat.set(Math.round(vw / 4.5), 1);
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(vw, vh), new THREE.MeshStandardMaterial({ map: vt, roughness: 0.8 }));
    pl.rotation.y = Math.PI; pl.position.set(M.w / 2 - (v.u0 + v.u1) / 2, -M.h / 2 + (v.y0 + v.y1) / 2, -M.d / 2 - 0.06); g.add(pl);
  }
  addPorts(g, M, M.front, 'frente');
  addPorts(g, M, M.rear, 'verso');
  if (M.label) {
    const lb = labelPlane(...M.label);
    const kvm = M.top === 'jetkvm', nas = M.top === 'meMini';
    if (kvm) lb.scale.set(0.9, 0.9, 1);
    lb.position.set(kvm || nas ? 0 : -M.w / 2 + 24, nas ? M.h / 2 - 18 : kvm ? 0 : M.h / 2 - 10, M.d / 2 + 0.2); g.add(lb);
  }
  return g;
}

// switch de caixa metálica com portas na frente e energia atrás
function switchMetal(o: { w: number; h: number; d: number; cor: number; portas: number; passo: number; marca: string; label: [string, string, string]; dcU: number; aletas?: boolean }) {
  const g = new THREE.Group();
  rbox(o.w, o.h, o.d, 2, new THREE.MeshStandardMaterial({ color: o.cor, roughness: 0.38, metalness: 0.6 }), g, 1);
  if (o.aletas) [-1, 1].forEach((s) => { for (let i = 0; i < 6; i++) box(0.4, o.h - 10, 4, portMat, s * (o.w / 2 + 0.05), 0, -o.d / 2 + 16 + i * 9, g); });
  const x0 = -((o.portas - 1) * o.passo) / 2 + 6;
  for (let i = 0; i < o.portas; i++) { const m = portMesh('rj45'); m.position.set(x0 + i * o.passo, -2, o.d / 2 + 0.05); g.add(m); }
  const pled = new THREE.Mesh(new THREE.CircleGeometry(1.2, 12), new THREE.MeshBasicMaterial({ color: 0x3ddc84 })); pled.position.set(-o.w / 2 + 8, o.h / 2 - 4.5, o.d / 2 + 0.1); g.add(pled);
  const logo = textPlane(o.marca, 16, 5, '#cfd4da', '#' + o.cor.toString(16).padStart(6, '0')); logo.position.set(-o.w / 2 + 11, -o.h / 2 + 5, o.d / 2 + 0.1); g.add(logo);
  addPorts(g, o, [['dc', o.dcU, o.h / 2]], 'verso');
  const lb = labelPlane(...o.label); lb.scale.set(0.8, 0.8, 1); lb.position.set(0, o.h / 2 + 0.1, o.d / 2 - 14); lb.rotation.x = -Math.PI / 2; g.add(lb);
  return g;
}

// seki: ER706W (226 × 131 × 35 mm, aço, 5 antenas)
function seki() {
  const W = 226, H = 35, D = 131, g = new THREE.Group();
  const cor = 0x26292e;
  rbox(W, H, D, 4, new THREE.MeshStandardMaterial({ color: cor, roughness: 0.42, metalness: 0.55 }), g, 1.4);
  const t = new THREE.Mesh(new THREE.PlaneGeometry(W - 8, D - 8), new THREE.MeshStandardMaterial({ map: topTex('omada', W - 8, D - 8, '#26292e'), roughness: 0.5, metalness: 0.4 }));
  t.rotation.x = -Math.PI / 2; t.position.y = H / 2 + 0.15; g.add(t);
  // frente: LEDs, USB 3.0, SFP (porta 1), WAN (porta 2), portas 3 a 6
  const fz = D / 2 + 0.05, y = -2;
  const leds: [string, number][] = [['SYS', 0x3ddc84], ['WLAN', 0x3ddc84], ['SFP', 0x2a2f35], ['USB', 0x2a2f35]];
  leds.forEach(([n, c], i) => {
    const x = -W / 2 + 12 + i * 9;
    const l = new THREE.Mesh(new THREE.CircleGeometry(1.2, 12), new THREE.MeshBasicMaterial({ color: c })); l.position.set(x, 6, fz + 0.1); g.add(l);
    const tx = textPlane(n, 8, 3, '#9aa0a6', '#26292e'); tx.position.set(x, 1.5, fz + 0.1); g.add(tx);
  });
  const usb = portMesh('usba3'); usb.position.set(-W / 2 + 60, y, fz); g.add(usb);
  const sfp = portMesh('sfp'); sfp.position.set(-W / 2 + 82, y, fz); g.add(sfp);
  for (let i = 0; i < 5; i++) {
    const m = portMesh('rj45'); m.position.set(-W / 2 + 108 + i * 20, y, fz); g.add(m);
    const n = textPlane(String(i + 2), 5, 3.5, '#9aa0a6', '#26292e'); n.position.set(-W / 2 + 108 + i * 20, -12.5, fz + 0.1); g.add(n);
  }
  const n1 = textPlane('1', 5, 3.5, '#9aa0a6', '#26292e'); n1.position.set(-W / 2 + 82, -12.5, fz + 0.1); g.add(n1);
  const wan = textPlane('WAN', 12, 3.5, '#cfd4da', '#26292e'); wan.position.set(-W / 2 + 108, 11.5, fz + 0.1); g.add(wan);
  const logo = textPlane('tp-link', 22, 5, '#cfd4da', '#26292e'); logo.position.set(W / 2 - 16, 9, fz + 0.1); g.add(logo);
  // verso: energia, reset, Kensington, aterramento e conectores das antenas
  addPorts(g, { w: W, h: H, d: D }, [['dc', 20, 17], ['reset', 34, 17], ['kensington', 48, 17], ['terra', 62, 17]], 'verso');
  const antMat = new THREE.MeshStandardMaterial({ color: 0x1a1c20, roughness: 0.6 });
  [-90, -45, 0, 45, 90].forEach((x, i) => {
    const s = portMesh('sma'); s.rotation.y = Math.PI; s.position.set(x, 4, -D / 2 - 0.05); g.add(s);
    const a = new THREE.Group(); a.position.set(x, 4, -D / 2 - 6); g.add(a);
    const ang = [-0.18, -0.08, 0, 0.08, 0.18][i];
    const haste = rbox(13, 150, 7, 3, antMat, a, 1); haste.position.set(0, 80, 0); a.rotation.z = ang;
    const art = cyl(4, 10, antMat, a, 16); art.position.set(0, 4, 0);
  });
  const lb = labelPlane('関', 'seki', 'roteador · 10.1'); lb.position.set(W / 2 - 50, 0, fz + 0.2); lb.scale.set(0.9, 0.9, 1); g.add(lb);
  return g;
}

// Monta o aparelho do host; null quando ainda não há modelo.
export function montarAparelho(host: string): THREE.Group | null {
  switch (host) {
    case 'seki': return seki();
    case 'hashi': return switchMetal({ w: 99.8, h: 25, d: 98, cor: 0x2a2d33, portas: 5, passo: 17, marca: 'tp-link', label: ['橋', 'hashi', 'switch · 10.4'], dcU: 20 });
    case 'michi1': return switchMetal({ w: 119, h: 28, d: 85, cor: 0x2c2f35, portas: 5, passo: 20.5, marca: 'Cudy', label: ['道', 'michi1', 'switch · 10.2'], dcU: 22, aletas: true });
    case 'kura': return aparelho(MODELOS.nas);
    case 'brabinho': return aparelho(MODELOS.eq14);
    case 'sensei': return aparelho(MODELOS.mac);
    case 'ronin': return aparelho(MODELOS.ser7);
    case 'shinobi': return aparelho(MODELOS.kvm);
    default: return null;
  }
}
