// Il terreno: forma, sentiero, conca del laghetto, erba vera (ciuffi) e fiori.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { GRANA, PRATO, U, materiale } from '../src/scena/nuovo/luce';

let seme = 11;
export const caso = () => ((seme = (seme * 16807) % 2147483647) / 2147483647);
export const tra = (a: number, b: number) => a + (b - a) * caso();
const liscio = THREE.MathUtils.smoothstep;

const hh = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export function rumore(x: number, y: number) {
  const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g);
  return (hh(i, j) * (1 - f) + hh(i + 1, j) * f) * (1 - g) + (hh(i, j + 1) * (1 - f) + hh(i + 1, j + 1) * f) * g;
}

export const LAGO = { x: 2.75, z: 1.55, acqua: -0.13 };
export const CASA = { x: -2.05, z: -2.1, giro: 0.3 };
/** distanza dalla riva: negativa dentro l'acqua */
export function riva(x: number, z: number) {
  const dx = x - LAGO.x, dz = (z - LAGO.z) * 1.12, a = Math.atan2(dz, dx);
  return Math.hypot(dx, dz) - (1.85 + 0.24 * Math.sin(2 * a + 0.6) + 0.15 * Math.sin(3 * a + 2) + 0.05 * Math.sin(7 * a));
}
export function altezza(x: number, z: number) {
  const r = Math.hypot(x, z);
  const piano = Math.min(1, Math.max(0, (Math.hypot(x - CASA.x - 0.4, z - CASA.z) - 2.4) / 2.5));
  let h = ((rumore(x * 0.28 + 9, z * 0.28) - 0.5) * 0.42 + (rumore(x * 0.9, z * 0.9 + 4) - 0.5) * 0.08) * piano;
  h += liscio(r, 10, 34) * (2.2 + 4 * rumore(x * 0.07 + 3, z * 0.07 + 8)) * (z > 4 ? Math.max(0, 1 - (z - 4) / 8) : 1);
  const d = riva(x, z);
  h = h * liscio(d, 0, 1.6) - 0.02 * (1 - liscio(d, 0.2, 1.2)) - 0.8 * liscio(-d, -0.32, 1.1);
  return h;
}

const via = new THREE.CatmullRomCurve3([[-1.95, -0.6], [-1.75, 0.5], [-0.75, 1.75], [-0.15, 3.1], [-0.35, 4.9], [-1.3, 7], [-1.2, 11]].map(([x, z]) => new THREE.Vector3(x, 0, z)));
export const SENTIERO = via;
const puntiVia = via.getSpacedPoints(160);
const ramoLago = new THREE.CatmullRomCurve3([[-0.55, 2.0], [0.2, 1.75], [0.95, 1.85]].map(([x, z]) => new THREE.Vector3(x, 0, z))).getSpacedPoints(24);
export function distVia(x: number, z: number) {
  let d = 99; for (const p of puntiVia) d = Math.min(d, Math.hypot(p.x - x, p.z - z));
  for (const p of ramoLago) d = Math.min(d, Math.hypot(p.x - x, p.z - z) + 0.12);
  return d;
}

/** cose appoggiate a terra che scuriscono il prato attorno: x, z, raggio, forza */
export const APPOGGI: [number, number, number, number][] = [];
const N = 512, LATO = 40;
const dati = new Uint8Array(N * N * 4);
export function leggiVia(x: number, z: number) {
  const i = Math.floor((x / LATO + 0.5) * N), j = Math.floor((z / LATO + 0.5) * N);
  return i < 0 || j < 0 || i >= N || j >= N ? 0 : dati[(j * N + i) * 4] / 255;
}
/** R = sentiero, G = riva bagnata, B = ombra d'appoggio */
export function creaMaschera() {
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = ((i + 0.5) / N - 0.5) * LATO, z = ((j + 0.5) / N - 0.5) * LATO, k = (j * N + i) * 4;
    const sm = (rumore(x * 2.3, z * 2.3) - 0.5) * 0.28 + (rumore(x * 6, z * 6) - 0.5) * 0.12;
    dati[k] = 255 * (1 - liscio(distVia(x, z) + sm, 0.3, 0.52));
    dati[k + 1] = 255 * (1 - liscio(riva(x, z) + sm * 0.6, 0.1, 0.38));
    let ao = 1; for (const [ax, az, r, f] of APPOGGI) ao *= 1 - f * (1 - liscio(Math.hypot(x - ax, z - az), r * 0.35, r));
    dati[k + 2] = 255 * ao; dati[k + 3] = 255;
  }
  const t = new THREE.DataTexture(dati, N, N); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  U.uMaschera.value = t;
}

