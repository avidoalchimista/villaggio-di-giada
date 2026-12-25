// Le case delle dodici specie e le costruzioni del villaggio, montate col cantiere.
// Misure, fronte e altezza della porta sono quelle di sempre: insegne, attrezzi e giardini restano al loro posto.
import * as THREE from 'three';
import type { Specie } from '../../lib/tipi';
import { mat, mesh } from '../modelli';
import { ombra, texture } from '../ps1';
import { bastone, Cantiere, copia, MATTONE, smusso } from './cantiere';
import { STAGIONE } from './stile';
import { fogliame, fioreNuovo } from './verde';

type Colori = { tetto: string; porta: string; muro: string };
type Punto = { p: THREE.Vector3; n: THREE.Vector3 };
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const TRAVE = '#7d573a', EDERA: [string, string] = ['#33602a', '#8fb352'];
const FIORI = ['#e2553f', '#e98aa6', '#f0b84a', '#fbf0e0', '#a58be0'];

/** Foglie e fiori addosso alla casa: non ingombrano (ci si passa accanto). */
function verde(g: THREE.Object3D, punti: Punto[], lato: number, tinte: [string, string], disegno: 'larga' | 'piccola' | 'fiori' = 'larga') {
  if (!punti.length) return; const f = fogliame(punti, lato, tinte, disegno, 0.35); f.userData.nonIngombra = true; g.add(f);
}
/** Rampicante che sale su uno spigolo e si allarga in alto. */
function rampicante(k: Cantiere, l: Punto[], x: number, z: number, alto: number, largo: number, verso: 1 | -1, quanti = 60) {
  for (let i = 0; i < quanti; i++) { const t = k.caso(), s = Math.pow(k.caso(), 1.6), y = 0.06 + t * alto; l.push({ p: V(x + verso * s * largo * (0.35 + t * 0.8), y, z + k.tra(0.01, 0.07)), n: V(k.tra(-0.3, 0.3), 0.35, 1) }); }
  for (let i = 0; i < quanti * 0.45; i++) { const t = k.caso(); l.push({ p: V(x - verso * k.tra(0.01, 0.06), 0.06 + t * alto * 0.9, z - Math.pow(k.caso(), 1.5) * largo), n: V(-verso, 0.35, 0.2) }); }
}
function cassetta(k: Cantiere, foglie: Punto[], fiori: Punto[], q: THREE.Vector3, w: number) {
  for (let i = 0; i < 9; i++) foglie.push({ p: V(q.x + k.tra(-0.5, 0.5) * (w + 0.06), q.y + k.tra(-0.05, 0.06), q.z + k.tra(-0.02, 0.07)), n: V(k.tra(-0.3, 0.3), 0.8, 0.6) });
  for (let i = 0; i < 7; i++) fiori.push({ p: V(q.x + ((i + 0.5) / 7 - 0.5) * (w + 0.04), q.y + k.tra(0.02, 0.1), q.z + k.tra(0.02, 0.09)), n: V(k.tra(-0.2, 0.2), 0.7, 0.7) });
}

