// Dentro le case: assi, stoffe, coccio e mattoni veri. Stesse misure e stessi posti dei mobili di sempre
// (gli animali ci dormono, mangiano e lavorano negli stessi punti), rifatti col cantiere.
import * as THREE from 'three';
import { fiammella, filone, frutto, pagnotta } from './attrezzi';
import { bastone, Cantiere, MATTONE, smusso } from './cantiere';
import { fogliame } from './verde';

type P3 = [number, number, number];
const PI = Math.PI, TRAVE = '#7a5538', ASSE = '#a97f52', CHIARO = '#c89e6c', FERRO = '#55535f', OTTONE = '#d9aa4e', PANNA = '#f4e8d2', COCCIO = '#c9764a';
const cil = (a: number, b: number, h: number, s = 16) => new THREE.CylinderGeometry(a, b, h, s), palla = (r: number, s = 16) => new THREE.SphereGeometry(r, s, Math.round(s * 0.7)), toro = (r: number, t: number, s = 24, arco = PI * 2) => new THREE.TorusGeometry(r, t, 7, s, arco);
const giro = (p: [number, number][], s = 20) => new THREE.LatheGeometry(p.map(([a, b]) => new THREE.Vector2(a, b)), s);
/** Costruisce e chiude un mobile in un gruppo solo. */
const mobile = (seme: number, fai: (k: Cantiere) => void) => { const k = new Cantiere(seme), g = new THREE.Group(); fai(k); g.add(...k.chiudi(99)); return g; };

/** Cuscino gonfio: largo w, alto h, profondo d. */
function cuscino(w: number, h: number, d: number) {
  const g = new THREE.SphereGeometry(1, 22, 14), p = g.attributes.position, f = (v: number, n: number) => Math.sign(v) * Math.abs(v) ** n;
  for (let i = 0; i < p.count; i++) { const x = f(p.getX(i), 0.5), z = f(p.getZ(i), 0.5), y = p.getY(i) * (1 - 0.35 * (x * z) ** 2); p.setXYZ(i, (x * w) / 2, (y * h) / 2, (z * d) / 2); }
  g.computeVertexNormals(); return g;
}
/** Una ciambella di rametti intrecciati (nidi, cestini). */
export function intreccio(k: Cantiere, r: number, spesso: number, y: number, colori: readonly string[], n = 34) {
  k.a(toro(r, spesso * 0.72, 28), '#5f452c', 'paglia', 0, y, 0, PI / 2, 0, 0);
  for (let i = 0; i < n; i++) {
    const a0 = k.tra(0, PI * 2), lungo = k.tra(0.9, 1.7), g0 = k.tra(0, PI * 2), gira = k.tra(1.2, 3) * (i % 2 ? 1 : -1), pt: P3[] = [];
    for (let j = 0; j <= 6; j++) { const t = j / 6, a = a0 + t * lungo, b = g0 + t * gira, s = spesso * (j === 0 || j === 6 ? k.tra(0.95, 1.3) : k.tra(0.78, 0.95)); pt.push([Math.cos(a) * (r + Math.cos(b) * s), y + Math.sin(b) * s, Math.sin(a) * (r + Math.cos(b) * s)]); }
    const t = spesso * k.tra(0.13, 0.22); k.metti(bastone(pt, [t * 0.6, t, t * 0.45], 5, 9), k.varia(k.uno(colori), 0.05), 'liscio');
  }
}
export const nidoNuovo = () => mobile(31, (k) => {
  k.a(giro([[0.001, 0.07], [0.45, 0.08], [0.75, 0.16]]), '#a98247', 'paglia'); intreccio(k, 0.75, 0.23, 0.15, ['#8d6a45', '#a98458', '#6f4f34', '#c2a06a', '#97774d'], 64);
  for (let i = 0; i < 40; i++) { const a = k.tra(0, 6.3), r = k.tra(0.1, 0.6), b = k.tra(0, 6.3), l = k.tra(0.12, 0.22); k.metti(bastone([[Math.cos(a) * r, 0.1, Math.sin(a) * r], [Math.cos(a) * r + Math.cos(b) * l * 0.5, 0.125, Math.sin(a) * r + Math.sin(b) * l * 0.5], [Math.cos(a) * r + Math.cos(b) * l, 0.11, Math.sin(a) * r + Math.sin(b) * l]], [0.008, 0.007], 4, 3), k.varia('#dcbc74', 0.06), 'liscio'); }
});
export const paloNuovo = () => mobile(17, (k) => { // il trespolo del corvo: un tronchetto storto coi suoi rami tagliati e il muschio al piede
  k.metti(bastone([[0.02, -0.05, 0], [0.03, 0.4, 0.02], [-0.03, 0.9, -0.01], [0, 1.585, 0]], [0.18, 0.13, 0.12, 0.13], 11, 14), '#7a583c', 'legno');
  k.a(cil(0.125, 0.125, 0.03, 14), '#d2a873', 'liscio', 0, 1.585, 0); for (const r of [0.04, 0.08]) k.a(toro(r, 0.005, 16), '#b08350', 'liscio', 0, 1.6, 0, PI / 2);
  k.metti(bastone([[0, 0.8, 0], [0.16, 0.92, 0.05], [0.24, 1.06, 0.07]], [0.05, 0.038, 0.032], 7, 6), '#7a583c', 'legno'); k.a(cil(0.031, 0.031, 0.012, 10), '#d2a873', 'liscio', 0.243, 1.064, 0.071, 0.1, 0, -0.45);
  for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.3; k.metti(bastone([[Math.cos(a) * 0.08, 0.16, Math.sin(a) * 0.08], [Math.cos(a) * 0.18, 0.05, Math.sin(a) * 0.18], [Math.cos(a) * 0.3, -0.02, Math.sin(a) * 0.3]], [0.055, 0.045, 0.02], 6, 5), '#6e4e35', 'legno'); }
});

/** Il ramo dove sta il corvo mentre racconta. */
export function ramoNuovo() {
  const g = mobile(41, (k) => { k.metti(bastone([[-1.5, -0.12, 0.05], [-0.7, -0.03, -0.02], [0, 0, 0], [0.8, 0.09, 0.03], [1.5, 0.2, -0.04]], [0.17, 0.14, 0.12, 0.09, 0.06], 11, 22), '#7a583c', 'legno'); k.metti(bastone([[0.6, 0.06, 0], [0.8, 0.28, 0.06], [1.05, 0.44, 0.04]], [0.06, 0.04, 0.018], 7, 8), '#7a583c', 'legno'); k.metti(bastone([[-0.75, -0.05, 0], [-0.95, 0.12, 0.08], [-1.1, 0.2, 0.12]], [0.05, 0.03, 0.012], 7, 6), '#7a583c', 'legno'); });
  for (const [x, y, z, r] of [[1.08, 0.46, 0.04, 0.24], [-1.12, 0.22, 0.12, 0.17], [1.35, 0.2, 0.05, 0.16]] as const) { const f = fogliaInterna(r, '#6f9f4e'); f.position.set(x, y, z); g.add(f); }
  return g;
}

// ---------- i banchi dei minigiochi