export function creaTerreno() {
  const n = 190, pos: number[] = [], idx: number[] = [];
  const f = (k: number) => { const u = (k / n) * 2 - 1; return Math.sign(u) * (Math.abs(u) * 9 + Math.pow(Math.abs(u), 4) * 51); };
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = f(i), z = f(j); pos.push(x, altezza(x, z), z); }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; idx.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, materiale({
    morbido: 0.25, terra: false, forzaRilievo: 0.02, testaF: PRATO,
    grana: /* glsl */ `
      vec2 p = vMondo.xz; vec4 mk = abs(p.x) < 19.5 && abs(p.y) < 19.5 ? maschera(p) : vec4(0., 0., 1., 1.);
      float fine_ = rum2(p * 26.) * .6 + rum2(p * 60.) * .4;
      c = colorePrato(p) * (.62 + .34 * fine_);
      // terra battuta del sentiero, con sassolini chiari
      vec3 terra = mix(vec3(.40, .27, .15), vec3(.60, .44, .27), fbm2(p * 2.2)) * (.8 + .35 * fine_);
      vec2 cel = floor(p * 11.); vec2 ce = fract(p * 11.) - .5 - (vec2(h21(cel), h21(cel + 9.)) - .5) * .5;
      float sasso = smoothstep(.26, .16, length(ce)) * step(.72, h21(cel + 4.));
      terra = mix(terra, vec3(.62, .56, .47) * (.8 + .3 * h21(cel)), sasso);
      c = mix(c, terra, mk.r);
      vec3 sabbia = mix(vec3(.50, .40, .24), vec3(.66, .55, .36), fbm2(p * 3.)) * (.85 + .25 * fine_);
      sabbia = mix(sabbia, sabbia * vec3(.5, .52, .5), smoothstep(-.02, -.2, vMondo.y));
      c = mix(c, sabbia, mk.g);
      c *= mix(vec3(.42, .45, .55), vec3(1.), mk.b);
      rilievo = fine_ * .5 + sasso * mk.r;`,
  }));
  m.receiveShadow = true;
  return m;
}

