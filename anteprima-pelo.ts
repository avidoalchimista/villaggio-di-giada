// Pagina di prova (non nel gioco): pelo a strati, piume, aculei e manto vellutato sugli animali di sempre.
// ?pelo=1 accende gli effetti; ?t=secondi per il vento; ?s=volpe,tasso,... per scegliere le specie.
import * as THREE from 'three';
import { creaAnimale, posa, rifinisci } from './src/scena/modelli';
import { CURVA } from './src/scena/ps1';
import { EFFETTI, GRAFICA } from './src/scena/effetti';

CURVA.valore = 0;
const q = new URLSearchParams(location.search);
const pelo = q.get('pelo') === '1';
GRAFICA.piena = pelo;
const W = +(q.get('w') ?? 1600), H = +(q.get('h') ?? 900);
const specie = (q.get('s') ?? 'volpe,tasso,lepre,riccio,uccellino,papera,maiale,cavallo').split(',');
const fase = q.get('fase') ?? 'adulto';

const r = new THREE.WebGLRenderer({ canvas: document.getElementById('c') as HTMLCanvasElement, antialias: true, preserveDrawingBuffer: true });
r.setSize(W, H);
r.outputColorSpace = THREE.SRGBColorSpace;
r.setClearColor('#cfe8c4');
const sc = new THREE.Scene();
sc.add(new THREE.HemisphereLight('#bfe0ff', '#c9a27a', 1.25));
const sole = new THREE.DirectionalLight('#fff1d6', 2.4);
sole.position.set(-3, 5, 4);
sc.add(sole);
const terra = new THREE.Mesh(new THREE.CircleGeometry(30, 48), new THREE.MeshLambertMaterial({ color: '#9fcf7e' }));
terra.rotation.x = -Math.PI / 2;
sc.add(terra);

const cols = 4;
const passo = 2.3;
specie.forEach((s, i) => {
  const a: any = { vestiti: [], xp: 0, id: 'p' + i, nome: '', specie: s, sesso: i % 2 ? 'm' : 'f', fase, mestiere: null,
    aspetto: { manto: 0, tratto: '-', forma: 0, occhi: 0.5, orecchie: 0.5, taglia: 1, lato: 1 } };
  const m = creaAnimale(a);
  for (let k = 0; k < 40; k++) rifinisci(m, 0.05, 1 + k * 0.05);
  posa(m, 0);
  m.gruppo.scale.setScalar(1.28 * (m.gruppo.userData.taglia ?? 1));
  const col = i % cols, row = Math.floor(i / cols);
  m.gruppo.position.set((col - (cols - 1) / 2) * passo, 0, row * passo * 1.1);
  m.gruppo.rotation.y = 0.55;
  sc.add(m.gruppo);
});

const righe = Math.ceil(specie.length / cols);
const cam = new THREE.PerspectiveCamera(26, W / H, 0.1, 100);
cam.position.set(0, 3.2 + righe, 8.5 + righe * 2.2);
cam.lookAt(0, 0.75, (righe - 1) * passo * 0.55);
if (specie.length === 1) {
  // un animale solo, inquadrato da vicino
  sc.updateMatrixWorld(true);
  const b = new THREE.Box3();
  sc.traverse((o: any) => { if (o.isMesh && o !== terra && o.visible) b.expandByObject(o); });
  const c = b.getCenter(new THREE.Vector3()), alto = b.max.y - b.min.y;
  const d = alto * 2.4 + 0.5;
  cam.position.set(c.x + d * 0.12, c.y + alto * 0.2, c.z + d);
  cam.lookAt(c.x, c.y, c.z);
}
function disegna(t: number) {
  EFFETTI.tempo = t;
  r.render(sc, cam);
}
cam.updateMatrixWorld();
disegna(+(q.get('t') ?? 1));
(window as any).disegna = disegna;
(window as any).pronto = true;
