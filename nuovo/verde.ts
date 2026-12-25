// Alberi, cespugli, rampicanti: chiome fatte di ciuffi di foglie dipinte che guardano sempre chi osserva,
// con la luce calcolata sulla forma tonda della chioma. Tutto il verde della scena è un disegno solo.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { materiale } from '../src/scena/nuovo/luce';
import { altezza, APPOGGI, caso, tra } from './terreno';

/** 4 disegni: foglie larghe, aghi, foglioline, fiori */
function disegnaFoglie() {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d')!;
  const foglia = (L: number, W: number, chiaro: number) => {
    x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(W, -L * 0.45, 0, -L); x.quadraticCurveTo(-W, -L * 0.45, 0, 0);
    const g = x.createLinearGradient(-W * 0.6, 0, W * 0.6, 0); const a = Math.round(chiaro * 255), b = Math.round(chiaro * 205); g.addColorStop(0, `rgb(${a},${a},${a})`); g.addColorStop(0.5, `rgb(${b},${b},${b})`); g.addColorStop(1, `rgb(${a},${a},${a})`); x.fillStyle = g; x.fill();
  };
  const ciuffo = (ox: number, oy: number, n: number, L: number, W: number, apri: number) => {
    x.save(); x.beginPath(); x.rect(ox, oy, 512, 512); x.clip();
    for (let i = 0; i < n; i++) { // dietro scure, davanti chiare
      const k = i / n, a = caso() * 6.283, r = Math.sqrt(caso()) * (1 - k * 0.45) * apri;
      x.save(); x.translate(ox + 256 + Math.cos(a) * r, oy + 256 + Math.sin(a) * r); x.rotate(a + Math.PI / 2 + tra(-0.7, 0.7)); foglia(L * tra(0.75, 1.1), W * tra(0.8, 1.1), 0.62 + 0.38 * k); x.restore();
    }
    x.restore();
  };
  ciuffo(0, 0, 62, 96, 38, 150);
  // rametto di aghi che pende: spine che si aprono verso il basso
  for (let k = 0; k < 9; k++) { const a0 = (k - 4) * 0.24, L = 400 - Math.abs(k - 4) * 34; for (let i = 0; i < 46; i++) { const t = i / 46, chi = 0.55 + 0.45 * t; for (const s of [-1, 1]) { x.save(); x.translate(768 + Math.sin(a0) * L * t, 40 + Math.cos(a0) * L * t); x.rotate(Math.PI - a0 + s * 0.75); foglia(56 * (1.1 - t * 0.5), 8, chi); x.restore(); } } }
  ciuffo(0, 512, 90, 62, 22, 185);
  for (let i = 0; i < 26; i++) { // fiori a 5 petali
    const a = caso() * 6.283, r = Math.sqrt(caso()) * 190, k = 0.75 + 0.25 * (i / 26); x.save(); x.translate(768 + Math.cos(a) * r, 768 + Math.sin(a) * r); x.rotate(caso() * 6);
    for (let p = 0; p < 5; p++) { x.rotate(1.2566); x.fillStyle = `rgb(${255 * k},${255 * k},${255 * k})`; x.beginPath(); x.ellipse(0, -20, 15, 20, 0, 0, 7); x.fill(); }
    x.fillStyle = '#fff'; x.beginPath(); x.arc(0, 0, 9, 0, 7); x.fill(); x.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

const D = { c: [] as number[], n: [] as number[], t: [] as number[], v: [] as number[] };
export const FOGLIA = { larga: 0, aghi: 1, piccola: 2, fiori: 3 };
export function ciuffo(p: THREE.Vector3, n: THREE.Vector3, col: THREE.Color, lato: number, disegno: number, vento: number) {
  D.c.push(p.x, p.y, p.z, lato); D.n.push(n.x, n.y, n.z, caso() * 6.283); D.t.push(col.r, col.g, col.b, disegno); D.v.push(vento);
}
const COL = new THREE.Color(), V = new THREE.Vector3(), W = new THREE.Vector3();
/** Una palla di foglie; `centro` = centro di tutta la chioma, per la luce */
export function palla(cx: number, cy: number, cz: number, rx: number, ry: number, rz: number, quanti: number, lato: number, scuro: string, chiaro: string, disegno: number, vento: number, centro?: THREE.Vector3) {
  const a = new THREE.Color(scuro), b = new THREE.Color(chiaro);
  for (let i = 0; i < quanti; i++) {
    const y = 1 - 2 * ((i + 0.5) / quanti), r = Math.sqrt(1 - y * y), f = i * 2.39996 + caso() * 0.5, g = 0.82 + 0.2 * caso();
    V.set(Math.cos(f) * r, y, Math.sin(f) * r); if (y < -0.75) continue;
    W.copy(V); V.set(cx + V.x * rx * g, cy + V.y * ry * g, cz + V.z * rz * g);
    if (centro) W.lerp(new THREE.Vector3().copy(V).sub(centro).normalize(), 0.35).normalize();
    const luce = THREE.MathUtils.clamp(0.5 + 0.5 * W.y + tra(-0.2, 0.2), 0, 1);
    COL.copy(a).lerp(b, luce); COL.multiplyScalar(0.9 + 0.2 * caso());
    ciuffo(V, W, COL, lato * tra(0.8, 1.2), disegno, vento);
  }
}

export function creaVerde() {
  const q = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('normal', q.attributes.normal); g.setAttribute('uv', q.attributes.uv);
  g.setAttribute('iC', new THREE.InstancedBufferAttribute(new Float32Array(D.c), 4)); g.setAttribute('iN', new THREE.InstancedBufferAttribute(new Float32Array(D.n), 4)); g.setAttribute('iT', new THREE.InstancedBufferAttribute(new Float32Array(D.t), 4)); g.setAttribute('iV', new THREE.InstancedBufferAttribute(new Float32Array(D.v), 1));
  g.instanceCount = D.v.length;
  const mappa = disegnaFoglie();
  const attr = 'attribute vec4 iC; attribute vec4 iN; attribute vec4 iT; attribute float iV; varying vec3 vCol; varying vec2 vF;';
  const gira = `
    { float an = (iT.w == 1. ? (iN.w - 3.14) * .2 : iN.w) + sin(uT * 1.3 + iC.x * 2. + iC.z) * .12 * iV; mat2 R = mat2(cos(an), sin(an), -sin(an), cos(an));
      mvPosition.xy += R * position.xy * iC.w; }`;
  const uvs = 'vCol = iT.rgb; vF = uv * .5 + vec2(mod(iT.w, 2.) * .5, iT.w < 1.5 ? .5 : 0.);';
  const m = new THREE.Mesh(g, materiale({
    lati: THREE.DoubleSide, morbido: 0.45, passa: 0.45, normaleFissa: true, copertura: true, terra: false, testaV: attr,
    normale: 'vec3 objectNormal = iN.xyz;', prima: `transformed = iC.xyz; ${uvs}`,
    dopo: 'vNormal = normalize(mat3(viewMatrix) * iN.xyz); mondo.xyz += vento(iC.xyz, .05 * iV);',
    progetta: gira, uniformi: { uFoglie: { value: mappa } }, testaF: 'uniform sampler2D uFoglie; varying vec3 vCol; varying vec2 vF;',
    grana: 'vec4 f = texture2D(uFoglie, vF); c = vCol * mix(.55, 1.12, f.r * f.r); diffuseColor.a = clamp((f.a - .5) / max(fwidth(f.a), .0001) + .5, 0., 1.);',
  }));
  // il punto che riceve l'ombra va un poco fuori dalla chioma, se no ogni ciuffo si scurisce da solo
  const prima = m.material.onBeforeCompile;
  m.material.onBeforeCompile = (sh, r) => { prima.call(m.material, sh, r); sh.vertexShader = sh.vertexShader.replace('vec4 worldPosition = mondo;', 'vec4 worldPosition = mondo; worldPosition.xyz += iN.xyz * iC.w * .55;'); };
  const dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
  dm.onBeforeCompile = (sh) => {
    sh.uniforms.uFoglie = { value: mappa }; sh.uniforms.uT = { value: 0 };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;' + attr).replace('#include <begin_vertex>', `vec3 transformed = iC.xyz; ${uvs}`)
      .replace('#include <project_vertex>', `vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.0); ${gira} gl_Position = projectionMatrix * mvPosition;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uFoglie; varying vec2 vF;').replace('#include <map_fragment>', 'if (texture2D(uFoglie, vF).a < .5) discard;');
  };
  m.customDepthMaterial = dm; m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
  return m;
}

/** Un ramo: tubo che segue i punti e si assottiglia */
export function ramo(punti: number[][], raggi: number[], lati = 9, passi = 14) {
  const c = new THREE.CatmullRomCurve3(punti.map((p) => new THREE.Vector3(p[0], p[1], p[2]))), g = new THREE.TubeGeometry(c, passi, 1, lati), p = g.attributes.position, q = new THREE.Vector3();
  for (let i = 0; i <= passi; i++) {
    const t = i / passi, k = t * (raggi.length - 1), a = Math.min(Math.floor(k), raggi.length - 2), r = THREE.MathUtils.lerp(raggi[a], raggi[a + 1], k - a); c.getPointAt(t, q);
    for (let j = 0; j <= lati; j++) { const n = i * (lati + 1) + j, bozzo = 1 + 0.1 * Math.sin(j * 2.1 + i * 0.7) * (j === lati ? 0 : 1) * (j === 0 ? 0 : 1); p.setXYZ(n, q.x + (p.getX(n) - q.x) * r * bozzo, q.y + (p.getY(n) - q.y) * r * bozzo, q.z + (p.getZ(n) - q.z) * r * bozzo); }
  }
  g.computeVertexNormals(); return g;
}
const colora = (g: THREE.BufferGeometry, c: string) => { const k = new THREE.Color(c), v = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < v.length; i += 3) { v[i] = k.r; v[i + 1] = k.g; v[i + 2] = k.b; } g.setAttribute('color', new THREE.BufferAttribute(v, 3)); return g; };

const legni: THREE.BufferGeometry[] = [];
export function quercia(x: number, z: number, s: number, giro: number, scuro = '#2c5a2a', chiaro = '#7fab4c', fitta = 1) {
  const y = altezza(x, z), P = (a: number, b: number, c: number) => { const k = Math.cos(giro), j = Math.sin(giro); return [x + (a * k + c * j) * s, y + b * s, z + (c * k - a * j) * s]; };
  const L = (g: THREE.BufferGeometry) => legni.push(colora(g, '#8a6446'));
  L(ramo([P(0, -0.1, 0), P(0.02, 0.5, 0), P(-0.08, 1.1, 0.04), P(0.05, 1.8, 0), P(0.02, 2.6, 0)], [0.34 * s, 0.2 * s, 0.165 * s, 0.13 * s, 0.05 * s], 11, 18));
  for (const [a, l] of [[0.4, 0.5], [1.9, 0.42], [3.3, 0.5], [4.7, 0.46], [5.6, 0.36]]) L(ramo([P(0, 0.28, 0), P(Math.cos(a) * 0.2, 0.1, Math.sin(a) * 0.2), P(Math.cos(a) * l, -0.06, Math.sin(a) * l)], [0.12 * s, 0.085 * s, 0.02 * s], 7, 7));
  L(ramo([P(-0.05, 1.2, 0), P(-0.5, 1.7, 0.1), P(-0.95, 2.1, 0.12)], [0.11 * s, 0.075 * s, 0.03 * s], 7, 8));
  L(ramo([P(0, 1.35, 0), P(0.45, 1.75, 0.05), P(0.85, 2.25, 0.15)], [0.1 * s, 0.07 * s, 0.03 * s], 7, 8));
  const ce = new THREE.Vector3(...(P(0, 2.45, 0) as [number, number, number]));
  for (const [a, b, c, r] of [[0, 2.95, 0, 0.88], [-0.85, 2.35, 0.15, 0.7], [0.85, 2.45, 0.1, 0.72], [0.1, 2.35, 0.75, 0.68], [-0.1, 2.4, -0.7, 0.7], [-0.5, 2.95, 0.4, 0.58], [0.5, 3.1, -0.3, 0.6], [-0.45, 2.0, 0.62, 0.42], [0.62, 1.95, 0.55, 0.4]]) {
    const p = P(a, b, c); palla(p[0], p[1], p[2], r * s, r * 0.84 * s, r * s, Math.round(105 * r * fitta * Math.max(1, s * 0.9)), 0.62 * s * Math.pow(r, 0.4) / Math.sqrt(fitta), scuro, chiaro, FOGLIA.larga, 1, ce);
  }
  APPOGGI.push([x, z, 1.0 * s, 0.6]);
}
export function betulla(x: number, z: number, s: number, piega: number) {
  const y = altezza(x, z), P = (a: number, b: number, c: number): [number, number, number] => [x + a * s, y + b * s, z + c * s];
  legni.push(colora(ramo([P(0, -0.1, 0), P(piega * 0.2, 1, 0), P(piega * 0.6, 2.2, 0.03), P(piega, 3.6, 0)], [0.13 * s, 0.085 * s, 0.065 * s, 0.02 * s], 9, 18), '#e9e2d2'));
  const ce = new THREE.Vector3(...P(piega * 0.7, 2.7, 0));
  for (const [a, b, c, r] of [[0.7, 3.55, 0, 0.5], [0.3, 3.0, 0.2, 0.55], [1.0, 2.9, -0.1, 0.5], [0.5, 2.4, 0.3, 0.52], [0.7, 2.3, -0.35, 0.46]]) { const p = P(a * piega + (a - 0.6) * 0.7, b, c); palla(...p, r * s, r * 1.15 * s, r * s, Math.round(85 * r), 0.44 * s, '#4f7a2c', '#c6cf5c', FOGLIA.piccola, 1.5, ce); }
  APPOGGI.push([x, z, 0.6 * s, 0.5]);
}
export function pino(x: number, z: number, s: number, lontano = false) {
  const y = altezza(x, z), n = lontano ? 6 : 9; legni.push(colora(ramo([[x, y - 0.1, z], [x, y + 1.2 * s, z], [x, y + 3.3 * s, z]], [0.15 * s, 0.1 * s, 0.02 * s], 7, 6), '#6d4c38'));
  const a = new THREE.Color('#1d4636'), b = new THREE.Color('#6b9a5c');
  for (let j = 0; j < n; j++) { const t = j / (n - 1), r = (1.02 - t * 0.92) * s, k = Math.max(4, Math.round((lontano ? 9 : 34) * (1.08 - t)));
    for (let i = 0; i < k * 2; i++) { const f = i * 2.39996 + j, d = r * (i % 2 ? 1 : 0.6) * tra(0.72, 1.12), py = y + (0.62 + t * 2.85) * s - d * 0.3 + (i % 2 ? 0 : 0.12 * s); V.set(x + Math.cos(f) * d, py, z + Math.sin(f) * d); W.set(Math.cos(f), 0.75, Math.sin(f)).normalize(); COL.copy(a).lerp(b, (i % 2 ? 0.55 : 0.15) + 0.3 * t + tra(-0.12, 0.12)); ciuffo(V, W, COL, (lontano ? 0.78 : 0.42) * s * (1.05 - t * 0.45), FOGLIA.aghi, 0.5); } }
  APPOGGI.push([x, z, 0.9 * s, 0.55]);
}
export function cespuglio(x: number, z: number, s: number, fiori?: string) {
  const y = altezza(x, z), ce = new THREE.Vector3(x, y, z);
  for (const [a, b, c, r] of [[0, 0.3, 0, 0.42], [-0.35, 0.22, 0.1, 0.32], [0.36, 0.24, 0.05, 0.33], [0.05, 0.2, 0.3, 0.3]]) palla(x + a * s, y + b * s, z + c * s, r * s, r * 0.85 * s, r * s, Math.round(120 * r), 0.3 * s, '#2c5a2c', '#7fa845', FOGLIA.piccola, 0.7, ce);
  if (fiori) for (const [a, b, c, r] of [[0, 0.33, 0, 0.45], [-0.35, 0.25, 0.12, 0.34], [0.36, 0.26, 0.08, 0.35]]) palla(x + a * s, y + b * s, z + c * s, r * s, r * 0.85 * s, r * s, 16, 0.24 * s, fiori, fiori, FOGLIA.fiori, 0.7, ce);
  APPOGGI.push([x, z, 0.75 * s, 0.6]);
}
export function creaLegni() {
  const m = new THREE.Mesh(mergeGeometries(legni.map((g) => { g.deleteAttribute('uv'); return g; }))!, materiale({ coloriVertice: true, forzaRilievo: 0.05, terra: false, grana: `
    { float an = atan(vNormal.x, vNormal.z); float v = rum3(vec3(vMondo.x * 13., vMondo.y * 2.6, vMondo.z * 13.)) * .65 + rum3(vec3(vMondo.x * 32., vMondo.y * 6., vMondo.z * 32.)) * .35; rilievo = v;
      if (c.r > .6) { float righe = smoothstep(.62, .72, rum3(vec3(vMondo.x * 7., vMondo.y * 17., vMondo.z * 7.))); c = mix(c * (.9 + .15 * v), vec3(.1, .085, .08), righe * .85); }
      else { c *= .6 + .75 * v; c = mix(c, vec3(.17, .25, .06), smoothstep(.5, .75, rum3(vMondo * 2.5)) * .45); } }` }));
  m.castShadow = m.receiveShadow = true; m.frustumCulled = false; return m;
}
