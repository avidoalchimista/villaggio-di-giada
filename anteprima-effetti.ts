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
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { HorizontalTiltShiftShader } from 'three/examples/jsm/shaders/HorizontalTiltShiftShader.js';
import { VerticalTiltShiftShader } from 'three/examples/jsm/shaders/VerticalTiltShiftShader.js';
import { creaAnimale, creaCasaAnimale, creaLaghetto, creaAlbero, creaCespuglio, creaFiore, creaLanterna, creaCiuffo, puntoLago, posa, rifinisci, accendiFinestre } from './src/scena/modelli';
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
const piante: THREE.Object3D[] = [];
for (const [x, z, s] of [[-4.2, -3.5, 1.1], [4.8, -4.2, 0.9], [-3.6, 1.2, 0.8]] as const) { const t = creaAlbero(s); t.position.set(x, 0, z); sc.add(t); piante.push(t); }
for (const [x, z] of [[-2.8, 0.2], [1.2, -3.2], [4.5, 1.2]] as const) { const c = creaCespuglio(0.8); c.position.set(x, 0, z); sc.add(c); piante.push(c); }
['#f28cb1', '#f2c94c', '#ffffff', '#9fc5ff', '#f28cb1', '#f2c94c'].forEach((col, i) => { const f = creaFiore(col); f.position.set(-0.3 + (i % 3) * 0.35, 0, 1.6 + Math.floor(i / 3) * 0.3); sc.add(f); piante.push(f); });
// ciuffi d'erba attorno alla volpe (per l'erba che si piega)
const ciuffi: THREE.Object3D[] = [];
for (let i = 0; i < 14; i++) { const a2 = i * 2.4, d = 0.35 + (i % 4) * 0.22; const c = creaCiuffo(0.9); c.position.set(0.9 + Math.cos(a2) * d, 0, 0.9 + Math.sin(a2) * d * 0.8); sc.add(c); ciuffi.push(c); piante.push(c); }
lago.traverse((o: any) => { if (o.isMesh && o.position.y > 0.2) piante.push(o); }); // canne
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


const uT = { value: 0 };
/** aggiunge un pezzo di shader a un materiale che ha già il suo onBeforeCompile (copia del materiale) */
function avvolgi(o: THREE.Object3D, chiave: string, f: (sh: any) => void) {
  o.traverse((m: any) => {
    if (!m.isMesh) return;
    m.material = [].concat(m.material).map((x: any) => {
      if (x.userData['fx-' + chiave] || (chiave === 'pelo' && !x.isMeshToonMaterial)) return x;
      const prima = x.onBeforeCompile, chiaveVecchia = x.customProgramCacheKey?.bind(x);
      const n = x.clone();
      n.onBeforeCompile = (sh: any, r2: any) => { prima?.call(n, sh, r2); f(sh); };
      n.customProgramCacheKey = () => (chiaveVecchia ? chiaveVecchia() : '') + '-' + chiave;
      n.userData = { ...x.userData, ['fx-' + chiave]: true };
      return n;
    });
    if (m.material.length === 1) m.material = m.material[0];
  });
}

// 1. VENTO (vertex wind sway): piante, erba e canne ondeggiano, più in alto più si muovono
if (e.has('vento')) for (const p of piante) avvolgi(p, 'vento', (sh) => {
  sh.uniforms.uT = uT;
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;')
    .replace('#include <begin_vertex>', `#include <begin_vertex>
    { vec4 wv = modelMatrix * vec4(transformed, 1.0); float hh = max(wv.y, 0.0);
      float fase = uT * 1.6 + wv.x * 0.7 + wv.z * 0.5;
      float spinta = (sin(fase) * 0.7 + sin(fase * 2.3 + 1.0) * 0.3) * hh * 0.07;
      transformed.x += spinta; transformed.z += cos(fase * 0.8) * hh * 0.03; }`);
});