export function casaNuova(specie: Specie, c: Colori, seme: number): { gruppo: THREE.Group; fronte: number; altPorta: number; fumo: THREE.Vector3 | null } {
  const g = new THREE.Group(), k = new Cantiere(seme * 31 + specie.length * 7 + 5);
  const ed: Punto[] = [], fg: Punto[] = [], fi: Punto[] = [];
  let fronte = 1.1, altPorta = 0.45, fumo: THREE.Vector3 | null = null;
  const angoli = (w: number, d: number, h: number, y = 0, z0 = 0) => { for (const x of [-1, 1]) for (const z of [-1, 1]) k.asse(0.1, h, 0.1, TRAVE, x * (w / 2 + 0.015), y + h / 2, z0 + z * (d / 2 + 0.015)); };
  const zoccolo = (w: number, d: number, porta: number, x0 = 0, righe: [number, number][] = [[0.07, 0.16], [0.21, 0.13]]) => { for (const [y, h] of righe) {
    k.fila(x0 - w / 2, d / 2 + 0.02, x0 - porta, d / 2 + 0.02, y, h); k.fila(x0 + porta, d / 2 + 0.02, x0 + w / 2, d / 2 + 0.02, y, h);
    for (const s of [-1, 1]) k.fila(x0 + s * (w / 2 + 0.02), -d / 2, x0 + s * (w / 2 + 0.02), d / 2, y, h); k.fila(x0 - w / 2, -d / 2 - 0.02, x0 + w / 2, -d / 2 - 0.02, y, h); } };
  const fienile = (x: number, y: number, z: number, r: number, l: number) => { // una balla di fieno legata
    k.a(new THREE.CylinderGeometry(r, r, l, 16, 3), '#e0be62', 'paglia', x, y, z, 0, 0, Math.PI / 2); for (const s of [-0.25, 0.25]) k.a(new THREE.TorusGeometry(r + 0.004, 0.012, 5, 18), '#a8764a', 'liscio', x + s * l, y, z, 0, Math.PI / 2, 0);
  };
  switch (specie) {
    case 'tasso': {
      // una collina con la porta tonda: erba e fiori sul tetto, sassi intorno, il comignolo che spunta
      const s = new THREE.SphereGeometry(1.5, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2 + 0.06), p = s.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), b = 1 + 0.03 * Math.sin(a * 3 + 1) + 0.02 * Math.sin(a * 7); p.setXYZ(i, p.getX(i) * 1.1 * b, p.getY(i) * 0.85, p.getZ(i) * b); } s.computeVertexNormals();
      k.metti(s, STAGIONE.valore === 'inverno' ? '#6f8048' : '#5f8a3c', 'erba');
      k.a(new THREE.CylinderGeometry(0.62, 0.66, 0.5, 24), c.muro, 'intonaco', 0, 0.55, 1.2, Math.PI / 2, 0, 0);
      k.a(new THREE.CylinderGeometry(0.47, 0.47, 0.06, 22), c.porta, 'assi', 0, 0.55, 1.46, Math.PI / 2, 0, 0);
      const n = 16; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; if (Math.sin(a) < -0.93) continue; k.sasso(Math.cos(a) * 0.57, 0.55 + Math.sin(a) * 0.57, 1.44, 0.15, 0.22, 0.17, 0, a); }
      for (const y of [0.4, 0.72]) k.a(smusso(0.62, 0.04, 0.02, 0.008), '#4a4348', 'liscio', -0.05, y, 1.495); k.a(new THREE.SphereGeometry(0.035, 10, 8), '#e0b050', 'liscio', 0.29, 0.55, 1.52);
      for (const q of [-1, 1]) { k.tonda(q * 1.0, 0.62, 1.09, 0.19, { rx: -0.42, ry: q * 0.62 }); }
      k.sasso(0, 0.02, 1.72, 0.9, 0.09, 0.34); k.camino(-0.55, 0.95, 1.55, -0.35, 0.26); fumo = V(-0.55, 1.75, -0.35);
      for (let i = 0; i < 90; i++) { const a = k.tra(-0.4, Math.PI + 0.4), t = Math.acos(k.tra(0.12, 0.98)), x = Math.sin(t) * Math.cos(a), z = Math.sin(t) * Math.sin(a), y = Math.cos(t); if (Math.abs(x) < 0.5 && z > 0.55) continue; fg.push({ p: V(x * 1.66, y * 1.29, z * 1.51), n: V(x, y + 0.6, z) }); }
      for (let i = 0; i < 34; i++) { const a = k.tra(0, Math.PI), t = Math.acos(k.tra(0.3, 0.95)), x = Math.sin(t) * Math.cos(a), z = Math.sin(t) * Math.sin(a), y = Math.cos(t); if (Math.abs(x) < 0.5 && z > 0.6) continue; fi.push({ p: V(x * 1.7, y * 1.33, z * 1.55), n: V(x, y + 0.5, z) }); }
      fronte = 1.45; altPorta = 0.55; break;
    }
    case 'riccio': {
      // capanna tonda sotto un gran tetto di foglie, come un riccio che dorme
      k.torre(1.22, 0.95, 0, c.muro); k.giro(0, 0.07, 0, 1.25, 0.17, 0.12); k.giro(0, 0.22, 0, 1.245, 0.13, 0.1, 0.24);
      k.punta(1.58, 1.65, 0.86, c.tetto, 'coppo', 0.3); k.porta(0, 0, 1.2, 0.56, 0.86, c.porta);
      for (const a of [-0.72, 0.72]) k.tonda(Math.sin(a) * 1.25, 0.58, Math.cos(a) * 1.25, 0.15, { ry: a });
      for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 0.12 + (i / 26) * 0.35; fg.push({ p: V(Math.cos(a) * r, 2.52 - r * 0.9, Math.sin(a) * r), n: V(Math.cos(a), 0.8, Math.sin(a)) }); }
      fronte = 1.25; break;
    }
    case 'scoiattolo': {
      // casetta sull'albero: tronco con le radici, piattaforma, scaletta e la chioma dietro
      k.metti(bastone([[0, -0.1, 0], [0.05, 0.5, 0.02], [-0.03, 1.1, 0], [0, 1.66, 0]], [0.5, 0.36, 0.33, 0.42], 14, 14), '#7a5238', 'legno');
      for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.28 + 0.3, d = k.tra(0.7, 0.95); k.metti(bastone([[Math.cos(a) * 0.25, 0.42, Math.sin(a) * 0.25], [Math.cos(a) * 0.5, 0.12, Math.sin(a) * 0.5], [Math.cos(a) * d, -0.06, Math.sin(a) * d]], [0.17, 0.11, 0.04], 7, 6), '#74503a', 'legno'); }
      for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.78; k.metti(bastone([[Math.cos(a) * 0.25, 1.05, Math.sin(a) * 0.25], [Math.cos(a) * 0.7, 1.35, Math.sin(a) * 0.7], [Math.cos(a) * 1.05, 1.58, Math.sin(a) * 1.05]], [0.09, 0.075, 0.06], 7, 6), '#74503a', 'legno'); }
      for (let i = 0; i < 13; i++) { const x = -1.26 + i * 0.21, l = 2 * Math.sqrt(Math.max(0.1, 1.36 ** 2 - x * x)); k.asse(0.195, 0.08, l, '#a37a4e', x, 1.61, 0); }
      for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.28 + 0.26; if (Math.sin(a) > 0.9) continue; k.a(new THREE.CylinderGeometry(0.03, 0.035, 0.4, 7), TRAVE, 'legno', Math.cos(a) * 1.27, 1.83, Math.sin(a) * 1.27); }
      { const r: [number, number, number][] = []; for (let i = 0; i <= 14; i++) { const a = Math.PI / 2 + 0.42 + (i / 14) * (6.28 - 0.84); r.push([Math.cos(a) * 1.27, 2.03 + 0.01 * Math.sin(i * 2), Math.sin(a) * 1.27]); } k.metti(bastone(r, [0.03, 0.03], 6, 36), '#94704a', 'legno'); }
      k.muro(1.55, 1.1, 1.36, 1.65, c.muro, 'intonaco'); angoli(1.55, 1.36, 1.1, 1.65); k.falde(2.05, 0.95, 1.75, 2.68, c.tetto, { muro: c.muro, muroL: 1.55, muroP: 1.4, grande: 0.17 });
      k.porta(0, 1.65, 0.7, 0.5, 0.82, c.porta, { sassi: false, dritta: true, gradino: false }); k.tonda(0, 3.05, 0.71, 0.14);
      for (const s of [-1, 1]) { const m = new THREE.Matrix4().makeRotationY((s * Math.PI) / 2).setPosition(s * 0.8, 2.25, 0); k.qui = m; k.finestra(0, 0, 0, 0.36, 0.38, { sportelli: c.porta }); k.qui = new THREE.Matrix4(); }
      for (const x of [-0.24, 0.24]) k.a(new THREE.CylinderGeometry(0.03, 0.034, 1.72, 7), TRAVE, 'legno', x, 0.82, 1.38, -0.1, 0, 0); for (let i = 0; i < 6; i++) k.a(new THREE.CylinderGeometry(0.024, 0.024, 0.5, 6), '#a37a4e', 'legno', 0, 0.2 + i * 0.27, 1.45 - i * 0.027, 0, 0, Math.PI / 2);
      for (const [x, y, z, r] of [[-1.0, 3.0, -0.95, 0.55], [0.9, 3.25, -1.05, 0.6], [0, 3.6, -1.15, 0.55], [1.35, 2.35, -0.7, 0.38], [-1.4, 2.2, -0.75, 0.35]]) for (let i = 0; i < 26; i++) { const n = V(k.tra(-1, 1), k.tra(-0.7, 1), k.tra(-1, 1)).normalize(); fg.push({ p: V(x, y, z).addScaledVector(n, r * k.tra(0.7, 1)), n }); }
      for (const [x, z] of [[-0.95, -1.0], [0.85, -1.1]]) k.metti(bastone([[x * 0.3, 1.5, -0.2], [x, 2.1, z], [x * 1.05, 2.9, z]], [0.13, 0.09, 0.05], 7, 8), '#74503a', 'legno');
      fronte = 0.73; altPorta = 2.05; break;
    }
    case 'lepre': {
      // casa tonda di sasso col gran cappello di paglia
      k.torre(1.14, 1.35, 0, '#8d8272', 'liscio'); for (let i = 0; i < 7; i++) { const y = 0.1 + i * 0.19, n = 0.33; k.giro(0, y, 0, 1.15 + 0.03 * Math.sin((y / 1.35) * 3.1), 0.2, 0.15, 0.3, y < 0.95 ? Math.PI / 2 + n : 0, y < 0.95 ? Math.PI / 2 + 2 * Math.PI - n : 2 * Math.PI); }
      k.punta(1.62, 1.4, 1.18, '#dcbc66', 'paglia', 0.17); k.a(new THREE.SphereGeometry(0.16, 14, 10), c.tetto, 'liscio', 0, 2.6, 0, 0, 0, 0, 1, 0.8, 1); k.a(new THREE.TorusGeometry(0.2, 0.035, 6, 18), '#a8764a', 'legno', 0, 2.5, 0, Math.PI / 2, 0, 0);
      k.porta(0, 0, 1.17, 0.56, 0.92, c.porta); for (const a of [-0.78, 0.78]) { k.qui = new THREE.Matrix4().makeRotationY(a); const q = k.finestra(0, 0.72, 1.24, 0.3, 0.32, { cassetta: true }); k.qui = new THREE.Matrix4(); const f1: Punto[] = [], f2: Punto[] = []; cassetta(k, f1, f2, q, 0.32); for (const [d, s] of [[f1, fg], [f2, fi]] as const) for (const u of d) { u.p.applyAxisAngle(V(0, 1, 0), a); u.n.applyAxisAngle(V(0, 1, 0), a); s.push(u); } }
      fronte = 1.2; break;
    }
    case 'daino': {
      // casa alta di legno e intonaco, due piani, il tetto ripido come un bosco
      k.muro(2.0, 1.0, 1.6, 0, c.muro); k.muro(2.08, 1.0, 1.66, 1.0, new THREE.Color(c.muro).multiplyScalar(0.97).getStyle(), 'intonaco', { pancia: 0.01 }); zoccolo(2.04, 1.62, 0.36); angoli(2.04, 1.62, 2.0);
      for (const z of [0.85, -0.85]) k.asse(2.2, 0.12, 0.12, TRAVE, 0, 1.02, z); for (const x of [-0.75, -0.25, 0.25, 0.75]) k.asse(0.09, 0.09, 0.2, TRAVE, x, 0.93, 0.88);
      for (const s of [-1, 1]) { k.asse(0.07, 0.62, 0.05, TRAVE, s * 0.18, 1.5, 0.85, 0, 0, s * 0.42); k.asse(0.09, 0.95, 0.06, TRAVE, s * 0.32, 1.52, 0.855); }
      k.falde(2.5, 1.35, 2.0, 1.92, c.tetto, { muro: c.muro, muroL: 2.06, muroP: 1.66 }); k.asse(1.0, 0.08, 0.07, TRAVE, 0, 2.52, 0.86); k.tonda(0, 2.28, 0.85, 0.15);
      for (const x of [-0.65, 0.65]) cassetta(k, fg, fi, k.finestra(x, 1.5, 0.84, 0.34, 0.42, { sportelli: c.porta, cassetta: true }), 0.34); for (const x of [-0.68, 0.68]) k.finestra(x, 0.6, 0.83, 0.3, 0.32, {});
      k.porta(0, 0, 0.82, 0.56, 0.95, c.porta); rampicante(k, ed, 1.03, 0.85, 1.75, 0.45, -1, 55);
      fronte = 0.82; altPorta = 0.48; break;
    }
    case 'cavallo': {
      // la scuderia: assi larghe, porta a due metà e il ferro portafortuna
      k.muro(2.5, 1.45, 1.7, 0, c.muro, 'assi', { pancia: 0.012 }); zoccolo(2.52, 1.72, 0.42, 0, [[0.07, 0.17]]); angoli(2.5, 1.7, 1.45); k.asse(2.62, 0.11, 0.1, TRAVE, 0, 1.42, 0.88);
      k.falde(2.95, 0.98, 2.1, 1.38, c.tetto, { muro: c.muro, muroL: 2.5, muroP: 1.7, diMuro: 'intonaco' });
      k.porta(0, 0, 0.87, 0.74, 0.6, c.porta, { dritta: true, gradino: false }); k.a(smusso(0.7, 0.46, 0.06), c.porta, 'assi', 0, 0.9, 0.9); for (const s of [-1, 1]) k.asse(0.09, 1.2, 0.1, TRAVE, s * 0.41, 0.6, 0.88); k.asse(0.94, 0.1, 0.12, TRAVE, 0, 1.2, 0.89);
      k.a(new THREE.TorusGeometry(0.13, 0.03, 7, 18, Math.PI * 1.35), '#a9adb8', 'liscio', 0, 1.68, 0.9, 0, 0, -Math.PI * 0.175 + Math.PI);
      for (const x of [-0.85, 0.85]) k.finestra(x, 0.85, 0.87, 0.38, 0.36, { sportelli: c.porta });
      fienile(1.62, 0.3, 0.25, 0.3, 0.52); fienile(1.6, 0.3, -0.42, 0.3, 0.5); rampicante(k, ed, -1.27, 0.88, 1.2, 0.35, 1, 40);
      fronte = 0.85; altPorta = 0.55; break;
    }
    case 'mucca': {
      // il fienile: portone con la croce chiara e il fieno che spunta dall'abbaino
      k.muro(2.1, 1.75, 1.7, 0, c.muro, 'assi', { pancia: 0.012 }); zoccolo(2.12, 1.72, 0.56, 0, [[0.07, 0.17]]); angoli(2.1, 1.7, 1.75);
      k.falde(2.5, 1.25, 2.1, 1.68, c.tetto, { muro: c.muro, muroL: 2.1, muroP: 1.7 });
      k.porta(0, 0, 0.87, 0.98, 1.05, c.porta, { dritta: true, gradino: false, cornice: '#f1e8d6' }); for (const r of [0.82, -0.82]) k.a(smusso(0.075, 1.32, 0.03, 0.01), '#f1e8d6', 'legno', 0, 0.53, 0.925, 0, 0, r);
      k.a(smusso(0.5, 0.46, 0.05), '#3b2718', 'liscio', 0, 2.08, 0.85); for (const s of [-1, 1]) k.asse(0.07, 0.52, 0.08, '#f1e8d6', s * 0.28, 2.08, 0.88); k.asse(0.66, 0.07, 0.1, '#f1e8d6', 0, 2.34, 0.88); k.asse(0.07, 0.07, 0.4, TRAVE, 0, 2.55, 0.98);
      k.a(new THREE.SphereGeometry(0.24, 14, 9), '#e0be62', 'paglia', 0, 1.95, 0.87, 0, 0, 0, 1, 0.55, 0.55); for (let i = 0; i < 16; i++) k.a(new THREE.CylinderGeometry(0.006, 0.006, 0.26, 4), '#eacb76', 'liscio', k.tra(-0.2, 0.2), 1.93 + k.tra(-0.06, 0.1), 0.99, k.tra(0.5, 1.6), k.tra(-1, 1), k.tra(-0.8, 0.8));
      for (const s of [-1, 1]) { k.qui = new THREE.Matrix4().makeRotationY((s * Math.PI) / 2); k.finestra(0, 1.0, 1.06, 0.4, 0.38, { sportelli: c.porta }); k.qui = new THREE.Matrix4(); }
      fienile(1.42, 0.31, 0.3, 0.31, 0.52); fronte = 0.85; altPorta = 0.55; break;
    }
    case 'asino': {
      // casetta di sasso con la tettoia e il fieno all'asciutto
      k.muro(1.66, 1.3, 1.46, 0, '#8d8272', 'liscio', { x: -0.2 }); zoccolo(1.68, 1.48, 0.36, -0.2, [[0.09, 0.21], [0.28, 0.2], [0.47, 0.2], [0.66, 0.2], [0.85, 0.2], [1.04, 0.2], [1.22, 0.18]]);
      k.falde(2.1, 0.85, 1.85, 1.24, c.tetto, { x: -0.2, muro: c.muro, muroL: 1.68, muroP: 1.5 });
      for (let i = 0; i < 8; i++) k.asse(1.12, 0.035, 0.2, '#9a7148', 1.12, 1.17 + (i % 2) * 0.012, -0.68 + i * 0.2, 0, 0, -0.25); for (const z of [-0.66, 0.74]) { k.a(new THREE.CylinderGeometry(0.05, 0.058, 1.04, 8), TRAVE, 'legno', 1.55, 0.52, z); } k.asse(0.08, 0.08, 1.6, TRAVE, 1.55, 1.02, 0.04);
      k.a(new THREE.SphereGeometry(0.42, 18, 10, 0, 6.29, 0, 1.7), '#e0be62', 'paglia', 1.08, 0.04, 0, 0, 0, 0, 1, 1.0, 1.25);
      k.porta(-0.2, 0, 0.77, 0.54, 0.92, c.porta); cassetta(k, fg, fi, k.finestra(-0.78, 0.86, 0.78, 0.3, 0.32, { sportelli: c.porta, cassetta: true }), 0.3); k.finestra(0.4, 0.86, 0.78, 0.26, 0.3, {});
      fronte = 0.77; break;
    }
    case 'maiale': {
      // mattoni a vista, finestre tonde, comignolo e la pozza di fango prediletta
      k.muro(2.0, 1.4, 1.7, 0, MATTONE, 'mattoni', { pancia: 0.012 }); zoccolo(2.02, 1.72, 0.36, 0, [[0.07, 0.17]]);
      k.falde(2.45, 1.0, 2.1, 1.32, c.tetto, { muro: c.muro, muroL: 2.0, muroP: 1.7 }); k.asse(2.12, 0.1, 0.1, TRAVE, 0, 1.38, 0.88); k.tonda(0, 1.72, 0.86, 0.13);
      k.camino(0.55, 1.6, 2.45, -0.2, 0.3); fumo = V(0.55, 2.65, -0.2); k.porta(0, 0, 0.86, 0.56, 0.92, c.porta); for (const x of [-0.65, 0.65]) k.tonda(x, 0.85, 0.88, 0.19);
      { const f = new THREE.CircleGeometry(0.52, 26), p = f.attributes.position; for (let i = 1; i < p.count; i++) { const a = Math.atan2(p.getY(i), p.getX(i)), b = 1 + 0.12 * Math.sin(a * 3) + 0.07 * Math.sin(a * 5 + 1); p.setXYZ(i, p.getX(i) * b, p.getY(i) * b * 0.65, 0); } k.a(f, '#5e4028', 'liscio', 1.35, 0.022, 1.0, -Math.PI / 2, 0, 0); for (const [x, z] of [[0.9, 0.8], [1.8, 1.15], [1.5, 0.62]]) k.sasso(x, 0.03, z, 0.16, 0.1, 0.13); }
      rampicante(k, ed, -1.02, 0.87, 1.25, 0.4, 1, 45); fronte = 0.87; break;
    }
    case 'uccellino': {
      // la grande casetta per uccelli in cima al palo
      k.metti(bastone([[0, -0.1, 0], [0.03, 0.6, 0], [-0.02, 1.1, 0], [0, 1.5, 0]], [0.17, 0.12, 0.12, 0.15], 10, 10), '#7a5238', 'legno'); for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.78; k.metti(bastone([[Math.cos(a) * 0.06, 0.95, Math.sin(a) * 0.06], [Math.cos(a) * 0.3, 1.22, Math.sin(a) * 0.3], [Math.cos(a) * 0.55, 1.46, Math.sin(a) * 0.5]], [0.055, 0.045, 0.04], 6, 5), '#74503a', 'legno'); }
      for (let i = 0; i < 9; i++) k.asse(0.19, 0.07, 1.55, '#a37a4e', -0.76 + i * 0.19, 1.49, 0.02);
      k.muro(1.5, 1.25, 1.3, 1.5, c.muro, 'assi', { pancia: 0.015 }); angoli(1.5, 1.3, 1.25, 1.5); k.falde(1.95, 0.8, 1.7, 2.68, c.tetto, { muro: c.muro, muroL: 1.5, muroP: 1.3, grande: 0.17 });
      k.a(new THREE.CylinderGeometry(0.27, 0.27, 0.02, 22), '#2c1b12', 'liscio', 0, 2.15, 0.66, Math.PI / 2, 0, 0); k.a(new THREE.TorusGeometry(0.29, 0.04, 7, 24), c.porta, 'legno', 0, 2.15, 0.675); k.a(new THREE.CylinderGeometry(0.03, 0.03, 0.36, 8), TRAVE, 'legno', 0, 1.78, 0.82, Math.PI / 2, 0, 0); k.a(new THREE.SphereGeometry(0.045, 10, 8), c.porta, 'liscio', 0, 1.78, 1.01);
      for (const x of [-0.55, 0.55]) k.finestra(x, 2.2, 0.66, 0.2, 0.26, {}); rampicante(k, ed, 0, 0.1, 1.3, 0.12, 1, 24);
      for (const [x, z, f] of [[-0.35, 0.3, '#ff9ab8'], [0.3, 0.35, '#f7d36a'], [0.05, 0.5, '#ffffff'], [-0.1, -0.35, '#b39ddb']] as const) { const q = fioreNuovo(f); q.scale.setScalar(1.7); q.position.set(x, 0, z); g.add(q); }
      fronte = 0.66; altPorta = 2.15; break;
    }
    case 'papera': {
      // la casetta a punta sull'acqua, con lo stagno e la passerella
      k.falde(2.15, 1.75, 1.85, 0.0, c.tetto, { muro: c.muro, muroL: 1.95, muroP: 1.6 }); k.fila(-1, 0.84, -0.4, 0.84, 0.06, 0.15); k.fila(0.4, 0.84, 1, 0.84, 0.06, 0.15);
      k.a(new THREE.CylinderGeometry(0.36, 0.36, 0.05, 20), c.porta, 'assi', 0, 0.5, 0.84, Math.PI / 2, 0, 0); for (let i = 0; i < 13; i++) { const a = (i / 13) * 6.283 + 1.57; if (Math.sin(a) < -0.93) continue; k.sasso(Math.cos(a) * 0.43, 0.5 + Math.sin(a) * 0.43, 0.83, 0.12, 0.2, 0.13, 0, a); } k.a(new THREE.SphereGeometry(0.03, 10, 8), '#e0b050', 'liscio', 0.22, 0.5, 0.89); k.tonda(0, 1.16, 0.81, 0.13);
      { const f = new THREE.CircleGeometry(0.75, 30), p = f.attributes.position; for (let i = 1; i < p.count; i++) { const a = Math.atan2(p.getY(i), p.getX(i)), b = 1 + 0.07 * Math.sin(a * 3 + 1); p.setXYZ(i, p.getX(i) * b, p.getY(i) * b * 0.7, 0); } k.a(f, '#3f8fa0', 'liscio', 1.3, 0.025, 1.25, -Math.PI / 2, 0, 0);
        for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283, b = 0.8 + 0.055 * Math.sin(-a * 3 + 1); k.sasso(1.3 + Math.cos(a) * b, 0.03, 1.25 + Math.sin(a) * b * 0.7, k.tra(0.13, 0.22), 0.1, 0.13, -a + 1.57); }
        for (let i = 0; i < 5; i++) { const x = 1.75 + k.tra(-0.12, 0.12), z = 0.98 + k.tra(-0.1, 0.1), h = k.tra(0.4, 0.62); k.metti(bastone([[x, 0, z], [x + 0.02, h * 0.6, z], [x + k.tra(-0.06, 0.06), h, z]], [0.012, 0.01, 0.007], 5, 4), '#7fa04a', 'liscio'); k.a(new THREE.CapsuleGeometry(0.026, 0.1, 4, 8), '#6e4527', 'liscio', x + 0.02, h * 0.92, z); } }
      for (let i = 0; i < 5; i++) k.asse(0.56, 0.05, 0.13, '#a37a4e', k.tra(-0.02, 0.02), 0.05, 1.02 + i * 0.155, 0, k.tra(-0.05, 0.05), 0);
      fronte = 0.88; altPorta = 0.55; break;
    }
    default: {
      // volpe: la casetta dell'angolo di prova, travi in vista, comignolo e rampicante
      k.muro(2.0, 1.45, 1.7, 0, c.muro); zoccolo(2.03, 1.73, 0.38); angoli(2.02, 1.72, 1.45); k.falde(2.5, 1.18, 2.1, 1.34, c.tetto, { muro: c.muro, muroL: 2.02, muroP: 1.72 });
      k.asse(2.14, 0.11, 0.1, TRAVE, 0, 1.42, 0.87); k.asse(0.86, 0.08, 0.07, TRAVE, 0, 2.03, 0.87); for (const s of [-1, 1]) { k.asse(0.08, 0.42, 0.07, TRAVE, s * 0.3, 1.63, 0.87, 0, 0, -s * 0.55); k.asse(0.08, 0.4, 0.07, TRAVE, s * 0.62, 1.6, 0.87); } k.tonda(0, 1.78, 0.87, 0.13);
      k.camino(0.55, 1.85, 2.6, -0.3, 0.28); fumo = V(0.55, 2.8, -0.3); k.porta(0, 0, 0.86, 0.58, 0.94, c.porta); for (const x of [-0.66, 0.66]) cassetta(k, fg, fi, k.finestra(x, 0.86, 0.87, 0.34, 0.4, { sportelli: c.porta, cassetta: true }), 0.34);
      rampicante(k, ed, -1.03, 0.88, 1.4, 0.4, 1, 60); k.catasta(1.12, -0.1, 3, 4); fronte = 0.87;
    }
  }
  for (const m of k.chiudi()) g.add(m);
  verde(g, ed, 0.2, EDERA); verde(g, fg, specie === 'scoiattolo' ? 0.42 : specie === 'riccio' ? 0.26 : 0.14, specie === 'riccio' ? ['#8a5a24', '#d99a45'] : ['#3c6e2e', '#8cb450'], specie === 'scoiattolo' || specie === 'riccio' ? 'larga' : 'piccola');
  const f = FIORI[seme % FIORI.length]; verde(g, fi, 0.12, [f, new THREE.Color(f).lerp(new THREE.Color('#ffffff'), 0.25).getStyle()], 'fiori');
  return { gruppo: g, fronte, altPorta, fumo };
}

