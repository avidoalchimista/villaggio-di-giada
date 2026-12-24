// Pagina di prova (non nel gioco): una scenetta (casa, volpe, prato, laghetto) per provare
// uno alla volta gli effetti grafici del reel "make it realistic".
// ?e=tono,ao,rilievi,riflesso,bloom  ?ora=giorno|sera
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { creaAnimale, creaCasaAnimale, creaLaghetto, creaAlbero, creaCespuglio, creaFiore, creaLanterna, posa, rifinisci, accendiFinestre } from './src/scena/modelli';
import { CURVA, materialeTerreno } from './src/scena/ps1';

CURVA.valore = 0;
const q = new URLSearchParams(location.search);
const e = new Set((q.get('e') ?? '').split(',').filter(Boolean));
const sera = q.get('ora') === 'sera';
const W = +(q.get('w') ?? 1080), H = +(q.get('h') ?? 1080);

const r = new THREE.WebGLRenderer({ canvas: document.getElementById('c') as HTMLCanvasElement, antialias: true, preserveDrawingBuffer: true });
r.setSize(W, H);
r.outputColorSpace = THREE.SRGBColorSpace;
r.shadowMap.enabled = true;
r.shadowMap.type = THREE.PCFShadowMap;
// come nel gioco: niente tone mapping; con "tono" i colori passano per la curva da cinema ACES
r.toneMapping = e.has('tono') ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping;
r.toneMappingExposure = e.has('tono') ? 1.15 : 1;

const sc = new THREE.Scene();
const cielo = new THREE.Color(sera ? '#e9a98a' : '#a9cfe4');
sc.background = cielo;
sc.fog = new THREE.Fog(cielo, 30, 60);
const amb = new THREE.HemisphereLight(sera ? '#9aa0e0' : '#bfe0ff', '#c9a27a', sera ? 0.75 : 1.05);
sc.add(amb);
const sole = new THREE.DirectionalLight(sera ? '#ffc08a' : '#fff1d6', sera ? 0.9 : 2.5);
sole.position.set(sera ? -8 : 5, sera ? 2.5 : 9, 5);
sole.castShadow = true;
sole.shadow.mapSize.set(2048, 2048);
Object.assign(sole.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 0.5, far: 40 });
sole.shadow.radius = 3;
sole.shadow.bias = -0.0005;
sc.add(sole);

// prato
const terreno = new THREE.Mesh(new THREE.PlaneGeometry(80, 80, 1, 1), materialeTerreno());
terreno.rotation.x = -Math.PI / 2;
terreno.receiveShadow = true;
sc.add(terreno);

// casa della volpe
const casa = creaCasaAnimale('volpe' as any, 'gioia' as any, 'adulto' as any, null, 2);
casa.position.set(-1.2, 0, -1.6);
casa.rotation.y = 0.35;
sc.add(casa);

// volpe adulta davanti a casa
const a: any = { vestiti: [], xp: 0, id: 'prova', nome: '', specie: 'volpe', sesso: 'f', fase: 'adulto', mestiere: null,
  aspetto: { manto: 0, tratto: '-', forma: 0, occhi: 0.5, orecchie: 0.5, taglia: 1, lato: 1 } };
const volpe = creaAnimale(a);
for (let k = 0; k < 40; k++) rifinisci(volpe, 0.05, 1 + k * 0.05);
posa(volpe, 0);
volpe.gruppo.scale.setScalar(1.28);
volpe.gruppo.position.set(0.9, 0, 0.9);
volpe.gruppo.rotation.y = -0.5;
sc.add(volpe.gruppo);

// laghetto
const lago = creaLaghetto();
lago.position.set(2.6, 0, -1.0);
lago.scale.setScalar(1.25);
sc.add(lago);

// un po' di verde e una lanterna
for (const [x, z, s] of [[-4.2, -3.5, 1.1], [4.8, -4.2, 0.9], [-3.6, 1.2, 0.8]] as const) { const t = creaAlbero(s); t.position.set(x, 0, z); sc.add(t); }
for (const [x, z] of [[-2.8, 0.2], [1.2, -3.2], [4.5, 1.2]] as const) { const c = creaCespuglio(0.8); c.position.set(x, 0, z); sc.add(c); }
['#f28cb1', '#f2c94c', '#ffffff', '#9fc5ff', '#f28cb1', '#f2c94c'].forEach((col, i) => { const f = creaFiore(col); f.position.set(-0.3 + (i % 3) * 0.35, 0, 1.6 + Math.floor(i / 3) * 0.3); sc.add(f); });
const lant = creaLanterna(); lant.gruppo.position.set(0.2, 0, -0.4); sc.add(lant.gruppo);
if (sera) { accendiFinestre(1); (lant.luce.material as any).emissiveIntensity = 1.5; }

sc.traverse((o: any) => { if (o.isMesh && o !== terreno) { o.castShadow = true; o.receiveShadow = true; } });

// RILIEVI (normal/bump map): il disegno a macchie di muri, legno, tetto e sassi diventa anche un rilievo
if (e.has('rilievi')) {
  sc.traverse((o: any) => {
    if (!o.isMesh || o === terreno) return;
    for (const m of [].concat(o.material)) { const mm = m as any; if (mm.map && 'bumpMap' in mm && !mm.bumpMap) { mm.bumpMap = mm.map; mm.bumpScale = 6; mm.needsUpdate = true; } }
  });
}

// RIFLESSO (planar reflection): l'acqua del laghetto riflette casa, alberi e cielo
if (e.has('riflesso')) {
  const acqua = lago.getObjectByName('acqua') as THREE.Mesh;
  const rif = new Reflector(acqua.geometry, { textureWidth: 512, textureHeight: 512, color: new THREE.Color(sera ? '#3a6a9a' : '#4a92c8'), clipBias: 0.003 });
  rif.rotation.x = -Math.PI / 2;
  rif.position.y = 0.04;
  lago.add(rif);
  // il fondo più scuro e i riflessi bianchi finti spariscono: ora c'è il riflesso vero
  lago.children.forEach((c: any) => { if (c.isMesh && c !== acqua && c.position.y > 0.03 && c.position.y < 0.05 && c !== rif) c.visible = false; });
  acqua.visible = false;
}

const cam = new THREE.PerspectiveCamera(38, W / H, 0.1, 100);
cam.position.set(0.4, 3.6, 7.4);
cam.lookAt(0.5, 0.4, -0.9);

const comp = new EffectComposer(r);
comp.setSize(W, H);
comp.addPass(new RenderPass(sc, cam));
if (e.has('ao')) {
  // AMBIENT OCCLUSION: angoli, fessure e il punto dove le cose toccano terra diventano un po' più scuri
  const ao = new GTAOPass(sc, cam, W, H);
  ao.updateGtaoMaterial({ radius: 0.9, distanceExponent: 1.2, thickness: 2, scale: 1.6, samples: 16 });
  ao.blendIntensity = 1;
  comp.addPass(ao);
}
if (e.has('bloom')) {
  // BLOOM: le luci forti (finestre, lanterna, riflessi) fanno un alone morbido
  comp.addPass(new UnrealBloomPass(new THREE.Vector2(W, H), sera ? 0.9 : 0.35, 0.6, sera ? 0.55 : 0.9));
}
comp.addPass(new OutputPass());
comp.render();
(window as any).pronto = true;
