// Le cose sciolte del villaggio: la palla, il gomitolo, le pigne. Hanno un peso: rotolano, rimbalzano, urtano
// case, alberi e tra loro, scendono dalle montagnole, galleggiano nel lago, e chi ci passa contro le spinge.
// Non fanno parte della partita salvata: sono solo lì, a muoversi come si deve.
import * as THREE from 'three';
import { raggioDi, spintaFuori, strato, type Impronta } from '../spazio';
import { condiviso } from './luce';

export interface Corpo { x: number; y: number; z: number; vx: number; vy: number; vz: number; r: number; peso: number; rimbalzo: number; attrito: number; fermo: boolean; acqua: boolean }
/** Chi cammina e può spingere: dove sta, quanto è largo, quanto è alto, a che velocità va. */
export interface Passante { x: number; z: number; r: number; alto: number; vx: number; vz: number }
export interface Mondo {
  terra: (x: number, z: number) => number;
  /** le cose ferme vicino a un punto */
  cose: (x: number, z: number) => readonly Impronta[];
  /** se qui c'è acqua: a che altezza sta il pelo, e da che parte è la riva più vicina */
  lago: (x: number, z: number) => { x: number; z: number; y: number } | null;
  confine: number;
}
const G = 9.8, PASSO = 1 / 90;

/** Un passo (piccolo) di tutte le cose sciolte. Separato dalla grafica: si può provare da solo. */
export function passoCorpi(corpi: Corpo[], passanti: readonly Passante[], m: Mondo, dt: number) {
  for (const c of corpi) {
    // chi cammina spinge: la cosa parte nella direzione dell'urto, un po' più svelta di chi l'ha toccata
    for (const p of passanti) {
      const dx = c.x - p.x, dz = c.z - p.z, d = Math.hypot(dx, dz), R = p.r + c.r;
      if (d >= R || c.y - c.r > p.alto) continue;
      const nx = d > 1e-4 ? dx / d : 1, nz = d > 1e-4 ? dz / d : 0;
      c.x += nx * (R - d); c.z += nz * (R - d);
      const urto = (p.vx - c.vx) * nx + (p.vz - c.vz) * nz;
      if (urto > 0) { const k = urto * (1 + c.rimbalzo) * (1.15 - 0.4 * c.peso); c.vx += nx * k; c.vz += nz * k; if (urto > 0.25) c.vy += Math.min(1.6, urto * 0.9) * (1 - 0.5 * c.peso); }
      c.fermo = false;
    }
    if (c.fermo) continue;
    c.vy -= G * dt;
    c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt;
    // il lago: si galleggia, si dondola e piano piano si torna a riva
    const riva = m.lago(c.x, c.z); c.acqua = !!riva;
    if (riva) {
      const sotto = riva.y + c.r * 0.35 - c.y;
      if (sotto > 0) { c.vy += (sotto * 90 - c.vy * 7) * dt + G * dt; const f = Math.exp(-1.6 * dt); c.vx = c.vx * f + riva.x * 0.35 * dt; c.vz = c.vz * f + riva.z * 0.35 * dt; }
    } else {
      const h = m.terra(c.x, c.z) + c.r;
      if (c.y <= h) {
        c.y = h;
        if (c.vy < -0.7) c.vy = -c.vy * c.rimbalzo; else c.vy = Math.max(c.vy, 0);
        // la pendenza la fa rotolare in giù, l'erba la frena
        const e = 0.12, px = (m.terra(c.x + e, c.z) - m.terra(c.x - e, c.z)) / (2 * e), pz = (m.terra(c.x, c.z + e) - m.terra(c.x, c.z - e)) / (2 * e);
        if (Math.abs(px) > 0.05) c.vx -= px * G * 0.6 * dt;
        if (Math.abs(pz) > 0.05) c.vz -= pz * G * 0.6 * dt;
        const v = Math.hypot(c.vx, c.vz), freno = (c.attrito * 0.55 + v * c.attrito * 0.5) * dt, k = v > freno ? (v - freno) / v : 0; c.vx *= k; c.vz *= k;
        if (v < 0.03 && c.vy < 0.05 && Math.hypot(px, pz) < 0.08) { c.vx = c.vz = c.vy = 0; c.fermo = true; }
      }
    }
    // le cose ferme: si rimbalza, non si entra mai (due giri: in un angolo la prima può spingere nella seconda)
    for (let giro = 0; giro < 2; giro++) for (const o0 of m.cose(c.x, c.z)) {
      const o = strato(o0, c.y + c.r); if (!o || Math.hypot(o.x - c.x, o.z - c.z) > raggioDi(o) + c.r) continue;
      const f = spintaFuori(c.x, c.z, c.r, o); if (!f) continue;
      c.x += f.x * (f.d + 0.002); c.z += f.z * (f.d + 0.002);
      const contro = c.vx * f.x + c.vz * f.z; if (contro < 0) { c.vx -= f.x * contro * (1 + c.rimbalzo); c.vz -= f.z * contro * (1 + c.rimbalzo); }
    }
    const lontano = Math.hypot(c.x, c.z);
    if (lontano > m.confine) { const nx = c.x / lontano, nz = c.z / lontano, v = c.vx * nx + c.vz * nz; c.x = nx * m.confine; c.z = nz * m.confine; if (v > 0) { c.vx -= nx * v * 1.5; c.vz -= nz * v * 1.5; } }
  }
  // tra loro: come le biglie, la più leggera va più lontano
  for (let i = 0; i < corpi.length; i++) for (let j = i + 1; j < corpi.length; j++) {
    const a = corpi[i], b = corpi[j]; if (a.fermo && b.fermo) continue;
    const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, d = Math.hypot(dx, dy, dz), R = a.r + b.r; if (d >= R || d < 1e-5) continue;
    const nx = dx / d, ny = dy / d, nz = dz / d, tot = a.peso + b.peso, ka = b.peso / tot, kb = a.peso / tot, e = R - d;
    a.x -= nx * e * ka; a.y -= ny * e * ka; a.z -= nz * e * ka; b.x += nx * e * kb; b.y += ny * e * kb; b.z += nz * e * kb; a.fermo = b.fermo = false;
    const v = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny + (a.vz - b.vz) * nz; if (v <= 0) continue;
    const k = v * (1 + Math.min(a.rimbalzo, b.rimbalzo));
    a.vx -= nx * k * ka; a.vy -= ny * k * ka; a.vz -= nz * k * ka; b.vx += nx * k * kb; b.vy += ny * k * kb; b.vz += nz * k * kb;
  }
}