export const bancoTorta = (h: number) => mobile(43, (k) => {
  k.asse(1.56, 0.06, 1.06, CHIARO, 0, h - 0.02, 0); for (const x of [-0.68, 0.68]) for (const z of [-0.44, 0.44]) k.a(giro([[0.001, 0], [0.035, 0], [0.05, h * 0.25], [0.035, h * 0.5], [0.055, h * 0.75], [0.055, h - 0.04], [0.001, h - 0.04]], 12), ASSE, 'legno', x, 0, z);
  const g = new THREE.PlaneGeometry(2, 1.5, 80, 60).rotateX(-PI / 2), p = g.attributes.position, W = 0.8, D = 0.55; // la tovaglia che ricade dal bordo a pieghe
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), ox = Math.max(0, Math.abs(x) - W), oz = Math.max(0, Math.abs(z) - D), giu = Math.max(ox, oz), on = Math.min(1, giu * 8) * 0.018; p.setXYZ(i, Math.sign(x) * (Math.min(Math.abs(x), W) + (ox > 0 ? 0.02 + on * Math.sin(z * 26) : 0)), h + 0.025 - giu, Math.sign(z) * (Math.min(Math.abs(z), D) + (oz > 0 ? 0.02 + on * Math.sin(x * 26) : 0))); }
  g.computeVertexNormals(); k.metti(g, '#e58fa4', 'quadri');
});
/** L'alzatina e la torta con la glassa liscia e gli sbuffi di panna in basso. */
export const alzatinaVera = (r: number, h: number, base: string) => mobile(45, (k) => {
  k.a(giro([[0.001, 0], [r + 0.05, 0], [r + 0.11, 0.022], [r + 0.11, 0.03], [r + 0.04, 0.02], [0.001, 0.02]], 60), '#f6f1e6', 'liscio');
  k.a(giro([[r, 0.02], [r * 1.005, h * 0.5], [r, h - 0.015], [r - 0.012, h + 0.008], [r - 0.04, h + 0.02], [0.001, h + 0.02]], 60), base, 'liscio');
  for (let i = 0; i < 26; i++) { const a = (i / 26) * PI * 2; k.a(giro([[0.001, 0], [0.045, 0.004], [0.05, 0.022], [0.034, 0.045], [0.026, 0.05], [0.014, 0.07], [0.001, 0.08]], 10), '#fffaf0', 'liscio', Math.cos(a) * (r + 0.012), 0.02, Math.sin(a) * (r + 0.012)); }
});
export const tornioVero = (h: number) => mobile(47, (k) => { // il tornio a pedale: tre gambe, il volano di pietra, la ciotola dell'acqua
  for (const a of [0.6, 2.7, 4.8]) k.metti(bastone([[Math.cos(a) * 0.4, 0, Math.sin(a) * 0.4], [Math.cos(a) * 0.3, h - 0.1, Math.sin(a) * 0.3]], [0.045, 0.04], 8, 3), ASSE, 'legno'); k.a(cil(0.4, 0.4, 0.06, 32), CHIARO, 'legno', 0, h - 0.1, 0); k.a(cil(0.035, 0.035, h - 0.1, 10), FERRO, 'liscio', 0, (h - 0.1) / 2, 0); k.a(cil(0.29, 0.29, 0.07, 30), '#b3a792', 'pietra', 0, 0.13, 0);
  k.a(cil(0.13, 0.15, 0.4, 14), '#8a6244', 'legno', 0.62, 0.2, 0.05); k.a(cil(0.12, 0.12, 0.012, 14), '#d9ab72', 'liscio', 0.62, 0.405, 0.05); k.a(giro([[0.001, 0], [0.07, 0], [0.11, 0.07], [0.1, 0.07], [0.06, 0.015], [0.001, 0.015]]), COCCIO, 'liscio', 0.62, 0.41, 0.05); k.a(cil(0.092, 0.092, 0.006), '#8fbccb', 'liscio', 0.62, 0.465, 0.05); k.a(cuscino(0.09, 0.05, 0.07), '#e2b75a', 'stoffa', 0.68, 0.48, 0.1);
});

// ---------- la stanza ----------

/** Pavimento d'assi, zoccolo di sassi, perlinato in basso, travi e pilastro d'angolo. I muri dipinti li mette l'interno. */
export function stanzaVera(LX: number, LZ: number, ALTO: number, o: { terra: boolean; legno: string; perlina: string; pavimento?: string; piastrelle?: boolean }) {
  return mobile(5, (k) => {
    const X = LX * 2 + 0.3, Z = LZ * 2 + 0.3, x0 = -X / 2, z0 = -Z / 2;
    k.a(new THREE.BoxGeometry(X, 0.1, Z), '#4c3626', 'liscio', 0, -0.07, 0);
    if (o.terra) { // terra battuta con qualche lastra di pietra
      const g = new THREE.PlaneGeometry(X, Z, 40, 30).rotateX(-PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, 0.006 * Math.sin(p.getX(i) * 5 + p.getZ(i) * 3) - 0.008); g.computeVertexNormals(); k.metti(g, o.pavimento ?? '#b08a60', 'intonaco');
      for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 0.55 + 0.33 * Math.sqrt(i) * 1.7, x = 0.4 + Math.cos(a) * r * 1.25, z = 0.6 + Math.sin(a) * r; if (Math.abs(x) < LX - 0.3 && Math.abs(z) < LZ - 0.3) k.sasso(x, -0.03, z, k.tra(0.4, 0.62), 0.07, k.tra(0.32, 0.5), a); }
    } else if (o.piastrelle) { // piastrelle di coccio a scacchi, con la fuga in mezzo
      const n = 14, m = 10, w = X / n, d = Z / m, a = o.pavimento ?? '#d9a07a', b = '#' + new THREE.Color(a).lerp(new THREE.Color('#fffaf0'), 0.72).getHexString();
      for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) k.a(smusso(w - 0.014, 0.05, d - 0.014, 0.008), k.varia((i + j) % 2 ? a : b, 0.02), 'liscio', x0 + (i + 0.5) * w, -0.026, z0 + (j + 0.5) * d);
    } else {
      const file = 17, d = Z / file; for (let r = 0; r < file; r++) { let x = x0 - k.tra(0, 1.2); while (x < x0 + X) { const w = k.tra(1.3, 2.3), a = Math.max(x, x0), b = Math.min(x + w, x0 + X); if (b - a > 0.06) k.a(smusso(b - a - 0.012, 0.05, d - 0.012, 0.008), k.varia(o.pavimento ?? '#b98757', 0.05), 'legno', (a + b) / 2, -0.026, z0 + (r + 0.5) * d); x += w; } }
    }
    // lo zoccolo di pietra, dove la casa è tagliata
    for (const [y, h] of [[-0.12, 0.16], [-0.27, 0.16]]) { k.fila(x0, -z0 + 0.04, -x0, -z0 + 0.04, y, h, 0.16, 0.34); k.fila(-x0 + 0.04, z0, -x0 + 0.04, -z0, y, h, 0.16, 0.34); }
    k.asse(X + 0.16, 0.06, 0.16, o.legno, 0, -0.012, -z0 + 0.04); k.asse(0.16, 0.06, Z + 0.1, o.legno, -x0 + 0.04, -0.012, 0);
    // la testa dei muri tagliati
    k.asse(0.24, ALTO + 0.2, 0.2, o.legno, -x0 - 0.02, ALTO / 2 - 0.1, z0 + 0.04); k.asse(0.2, ALTO + 0.2, 0.24, o.legno, x0 + 0.04, ALTO / 2 - 0.1, -z0 - 0.02);
    if (!o.terra) { // perlinato a mezza parete
      const h = 1.0, n = Math.round(X / 0.2), m = Math.round(Z / 0.2);
      for (let i = 0; i < n; i++) k.a(smusso(X / n - 0.006, h, 0.03, 0.01), k.varia(o.perlina, 0.012), 'liscio', x0 + ((i + 0.5) * X) / n, h / 2, -LZ + 0.012);
      for (let i = 0; i < m; i++) k.a(smusso(0.03, h, Z / m - 0.006, 0.01), k.varia(o.perlina, 0.012), 'liscio', -LX + 0.012, h / 2, z0 + ((i + 0.5) * Z) / m);
      k.asse(X, 0.07, 0.08, o.legno, 0, h + 0.02, -LZ + 0.03); k.asse(0.08, 0.07, Z, o.legno, -LX + 0.03, h + 0.02, 0); k.asse(X, 0.15, 0.06, o.legno, 0, 0.075, -LZ + 0.035); k.asse(0.06, 0.15, Z, o.legno, -LX + 0.035, 0.075, 0);
    }
    // travi: il cordolo in cima e i travetti che spuntano, il pilastro nell'angolo
    k.asse(X + 0.35, 0.24, 0.3, o.legno, 0.05, ALTO + 0.06, -LZ - 0.05); k.asse(0.3, 0.24, Z + 0.35, o.legno, -LX - 0.05, ALTO + 0.06, 0.05); k.asse(0.2, ALTO, 0.2, o.legno, -LX + 0.07, ALTO / 2, -LZ + 0.07);
    if (!o.terra) for (let i = 0; i < 6; i++) k.asse(0.15, 0.17, 0.75, k.uno([o.legno, TRAVE]), -LX + 0.75 + i * 1.22, ALTO - 0.11, -LZ + 0.3);
    else {
      for (const [x, z, h, s] of [[-2.6, -LZ + 0.06, 1.25, 1], [-1.2, -LZ + 0.05, 0.8, -1], [2.6, -LZ + 0.06, 1.0, 1], [0.35, -LZ + 0.05, 0.55, 1], [-LX + 0.06, 1.4, 0.95, -1], [-LX + 0.05, -0.6, 1.35, 1], [-LX + 0.05, 0.5, 0.6, -1]] as const) {
        const lato = x < -LX + 0.1, f = (u: number, y: number): P3 => (lato ? [x + 0.03, y, z + u] : [x + u, y, z + 0.03]); k.metti(bastone([f(0, ALTO), f(0.08 * s, ALTO - h * 0.35), f(-0.06 * s, ALTO - h * 0.7), f(0.1 * s, ALTO - h)], [0.12, 0.085, 0.05, 0.012], 7, 12), '#7c5a3b', 'legno');
        k.metti(bastone([f(0.05 * s, ALTO - h * 0.3), f(0.26 * s, ALTO - h * 0.5), f(0.3 * s, ALTO - h * 0.75)], [0.05, 0.03, 0.008], 6, 7), '#84613f', 'legno');
      }
      for (const [x, y] of [[-3.1, 0.4], [-0.4, 1.0], [3.2, 0.7], [1.9, 1.3], [-1.9, 0.9]]) k.sasso(x, y, -LZ - 0.02, 0.36, 0.26, 0.2); for (const [z, y] of [[-1.6, 0.8], [0.4, 1.3], [1.9, 0.5]]) k.sasso(-LX - 0.02, y, z, 0.2, 0.28, 0.4);
    }
  });
}
/** Finestra di legno col davanzale e le tende a pieghe (il vetro col cielo lo mette l'interno). */
export function finestraVera(tenda: string, tonda: boolean) {
  return mobile(9, (k) => {
    if (tonda) { k.a(toro(0.66, 0.085, 32), '#8a6242', 'legno'); for (let i = 0; i < 14; i++) { const a = (i / 14) * PI * 2; k.sasso(Math.cos(a) * 0.82, Math.sin(a) * 0.82, -0.02, 0.2, 0.36, 0.16, 0, a); } k.asse(1.2, 0.05, 0.05, PANNA, 0, 0, 0.02); k.asse(0.05, 1.2, 0.05, PANNA, 0, 0, 0.02); return; }
    k.asse(1.66, 0.12, 0.13, '#8a6242', 0, 0.66, 0.02); for (const s of [-1, 1]) k.asse(0.12, 1.3, 0.12, '#8a6242', s * 0.76, 0, 0.02); k.asse(1.5, 0.1, 0.1, '#8a6242', 0, -0.62, 0.02); k.asse(1.8, 0.07, 0.34, CHIARO, 0, -0.7, 0.14);
    for (const x of [-0.24, 0.24]) k.a(smusso(0.035, 1.2, 0.04, 0.01), PANNA, 'liscio', x, 0, 0.01); for (const y of [-0.2, 0.2]) k.a(smusso(1.42, 0.035, 0.04, 0.01), PANNA, 'liscio', 0, y, 0.01);
    k.a(cil(0.022, 0.022, 2.5, 8), OTTONE, 'liscio', 0, 0.84, 0.16, 0, 0, PI / 2); for (const s of [-1, 1]) k.a(palla(0.045, 12), OTTONE, 'liscio', s * 1.26, 0.84, 0.16);
    for (const s of [-1, 1]) { // tende raccolte da un nastro
      const g = new THREE.PlaneGeometry(1, 1, 36, 18), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) + 0.5, v = 0.5 - p.getY(i), stretto = 1 - 0.55 * Math.exp(-(((v - 0.66) / 0.2) ** 2)); p.setXYZ(i, s * (1.2 - u * 0.52 * stretto), 0.82 - v * 1.62, 0.15 + 0.035 * Math.sin(u * 27) * (0.5 + 0.5 * stretto)); } if (s > 0) { const ix = g.index!.array; for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]; } g.computeVertexNormals(); k.metti(g, tenda, 'stoffa');
      k.a(smusso(0.28, 0.06, 0.1, 0.02), OTTONE, 'stoffa', s * 1.08, 0.82 - 0.66 * 1.62, 0.16);
      for (let i = 0; i < 5; i++) k.a(toro(0.035, 0.007, 10), OTTONE, 'liscio', s * (0.72 + i * 0.11), 0.84, 0.16, 0, PI / 2);
    }
  });
}
export function tappetoVero(a: string, b: string, r: number) { // treccia di stoffa a giri
  return mobile(3, (k) => { const n = 9, t = r / n; for (let i = 0; i < n; i++) k.a(toro(t * (i + 0.5), t * 0.54, 40), k.varia(i % 3 === 1 ? b : a, 0.02), 'stoffa', 0, 0.012, 0, PI / 2, 0, 0, 1, 1, 0.32); });
}

