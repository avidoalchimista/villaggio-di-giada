// Quello che fa di un uccello un uccello: becchi, penne delle ali ripiegate e coda a ventaglio.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { condiviso } from './luce';
import type { V } from './corpo';

const sm = THREE.MathUtils.smoothstep, lerp = THREE.MathUtils.lerp;
/** Una curva disegnata per punti: [t, valore]. */
const curva = (p: [number, number][]) => (t: number) => { for (let i = 1; i < p.length; i++) if (t <= p[i][0]) return lerp(p[i - 1][1], p[i][1], sm(t, p[i - 1][0], p[i][0])); return p[p.length - 1][1]; };
const tinge = (g: THREE.BufferGeometry, f: (i: number) => THREE.Color) => { const n = g.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) f(i).toArray(c, i * 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.deleteAttribute('uv'); return g; };
const un = (g: THREE.BufferGeometry[]) => { const m = new THREE.Mesh(mergeGeometries(g)!, condiviso({ coloriVertice: true, lati: THREE.DoubleSide, morbido: 0.45, terra: false })); m.castShadow = m.receiveShadow = true; return m; };

type Mezzo = { largo: [number, number][]; alto: [number, number][]; y: [number, number][] };
/** Mezzo becco: un tubo che cambia larghezza, spessore e altezza dalla base alla punta (z da z0 a z0 + l). */
function mezzo(z0: number, l: number, m: Mezzo, col: string, scuro: string) {
  const NT = 18, NA = 16, W = curva(m.largo), H = curva(m.alto), Y = curva(m.y), pos: number[] = [], idx: number[] = [], a = new THREE.Color(col), b = new THREE.Color(scuro), c: THREE.Color[] = [];
  for (let i = 0; i <= NT; i++) { const t = i / NT; for (let j = 0; j <= NA; j++) { const k = (j / NA) * Math.PI * 2; pos.push(Math.cos(k) * W(t), Y(t) + Math.sin(k) * H(t), z0 + l * t); c.push(a.clone().lerp(b, sm(t, 0.62, 1) * 0.55 + (1 - sm(t, 0, 0.18)) * 0.35)); } }
  for (let i = 0; i < NT; i++) for (let j = 0; j < NA; j++) { const p = i * (NA + 1) + j; idx.push(p, p + 1, p + NA + 1, p + 1, p + NA + 2, p + NA + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return tinge(g, (i) => c[i]);
}
const narice = (x: number, y: number, z: number, r: number) => [-1, 1].map((s) => tinge(new THREE.SphereGeometry(1, 8, 6).scale(r * 0.55, r * 0.6, r * 1.3).translate(s * x, y, z), () => new THREE.Color('#3a2a22')));

/** Becco corto e fine (pettirosso). */
export const beccoFine = (col = '#5b4a40') => un([
  mezzo(0.155, 0.115, { largo: [[0, 0.03], [0.4, 0.021], [1, 0.0015]], alto: [[0, 0.02], [0.4, 0.013], [1, 0.0015]], y: [[0, 0.116], [0.5, 0.114], [1, 0.1]] }, col, '#2f2521'),
  mezzo(0.155, 0.1, { largo: [[0, 0.026], [0.4, 0.017], [1, 0.0015]], alto: [[0, 0.014], [0.4, 0.009], [1, 0.0015]], y: [[0, 0.096], [0.5, 0.098], [1, 0.097]] }, '#8a7360', '#4a3a30')]);
/** Becco largo a spatola, con la gobbetta e le narici (papera). */
export const beccoSpatola = (col = '#f0982f') => un([
  mezzo(0.1, 0.205, { largo: [[0, 0.06], [0.35, 0.062], [0.74, 0.084], [0.93, 0.058], [1, 0.008]], alto: [[0, 0.056], [0.4, 0.034], [0.8, 0.018], [1, 0.004]], y: [[0, 0.112], [0.45, 0.092], [0.75, 0.084], [1, 0.088]] }, col, '#d5772a'),
  mezzo(0.1, 0.18, { largo: [[0, 0.054], [0.4, 0.054], [0.76, 0.071], [0.94, 0.045], [1, 0.006]], alto: [[0, 0.028], [0.5, 0.015], [1, 0.004]], y: [[0, 0.066], [0.5, 0.058], [0.8, 0.057], [1, 0.064]] }, '#db7f2c', '#c26a24'), ...narice(0.03, 0.125, 0.178, 0.0095)]);
/** Becco forte e un po' curvo (corvo). */
export const beccoForte = (col = '#5d5a66') => un([
  mezzo(0.13, 0.215, { largo: [[0, 0.05], [0.45, 0.034], [1, 0.002]], alto: [[0, 0.043], [0.5, 0.029], [1, 0.003]], y: [[0, 0.116], [0.5, 0.108], [1, 0.062]] }, col, '#33313b'),
  mezzo(0.13, 0.175, { largo: [[0, 0.043], [0.5, 0.026], [1, 0.002]], alto: [[0, 0.022], [0.5, 0.014], [1, 0.002]], y: [[0, 0.078], [0.5, 0.077], [1, 0.068]] }, '#4a4753', '#2b2932'), ...narice(0.036, 0.122, 0.17, 0.009)]);

/** Una penna: piatta, con la punta tonda, il gambo appena in rilievo e il bordo più chiaro. */
export function penna(l: number, w: number, base: THREE.Color, bordo: THREE.Color) {
  const NT = 9, NX = 6, pos: number[] = [], idx: number[] = [], c: THREE.Color[] = [];
  for (let i = 0; i <= NT; i++) { const t = i / NT, r = w * Math.sqrt(sm(t, -0.25, 0.4)) * Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, t - 0.62) / 0.38, 2))); for (let j = 0; j <= NX; j++) { const u = (j / NX) * 2 - 1; pos.push(u * r, -t * l, (1 - u * u) * w * 0.22 - t * t * l * 0.06); c.push(base.clone().multiplyScalar(0.72 + 0.28 * sm(t, 0, 0.45)).lerp(bordo, Math.max(sm(Math.abs(u), 0.62, 1), sm(t, 0.84, 1)) * 0.6)); } }
  for (let i = 0; i < NT; i++) for (let j = 0; j < NX; j++) { const p = i * (NX + 1) + j; idx.push(p, p + NX + 1, p + 1, p + 1, p + NX + 1, p + NX + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return tinge(g, (i) => c[i]);
}
const messa = (g: THREE.BufferGeometry, giu: THREE.Vector3, fuori: THREE.Vector3, p: THREE.Vector3) => { const y = giu.clone().normalize().negate(), z = fuori.clone().addScaledVector(y, -fuori.dot(y)).normalize(), x = new THREE.Vector3().crossVectors(y, z); return g.applyMatrix4(new THREE.Matrix4().makeBasis(x, y, z).setPosition(p)); };

/** Le penne lunghe dell'ala, dal gomito (a) alla punta (b), misurate dall'osso dell'avambraccio: chiuse a ventaglio lungo il fianco. */
export function penneAla(a: V, b: V, s: number, col: string, bordo: string, lunghe = 1, manica = false) {
  const A = new THREE.Vector3(), D = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = D.length(), d = D.clone().normalize(), fuori = new THREE.Vector3(-d.y * s, d.x * s, 0).normalize(), dietro = new THREE.Vector3(0, 0, -1), c = new THREE.Color(col), bo = new THREE.Color(bordo), g: THREE.BufferGeometry[] = [];
  for (const [fila, n, lu, wi] of [[0, 6, 0.2, 0.031], [1, 6, 0.125, 0.034], [2, 5, 0.1, 0.036]] as const) for (let i = 0; i < n; i++) {
    if (manica && fila) continue; // sotto una manica spuntano solo le penne lunghe
    const q = i / (n - 1), an = lerp(0.1, fila === 2 ? 0.75 : 0.95, q), giu = d.clone().multiplyScalar(Math.cos(an)).addScaledVector(dietro, Math.sin(an));
    const p = A.clone().addScaledVector(d, l * lerp([0.8, 0.5, 0.02][fila], [-0.05, -0.25, -0.62][fila], q)).addScaledVector(dietro, [0.012, -0.004, -0.02][fila] + q * 0.03).addScaledVector(fuori, 0.018 + q * 0.006 + fila * 0.012);
    g.push(messa(penna(lu * lunghe * lerp(1, 0.78, q), wi, c.clone().multiplyScalar([0.9, 1.05, 1.18][fila]), bo), giu, fuori, p));
  }
  return un(g);
}
/** La coda: penne a ventaglio che partono da `p` e vanno indietro (`su`: quanto si alza). */
export function penneCoda(p: V, n: number, l: number, w: number, apre: number, su: number, col: string, bordo: string) {
  const g: THREE.BufferGeometry[] = [], c = new THREE.Color(col), b = new THREE.Color(bordo), alto = new THREE.Vector3(0, Math.cos(su), Math.sin(su));
  for (let i = 0; i < n; i++) { const q = n > 1 ? (i / (n - 1)) * 2 - 1 : 0, giu = new THREE.Vector3(Math.sin(q * apre), Math.sin(su) * Math.cos(q * apre), -Math.cos(su) * Math.cos(q * apre)); g.push(messa(penna(l * (1 - q * q * 0.16), w, c.clone().multiplyScalar(1 - Math.abs(q) * 0.14), b), giu, alto, new THREE.Vector3(p[0] + q * w * 0.5, p[1] - Math.abs(q) * 0.012 + (1 - Math.abs(q)) * 0.004, p[2]))); }
  return un(g);
}