// 3. OMBRE DI NUVOLE (cloud shadows): macchie scure e morbide che scorrono sul prato e sulle cose
let nuvole: THREE.Mesh | null = null;
if (e.has('nuvole')) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const cx = cv.getContext('2d')!;
  let sd = 7; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  cx.fillStyle = '#000'; cx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 6; i++) { const x0 = rnd() * 256, y0 = rnd() * 256, rr = 35 + rnd() * 40;
    for (const ox of [-256, 0, 256]) for (const oy of [-256, 0, 256]) { const x = x0 + ox, y = y0 + oy; const g2 = cx.createRadialGradient(x, y, 0, x, y, rr); g2.addColorStop(0, 'rgba(255,255,255,0.9)'); g2.addColorStop(1, 'rgba(255,255,255,0)'); cx.fillStyle = g2; cx.fillRect(0, 0, 256, 256); } }
  const tx = new THREE.CanvasTexture(cv); tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
  nuvole = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshBasicMaterial({ color: '#1d2a4a', alphaMap: tx, transparent: true, opacity: sera ? 0.3 : 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -10, polygonOffsetUnits: -10 }));
  tx.repeat.set(5, 5);
  nuvole.rotation.x = -Math.PI / 2; nuvole.position.y = 0.06; nuvole.renderOrder = 2;
  sc.add(nuvole);
}

// 4. CERCHI NELL'ACQUA (ripple decals): anelli che si allargano e spariscono
const cerchi: { m: THREE.Mesh; x: number; z: number; f: number }[] = [];
if (e.has('cerchi')) {
  for (const [x, z, f] of [[-0.5, -0.3, 0], [0.6, 0.25, 0.4], [0.1, -0.7, 0.75], [-0.9, 0.35, 0.2]]) {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.92, 1, 48), new THREE.MeshBasicMaterial({ color: '#eaf6ff', transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -14, polygonOffsetUnits: -14 }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, 0.05, z); m.renderOrder = 3; lago.add(m); cerchi.push({ m, x, z, f });
  }
}

// 5. SCHIUMA A RIVA (shoreline foam): una riga bianca che respira lungo il bordo dell'acqua
let schiuma: THREE.Mesh | null = null;
if (e.has('schiuma')) {
  const pos: number[] = [], idx: number[] = [], al: number[] = [];
  // il bordo vero dell'acqua: i punti del contorno della sua forma
  const acquaG = (lago.getObjectByName('acqua') as THREE.Mesh).geometry.attributes.position as THREE.BufferAttribute;
  const N = acquaG.count;
  for (let i = 0; i <= N; i++) {
    const x = acquaG.getX(i % N), y = acquaG.getY(i % N);
    pos.push(x * 0.88, y * 0.88, 0, x, y, 0); al.push(0, 1);
    if (i < N) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aRiva', new THREE.Float32BufferAttribute(al, 1)); g.setIndex(idx);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -14, polygonOffsetUnits: -14, side: THREE.DoubleSide,
    uniforms: { uT, uCol: { value: new THREE.Color(sera ? '#ffe2d0' : '#ffffff') } },
    vertexShader: `attribute float aRiva; varying float vR; varying vec3 vP; void main(){ vR = aRiva; vP = vec3(position.x, 0.0, position.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `uniform float uT; uniform vec3 uCol; varying float vR; varying vec3 vP;
      void main(){ float a = atan(vP.z, vP.x);
        float onda = 0.55 + 0.45 * sin(uT * 1.5 + a * 9.0) * sin(uT * 0.9 - a * 5.0);
        float bordo = smoothstep(1.0 - 0.55 * onda, 1.0, vR);
        float buchi = step(0.35, fract(sin(floor(a * 40.0) * 12.9898) * 43758.5453));
        gl_FragColor = vec4(uCol, bordo * mix(0.55, 0.95, buchi)); }` });
  schiuma = new THREE.Mesh(g, m); schiuma.rotation.x = -Math.PI / 2; schiuma.position.y = 0.05; schiuma.renderOrder = 3;
  lago.add(schiuma);
}

// 6. ERBA CHE SI PIEGA (interaction bending): i ciuffi vicino alla volpe si piegano lontano da lei
const piega = () => {
  if (!e.has('piega')) return;
  for (const c of ciuffi) {
    const dx = c.position.x - volpe.gruppo.position.x, dz = c.position.z - volpe.gruppo.position.z, d = Math.hypot(dx, dz);
    const k = Math.max(0, 1 - d / 1.1) * 0.9;
    c.rotation.set(dz / (d || 1) * k, 0, -dx / (d || 1) * k);
  }
};
piega();

// 9. RIFLESSO SUL PELO (anisotropic fur highlight): una striscia di luce morbida sul pelo, come sui capelli
if (e.has('pelo')) avvolgi(volpe.gruppo, 'pelo', (sh) => {
  sh.uniforms.uSoleV = { get value() { return sole.position.clone().normalize().transformDirection(cam.matrixWorldInverse); } };
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uSoleV;')
    .replace('#include <fog_fragment>', `{ vec3 V = normalize(vViewPosition); vec3 H = normalize(uSoleV + V);
      vec3 T = normalize(cross(normal, vec3(0.0, 0.0, 1.0)) + 1e-4);
      float th = dot(T, H); float pel = pow(sqrt(max(1.0 - th * th, 0.0)), 26.0);
      gl_FragColor.rgb += vec3(1.0, 0.93, 0.8) * pel * 0.28 * ombraSole; }
    #include <fog_fragment>`);
});

