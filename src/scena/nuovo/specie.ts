// Tutte le altre specie, adulte e in piedi: ognuna è una scheda (forme, colori, vestito) sopra lo stesso corpo.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { materiale } from './luce';
import { campo, distanza, geometria, maxMorbido, type Pezzo } from './forma';
import { C, lega, mix, N, OSSA, pelo, scheletro, sm, stoffa, viso, type Osso, type Scheletro, type V, type Viso } from './corpo';

export type Bestia = { gr: THREE.Group; sk: Scheletro; v: Viso; scala: number };
type Punto = { x: number; y: number; z: number; ax: number; n: V; /** altezza sopra il collo */ h: number; testa: number; tronco: boolean; tipo: string };
type Scheda = {
  scala: number; gambe?: number; largo?: number; cranio: V; guance?: [number, number, number, number]; muso: [V, V, number, number]; pezzi: (agg: Agg) => void;
  colore: (p: Punto) => V; pelo: number; occhi: [number, number, number]; iride: [string, string]; palpebra: string; ciglio: string;
  naso: [number, number]; narici?: V; bocca: [number, number]; veste?: { tipo: 'maglia' | 'gilet'; a: string; b: string; passo: number; riga: number }; sciarpa?: [string, string];
  sopra?: (testa: THREE.Group, corpo: THREE.Group) => void; uccello?: boolean; zoccoli?: boolean; becco?: boolean; mani?: number;
};
/** aggiungi un pezzo: per la testa le altezze partono dal collo */
type Agg = { t: (o: Osso, a: V, b: V, ra: number, rb: number, x?: Partial<Pezzo>) => void; m: (o: Osso, a: V, r: V, x?: Partial<Pezzo>) => void; due: (f: (s: number, L: 'S' | 'D') => void) => void };
const rumoreV = (x: number, y: number, z: number) => Math.sin(x * 3.1 + 1.3) * Math.cos(y * 2.7 + x) + Math.sin(z * 3.7 + y * 1.9);

const tubo = (p: V[], r: number[], col: string) => { const c = new THREE.CatmullRomCurve3(p.map((q) => new THREE.Vector3(...q))), g = new THREE.TubeGeometry(c, 14, 1, 8), a = g.attributes.position, q = new THREE.Vector3(); for (let i = 0; i <= 14; i++) { const t = i / 14, k = t * (r.length - 1), w = Math.min(Math.floor(k), r.length - 2), rr = r[w] + (r[w + 1] - r[w]) * (k - w); c.getPointAt(t, q); for (let j = 0; j <= 8; j++) { const n = i * 9 + j; a.setXYZ(n, q.x + (a.getX(n) - q.x) * rr, q.y + (a.getY(n) - q.y) * rr, q.z + (a.getZ(n) - q.z) * rr); } } g.computeVertexNormals(); void col; return g; };
const oggetto = (g: THREE.BufferGeometry[], col: string) => { const m = new THREE.Mesh(mergeGeometries(g.map((q) => { const n = q.index ? q.toNonIndexed() : q; n.deleteAttribute('uv'); return n; }))!, materiale({ colore: col, morbido: 0.4, terra: false, grana: 'c *= .86 + .24 * rum3(vLocale * 45.);' })); m.castShadow = m.receiveShadow = true; return m; };

