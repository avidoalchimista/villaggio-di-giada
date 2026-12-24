// Pagina di prova (non nel gioco): pelo a strati, piume, aculei e manto vellutato sugli animali di sempre.
// ?pelo=1 accende gli effetti; ?t=secondi per il vento; ?s=volpe,tasso,... per scegliere le specie.
import * as THREE from 'three';
import { creaAnimale, posa, rifinisci } from './src/scena/modelli';
import { CURVA } from './src/scena/ps1';
import { EFFETTI } from './src/scena/effetti';

CURVA.valore = 0;
const q = new URLSearchParams(location.search);
const pelo = q.get('pelo') === '1';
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

type Tipo = 'pelo' | 'piume' | 'aculei' | 'corto';
const TIPO: Record<string, Tipo> = {
  volpe: 'pelo', tasso: 'pelo', lepre: 'pelo', scoiattolo: 'pelo', daino: 'pelo', asino: 'pelo',
  riccio: 'pelo', uccellino: 'piume', papera: 'piume', corvo: 'piume',
  maiale: 'corto', mucca: 'corto', cavallo: 'corto',
};

const uT = { value: +(q.get('t') ?? 1) };
const uSole = { value: new THREE.Vector3() };

/** Copia del materiale della pelle con un pezzo di shader in più (il materiale vero resta com'è). */
function ritocca(base: THREE.Material, chiave: string, f: (sh: any) => void) {
  const m = (base as THREE.MeshToonMaterial).clone();
  const prima = (base as any).onBeforeCompile, vecchia = (base as any).customProgramCacheKey?.bind(base);
  m.onBeforeCompile = (sh: any, rr: any) => {
    prima?.call(m, sh, rr);
    sh.uniforms.uT = uT; sh.uniforms.uSoleV = uSole;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPP; varying vec3 vPN; uniform float uT;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPP = position; vPN = normal;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPP; varying vec3 vPN; uniform float uT; uniform vec3 uSoleV;\n' + RUMORE);
    f(sh);
  };
  m.customProgramCacheKey = () => (vecchia ? vecchia() : '') + '-' + chiave;
  return m;
}

const RUMORE = `
float h31(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
`;

/** PELO A STRATI (shell fur): copie del corpo spinte in fuori, ogni strato con meno peli; radice scura, punta chiara. */
function strato(base: THREE.Material, i: number, n: number, lunghezza: number, densita: number, aculei: boolean, testa: number) {
  const k = (i + 1) / n;
  return ritocca(base, `strato-${i}-${n}-${lunghezza}-${densita}-${aculei}-${testa}`, (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vTesta; attribute float aTesta;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      // sulla testa niente pelo: occhi, sopracciglia e bocca restano puliti
      vTesta = aTesta;
      float corto = 1.0 - vTesta * 0.9;
      // il pelo si piega col vento e verso il basso (peso), di più in punta
      float kk = ${k.toFixed(3)};
      vec3 piega = vec3(sin(uT * 2.0 + position.y * 6.0 + position.x * 4.0) * 0.6, -0.8, cos(uT * 1.6 + position.z * 5.0) * 0.4);
      transformed += (normalize(normal) * ${lunghezza.toFixed(4)} * kk + piega * ${lunghezza.toFixed(4)} * kk * kk * 0.45) * corto;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vTesta;')
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      {
        float kk = ${k.toFixed(3)};
        if (vTesta > 0.45) discard;
        vec3 cella = floor(vPP * ${densita.toFixed(1)});
        float pelo = h31(cella);
        // ogni pelo si assottiglia salendo: al centro della cella c'è ancora, ai bordi no
        vec3 f = fract(vPP * ${densita.toFixed(1)}) - 0.5;
        float raggio = ${aculei ? '0.42 * (1.0 - kk)' : '0.55 * (1.0 - kk * 0.6)'};
        ${aculei ? 'if (vPN.y < -0.15 || vPP.z > 0.25) discard;' : ''}
        if (kk > 0.15 && (pelo < kk * ${aculei ? '0.55' : '0.8'} || length(f) > raggio + 0.2)) discard;
      }`)
      .replace('#include <fog_fragment>', `
      { float kk = ${k.toFixed(3)};
        // ombra dentro il pelo: alla radice più scuro, in punta più chiaro
        gl_FragColor.rgb *= mix(0.78, 1.08, kk);
        ${aculei ? 'gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.93, 0.88, 0.78), kk * kk * 0.7);' : ''} }
      #include <fog_fragment>`);
  });
}