// 10. POLLINI (ambient particles): puntini di luce che fluttuano nell'aria
let pollini: THREE.Points | null = null;
const basePollini: number[] = [];
if (e.has('pollini')) {
  const n = 220, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { basePollini.push(-5 + Math.random() * 10, 0.2 + Math.random() * 2.6, -4 + Math.random() * 7.5); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const cv = document.createElement('canvas'); cv.width = cv.height = 32; const cx = cv.getContext('2d')!; const gr = cx.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); cx.fillStyle = gr; cx.fillRect(0, 0, 32, 32);
  pollini = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.13, map: new THREE.CanvasTexture(cv), color: sera ? '#ffe08a' : '#fffbe6', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  sc.add(pollini);
}

// 11. NEBBIOLINA BASSA (height fog): veli di nebbia sottili appoggiati sul prato e sul laghetto
const veli: THREE.Mesh[] = [];
if (e.has('nebbiolina')) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const cx = cv.getContext('2d')!;
  let sd = 3; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  cx.fillStyle = '#000'; cx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 30; i++) { const x = rnd() * 256, y = rnd() * 256, rr = 25 + rnd() * 45; const g2 = cx.createRadialGradient(x, y, 0, x, y, rr); g2.addColorStop(0, 'rgba(255,255,255,0.5)'); g2.addColorStop(1, 'rgba(255,255,255,0)'); cx.fillStyle = g2; cx.fillRect(0, 0, 256, 256); }
  // sfuma verso i bordi del velo, così non si vedono gli spigoli
  const bordo = cx.createRadialGradient(128, 128, 60, 128, 128, 128); bordo.addColorStop(0, 'rgba(0,0,0,0)'); bordo.addColorStop(1, 'rgba(0,0,0,1)');
  cx.fillStyle = bordo; cx.fillRect(0, 0, 256, 256);
  const tx = new THREE.CanvasTexture(cv);
  for (let i = 0; i < 4; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(22, 16), new THREE.MeshBasicMaterial({ color: sera ? '#ffd9c8' : '#f4f8ff', alphaMap: tx, transparent: true, opacity: (sera ? 0.09 : 0.13) - i * 0.02, depthWrite: false, fog: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(1.5, 0.06 + i * 0.1, -1.5); m.renderOrder = 4 + i; sc.add(m); veli.push(m);
  }
}

// 12. RAGGI DI SOLE (light shafts / god rays): fasci di luce che scendono tra gli alberi
const raggi: THREE.Mesh[] = [];
if (e.has('raggi')) {
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 256; const cx = cv.getContext('2d')!;
  const gv = cx.createLinearGradient(0, 0, 0, 256); gv.addColorStop(0, 'rgba(255,255,255,0.9)'); gv.addColorStop(1, 'rgba(255,255,255,0)'); cx.fillStyle = gv; cx.fillRect(0, 0, 64, 256);
  const gh = cx.createLinearGradient(0, 0, 64, 0); gh.addColorStop(0, 'rgba(0,0,0,1)'); gh.addColorStop(0.5, 'rgba(0,0,0,0)'); gh.addColorStop(1, 'rgba(0,0,0,1)'); cx.globalCompositeOperation = 'destination-out'; cx.fillStyle = gh; cx.fillRect(0, 0, 64, 256);
  const tx = new THREE.CanvasTexture(cv);
  const dir = sole.position.clone().normalize();
  for (const [x, z, w] of [[3.6, -2.6, 1.1], [4.6, -1.8, 0.7], [2.4, -3.4, 0.8], [-2.6, -2.4, 0.9]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 10), new THREE.MeshBasicMaterial({ color: sera ? '#ffc890' : '#fff4d0', map: tx, transparent: true, opacity: sera ? 0.3 : 0.22, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
    m.position.set(x, 0, z).addScaledVector(dir, 5);
    sc.add(m); raggi.push(m);
  }
}
const orientaRaggi = () => {
  const dir = sole.position.clone().normalize();
  for (const m of raggi) { // il fascio segue la direzione del sole e gira la faccia verso la telecamera
    const versoCam = cam.position.clone().sub(m.position); const nrm = versoCam.addScaledVector(dir, -versoCam.dot(dir)).normalize();
    const xx = new THREE.Vector3().crossVectors(dir, nrm); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xx, dir, nrm));
  }
};

// 8. CIELO VERO (Rayleigh/Mie): azzurro più intenso in alto, chiaro all'orizzonte, alone caldo attorno al sole
if (e.has('cielo')) {
  const zen = new THREE.Color(sera ? '#5b63b0' : '#4f93d8'), orz = new THREE.Color(sera ? '#ffb48c' : '#dcefff');
  const volta = new THREE.Mesh(new THREE.SphereGeometry(80, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uZen: { value: zen }, uOrz: { value: orz }, uSole: { value: sole.position.clone().normalize() }, uSera: { value: sera ? 1 : 0 } },
    vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `uniform vec3 uZen, uOrz, uSole; uniform float uSera; varying vec3 vD;
      void main(){ float h = clamp(vD.y, 0.0, 1.0);
        vec3 c = mix(uOrz, uZen, pow(h, 0.45));
        float mie = pow(max(dot(vD, uSole), 0.0), 8.0);
        c += vec3(1.0, 0.85, 0.6) * mie * (0.35 + 0.5 * uSera);
        gl_FragColor = vec4(c, 1.0); }` }));
  sc.add(volta);
  sc.background = null;
  (sc.fog as THREE.Fog).color.copy(orz);
}

