// Gli addobbi dentro le case: il filo appeso alla parete, le cose che pendono dalle travi e, per le feste,
// qualcosa per terra (l'albero di Natale, le zucche, il cesto delle uova...). I temi usano solo filo e pendenti.
import * as THREE from 'three';
import type { IdFesta } from '../../lib/feste';
import type { IdTema } from '../../lib/interni';
import { fiammella } from './attrezzi';
import { bastone, Cantiere, smusso } from './cantiere';
import { intreccio } from './mobili';

export type FestaInCasa = IdFesta | 'compleanno';
type K = Cantiere;
type Fatta = (k: K, colore: string) => void;
const PI = Math.PI, TRAVE = '#7a5538', ASSE = '#a97f52', PANNA = '#f7efdf', OTTONE = '#e0ae48', ROSSO = '#c8382f', VERDE = '#4c8a46';
const cil = (a: number, b: number, h: number, s = 16) => new THREE.CylinderGeometry(a, b, h, s), palla = (r: number, s = 16) => new THREE.SphereGeometry(r, s, Math.round(s * 0.7)), toro = (r: number, t: number, s = 22, arco = PI * 2) => new THREE.TorusGeometry(r, t, 7, s, arco);
const giro = (p: [number, number][], s = 20) => new THREE.LatheGeometry(p.map(([a, b]) => new THREE.Vector2(a, b)), s);
const mobile = (seme: number, fai: (k: K) => void) => { const k = new Cantiere(seme), g = new THREE.Group(); fai(k); g.add(...k.chiudi(99)); return g; };
/** Una sagoma ritagliata nel legno sottile, con il bordo smussato. */
function sagoma(fai: (s: THREE.Shape) => void, spesso = 0.03) {
  const s = new THREE.Shape(); fai(s);
  const g = new THREE.ExtrudeGeometry(s, { depth: spesso, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2, curveSegments: 10 });
  return g.translate(0, 0, -spesso / 2);
}
const punti = (s: THREE.Shape, l: [number, number][]) => { l.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); };