/** Erba: ciuffi di fili veri, colorati come il prato sotto, più chiari in punta. */
export function creaErba(quanti: number) {
  const pos: number[] = [], nor: number[] = [], alt: number[] = [], idx: number[] = [];
  for (let b = 0; b < 5; b++) {
    const a = b * 2.4, r = b ? 0.035 + 0.05 * Math.sqrt(b / 5) : 0, cx = Math.cos(a) * r, cz = Math.sin(a) * r, g = a + 0.8;
    const h = 0.6 + 0.4 * hh(b, 3), piega = 0.25 + 0.35 * hh(b, 7), w = 0.0145, dx = Math.cos(g) * w, dz = Math.sin(g) * w;
    const ox = Math.cos(a) * piega * 0.16, oz = Math.sin(a) * piega * 0.16, base = pos.length / 3;
    for (const [t, l] of [[0, 1], [0.5, 0.85], [1, 0]]) {
      const x = cx + ox * t * t, z = cz + oz * t * t, y = h * t * (1 - 0.12 * t);
      const lati = l ? [-1, 1] : [0];
      for (const s of lati) { pos.push(x + dx * l * s, y, z + dz * l * s); nor.push(Math.cos(a) * 0.3 * t + dx * s * 14, 1, Math.sin(a) * 0.3 * t + dz * s * 14); alt.push(t); }
    }
    idx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2, base + 2, base + 3, base + 4);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aAlt', new THREE.Float32BufferAttribute(alt, 1)); g.setIndex(idx);
  const mat = materiale({
    lati: THREE.DoubleSide, morbido: 0.35, passa: 0.25, normaleFissa: true, terra: false,
    testaV: PRATO + 'attribute float aAlt; varying float vAlt; varying vec3 vColP; varying float vAO;',
    dopo: /* glsl */ `
      vec3 radice = (modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.)).xyz; vAlt = aAlt;
      vColP = colorePrato(radice.xz) * (.86 + .3 * h21(radice.xz * 7.)); vAO = maschera(radice.xz).b;
      mondo.xyz += vento(radice, .055 * aAlt * aAlt);
      for (int i = 0; i < 2; i++) { vec2 via_ = mondo.xz - uPassi[i].xy; float d = length(via_); float sp = smoothstep(uPassi[i].z, 0., d) * uPassi[i].w * aAlt; mondo.xz += normalize(via_ + .001) * sp * .14; mondo.y -= sp * .07; }`,
    testaF: 'varying float vAlt; varying vec3 vColP; varying float vAO;',
    grana: `c = vColP * mix(.6, 1.42, vAlt) + vec3(.03, .04, .01) * vAlt * vAlt; c *= mix(vec3(.42, .45, .55), vec3(1.), vAO);`,
  });
  const posti: THREE.Matrix4[] = []; const o = new THREE.Object3D();
  let giri = 0;
  while (posti.length < quanti && giri++ < quanti * 4) {
    // fitta vicino, più rada verso il fondo
    const r = Math.pow(caso(), 0.62) * 15, a = caso() * 6.2832, x = Math.cos(a) * r, z = Math.sin(a) * r + 0.6;
    const v = leggiVia(x, z), d = riva(x, z);
    if (v > 0.35 + caso() * 0.3 || d < 0.14 + caso() * 0.16) continue;
    const c = Math.cos(-CASA.giro), s = Math.sin(-CASA.giro), lx = c * (x - CASA.x) + s * (z - CASA.z), lz = -s * (x - CASA.x) + c * (z - CASA.z);
    if (lx > -1.35 && lx < 2.8 && Math.abs(lz) < 1.2) continue;
    const alto = 0.62 + 0.75 * rumore(x * 0.6 + 3, z * 0.6) * (1 - v) + (caso() < 0.04 ? 0.55 : 0), y = altezza(x, z), sc = (r > 9 ? 1.5 : 1);
    o.position.set(x, y - 0.01, z); o.rotation.set(tra(-0.12, 0.12), caso() * 6.28, tra(-0.12, 0.12)); o.scale.set(sc * 1.15, alto * 0.19 * (r > 9 ? 1.2 : 1), sc * 1.15); o.updateMatrix(); posti.push(o.matrix.clone());
  }
  const m = new THREE.InstancedMesh(g, mat, posti.length); posti.forEach((p, i) => m.setMatrixAt(i, p));
  m.receiveShadow = true; m.frustumCulled = false;
  return m;
}