type Tipo = 'palla' | 'gomitolo' | 'pigna';
const DATI: Record<Tipo, { r: number; peso: number; rimbalzo: number; attrito: number }> = {
  palla: { r: 0.17, peso: 0.35, rimbalzo: 0.62, attrito: 0.75 }, gomitolo: { r: 0.11, peso: 0.25, rimbalzo: 0.25, attrito: 1.7 }, pigna: { r: 0.075, peso: 0.2, rimbalzo: 0.3, attrito: 2.6 },
};
function forma(t: Tipo): THREE.Mesh {
  let g: THREE.BufferGeometry, m: THREE.Material;
  if (t === 'palla') { // di cuoio, a spicchi, con le cuciture
    g = new THREE.SphereGeometry(DATI.palla.r, 32, 22);
    m = condiviso({ morbido: 0.4, terra: false, forzaRilievo: 0.02, neve: 0.3, grana: 'float a = atan(vLocale.z, vLocale.x) / 6.28318 * 6. + .5, f = fract(a), i = mod(floor(a) + 6., 3.); c = i < .5 ? vec3(.80, .13, .08) : i < 1.5 ? vec3(.92, .85, .70) : vec3(.95, .55, .08); float cu = smoothstep(.0, .05, min(f, 1. - f) * length(vLocale.xz) * 6.), po = smoothstep(.045, .055, length(vLocale.xz)); c = mix(vec3(.92, .85, .70), c, po); cu = mix(1., cu, po); c *= mix(.55, 1., cu) * (.92 + .16 * rum3(vLocale * 60.)); rilievo = cu;' });
  } else if (t === 'gomitolo') {
    g = new THREE.SphereGeometry(DATI.gomitolo.r, 24, 16);
    m = condiviso({ colore: '#7d5fc4', morbido: 0.7, terra: false, forzaRilievo: 0.05, neve: 0.3, grana: 'vec3 n = normalize(vLocale), d = vec3(.36, .48, .8); float m = 0.; vec3 o = vec3(0.); for (int i = 0; i < 6; i++) { float fi = float(i); vec3 k = normalize(vec3(sin(fi * 2.1 + .4), cos(fi * 1.7), sin(fi * 3.3 + 1.))); float q = abs(dot(n, k)); if (q > m) { m = q; o = normalize(cross(k, d)); } } float l = abs(sin(dot(n, o) * 30.)); c *= .5 + .62 * l; c = mix(c, c * vec3(1.25, 1.1, 1.2), rum3(vLocale * 70.) * .5); rilievo = l;' });
  } else {
    const pt = [0, 0.35, 0.75, 0.96, 1, 0.92, 0.74, 0.5, 0.26, 0].map((r, i) => new THREE.Vector2(Math.max(0.0001, r * 0.062), (i / 9 - 0.5) * 0.17)); g = new THREE.LatheGeometry(pt, 18);
    m = condiviso({ colore: '#8a5a34', morbido: 0.35, terra: false, forzaRilievo: 0.09, neve: 0.5, grana: 'float a = atan(vLocale.z, vLocale.x) / 6.28318 * 8., r = vLocale.y * 62., k = floor(r); vec2 f = vec2(fract(a + mod(k, 2.) * .5) - .5, fract(r)); float s = smoothstep(.62, .3, length(vec2(f.x, f.y - .15) * vec2(1., .8))); c *= .38 + .85 * s; c = mix(c, vec3(.72, .53, .33), smoothstep(.55, .1, f.y) * s * .5); rilievo = s;' });
  }
  const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; o.raycast = () => {}; Object.assign(o.userData, { ombraFatta: true, senzaContorno: true, nonLotto: true }); return o;
}