// ---------- i mobili ----------

const vasetto = (k: Cantiere, x: number, y: number, z: number, colore: string, s = 1) => { k.a(giro([[0.001, 0], [0.08, 0], [0.095, 0.03], [0.095, 0.17], [0.07, 0.2], [0.07, 0.23]], 14), colore, 'liscio', x, y, z, 0, 0, 0, s); k.a(cuscino(0.2, 0.06, 0.2), k.uno(['#e86a6a', '#f4e8d2', '#7fae6a']), 'quadri', x, y + 0.235 * s, z, 0, 0, 0, s); };
const libro = (k: Cantiere, x: number, y: number, z: number, h: number, colore: string, rz = 0, steso = false) => { const m = new THREE.Matrix4().makeRotationFromEuler(steso ? new THREE.Euler(0, rz, PI / 2) : new THREE.Euler(0, 0, rz)).setPosition(x, y, z); k.metti(smusso(0.05, h, h * 0.74, 0.008), colore, 'stoffa', m); k.metti(smusso(0.036, h * 0.94, h * 0.72, 0.004).translate(0, 0, 0.012), '#f2e8cf', 'liscio', m); };
const LIBRI = ['#3a6aa8', '#a83a3a', '#5a8a4a', '#d99a48', '#7a5a94', '#c98a7a'];
const scodella = (k: Cantiere, x: number, y: number, z: number, dentro: string) => { k.a(giro([[0.001, 0], [0.06, 0], [0.125, 0.075], [0.118, 0.08], [0.05, 0.02], [0.001, 0.02]]), '#e9ddc6', 'liscio', x, y, z); k.a(cil(0.1, 0.1, 0.01), dentro, 'liscio', x, y + 0.058, z); };