// Ogni figura sta in un quadrato di circa 0.3, col gancio in alto a (0, 0.15), e guarda verso +z.
const FIGURE: Record<string, Fatta> = {
  palla: (k, c) => { k.a(palla(0.105, 20), c, 'liscio', 0, 0, 0); k.a(toro(0.1, 0.008), PANNA, 'liscio', 0, 0, 0, PI / 2); k.a(cil(0.025, 0.03, 0.035, 10), OTTONE, 'liscio', 0, 0.115, 0); },
  stella: (k, c) => k.a(sagoma((s) => punti(s, Array.from({ length: 10 }, (_, i) => { const a = PI / 2 + (i * PI) / 5, r = i % 2 ? 0.065 : 0.145; return [Math.cos(a) * r, Math.sin(a) * r] as [number, number]; }))), c, 'liscio'),
  cuore: (k, c) => k.a(sagoma((s) => { s.moveTo(0, -0.12); s.bezierCurveTo(-0.2, 0.02, -0.12, 0.17, 0, 0.07); s.bezierCurveTo(0.12, 0.17, 0.2, 0.02, 0, -0.12); }, 0.045), c, 'stoffa'),
  luna: (k, c) => k.a(sagoma((s) => { s.absarc(0, 0, 0.14, PI * 0.35, PI * 1.65, false); s.absarc(0.06, 0, 0.115, PI * 1.55, PI * 0.45, true); }), c, 'liscio'),
  uovo: (k, c) => { k.a(giro([[0.001, -0.12], [0.06, -0.105], [0.09, -0.04], [0.082, 0.03], [0.05, 0.095], [0.001, 0.125]], 22), c, 'liscio'); for (const y of [-0.045, 0.02]) k.a(toro(y < 0 ? 0.09 : 0.084, 0.009), PANNA, 'liscio', 0, y, 0, PI / 2); },
  fiore: (k, c) => { for (let i = 0; i < 6; i++) { const a = (i * PI) / 3; k.a(palla(0.055, 12), c, 'stoffa', Math.cos(a) * 0.08, Math.sin(a) * 0.08, 0, 0, 0, a, 1.15, 0.8, 0.4); } k.a(palla(0.045, 12), '#efc048', 'liscio', 0, 0, 0.012, 0, 0, 0, 1, 1, 0.6); },
  foglia: (k, c) => { k.a(sagoma((s) => { s.moveTo(0, -0.13); s.quadraticCurveTo(-0.12, -0.02, 0, 0.14); s.quadraticCurveTo(0.12, -0.02, 0, -0.13); }, 0.012), c, 'stoffa'); k.a(cil(0.005, 0.007, 0.28, 6), '#8a7a48', 'liscio', 0, -0.02, 0.012); },
  bandierina: (k, c) => k.a(sagoma((s) => punti(s, [[-0.12, 0.14], [0.12, 0.14], [0, -0.13]]), 0.01), c, 'stoffa'),
  fungo: (k, c) => { k.a(giro([[0.001, -0.13], [0.045, -0.12], [0.032, 0.0], [0.001, 0.01]], 14), PANNA, 'liscio'); k.a(giro([[0.03, -0.01], [0.12, -0.015], [0.105, 0.05], [0.06, 0.1], [0.001, 0.12]], 22), c, 'liscio'); for (const [x, y] of [[0, 0.075], [-0.055, 0.045], [0.06, 0.035]]) k.a(palla(0.019, 8), PANNA, 'liscio', x, y, 0.085 - Math.abs(y - 0.03) * 0.6, 0, 0, 0, 1, 1, 0.5); },
  conchiglia: (k, c) => { for (let i = -3; i <= 3; i++) k.metti(bastone([[0, -0.1, 0], [i * 0.022, 0, 0.02], [Math.sin(i * 0.42) * 0.14, Math.cos(i * 0.42) * 0.13 - 0.02, 0]], [0.012, 0.024, 0.026], 7, 6), i % 2 ? PANNA : c, 'liscio'); },
  pesce: (k, c) => { k.a(palla(0.1, 18), c, 'liscio', 0.02, 0, 0, 0, 0, 0, 1.1, 0.7, 0.35); k.a(sagoma((s) => punti(s, [[-0.07, 0], [-0.17, 0.08], [-0.14, 0], [-0.17, -0.08]]), 0.015), PANNA, 'liscio'); k.a(palla(0.012, 8), '#22202a', 'liscio', 0.075, 0.02, 0.033); },
  fiocco: (k, c) => { for (let i = 0; i < 3; i++) { const a = (i * PI) / 3; k.a(cil(0.011, 0.011, 0.28, 7), c, 'liscio', 0, 0, 0, 0, 0, a); for (const s of [-1, 1]) for (const q of [-1, 1]) k.a(cil(0.008, 0.008, 0.07, 6), c, 'liscio', -Math.sin(a) * s * 0.09 + Math.cos(a) * q * 0.02, Math.cos(a) * s * 0.09 + Math.sin(a) * q * 0.02, 0, 0, 0, a - q * s * 0.8); } k.a(palla(0.022, 10), c, 'liscio'); },
  dolcetto: (k, c) => { k.a(giro([[0.001, -0.12], [0.055, -0.12], [0.08, -0.02], [0.001, -0.02]], 14), '#c98a5a', 'stoffa'); for (const [y, r] of [[0.01, 0.09], [0.06, 0.066], [0.1, 0.036]]) k.a(palla(r, 14), c, 'liscio', 0, y, 0, 0, 0, 0, 1, 0.6, 1); k.a(palla(0.025, 10), ROSSO, 'liscio', 0, 0.135, 0); },
  corona: (k, c) => { k.a(sagoma((s) => punti(s, [[-0.13, -0.08], [-0.14, 0.09], [-0.065, 0.02], [0, 0.12], [0.065, 0.02], [0.14, 0.09], [0.13, -0.08]])), c, 'liscio'); for (const [x, r] of [[-0.07, ROSSO], [0, '#4a86b8'], [0.07, ROSSO]] as const) k.a(palla(0.017, 8), r, 'liscio', x, -0.04, 0.026); },
  calza: (k, c) => { k.a(sagoma((s) => { s.moveTo(-0.05, 0.12); s.lineTo(0.05, 0.12); s.lineTo(0.05, -0.02); s.quadraticCurveTo(0.14, -0.05, 0.13, -0.11); s.quadraticCurveTo(0.03, -0.17, -0.05, -0.1); s.closePath(); }, 0.05), c, 'stoffa'); k.a(smusso(0.13, 0.05, 0.08, 0.02), PANNA, 'stoffa', 0, 0.115, 0); },
  maschera: (k, c) => { k.a(sagoma((s) => { s.moveTo(-0.15, 0.06); s.quadraticCurveTo(0, 0.03, 0.15, 0.06); s.quadraticCurveTo(0.15, -0.07, 0.05, -0.05); s.quadraticCurveTo(0, 0, -0.05, -0.05); s.quadraticCurveTo(-0.15, -0.07, -0.15, 0.06); for (const x of [-0.07, 0.07]) { const h = new THREE.Path(); h.absellipse(x, 0.012, 0.032, 0.018, 0, PI * 2); s.holes.push(h); } }), c, 'liscio'); for (const [i, p] of ['#f2c94c', '#6aa8d8', '#e58aa8'].entries()) k.a(palla(0.03, 10), p, 'stoffa', -0.03 + i * 0.03, 0.1, 0, 0, 0, -0.3 + i * 0.3, 0.5, 2, 0.4); },
  zucca: (k, c) => zucca(k, 0, -0.01, 0, 0.1, c, false),
  fantasma: (k, c) => { k.a(giro([[0.001, 0.13], [0.05, 0.115], [0.075, 0.06], [0.08, -0.05], [0.1, -0.13], [0.07, -0.115]], 22), c, 'stoffa'); for (const x of [-0.028, 0.028]) k.a(palla(0.013, 8), '#2a2430', 'liscio', x, 0.055, 0.07, 0, 0, 0, 1, 1.5, 0.6); k.a(palla(0.012, 8), '#2a2430', 'liscio', 0, 0.015, 0.077); },
  pipistrello: (k, c) => { k.a(palla(0.045, 14), c, 'stoffa', 0, 0, 0, 0, 0, 0, 1, 1.2, 0.7); for (const s of [-1, 1]) { k.a(sagoma((h) => punti(h, [[s * 0.03, 0.02], [s * 0.1, 0.08], [s * 0.19, 0.03], [s * 0.145, -0.02], [s * 0.1, 0.0], [s * 0.07, -0.04]].map((p) => p as [number, number])), 0.012), c, 'stoffa'); k.a(new THREE.ConeGeometry(0.014, 0.04, 8), c, 'stoffa', s * 0.022, 0.065, 0); k.a(palla(0.009, 8), '#ffd166', 'liscio', s * 0.017, 0.02, 0.032); } },
  lanterna: (k, c) => { k.a(giro([[0.045, -0.12], [0.1, -0.06], [0.115, 0], [0.1, 0.06], [0.045, 0.12]], 18), c, 'lume'); for (const y of [-0.06, 0, 0.06]) k.a(toro(y ? 0.101 : 0.116, 0.004), PANNA, 'liscio', 0, y, 0, PI / 2); for (const y of [-0.125, 0.125]) k.a(cil(0.047, 0.047, 0.018, 14), TRAVE, 'liscio', 0, y, 0); },
};