const _q = new THREE.Quaternion(), _a = new THREE.Vector3(), _v = new THREE.Vector3();
export class Sciolti {
  gruppo = new THREE.Group();
  corpi: Corpo[] = [];
  private pezzi: THREE.Mesh[] = [];
  private resto = 0;
  private prima = new Map<string, { x: number; z: number }>();
  constructor(posti: [Tipo, number, number][]) {
    this.gruppo.name = 'sciolti';
    for (const [t, x, z] of posti) {
      const d = DATI[t], m = forma(t); this.pezzi.push(m); this.gruppo.add(m); m.rotation.set(t === 'pigna' ? 1.4 : 0.4, x * 3, 0.3); m.scale.setScalar(t === 'pigna' ? 0.9 + 0.25 * Math.abs(Math.sin(x * 9)) : 1);
      this.corpi.push({ x, z, y: 0.6, vx: 0, vy: 0, vz: 0, ...d, fermo: false, acqua: false });
    }
  }
  /** Chi si muove, con la velocità presa da dov'era il fotogramma prima. */
  passante(id: string, x: number, z: number, r: number, alto: number, dt: number): Passante {
    const p = this.prima.get(id) ?? { x, z }; this.prima.set(id, { x, z });
    let vx = (x - p.x) / Math.max(dt, 1e-3), vz = (z - p.z) / Math.max(dt, 1e-3); const v = Math.hypot(vx, vz);
    if (v > 6) { vx = vz = 0; } // è stato spostato di colpo, non correva
    return { x, z, r, alto, vx, vz };
  }
  passo(dt: number, passanti: readonly Passante[], m: Mondo) {
    this.resto = Math.min(this.resto + dt, 0.1);
    while (this.resto >= PASSO) { this.resto -= PASSO; passoCorpi(this.corpi, passanti, m, PASSO); }
    this.corpi.forEach((c, i) => {
      const o = this.pezzi[i], dx = c.x - o.position.x, dz = c.z - o.position.z, d = Math.hypot(dx, dz);
      if (d > 1e-5 && d < 1) o.quaternion.premultiply(_q.setFromAxisAngle(_a.set(dz / d, 0, -dx / d), d / (c.r * (c.acqua ? 2 : 1))));
      o.position.set(c.x, c.y, c.z);
    });
  }
  /** Le cose che rotolano piegano l'erba. */
  passaggi() { return this.corpi.filter((c) => !c.acqua && c.y < 0.6 && c.r > 0.1).map((c) => ({ x: c.x, z: c.z, r: c.r + 0.12 })); }
  /** Il dito di Giada: un colpetto a quella toccata, via da chi guarda. Dice se ne ha presa una (più vicina di `limite`). */
  colpo(raggio: THREE.Ray, limite: number): boolean {
    let chi: Corpo | null = null, vicino = limite;
    for (const c of this.corpi) { _v.set(c.x, c.y, c.z); const lungo = _v.clone().sub(raggio.origin).dot(raggio.direction); if (lungo > 0 && lungo < vicino && raggio.distanceToPoint(_v) < c.r + 0.1) { chi = c; vicino = lungo; } }
    if (!chi) return false;
    const l = Math.hypot(raggio.direction.x, raggio.direction.z) || 1, forza = 3.4 - chi.peso * 3;
    chi.vx += (raggio.direction.x / l) * forza; chi.vz += (raggio.direction.z / l) * forza; chi.vy += 3; chi.y += 0.02; chi.fermo = false; return true;
  }
}