const tinta = (g: THREE.BufferGeometry, c: string, c2 = c) => {
  const a = new THREE.Color(c), b = new THREE.Color(c2), p = g.attributes.position, v: number[] = []; g.computeBoundingBox(); const bb = g.boundingBox!;
  for (let i = 0; i < p.count; i++) { const t = (p.getY(i) - bb.min.y) / Math.max(1e-5, bb.max.y - bb.min.y); v.push(a.r + (b.r - a.r) * t, a.g + (b.g - a.g) * t, a.b + (b.b - a.b) * t); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(v, 3)); g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g;
};
function fiore(tipo: number) {
  const parti: THREE.BufferGeometry[] = [];
  const h = [0.2, 0.27, 0.3, 0.17][tipo];
  parti.push(tinta(new THREE.CylinderGeometry(0.004, 0.006, h, 4, 1).translate(0, h / 2, 0), '#3f6f2a', '#6d9a3c'));
  for (const s of [-1, 1]) parti.push(tinta(new THREE.SphereGeometry(0.03, 5, 4).scale(0.45, 0.18, 1).translate(0, 0, 0.03).rotateX(-0.7).rotateY(s * 1.5).translate(0, h * 0.25, 0), '#4d7f2f', '#79a645'));
  if (tipo === 2) { // lavanda / lupino: spiga
    for (let i = 0; i < 16; i++) { const t = i / 16; parti.push(tinta(new THREE.SphereGeometry(0.017 * (1.15 - t * 0.75), 5, 4).translate(Math.cos(i * 2.4) * 0.014 * (1.2 - t), h * 0.55 + t * 0.15, Math.sin(i * 2.4) * 0.014 * (1.2 - t)), i % 3 ? '#8b78cf' : '#b3a0e6')); }
  } else {
    const [c1, c2, np, lp, al] = tipo === 0 ? ['#f4efe0', '#fffdf5', 10, 0.034, 0.25] as const : tipo === 1 ? ['#c93a2b', '#ec6a4c', 5, 0.044, 0.75] as const : ['#e8a53a', '#ffd66b', 6, 0.026, 0.5] as const;
    for (let i = 0; i < np; i++) parti.push(tinta(new THREE.SphereGeometry(1, 5, 3).scale(lp * (np > 8 ? 0.28 : 0.56), 0.004, lp * 0.55).translate(0, 0, lp * 0.6).rotateX(-al).rotateY((i / np) * 6.283).rotateX(0.35).translate(0, h, 0), c1, c2));
    parti.push(tinta(new THREE.SphereGeometry(tipo === 1 ? 0.012 : 0.013, 6, 5).scale(1, 0.7, 1).translate(0, h + 0.006, 0.004), tipo === 1 ? '#3a2430' : '#e2a020', tipo === 1 ? '#3a2430' : '#f6c94a'));
  }
  return mergeGeometries(parti)!;
}
export function creaFiori() {
  const gr = new THREE.Group(), o = new THREE.Object3D();
  const mat = materiale({ coloriVertice: true, lati: THREE.DoubleSide, morbido: 0.6, passa: 0.35, terra: false, dopo: 'vec3 rad_ = (modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.)).xyz; mondo.xyz += vento(rad_, .11 * position.y * position.y * 12.);' });
  // macchie di fiori: centro, raggio, quanti, tipo
  const macchie: [number, number, number, number, number][] = [
    [-0.2, 0.3, 0.8, 26, 0], [-2.9, 1.6, 1.1, 34, 0], [1.0, 4.4, 1.0, 30, 0], [0.9, -0.6, 0.7, 16, 3], [-2.0, 3.2, 0.7, 16, 1], [1.3, 4.0, 0.7, 11, 1], [-3.6, 0.6, 0.7, 20, 2],
    [0.45, -0.5, 0.35, 14, 2], [4.6, -0.9, 0.9, 22, 2], [-1.35, 4.6, 0.8, 20, 3], [3.6, 4.4, 1.0, 24, 0], [5.4, 1.6, 0.9, 18, 3], [-4.8, 3.0, 1.4, 30, 0], [-3.0, 4.6, 0.9, 14, 1], [2.2, -1.9, 1.2, 24, 0], [6.4, -1.5, 1.4, 24, 0], [-6.2, -0.5, 1.4, 26, 3],
  ];
  const liste: THREE.Matrix4[][] = [[], [], [], []];
  for (const [cx, cz, r, n, t] of macchie) for (let i = 0; i < n; i++) {
    const a = caso() * 6.283, d = Math.sqrt(caso()) * r, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
    if (leggiVia(x, z) > 0.25 || riva(x, z) < 0.25) continue;
    o.position.set(x, altezza(x, z) - 0.01, z); o.rotation.set(tra(-0.15, 0.15), caso() * 6.28, tra(-0.15, 0.15)); o.scale.setScalar(tra(0.85, 1.35)); o.updateMatrix(); liste[t].push(o.matrix.clone());
  }
  liste.forEach((l, t) => { const m = new THREE.InstancedMesh(fiore(t), mat, l.length); l.forEach((p, i) => m.setMatrixAt(i, p)); m.receiveShadow = true; m.frustumCulled = false; gr.add(m); });
  return gr;
}