interface Appesi { filo: string[]; colori: string[]; pende: string[]; coloriPende: string[]; corda?: string }
const TEMI: Record<IdTema, Appesi> = {
  bosco: { filo: ['foglia', 'fungo', 'foglia'], colori: ['#6f9a48', '#c8483c', '#a9b455'], pende: ['fungo', 'foglia'], coloriPende: ['#c8483c', '#7fa552'] },
  mare: { filo: ['conchiglia', 'pesce', 'stella'], colori: ['#e8a48c', '#4a90b4', '#ecc06a'], pende: ['pesce', 'conchiglia'], coloriPende: ['#e58a5a', '#d8a0a8', '#4a90b4'] },
  stelle: { filo: ['stella', 'stella', 'luna'], colori: ['#f2cd62', '#f4e8c0', '#f2cd62'], pende: ['luna', 'stella'], coloriPende: ['#f4e2a0', '#f2cd62'] },
  giardino: { filo: ['fiore', 'foglia'], colori: ['#e58aa8', '#86b06a', '#f4c86a', '#86b06a', '#b48ad8', '#86b06a'], pende: ['fiore'], coloriPende: ['#e58aa8', '#f7efdf', '#b48ad8'] },
  baita: { filo: ['fiocco', 'cuore'], colori: ['#f7f3ea', '#b93f38'], pende: ['fiocco'], coloriPende: ['#f7f3ea'] },
  dolci: { filo: ['dolcetto', 'cuore'], colori: ['#f2a8b8', '#86c9bd', '#f6e2a8', '#f2a8b8'], pende: ['dolcetto'], coloriPende: ['#f2a8b8', '#f6e2a8', '#86c9bd'] },
  castello: { filo: ['bandierina', 'corona'], colori: ['#8a3f7a', '#e0ae48', '#3f6aa8', '#e0ae48'], pende: ['corona', 'stella'], coloriPende: ['#e0ae48'] },
};
const FESTE: Record<FestaInCasa, Appesi> = {
  natale: { filo: ['palla', 'fiocco', 'palla', 'stella'], colori: [ROSSO, '#f7f3ea', OTTONE, '#f2cd62'], pende: ['stella', 'palla'], coloriPende: ['#f2cd62', ROSSO, '#f7f3ea'], corda: VERDE },
  capodanno: { filo: ['stella', 'palla'], colori: ['#f2cd62', '#c9ccd6', '#f2cd62', '#4a5a9a'], pende: ['stella'], coloriPende: ['#f2cd62', '#dfe3ec'] },
  befana: { filo: ['calza'], colori: [ROSSO, '#4c8a46', '#e0ae48', '#5a86b8'], pende: ['stella', 'calza'], coloriPende: ['#f2cd62', ROSSO] },
  carnevale: { filo: ['bandierina', 'maschera'], colori: ['#e25a4a', '#6a5aa8', '#f2c94c', '#3f9a8a'], pende: ['maschera'], coloriPende: ['#6a5aa8', '#e25a4a', '#3f9a8a'] },
  sanvalentino: { filo: ['cuore'], colori: ['#d8485a', '#f0a8b8', '#f7efdf'], pende: ['cuore'], coloriPende: ['#d8485a', '#f0a8b8'] },
  donna: { filo: ['fiore', 'foglia'], colori: ['#f2cd3a', '#7f9f5a'], pende: ['fiore'], coloriPende: ['#f2cd3a'] },
  pasqua: { filo: ['uovo', 'fiore'], colori: ['#f0a8b8', '#f4d87a', '#9ccfe0', '#f7efdf', '#b9d68a'], pende: ['uovo'], coloriPende: ['#9ccfe0', '#f0a8b8', '#f4d87a'] },
  repubblica: { filo: ['bandierina'], colori: ['#2f8a4c', '#f7f3ea', '#c8382f'], pende: ['stella'], coloriPende: ['#2f8a4c', '#f7f3ea', '#c8382f'] },
  ferragosto: { filo: ['lanterna'], colori: ['#f29a4a', '#e8685a', '#f2cd62'], pende: ['lanterna'], coloriPende: ['#f2cd62', '#f29a4a', '#e8685a'] },
  halloween: { filo: ['zucca', 'pipistrello', 'fantasma', 'pipistrello'], colori: ['#e0782a', '#3a3048', '#f7f3ea', '#3a3048'], pende: ['pipistrello', 'fantasma'], coloriPende: ['#3a3048', '#f7f3ea'] },
  sanmartino: { filo: ['foglia'], colori: ['#c9682c', '#d99a34', '#a03f2a', '#8f8a3a'], pende: ['foglia'], coloriPende: ['#c9682c', '#d99a34'] },
  compleanno: { filo: ['bandierina'], colori: ['#e58aa8', '#f2cd62', '#86c9bd', '#8fa8e0'], pende: ['palla', 'stella'], coloriPende: ['#e58aa8', '#f2cd62', '#86c9bd'] },
};

