// Tutta la natura del villaggio nuovo: alberi, pini, cespugli, fiori, funghi, sassi, tronchi.
// Le chiome sono ciuffi di foglie dipinte che guardano sempre chi osserva, con la luce calcolata sulla
// forma tonda della chioma. Ogni pianta resta una cosa a sé (si tocca, si taglia, cade), ma quelle uguali
// si disegnano tutte insieme (vedi Istanze).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { GRANA, materiale, U } from './luce';
import { STAGIONE } from './stile';

let seme = 7;
const caso = () => ((seme = (seme * 16807) % 2147483647) / 2147483647);
const tra = (a: number, b: number) => a + (b - a) * caso();

// ---------- foglie dipinte ----------

/** 4 disegni in un foglio: foglie larghe, aghi, foglioline, fiori. */
function disegnaFoglie() {
  const c = document.createElement('canvas'); c.width = c.height = 1024;
  const x = c.getContext('2d')!;
  const foglia = (L: number, W: number, chiaro: number) => {
    x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(W, -L * 0.45, 0, -L); x.quadraticCurveTo(-W, -L * 0.45, 0, 0);
    const g = x.createLinearGradient(-W * 0.6, 0, W * 0.6, 0), a = Math.round(chiaro * 255), b = Math.round(chiaro * 205);
    g.addColorStop(0, `rgb(${a},${a},${a})`); g.addColorStop(0.5, `rgb(${b},${b},${b})`); g.addColorStop(1, `rgb(${a},${a},${a})`);
    x.fillStyle = g; x.fill();
  };
  const mazzo = (ox: number, oy: number, n: number, L: number, W: number, apri: number) => {
    x.save(); x.beginPath(); x.rect(ox, oy, 512, 512); x.clip();
    for (let i = 0; i < n; i++) { // dietro scure, davanti chiare
      const k = i / n, a = caso() * 6.283, r = Math.sqrt(caso()) * (1 - k * 0.45) * apri;
      x.save(); x.translate(ox + 256 + Math.cos(a) * r, oy + 256 + Math.sin(a) * r); x.rotate(a + Math.PI / 2 + tra(-0.7, 0.7)); foglia(L * tra(0.75, 1.1), W * tra(0.8, 1.1), 0.62 + 0.38 * k); x.restore();
    }
    x.restore();
  };
  mazzo(0, 0, 62, 96, 38, 150);
  // rametto di aghi che pende: spine che si aprono verso il basso
  for (let k = 0; k < 9; k++) {
    const a0 = (k - 4) * 0.24, L = 400 - Math.abs(k - 4) * 34;
    for (let i = 0; i < 46; i++) for (const s of [-1, 1]) {
      const t = i / 46;
      x.save(); x.translate(768 + Math.sin(a0) * L * t, 40 + Math.cos(a0) * L * t); x.rotate(Math.PI - a0 + s * 0.75); foglia(56 * (1.1 - t * 0.5), 8, 0.55 + 0.45 * t); x.restore();
    }
  }
  mazzo(0, 512, 90, 62, 22, 185);
  for (let i = 0; i < 26; i++) { // fiori a 5 petali
    const a = caso() * 6.283, r = Math.sqrt(caso()) * 190, k = 0.75 + 0.25 * (i / 26);
    x.save(); x.translate(768 + Math.cos(a) * r, 768 + Math.sin(a) * r); x.rotate(caso() * 6);
    for (let p = 0; p < 5; p++) { x.rotate(1.2566); x.fillStyle = `rgb(${255 * k},${255 * k},${255 * k})`; x.beginPath(); x.ellipse(0, -20, 15, 20, 0, 0, 7); x.fill(); }
    x.fillStyle = '#fff'; x.beginPath(); x.arc(0, 0, 9, 0, 7); x.fill(); x.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
const FOGLIA = { larga: 0, aghi: 1, piccola: 2, fiori: 3 };

/** Una chioma: tanti ciuffi (4 vertici l'uno, tutti nel centro: si aprono verso chi guarda nello shader). */
class Chioma {
  p: number[] = []; n: number[] = []; c: number[] = []; uv: number[] = []; a: number[] = []; i: number[] = [];
  ciuffo(p: THREE.Vector3, n: THREE.Vector3, col: THREE.Color, lato: number, disegno: number, vento: number) {
    const an = disegno === FOGLIA.aghi ? (caso() - 0.5) * 1.2 : caso() * 6.283, co = Math.cos(an), si = Math.sin(an), b = this.p.length / 3;
    for (const [x, y] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]) {
      this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.c.push(col.r, col.g, col.b);
      this.uv.push((x + 0.5) * 0.5 + (disegno % 2) * 0.5, (y + 0.5) * 0.5 + (disegno < 2 ? 0.5 : 0));
      this.a.push((x * co - y * si) * lato, (x * si + y * co) * lato, vento);
    }
    this.i.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  palla(cx: number, cy: number, cz: number, rx: number, ry: number, rz: number, quanti: number, lato: number, scuro: string, chiaro: string, disegno: number, vento: number, centro?: THREE.Vector3) {
    const a = new THREE.Color(scuro), b = new THREE.Color(chiaro), col = new THREE.Color(), v = new THREE.Vector3(), w = new THREE.Vector3(), q = new THREE.Vector3();
    for (let i = 0; i < quanti; i++) {
      const y = 1 - 2 * ((i + 0.5) / quanti), r = Math.sqrt(1 - y * y), f = i * 2.39996 + caso() * 0.5, g = 0.82 + 0.2 * caso();
      if (y < -0.75) continue;
      w.set(Math.cos(f) * r, y, Math.sin(f) * r); v.set(cx + w.x * rx * g, cy + w.y * ry * g, cz + w.z * rz * g);
      if (centro) w.lerp(q.copy(v).sub(centro).normalize(), 0.35).normalize();
      col.copy(a).lerp(b, THREE.MathUtils.clamp(0.5 + 0.5 * w.y + tra(-0.2, 0.2), 0, 1)).multiplyScalar(0.9 + 0.2 * caso());
      this.ciuffo(v, w, col, lato * tra(0.8, 1.2), disegno, vento);
    }
  }
  geometria() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('aC', new THREE.Float32BufferAttribute(this.a, 3)); g.setIndex(this.i);
    g.computeBoundingSphere(); g.boundingSphere!.radius += 0.4;
    return g;
  }
}

let _foglie: { mat: THREE.Material; ombra: THREE.Material } | null = null;
/** Il materiale di tutte le foglie, e quello della loro ombra. */
function foglie() {
  if (_foglie) return _foglie;
  const mappa = disegnaFoglie();
  const attr = 'attribute vec3 aC; varying vec2 vF; varying float vTono;';
  const apri = /* glsl */ `
    { float sc = length(modelMatrix[0].xyz);
      #ifdef USE_INSTANCING
        sc *= length(instanceMatrix[0].xyz);
      #endif
      float an = sin(uT * 1.3 + position.x * 2. + position.z) * .12 * aC.z; mvPosition.xy += mat2(cos(an), sin(an), -sin(an), cos(an)) * aC.xy * sc; }`;
  const m = materiale({
    lati: THREE.DoubleSide, coloriVertice: true, morbido: 0.45, passa: 0.45, normaleFissa: true, copertura: true, terra: false, testaV: attr,
    prima: 'vF = uv;',
    dopo: /* glsl */ `
      { vec4 piede = modelMatrix * vec4(0., 0., 0., 1.);
        #ifdef USE_INSTANCING
          piede = modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.);
        #endif
        vTono = h21(floor(piede.xz * 3.)); }
      mondo.xyz += scosta(mondo.xyz, mondo.y, .2) + vento(mondo.xyz, .05 * aC.z);`,
    progetta: apri, uniformi: { uFoglie: { value: mappa } }, testaF: 'uniform sampler2D uFoglie; varying vec2 vF; varying float vTono;',
    grana: /* glsl */ `
      vec4 f = texture2D(uFoglie, vF); c *= mix(.55, 1.12, f.r * f.r);
      c *= mix(vec3(.86, .95, .92), vec3(1.14, 1.03, .9), vTono);
      { vec3 nm = inverseTransformDirection(normalize(vNormal), viewMatrix); float brina = clamp(uStagione - 1., 0., 1.) * .42;
        c = mix(c, vec3(.80, .86, .95) * (.75 + .3 * f.r), max(uNeve * .92, brina) * smoothstep(.25, .85, nm.y + (vF.y - .5) * .1)); }
      diffuseColor.a = clamp((f.a - .5) / max(fwidth(f.a), .0001) + .5, 0., 1.);`,
  });
  // il punto che riceve l'ombra va un poco fuori dalla chioma, se no ogni ciuffo si scurisce da solo
  const prima = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => { prima.call(m, sh, r); sh.vertexShader = sh.vertexShader.replace('vec4 worldPosition = mondo;', 'vec4 worldPosition = mondo; worldPosition.xyz += normalize(mat3(modelMatrix) * normal) * length(aC.xy) * .75;'); };
  const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
  d.onBeforeCompile = (sh) => {
    sh.uniforms.uFoglie = { value: mappa }; sh.uniforms.uT = U.uT;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT; varying vec2 vBuco; ' + attr)
      .replace('#include <project_vertex>', `vF = uv; vTono = 0.;
        vec4 mvPosition = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          mvPosition = instanceMatrix * mvPosition;
        #endif
        vec4 ceppo = vec4(0., 0., 0., 1.);
        #ifdef USE_INSTANCING
          ceppo = instanceMatrix * ceppo;
        #endif
        mvPosition = modelViewMatrix * mvPosition; ${apri} vBuco = mvPosition.xy - (modelViewMatrix * ceppo).xy + vec2(sin(uT * .9), cos(uT * .7)) * .03; gl_Position = projectionMatrix * mvPosition;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uFoglie; varying vec2 vF; varying vec2 vBuco;')
      // tra le foglie passa qualche raggio: macchie tonde di sole nell'ombra, uguali per tutta la chioma
      .replace('#include <map_fragment>', `if (texture2D(uFoglie, vF).a < .5) discard;
        { vec2 b = vBuco * 1.35, i = floor(b); vec3 q = fract(vec3(i.xyx) * .1031); q += dot(q, q.yzx + 33.33); float r = fract((q.x + q.y) * q.z), s = fract((q.x + q.z) * q.y);
          if (r > .2 && length(b - i - .5 - (vec2(s, fract(r * 7.)) - .5) * .5) < .12 + .24 * s) discard; }`);
  };
  return (_foglie = { mat: m, ombra: d });
}

// ---------- legno, sassi, fiori ----------

let _legno: THREE.Material | null = null;
const legno = () => (_legno ??= materiale({
  coloriVertice: true, forzaRilievo: 0.05, terra: false, neve: 0.8, grana: /* glsl */ `
    { vec3 q = vLocale; float v = rum3(vec3(q.x * 13., q.y * 2.6, q.z * 13.)) * .65 + rum3(vec3(q.x * 32., q.y * 6., q.z * 32.)) * .35; rilievo = v;
      if (c.r > .6) { float righe = smoothstep(.62, .72, rum3(vec3(q.x * 7., q.y * 17., q.z * 7.))); c = mix(c * (.9 + .15 * v), vec3(.1, .085, .08), righe * .85); }
      else { c *= .6 + .75 * v; c = mix(c, vec3(.17, .25, .06), smoothstep(.5, .75, rum3(vMondo * 2.5)) * .45); } }` }));
let _pietra: THREE.Material | null = null;
const pietra = () => (_pietra ??= materiale({ coloriVertice: true, grana: GRANA.pietra, forzaRilievo: 0.02, terra: false, neve: 0.95 }));
let _petali: THREE.Material | null = null;
/** Fiori e funghi: colori sui vertici, un po' di luce che passa, il vento li muove in alto. */
const petali = () => (_petali ??= materiale({
  coloriVertice: true, lati: THREE.DoubleSide, morbido: 0.6, passa: 0.35, terra: false, neve: 0.35,
  dopo: /* glsl */ `{ vec4 rad_ = modelMatrix * vec4(0., 0., 0., 1.);
    #ifdef USE_INSTANCING
      rad_ = modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.);
    #endif
    mondo.xyz += scosta(mondo.xyz, mondo.y - rad_.y, .24) + vento(rad_.xyz + vec3(position.x, 0., position.z), 1.1 * position.y * position.y); }`,
}));
let _liscio: THREE.Material | null = null;
const liscio = () => (_liscio ??= materiale({ coloriVertice: true, morbido: 0.45, terra: false, neve: 0.5, grana: 'c *= .92 + .14 * rum3(vLocale * 40.);' }));

const colora = (g: THREE.BufferGeometry, c: string, c2 = c) => {
  const a = new THREE.Color(c), b = new THREE.Color(c2), p = g.attributes.position, v = new Float32Array(p.count * 3);
  g.computeBoundingBox(); const y0 = g.boundingBox!.min.y, h = Math.max(1e-5, g.boundingBox!.max.y - y0);
  for (let i = 0; i < p.count; i++) { const t = (p.getY(i) - y0) / h; v[i * 3] = a.r + (b.r - a.r) * t; v[i * 3 + 1] = a.g + (b.g - a.g) * t; v[i * 3 + 2] = a.b + (b.b - a.b) * t; }
  g.setAttribute('color', new THREE.BufferAttribute(v, 3)); g.deleteAttribute('uv');
  return g;
};
const unisci = (l: THREE.BufferGeometry[]) => mergeGeometries(l.map((g) => (g.index ? g.toNonIndexed() : g)))!;

/** Un ramo: tubo che segue i punti e si assottiglia. */
function ramo(punti: number[][], raggi: number[], lati = 9, passi = 14) {
  const c = new THREE.CatmullRomCurve3(punti.map((p) => new THREE.Vector3(p[0], p[1], p[2]))), g = new THREE.TubeGeometry(c, passi, 1, lati), p = g.attributes.position, q = new THREE.Vector3();
  for (let i = 0; i <= passi; i++) {
    const t = i / passi, k = t * (raggi.length - 1), a = Math.min(Math.floor(k), raggi.length - 2), r = THREE.MathUtils.lerp(raggi[a], raggi[a + 1], k - a);
    c.getPointAt(t, q);
    for (let j = 0; j <= lati; j++) {
      const n = i * (lati + 1) + j, bozzo = r * (1 + (j % lati ? 0.1 * Math.sin(j * 2.1 + i * 0.7) : 0));
      p.setXYZ(n, q.x + (p.getX(n) - q.x) * bozzo, q.y + (p.getY(n) - q.y) * bozzo, q.z + (p.getZ(n) - q.z) * bozzo);
    }
  }
  g.computeVertexNormals();
  return g;
}

// ---------- pezzi che si disegnano insieme ----------

type Modello = { geo: THREE.BufferGeometry; mat: THREE.Material; ombra?: THREE.Material; proietta: boolean };
const MODELLI = new Map<string, Modello>();
/** Un pezzo di natura: da solo è una mesh qualunque; nel villaggio quelli con la stessa chiave si disegnano in un colpo. */
function pezzo(chiave: string, fai: () => Modello, lontana?: string): THREE.Mesh {
  let m = MODELLI.get(chiave);
  if (!m) { m = fai(); m.geo.boundingSphere ?? m.geo.computeBoundingSphere(); MODELLI.set(chiave, m); }
  const o = new THREE.Mesh(m.geo, m.mat);
  if (m.ombra) { o.customDepthMaterial = m.ombra; o.raycast = toccoTondo; }
  o.castShadow = m.proietta; o.receiveShadow = true;
  o.userData.istanza = chiave; o.userData.lontana = lontana; o.userData.senzaContorno = true; o.userData.ombraFatta = true;
  return o;
}
const _s = new THREE.Sphere(), _p = new THREE.Vector3();
/** Il dito tocca la chioma come se fosse una palla (le foglie sono solo disegnate). */
function toccoTondo(this: THREE.Mesh, r: THREE.Raycaster, out: THREE.Intersection[]) {
  _s.copy(this.geometry.boundingSphere!); _s.radius *= 0.72; _s.applyMatrix4(this.matrixWorld);
  if (r.ray.intersectSphere(_s, _p)) { const d = r.ray.origin.distanceTo(_p); if (d >= r.near && d <= r.far) out.push({ distance: d, point: _p.clone(), object: this }); }
}

const STRATO = 2; // lo stesso dei lotti: la telecamera non lo disegna, il dito sì
/** Disegna insieme tutti i pezzi uguali: guarda quali si vedono, sceglie la versione vicina o lontana. */
export class Istanze {
  gruppo = new THREE.Group();
  private pezzi: THREE.Mesh[] = [];
  private uni = new Map<string, THREE.InstancedMesh>();
  private conti = new Map<string, number>();
  private tronco = new THREE.Frustum();
  private m = new THREE.Matrix4();
  constructor() { this.gruppo.name = 'istanze'; this.gruppo.userData.ombraFatta = true; }

  /** Ogni tanto: quali pezzi ci sono adesso nel villaggio. */
  raccogli(scena: THREE.Scene) {
    this.pezzi = [];
    scena.traverse((o) => {
      if (!o.userData.istanza || o.userData.inLotto) return;
      if (!o.userData.istanziata) { o.userData.istanziata = true; o.updateWorldMatrix(true, false); o.layers.set(STRATO); }
      this.pezzi.push(o as THREE.Mesh);
    });
  }

  passo(scena: THREE.Scene, cam: THREE.PerspectiveCamera) {
    cam.updateMatrixWorld();
    this.tronco.setFromProjectionMatrix(this.m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    for (const k of this.conti.keys()) this.conti.set(k, 0);
    giro: for (const o of this.pezzi) {
      let p: THREE.Object3D | null = o;
      for (; p && p !== scena; p = p.parent) if (!p.visible) continue giro;
      if (!p) continue;
      _s.copy(o.geometry.boundingSphere!).applyMatrix4(o.matrixWorld);
      const vicino = _s.center.distanceTo(cam.position);
      _s.radius += o.castShadow ? 5 : 1.5; // chi è appena fuori può fare ombra dentro
      if (!this.tronco.intersectsSphere(_s)) continue;
      const k = o.userData.lontana && vicino > 17 ? (o.userData.lontana as string) : (o.userData.istanza as string);
      this.metti(k, o.matrixWorld);
    }
    for (const [k, u] of this.uni) { const n = this.conti.get(k) ?? 0; u.count = n; u.visible = n > 0; if (n) { u.instanceMatrix.clearUpdateRanges(); u.instanceMatrix.addUpdateRange(0, n * 16); u.instanceMatrix.needsUpdate = true; } }
  }

  private metti(k: string, m: THREE.Matrix4) {
    const n = this.conti.get(k) ?? 0;
    let u = this.uni.get(k);
    if (!u || n >= u.instanceMatrix.count) {
      const mod = MODELLI.get(k)!, nuovo = new THREE.InstancedMesh(mod.geo, mod.mat, Math.max(16, n * 2));
      if (u) { nuovo.instanceMatrix.array.set(u.instanceMatrix.array); this.gruppo.remove(u); u.dispose(); }
      if (mod.ombra) nuovo.customDepthMaterial = mod.ombra;
      nuovo.castShadow = mod.proietta; nuovo.receiveShadow = true; nuovo.frustumCulled = false; nuovo.raycast = () => {}; nuovo.userData.ombraFatta = true; nuovo.userData.lottoUnito = true;
      this.gruppo.add(nuovo); this.uni.set(k, (u = nuovo));
    }
    u.setMatrixAt(n, m);
    this.conti.set(k, n + 1);
  }
}

/** Registra anche la versione da lontano (meno ciuffi, più grandi) e ne dà la chiave. */
function conLontana(chiave: string, fai: (lontano: boolean) => Modello) {
  const l = chiave + ':l';
  if (!MODELLI.has(l)) { const m = fai(true); m.geo.boundingSphere ?? m.geo.computeBoundingSphere(); MODELLI.set(l, m); }
  return pezzo(chiave, () => fai(false), l);
}

// ---------- alberi ----------

type Tinte = [scuro: string, chiaro: string];
const VERDI: Tinte[] = [['#2c5a2a', '#7fab4c'], ['#27532c', '#6f9f4a'], ['#345f28', '#94b652'], ['#2a5a36', '#76a85a']];
const ORI: Tinte[] = [['#8a3a18', '#e08a34'], ['#7a4a16', '#e6b13c'], ['#74241a', '#cf5a30'], ['#5a5a20', '#bfae44']];
const BRUNI: Tinte[] = [['#4c3a22', '#9a7a4a'], ['#54361f', '#a5744a'], ['#45401f', '#8f8a4c'], ['#4f3626', '#94704e']];
const tinteOra = (i: number): Tinte => (STAGIONE.valore === 'autunno' ? ORI : STAGIONE.valore === 'inverno' ? BRUNI : VERDI)[((i % 4) + 4) % 4];

const PALLE: [number, number, number, number][] = [[0, 2.95, 0, 0.88], [-0.85, 2.35, 0.15, 0.7], [0.85, 2.45, 0.1, 0.72], [0.1, 2.35, 0.75, 0.68], [-0.1, 2.4, -0.7, 0.7], [-0.5, 2.95, 0.4, 0.58], [0.5, 3.1, -0.3, 0.6], [-0.45, 2.0, 0.62, 0.42], [0.62, 1.95, 0.55, 0.4]];
function quercia(k: string, t: number, s: number): THREE.Group {
  const g = new THREE.Group(), st = STAGIONE.valore, inv = st === 'inverno', L = (...r: THREE.BufferGeometry[]): Modello => ({ geo: unisci(r.map((x) => colora(x.scale(s, s, s), '#8a6446'))), mat: legno(), proietta: true });
  g.add(pezzo('tronco' + k, () => L(ramo([[0, -0.15, 0], [0.02, 0.5, 0], [-0.08, 1.1, 0.04], [0.05, 1.8, 0], [0.02, 2.6, 0]], [0.32, 0.21, 0.165, 0.13, 0.05], 11, 18),
    ...([[0.4, 0.42], [1.9, 0.36], [3.3, 0.42], [4.7, 0.4], [5.6, 0.32]] as const).map(([a, l]) => ramo([[0, 0.28, 0], [Math.cos(a) * 0.2, 0.1, Math.sin(a) * 0.2], [Math.cos(a) * l, -0.08, Math.sin(a) * l]], [0.12, 0.085, 0.02], 7, 7)))));
  g.add(pezzo('rami' + k, () => L(ramo([[-0.05, 1.2, 0], [-0.5, 1.7, 0.1], [-0.95, 2.1, 0.12]], [0.11, 0.075, 0.03], 7, 8), ramo([[0, 1.35, 0], [0.45, 1.75, 0.05], [0.85, 2.25, 0.15]], [0.1, 0.07, 0.03], 7, 8),
    ...(inv ? [ramo([[0, 1.9, 0], [0.1, 2.5, 0.3], [0.3, 3.1, 0.6]], [0.07, 0.045, 0.012], 5, 6), ramo([[0, 2.0, 0], [-0.3, 2.6, -0.2], [-0.4, 3.3, -0.4]], [0.07, 0.045, 0.012], 5, 6), ramo([[0, 2.3, 0], [0.1, 2.9, -0.1], [0.1, 3.6, 0]], [0.06, 0.04, 0.012], 5, 6), ramo([[0.3, 1.65, 0], [0.7, 2.3, -0.4], [0.9, 2.9, -0.6]], [0.06, 0.035, 0.012], 5, 6)] : []))));
  g.add(conLontana('chioma' + k + t + st, (lontano) => {
    seme = 101 + t * 37;
    const ch = new Chioma(), ce = new THREE.Vector3(0, 2.45 * s, 0), [a, b] = tinteOra(t), fitta = (lontano ? 0.42 : 1) * (inv ? 0.5 : st === 'autunno' ? 0.85 : 1), grande = Math.min(1.45, 1 / Math.sqrt(lontano ? 0.42 : 1)) * (inv ? 0.82 : 1);
    for (const [x, y, z, r] of PALLE) ch.palla(x * s, y * s, z * s, r * s, r * 0.84 * s, r * s, Math.round(105 * r * fitta), 0.62 * s * Math.pow(r, 0.4) * grande, a, b, FOGLIA.larga, 1, ce);
    return { geo: ch.geometria(), mat: foglie().mat, ombra: foglie().ombra, proietta: true };
  }));
  return g;
}
function betulla(t: number, s: number): THREE.Group {
  const g = new THREE.Group(), st = STAGIONE.valore, inv = st === 'inverno', piega = t % 2 ? 0.35 : -0.3, k = 'betulla' + (t % 2);
  g.add(pezzo('tronco' + k, () => ({ geo: unisci([colora(ramo([[0, -0.1, 0], [piega * 0.2, 1, 0], [piega * 0.6, 2.2, 0.03], [piega, 3.6, 0]].map((p) => p.map((v) => v * s)), [0.15, 0.1, 0.075, 0.02].map((v) => v * s), 9, 18), '#e9e2d2')]), mat: legno(), proietta: true })));
  g.add(conLontana(k + st, (lontano) => {
    seme = 311 + t;
    const ch = new Chioma(), ce = new THREE.Vector3(piega * 0.7 * s, 2.7 * s, 0), [a, b]: Tinte = st === 'autunno' ? ['#a8741c', '#f0c84a'] : inv ? ['#7a6a34', '#c4ac62'] : ['#4f7a2c', '#c6cf5c'];
    const f = (lontano ? 0.45 : 1) * (inv ? 0.4 : 1);
    for (const [x, y, z, r] of [[0.7, 3.55, 0, 0.5], [0.3, 3.0, 0.2, 0.55], [1.0, 2.9, -0.1, 0.5], [0.5, 2.4, 0.3, 0.52], [0.7, 2.3, -0.35, 0.46]]) ch.palla((x * piega + (x - 0.6) * 0.7) * s, y * s, z * s, r * s, r * 1.15 * s, r * s, Math.round(95 * r * f), 0.46 * s * (lontano ? 1.4 : 1), a, b, FOGLIA.piccola, 1.5, ce);
    return { geo: ch.geometria(), mat: foglie().mat, ombra: foglie().ombra, proietta: true };
  }));
  return g;
}

/** Un albero della radura: quasi sempre una quercia, ogni tanto una betulla. */
export function alberoNuovo(scala: number, tinta: number): THREE.Group {
  const t = Math.abs(tinta), g = t % 6 === 4 ? betulla(t, 0.8) : quercia('q', t % 4, 0.8);
  g.scale.setScalar(scala);
  return g;
}
export function castagnoNuovo(): THREE.Group {
  const g = quercia('c', 0, 1.2);
  // i ricci spinosi tra le foglie
  g.add(pezzo('ricci', () => {
    const l: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 16; i++) {
      const a = i * 2.4, r = 1.62 + (i % 3) * 0.1, y = 2.3 + (i % 5) * 0.32, cx = Math.cos(a) * r * (y > 3.3 ? 0.72 : 1), cz = Math.sin(a) * r * (y > 3.3 ? 0.72 : 1);
      l.push(colora(new THREE.IcosahedronGeometry(0.075, 1).toNonIndexed().translate(cx, y, cz), '#8a9a34', '#c6cf58'));
      for (let j = 0; j < 22; j++) { const v = new THREE.Vector3().setFromSphericalCoords(1, Math.acos(1 - 2 * ((j + 0.5) / 22)), j * 2.4); l.push(colora(new THREE.ConeGeometry(0.008, 0.07, 3).translate(0, 0.1, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v)).translate(cx, y, cz), '#a8b244', '#dfe08a')); }
    }
    return { geo: unisci(l), mat: liscio(), proietta: false };
  }));
  return g;
}

export function pinoNuovo(scala: number): THREE.Group {
  const g = new THREE.Group(), s = 0.78;
  g.add(pezzo('troncopino', () => ({ geo: unisci([colora(ramo([[0, -0.1, 0], [0, 1.2 * s, 0], [0, 3.3 * s, 0]], [0.18 * s, 0.12 * s, 0.02 * s], 8, 6), '#6d4c38')]), mat: legno(), proietta: true })));
  g.add(conLontana('pino', (lontano) => {
    seme = 919;
    const ch = new Chioma(), a = new THREE.Color('#1d4636'), b = new THREE.Color('#6b9a5c'), c = new THREE.Color(), v = new THREE.Vector3(), w = new THREE.Vector3(), n = lontano ? 7 : 9;
    for (let j = 0; j < n; j++) {
      const t = j / (n - 1), r = (1.02 - t * 0.92) * s, k = Math.max(4, Math.round((lontano ? 13 : 34) * (1.08 - t)));
      for (let i = 0; i < k * 2; i++) {
        const f = i * 2.39996 + j, d = r * (i % 2 ? 1 : 0.6) * tra(0.72, 1.12);
        v.set(Math.cos(f) * d, (0.62 + t * 2.85) * s - d * 0.3 + (i % 2 ? 0 : 0.12 * s), Math.sin(f) * d); w.set(Math.cos(f), 0.75, Math.sin(f)).normalize();
        c.copy(a).lerp(b, (i % 2 ? 0.55 : 0.15) + 0.3 * t + tra(-0.12, 0.12));
        ch.ciuffo(v, w, c, (lontano ? 0.64 : 0.42) * s * (1.05 - t * 0.45), FOGLIA.aghi, 0.5);
      }
    }
    return { geo: ch.geometria(), mat: foglie().mat, ombra: foglie().ombra, proietta: true };
  }));
  g.scale.setScalar(scala);
  return g;
}

export function cespuglioNuovo(scala: number, tinta: number): THREE.Group {
  const g = new THREE.Group(), st = STAGIONE.valore, tipo = Math.abs(tinta) % 3, k = 'cespuglio' + tipo + st;
  g.add(conLontana(k, (lontano) => {
    seme = 517 + tipo;
    const ch = new Chioma(), ce = new THREE.Vector3(0, 0, 0), f = lontano ? 0.45 : 1, [a, b]: Tinte = st === 'autunno' ? ORI[tipo] : st === 'inverno' ? ['#2c4a30', '#6f8a4e'] : ['#2c5a2c', '#7fa845'];
    for (const [x, y, z, r] of [[0, 0.3, 0, 0.42], [-0.35, 0.22, 0.1, 0.32], [0.36, 0.24, 0.05, 0.33], [0.05, 0.2, 0.3, 0.3]]) ch.palla(x, y, z, r, r * 0.85, r, Math.round(120 * r * f), 0.3 * (lontano ? 1.4 : 1), a, b, FOGLIA.piccola, 0.7, ce);
    const fiori = tipo === 2 && st === '' ? ['#e58fb0', '#f6c9d8'] : null;
    if (fiori) for (const [x, y, z, r] of [[0, 0.33, 0, 0.45], [-0.35, 0.25, 0.12, 0.34], [0.36, 0.26, 0.08, 0.35]]) ch.palla(x, y, z, r, r * 0.85, r, 16, 0.24, fiori[0], fiori[1], FOGLIA.fiori, 0.7, ce);
    return { geo: ch.geometria(), mat: foglie().mat, ombra: foglie().ombra, proietta: true };
  }));
  if (tipo !== 2 || st) g.add(pezzo('bacche' + tipo, () => {
    seme = 77 + tipo; const l: THREE.BufferGeometry[] = [], c = tipo ? ['#3a4a9a', '#6f86d8'] : ['#a81f2c', '#ea5a4c'];
    for (let i = 0; i < 26; i++) { const a = i * 2.4, y = 0.24 + caso() * 0.34, r = (0.62 - (y - 0.24) * 0.55) * tra(0.85, 1); l.push(colora(new THREE.SphereGeometry(tra(0.022, 0.032), 6, 5).translate(Math.cos(a) * r, y, Math.sin(a) * r * 0.85 + 0.06), c[0], c[1])); }
    return { geo: unisci(l), mat: liscio(), proietta: false };
  }));
  g.scale.setScalar(scala);
  return g;
}

// ---------- piccole cose ----------

/** Un mazzetto di fiori dello stesso colore: margherite, papaveri, campanelle, spighe, secondo il colore. */
export function fioreNuovo(colore: string, uno = false): THREE.Group {
  const g = new THREE.Group();
  g.add(pezzo('fiore' + colore + uno, () => {
    seme = 11 + parseInt(colore.slice(1, 5), 16);
    const l: THREE.BufferGeometry[] = [], c = new THREE.Color(colore), scuro = '#' + c.clone().offsetHSL(-0.02, 0.05, -0.12).getHexString(), chiaro = '#' + c.clone().offsetHSL(0.02, 0, 0.07).getHexString();
    const tipo = c.b > c.g && c.b > 0.5 && c.r < 0.6 ? 2 : c.r > 0.9 && c.g > 0.9 ? 0 : (parseInt(colore.slice(1, 3), 16) + parseInt(colore.slice(3, 5), 16)) % 2 ? 1 : 3;
    const quanti = uno ? 1 : tipo === 2 ? 6 : 5;
    for (let q = 0; q < quanti; q++) {
      const a = q * 2.4 + 0.5, d = q ? 0.07 + 0.05 * Math.sqrt(q) : 0, h = (tipo === 2 ? 0.3 : 0.24) * tra(0.8, 1.15), ox = Math.cos(a) * d, oz = Math.sin(a) * d, parti: THREE.BufferGeometry[] = [], P = (x: THREE.BufferGeometry, c1: string, c2 = c1) => parti.push(colora(x, c1, c2).toNonIndexed());
      P(new THREE.CylinderGeometry(0.005, 0.007, h, 4, 1).translate(0, h / 2, 0), '#3f6f2a', '#6d9a3c');
      for (const s of [-1, 1]) P(new THREE.SphereGeometry(0.036, 6, 4).scale(0.45, 0.16, 1).translate(0, 0, 0.034).rotateX(-0.7).rotateY(s * 1.5).translate(0, h * 0.22, 0), '#4d7f2f', '#79a645');
      if (tipo === 2) for (let i = 0; i < 18; i++) { const t = i / 18; P(new THREE.SphereGeometry(0.02 * (1.15 - t * 0.75), 5, 4).translate(Math.cos(i * 2.4) * 0.016 * (1.2 - t), h * 0.5 + t * 0.17, Math.sin(i * 2.4) * 0.016 * (1.2 - t)), i % 3 ? scuro : chiaro); }
      else {
        const [np, lp, al] = tipo === 0 ? [11, 0.044, 0.25] : tipo === 1 ? [5, 0.056, 0.75] : [7, 0.044, 0.5];
        for (let i = 0; i < np; i++) P(new THREE.SphereGeometry(1, 5, 3).scale(lp * (np > 8 ? 0.28 : 0.52), 0.004, lp * 0.55).translate(0, 0, lp * 0.6).rotateX(-al).rotateY((i / np) * 6.283).rotateX(0.3).translate(0, h, 0), scuro, chiaro);
        P(new THREE.SphereGeometry(0.016, 6, 5).scale(1, 0.7, 1).translate(0, h + 0.007, 0.005), tipo === 1 ? '#5a3a2a' : '#e2a020', tipo === 1 ? '#8a5a3a' : '#f6c94a');
      }
      for (const x of parti) l.push(x.rotateZ(-Math.cos(a) * d * 1.6).rotateX(Math.sin(a) * d * 1.6).translate(ox, 0, oz));
    }
    return { geo: mergeGeometries(l)!, mat: petali(), proietta: false };
  }));
  return g;
}

/** Erba alta con qualche spiga. */
export function ciuffoNuovo(scala: number): THREE.Group {
  const g = new THREE.Group(), st = STAGIONE.valore;
  g.add(pezzo('ciuffo' + st, () => {
    seme = 47; const l: THREE.BufferGeometry[] = [], [a, b] = st ? ['#5f6a2a', '#c4ac5a'] : ['#3c6a24', '#9abb52'];
    for (let i = 0; i < 16; i++) {
      const f = i * 2.4, h = tra(0.26, 0.5), q = tra(0.06, 0.16), r = 0.03 + 0.05 * caso(), p: number[] = [], N = 4;
      for (let j = 0; j < N; j++) for (const [t, s] of [[j / N, -1], [j / N, 1], [(j + 1) / N, -1], [(j + 1) / N, -1], [j / N, 1], [(j + 1) / N, 1]]) p.push(s * 0.011 * (1 - t * t), h * t, r + q * t * t);
      const x = new THREE.BufferGeometry(); x.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); x.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, n) => (n % 3 === 1 ? 0.9 : n % 3 === 2 ? 0.45 : 0)), 3));
      l.push(colora(x.rotateY(f), a, b));
      if (i % 5 === 0) for (let k = 0; k < 7; k++) l.push(colora(new THREE.SphereGeometry(0.012, 5, 4).scale(1, 1.7, 1).translate(0, h + 0.02 * k - 0.04, r + q * (0.9 + k * 0.03)).rotateY(f).toNonIndexed(), '#b89a55', '#e0c884'));
    }
    return { geo: mergeGeometries(l)!, mat: petali(), proietta: false };
  }));
  g.scale.setScalar(scala);
  return g;
}

let contaFunghi = 0;
export function fungoNuovo(scala: number, tipo = contaFunghi++ % 3): THREE.Group {
  const g = new THREE.Group();
  g.add(pezzo('fungo' + tipo, () => {
    seme = 61 + tipo; const l: THREE.BufferGeometry[] = [];
    const [c1, c2, gambo] = [['#a8261c', '#e0503a', '#f3e8d2'], ['#7a4a26', '#b57a48', '#ecdcc0'], ['#d08a34', '#f0bc62', '#f0dfba']][tipo];
    for (const [x, z, s] of [[0, 0, 1], [0.13, 0.06, 0.62], [-0.09, 0.11, 0.45]]) {
      const M = (q: THREE.BufferGeometry, a: string, b = a) => l.push(colora(q, a, b).scale(s, s, s).rotateZ(x * 1.4).translate(x, 0, z));
      M(new THREE.LatheGeometry([[0.055, -0.02], [0.058, 0.02], [0.04, 0.09], [0.035, 0.17], [0, 0.18]].map(([r, y]) => new THREE.Vector2(r, y)), 12), '#d8c8a8', gambo);
      const cap = tipo === 2 ? [[0, 0.17], [0.07, 0.165], [0.13, 0.2], [0.135, 0.215], [0.09, 0.225], [0.03, 0.21], [0, 0.205]] : [[0, 0.155], [0.08, 0.145], [0.135, 0.15], [0.145, 0.165], [0.125, 0.21], [0.08, 0.25], [0.035, 0.268], [0, 0.272]];
      M(new THREE.LatheGeometry(cap.map(([r, y]) => new THREE.Vector2(r, y)), 18), c1, c2);
      if (tipo === 0) for (let i = 0; i < 9; i++) { const a = i * 2.4, k = i / 9, r = 0.12 * Math.sqrt(k), y = 0.274 - 0.095 * k * k - 0.02 * k; M(new THREE.SphereGeometry(0.013 + 0.005 * caso(), 6, 5).scale(1, 0.5, 1).translate(Math.cos(a) * r, y, Math.sin(a) * r), '#fff6e6'); }
    }
    return { geo: unisci(l), mat: liscio(), proietta: true };
  }));
  g.scale.setScalar(scala);
  return g;
}

/** Un sasso tondeggiante e irregolare, di raggio 1. */
function formaSasso(k: number) {
  const g = new THREE.IcosahedronGeometry(1, 3), p = g.attributes.position, v = new THREE.Vector3(), n = new THREE.Vector3();
  const h = (x: number) => { const s = Math.sin(x * 127.1 + k * 31.7) * 43758.5453; return s - Math.floor(s); };
  const facce = Array.from({ length: 9 }, (_, i) => ({ n: new THREE.Vector3(h(i) - 0.5, h(i + 20) - 0.4, h(i + 40) - 0.5).normalize(), d: 0.72 + h(i + 60) * 0.2 }));
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); for (const f of facce) { const d = v.dot(f.n) - f.d; if (d > 0) v.addScaledVector(f.n, -d * 0.85); } p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals();
  for (let i = 0; i < p.count; i++) { n.fromBufferAttribute(g.attributes.normal, i).lerp(v.fromBufferAttribute(p, i).normalize(), 0.45).normalize(); g.attributes.normal.setXYZ(i, n.x, n.y, n.z); }
  return colora(g, ['#8f897c', '#8a8680', '#9a8e78'][k % 3], ['#c2b8a4', '#b8b5ae', '#cbbd9f'][k % 3]);
}
export function sassoNuovo(scala: number): THREE.Mesh {
  const k = Math.round(scala * 20) % 3;
  const s = pezzo('sasso' + k, () => ({ geo: formaSasso(k).scale(0.42, 0.42, 0.42), mat: pietra(), proietta: true }));
  s.scale.set(scala * 1.2, scala * 0.85, scala); s.position.y = 0.13 * scala; s.rotation.y = scala * 3;
  return s;
}

export function troncoNuovo(): THREE.Group {
  const g = new THREE.Group();
  g.add(pezzo('troncocaduto', () => {
    const l = [colora(ramo([[-0.82, 0.21, 0], [-0.3, 0.23, 0.02], [0.3, 0.22, -0.02], [0.82, 0.2, 0]], [0.23, 0.25, 0.22, 0.21], 14, 14), '#7d5a3e')];
    l.push(colora(ramo([[0.25, 0.36, 0.05], [0.36, 0.52, 0.12], [0.4, 0.62, 0.16]], [0.07, 0.05, 0.035], 7, 4), '#7d5a3e'));
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) l.push(colora(new THREE.CylinderGeometry(0.205 - i * 0.05, 0.205 - i * 0.05, 0.012, 18).rotateZ(Math.PI / 2).translate(s * (0.815 + i * 0.004), 0.205, 0), i % 2 ? '#8a6340' : '#8f6e48'));
    return { geo: unisci(l), mat: legno(), proietta: true };
  }));
  g.add(pezzo('muschio' + STAGIONE.valore, () => {
    seme = 23; const ch = new Chioma(), v = new THREE.Vector3(), n = new THREE.Vector3(), a = new THREE.Color('#3f6a24'), b = new THREE.Color('#8fb04a'), c = new THREE.Color();
    for (let i = 0; i < 70; i++) { const an = tra(-0.9, 0.7), x = tra(-0.65, 0.5) * (i % 3 ? 1 : 0.6); n.set(0, Math.cos(an), Math.sin(an)); v.set(x, 0.22 + Math.cos(an) * 0.235, Math.sin(an) * 0.235); ch.ciuffo(v, n, c.copy(a).lerp(b, caso()), 0.13, FOGLIA.piccola, 0.1); }
    return { geo: ch.geometria(), mat: foglie().mat, ombra: foglie().ombra, proietta: false };
  }));
  const f = fungoNuovo(0.55, 2); f.position.set(-0.45, 0.2, 0.2); g.add(f);
  return g;
}

/** Rampicante su un muro, siepi, ghirlande: ciuffi di foglie lungo punti dati (posizione, normale), per case e addobbi. */
export function fogliame(punti: { p: THREE.Vector3; n: THREE.Vector3 }[], lato: number, tinte: Tinte, disegno: 'larga' | 'aghi' | 'piccola' | 'fiori' = 'piccola', vento = 0.5): THREE.Mesh {
  const ch = new Chioma(), a = new THREE.Color(tinte[0]), b = new THREE.Color(tinte[1]), c = new THREE.Color();
  seme = 33 + punti.length;
  for (const { p, n } of punti) ch.ciuffo(p, n, c.copy(a).lerp(b, THREE.MathUtils.clamp(0.45 + 0.3 * n.y + tra(-0.3, 0.3), 0, 1)), lato * tra(0.8, 1.2), FOGLIA[disegno], vento);
  const o = new THREE.Mesh(ch.geometria(), foglie().mat);
  o.customDepthMaterial = foglie().ombra; o.castShadow = o.receiveShadow = true; o.raycast = () => {};
  o.userData.senzaContorno = true; o.userData.ombraFatta = true; o.userData.nonLotto = true;
  return o;
}
