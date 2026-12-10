'use client';
// Visualizador 3D do aparelho no Raio-x (10/11/2026). Carrega o three.js só quando o modal abre;
// arraste para girar, role para aproximar. Sem modelo ou sem WebGL, mostra o desenho isométrico (fallback).
import { useEffect, useRef, useState, type ReactNode } from 'react';

type Vista = 'frente' | 'verso' | 'cima';

export default function Visualizador3D({ host, fallback }: { host: string; fallback: ReactNode }) {
  const caixa = useRef<HTMLDivElement>(null);
  const api = useRef<{ vista: (v: Vista) => void; girar: (on: boolean) => void } | null>(null);
  const [estado, setEstado] = useState<'carregando' | 'ok' | 'sem'>('carregando');
  const [girando, setGirando] = useState(true);
  const [vista, setVista] = useState<Vista>('frente');

  useEffect(() => {
    let vivo = true;
    let limpar = () => {};
    setEstado('carregando'); setVista('frente'); setGirando(true);
    (async () => {
      const [THREE, { OrbitControls }, { montarAparelho }] = await Promise.all([
        import('three'), import('three/examples/jsm/controls/OrbitControls.js'), import('./aparelhos'),
      ]);
      const el = caixa.current;
      if (!vivo || !el) return;
      const obj = montarAparelho(host);
      if (!obj) { setEstado('sem'); return; }
      let renderer: InstanceType<typeof THREE.WebGLRenderer>;
      try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch { setEstado('sem'); return; }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      el.appendChild(renderer.domElement);
      renderer.domElement.style.cssText = 'width:100%;height:100%;display:block;touch-action:none;cursor:grab';

      const scene = new THREE.Scene();
      scene.add(new THREE.HemisphereLight(0xffffff, 0x8a929c, 2.2));
      const key = new THREE.DirectionalLight(0xffffff, 2.4); key.position.set(300, 700, 500); key.castShadow = true;
      key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -300, right: 300, top: 300, bottom: -300, near: 100, far: 2000 }); key.shadow.bias = -0.0008;
      scene.add(key);
      const fill = new THREE.DirectionalLight(0xffffff, 1); fill.position.set(-500, 300, -400); scene.add(fill);

      // centraliza o aparelho com a base no chão
      const caixaObj = new THREE.Box3().setFromObject(obj);
      const tam = caixaObj.getSize(new THREE.Vector3()), centro = caixaObj.getCenter(new THREE.Vector3());
      obj.position.set(-centro.x, -caixaObj.min.y, -centro.z);
      obj.traverse((o) => { const m = o as InstanceType<typeof THREE.Mesh>; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
      const giro = new THREE.Group(); giro.add(obj); scene.add(giro);
      const chao = new THREE.Mesh(new THREE.PlaneGeometry(2000, 2000), new THREE.ShadowMaterial({ opacity: 0.16 }));
      chao.rotation.x = -Math.PI / 2; chao.receiveShadow = true; scene.add(chao);

      // enquadra pelo corpo: antenas e suportes altos não podem encolher o aparelho
      const raio = Math.sqrt(tam.x ** 2 + tam.z ** 2 + Math.min(tam.y, Math.max(tam.x, tam.z)) ** 2) * 0.62;
      const alvo = new THREE.Vector3(0, tam.y > Math.max(tam.x, tam.z) * 0.9 ? tam.y * 0.32 : tam.y * 0.42, 0);
      const camera = new THREE.PerspectiveCamera(32, 1, 1, 5000);
      const dist = raio * 2.35;
      const poses: Record<Vista, [number, number, number]> = {
        frente: [dist * 0.62, dist * 0.5, dist * 0.78], verso: [-dist * 0.62, dist * 0.5, -dist * 0.78], cima: [0.01, dist * 1.1, dist * 0.25],
      };
      camera.position.set(...poses.frente);
      const ctl = new OrbitControls(camera, renderer.domElement);
      ctl.target.copy(alvo); ctl.enableDamping = true; ctl.enablePan = false;
      ctl.minDistance = raio * 1.2; ctl.maxDistance = raio * 4.5; ctl.maxPolarAngle = Math.PI * 0.49;
      ctl.autoRotate = true; ctl.autoRotateSpeed = 1.2;
      ctl.addEventListener('start', () => { ctl.autoRotate = false; setGirando(false); renderer.domElement.style.cursor = 'grabbing'; });
      ctl.addEventListener('end', () => { renderer.domElement.style.cursor = 'grab'; });

      let voo: { de: InstanceType<typeof THREE.Vector3>; para: InstanceType<typeof THREE.Vector3>; t: number } | null = null;
      api.current = {
        vista: (v) => { ctl.autoRotate = false; setGirando(false); setVista(v); voo = { de: camera.position.clone(), para: new THREE.Vector3(...poses[v]), t: 0 }; },
        girar: (on) => { ctl.autoRotate = on; setGirando(on); },
      };

      const ajustar = () => {
        const w = el.clientWidth || 280, h = el.clientHeight || 220;
        renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
      };
      ajustar();
      const ro = new ResizeObserver(ajustar); ro.observe(el);

      let raf = 0, visivel = true;
      const io = new IntersectionObserver(([e]) => { visivel = e.isIntersecting; }); io.observe(el);
      const loop = () => {
        raf = requestAnimationFrame(loop);
        if (!visivel) return;
        if (voo) {
          voo.t = Math.min(1, voo.t + 0.06); const k = 1 - Math.pow(1 - voo.t, 3);
          camera.position.lerpVectors(voo.de, voo.para, k);
          if (voo.t >= 1) voo = null;
        }
        ctl.update(); renderer.render(scene, camera);
      };
      loop();
      setEstado('ok');

      limpar = () => {
        cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); ctl.dispose();
        scene.traverse((o) => {
          const m = o as InstanceType<typeof THREE.Mesh>;
          if (m.geometry) m.geometry.dispose();
          const mats = m.material ? (Array.isArray(m.material) ? m.material : [m.material]) : [];
          mats.forEach((mt) => { const mm = mt as InstanceType<typeof THREE.MeshStandardMaterial>; if (mm.map) mm.map.dispose(); mm.dispose(); });
        });
        renderer.dispose(); renderer.domElement.remove(); api.current = null;
      };
    })().catch(() => { if (vivo) setEstado('sem'); });
    return () => { vivo = false; limpar(); };
  }, [host]);

  if (estado === 'sem') return <>{fallback}</>;
  return (
    <div className="relative">
      <div ref={caixa} className="h-64 w-full" aria-label={`Modelo 3D de ${host}: arraste para girar`} role="img" />
      {estado === 'carregando' && (
        <div className="absolute inset-0 flex items-center justify-center font-mono text-[11px] text-[#818177]">
          <span className="material-symbols-outlined mr-1.5 animate-spin text-sm">progress_activity</span>Montando o modelo…
        </div>
      )}
      {estado === 'ok' && (
        <div className="mt-1 flex flex-wrap items-center justify-center gap-1.5">
          {([['frente', 'Frente'], ['verso', 'Verso'], ['cima', 'Cima']] as [Vista, string][]).map(([v, n]) => (
            <button key={v} type="button" onClick={() => api.current?.vista(v)}
              className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider transition-colors ${vista === v && !girando ? 'border-[#2c4a8a] bg-[#2c4a8a] text-white' : 'border-[#d9d3c7] bg-white text-[#5b6876] hover:border-[#2c4a8a]'}`}>{n}</button>
          ))}
          <button type="button" onClick={() => api.current?.girar(!girando)} aria-pressed={girando}
            className={`flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider transition-colors ${girando ? 'border-[#2f7d4f] bg-[#2f7d4f] text-white' : 'border-[#d9d3c7] bg-white text-[#5b6876] hover:border-[#2f7d4f]'}`}>
            <span className="material-symbols-outlined text-[13px]">360</span>Girar
          </button>
        </div>
      )}
    </div>
  );
}