/** Il filo lungo la parete di sinistra e le cose che pendono dai travetti in fondo. */
export function appesi(che: { festa?: FestaInCasa; tema?: IdTema }, LX: number, LZ: number, ALTO: number, travi = true): THREE.Group | null {
  const a = che.festa ? FESTE[che.festa] : che.tema ? TEMI[che.tema] : null;
  if (!a) return null;
  return mobile(61, (k) => {
    const z0 = LZ - 0.12, z1 = -LZ + 0.4, n = 11, y0 = ALTO - 0.3, corda = a.corda ?? '#c9b48a', su = (t: number) => y0 - Math.abs(Math.sin(t * PI * 2)) * 0.2;
    const x = -LX + 0.1;
    k.metti(bastone(Array.from({ length: 25 }, (_, i) => [x, su(i / 24), z0 + ((z1 - z0) * i) / 24] as [number, number, number]), [a.corda ? 0.035 : 0.009, a.corda ? 0.035 : 0.009], 6, 60), corda, 'stoffa');
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      k.qui = new THREE.Matrix4().makeRotationY(PI / 2).setPosition(x + 0.03, su(t) - 0.16, z0 + (z1 - z0) * t);
      FIGURE[a.filo[i % a.filo.length]](k, a.colori[i % a.colori.length]);
    }
    if (travi) for (let i = 0; i < 6; i++) {
      const lungo = 0.18 + (i % 3) * 0.1, bx = -LX + 0.75 + i * 1.22, bz = -LZ + 0.6;
      k.qui = new THREE.Matrix4(); k.a(cil(0.005, 0.005, lungo, 5), PANNA, 'liscio', bx, ALTO - 0.19 - lungo / 2, bz);
      k.qui = new THREE.Matrix4().makeRotationY(0.25).setPosition(bx, ALTO - 0.19 - lungo - 0.13, bz);
      FIGURE[a.pende[i % a.pende.length]](k, a.coloriPende[i % a.coloriPende.length]);
    }
    k.qui = new THREE.Matrix4();
  });
}

