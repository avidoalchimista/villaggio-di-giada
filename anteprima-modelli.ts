// Pagina di PROVA: tutti i modelli 3D ricavati dai disegni di Muse, in fila, per controllarli.
// ?f=nome1,nome2 (file senza .glb)  ?r=giro in radianti  ?col=quanti per riga
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { CURVA, materiale } from './src/scena/ps1';

CURVA.valore = 0;
const q = new URLSearchParams(location.search);
const nomi = (q.get('f') ?? '').split(',').filter(Boolean);
const giri = (q.get('r') ?? '0').split(',').map(Number);
const col = +(q.get('col') ?? nomi.length);
const W = innerWidth, H = innerHeight;
const r = new THREE.WebGLRenderer({ canvas: document.getElementById('c') as HTMLCanvasElement, antialias: true });
r.setSize(W, H); r.setPixelRatio(1);
const sc = new THREE.Scene(); sc.background = new THREE.Color('#fff8e7');
sc.add(new THREE.HemisphereLight('#ffffff', '#c9a27a', 1.2));
const sole = new THREE.DirectionalLight('#ffe9c8', 2.2); sole.position.set(3, 6, 5); sc.add(sole);
const gltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const righe = Math.ceil(nomi.length / col), passo = 1.5;
await Promise.all(nomi.map(async (n, i) => {
  const g = (await gltf.loadAsync(`./muse/modelli/${n}.glb`)).scene;
  g.traverse((o: any) => { if (o.isMesh) { if (!o.geometry.attributes.normal) o.geometry.computeVertexNormals(); const m = o.material.map; if (m) m.colorSpace = THREE.SRGBColorSpace; o.material = materiale({ color: '#ffffff', map: m ?? null, rim: 0.25 }); } });
  const b = new THREE.Box3().setFromObject(g), d = b.getSize(new THREE.Vector3());
  g.scale.setScalar(1.2 / Math.max(d.x, d.y, d.z));
  const dentro = new THREE.Group(); dentro.add(g); dentro.rotation.y = giri[i % giri.length] ?? 0;
  const b2 = new THREE.Box3().setFromObject(dentro), c = b2.getCenter(new THREE.Vector3());
  dentro.position.set(-c.x, -b2.min.y, -c.z);
  const fuori = new THREE.Group(); fuori.add(dentro);
  fuori.position.set(((i % col) - (col - 1) / 2) * passo, -Math.floor(i / col) * passo + (righe - 1) * passo / 2 - 0.6, 0);
  sc.add(fuori);
}));
const larg = col * passo, alt = righe * passo;
const cam = new THREE.OrthographicCamera(-larg / 2, larg / 2, alt / 2, -alt / 2, 0.1, 50);
cam.position.set(0, 1.2, 8); cam.lookAt(0, 0, 0);
r.render(sc, cam);
(window as any).pronto = true;