export const lettoVero = (coperta: string) => mobile(11, (k) => {
  const L = '#9c6c44'; for (const [x, h] of [[-1, 1.1], [1, 0.72]] as const) { for (const z of [-0.6, 0.6]) { k.a(giro([[0.001, 0], [0.06, 0], [0.06, h * 0.45], [0.045, h * 0.5], [0.06, h * 0.55], [0.055, h], [0.001, h]], 12), L, 'legno', x, 0, z); k.a(palla(0.075, 14), CHIARO, 'liscio', x, h + 0.05, z); }
    const n = 6; for (let i = 0; i < n; i++) { const z = ((i + 0.5) / n - 0.5) * 1.12, a = h - 0.2 + 0.2 * Math.cos((z / 0.6) * 1.5); k.asse(0.06, a - 0.2, 1.12 / n - 0.008, L, x, 0.2 + (a - 0.2) / 2, z); } }
  for (const z of [-0.58, 0.58]) k.asse(1.96, 0.2, 0.07, L, 0, 0.3, z);
  k.a(cuscino(1.94, 0.3, 1.16), '#fbf4e6', 'stoffa', 0, 0.42, 0);
  // coperta a toppe, ognuna gonfia per conto suo, che ricade ai lati
  const c = new THREE.Color(coperta), t = [coperta, '#f6ead2', '#' + c.clone().offsetHSL(0.04, -0.05, 0.12).getHexString(), '#' + c.clone().offsetHSL(-0.04, 0, -0.08).getHexString()];
  for (let i = 0; i < 5; i++) for (let j = -1; j < 5; j++) { const x = -0.24 + i * 0.26, bordo = j < 0 || j > 3, z = bordo ? (j < 0 ? -0.62 : 0.62) : -0.45 + j * 0.3; k.a(cuscino(0.285, 0.1, 0.33), k.varia(t[(i * 2 + j + 4) % 4], 0.015), 'stoffa', x, bordo ? 0.42 : 0.575, z, bordo ? Math.sign(j) * PI / 2 || PI / 2 : 0, 0, 0); }
  k.a(cuscino(0.2, 0.12, 1.2), '#fff8ea', 'stoffa', -0.42, 0.59, 0);
  k.a(cuscino(0.5, 0.24, 0.95), '#fffaf0', 'stoffa', -0.7, 0.63, 0, 0, 0, 0.18);
});
export const lettinoVero = (coperta: string, seme: number) => mobile(seme, (k) => {
  intreccio(k, 0.38, 0.13, 0.12, ['#8d6a45', '#a98458', '#7d8a4a', '#c2a06a'], 30); k.a(cuscino(0.66, 0.16, 0.66), coperta, 'stoffa', 0, 0.1, 0); k.a(cuscino(0.34, 0.12, 0.2), '#fffaf0', 'stoffa', 0, 0.19, -0.18);
});
export const tavoloVero = (h: number, sedie: boolean, tovaglia = '#d8584e', pasto = true) => mobile(13, (k) => {
  k.a(giro([[0.001, 0], [0.13, 0], [0.09, h * 0.2], [0.05, h * 0.3], [0.085, h * 0.55], [0.06, h * 0.8], [0.12, h - 0.06], [0.001, h - 0.06]], 16), ASSE, 'legno'); for (let i = 0; i < 4; i++) { const a = (i * PI) / 2 + 0.4; k.metti(bastone([[Math.cos(a) * 0.06, 0.16, Math.sin(a) * 0.06], [Math.cos(a) * 0.2, 0.09, Math.sin(a) * 0.2], [Math.cos(a) * 0.32, 0.03, Math.sin(a) * 0.32]], [0.045, 0.035, 0.04], 7, 5), ASSE, 'legno'); }
  k.a(cil(0.62, 0.62, 0.05, 32), CHIARO, 'legno', 0, h - 0.02, 0);
  const g = giro([[0.001, 0.045], [0.3, 0.045], [0.6, 0.045], [0.64, 0.03], [0.655, -0.03], [0.665, -0.1], [0.67, -0.17]], 72), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), giu = Math.max(0, 0.03 - y) / 0.2, a = Math.atan2(p.getZ(i), p.getX(i)), b = 1 + giu * 0.07 * Math.sin(a * 11 + Math.sin(a * 3)); p.setX(i, p.getX(i) * b); p.setZ(i, p.getZ(i) * b); if (giu > 0.9) p.setY(i, y - 0.03 * Math.cos(a * 4)); } g.computeVertexNormals();
  k.a(g, tovaglia, 'quadri', 0, h, 0);
  if (!pasto) { k.a(smusso(0.24, 0.008, 0.3, 0.003), '#fffaf0', 'liscio', -0.2, h + 0.05, -0.08, 0, 0.3); k.a(smusso(0.22, 0.008, 0.28, 0.003), '#f3e6c6', 'liscio', -0.24, h + 0.058, -0.02, 0, -0.1); k.a(cil(0.008, 0.008, 0.18, 6), '#d8584e', 'liscio', -0.05, h + 0.056, 0.05, PI / 2, 0, 0.6); k.a(giro([[0.001, 0], [0.05, 0], [0.06, 0.09], [0.053, 0.09], [0.001, 0.07]]), '#7fb0cf', 'liscio', 0.25, h + 0.045, 0.1); k.a(toro(0.03, 0.008, 12), '#7fb0cf', 'liscio', 0.32, h + 0.09, 0.1); }
  else { scodella(k, 0.28, h + 0.045, 0.12, '#e2a043'); scodella(k, -0.22, h + 0.045, -0.2, '#c9602e'); k.a(cuscino(0.13, 0.02, 0.05), CHIARO, 'legno', 0.42, h + 0.055, -0.08, 0, 0.7, 0); }
  if (!sedie) { for (const a of [0.7, 2.7, 4.6]) { k.a(cil(0.17, 0.2, 0.2, 14), '#8a6244', 'legno', Math.cos(a) * 0.95, 0.1, Math.sin(a) * 0.95); k.a(cil(0.16, 0.16, 0.015, 14), '#d9ab72', 'liscio', Math.cos(a) * 0.95, 0.205, Math.sin(a) * 0.95); } return; }
  for (const a of [0.6, 2.6]) {
    const prima = k.qui; k.qui = new THREE.Matrix4().makeRotationY(-a - PI / 2).setPosition(Math.cos(a) * 0.95, 0, Math.sin(a) * 0.95);
    for (const x of [-0.18, 0.18]) { k.metti(bastone([[x * 1.12, 0, 0.2], [x, 0.41, 0.17]], [0.022, 0.027], 7, 3), ASSE, 'legno'); k.metti(bastone([[x * 1.12, 0, -0.22], [x, 0.42, -0.18], [x, 0.7, -0.2], [x * 0.95, 0.98, -0.25]], [0.022, 0.028, 0.024, 0.022], 7, 8), ASSE, 'legno'); k.metti(bastone([[x, 0.18, 0.18], [x, 0.19, -0.19]], [0.014, 0.014], 6, 2), ASSE, 'legno'); }
    k.a(smusso(0.46, 0.045, 0.44, 0.02), CHIARO, 'legno', 0, 0.42, 0); k.a(cuscino(0.4, 0.07, 0.38), tovaglia, 'stoffa', 0, 0.455, 0.01); for (const y of [0.62, 0.76, 0.91]) k.metti(bastone([[-0.18, y, -0.2], [0, y + 0.01, -0.245], [0.18, y, -0.2]], [0.028, 0.032, 0.028], 7, 6), CHIARO, 'legno');
    k.qui = prima;
  }
});
export const cucinaVera = () => mobile(15, (k) => { // la stufa di mattoni, il fuoco dalla parte della stanza (+x)
  k.muro(0.74, 0.84, 1.16, 0, MATTONE, 'mattoni', { pancia: 0, gronda: 0.1 }); for (let i = 0; i < 4; i++) k.sasso(0.36, 0.05, -0.45 + i * 0.3, 0.14, 0.1, 0.31);
  k.a(smusso(0.86, 0.06, 1.26, 0.02), '#d9cbb0', 'pietra', 0, 0.87, 0); k.a(smusso(0.6, 0.025, 0.62, 0.01), '#3c3a44', 'liscio', 0.04, 0.91, 0.2); for (const z of [0.06, 0.36]) k.a(toro(0.11, 0.008, 18), '#5b5964', 'liscio', 0.05, 0.925, z, PI / 2);
  const s = new THREE.Shape(); s.moveTo(-0.23, 0); s.lineTo(0.23, 0); s.lineTo(0.23, 0.2); s.absarc(0, 0.2, 0.23, 0, PI, false); s.lineTo(-0.23, 0); k.a(new THREE.ShapeGeometry(s, 12), '#241612', 'liscio', 0.392, 0.16, 0.05, 0, PI / 2, 0);
  for (let i = 0; i <= 6; i++) { const a = PI * (i / 6); k.sasso(0.38, 0.36 + Math.sin(a) * 0.29, 0.05 - Math.cos(a) * 0.29, 0.12, 0.16, 0.13, 0, 0, '#c9bca3'); }
  for (let i = 0; i < 7; i++) k.a(new THREE.IcosahedronGeometry(0.05, 0), k.uno(['#ff7a24', '#ff5a14', '#ffa53a']), 'brace', 0.41, 0.2 + (i % 2) * 0.03, 0.05 + (i - 3) * 0.055, i, i, 0); fiammella(k, 0.42, 0.32, 0.0, 0.32); fiammella(k, 0.425, 0.3, 0.12, 0.24);
  // pentolone di rame che sobbolle, brocca, tagliere
  k.a(giro([[0.001, 0], [0.18, 0], [0.225, 0.07], [0.22, 0.24], [0.235, 0.26], [0.21, 0.26], [0.2, 0.2], [0.001, 0.2]], 24), '#b96a3e', 'liscio', 0.05, 0.93, 0.2); k.a(cil(0.2, 0.2, 0.01, 20), '#e0913a', 'liscio', 0.05, 1.15, 0.2); for (const z of [-0.03, 0.43]) k.a(toro(0.045, 0.012, 12), OTTONE, 'liscio', 0.05, 1.12, z, 0, 0, 0); k.metti(bastone([[0.08, 1.14, 0.22], [0.16, 1.32, 0.12], [0.2, 1.42, 0.06]], [0.016, 0.014], 6, 4), CHIARO, 'legno');
  k.a(giro([[0.001, 0], [0.07, 0], [0.095, 0.08], [0.06, 0.18], [0.075, 0.23], [0.06, 0.23], [0.001, 0.15]], 16), '#8fb3c9', 'liscio', -0.12, 0.9, -0.42); k.a(toro(0.06, 0.013, 12, PI), '#8fb3c9', 'liscio', -0.12, 1.02, -0.51, 0, PI / 2, PI / 2); k.asse(0.26, 0.025, 0.3, CHIARO, 0.2, 0.915, -0.4, 0, 0.2, 0); frutto(k, 0.2, 0.96, -0.36, 0.045, '#d8483a'); frutto(k, 0.14, 0.955, -0.45, 0.04, '#e58a34');
  // la mensola coi piatti, i mestoli appesi, l'aglio
  k.asse(0.3, 0.045, 1.3, ASSE, -0.24, 1.85, 0); for (const z of [-0.5, 0.5]) k.metti(bastone([[-0.38, 1.6, z], [-0.3, 1.68, z], [-0.14, 1.83, z]], [0.022, 0.022], 6, 4), TRAVE, 'legno');
  for (const [i, z] of [-0.42, -0.14, 0.14].entries()) { k.a(giro([[0.001, 0.012], [0.09, 0.012], [0.14, 0.03], [0.14, 0.022], [0.09, 0], [0.001, 0]], 22), ['#f1e6d0', '#a9c4d4', '#f1e6d0'][i], 'liscio', -0.33, 2.01, z, 0, 0, -1.32); k.a(toro(0.09, 0.005, 20), '#5f86a8', 'liscio', -0.312, 2.013, z, 0, PI / 2 - 0.02, 0); } vasetto(k, -0.24, 1.87, 0.45, '#d8a04a', 0.8);
  k.a(cil(0.01, 0.01, 1.1, 6), FERRO, 'liscio', -0.2, 1.72, 0, PI / 2); for (const [i, z] of [-0.4, -0.22, -0.04].entries()) { k.a(cil(0.008, 0.008, 0.26, 6), i % 2 ? OTTONE : FERRO, 'liscio', -0.2, 1.58, z); k.a(palla(0.05, 12), i % 2 ? OTTONE : FERRO, 'liscio', -0.2, 1.44, z, 0, 0, 0, 0.5, 1, 1); } for (let i = 0; i < 5; i++) k.a(palla(0.038, 10), '#efe4d2', 'liscio', -0.2 + (i % 2) * 0.03, 1.66 - i * 0.055, 0.22 + (i % 2) * 0.03);
});
const SUL_BANCO: Record<string, (k: Cantiere) => void> = {
  pane: (k) => { k.asse(0.6, 0.03, 0.4, CHIARO, -0.25, 0.865, 0.02); for (const [i, [x, z]] of ([[-0.42, -0.05], [-0.2, 0.1], [-0.12, -0.12]] as const).entries()) pagnotta(k, x, 0.94, z, 1.1, i); filone(k, 0.3, 0.91, 0.02, PI / 2, 0.3); filone(k, 0.44, 0.91, 0.02, PI / 2, 0.2); },
  dolci: (k) => { k.a(giro([[0.001, 0], [0.16, 0], [0.04, 0.03], [0.03, 0.12], [0.24, 0.15], [0.24, 0.17], [0.001, 0.17]], 24), '#e6f0ee', 'liscio', -0.2, 0.85, 0); k.a(cil(0.19, 0.19, 0.14, 26), '#e8b0b8', 'liscio', -0.2, 1.09, 0); k.a(toro(0.17, 0.03, 26), '#fff6e8', 'liscio', -0.2, 1.165, 0, PI / 2); for (let i = 0; i < 6; i++) k.a(palla(0.03, 10), '#c9333a', 'liscio', -0.2 + Math.cos(i * 1.05) * 0.12, 1.19, Math.sin(i * 1.05) * 0.12); for (let i = 0; i < 4; i++) { const x = 0.24 + (i % 2) * 0.17, z = -0.08 + Math.floor(i / 2) * 0.18; k.a(cil(0.06, 0.045, 0.07, 14), '#b9793e', 'stoffa', x, 0.885, z); k.a(palla(0.065, 12), k.uno(['#f4c6d0', '#f6ead2', '#8a5a3a']), 'liscio', x, 0.93, z, 0, 0, 0, 1, 0.75, 1); } },
  libri: (k) => { for (let i = 0; i < 6; i++) libro(k, -0.55 + i * 0.062, 0.99, -0.1, 0.26 + (i % 3) * 0.02, LIBRI[i], i === 5 ? -0.2 : 0); k.a(smusso(0.38, 0.02, 0.28, 0.008), '#7a4a34', 'stoffa', 0.2, 0.86, 0.08, 0, 0.15, 0); for (const s of [-1, 1]) k.a(cuscino(0.18, 0.05, 0.25), '#f6ecd4', 'liscio', 0.2 + s * 0.09, 0.88, 0.08 - s * 0.014, 0, 0.15, 0); k.a(giro([[0.001, 0], [0.045, 0], [0.05, 0.05], [0.02, 0.07], [0.02, 0.09]], 12), '#3a4a6a', 'liscio', 0.55, 0.85, -0.1); k.metti(bastone([[0.55, 0.92, -0.1], [0.6, 1.08, -0.12], [0.68, 1.2, -0.12]], [0.006, 0.022, 0.004], 5, 6), '#f4efe2', 'stoffa'); },
  frutta: (k) => { for (const [x, col] of [[-0.42, '#d8483a'], [0.05, '#e58a34'], [0.5, '#8aa84a']] as const) { for (const z of [-0.16, 0.16]) k.asse(0.4, 0.12, 0.02, ASSE, x, 0.91, z); for (const q of [-0.2, 0.2]) k.asse(0.02, 0.12, 0.32, ASSE, x + q, 0.91, 0); for (let i = 0; i < 9; i++) frutto(k, x - 0.12 + (i % 3) * 0.12, 0.93 + (i === 4 ? 0.04 : 0), -0.1 + Math.floor(i / 3) * 0.1, 0.055, col); } },
  pozioni: (k) => { for (const [i, col] of ['#7fae6a', '#c98a4a', '#8f7ac0', '#d8705a'].entries()) { const x = -0.5 + i * 0.22; k.a(giro([[0.001, 0], [0.07, 0], [0.085, 0.06], [0.07, 0.13], [0.025, 0.17], [0.025, 0.23], [0.035, 0.24]], 14), col, 'liscio', x, 0.85, -0.12 + (i % 2) * 0.12); k.a(cil(0.022, 0.018, 0.05, 8), CHIARO, 'legno', x, 1.1, -0.12 + (i % 2) * 0.12); } k.a(giro([[0.001, 0], [0.08, 0], [0.06, 0.03], [0.13, 0.13], [0.115, 0.13], [0.05, 0.05], [0.001, 0.05]], 18), '#cfc5b2', 'pietra', 0.45, 0.85, 0.05); k.metti(bastone([[0.44, 0.92, 0.05], [0.56, 1.1, 0.02]], [0.028, 0.02], 7, 3), '#cfc5b2', 'pietra'); },
  attrezzi: (k) => { k.asse(0.46, 0.16, 0.03, '#b0553a', -0.3, 0.93, -0.12); k.asse(0.46, 0.16, 0.03, '#b0553a', -0.3, 0.93, 0.12); for (const x of [-0.52, -0.08]) k.asse(0.03, 0.26, 0.24, '#b0553a', x, 0.97, 0); k.a(cil(0.016, 0.016, 0.46, 8), CHIARO, 'legno', -0.3, 1.07, 0, 0, 0, PI / 2); for (let i = 0; i < 4; i++) k.metti(bastone([[-0.45 + i * 0.09, 0.9, 0], [-0.46 + i * 0.1, 1.06, 0.05]], [0.014, 0.018], 6, 2), k.uno([CHIARO, FERRO, OTTONE]), 'liscio'); k.a(cil(0.016, 0.018, 0.34, 8), CHIARO, 'legno', 0.32, 0.87, 0.1, 0, 0.5, PI / 2); k.a(smusso(0.07, 0.07, 0.17, 0.015), FERRO, 'liscio', 0.46, 0.885, 0.02, 0, 0.5, 0); for (let i = 0; i < 3; i++) k.a(new THREE.TorusGeometry(0.05, 0.009, 6, 20, 5), '#e0b988', 'liscio', 0.15 + i * 0.1, 0.862, -0.18 + (i % 2) * 0.05, PI / 2, 0, i); },
};
const CHE_BANCO: Record<string, string> = { fornaio: 'pane', mugnaio: 'pane', pasticcere: 'dolci', gelataio: 'dolci', bibliotecario: 'libri', maestro: 'libri', cantastorie: 'libri', postino: 'libri', capovillaggio: 'libri', astronomo: 'libri', esploratore: 'libri', fruttivendolo: 'frutta', contadino: 'frutta', mercante: 'frutta', cuoco: 'frutta', locandiere: 'frutta', giardiniere: 'frutta', guaritore: 'pozioni', apicoltore: 'pozioni', mesticheria: 'pozioni', lattaio: 'pozioni' };
export const bancoVero = (mestiere: string) => mobile(19, (k) => {
  for (let i = 0; i < 4; i++) k.asse(1.64, 0.07, 0.2, k.uno([ASSE, CHIARO]), 0, 0.815, -0.3 + i * 0.2); for (const x of [-0.7, 0.7]) for (const z of [-0.3, 0.3]) k.asse(0.1, 0.78, 0.1, TRAVE, x, 0.39, z); k.asse(1.42, 0.11, 0.05, TRAVE, 0, 0.7, 0.33); k.asse(1.42, 0.04, 0.6, ASSE, 0, 0.26, 0); for (const x of [-0.7, 0.7]) k.asse(0.06, 0.1, 0.56, TRAVE, x, 0.7, 0);
  // sotto: una cesta, una cassetta e un sacchetto
  const p = k.qui; k.qui = new THREE.Matrix4().makeTranslation(-0.38, 0.32, 0); for (let i = 0; i < 4; i++) intreccio(k, 0.17 + i * 0.008, 0.035, i * 0.055, ['#b98f58', '#caa368', '#9c7547'], 9); k.a(cuscino(0.34, 0.14, 0.34), '#e9dcc2', 'stoffa', 0, 0.2, 0); k.qui = p;
  k.asse(0.42, 0.24, 0.34, CHIARO, 0.32, 0.41, 0); for (const y of [0.36, 0.46]) k.asse(0.43, 0.02, 0.35, TRAVE, 0.32, y, 0);
  SUL_BANCO[CHE_BANCO[mestiere] ?? 'attrezzi'](k);
});
export const cassaVera = () => mobile(21, (k) => {
  for (let i = 0; i < 3; i++) { k.asse(0.9, 0.14, 0.04, '#d99a4e', 0, 0.09 + i * 0.145, 0.28); k.asse(0.9, 0.14, 0.04, '#d99a4e', 0, 0.09 + i * 0.145, -0.28); for (const x of [-0.43, 0.43]) k.asse(0.04, 0.14, 0.54, '#d99a4e', x, 0.09 + i * 0.145, 0); } for (const x of [-0.42, 0.42]) for (const z of [-0.27, 0.27]) k.asse(0.07, 0.48, 0.07, TRAVE, x, 0.24, z); k.asse(0.94, 0.04, 0.5, '#c98a44', 0, 0.62, -0.42, -1.2);
  k.a(palla(0.15), '#d8584e', 'liscio', -0.22, 0.48, 0.05); k.a(toro(0.15, 0.012, 24), '#f6ead2', 'liscio', -0.22, 0.48, 0.05, 0.5, 0.3, 0); k.a(smusso(0.2, 0.2, 0.2, 0.02), '#86b06a', 'liscio', 0.1, 0.47, 0.1, 0.3, 0.6, 0.1); k.a(smusso(0.17, 0.17, 0.17, 0.02), '#7fb0cf', 'liscio', 0.28, 0.5, -0.06, 0.1, 0.2, 0.4);
  k.a(palla(0.085, 14), '#c89a66', 'stoffa', 0.02, 0.6, -0.1); for (const s of [-1, 1]) k.a(palla(0.035, 10), '#c89a66', 'stoffa', 0.02 + s * 0.065, 0.67, -0.1); k.a(palla(0.04, 10), '#efd8b4', 'stoffa', 0.02, 0.585, -0.03); for (const s of [-1, 1]) k.a(palla(0.011, 8), '#2a1c18', 'liscio', 0.02 + s * 0.03, 0.62, -0.022);
});
export const palloneVero = (r = 0.2) => mobile(23, (k) => { const s = ['#d8584e', '#f6ead2']; for (let i = 0; i < 8; i++) k.a(new THREE.SphereGeometry(r, 5, 14, (i * PI) / 4, PI / 4), s[i % 2], 'liscio', 0, r, 0, 0.5, 0, 0.3); });
/** Cornice di legno attorno a un quadretto largo l. */
export const corniceVera = (l: number, h = l) => mobile(25, (k) => { for (const s of [-1, 1]) { k.asse(l + 0.08, 0.05, 0.05, '#8a6040', 0, (s * h) / 2, 0.015); k.asse(0.05, h, 0.05, '#8a6040', (s * l) / 2, 0, 0.015); } });