// ---------- le cose per terra ----------

function zucca(k: K, x: number, y: number, z: number, r: number, c: string, faccia = true) {
  for (let i = 0; i < 9; i++) { const a = (i / 9) * PI * 2; k.a(palla(r * 0.62, 14), k.varia(c, 0.03), 'liscio', x + Math.cos(a) * r * 0.48, y, z + Math.sin(a) * r * 0.48, 0, -a, 0, 1, 1.25, 0.8); }
  k.a(cil(r * 0.1, r * 0.16, r * 0.45, 8), '#6a7a3a', 'liscio', x, y + r * 0.85, z, 0.15, 0, -0.2);
  if (!faccia) return;
  for (const s of [-1, 1]) k.a(sagoma((h) => punti(h, [[-0.16, -0.1], [0.16, -0.1], [0, 0.18]]), 0.05).scale(r, r, r), '#ffb84a', 'brace', x + s * r * 0.36, y + r * 0.25, z + r * 1.0);
  k.a(sagoma((h) => punti(h, [[-0.45, 0.08], [-0.28, 0], [-0.15, 0.08], [0, 0], [0.15, 0.08], [0.28, 0], [0.45, 0.08], [0.25, -0.18], [-0.25, -0.18]]), 0.05).scale(r, r, r), '#ffb84a', 'brace', x, y - r * 0.22, z + r * 1.03);
}
function pacco(k: K, x: number, z: number, w: number, h: number, c: string, nastro: string, ry: number, y = 0) {
  k.a(smusso(w, h, w, 0.015), c, 'stoffa', x, y + h / 2, z, 0, ry, 0); k.a(smusso(w + 0.008, h + 0.006, 0.045, 0.004), nastro, 'stoffa', x, y + h / 2, z, 0, ry, 0); k.a(smusso(0.045, h + 0.006, w + 0.008, 0.004), nastro, 'stoffa', x, y + h / 2, z, 0, ry, 0);
  for (const s of [-1, 1]) k.a(toro(0.04, 0.012, 14), nastro, 'stoffa', x + Math.cos(ry) * s * 0.04, y + h + 0.03, z - Math.sin(ry) * s * 0.04, 0, ry, s * 0.5, 1.2, 0.8, 1);
}
function vaso(k: K, x: number, z: number, colore: string, fiori: Fatta | null, tinte: string[], n = 9) {
  k.a(giro([[0.001, 0], [0.12, 0], [0.19, 0.16], [0.15, 0.34], [0.1, 0.42], [0.13, 0.48], [0.1, 0.46], [0.001, 0.3]], 26), colore, 'liscio', x, 0, z);
  for (let i = 0; i < n; i++) {
    const a = i * 2.4, r = 0.07 + 0.025 * i, h = 0.92 - 0.028 * i, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
    k.metti(bastone([[x, 0.4, z], [x + Math.cos(a) * r * 0.5, 0.62, z + Math.sin(a) * r * 0.5], [px, h, pz]], [0.01, 0.008], 6, 6), '#6a8f48', 'liscio');
    if (fiori) { const q = k.qui; k.qui = new THREE.Matrix4().makeRotationY(PI / 2 - a).setPosition(px, h, pz); fiori(k, tinte[i % tinte.length]); k.qui = q; }
    else for (let j = 0; j < 9; j++) k.a(palla(0.022, 8), k.varia(tinte[j % tinte.length], 0.03), 'stoffa', px + k.tra(-0.06, 0.06), h + k.tra(-0.08, 0.06), pz + k.tra(-0.06, 0.06));
  }
}
function cesto(k: K, r: number) { for (let i = 0; i < 6; i++) intreccio(k, r + i * 0.01, 0.035, 0.03 + i * 0.05, ['#b98f58', '#caa368', '#9c7547'], 10); k.a(cil(r, r, 0.03, 20), '#a98247', 'paglia', 0, 0.02, 0); }

