// Pagina di PROVA: l'animale di Muse legato allo scheletro di sempre, in più pose. Sotto, lo stesso animale di sempre.
// ?s=maiale  ?fase=adulto  ?divisa
import * as THREE from 'three';
import { CURVA } from './src/scena/ps1';
import { MUSE, caricaModelliMuse } from './src/scena/modelliMuse';
import { creaAnimale, rifinisci } from './src/scena/animali3d';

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
const N = 6, fase = q.get('fase') ?? 'adulto';
const a: any = { id: 'x', nome: 'x', specie: q.get('s') ?? 'maiale', sesso: 'f', fase, mestiere: q.has('divisa') ? (q.get('m') ?? 'cuoco') : null, vestiti: [], aspetto: { manto: 0, tratto: 'lentiggini', forma: 0, occhi: 0.5, orecchie: 0.5, lato: 1, taglia: 1 }, addormentato: false, umore: 60 };
for (let riga = 0; riga < 2; riga++) {
  MUSE.attivo = riga === 0;
  for (let i = 0; i < N; i++) {
    const m = creaAnimale(a, q.has('divisa'));
    const g = m.gruppo;
    g.position.set((i - (N - 1) / 2) * 1.5, riga ? -1.7 : 0, 0);
    g.rotation.y = [0, 1.57, 1.57, 0.7, 0, 0.5][i];
    sc.add(g);
    const p = [0, 0, 0.6, -0.6, 0, 0][i];
    // il passo: una gamba avanti e una indietro, le braccia al contrario
    m.zampe.forEach((z, k) => { z.rotation.x = (k % 2 ? -1 : 1) * (k < 2 ? -1 : 1) * p; });
    if (i === 4) { m.zampe[0].rotation.z = (m.zampe[0].rotation.z || 0) + 1.2 * Math.sign(m.zampe[0].getWorldPosition(new THREE.Vector3()).x - g.position.x || 1); m.testa.rotation.y = 0.5; }
    if (i === 5) { m.zampe[2].rotation.x = -1.4; m.zampe[3].rotation.x = -1.4; m.testa.rotation.x = 0.3; }
    for (let k = 0; k < 10; k++) rifinisci(m, 0.033, k * 0.033);
  }
}
const cam = new THREE.OrthographicCamera(-N * 0.75, N * 0.75, 1.6, -1.9, 0.1, 50);
cam.position.set(0, 0, 8);
r.render(sc, cam);
(window as any).pronto = true;
