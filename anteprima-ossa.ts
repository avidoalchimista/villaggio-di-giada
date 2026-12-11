// Pagina di PROVA: un animale con le ossa, visto in più momenti del passo (da fermo, poi camminando), di fronte e di lato.
// ?s=maiale  ?fase=adulto
import * as THREE from 'three';
import { CURVA } from './src/scena/ps1';
import { MUSE, caricaModelliMuse, animaleMuse, muoviMuse } from './src/scena/modelliMuse';

CURVA.valore = 0;
const q = new URLSearchParams(location.search);
MUSE.attivo = true; MUSE.animali = true;
await caricaModelliMuse();
const W = innerWidth, H = innerHeight;
const r = new THREE.WebGLRenderer({ canvas: document.getElementById('c') as HTMLCanvasElement, antialias: true });
r.setSize(W, H); r.setPixelRatio(1);
const sc = new THREE.Scene(); sc.background = new THREE.Color('#fff8e7');
sc.add(new THREE.HemisphereLight('#ffffff', '#c9a27a', 1.2));
const sole = new THREE.DirectionalLight('#ffe9c8', 2.2); sole.position.set(3, 6, 5); sc.add(sole);
// 6 copie: ferma di fronte, ferma di lato, e 4 momenti del passo (di lato e di tre quarti)
const N = 6;
for (let i = 0; i < N; i++) {
  const m = animaleMuse(q.get('s') ?? 'maiale', q.get('fase') ?? 'adulto', q.has('divisa'))!;
  const g = new THREE.Group(); g.add(m); g.userData.muse = m;
  g.position.x = (i - (N - 1) / 2) * 1.5;
  g.rotation.y = [0, 1.57, 1.57, 0.7, 1.57, 0][i];
  sc.add(g);
  muoviMuse(g, 0, 0);
  if (i >= 2) {
    // finge di camminare: sposta il gruppo a ogni passo di tempo, poi lo rimette a posto
    const x0 = g.position.x; let t = 0;
    const passi = [0, 0, 14, 22, 30, 38][i];
    for (let k = 0; k < passi; k++) { t += 0.033; g.position.x += 0.03; muoviMuse(g, 0.033, t); }
    g.position.x = x0;
  }
}
const cam = new THREE.OrthographicCamera(-N * 0.75, N * 0.75, N * 1.5 * H / W - 0.2, -0.2, 0.1, 50);
cam.position.set(0, 0, 8);
r.render(sc, cam);
(window as any).pronto = true;