/** Quello che gli animali mettono per terra in quella festa: [nome, modello]. Davanti è verso +z. */
export const PER_TERRA: Record<FestaInCasa, [nome: string, fai: () => THREE.Group]> = {
  natale: ["L'albero di Natale", () => mobile(71, (k) => {
    k.a(giro([[0.001, 0], [0.16, 0], [0.21, 0.24], [0.23, 0.25], [0.23, 0.29], [0.001, 0.27]]), ROSSO, 'liscio'); k.a(cil(0.05, 0.06, 0.3, 9), TRAVE, 'legno', 0, 0.38, 0);
    const piani = [[0.42, 0.52, 0.55], [0.7, 0.43, 0.5], [0.96, 0.34, 0.46], [1.2, 0.24, 0.42]];
    for (const [y, r, h] of piani) k.a(giro([[0.001, 0.03], [r * 0.6, 0], [r, -0.03], [r * 0.98, 0.02], [r * 0.45, h * 0.5], [0.001, h]], 26), k.varia('#3f7a44', 0.02), 'erba', 0, y, 0);
    for (let i = 0; i < 26; i++) { const p = piani[i % 4], a = i * 2.4, r = p[1] * 0.97; k.a(palla(i % 3 ? 0.04 : 0.022, 12), [ROSSO, '#ffd873', OTTONE, '#f7f3ea'][i % 4], i % 3 ? 'liscio' : 'lume', Math.cos(a) * r, p[0] - 0.03, Math.sin(a) * r); }
    k.qui = new THREE.Matrix4().makeTranslation(0, 1.7, 0); FIGURE.stella(k, '#ffd873'); k.qui = new THREE.Matrix4();
    pacco(k, -0.38, 0.42, 0.26, 0.2, '#4a86b8', PANNA, 0.3); pacco(k, 0.05, 0.56, 0.2, 0.15, OTTONE, ROSSO, -0.4); pacco(k, 0.4, 0.4, 0.22, 0.26, ROSSO, '#f2cd62', 0.7);
  })],
  capodanno: ['Il tavolino del brindisi', () => mobile(73, (k) => {
    k.a(giro([[0.001, 0], [0.2, 0], [0.05, 0.05], [0.035, 0.5], [0.3, 0.55], [0.32, 0.58], [0.001, 0.585]], 26), ASSE, 'legno'); k.a(cil(0.27, 0.27, 0.008, 26), '#3f4f8a', 'stoffa', 0, 0.59, 0);
    k.a(giro([[0.001, 0], [0.055, 0], [0.058, 0.2], [0.025, 0.28], [0.022, 0.36], [0.03, 0.37], [0.03, 0.4], [0.001, 0.41]], 18), '#3f6a48', 'liscio', -0.08, 0.595, -0.04); k.a(giro([[0.023, 0.27], [0.026, 0.37], [0.033, 0.38], [0.032, 0.415], [0.001, 0.42]], 16), OTTONE, 'liscio', -0.08, 0.595, -0.04); k.a(cil(0.0595, 0.0595, 0.08, 18), PANNA, 'liscio', -0.08, 0.7, -0.04);
    for (const [x, z] of [[0.08, 0.08], [0.17, -0.06], [-0.05, 0.16]]) { k.a(giro([[0.001, 0], [0.035, 0], [0.006, 0.012], [0.006, 0.09], [0.026, 0.12], [0.03, 0.2]], 16), '#dfeaf0', 'liscio', x, 0.595, z); k.a(cil(0.027, 0.024, 0.055, 14), '#f2d27a', 'liscio', x, 0.745, z); }
    for (let i = 0; i < 14; i++) { const a = i * 2.4, r = 0.34 + (i % 4) * 0.06; k.a(cil(0.022, 0.022, 0.006, 10), ['#f2cd62', '#c9ccd6', '#8fa8e0'][i % 3], 'liscio', Math.cos(a) * r, 0.012, Math.sin(a) * r); }
  })],
  befana: ['La scopa e la calza', () => mobile(75, (k) => {
    k.metti(bastone([[0.3, 0.32, -0.1], [0.24, 0.9, -0.14], [0.2, 1.5, -0.18]], [0.022, 0.02], 7, 5), ASSE, 'legno'); for (let i = 0; i < 34; i++) { const a = i * 2.4, r = 0.012 * Math.sqrt(i) * 2.2; k.metti(bastone([[0.3, 0.38, -0.1], [0.31 + Math.cos(a) * r * 0.7, 0.2, -0.1 + Math.sin(a) * r * 0.7], [0.32 + Math.cos(a) * r, 0.0, -0.1 + Math.sin(a) * r]], [0.009, 0.007], 4, 4), k.varia('#d0a552', 0.06), 'paglia'); } k.a(toro(0.04, 0.014, 14), ROSSO, 'stoffa', 0.3, 0.33, -0.1, PI / 2);
    k.qui = new THREE.Matrix4().makeScale(2.6, 2.6, 2.6).setPosition(-0.12, 0.42, 0.08); FIGURE.calza(k, ROSSO); k.qui = new THREE.Matrix4();
    for (const [i, c] of ['#f2cd62', '#86c9bd', '#e58aa8', '#f7efdf'].entries()) k.a(palla(0.05, 12), c, 'liscio', -0.2 + i * 0.055, 0.8 + (i % 2) * 0.03, 0.08); for (const [x, z] of [[0.05, 0.32], [0.16, 0.26], [0.1, 0.4]]) k.a(new THREE.DodecahedronGeometry(0.045), '#33303a', 'pietra', x, 0.035, z);
  })],
  carnevale: ['I coriandoli e la maschera', () => mobile(77, (k) => {
    k.a(giro([[0.001, 0], [0.16, 0], [0.03, 0.04], [0.02, 0.9], [0.001, 0.92]], 16), OTTONE, 'liscio'); k.qui = new THREE.Matrix4().makeScale(2, 2, 2).setPosition(0, 1.0, 0.02); FIGURE.maschera(k, '#6a5aa8'); k.qui = new THREE.Matrix4();
    const c = ['#e25a4a', '#f2c94c', '#3f9a8a', '#6aa8d8', '#e58aa8']; for (let i = 0; i < 46; i++) { const a = i * 2.4, r = 0.09 * Math.sqrt(i); k.a(cil(0.024, 0.024, 0.006, 10), c[i % 5], 'liscio', Math.cos(a) * r, 0.01, Math.sin(a) * r, k.tra(-0.15, 0.15), 0, k.tra(-0.15, 0.15)); }
    for (let j = 0; j < 3; j++) k.metti(bastone(Array.from({ length: 30 }, (_, i) => { const t = i / 29, a = t * 26 + j; return [-0.14 + j * 0.14 + Math.cos(a) * 0.035, 0.95 - t * 0.8, 0.1 + Math.sin(a) * 0.035]; }), [0.008, 0.008], 5, 90), c[j], 'stoffa');
  })],
  sanvalentino: ['Il vaso dei cuori', () => mobile(79, (k) => { vaso(k, 0, 0, '#f7efdf', (q, c) => FIGURE.cuore(q, c), ['#d8485a', '#f0a8b8']); k.a(sagoma((s) => { s.moveTo(0, -0.12); s.bezierCurveTo(-0.2, 0.02, -0.12, 0.17, 0, 0.07); s.bezierCurveTo(0.12, 0.17, 0.2, 0.02, 0, -0.12); }, 0.07).scale(1.3, 1.3, 1.3), '#d8485a', 'stoffa', 0.36, 0.06, 0.22, -PI / 2, 0, 0.3); })],
  donna: ['Il vaso di mimose', () => mobile(81, (k) => vaso(k, 0, 0, '#7fa6c4', null, ['#f4cf32', '#f8df6a'], 12))],
  pasqua: ['Il cesto delle uova', () => mobile(83, (k) => {
    cesto(k, 0.27); k.a(toro(0.29, 0.02, 24, PI), '#b98f58', 'legno', 0, 0.26, 0); const c = ['#f0a8b8', '#f4d87a', '#9ccfe0', '#b9d68a', '#d2b0e0']; for (let i = 0; i < 9; i++) { const a = i * 2.4, r = i ? 0.17 : 0; k.qui = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.5 * Math.sin(a), a, 0.5 * Math.cos(a))).setPosition(Math.cos(a) * r, i ? 0.3 : 0.38, Math.sin(a) * r); FIGURE.uovo(k, c[i % 5]); } k.qui = new THREE.Matrix4();
    // il coniglietto di stoffa
    const x = 0.52, z = 0.12, b = '#efe2cf'; k.a(palla(0.13), b, 'stoffa', x, 0.13, z, 0, 0, 0, 1, 1, 0.9); k.a(palla(0.1), b, 'stoffa', x, 0.32, z + 0.02); for (const s of [-1, 1]) { k.a(palla(0.03, 12), b, 'stoffa', x + s * 0.045, 0.48, z, 0, 0, -s * 0.15, 1, 3, 0.6); k.a(palla(0.045, 12), b, 'stoffa', x + s * 0.07, 0.035, z + 0.09, 0, 0, 0, 1, 0.7, 1.4); k.a(palla(0.012, 8), '#2a2430', 'liscio', x + s * 0.038, 0.335, z + 0.112); } k.a(palla(0.014, 8), '#e08a98', 'liscio', x, 0.305, z + 0.122); k.a(toro(0.07, 0.014, 16), '#9ccfe0', 'stoffa', x, 0.235, z + 0.01, PI / 2);
  })],
  repubblica: ['Il vaso tricolore', () => mobile(85, (k) => vaso(k, 0, 0, '#f7efdf', (q, c) => FIGURE.fiore(q, c), ['#2f8a4c', '#f7f3ea', '#c8382f']))],
  ferragosto: ["L'anguria e la lanterna", () => mobile(87, (k) => {
    k.a(palla(0.21, 26), '#3f7a3e', 'liscio', -0.16, 0.19, 0, 0, 0, 0, 1.15, 0.95, 1); for (let i = 0; i < 9; i++) k.a(toro(0.2, 0.008, 26, PI), '#8fbf62', 'liscio', -0.16, 0.19, 0, (i / 9) * PI, 0, 0, 1.17, 1, 1); // le strisce chiare
    for (const [x, ry] of [[0.18, 0.4], [0.3, -0.5]]) { const g = new THREE.CylinderGeometry(0.15, 0.15, 0.05, 20, 1, false, -PI / 2, PI); k.a(g.clone(), '#3f7a3e', 'liscio', x, 0.012, 0.26, PI / 2, 0, ry); k.a(g.scale(0.88, 1.04, 0.88), '#e2524a', 'liscio', x, 0.013, 0.26, PI / 2, 0, ry); }
    k.qui = new THREE.Matrix4().makeScale(1.9, 1.9, 1.9).setPosition(0.38, 0.27, -0.1); FIGURE.lanterna(k, '#f2b04a');
  })],
  halloween: ['Le zucche', () => mobile(89, (k) => { zucca(k, 0, 0.24, 0, 0.3, '#dd7426'); zucca(k, 0.46, 0.15, 0.16, 0.19, '#e58a34'); zucca(k, -0.4, 0.13, 0.2, 0.16, '#c9622a', false); for (const [x, z, h] of [[0.26, 0.36, 0.14], [-0.2, 0.42, 0.1]]) { k.a(cil(0.03, 0.034, h, 12), PANNA, 'liscio', x, h / 2, z); fiammella(k, x, h + 0.05, z, 0.16); } })],
  sanmartino: ['Il cesto delle castagne', () => mobile(91, (k) => { cesto(k, 0.28); for (let i = 0; i < 30; i++) { const a = i * 2.4, r = 0.048 * Math.sqrt(i); k.a(palla(0.05, 10), k.varia('#7a4224', 0.05), 'liscio', Math.cos(a) * r, 0.33 - r * 0.25, Math.sin(a) * r, 0, a, 0, 1.1, 0.8, 0.9); } for (const [x, z, c, r] of [[0.42, 0.2, '#c9682c', 0.4], [0.36, 0.34, '#d99a34', 1.6], [-0.4, 0.26, '#a03f2a', 2.4]] as const) { k.qui = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-PI / 2, 0, r)).setPosition(x, 0.02, z); FIGURE.foglia(k, c); } })],
  compleanno: ['La torta di compleanno', () => mobile(93, (k) => {
    k.a(giro([[0.001, 0], [0.22, 0], [0.05, 0.05], [0.04, 0.46], [0.34, 0.5], [0.34, 0.53], [0.001, 0.53]], 28), '#f4ede2', 'liscio'); for (const [y, r, c] of [[0.53, 0.27, '#f0b6c4'], [0.71, 0.18, '#fbf3e0']] as const) { k.a(cil(r, r, 0.18, 30), c, 'liscio', 0, y + 0.09, 0); for (let i = 0; i < 14; i++) { const a = (i / 14) * PI * 2; k.a(palla(0.03, 10), '#fffaf0', 'liscio', Math.cos(a) * r, y + 0.185, Math.sin(a) * r); } }
    for (let i = 0; i < 5; i++) { const a = i * 1.257; k.a(cil(0.01, 0.01, 0.1, 8), ['#e58aa8', '#86c9bd', '#f2cd62'][i % 3], 'liscio', Math.cos(a) * 0.09, 0.94, Math.sin(a) * 0.09); fiammella(k, Math.cos(a) * 0.09, 1.01, Math.sin(a) * 0.09, 0.09); } pacco(k, 0.42, 0.24, 0.24, 0.2, '#86c9bd', PANNA, 0.4); pacco(k, -0.4, 0.26, 0.2, 0.24, '#f2cd62', '#e58aa8', -0.3);
  })],
};
/** «ha addobbato la casa per ...» */
export const PER_LA_FESTA: Record<FestaInCasa, string> = {
  natale: 'Natale', capodanno: 'Capodanno', befana: 'la Befana', carnevale: 'Carnevale', sanvalentino: 'San Valentino', donna: 'la festa della donna', pasqua: 'Pasqua',
  repubblica: 'la festa della Repubblica', ferragosto: 'Ferragosto', halloween: 'Halloween', sanmartino: 'San Martino', compleanno: 'il tuo compleanno',
};
