// Dal disegno alla forma: palle, tubi e coni fusi insieme in una pelle sola e liscia, con le ossa già legate.
import * as THREE from 'three';
type V = [number, number, number];
export type Pezzo = { osso: number; a: V; b?: V; ra: number; rb?: number; /** semiassi, per le palle schiacciate */ r?: V; k?: number; /** schiaccia in z attorno ad a.z */ piatto?: number; meno?: boolean; tipo?: string };

export function distanza(q: Pezzo, x: number, y: number, z: number) {
  if (q.r) { const dx = x - q.a[0], dy = y - q.a[1], dz = z - q.a[2], [a, b, c] = q.r; const k0 = Math.hypot(dx / a, dy / b, dz / c), k1 = Math.hypot(dx / (a * a), dy / (b * b), dz / (c * c)); return k1 < 1e-9 ? -Math.min(a, b, c) : (k0 * (k0 - 1)) / k1; }
  const p = q.piatto ?? 1, zz = q.a[2] + (z - q.a[2]) / p;
  const b = q.b ?? q.a, bx = b[0] - q.a[0], by = b[1] - q.a[1], bz = b[2] - q.a[2], ax = x - q.a[0], ay = y - q.a[1], az = zz - q.a[2], l = bx * bx + by * by + bz * bz;
  const t = l ? Math.min(1, Math.max(0, (ax * bx + ay * by + az * bz) / l)) : 0;
  return (Math.hypot(ax - bx * t, ay - by * t, az - bz * t) - (q.ra + ((q.rb ?? q.ra) - q.ra) * t)) * Math.min(1, p * 1.15);
}
export function campo(pezzi: Pezzo[]) {
  const pieni = pezzi.filter((p) => !p.meno), vuoti = pezzi.filter((p) => p.meno);
  return (x: number, y: number, z: number) => {
    let d = 9; for (const p of pieni) { const e = distanza(p, x, y, z), k = p.k ?? 0.035, h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.min(d, e) - h * h * k * 0.25; }
    for (const p of vuoti) { const e = -distanza(p, x, y, z), k = p.k ?? 0.012, h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.max(d, e) + h * h * k * 0.25; }
    return d;
  };
}
export const maxMorbido = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k * 0.25; };
type F = (x: number, y: number, z: number) => number;
export function pendenza(f: F, x: number, y: number, z: number, e = 0.0025): V {
  const a = f(x + e, y - e, z - e), b = f(x - e, y - e, z + e), c = f(x - e, y + e, z - e), d = f(x + e, y + e, z + e); const n: V = [a - b - c + d, -a - b + c + d, -a + b - c + d], l = Math.hypot(...n) || 1; return [n[0] / l, n[1] / l, n[2] / l];
}
/** Rete liscia (surface nets) con i punti riportati esattamente sulla forma */
export function pelle(f: F, min: V, max: V, cella: number) {
  const n = [0, 1, 2].map((i) => Math.ceil((max[i] - min[i]) / cella) + 1), [nx, ny, nz] = n, v = new Float32Array(nx * ny * nz), I = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  // a cubetti: dove la superficie è lontana basta un assaggio solo
  const B = 5, raggio = B * cella * 0.87 * 1.5 + 0.02;
  for (let k0 = 0; k0 < nz; k0 += B) for (let j0 = 0; j0 < ny; j0 += B) for (let i0 = 0; i0 < nx; i0 += B) {
    const m = (B - 1) / 2, d = f(min[0] + (i0 + m) * cella, min[1] + (j0 + m) * cella, min[2] + (k0 + m) * cella), lontano = Math.abs(d) > raggio;
    for (let k = k0; k < Math.min(nz, k0 + B); k++) for (let j = j0; j < Math.min(ny, j0 + B); j++) for (let i = i0; i < Math.min(nx, i0 + B); i++) v[I(i, j, k)] = lontano ? d : f(min[0] + i * cella, min[1] + j * cella, min[2] + k * cella);
  }
  const dove = new Int32Array(nx * ny * nz).fill(-1), pos: number[] = [], idx: number[] = [], nor: number[] = [];
  const spig = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], c = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0; for (let q = 0; q < 8; q++) { c[q] = v[I(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2))]; if (c[q] < 0) m |= 1 << q; } if (!m || m === 255) continue;
    let x = 0, y = 0, z = 0, s = 0; for (const [a, b] of spig) { if (c[a] < 0 === c[b] < 0) continue; const t = c[a] / (c[a] - c[b]); x += (a & 1) + ((b & 1) - (a & 1)) * t; y += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; s++; }
    x = min[0] + (i + x / s) * cella; y = min[1] + (j + y / s) * cella; z = min[2] + (k + z / s) * cella;
    for (let g = 0; g < 3; g++) { const d = f(x, y, z), p = pendenza(f, x, y, z), l = Math.max(-cella * 0.5, Math.min(cella * 0.5, d)); x -= p[0] * l; y -= p[1] * l; z -= p[2] * l; }
    dove[I(i, j, k)] = pos.length / 3; pos.push(x, y, z); nor.push(...pendenza(f, x, y, z, 0.005));
  }
  const quad = (a: number, b: number, c2: number, d: number, g: boolean) => { if (a < 0 || b < 0 || c2 < 0 || d < 0) return; g ? idx.push(a, b, c2, a, c2, d) : idx.push(a, c2, b, a, d, c2); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const q = v[I(i, j, k)] < 0;
    if (q !== v[I(i + 1, j, k)] < 0) quad(dove[I(i, j - 1, k - 1)], dove[I(i, j, k - 1)], dove[I(i, j, k)], dove[I(i, j - 1, k)], q);
    if (q !== v[I(i, j + 1, k)] < 0) quad(dove[I(i - 1, j, k - 1)], dove[I(i - 1, j, k)], dove[I(i, j, k)], dove[I(i, j, k - 1)], q);
    if (q !== v[I(i, j, k + 1)] < 0) quad(dove[I(i - 1, j - 1, k)], dove[I(i, j - 1, k)], dove[I(i, j, k)], dove[I(i - 1, j, k)], q);
  }
  return { pos, nor, idx };
}
/** A quali ossa appartiene un punto: le più vicine, sfumate */
export function pesi(pezzi: Pezzo[], x: number, y: number, z: number, morbido = 0.022) {
  const per = new Map<number, number>(); for (const p of pezzi) if (!p.meno) { const d = distanza(p, x, y, z); per.set(p.osso, Math.min(per.get(p.osso) ?? 9, d)); }
  const l = [...per].sort((a, b) => a[1] - b[1]).slice(0, 4), d0 = l[0][1]; let s = 0; const w = l.map(([, d]) => { const e = Math.exp(-(d - d0) / morbido); s += e; return e; });
  while (l.length < 4) { l.push([0, 0]); w.push(0); } return { o: l.map((q) => q[0]), w: w.map((e) => e / s) };
}
export function geometria(f: F, pezzi: Pezzo[], min: V, max: V, cella: number, colore: (x: number, y: number, z: number, n: V) => [number, number, number, number]) {
  const { pos, nor, idx } = pelle(f, min, max, cella), n = pos.length / 3, si: number[] = [], sw: number[] = [], col: number[] = [], lung: number[] = [];
  for (let i = 0; i < n; i++) { const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], w = pesi(pezzi, x, y, z); si.push(...w.o); sw.push(...w.w); const c = colore(x, y, z, [nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]]); col.push(c[0], c[1], c[2]); lung.push(c[3]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('aPelo', new THREE.Float32BufferAttribute(lung, 1));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); g.setIndex(idx); return g;
}
