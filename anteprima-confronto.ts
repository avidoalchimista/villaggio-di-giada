// Pagina di PROVA: l'animale nuovo (a sinistra) e quello di sempre (a destra) che fanno gli stessi movimenti.
// ?s=maiale ; window.passo(t) mette la posa al secondo t e disegna.
import * as THREE from 'three';
import { CURVA } from './src/scena/ps1';
import { MUSE, caricaModelliMuse } from './src/scena/modelliMuse';
import { creaAnimale, rifinisci } from './src/scena/animali3d';

CURVA.valore = 0;
const q = new URLSearchParams(location.search);
MUSE.attivo = true; MUSE.animali = true;
await caricaModelliMuse();
const W = innerWidth, H = innerHeight;
const r = new THREE.WebGLRenderer({ canvas: document.getElementById('c') as HTMLCanvasElement, antialias: true, preserveDrawingBuffer: true });
r.setSize(W, H); r.setPixelRatio(1);
const sc = new THREE.Scene(); sc.background = new THREE.Color('#e9f3d8');
sc.add(new THREE.HemisphereLight('#ffffff', '#c9a27a', 1.2));
const sole = new THREE.DirectionalLight('#ffe9c8', 2.2); sole.position.set(3, 6, 5); sc.add(sole);
const prato = new THREE.Mesh(new THREE.CircleGeometry(6, 40), new THREE.MeshBasicMaterial({ color: '#8fc46a' })); prato.rotation.x = -Math.PI / 2; sc.add(prato);
const a: any = { id: 'x', nome: 'x', specie: q.get('s') ?? 'maiale', sesso: 'f', fase: 'adulto', mestiere: null, vestiti: [], aspetto: { manto: 0, tratto: 'lentiggini', forma: 0, occhi: 0.5, orecchie: 0.5, lato: 1, taglia: 1 }, addormentato: false, umore: 60 };
const due = [true, false].map((nuovo, i) => { MUSE.animali = nuovo; const m = creaAnimale(a); m.gruppo.position.x = i ? 0.9 : -0.9; sc.add(m.gruppo); return m; });
const cam = new THREE.PerspectiveCamera(32, W / H, 0.1, 50);
cam.position.set(0, 1.1, 3.7); cam.lookAt(0, 0.55, 0);
let prima = 0;
(window as any).passo = (t: number) => {
  const dt = Math.max(0.001, t - prima); prima = t;
  for (const m of due) {
    const y0 = (m.corpo.userData.y0 ??= m.corpo.position.y);
    // 0-4 s cammina girando su se stesso; 4-7 s lavora (martella col braccio); 7-9 s saluta e gira la testa; 9-11 s si siede
    const cammina = t < 4 ? 1 : 0, lavora = t >= 4 && t < 7 ? 1 : 0, saluta = t >= 7 && t < 9 ? 1 : 0, siede = t >= 9 ? Math.min(1, (t - 9) * 2) : 0;
    const f = Math.sin(t * 8);
    m.gruppo.rotation.y = t < 4 ? t * 1.57 : 0;
    m.zampe.forEach((z, k) => { z.rotation.set(0, 0, 0); z.rotation.x = (k % 2 ? -1 : 1) * (k < 2 ? -1 : 1) * f * 0.6 * cammina; });
    m.corpo.position.y = y0 + Math.abs(Math.cos(t * 8)) * 0.03 * cammina - siede * 0.16;
    m.testa.rotation.set(0, 0, 0);
    if (lavora) { m.zampe[0].rotation.x = -1.3 + Math.sin(t * 9) * 0.55; m.testa.rotation.x = 0.2; }
    if (saluta) { const lato = Math.sign(m.zampe[1].getWorldPosition(new THREE.Vector3()).x - m.gruppo.position.x) || 1; m.zampe[1].rotation.z = lato * (1.9 + Math.sin(t * 10) * 0.3); m.testa.rotation.y = Math.sin(t * 3) * 0.5; }
    if (siede) { m.zampe[2].rotation.x = -1.4 * siede; m.zampe[3].rotation.x = -1.4 * siede; m.testa.rotation.y = Math.sin(t * 2) * 0.3; }
    rifinisci(m, dt, t);
  }
  r.render(sc, cam);
};
(window as any).passo(0);
(window as any).pronto = true;