const SCHEDE: Record<string, Scheda> = {
  tasso: {
    scala: 0.98, largo: 1.14, cranio: [0.205, 0.17, 0.175], guance: [0.12, 0.085, 0.045, 0.085], muso: [[0, 0.09, 0.12], [0, 0.078, 0.25], 0.085, 0.042], pelo: 1.05, occhi: [0.088, 0.155, 0.043], iride: ['#4f86a8', '#1f3a50'], palpebra: '#38323a', ciglio: '#efe8da', naso: [0.03, 0.095], bocca: [0.048, 0.048],
    pezzi: ({ m, t, due }) => { due((s, L) => m(`or${L}`, [s * 0.16, 0.285, -0.015], [0.052, 0.05, 0.028])); t('c1', [0, -0.02, -0.1], [0, -0.03, -0.2], 0.05, 0.03); },
    colore: ({ ax, h, z, testa, n, tipo, x, y }) => {
      let c = mix(C('#6f6c74'), C('#918d92'), sm(n[1], -0.4, 0.6)); if (tipo.startsWith('br') || tipo.startsWith('av') || tipo.startsWith('st') || tipo.startsWith('co')) c = C('#3a353c');
      if (testa) { const banda = sm(ax, 0.04 + (0.2 - z) * 0.05, 0.055 + (0.2 - z) * 0.06) * (1 - sm(ax, 0.118 + (0.2 - z) * 0.12, 0.138 + (0.2 - z) * 0.12)) * sm(h, 0.085, 0.105) * sm(0.27 - z, 0.02, 0.05); c = mix(C('#f4eee2'), C('#2f2b32'), banda); if (tipo.startsWith('or')) c = z > -0.005 && n[2] > 0.5 ? C('#efe6da') : C('#2f2b32'); }
      void x; void y; return c;
    }, veste: { tipo: 'gilet', a: '#a8443a', b: '#e9c98a', passo: 9, riga: 0.18 },
  },
  lepre: {
    scala: 0.95, largo: 0.95, cranio: [0.178, 0.168, 0.168], guance: [0.085, 0.085, 0.06, 0.085], muso: [[0, 0.09, 0.12], [0, 0.092, 0.17], 0.07, 0.052], pelo: 1, occhi: [0.092, 0.16, 0.046], iride: ['#8a5a30', '#3f2412'], palpebra: '#b9a58e', ciglio: '#75604c', naso: [0.019, 0.108], bocca: [0.036, 0.072],
    pezzi: ({ m, t, due }) => { due((s, L) => { t(`or${L}`, [s * 0.07, 0.27, -0.02], [s * 0.125, 0.62, -0.05], 0.06, 0.034, { piatto: 0.5 }); t(`or${L}`, [s * 0.078, 0.32, 0.02], [s * 0.122, 0.585, -0.016], 0.032, 0.02, { piatto: 0.6, meno: true }); m('testa', [s * 0.03, 0.08, 0.175], [0.04, 0.034, 0.036]); }); m('c1', [0, -0.02, -0.17], [0.075, 0.075, 0.07]); },
    colore: ({ ax, h, z, testa, tronco, n, tipo }) => { let c = mix(C('#a08b75'), C('#c1ab92'), sm(n[1], -0.5, 0.5)); if (testa) { c = mix(c, C('#f4ebdc'), sm(z, 0.09, 0.14) * (1 - sm(h, 0.1, 0.13))); if (tipo.startsWith('or')) c = z > -0.045 && n[2] > 0.2 && ax < 0.15 ? C('#eebcae') : h > 0.56 ? C('#54443a') : c; } else { if (tipo === 'c1') c = C('#fbf5ea'); if (tronco && z > 0.06 && ax < 0.08) c = mix(c, C('#f4ebdc'), 0.9); } return c; },
    veste: { tipo: 'maglia', a: '#d78a94', b: '#fbeee0', passo: 13, riga: 0.3 },
  },
  scoiattolo: {
    scala: 0.8, largo: 0.98, cranio: [0.19, 0.172, 0.17], guance: [0.1, 0.085, 0.07, 0.085], muso: [[0, 0.09, 0.12], [0, 0.09, 0.19], 0.07, 0.036], pelo: 1.1, occhi: [0.092, 0.158, 0.047], iride: ['#6a4424', '#2c170b'], palpebra: '#a8512a', ciglio: '#6d2f16', naso: [0.02, 0.107], bocca: [0.04, 0.068],
    pezzi: ({ t, due }) => { due((s, L) => { t(`or${L}`, [s * 0.108, 0.28, -0.01], [s * 0.14, 0.44, -0.02], 0.055, 0.007, { piatto: 0.6 }); t(`or${L}`, [s * 0.112, 0.3, 0.024], [s * 0.132, 0.385, 0.01], 0.026, 0.008, { piatto: 0.6, meno: true }); }); t('c1', [0, -0.03, -0.09], [0, 0.04, -0.24], 0.06, 0.1); t('c2', [0, 0.04, -0.24], [0, 0.27, -0.33], 0.105, 0.125); t('c3', [0, 0.27, -0.33], [0, 0.5, -0.33], 0.125, 0.12); t('c4', [0, 0.5, -0.33], [0, 0.6, -0.45], 0.115, 0.07); },
    colore: ({ ax, h, z, testa, tronco, n, tipo }) => { let c = mix(C('#9c4826'), C('#c4653a'), sm(n[1], -0.6, 0.4)); if (tipo[0] === 'c' && tipo.length === 2 && tipo !== 'co') return mix(C('#a84c26'), C('#d98a55'), sm(n[2], 0.3, -0.8)); if (testa) { c = mix(c, C('#f6e6cc'), sm(z, 0.07, 0.12) * (1 - sm(h, 0.095, 0.125))); if (tipo.startsWith('or') && h > 0.37) c = C('#6d2f16'); else if (tipo.startsWith('or') && n[2] > 0.4 && z > -0.012) c = C('#edc4a4'); } else if (tronco && z > 0.05 && ax < 0.085) c = C('#f6e6cc'); return c; },
    veste: { tipo: 'gilet', a: '#5f8550', b: '#dfe0a8', passo: 14, riga: 0.2 }, sciarpa: ['#efe2c6', '#b8573f'],
  },
  daino: {
    scala: 1.08, gambe: 0.08, largo: 0.92, cranio: [0.17, 0.168, 0.17], guance: [0.075, 0.09, 0.06, 0.09], muso: [[0, 0.09, 0.1], [0, 0.062, 0.275], 0.088, 0.048], pelo: 0.75, occhi: [0.1, 0.158, 0.047], iride: ['#6f4526', '#2b160b'], palpebra: '#a87342', ciglio: '#6a4122', naso: [0.03, 0.084], bocca: [0.044, 0.034], zoccoli: true,
    pezzi: ({ t, m, due }) => { due((s, L) => { t(`or${L}`, [s * 0.15, 0.225, -0.02], [s * 0.33, 0.29, -0.03], 0.058, 0.012, { piatto: 0.5 }); t(`or${L}`, [s * 0.18, 0.236, 0.02], [s * 0.29, 0.275, -0.004], 0.032, 0.01, { piatto: 0.6, meno: true }); }); m('c1', [0, 0, -0.13], [0.045, 0.07, 0.045]); },
    colore: ({ ax, x, y, h, z, testa, tronco, n, tipo }) => { let c = mix(C('#9d693c'), C('#c08a55'), sm(n[1], -0.6, 0.5)); if (testa) { c = mix(c, C('#f3e4cb'), sm(z, 0.05, 0.1) * (1 - sm(h, 0.05, 0.08))); if (tipo.startsWith('or') && n[2] > 0.2 && z > -0.03) c = C('#efd0b8'); } else { if (tronco && z > 0.05 && ax < 0.075) c = C('#f3e4cb'); else if (tipo === 'c1') c = C('#f8efdf'); else if (y > 0.2) { const q = [x * 15 + 40, y * 15, z * 15 + 40].map((u) => u - Math.floor(u) - 0.5); if (Math.hypot(...q) < 0.27) c = C('#f3e4cb'); } } return c; },
    veste: { tipo: 'gilet', a: '#6d7f4c', b: '#d9c78f', passo: 7, riga: 0.12 }, sciarpa: ['#b5503f', '#f0dcb8'],
    sopra: (te) => { const g: THREE.BufferGeometry[] = []; for (const s of [-1, 1]) { g.push(tubo([[s * 0.07, 0.28, -0.02], [s * 0.13, 0.4, -0.06], [s * 0.2, 0.5, -0.06], [s * 0.19, 0.64, -0.02]], [0.02, 0.018, 0.016, 0.008], ''), tubo([[s * 0.115, 0.38, -0.055], [s * 0.1, 0.45, 0.0], [s * 0.1, 0.5, 0.02]], [0.014, 0.012, 0.007], ''), tubo([[s * 0.195, 0.5, -0.06], [s * 0.26, 0.57, -0.07], [s * 0.28, 0.63, -0.05]], [0.014, 0.012, 0.007], '')); for (const [x, y, z] of [[0.19, 0.64, -0.02], [0.1, 0.5, 0.02], [0.28, 0.63, -0.05]]) g.push(new THREE.SphereGeometry(0.0085, 8, 6).translate(s * x, y, z)); } te.add(oggetto(g, '#c9ae86')); },
  },
  cavallo: {
    scala: 1.16, gambe: 0.1, largo: 1.02, cranio: [0.158, 0.168, 0.17], guance: [0.06, 0.09, 0.075, 0.095], muso: [[0, 0.1, 0.1], [0, 0.005, 0.3], 0.112, 0.086], pelo: 0.5, occhi: [0.108, 0.165, 0.045], iride: ['#6b4122', '#29140a'], palpebra: '#8d5230', ciglio: '#3c2116', naso: [0.02, 0.03], narici: [0.04, 0.03, 0.014], bocca: [0.052, -0.022], zoccoli: true,
    pezzi: ({ t, m, due }) => { due((s, L) => { t(`or${L}`, [s * 0.088, 0.285, -0.03], [s * 0.112, 0.43, -0.03], 0.043, 0.01, { piatto: 0.65 }); t(`or${L}`, [s * 0.09, 0.3, 0.0], [s * 0.108, 0.39, -0.008], 0.02, 0.008, { piatto: 0.7, meno: true }); }); for (const [y, z, r] of [[0.33, 0.01, 0.05], [0.3, -0.08, 0.06], [0.21, -0.16, 0.065], [0.1, -0.17, 0.065], [0.0, -0.13, 0.06]]) m('testa', [0.01, y, z], [r * 0.72, r * 1.25, r], { tipo: 'criniera', k: 0.025 }); t('testa', [0, 0.32, 0.08], [0.035, 0.225, 0.165], 0.045, 0.014, { tipo: 'criniera', k: 0.012 });
      t('c1', [0, 0.02, -0.11], [0, -0.03, -0.2], 0.04, 0.06, { tipo: 'criniera' }); t('c2', [0, -0.03, -0.2], [0, -0.16, -0.24], 0.06, 0.07, { tipo: 'criniera' }); t('c3', [0, -0.16, -0.24], [0, -0.27, -0.235], 0.07, 0.05, { tipo: 'criniera' }); },
    colore: ({ ax, y, h, z, testa, n, tipo }) => { if (tipo === 'criniera') return C('#4a2d20'); let c = mix(C('#7d4426'), C('#a5623a'), sm(n[1], -0.6, 0.5)); if (testa) { c = mix(c, C('#f6ecdc'), (1 - sm(ax, 0.022, 0.036)) * sm(z, 0.11, 0.15) * (1 - sm(h, 0.24, 0.26))); c = mix(c, C('#5c3526'), sm(z, 0.27, 0.34) * 0.6); } else if (y < 0.24) c = mix(C('#f3e8d6'), c, sm(y, 0.15, 0.22)); return c; },
    veste: { tipo: 'maglia', a: '#3f5f94', b: '#e9dcc0', passo: 5.2, riga: 0.2 },
  },
  asino: {
    scala: 1.04, gambe: 0.05, largo: 1.03, cranio: [0.17, 0.168, 0.168], guance: [0.07, 0.09, 0.07, 0.09], muso: [[0, 0.09, 0.1], [0, 0.03, 0.25], 0.105, 0.088], pelo: 0.95, occhi: [0.1, 0.165, 0.045], iride: ['#7a5535', '#2e1a0e'], palpebra: '#83807f', ciglio: '#4a4645', naso: [0.02, 0.05], narici: [0.038, 0.055, 0.0125], bocca: [0.052, 0.002], zoccoli: true,
    pezzi: ({ t, m, due }) => { due((s, L) => { t(`or${L}`, [s * 0.09, 0.28, -0.03], [s * 0.185, 0.6, -0.05], 0.054, 0.016, { piatto: 0.55 }); t(`or${L}`, [s * 0.1, 0.32, 0.006], [s * 0.17, 0.545, -0.018], 0.03, 0.011, { piatto: 0.6, meno: true }); }); for (const [y, z, r] of [[0.33, -0.02, 0.045], [0.28, -0.1, 0.048], [0.18, -0.155, 0.05], [0.07, -0.15, 0.05]]) m('testa', [0, y, z], [r * 0.55, r * 1.2, r], { tipo: 'criniera', k: 0.02 }); t('c1', [0, 0, -0.12], [0, -0.07, -0.18], 0.024, 0.021); t('c2', [0, -0.07, -0.18], [0, -0.17, -0.2], 0.021, 0.021); t('c3', [0, -0.18, -0.2], [0, -0.25, -0.2], 0.04, 0.026, { tipo: 'criniera' }); },
    colore: ({ ax, h, z, testa, tronco, n, tipo }) => { if (tipo === 'criniera') return C('#3f3b3c'); let c = mix(C('#767374'), C('#a19c99'), sm(n[1], -0.6, 0.5)); const bianco = C('#efe7da'); if (testa) { c = mix(c, bianco, sm(z, 0.17, 0.225)); if (tipo.startsWith('or')) c = h > 0.55 ? C('#3f3b3c') : n[2] > 0.2 && z > -0.045 ? C('#eedcd0') : c; } else if (tronco && z > 0.05 && ax < 0.08) c = bianco; return c; },
    veste: { tipo: 'maglia', a: '#c98a3c', b: '#f4e6c8', passo: 8, riga: 0.16 },
  },
  mucca: {
    scala: 1.12, gambe: 0.03, largo: 1.2, cranio: [0.18, 0.168, 0.17], guance: [0.075, 0.085, 0.07, 0.09], muso: [[0, 0.09, 0.1], [0, 0.045, 0.22], 0.11, 0.1], pelo: 0.7, occhi: [0.105, 0.175, 0.045], iride: ['#6b4526', '#29160b'], palpebra: '#e9dfd0', ciglio: '#3a3233', naso: [0.02, 0.06], narici: [0.047, 0.07, 0.014], bocca: [0.058, 0.006], zoccoli: true,
    pezzi: ({ t, m, due }) => { due((s, L) => { t(`or${L}`, [s * 0.16, 0.225, -0.02], [s * 0.3, 0.215, -0.02], 0.052, 0.02, { piatto: 0.5 }); t(`or${L}`, [s * 0.19, 0.225, 0.016], [s * 0.27, 0.216, 0.004], 0.026, 0.012, { piatto: 0.6, meno: true }); }); m('testa', [0, 0.3, 0.05], [0.055, 0.03, 0.05]); t('c1', [0, 0, -0.13], [0, -0.09, -0.19], 0.022, 0.019); t('c2', [0, -0.09, -0.19], [0, -0.2, -0.2], 0.019, 0.019); t('c3', [0, -0.21, -0.2], [0, -0.27, -0.2], 0.038, 0.024, { tipo: 'ciuffo' }); },
    colore: ({ x, y, h, z, testa, n, tipo }) => { const nero = C('#38312f'), bi = mix(C('#ddd3c4'), C('#f8f2e6'), sm(n[1], -0.6, 0.5)); if (tipo === 'ciuffo') return nero; let c = bi; if (testa) { c = mix(c, nero, sm(0.115, 0.095, Math.hypot((x - 0.115) * 0.9, (h - 0.19) * 0.8))); if (x < -0.12 && h > 0.2 && !tipo.startsWith('or')) c = nero; c = mix(c, C('#eda9a0'), sm(z - h * 0.35, 0.13, 0.155)); if (tipo.startsWith('or')) c = n[2] > 0.3 ? C('#eda9a0') : nero; } else if (rumoreV(x * 4 + 2, y * 4, z * 4) > 0.55) c = nero; return c; },
    veste: { tipo: 'gilet', a: '#7f95b8', b: '#f3ead6', passo: 10, riga: 0.24 },
    sopra: (te, co) => { const g: THREE.BufferGeometry[] = []; for (const s of [-1, 1]) g.push(tubo([[s * 0.11, 0.28, -0.03], [s * 0.17, 0.33, -0.03], [s * 0.185, 0.4, -0.01]], [0.027, 0.02, 0.006], '')); te.add(oggetto(g, '#e2cfa6')); const ca = oggetto([new THREE.LatheGeometry([[0.012, 0.075], [0.03, 0.06], [0.036, 0.02], [0.05, 0]].map(([a, b]) => new THREE.Vector2(a, b)), 16).translate(0, 0.12, 0.178), new THREE.SphereGeometry(0.014, 8, 6).translate(0, 0.117, 0.178)], '#dba83f'); co.add(ca); co.add(oggetto([new THREE.TorusGeometry(0.13, 0.016, 8, 30).rotateX(Math.PI / 2 + 0.22).translate(0, 0.222, 0.035)], '#a8453a')); },
  },
  maiale: {
    scala: 0.98, largo: 1.24, cranio: [0.202, 0.178, 0.175], guance: [0.115, 0.08, 0.055, 0.09], muso: [[0, 0.115, 0.12], [0, 0.112, 0.205], 0.072, 0.068], pelo: 0.32, occhi: [0.1, 0.185, 0.042], iride: ['#5d7f9c', '#22384a'], palpebra: '#dd9a94', ciglio: '#b0695f', naso: [0.02, 0.115], narici: [0.026, 0.115, 0.0125], bocca: [0.05, 0.03], zoccoli: true,
    pezzi: ({ t, due }) => { due((s, L) => { t(`or${L}`, [s * 0.125, 0.29, -0.01], [s * 0.2, 0.385, 0.045], 0.07, 0.012, { piatto: 0.42 }); t(`or${L}`, [s * 0.135, 0.31, 0.03], [s * 0.185, 0.365, 0.058], 0.036, 0.01, { piatto: 0.5, meno: true }); }); },
    colore: ({ z, h, testa, n, tipo }) => { let c = mix(C('#dc918c'), C('#f2b8af'), sm(n[1], -0.6, 0.5)); if (testa) { c = mix(c, C('#e58a86'), sm(z, 0.235, 0.255)); if (tipo.startsWith('or') && n[2] > 0.3) c = C('#e08c88'); const q = Math.hypot(h - 0.09, z - 0.12); c = mix(c, C('#ec928c'), sm(0.06, 0.02, q) * 0.4); } return c; },
    veste: { tipo: 'maglia', a: '#5b9179', b: '#f5ead2', passo: 10, riga: 0.22 },
    sopra: (_t, co) => { const p: V[] = []; for (let i = 0; i <= 26; i++) { const a = i * 0.5, r = 0.028 * Math.min(1, i / 6); p.push([Math.cos(a) * r, -0.02 + Math.sin(a) * r, -0.15 - i * 0.0042]); } const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map((q) => new THREE.Vector3(...q))), 60, 0.0115, 7); co.add(oggetto([g], '#e59c96')); },
  },
  papera: {
    scala: 0.8, largo: 1.25, cranio: [0.165, 0.165, 0.165], muso: [[0, 0.1, 0.05], [0, 0.1, 0.08], 0.1, 0.1], pelo: 0.75, occhi: [0.082, 0.165, 0.042], iride: ['#5b7f9e', '#213a4e'], palpebra: '#e9e2d2', ciglio: '#c2b69f', naso: [0.02, 0.1], bocca: [0.04, 0.06], uccello: true, becco: true,
    pezzi: ({ t }) => { t('c1', [0, 0, -0.1], [0, 0.08, -0.24], 0.075, 0.018); },
    colore: ({ tipo, n }) => tipo === 'zampa' ? C('#e58a2c') : mix(C('#c5baa6'), C('#ece5d7'), sm(n[1], -0.7, 0.3)),
    sciarpa: ['#5e88b4', '#f3ead6'],
    sopra: (te) => { te.add(oggetto([new THREE.SphereGeometry(1, 20, 12).scale(0.072, 0.022, 0.1).rotateX(0.05).translate(0, 0.112, 0.2), new THREE.SphereGeometry(1, 20, 12).scale(0.058, 0.016, 0.078).rotateX(0.24).translate(0, 0.084, 0.18)], '#ee9332')); },
  },
  pettirosso: {
    scala: 0.62, largo: 1.36, cranio: [0.175, 0.168, 0.17], muso: [[0, 0.1, 0.05], [0, 0.1, 0.08], 0.1, 0.1], pelo: 0.8, occhi: [0.09, 0.165, 0.043], iride: ['#5a3a20', '#20110a'], palpebra: '#b9592f', ciglio: '#4f3a2b', naso: [0.02, 0.1], bocca: [0.04, 0.06], uccello: true, becco: true,
    pezzi: ({ t }) => { t('c1', [0, 0, -0.1], [0, 0.0, -0.22], 0.06, 0.04, { piatto: 0.9 }); t('c2', [0, 0, -0.22], [0, 0.02, -0.34], 0.042, 0.022); },
    colore: ({ tipo, ax, z, h, n, y, testa }) => { if (tipo === 'zampa') return C('#8a5a3c'); let c = mix(C('#6b4f39'), C('#8d6c50'), sm(n[1], -0.6, 0.5)); const petto = testa ? sm(z + 0.02, 0.05, 0.085) * (1 - sm(h, 0.215, 0.245)) : tipo === 'bacino' || tipo === 'busto' || tipo === 'collo' ? sm(z, 0.0, 0.045) * (1 - sm(ax, 0.12, 0.15)) : 0; c = mix(c, C('#dd6a34'), petto); if (!testa && petto > 0.1 && y < 0.42) c = mix(c, C('#efe2cb'), 1 - sm(y, 0.36, 0.42)); return c; },
    sopra: (te) => { te.add(oggetto([new THREE.ConeGeometry(0.034, 0.12, 14).scale(1, 1, 0.8).rotateX(Math.PI / 2 + 0.1).translate(0, 0.115, 0.225)], '#4b3f3a')); },
  },
  corvo: {
    scala: 0.8, largo: 1.0, cranio: [0.17, 0.165, 0.168], muso: [[0, 0.1, 0.05], [0, 0.1, 0.08], 0.1, 0.1], pelo: 0.8, occhi: [0.088, 0.165, 0.046], iride: ['#c98c2c', '#5f3a10'], palpebra: '#3a3f55', ciglio: '#171922', naso: [0.02, 0.1], bocca: [0.04, 0.06], uccello: true, becco: true,
    pezzi: ({ t }) => { t('c1', [0, 0, -0.1], [0, -0.06, -0.24], 0.065, 0.045); t('c2', [0, -0.06, -0.24], [0, -0.11, -0.36], 0.046, 0.026); },
    colore: ({ tipo, n, ax }) => tipo === 'zampa' ? C('#c58a35') : mix(mix(C('#2c3048'), C('#555d82'), sm(n[1], -0.5, 0.7)), C('#3b5470'), (tipo.startsWith('av') || ax > 0.16) ? 0.4 : 0), sciarpa: ['#b8453c', '#ecd9ae'],
    sopra: (te) => { te.add(oggetto([tubo([[0, 0.12, 0.13], [0, 0.12, 0.24], [0, 0.07, 0.345]], [0.062, 0.046, 0.007], ''), tubo([[0, 0.09, 0.13], [0, 0.08, 0.21], [0, 0.066, 0.29]], [0.048, 0.03, 0.006], '')], '#837c80')); const ca = new THREE.Group(); ca.add(oggetto([new THREE.LatheGeometry([[0, 0.135], [0.07, 0.14], [0.1, 0.115], [0.112, 0.02], [0.2, 0.006], [0.205, -0.004], [0.11, 0.0]].map(([a, b]) => new THREE.Vector2(a, b)), 30)], '#7a5638'), oggetto([new THREE.CylinderGeometry(0.108, 0.114, 0.035, 28, 1, true).translate(0, 0.036, 0)], '#b8453c')); const pi = oggetto([new THREE.SphereGeometry(1, 10, 8).scale(0.02, 0.09, 0.007).rotateZ(-0.45).translate(0.145, 0.11, 0.02)], '#e39a3c'); ca.add(pi); ca.position.set(0, 0.262, -0.02); ca.rotation.set(-0.1, 0, 0.09); te.add(ca); },
  },
};
export const NOMI = Object.keys(SCHEDE);