/** Un tettuccio di coppi piccolo (stanzette, pozzo, botteghe): colmo lungo z, gronda ad altezza 0. */
export function tettino(l: number, h: number, p: number, colore: string, muro?: string, muroL?: number, muroP?: number): THREE.Group {
  return copia(`tettino${l}|${h}|${p}|${colore}|${muro ?? ''}`, (k) => k.falde(l, h, p, 0, colore, { grande: 0.17, muro, muroL, muroP }));
}

export function lanternaNuova(): { gruppo: THREE.Group; luce: THREE.Mesh } {
  const g = copia('lanterna', (k) => {
    k.metti(bastone([[0, -0.12, 0], [0.02, 0.6, 0], [-0.01, 1.62, 0]], [0.062, 0.05, 0.042], 9, 10), TRAVE, 'legno'); k.metti(bastone([[0, 1.46, 0], [0.13, 1.55, 0], [0.28, 1.5, 0]], [0.034, 0.028, 0.022], 7, 8), TRAVE, 'legno');
    for (let i = 0; i < 5; i++) { const a = i * 1.257; k.sasso(Math.cos(a) * 0.1, 0.02, Math.sin(a) * 0.1, 0.12, 0.1, 0.1, -a); }
    const f = '#453d42', y = 1.24; k.a(new THREE.ConeGeometry(0.12, 0.1, 8), f, 'liscio', 0.26, y + 0.13, 0); k.a(new THREE.CylinderGeometry(0.075, 0.085, 0.028, 8), f, 'liscio', 0.26, y - 0.095, 0); k.a(new THREE.TorusGeometry(0.024, 0.007, 5, 10), f, 'liscio', 0.26, y + 0.2, 0); k.a(new THREE.CylinderGeometry(0.004, 0.004, 0.08, 4), f, 'liscio', 0.26, y + 0.25, 0);
    for (let i = 0; i < 4; i++) { const a = i * 1.5708 + 0.785; k.a(new THREE.CylinderGeometry(0.006, 0.006, 0.17, 4), f, 'liscio', 0.26 + Math.cos(a) * 0.072, y, Math.sin(a) * 0.072); }
  });
  const luce = mesh(new THREE.CylinderGeometry(0.066, 0.056, 0.16, 10), mat('#ffe2a0', { emissive: '#ffb347', emissiveIntensity: 0.2, rim: 0 }), 0.26, 1.24, 0); luce.userData.senzaContorno = true;
  g.add(luce); return { gruppo: g, luce };
}