/** Sassi: piatti sul sentiero, tondi attorno all'acqua. */
export function creaSassi() {
  const base = new THREE.IcosahedronGeometry(1, 2), p = base.attributes.position;
  for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i); v.multiplyScalar(0.86 + 0.28 * rumore(v.x * 1.4 + 5 + v.z, v.y * 1.4 + 3)); p.setXYZ(i, v.x, v.y, v.z); }
  base.computeVertexNormals();
  // normali lisce anche se la forma non è indicizzata
  for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i).normalize(), n = new THREE.Vector3().fromBufferAttribute(base.attributes.normal, i); n.lerp(v, 0.75).normalize(); base.attributes.normal.setXYZ(i, n.x, n.y, n.z); }
  const l: [THREE.Matrix4, THREE.Color][] = [], o = new THREE.Object3D(), grigi = ['#a59c8c', '#8f8d86', '#b8ab94', '#99917f'];
  const metti = (x: number, y: number, z: number, sx: number, sy: number, sz: number) => { o.position.set(x, y, z); o.rotation.set(tra(-0.1, 0.1), caso() * 6.28, tra(-0.1, 0.1)); o.scale.set(sx, sy, sz); o.updateMatrix(); l.push([o.matrix.clone(), new THREE.Color(grigi[Math.floor(caso() * 4)])]); };
  for (let i = 0; i < 34; i++) { // riva
    const a = (i / 34) * 6.283 + tra(-0.06, 0.06); if (a > 2.75 && a < 3.6) continue; let r = 1.2; while (riva(LAGO.x + Math.cos(a) * r, LAGO.z + Math.sin(a) * r) < 0.06) r += 0.03;
    const s = tra(0.07, 0.19) * (caso() < 0.2 ? 1.5 : 1), x = LAGO.x + Math.cos(a) * r, z = LAGO.z + Math.sin(a) * r; metti(x, LAGO.acqua + s * 0.25, z, s * 1.2, s * 0.75, s);
    if (caso() < 0.5) metti(x + tra(-0.2, 0.2), LAGO.acqua + 0.02, z + tra(-0.2, 0.2), s * 0.5, s * 0.35, s * 0.45);
  }
  for (let t = 0.03; t < 0.72; t += 0.043) { const q = via.getPointAt(t), s = tra(0.13, 0.19), lat = tra(-0.12, 0.12); metti(q.x + lat, altezza(q.x, q.z) - 0.005, q.z, s * 1.25, 0.03, s); }
  for (const [x, z, s] of [[-4.3, 1.9, 0.34], [-4.0, 2.2, 0.18], [5.7, -0.6, 0.42], [6.1, -0.2, 0.22], [1.0, -3.4, 0.3]]) metti(x, altezza(x, z) + s * 0.25, z, s * 1.2, s * 0.8, s);
  const m = new THREE.InstancedMesh(base, materiale({ grana: GRANA.pietra, forzaRilievo: 0.02, terra: false }), l.length);
  l.forEach(([a, c], i) => { m.setMatrixAt(i, a); m.setColorAt(i, c); }); m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
  return m;
}