export function creaSpecie(nome: string): Bestia {
  const S = SCHEDE[nome], dl = S.gambe ?? 0, w = S.largo ?? 1, u = !!S.uccello, T = (u ? 0.7 : 0.76) + dl, P: Pezzo[] = [];
  const t = (o: Osso, a: V, b: V, ra: number, rb: number, k?: number, x: Partial<Pezzo> = {}) => P.push({ osso: N[o], a, b, ra, rb, k, tipo: o, ...x }), m = (o: Osso, a: V, r: V, k?: number, x: Partial<Pezzo> = {}) => P.push({ osso: N[o], a, ra: 0, r, k, tipo: o, ...x });
  m('bacino', [0, 0.39 + dl, 0], [0.142 * w, 0.15, 0.125 * w], 0.05); m('busto', [0, 0.545 + dl, 0], [0.132 * (0.5 + w / 2), 0.16, 0.112 * (0.4 + w * 0.6)], 0.05); t('collo', [0, 0.66 + dl, 0], [0, (u ? 0.69 : 0.75) + dl, 0.01], u ? 0.112 : 0.08, u ? 0.128 : 0.086, 0.05);
  m('testa', [0, T + 0.14, 0.01], S.cranio, 0.06); if (S.guance) for (const s of [1, -1]) m('testa', [s * S.guance[0], T + S.guance[1], S.guance[2]], [S.guance[3], S.guance[3] * 0.8, S.guance[3]], 0.05);
  const alza = (a: V): V => [a[0], a[1] + T, a[2]]; if (!u) t('testa', alza(S.muso[0]), alza(S.muso[1]), S.muso[2], S.muso[3], 0.055);
  // gli arti (le ali sono braccia schiacciate; gli uccelli hanno zampe sottili)
  const spx = 0.108 * (0.5 + w / 2), ma = S.zoccoli ? 0.85 : 1;
  for (const [s, b, a, c, st] of [[1, 'brS', 'avS', 'coS', 'stS'], [-1, 'brD', 'avD', 'coD', 'stD']] as [number, Osso, Osso, Osso, Osso][]) {
    if (u) { t(b, [s * spx, 0.62 + dl, 0], [s * 0.225, 0.55 + dl, -0.005], 0.05, 0.062, 0.03, { piatto: 0.7 }); t(a, [s * 0.225, 0.55 + dl, -0.005], [s * 0.35, 0.445 + dl, -0.015], 0.062, 0.022, 0.02, { piatto: 0.6 }); }
    else { t(b, [s * spx, 0.62 + dl, 0], [s * 0.215, 0.56 + dl, 0.005], 0.046, 0.042, 0.03); t(a, [s * 0.215, 0.56 + dl, 0.005], [s * 0.325, 0.475 + dl, 0.025], 0.041, 0.037, 0.02); m(a, [s * 0.342, 0.462 + dl, 0.03], [0.048 * ma, 0.046 * ma, 0.043 * ma], 0.02, { tipo: 'mano' }); }
    const lx = 0.075 * (0.4 + w * 0.6);
    if (u) { t(c, [s * lx, 0.32, 0], [s * lx, 0.17, 0.01], 0.055, 0.021, 0.04); t(st, [s * lx, 0.17, 0.01], [s * lx, 0.03, 0], 0.0185, 0.0185, 0.01, { tipo: 'zampa' }); for (const d of [-0.5, 0, 0.5]) t(st, [s * lx, 0.02, 0], [s * lx + Math.sin(d) * 0.095, 0.014, Math.cos(d) * 0.1], 0.019, 0.013, 0.012, { tipo: 'zampa' }); if (nome === 'papera') m(st, [s * lx, 0.012, 0.052], [0.05, 0.012, 0.05], 0.012, { tipo: 'zampa' }); }
    else { const g = 0.195 + dl * 0.55; t(c, [s * lx, 0.34 + dl, 0], [s * (lx + 0.007), g, 0.012], 0.074 * (0.5 + w / 2), 0.055, 0.035); t(st, [s * (lx + 0.007), g, 0.012], [s * (lx + 0.009), 0.07, 0], 0.053, 0.046, 0.02); m(st, [s * (lx + 0.011), S.zoccoli ? 0.045 : 0.04, S.zoccoli ? 0.016 : 0.036], S.zoccoli ? [0.06, 0.048, 0.068] : [0.053, 0.04, 0.086], 0.02, { tipo: S.zoccoli ? 'zoccolo' : 'piede' }); }
  }
  // pezzi propri: testa e orecchie dal collo, coda dal bacino
  const su = (o: Osso, a: V): V => [a[0], a[1] + (o === 'testa' || o.startsWith('or') ? T : 0.38 + dl), a[2]];
  S.pezzi({ t: (o, a, b, ra, rb, x) => t(o, su(o, a), su(o, b), ra, rb, x?.meno ? 0.015 : 0.035, x), m: (o, a, r, x) => m(o, su(o, a), r, 0.04, x), due: (f) => { f(1, 'S'); f(-1, 'D'); } });

  const f = campo(P), pieni = P.filter((p) => !p.meno);
  const corpoV = campo(P.filter((p) => ['bacino', 'busto', 'collo'].includes(OSSA[p.osso]) ).map((p) => ({ ...p, k: 0.032 }))), manica = campo(P.filter((p) => p.tipo?.startsWith('br') || p.tipo?.startsWith('av')).map((p) => ({ ...p, k: 0.02 })));
  const gilet = S.veste?.tipo === 'gilet';
  const veste = (x: number, y0: number, z: number) => {
    if (!S.veste) return 9; const y = y0 - dl, ax = Math.abs(x);
    let b = corpoV(x, y0, z) - 0.018 - 0.01 * sm(-y, -0.42, -0.36); const br = maxMorbido(manica(x, y0, z) - 0.019, gilet ? (ax - 0.15) * 0.83 - (y - 0.6) * 0.55 : (ax - 0.302) * 0.79 - (y - 0.493) * 0.61, 0.012);
    const h = Math.max(0.03 - Math.abs(b - br), 0) / 0.03; b = Math.min(b, br) - h * h * 0.0075;
    b = maxMorbido(b, 0.335 - y, 0.016); b = maxMorbido(b, y - 0.7, 0.016); return gilet ? maxMorbido(b, 0.026 - ax + Math.max(0, 0.05 - z) * 6 - Math.max(0, y - 0.58) * 0.5, 0.012) : b;
  };
  const eo = S.occhi, alto = T + 0.75; 
  const g = geometria(f, P, [-0.44, -0.03, -0.6], [0.44, alto, 0.42], 0.0185, (x, y, z, n) => {
    let d = 9, tipo = ''; for (const p of pieni) { const e = distanza(p, x, y, z); if (e < d) { d = e; tipo = p.tipo ?? ''; } }
    const h = y - T, testa = h > -0.02 && !['busto', 'bacino', 'brS', 'brD', 'avS', 'avD', 'mano', 'c1', 'c2', 'c3', 'c4'].includes(tipo) ? 1 : 0; let c = tipo === 'zoccolo' ? C(nome === 'maiale' ? '#b86f6a' : '#4a3a33') : S.colore({ x, y: y - dl, z, ax: Math.abs(x), n, h, testa, tronco: ['bacino', 'busto', 'collo'].includes(tipo), tipo: tipo === 'mano' ? 'avS' : tipo === 'piede' ? 'stS' : tipo });
    if (tipo === 'mano' && S.zoccoli) c = mix(c, C(nome === 'maiale' ? '#b86f6a' : '#4a3a33'), sm(Math.abs(x), 0.33, 0.345));
    let l = S.pelo; if (testa) { l *= tipo === 'criniera' ? 1 : 0.6; for (const s of [1, -1]) l *= sm(Math.hypot(x - s * eo[0], (h - eo[1]) * 0.9, z - 0.15), eo[2] * 1.05, eo[2] * 1.6); if (!u) l *= 1 - sm(z, S.muso[1][2] - 0.05, S.muso[1][2] + 0.02) * 0.92; else l *= 1 - sm(z, 0.15, 0.18) * 0.6; if (!u && h < S.bocca[1] + 0.03 && Math.abs(x) < S.bocca[0] * 1.4) l *= 1 - sm(z, S.muso[1][2] - 0.1, S.muso[1][2] - 0.04) * 0.92; }
    if (tipo === 'criniera') l = 1.25; if (tipo[0] === 'c' && tipo.length === 2) l = Math.max(l, nome === 'scoiattolo' ? 1.8 : l); if (tipo === 'zampa' || tipo === 'zoccolo') l = 0; if (tipo === 'mano' && S.zoccoli && Math.abs(x) > 0.34) l = 0; if (veste(x, y, z) < 0.008) l = 0;
    return [...c, l] as [number, number, number, number];
  });
  const lx = 0.075 * (0.4 + w * 0.6), gi = u ? 0.17 : 0.195 + dl * 0.55, cd = P.filter((p) => ['c1', 'c2', 'c3', 'c4'].includes(OSSA[p.osso])), coda = (i: number): V => (cd.find((p) => OSSA[p.osso] === 'c' + i) ?? cd[cd.length - 1])?.a ?? [0, 0.38 + dl, -0.1], or = (s: number): V => P.find((p) => OSSA[p.osso] === (s > 0 ? 'orS' : 'orD'))?.a ?? [s * 0.1, T + 0.25, 0];
  const sk = scheletro({ bacino: [0, 0.38 + dl, 0], busto: [0, 0.46 + dl, 0], collo: [0, 0.67 + dl, 0], testa: [0, T, 0], orS: or(1), orD: or(-1), brS: [spx, 0.62 + dl, 0], avS: [u ? 0.225 : 0.215, 0.56 + dl, 0.005], brD: [-spx, 0.62 + dl, 0], avD: [u ? -0.225 : -0.215, 0.56 + dl, 0.005], coS: [lx, 0.34 + dl, 0], stS: [lx, gi, 0.012], coD: [-lx, 0.34 + dl, 0], stD: [-lx, gi, 0.012], c1: coda(1), c2: coda(2), c3: coda(3), c4: coda(4) });
  const gr = new THREE.Group(); gr.add(sk.radice); gr.scale.setScalar(S.scala);
  gr.add(lega(g, materiale({ coloriVertice: true, morbido: 0.5, terra: false, testaV: 'attribute float aPelo;', prima: 'if (aPelo < .02) transformed -= normal * .003;', grana: 'c *= .97;' }), sk));
  const p = pelo(g, 8, 0.027, 118), pm = lega(p.g, p.m, sk, false); pm.name = 'pelo'; gr.add(pm);
  if (S.veste) gr.add(lega(geometria(veste, P, [-0.42, 0.28 + dl, -0.24], [0.42, 0.76 + dl, 0.24], 0.0155, () => [1, 1, 1, 0]), stoffa(S.veste.a, S.veste.b, S.veste.passo, S.veste.riga), sk));
  if (gilet) { const b: THREE.BufferGeometry[] = []; for (const y of [0.42, 0.5, 0.58]) { let z = 0.4; for (let i = 0; i < 50; i++) { const d = veste(0.055, y + dl, z); if (d < 0.0008) break; z -= d * 0.8; } b.push(new THREE.SphereGeometry(0.0125, 10, 8).scale(1, 1, 0.5).translate(0.055, y - 0.46, z + 0.002)); } sk.b.busto.add(oggetto(b, '#f0dfb6')); }
  if (S.sciarpa) { const R = 0.108 * (u ? 1.3 : 1), Q: Pezzo[] = []; for (let i = 0; i < 14; i++) { const q = (k: number): V => [Math.sin(k) * R, (u ? 0.685 : 0.708) + dl + Math.cos(k) * -0.012, 0.006 + Math.cos(k) * R * 0.97]; Q.push({ osso: N.collo, a: q((i / 14) * 6.283), b: q(((i + 1) / 14) * 6.283), ra: 0.035, k: 0.02 }); } Q.push({ osso: N.busto, a: [0.055, 0.685 + dl, u ? 0.15 : 0.13], b: [0.08, 0.53 + dl, 0.155], ra: 0.034, rb: 0.041, k: 0.02, piatto: 0.45 }); gr.add(lega(geometria(campo(Q), Q, [-0.2, 0.44 + dl, -0.2], [0.2, 0.78 + dl, 0.22], 0.0135, () => [1, 1, 1, 0]), stoffa(S.sciarpa[0], S.sciarpa[1], 11, 0.2), sk)); }
  const v = viso(sk.b.testa, [0, T, 0], f, { x: eo[0], y: T + eo[1], r: eo[2], iride: S.iride[0], scuro: S.iride[1], palpebra: S.palpebra, ciglio: S.ciglio, naso: [S.naso[0], T + S.naso[1], 0], narici: S.narici ? [S.narici[0], T + S.narici[1], S.narici[2]] : undefined, becco: S.becco, bocca: S.bocca[0], boccaY: T + S.bocca[1] });
  if (S.sopra) { const te = new THREE.Group(), co = new THREE.Group(); sk.b.testa.add(te); sk.b.bacino.add(co); if (nome === 'mucca') { sk.b.busto.add(co); co.position.y = -0.0; } S.sopra(te, co); }
  gr.traverse((q) => { q.userData.vivo = true; }); return { gr, sk, v, scala: S.scala };
}