export function pozzoNuovo(): THREE.Group {
  const g = copia('pozzo', (k) => {
    k.a(new THREE.CylinderGeometry(0.5, 0.5, 0.62, 20, 1, true), '#5a5248', 'liscio', 0, 0.32, 0); for (let i = 0; i < 4; i++) k.giro(0, 0.09 + i * 0.165, 0, 0.6 - i * 0.012, 0.18, 0.17, 0.25);
    k.a(new THREE.CircleGeometry(0.5, 20), '#1d2f38', 'liscio', 0, 0.42, 0, -Math.PI / 2); k.giro(0, 0.74, 0, 0.57, 0.08, 0.24, 0.3);
    for (const x of [-0.58, 0.58]) k.asse(0.11, 1.5, 0.11, TRAVE, x, 1.3, 0); k.falde(1.5, 0.52, 1.25, 1.88, '#b9553a', { grande: 0.17 }); k.asse(1.3, 0.09, 0.09, TRAVE, 0, 1.93, 0);
    k.a(new THREE.CylinderGeometry(0.075, 0.075, 1.12, 10), '#9a7148', 'legno', 0, 1.5, 0, 0, 0, Math.PI / 2); for (let i = 0; i < 9; i++) k.a(new THREE.TorusGeometry(0.085, 0.014, 5, 12), '#c9ae7a', 'stoffa', -0.12 + i * 0.03, 1.5, 0, 0, Math.PI / 2, 0); k.a(new THREE.CylinderGeometry(0.012, 0.012, 0.32, 5), '#c9ae7a', 'stoffa', 0, 1.3, 0.08);
    k.a(new THREE.CylinderGeometry(0.13, 0.105, 0.2, 14), '#8a6244', 'assi', 0, 1.08, 0.08); for (const y of [1.02, 1.15]) k.a(new THREE.TorusGeometry(0.125, 0.012, 5, 16), '#4a4348', 'liscio', 0, y, 0.08, Math.PI / 2, 0, 0); k.a(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 5), '#4a4348', 'liscio', 0.72, 1.42, 0); k.a(new THREE.CylinderGeometry(0.02, 0.02, 0.14, 6), '#9a7148', 'legno', 0.79, 1.32, 0, 0, 0, Math.PI / 2);
  });
  g.add(ombra(1)); return g;
}
export function torrettaNuova(): THREE.Group {
  const g = copia('torretta', (k) => {
    for (const x of [-1, 1]) for (const z of [-1, 1]) { k.metti(bastone([[x * 0.58, -0.1, z * 0.58], [x * 0.5, 1.5, z * 0.5], [x * 0.43, 3.0, z * 0.43]], [0.09, 0.08, 0.07], 8, 6), TRAVE, 'legno'); k.asse(0.08, 0.95, 0.08, TRAVE, x * 0.55, 3.5, z * 0.55); }
    for (const z of [-1, 1]) for (const r of [0.62, -0.62]) { k.asse(0.06, 1.5, 0.05, '#94704a', 0, 0.95, z * 0.545, 0, 0, r); k.asse(0.05, 1.5, 0.06, '#94704a', z * 0.545, 0.95, 0, r, 0, 0); k.asse(0.06, 1.4, 0.05, '#94704a', 0, 2.2, z * 0.48, 0, 0, r); k.asse(0.05, 1.4, 0.06, '#94704a', z * 0.48, 2.2, 0, r, 0, 0); }
    for (let i = 0; i < 7; i++) k.asse(0.19, 0.08, 1.35, '#a37a4e', -0.58 + i * 0.193, 3.0, 0);
    for (const s of [-1, 1]) for (const y of [3.2, 3.38]) { k.asse(1.2, 0.07, 0.045, '#a37a4e', 0, y, s * 0.6); k.asse(0.045, 0.07, 1.2, '#a37a4e', s * 0.6, y, 0); }
    k.falde(1.65, 0.7, 1.55, 3.92, '#4a5c92', { grande: 0.17 }); for (const x of [-0.2, 0.2]) k.a(new THREE.CylinderGeometry(0.028, 0.03, 3.1, 7), TRAVE, 'legno', x, 1.5, 0.82, -0.09, 0, 0); for (let i = 0; i < 10; i++) k.a(new THREE.CylinderGeometry(0.02, 0.02, 0.42, 6), '#a37a4e', 'legno', 0, 0.2 + i * 0.29, 0.94 - i * 0.026, 0, 0, Math.PI / 2);
    k.a(new THREE.CylinderGeometry(0.02, 0.022, 0.6, 6), '#4a3a2c', 'legno', 0, 4.85, 0); k.a(smusso(0.4, 0.24, 0.02, 0.006), '#e2683a', 'stoffa', 0.21, 5.0, 0); k.a(new THREE.SphereGeometry(0.035, 8, 6), '#e0b050', 'liscio', 0, 5.17, 0);
  });
  g.add(ombra(1.1)); return g;
}
export function mulinoNuovo(): { gruppo: THREE.Group; pale: THREE.Group } {
  const g = copia('mulino', (k) => {
    k.torre(1.1, 2.6, 0, '#ece0c8', 'intonaco', { alto: 0.8 }); for (const [y, h] of [[0.1, 0.22], [0.31, 0.2]]) k.giro(0, y, 0, 1.12 - y * 0.1, h, 0.14, 0.3); k.giro(0, 2.56, 0, 0.84, 0.11, 0.1, 0.22);
    k.punta(1.12, 1.1, 2.5, '#a9553c', 'coppo', 0.2); k.a(new THREE.SphereGeometry(0.08, 10, 8), '#e0b050', 'liscio', 0, 3.62, 0); k.porta(0, 0, 1.06, 0.5, 0.86, '#7a5232'); k.finestra(0, 1.45, 0.98, 0.28, 0.34, {}); for (const s of [-1, 1]) k.tonda(s * 0.72, 1.0, 0.75, 0.13, { ry: s * 0.76 });
    k.a(new THREE.CylinderGeometry(0.09, 0.09, 0.4, 10), TRAVE, 'legno', 0, 2.4, 0.8, Math.PI / 2, 0, 0); for (const [x, z] of [[0.85, 1.05], [1.05, 0.75]]) k.a(new THREE.SphereGeometry(0.2, 14, 10), '#d8c49a', 'stoffa', x, 0.18, z, 0, 0, 0, 0.85, 1.05, 0.8);
  });
  g.add(ombra(1.5));
  const pale = copia('pale', (k) => { for (let i = 0; i < 4; i++) { k.qui = new THREE.Matrix4().makeRotationZ((i / 4) * Math.PI * 2); k.asse(0.07, 1.7, 0.05, TRAVE, 0, 0.82, 0); for (let j = 0; j < 7; j++) k.asse(0.42, 0.03, 0.025, '#94704a', 0.2, 0.42 + j * 0.19, 0.01); for (const x of [0.4]) k.asse(0.03, 1.25, 0.03, '#94704a', x, 1.0, 0.01); k.a(smusso(0.36, 1.16, 0.012, 0.004), '#f3ead6', 'stoffa', 0.21, 0.99, 0.035); } k.qui = new THREE.Matrix4(); k.a(new THREE.SphereGeometry(0.13, 14, 10), '#6a4a2e', 'legno', 0, 0, 0.05); });
  pale.position.set(0, 2.4, 1.02); g.add(pale); return { gruppo: g, pale };
}
export function ponticelloNuovo(): THREE.Group {
  return copia('ponticello', (k) => {
    const y = (t: number) => 0.3 + Math.cos(t * Math.PI) * 0.35; for (let i = 0; i < 17; i++) { const t = i / 16 - 0.5; k.asse(0.2, 0.05, k.tra(0.84, 0.92), '#a37a4e', t * 3.6, y(t), 0, 0, k.tra(-0.03, 0.03), -Math.sin(t * Math.PI) * 0.31); }
    for (const z of [-0.36, 0.36]) k.metti(bastone([-0.5, -0.25, 0, 0.25, 0.5].map((t) => [t * 3.7, y(t) - 0.09, z] as [number, number, number]), [0.07, 0.07], 7, 14), TRAVE, 'legno');
    for (const z of [-0.43, 0.43]) { for (let i = 0; i <= 4; i++) { const t = i / 4 - 0.5; k.a(new THREE.CylinderGeometry(0.036, 0.044, 0.56, 8), TRAVE, 'legno', t * 3.3, y(t) + 0.24, z); k.a(new THREE.SphereGeometry(0.048, 8, 6), TRAVE, 'liscio', t * 3.3, y(t) + 0.53, z); } k.metti(bastone([-0.5, -0.25, 0, 0.25, 0.5].map((t, i) => [t * 3.3, y(t) + 0.45 - (i % 2) * 0.02, z] as [number, number, number]), [0.028, 0.028], 6, 16), '#94704a', 'legno'); }
  });
}
export function panchinaNuova(): THREE.Group {
  const g = copia('panchina', (k) => { for (const z of [-0.12, 0.02, 0.16]) k.asse(1.24, 0.05, 0.13, '#a37a4e', 0, 0.42, z); for (const y of [0.6, 0.76]) k.asse(1.24, 0.12, 0.04, '#a37a4e', 0, y, -0.2 - (y - 0.6) * 0.2, -0.15); for (const x of [-0.48, 0.48]) { k.asse(0.07, 0.42, 0.07, TRAVE, x, 0.2, 0.14); k.asse(0.07, 0.86, 0.07, TRAVE, x, 0.42, -0.19, -0.08); k.asse(0.06, 0.06, 0.36, TRAVE, x, 0.36, 0); } });
  g.add(ombra(0.7)); return g;
}
export function staccionataNuova(raggio: number): THREE.Group {
  return copia('staccionata' + raggio, (k) => { const n = 12, P = (i: number) => { const a = (i / n) * Math.PI * 2; return [Math.cos(a) * raggio, Math.sin(a) * raggio]; };
    for (let i = 0; i < n; i++) { const [x, z] = P(i); k.metti(bastone([[x, -0.1, z], [x, 0.3, z], [x + k.tra(-0.03, 0.03), 0.64, z]], [0.055, 0.05, 0.045], 8, 4), TRAVE, 'legno'); k.a(new THREE.SphereGeometry(0.048, 8, 6), '#a37a4e', 'liscio', x, 0.645, z); if (i === 2 || i === 3) continue; const [u, w] = P(i + 1); for (const h of [0.25, 0.48]) k.metti(bastone([[x, h + k.tra(-0.03, 0.03), z], [(x + u) / 2, h - 0.015, (z + w) / 2], [u, h + k.tra(-0.03, 0.03), w]], [0.034, 0.03, 0.034], 7, 5), '#94704a', 'legno'); } });
}
export function recintoNuovo(): THREE.Group {
  return copia('recinto', (k) => { for (const x of [-1, 0, 1]) { k.metti(bastone([[x, -0.1, 0], [x + 0.01, 0.4, 0], [x - 0.01, 0.78, 0]], [0.062, 0.055, 0.05], 8, 5), TRAVE, 'legno'); k.a(new THREE.SphereGeometry(0.053, 9, 7), '#a37a4e', 'liscio', x - 0.01, 0.785, 0); } for (const y of [0.3, 0.58]) k.metti(bastone([[-1.04, y, 0.03], [-0.5, y - 0.015, 0.04], [0, y + 0.01, 0.035], [0.5, y - 0.015, 0.04], [1.04, y, 0.03]], [0.038, 0.034, 0.038], 7, 10), '#94704a', 'legno'); });
}
const LINGUA = () => { const g = new THREE.LatheGeometry([[0.001, -0.3], [0.13, -0.24], [0.2, -0.1], [0.17, 0.06], [0.09, 0.2], [0.03, 0.31], [0.001, 0.38]].map(([a, b]) => new THREE.Vector2(a, b)), 14), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) + 0.3; p.setX(i, p.getX(i) + Math.sin(y * 7) * 0.035 * y); p.setZ(i, p.getZ(i) + Math.cos(y * 6) * 0.03 * y); } g.computeVertexNormals(); return g; };
export function faloNuovo(): { gruppo: THREE.Group; fiamma: THREE.Mesh } {
  const g = copia('falo', (k) => { k.a(new THREE.CircleGeometry(0.5, 20), '#3b2f2a', 'liscio', 0, 0.02, 0, -Math.PI / 2); k.giro(0, 0.07, 0, 0.52, 0.17, 0.18, 0.27); for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283; k.metti(bastone([[Math.cos(a) * 0.34, 0.06, Math.sin(a) * 0.34], [Math.cos(a) * 0.17, 0.2, Math.sin(a) * 0.17], [-Math.cos(a) * 0.04, 0.38, -Math.sin(a) * 0.04]], [0.065, 0.06, 0.05], 8, 5), '#6a4630', 'legno'); } for (let i = 0; i < 9; i++) k.a(new THREE.IcosahedronGeometry(0.05, 0), '#e0602a', 'lume', k.tra(-0.18, 0.18), 0.06, k.tra(-0.18, 0.18)); });
  const f = copia('fiamma', (k) => { k.a(LINGUA(), '#ffa040', 'fuoco'); for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.5; k.a(LINGUA(), '#ffa040', 'fuoco', Math.cos(a) * 0.13, -0.1, Math.sin(a) * 0.13, 0, a, 0, 0.55, 0.62, 0.55); } });
  const fiamma = f.children[0] as THREE.Mesh; fiamma.castShadow = false; fiamma.position.y = 0.52; g.add(fiamma);
  return { gruppo: g, fiamma };
}
export function chioscoNuovo(): THREE.Group {
  const g = copia('chiosco', (k) => {
    k.muro(2, 0.88, 0.76, 0, '#b98a58', 'assi', { z: 0.3, pancia: 0.008, gronda: 0.2 }); k.asse(2.16, 0.07, 0.98, '#e2c28e', 0, 0.94, 0.3); for (const x of [-1, 1]) { k.asse(0.1, 2.05, 0.1, TRAVE, x * 0.98, 1.02, -0.05); k.asse(0.09, 2.3, 0.09, TRAVE, x * 0.98, 1.1, -0.42); k.asse(0.07, 0.4, 0.07, TRAVE, x * 0.98, 1.85, 0.12, 0.9); } k.asse(2.05, 0.09, 0.09, TRAVE, 0, 2.03, -0.05); k.asse(1.9, 0.05, 0.3, '#a37a4e', 0, 1.45, -0.36);
    const n = 14; for (let i = 0; i < n; i++) { const w = 2.36 / n, s = new THREE.PlaneGeometry(w, 1, 1, 8), p = s.attributes.position; for (let j = 0; j < p.count; j++) { const t = 0.5 - p.getY(j); p.setXYZ(j, p.getX(j), t < 0.86 ? -t * 0.5 - 0.1 * Math.sin(t * 3.6) : -0.44 - (t - 0.86) * 1.3 + (Math.abs(p.getX(j)) < 0.001 ? -0.04 : 0), t < 0.86 ? t * 1.6 : 1.376); } s.computeVertexNormals(); k.metti(s, i % 2 ? '#f6ecd8' : '#d9604c', 'stoffa', new THREE.Matrix4().makeTranslation(-1.18 + (i + 0.5) * w, 2.42, -0.5)); k.a(new THREE.CircleGeometry(w / 2, 10, Math.PI, Math.PI), i % 2 ? '#f6ecd8' : '#d9604c', 'stoffa', -1.18 + (i + 0.5) * w, 1.8, 0.876); }
    k.a(new THREE.LatheGeometry([[0.001, 0], [0.17, 0.01], [0.23, 0.1], [0.22, 0.24], [0.25, 0.27], [0.23, 0.28], [0.2, 0.24], [0.001, 0.22]].map(([a, b]) => new THREE.Vector2(a, b)), 18), '#5c5a66', 'liscio', -0.5, 0.97, 0.3); for (let i = 0; i < 12; i++) k.a(new THREE.SphereGeometry(0.045, 8, 6), k.varia('#7a4526', 0.05), 'liscio', -0.5 + k.tra(-0.13, 0.13), 1.2 + k.tra(0, 0.04), 0.3 + k.tra(-0.13, 0.13));
    for (let i = 0; i < 5; i++) { k.a(new THREE.ConeGeometry(0.05, 0.15, 9, 1, true), i % 2 ? '#e2c28e' : '#d9604c', 'stoffa', 0.12 + i * 0.13, 1.05, 0.45, Math.PI, 0, 0); k.a(new THREE.SphereGeometry(0.034, 7, 5), '#7a4526', 'liscio', 0.12 + i * 0.13, 1.13, 0.45); }
    for (const x of [-0.7, -0.4, 0.3, 0.6]) k.coccio(x, -0.36, 0.55, 1.47, k.uno(['#c9764a', '#7fa0b0', '#e0be62'])); k.fila(-1, 0.72, 1, 0.72, 0.06, 0.14);
  });
  g.add(ombra(1.4)); return g;
}
export function piazzaMusicaNuova(): THREE.Group {
  const g = copia('piazzamusica', (k) => {
    k.a(new THREE.CylinderGeometry(1.32, 1.36, 0.22, 32), '#a89c88', 'liscio', 0, 0.11, 0); k.giro(0, 0.1, 0, 1.36, 0.23, 0.14, 0.3); for (let i = 0; i < 13; i++) { const x = -1.26 + i * 0.21, l = 2 * Math.sqrt(Math.max(0.05, 1.34 ** 2 - x * x)); k.asse(0.2, 0.05, l, '#b98a58', x, 0.235, 0); }
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2, x = Math.cos(a) * 1.15, z = Math.sin(a) * 1.15; k.a(new THREE.CylinderGeometry(0.05, 0.062, 1.62, 10), '#f1e8d6', 'legno', x, 1.03, z); k.a(new THREE.CylinderGeometry(0.09, 0.07, 0.08, 10), '#e0b050', 'liscio', x, 1.8, z); k.a(new THREE.CylinderGeometry(0.085, 0.1, 0.1, 10), '#e0b050', 'liscio', x, 0.29, z);
      const b = ((i + 1) / 6) * Math.PI * 2, u = Math.cos(b) * 1.15, w = Math.sin(b) * 1.15; k.metti(bastone([[x, 1.78, z], [(x + u) / 2, 1.66, (z + w) / 2], [u, 1.78, w]], [0.03, 0.03], 6, 8), '#f1e8d6', 'legno'); if (i !== 1) { k.metti(bastone([[x, 0.66, z], [(x + u) / 2, 0.66, (z + w) / 2], [u, 0.66, w]], [0.028, 0.028], 6, 4), '#f1e8d6', 'legno'); for (let j = 1; j < 6; j++) k.a(new THREE.CylinderGeometry(0.014, 0.014, 0.4, 5), '#f1e8d6', 'liscio', x + ((u - x) * j) / 6, 0.45, z + ((w - z) * j) / 6); } }
    k.punta(1.62, 0.85, 1.76, '#6484bd', 'coppo', 0.21); k.a(new THREE.SphereGeometry(0.1, 14, 10), '#e0b050', 'liscio', 0, 2.7, 0);
  });
  return g;
}
/** Casetta di bottega (senza specie). */
export function bottegaNuova(colore: string, seme: number): THREE.Group {
  const g = copia('bottega' + colore + (seme % 3), (k) => { const muro = '#f0e0bf'; k.muro(1.3, 1.05, 1.1, 0, muro); for (const [y, h] of [[0.06, 0.14], [0.19, 0.12]]) { k.fila(-0.66, 0.57, -0.26, 0.57, y, h); k.fila(0.26, 0.57, 0.66, 0.57, y, h); for (const s of [-1, 1]) k.fila(s * 0.67, -0.55, s * 0.67, 0.55, y, h); } for (const x of [-1, 1]) for (const z of [-1, 1]) k.asse(0.08, 1.05, 0.08, TRAVE, x * 0.66, 0.52, z * 0.56);
    k.falde(1.75, 0.8, 1.45, 0.98, colore, { muro, muroL: 1.3, muroP: 1.1, grande: 0.17 }); k.porta(0, 0, 0.56, 0.38, 0.64, '#7a5232'); for (const x of [-0.44, 0.44]) k.finestra(x, 0.6, 0.57, 0.22, 0.26, {}); });
  g.add(ombra(1.1)); return g;
}
/** La stanza in più delle case cresciute, col camino. */
export function stanzaNuova(c: Colori, alto: number): THREE.Group {
  return copia('stanza' + c.muro + c.tetto + alto, (k) => { k.muro(1.1, 1.02, 1.1, 0, c.muro); for (const [y, h] of [[0.06, 0.14], [0.19, 0.12]]) { k.fila(-0.55, 0.57, 0.55, 0.57, y, h); k.fila(-0.57, -0.55, -0.57, 0.55, y, h); } for (const x of [-1, 1]) for (const z of [-1, 1]) k.asse(0.08, 1.02, 0.08, TRAVE, x * 0.56, 0.51, z * 0.56); k.falde(1.5, 0.72, 1.4, 0.95, c.tetto, { muro: c.muro, muroL: 1.1, muroP: 1.1, grande: 0.17 }); k.finestra(0, 0.62, 0.57, 0.3, 0.32, { sportelli: c.porta, cassetta: true }); k.camino(0.25, 1.2, alto + 0.35, -0.15, 0.24); });
}
/** La collinetta in più della tana del tasso. */
export const collinaNuova = () => copia('collina' + STAGIONE.valore, (k) => { k.a(new THREE.SphereGeometry(0.8, 26, 14, 0, 6.2832, 0, 1.65), STAGIONE.valore === 'inverno' ? '#6f8048' : '#5f8a3c', 'erba', 0, 0, 0, 0, 0, 0, 1, 0.9, 1); });
/** Il portico davanti alla porta, con le lanterne appese quando la casa è più grande. */
export function porticoNuovo(c: Colori, base: number, alto: number, fronte: number, lanterne: boolean): THREE.Group {
  return copia(['portico', c.tetto, base, alto, fronte, lanterne].join('|'), (k) => { const zp = fronte + 0.6; for (const x of [-0.62, 0.62]) { k.asse(0.1, alto - base, 0.1, TRAVE, x, (alto + base) / 2, zp); k.asse(0.06, 0.32, 0.06, TRAVE, x * 0.86, alto - 0.14, zp, 0, 0, x > 0 ? -0.75 : 0.75); if (!base) k.sasso(x, 0.05, zp, 0.2, 0.14, 0.2); }
    k.asse(1.5, 0.09, 0.09, TRAVE, 0, alto, zp); for (const x of [-0.62, 0, 0.62]) k.asse(0.07, 0.07, 0.75, TRAVE, x, alto + 0.09, fronte + 0.3, 0.24); if (base) for (let i = 0; i < 5; i++) k.asse(1.4, 0.05, 0.13, '#a37a4e', 0, base, fronte + 0.05 + i * 0.14);
    // il tettuccio di coppi a una falda
    k.spiovente(1.62, 0.86, alto + 0.24, fronte - 0.06, 0.24, c.tetto);
    if (lanterne) for (const x of [-0.62, 0.62]) { k.a(new THREE.CylinderGeometry(0.05, 0.043, 0.12, 9), '#ffd890', 'lume', x, alto - 0.2, zp + 0.13); k.a(new THREE.ConeGeometry(0.085, 0.07, 9), '#453d42', 'liscio', x, alto - 0.105, zp + 0.13); k.a(new THREE.CylinderGeometry(0.055, 0.06, 0.02, 9), '#453d42', 'liscio', x, alto - 0.27, zp + 0.13); k.a(smusso(0.02, 0.02, 0.18, 0.005), '#453d42', 'liscio', x, alto - 0.06, zp + 0.07); } });
}

let _sbuffo: THREE.SpriteMaterial | null = null;
/** Uno sbuffo di fumo morbido (guarda sempre verso di noi). */
export function sbuffo(r: number): THREE.Group {
  if (!_sbuffo) {
    const t = texture(64, (c, l) => { for (const [x, y, q, a] of [[0.5, 0.52, 0.3, 0.55], [0.36, 0.44, 0.22, 0.4], [0.63, 0.4, 0.24, 0.4], [0.5, 0.3, 0.2, 0.3], [0.42, 0.66, 0.2, 0.3]]) { const g = c.createRadialGradient(x * l, y * l, 0, x * l, y * l, q * l); g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, l, l); } });
    _sbuffo = new THREE.SpriteMaterial({ map: t, color: '#e6e4e0', transparent: true, depthWrite: false, opacity: 0.6 });
  }
  const s = new THREE.Sprite(_sbuffo), g = new THREE.Group(); s.scale.setScalar(r * 3.4); g.add(s); return g;
}