/** PIUME A SCAGLIE + riflesso colorato sulle piume scure (iridescenza). */
function piume(base: THREE.Material, testa: number) {
  return ritocca(base, 'piume-' + testa, (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vTesta; attribute float aTesta;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvTesta = aTesta;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vTesta;').replace('#include <fog_fragment>', `
      {
        // scaglie sovrapposte, in file come tegole, più grandi in basso (ali e fianchi)
        float ang = atan(vPP.x, vPP.z);
        vec2 u = vec2(ang * 5.0, vPP.y * 11.0);
        u.x += floor(u.y) * 0.5;
        vec2 f = fract(u) - vec2(0.5, 0.0);
        float d = length(f * vec2(1.0, 1.25));
        float bordo = smoothstep(0.42, 0.5, d) * (1.0 - smoothstep(0.5, 0.6, d));
        float corpo = 1.0 - smoothstep(0.3, 0.7, vTesta);
        gl_FragColor.rgb *= 1.0 - bordo * 0.14 * corpo;
        gl_FragColor.rgb *= 1.0 + (0.08 * smoothstep(0.5, 0.0, d) - 0.04) * corpo;
        // iridescenza: sulle piume scure un riflesso che cambia colore con l'angolo
        float scuro = 1.0 - smoothstep(0.15, 0.45, dot(gl_FragColor.rgb, vec3(0.333)));
        float fr = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 2.0);
        vec3 iri = 0.5 + 0.5 * cos(6.2831 * (fr * 1.3 + vec3(0.0, 0.33, 0.67)));
        gl_FragColor.rgb += iri * scuro * fr * 0.22;
      }
      #include <fog_fragment>`);
  });
}

/** MANTO VELLUTATO (velvet sheen) per pelo corto e pelle: luce morbida e opaca sui bordi verso il sole, orecchie rosate controluce. */
function velluto(base: THREE.Material) {
  return ritocca(base, 'velluto', (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <fog_fragment>', `
      {
        vec3 V = normalize(vViewPosition);
        float bordo = pow(1.0 - abs(dot(V, normal)), 3.0);
        float luce = 0.4 + 0.6 * max(dot(normal, uSoleV), 0.0);
        gl_FragColor.rgb += gl_FragColor.rgb * bordo * luce * 0.55;
        // pelle sottile (orecchie, muso): controluce diventa rosata
        float contro = pow(max(dot(-V, uSoleV), 0.0), 2.0);
        gl_FragColor.rgb += vec3(0.9, 0.35, 0.3) * contro * bordo * 0.35;
        // grana finissima del pelo corto
        gl_FragColor.rgb *= 0.97 + 0.06 * h31(floor(vPP * 220.0));
      }
      #include <fog_fragment>`);
  });
}

/** BORDO MORBIDO (fuzzy silhouette): il contorno scuro diventa sfilacciato come un peluche. */
function bordoMorbido(guscio: THREE.SkinnedMesh, diTesta: Set<number>) {
  segnaTesta(guscio.geometry, diTesta);
  const m = (guscio.material as THREE.Material).clone() as THREE.MeshBasicMaterial;
  const prima = (guscio.material as any).onBeforeCompile;
  m.onBeforeCompile = (sh: any, rr: any) => {
    prima?.call(m, sh, rr);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPP; varying float vTesta; attribute float aTesta;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPP = position; vTesta = aTesta;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPP; varying float vTesta;\n' + RUMORE)
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (vTesta < 0.4 && h31(floor(vPP * 70.0)) < 0.45) discard;');
  };
  m.customProgramCacheKey = () => 'contorno-morbido';
  guscio.material = m;
}

function segnaTesta(g: THREE.BufferGeometry, diTesta: Set<number>) {
  const gi = g.attributes.skinIndex, gw = g.attributes.skinWeight;
  const at = new Float32Array(gi.count);
  for (let v = 0; v < gi.count; v++) for (let c = 0; c < 4; c++) if (diTesta.has(gi.getComponent(v, c))) at[v] += gw.getComponent(v, c);
  g.setAttribute('aTesta', new THREE.BufferAttribute(at, 1));
}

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
  if (!pelo) return;
  const pelle = m.gruppo.getObjectByName('pelle') as THREE.SkinnedMesh;
  const guscio = m.gruppo.getObjectByName('contornoPelle') as THREE.SkinnedMesh;
  const tipo = TIPO[s] ?? 'pelo';
  let o: THREE.Object3D | null = m.testa;
  while (o && !pelle.skeleton.bones.includes(o as THREE.Bone)) o = o.parent;
  const testa = o ? pelle.skeleton.bones.indexOf(o as THREE.Bone) : -1;
  // quanto ogni punto della pelle appartiene alla testa (testa, palpebre, orecchie, muso: tutte le ossa sotto la testa)
  const diTesta = new Set<number>();
  if (o) o.traverse((x) => { const k = pelle.skeleton.bones.indexOf(x as THREE.Bone); if (k >= 0) diTesta.add(k); });
  segnaTesta(pelle.geometry, diTesta);
  if (tipo === 'pelo' || tipo === 'aculei') {
    const aculei = tipo === 'aculei';
    const n = aculei ? 7 : 10;
    for (let k = 0; k < n; k++) {
      const st = new THREE.SkinnedMesh(pelle.geometry, strato(pelle.material as THREE.Material, k, n, aculei ? 0.075 : 0.028, aculei ? 34 : 150, aculei, testa));
      st.bind(pelle.skeleton, pelle.bindMatrix);
      st.raycast = () => {};
      pelle.parent!.add(st);
    }
    if (!aculei && guscio) bordoMorbido(guscio, diTesta);
  } else if (tipo === 'piume') pelle.material = piume(pelle.material as THREE.Material, testa);
  else pelle.material = velluto(pelle.material as THREE.Material);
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
  uT.value = t;
  EFFETTI.tempo = t;
  uSole.value.copy(sole.position).normalize().transformDirection(cam.matrixWorldInverse);
  r.render(sc, cam);
}
cam.updateMatrixWorld();
disegna(uT.value);
(window as any).disegna = disegna;
(window as any).pronto = true;