/** Il mobile del carattere. Per chi ha pezzi che si muovono (il disco del grammofono) il secondo pezzo è quello che gira. */
export function arredoVero(arr: string): THREE.Group | null {
  const fai: Record<string, (k: Cantiere) => void> = {
    telescopio: (k) => {
      for (const a of [0.5, 2.6, 4.7]) k.metti(bastone([[Math.cos(a) * 0.42, 0, Math.sin(a) * 0.42], [Math.cos(a) * 0.05, 1.12, Math.sin(a) * 0.05]], [0.022, 0.03], 7, 3), ASSE, 'legno'); k.a(toro(0.2, 0.012, 20), OTTONE, 'liscio', 0, 0.6, 0, PI / 2); k.a(palla(0.075), OTTONE, 'liscio', 0, 1.15, 0);
      const p = k.qui; k.qui = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-0.6, 0, 0.5)).setPosition(0, 1.27, 0); k.a(cil(0.1, 0.1, 0.62, 20), '#34507e', 'liscio', 0, 0.12, 0); k.a(cil(0.075, 0.075, 0.4, 18), '#34507e', 'liscio', 0, -0.36, 0); k.a(cil(0.05, 0.05, 0.14, 14), OTTONE, 'liscio', 0, -0.62, 0); for (const [y, r] of [[0.43, 0.115], [-0.18, 0.108], [-0.54, 0.083], [0.1, 0.106]]) k.a(cil(r, r, 0.045, 20), OTTONE, 'liscio', 0, y, 0); k.a(cil(0.09, 0.09, 0.01, 20), '#bfe0ee', 'liscio', 0, 0.455, 0); k.qui = p;
      k.asse(0.44, 0.02, 0.32, '#e9d9b0', 0.62, 0.02, 0.4, 0, 0.4, 0); libro(k, 0.6, 0.06, -0.1, 0.3, '#3a4a8a', 0.5, true); libro(k, 0.6, 0.11, -0.1, 0.26, '#a83a3a', 0.2, true);
    },
    scaffale: (k) => {
      for (const x of [-0.68, 0.68]) k.asse(0.06, 2.2, 0.4, ASSE, x, 1.1, 0); k.a(smusso(1.34, 2.16, 0.03), '#7a5538', 'assi', 0, 1.1, -0.18); k.asse(1.52, 0.08, 0.46, TRAVE, 0, 2.22, 0.01); k.asse(1.46, 0.12, 0.42, TRAVE, 0, 0.06, 0);
      const col = ['#d8584e', '#e2b045', '#86b06a', '#7fb0cf', '#a98ac8']; for (let r = 0; r < 4; r++) { k.asse(1.32, 0.04, 0.38, CHIARO, 0, 0.25 + r * 0.5, 0.01); for (let i = 0; i < 5; i++) { if (r === 1 && i > 2) libro(k, -0.52 + i * 0.26, 0.4 + r * 0.5, 0.02, 0.24, col[i], 0.1); else vasetto(k, -0.52 + i * 0.26, 0.27 + r * 0.5, 0.05, col[(r + i) % 5], k.tra(0.85, 1.1)); } }
    },
    cuscinone: (k) => {
      const g = new THREE.SphereGeometry(0.85, 32, 20), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), r = Math.hypot(x, z) / 0.85; p.setXYZ(i, x * (1.05 + 0.02 * Math.sin(a * 7)), y * 0.42 - Math.max(0, y) * 0.32 * Math.exp(-r * r * 4) + 0.02 * Math.sin(a * 6 + r * 5), z * 0.98); } g.computeVertexNormals(); k.a(g, '#a98cc4', 'stoffa', 0, 0.31, 0);
      const c = new THREE.PlaneGeometry(0.95, 0.8, 16, 14).rotateX(-PI / 2), q = c.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i) + 0.42, z = q.getZ(i) + 0.22, r = Math.hypot(x, z) / 0.88; q.setXYZ(i, x, Math.max(0.03, 0.31 + 0.37 * Math.sqrt(Math.max(0, 1 - r * r)) + 0.012 * Math.sin(x * 22)), z); } c.computeVertexNormals(); k.metti(c, '#f0c4cf', 'quadri');
      k.a(cuscino(0.42, 0.18, 0.36), '#f6ead2', 'stoffa', -0.42, 0.62, -0.25, 0.4, 0.4, 0.2); k.a(giro([[0.001, 0], [0.14, 0], [0.18, 0.1], [0.17, 0.2], [0.15, 0.2], [0.14, 0.06], [0.001, 0.06]]), '#d9a545', 'liscio', 0.95, 0, 0.6); for (let i = 0; i < 5; i++) k.a(cil(0.07, 0.07, 0.025, 14), '#c08850', 'stoffa', 0.95 + Math.cos(i * 1.3) * 0.05, 0.12 + i * 0.026, 0.6 + Math.sin(i * 1.3) * 0.05, 0.2, 0, 0.1);
    },
    attrezzi: (k) => {
      k.a(cil(0.028, 0.028, 0.95, 10), FERRO, 'liscio', 0, 0.2, 0.2, 0, 0, PI / 2); for (const s of [-1, 1]) { k.a(palla(0.19), '#a87446', 'legno', s * 0.45, 0.19, 0.2, 0, 0, 0, 0.9, 1, 0.9); k.a(giro([[0.2, 0], [0.21, 0.04], [0.17, 0.12], [0.06, 0.17], [0.001, 0.18]]), '#6f4c32', 'stoffa', s * 0.45, 0.26, 0.2); k.a(cil(0.012, 0.016, 0.07, 6), TRAVE, 'legno', s * 0.45, 0.46, 0.2, 0, 0, 0.2); }
      k.a(cuscino(1.15, 0.07, 0.66), '#7fa866', 'stoffa', -0.5, 0.035, 0.8); k.a(cil(0.07, 0.07, 0.64, 16), '#97bd7c', 'stoffa', 0.07, 0.09, 0.8, PI / 2); for (let i = 0; i < 4; i++) k.a(toro(0.16 + i * 0.012, 0.014, 22), i % 2 ? '#d8584e' : '#f1e2c4', 'stoffa', 0.62, 0.03 + i * 0.02, -0.15, PI / 2 + 0.06 * i, 0, 0); for (const s of [-1, 1]) k.a(cil(0.02, 0.024, 0.16, 8), CHIARO, 'legno', 0.62 + s * 0.12, 0.12, -0.1, 0.3, 0, s * 1.2);
    },
    dondolo: (k) => {
      const L = '#8f6240'; for (const s of [-1, 1]) { const x = s * 0.38; k.metti(bastone([[x, 0.13, -0.66], [x, 0.035, -0.3], [x, 0.03, 0.1], [x, 0.09, 0.55]], [0.03, 0.036, 0.03], 8, 12), L, 'legno'); k.metti(bastone([[x, 0.05, 0.28], [x, 0.45, 0.3], [x, 0.72, 0.31]], [0.028, 0.032, 0.028], 7, 4), L, 'legno'); k.metti(bastone([[x, 0.05, -0.28], [x, 0.5, -0.3], [x, 1.0, -0.38], [x * 0.92, 1.4, -0.48]], [0.028, 0.034, 0.03, 0.03], 7, 8), L, 'legno'); k.metti(bastone([[x, 0.74, 0.38], [x, 0.76, 0], [x, 0.78, -0.33]], [0.045, 0.036, 0.03], 8, 5), CHIARO, 'legno'); }
      k.asse(0.78, 0.05, 0.62, ASSE, 0, 0.45, 0); k.a(cuscino(0.72, 0.14, 0.58), '#b0564a', 'stoffa', 0, 0.52, 0.02); for (let i = 0; i < 5; i++) k.metti(bastone([[-0.28 + i * 0.14, 0.5, -0.31], [-0.27 + i * 0.135, 1.36, -0.46]], [0.018, 0.018], 6, 3), CHIARO, 'legno'); k.metti(bastone([[-0.4, 1.36, -0.47], [0, 1.47, -0.48], [0.4, 1.36, -0.47]], [0.045, 0.055, 0.045], 8, 8), L, 'legno'); k.a(cuscino(0.5, 0.42, 0.14), '#d8b06a', 'quadri', 0, 0.82, -0.28, -0.15, 0, 0);
      const p = k.qui; k.qui = new THREE.Matrix4().makeTranslation(0.88, 0.03, 0.35); for (let i = 0; i < 5; i++) intreccio(k, 0.19 + i * 0.012, 0.035, i * 0.05, ['#b98f58', '#caa368', '#9c7547'], 9); for (const [i, c] of ['#d8584e', '#86b06a', '#7fb0cf'].entries()) { const x = Math.cos(i * 2.1) * 0.09, z = Math.sin(i * 2.1) * 0.09; k.a(palla(0.1), c, 'stoffa', x, 0.26, z); for (let j = 0; j < 5; j++) k.a(toro(0.098, 0.009, 16), k.varia(c, 0.05), 'stoffa', x, 0.26, z, j * 0.6 + i, j * 0.9, 0); } k.metti(bastone([[0, 0.25, 0], [0.12, 0.55, 0.05]], [0.008, 0.008], 5, 2), CHIARO, 'legno'); k.qui = p;
    },
    vetrina: (k) => {
      for (const x of [-0.62, 0.62]) k.asse(0.07, 1.9, 0.45, '#7a5232', x, 0.95, 0); k.a(smusso(1.2, 1.86, 0.03), '#5e3f2a', 'assi', 0, 0.95, -0.2); k.asse(1.42, 0.09, 0.52, '#7a5232', 0, 1.94, 0.01); k.asse(1.36, 0.16, 0.48, '#7a5232', 0, 0.08, 0); k.a(cil(0.1, 0.12, 0.05, 12), OTTONE, 'liscio', 0, 2.01, 0);
      for (let r = 0; r < 3; r++) k.asse(1.18, 0.035, 0.4, CHIARO, 0, 0.4 + r * 0.53, 0); const y = (r: number) => 0.42 + r * 0.53;
      // sassi e cristalli, conchiglie, una farfalla sotto vetro, un uovo, una foglia
      for (const [x, r, c] of [[-0.4, 0, '#9ab7d8'], [0.36, 2, '#c79ad8'], [0, 1, '#8fc7a8']] as const) for (let i = 0; i < 5; i++) k.a(new THREE.ConeGeometry(0.035, k.tra(0.12, 0.24), 6), k.varia(c, 0.05), 'liscio', x + Math.cos(i * 1.3) * 0.05, y(r) + 0.08, Math.sin(i * 1.3) * 0.05, Math.sin(i * 1.3) * 0.4, 0, -Math.cos(i * 1.3) * 0.4);
      for (const [x, r] of [[0, 0], [-0.38, 2]]) { k.a(giro([[0.001, 0], [0.09, 0.01], [0.11, 0.05], [0.05, 0.12], [0.001, 0.15]], 12), '#e8c0a8', 'liscio', x, y(r), 0); k.a(toro(0.075, 0.016, 14), '#f0d4c0', 'liscio', x, y(r) + 0.07, 0, PI / 2); } k.a(palla(0.09), '#efe4cc', 'liscio', 0.38, y(0) + 0.11, 0, 0, 0, 0, 1, 1.3, 1); k.a(cil(0.07, 0.08, 0.03), TRAVE, 'legno', 0.38, y(0) + 0.015, 0); k.sasso(-0.38, y(1) + 0.07, 0, 0.2, 0.14, 0.16); k.sasso(0.38, y(1) + 0.06, 0, 0.16, 0.12, 0.16, 0.5, 0, '#c98a6a');
      for (const s of [-1, 1]) for (const g of [1, -1]) k.a(palla(0.07, 12), g > 0 ? '#e0913a' : '#d8705a', 'liscio', s * 0.06, y(2) + 0.17 + g * 0.045, 0.02, 0, 0, s * g * 0.5, 1, g > 0 ? 1 : 0.8, 0.12); k.a(smusso(0.34, 0.32, 0.02), '#f4ecd8', 'liscio', 0, y(2) + 0.16, -0.01);
      for (const s of [-1, 0, 1]) k.asse(0.045, 1.74, 0.035, '#8a6040', s * 0.58, 1.02, 0.22); for (const q of [0.17, 1.87]) k.asse(1.18, 0.05, 0.035, '#8a6040', 0, q, 0.22); k.a(palla(0.02, 8), OTTONE, 'liscio', 0.06, 1.0, 0.25); k.a(toro(0.12, 0.02, 24), OTTONE, 'liscio', 0.78, 0.17, 0.34, -0.4, 0.3, 0); k.a(cil(0.018, 0.022, 0.18, 8), TRAVE, 'legno', 0.84, 0.03, 0.42, 1.2, 0, 0.5);
    },
    piante: (k) => {
      for (const [x, z, s] of [[0, 0, 1.75], [0.62, 0.3, 1.35], [-0.52, 0.28, 1.25], [0.22, 0.68, 0.85]]) { k.coccio(x, z, s, 0.02, k.uno([COCCIO, '#b9603a', '#8fb3a8'])); k.a(cil(0.13 * s, 0.13 * s, 0.02), '#4a3426', 'pietra', x, 0.22 * s, z); k.a(giro([[0.001, 0], [0.17 * s, 0], [0.2 * s, 0.035]], 18), '#b9603a', 'liscio', x, 0, z); }
      k.metti(bastone([[0, 0.35, 0], [0.04, 0.7, 0.02], [-0.02, 1.05, 0]], [0.035, 0.026, 0.02], 7, 6), '#7a5538', 'legno'); // annaffiatoio di latta
      k.a(giro([[0.001, 0], [0.14, 0], [0.12, 0.22], [0.1, 0.22]], 18), '#7fa9c0', 'liscio', -0.9, 0, 0.62); k.metti(bastone([[-0.8, 0.07, 0.62], [-0.68, 0.16, 0.62], [-0.6, 0.27, 0.62]], [0.026, 0.018, 0.02], 7, 5), '#7fa9c0', 'liscio'); k.a(cil(0.05, 0.02, 0.05), '#7fa9c0', 'liscio', -0.585, 0.285, 0.62, 0, 0, -0.7); k.a(toro(0.1, 0.012, 16, PI), '#7fa9c0', 'liscio', -0.95, 0.2, 0.62, 0, 0, 0.5);
    },
  };
  if (arr === 'grammofono') {
    const g = mobile(27, (k) => {
      const L = '#8a5236'; k.a(smusso(0.7, 0.62, 0.6, 0.03), L, 'legno', 0, 0.35, 0); k.asse(0.76, 0.05, 0.66, TRAVE, 0, 0.68, 0); k.asse(0.76, 0.07, 0.66, TRAVE, 0, 0.035, 0); for (const x of [-0.17, 0.17]) { k.asse(0.3, 0.46, 0.02, CHIARO, x, 0.36, 0.305); k.a(palla(0.018, 8), OTTONE, 'liscio', x * 0.35, 0.36, 0.33); }
      // la tromba d'ottone a petali
      const pt: [number, number][] = [[0.03, 0], [0.045, 0.16], [0.09, 0.34], [0.19, 0.5], [0.36, 0.6], [0.38, 0.6], [0.2, 0.48], [0.1, 0.32]], t = giro(pt, 40), q = t.attributes.position; for (let i = 0; i < q.count; i++) { const a = Math.atan2(q.getZ(i), q.getX(i)), f = THREE.MathUtils.smoothstep(q.getY(i), 0.3, 0.6), b = 1 + f * 0.09 * Math.abs(Math.sin(a * 4)); q.setX(i, q.getX(i) * b); q.setZ(i, q.getZ(i) * b); } t.computeVertexNormals(); k.a(t, OTTONE, 'liscio', 0.12, 1.0, -0.14, 0.75, 0.35, 0.55);
      k.metti(bastone([[0.24, 0.72, -0.22], [0.27, 0.92, -0.24], [0.2, 1.04, -0.2], [0.12, 1.0, -0.14]], [0.026, 0.024, 0.03], 8, 8), OTTONE, 'liscio'); k.metti(bastone([[0.24, 0.78, 0.18], [0.12, 0.8, 0.12], [0.05, 0.75, 0.06]], [0.014, 0.012], 6, 4), OTTONE, 'liscio');
      for (let i = 0; i < 4; i++) k.a(smusso(0.02, 0.3, 0.3, 0.004), LIBRI[i], 'stoffa', 0.46 + i * 0.035, 0.15, 0.1, 0, 0, -0.12);
    });
    const disco = mobile(29, (k) => { k.a(cil(0.25, 0.25, 0.022, 32), '#26232a', 'liscio'); for (const r of [0.12, 0.16, 0.2, 0.235]) k.a(toro(r, 0.003, 30), '#4a4652', 'liscio', 0, 0.012, 0, PI / 2); k.a(cil(0.08, 0.08, 0.026, 20), '#c9483f', 'liscio'); k.a(palla(0.012, 8), '#f6ead2', 'liscio', 0.05, 0.015, 0); }); disco.position.set(-0.06, 0.725, 0.04);
    g.add(disco); return g;
  }
  if (!fai[arr]) return null;
  const g = mobile(27 + arr.length, fai[arr]);
  if (arr === 'piante') { for (const [x, y, z, r, c] of [[0, 1.25, 0, 0.42, '#5f9a4c'], [0.62, 0.55, 0.3, 0.27, '#7fb457'], [-0.52, 0.5, 0.28, 0.24, '#4f8a48'], [0.22, 0.32, 0.68, 0.16, '#8fbf62']] as const) { const f = fogliaInterna(r, c); f.position.set(x, y, z); g.add(f); } }
  return g;
}
/** Un vasetto fiorito da davanzale. */
export function vasettoFiorito(colore: string) { const g = mobile(33, (k) => { k.coccio(0, 0, 0.55); }), f = fogliaInterna(0.085, '#6f9f4e'), h = fogliaInterna(0.075, colore); f.position.y = 0.17; h.position.y = 0.225; g.add(f, h); return g; }
function fogliaInterna(r: number, colore: string) {
  const punti = Array.from({ length: Math.round(90 * r + 34) }, (_, i, ) => { const t = 1 - (2 * (i + 0.5)) / Math.round(90 * r + 34), a = i * 2.4, q = Math.sqrt(1 - t * t), n = new THREE.Vector3(Math.cos(a) * q, t, Math.sin(a) * q); return { p: n.clone().multiplyScalar(r * (0.72 + 0.28 * ((i * 7) % 5) / 5)), n }; });
  const c = new THREE.Color(colore), h = (l: number) => '#' + c.clone().offsetHSL(0, 0, l).getHexString();
  return fogliame(punti, r * 0.62, [h(-0.13), h(0.04)] as never, 'larga', 0);
}