// 7. OMBRE SFUMATE (gradient shadows): bordo dell'ombra più largo e morbido, e ombra un po' più fredda
if (e.has('sfumate')) { sole.shadow.radius = 9; sole.shadow.mapSize.set(1024, 1024); amb.groundColor.set('#a9b6e0'); }

const cam = new THREE.PerspectiveCamera(38, W / H, 0.1, 100);
if (q.get('cam') === 'bassa') { cam.position.set(1.4, 2.4, 8.4); cam.lookAt(1.2, 1.0, -1.0); }
else { cam.position.set(1.3, 3.6, 7.4); cam.lookAt(1.2, 0.4, -0.9); }
orientaRaggi();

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
if (e.has('miniatura')) {
  // 2. SFOCATURA IN MINIATURA (tilt-shift): primo piano e fondo sfocati, il villaggio sembra un plastico
  const hp = new ShaderPass(HorizontalTiltShiftShader), vp = new ShaderPass(VerticalTiltShiftShader);
  hp.uniforms.h.value = 3.5 / W; vp.uniforms.v.value = 3.5 / H; hp.uniforms.r.value = vp.uniforms.r.value = 0.5;
  comp.addPass(hp); comp.addPass(vp);
}
comp.addPass(new OutputPass());
function disegna(t: number) {
  uT.value = t;
  if (nuvole) { const mm = nuvole.material as THREE.MeshBasicMaterial; mm.alphaMap!.offset.set(t * 0.02, t * 0.012); }
  for (const c of cerchi) { const f = (t * 0.35 + c.f) % 1; c.m.scale.setScalar(0.05 + f * 0.45); (c.m.material as THREE.MeshBasicMaterial).opacity = (1 - f) * 0.8; }
  if (pollini) { const a3 = pollini.geometry.attributes.position as THREE.BufferAttribute; for (let i = 0; i < a3.count; i++) a3.setXYZ(i, basePollini[i * 3] + Math.sin(t * 0.5 + i) * 0.3 + t * 0.05, basePollini[i * 3 + 1] + Math.sin(t * 0.8 + i * 1.7) * 0.15, basePollini[i * 3 + 2] + Math.cos(t * 0.4 + i) * 0.3); a3.needsUpdate = true; }
  veli.forEach((v, i) => { const mm = v.material as THREE.MeshBasicMaterial; v.position.x = 1.5 + Math.sin(t * 0.1 + i) * 0.6; });
  comp.render();
}
disegna(+(q.get('t') ?? 1.3));
(window as any).disegna = disegna;
(window as any).pronto = true;
