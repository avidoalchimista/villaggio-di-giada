// Volpe, riccio e papere, da zero: pelle liscia, pelo corto e pettinato, occhi vivi, vestiti sulla forma del corpo.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { GRANA, materiale } from '../src/scena/nuovo/luce';
import { campo, geometria, maxMorbido, type Pezzo } from '../src/scena/nuovo/forma';
import { batti, C, giuPasso, L, lega, mix, muoviBipede, N, occhi, OSSA, pelo, scheletro, sm, stoffa, viso, type Osso, type V } from '../src/scena/nuovo/corpo';
import { creaSpecie, type Bestia } from '../src/scena/nuovo/specie';
import { CASA } from './terreno';
import { PALI } from './casa';
import { altezza, LAGO, SENTIERO } from './terreno';

// ─────────────── VOLPE ───────────────
export function creaVolpe() {
  const P: Pezzo[] = [], m = (osso: Osso, a: V, r: V, k?: number, tipo?: string) => P.push({ osso: N[osso], a, ra: 0, r, k, tipo }), t = (osso: Osso, a: V, b: V, ra: number, rb: number, k?: number, x: Partial<Pezzo> = {}) => P.push({ osso: N[osso], a, b, ra, rb, k, ...x });
  m('bacino', [0, 0.39, 0], [0.142, 0.15, 0.125], 0.05); m('busto', [0, 0.545, 0], [0.132, 0.16, 0.112], 0.05); t('collo', [0, 0.66, 0], [0, 0.75, 0.01], 0.078, 0.085, 0.05);
  m('testa', [0, 0.9, 0.01], [0.2, 0.172, 0.178], 0.06); m('testa', [0.13, 0.85, 0.045], [0.092, 0.066, 0.09], 0.05); m('testa', [-0.13, 0.85, 0.045], [0.092, 0.066, 0.09], 0.05);
  t('testa', [0, 0.845, 0.12], [0, 0.832, 0.265], 0.083, 0.036, 0.055);
  for (const [s, o, b, a, c, st] of [[1, 'orS', 'brS', 'avS', 'coS', 'stS'], [-1, 'orD', 'brD', 'avD', 'coD', 'stD']] as [number, Osso, Osso, Osso, Osso, Osso][]) {
    t(o, [s * 0.118, 1.03, -0.01], [s * 0.172, 1.245, -0.02], 0.082, 0.014, 0.04, { piatto: 0.5 }); t(o, [s * 0.122, 1.05, 0.036], [s * 0.166, 1.2, 0.012], 0.047, 0.008, 0.015, { piatto: 0.55, meno: true });
    t(b, [s * 0.108, 0.62, 0], [s * 0.215, 0.56, 0.005], 0.046, 0.042, 0.03); t(a, [s * 0.215, 0.56, 0.005], [s * 0.325, 0.475, 0.025], 0.041, 0.037, 0.02); m(a, [s * 0.342, 0.462, 0.03], [0.048, 0.046, 0.043], 0.02);
    t(c, [s * 0.075, 0.34, 0], [s * 0.082, 0.195, 0.012], 0.074, 0.055, 0.035); t(st, [s * 0.082, 0.195, 0.012], [s * 0.084, 0.07, 0], 0.053, 0.044, 0.02); m(st, [s * 0.086, 0.04, 0.036], [0.053, 0.04, 0.086], 0.025);
  }
  t('c1', [0, 0.36, -0.09], [0, 0.31, -0.23], 0.042, 0.075, 0.03); t('c2', [0, 0.31, -0.23], [0, 0.345, -0.37], 0.08, 0.108, 0.04); t('c3', [0, 0.345, -0.37], [0, 0.48, -0.47], 0.108, 0.1, 0.04); t('c4', [0, 0.48, -0.47], [0, 0.635, -0.485], 0.09, 0.018, 0.04);
  const f = campo(P), ara: V = C('#d8702c'), chiaro = C('#f7ead3'), bruno = C('#4a2a20'), cupo = C('#b9521f');
  // maglione: il corpo un poco più largo, tagliato a collo, polsi e vita
  const sotto = campo(P.filter((p) => ['bacino', 'busto', 'collo', 'brS', 'brD', 'avS', 'avD'].includes(OSSA[p.osso])).map((p) => ({ ...p, k: 0.032 })));
  const maglia = (x: number, y: number, z: number) => { const o = Math.abs(x) > 0.15 ? 0.021 : 0.017; let d = sotto(x, y, z) - o - 0.012 * sm(-y, -0.42, -0.36); d = maxMorbido(d, 0.335 - y + Math.max(0, Math.abs(x) - 0.17) * -1.2, 0.016); d = maxMorbido(d, y - 0.7, 0.016); return maxMorbido(d, (Math.abs(x) - 0.302) * 0.79 - (y - 0.493) * 0.61, 0.012); };
  const g = geometria(f, P, [-0.42, -0.03, -0.62], [0.42, 1.3, 0.34], 0.0165, (x, y, z, n) => {
    let c = mix(cupo, ara, sm(n[1] + z * 1.5, -0.7, 0.4)); const testa = sm(y, 0.72, 0.76);
    const muso = testa * (1 - sm(y - 0.845 - Math.max(0, Math.abs(x) - 0.05) * 0.35 + Math.max(0, 0.16 - z) * 0.35, -0.014, 0.014)) * sm(z, -0.06, 0.02); c = mix(c, chiaro, muso);
    const petto = (1 - testa) * sm(z, 0.04, 0.075) * (1 - sm(Math.abs(x), 0.065, 0.09)) * sm(y, 0.28, 0.33); c = mix(c, chiaro, petto);
    const coda = sm(-z, 0.2, 0.26) * (1 - sm(y, 0.76, 0.8)); c = mix(c, chiaro, coda * sm(y + Math.sin(Math.atan2(x, z + 0.47) * 6) * 0.012, 0.5, 0.535));
    const gamba = (1 - sm(y, 0.15, 0.24)) * (1 - coda) * (Math.abs(x) > 0.02 ? 1 : 0); c = mix(c, bruno, gamba); if (y < 0.65 && z > -0.1) c = mix(c, bruno, sm(Math.abs(x), 0.235, 0.27));
    const or = sm(y, 1.05, 1.08); if (or) { const dentro = n[2] > 0.15 && z > -0.02 ? 1 : 0; const ax = Math.abs(x) - 0.118 - (y - 1.03) * 0.25; c = mix(c, dentro && Math.abs(ax) < 0.062 * (1 - (y - 1.03) / 0.24) ? C('#f0d3bb') : bruno, dentro && Math.abs(ax) < 0.062 * (1 - (y - 1.03) / 0.24) ? or * 0.9 : sm(y, 1.13, 1.17)); }
    let l = 1; l *= 1 - 0.45 * testa; l *= 1 - testa * sm(z, 0.17, 0.25) * 0.9; for (const s of [1, -1]) l *= sm(Math.hypot(x - s * 0.087, (y - 0.918) * 0.9, z - 0.165), 0.05, 0.075); l += coda * 0.7; if (y < 0.05) l *= 0.5; if (maglia(x, y, z) < 0.006) l = 0;
    return [...c, l] as [number, number, number, number];
  });
  const sk = scheletro({ bacino: [0, 0.38, 0], busto: [0, 0.46, 0], collo: [0, 0.67, 0], testa: [0, 0.76, 0], orS: [0.115, 1.02, -0.01], orD: [-0.115, 1.02, -0.01], brS: [0.11, 0.62, 0], avS: [0.215, 0.56, 0.005], brD: [-0.11, 0.62, 0], avD: [-0.215, 0.56, 0.005], coS: [0.075, 0.34, 0], stS: [0.082, 0.195, 0.012], coD: [-0.075, 0.34, 0], stD: [-0.082, 0.195, 0.012], c1: [0, 0.36, -0.09], c2: [0, 0.31, -0.23], c3: [0, 0.345, -0.37], c4: [0, 0.48, -0.47] });
  const gr = new THREE.Group(); gr.add(sk.radice);
  gr.add(lega(g, materiale({ coloriVertice: true, morbido: 0.5, terra: false, testaV: 'attribute float aPelo;', prima: 'if (aPelo < .02) transformed -= normal * .006;', grana: 'c *= .86;' }), sk));
  const p = pelo(g, 10, 0.03, 118); gr.add(lega(p.g, p.m, sk, false));
  const gm = geometria(maglia, P, [-0.4, 0.28, -0.22], [0.4, 0.76, 0.22], 0.015, () => [1, 1, 1, 0]); gr.add(lega(gm, stoffa('#3f7f86', '#f0e2c4', 6.2, 0.26), sk));
  // sciarpa
  const S: Pezzo[] = []; const giri = 14; for (let i = 0; i < giri; i++) { const a = (i / giri) * 6.283, b = ((i + 1) / giri) * 6.283, q = (w: number): V => [Math.sin(w) * 0.108, 0.708 + Math.cos(w) * -0.012, 0.006 + Math.cos(w) * 0.104]; S.push({ osso: N.collo, a: q(a), b: q(b), ra: 0.037, k: 0.02 }); }
  S.push({ osso: N.busto, a: [0.055, 0.685, 0.13], b: [0.085, 0.5, 0.155], ra: 0.036, rb: 0.044, k: 0.02, piatto: 0.45 }, { osso: N.collo, a: [0.045, 0.695, 0.125], ra: 0.042, k: 0.02 });
  gr.add(lega(geometria(campo(S), S, [-0.17, 0.42, -0.17], [0.17, 0.78, 0.22], 0.013, () => [1, 1, 1, 0]), stoffa('#e3a93c', '#c4553a', 11, 0.2), sk));
  const v = viso(sk.b.testa, [0, 0.76, 0], f, { x: 0.087, y: 0.918, r: 0.047, iride: '#c98624', scuro: '#6b3a12', palpebra: '#c8662a', ciglio: '#7a3a1c', naso: [0.025, 0.852, 0], bocca: 0.05, boccaY: 0.808 });
  return { gr, sk, v };
}

// ─────────────── RICCIO ───────────────
export function creaRiccio() {
  const P: Pezzo[] = [], m = (osso: Osso, a: V, r: V, k?: number) => P.push({ osso: N[osso], a, ra: 0, r, k }), t = (osso: Osso, a: V, b: V, ra: number, rb: number, k?: number, x: Partial<Pezzo> = {}) => P.push({ osso: N[osso], a, b, ra, rb, k, ...x });
  m('bacino', [0, 0.25, 0], [0.15, 0.135, 0.14], 0.05); m('busto', [0, 0.35, -0.005], [0.135, 0.13, 0.125], 0.05); t('collo', [0, 0.43, 0], [0, 0.48, 0.01], 0.09, 0.095, 0.05);
  m('testa', [0, 0.575, 0], [0.172, 0.15, 0.155], 0.05); t('testa', [0, 0.545, 0.1], [0, 0.545, 0.215], 0.078, 0.03, 0.05); for (const s of [1, -1]) m('testa', [s * 0.1, 0.525, 0.05], [0.075, 0.062, 0.08], 0.05);
  for (const [s, o, b, a, c, st] of [[1, 'orS', 'brS', 'avS', 'coS', 'stS'], [-1, 'orD', 'brD', 'avD', 'coD', 'stD']] as [number, Osso, Osso, Osso, Osso, Osso][]) {
    m(o, [s * 0.148, 0.675, 0.025], [0.042, 0.044, 0.02], 0.015); t(b, [s * 0.105, 0.395, 0.01], [s * 0.18, 0.32, 0.02], 0.041, 0.037, 0.03); t(a, [s * 0.18, 0.32, 0.02], [s * 0.232, 0.24, 0.045], 0.036, 0.034, 0.02);
    t(c, [s * 0.075, 0.19, 0.01], [s * 0.08, 0.1, 0.015], 0.058, 0.048, 0.03); t(st, [s * 0.08, 0.1, 0.015], [s * 0.082, 0.045, 0.01], 0.046, 0.042, 0.02); m(st, [s * 0.084, 0.03, 0.035], [0.045, 0.031, 0.068], 0.02);
  }
  const f = campo(P), pancia = C('#efdcb9'), pel = C('#c79a66'), buio = C('#7b5438');
  const spine = (x: number, y: number, z: number, n: V) => { const testa = y > 0.47; if (Math.abs(x) > 0.165 && y < 0.45) return false; return testa ? z < 0.055 - Math.max(0, 0.68 - y) * 0.62 && y > 0.5 : z < -0.03 && y > 0.2 && n[2] < 0.1; };
  const sotto = campo(P.filter((p) => ['bacino', 'busto', 'collo'].includes(OSSA[p.osso]))), manica = campo(P.filter((p) => ['brS', 'brD'].includes(OSSA[p.osso])));
  const maglia = (x: number, y: number, z: number) => { const mn = maxMorbido(manica(x, y, z) - 0.018, (Math.abs(x) - 0.105) * 0.72 - (y - 0.395) * 0.7 - 0.066, 0.01), to = sotto(x, y, z) - 0.02, h = Math.max(0.03 - Math.abs(mn - to), 0) / 0.03; let d = Math.min(mn, to) - h * h * 0.0075; d = maxMorbido(d, 0.17 - y, 0.014); return maxMorbido(d, y - 0.462, 0.014); };
  const g = geometria(f, P, [-0.3, -0.03, -0.22], [0.3, 0.77, 0.27], 0.0145, (x, y, z, n) => {
    let c = mix(pel, pancia, sm(z, 0.02, 0.09)); if (y > 0.47) c = mix(c, C('#f3e2c2'), sm(z, 0.05, 0.12)); if (y < 0.1 || Math.abs(x) > 0.2) c = mix(c, C('#b07f55'), 0.8); if (y > 0.645 && Math.abs(x) > 0.12) c = n[2] > 0.3 ? C('#e3a28c') : pel;
    if (spine(x, y, z, n)) c = buio; let l = y > 0.47 ? 0.6 : 0.9; l *= 1 - sm(z, 0.14, 0.2); for (const s of [1, -1]) l *= sm(Math.hypot(x - s * 0.07, y - 0.598, z - 0.13), 0.042, 0.062); if (y > 0.645 && Math.abs(x) > 0.12) l *= 0.3; if (maglia(x, y, z) < 0.014) l = 0; return [...c, l] as [number, number, number, number];
  });
  const sk = scheletro({ bacino: [0, 0.24, 0], busto: [0, 0.3, 0], collo: [0, 0.43, 0], testa: [0, 0.48, 0], orS: [0.148, 0.65, 0.02], orD: [-0.148, 0.65, 0.02], brS: [0.105, 0.395, 0.01], avS: [0.18, 0.32, 0.02], brD: [-0.105, 0.395, 0.01], avD: [-0.18, 0.32, 0.02], coS: [0.075, 0.19, 0.01], stS: [0.08, 0.1, 0.015], coD: [-0.075, 0.19, 0.01], stD: [-0.08, 0.1, 0.015], c1: [0, 0.2, -0.1], c2: [0, 0.2, -0.12], c3: [0, 0.2, -0.14], c4: [0, 0.2, -0.16] });
  const gr = new THREE.Group(); gr.add(sk.radice);
  gr.add(lega(g, materiale({ coloriVertice: true, morbido: 0.5, terra: false, grana: 'c *= .88;' }), sk)); const p = pelo(g, 8, 0.02, 128); gr.add(lega(p.g, p.m, sk, false));
  gr.add(lega(geometria(maglia, P, [-0.26, 0.15, -0.22], [0.26, 0.5, 0.22], 0.014, () => [1, 1, 1, 0]), stoffa('#f3e6cd', '#cf5a45', 15, 0.42), sk));
  // aculei veri: coni sottili, scuri alla base e chiari in punta, legati alle stesse ossa
  const pos = g.attributes.position, nor = g.attributes.normal, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, A = { p: [] as number[], n: [] as number[], c: [] as number[], i: [] as number[], w: [] as number[] }, usati: V[] = [], X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3();
  for (let q = 0; q < pos.count; q++) { const i = (q * 7919) % pos.count, x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), n: V = [nor.getX(i), nor.getY(i), nor.getZ(i)]; if (!spine(x, y, z, n)) continue; if (usati.some((u) => Math.hypot(u[0] - x, u[1] - y, u[2] - z) < 0.0165)) continue; usati.push([x, y, z]);
    const h1 = Math.sin(i * 12.9) * 0.5, h2 = Math.sin(i * 78.2) * 0.5; Z.set(n[0] + h1 * 0.35, n[1] + 0.12 + h2 * 0.35, n[2] - 0.55).normalize(); X.set(Z.y, -Z.x, 0.1).normalize(); Y.crossVectors(Z, X).normalize(); X.crossVectors(Y, Z); const l = 0.07 + 0.02 * h2, r = 0.0088;
    for (let k = 0; k < 4; k++) { const a = k * 1.5708, b = a + 1.5708; for (const [w, h] of [[a, 0], [b, 0], [a, 1]]) { const e = h ? 0 : r; A.p.push(x + (X.x * Math.cos(w) + Y.x * Math.sin(w)) * e + Z.x * l * h, y + (X.y * Math.cos(w) + Y.y * Math.sin(w)) * e + Z.y * l * h, z + (X.z * Math.cos(w) + Y.z * Math.sin(w)) * e + Z.z * l * h); const nn = new THREE.Vector3(X.x * Math.cos(w) + Y.x * Math.sin(w) + n[0], X.y * Math.cos(w) + Y.y * Math.sin(w) + n[1], X.z * Math.cos(w) + Y.z * Math.sin(w) + n[2]).normalize(); A.n.push(nn.x, nn.y, nn.z); A.c.push(...(h ? C('#f4e3c0') : C('#6a4630'))); for (let e2 = 0; e2 < 4; e2++) { A.i.push(si.getComponent(i, e2)); A.w.push(sw.getComponent(i, e2)); } } } }
  const ga = new THREE.BufferGeometry(); ga.setAttribute('position', new THREE.Float32BufferAttribute(A.p, 3)); ga.setAttribute('normal', new THREE.Float32BufferAttribute(A.n, 3)); ga.setAttribute('color', new THREE.Float32BufferAttribute(A.c, 3)); ga.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(A.i, 4)); ga.setAttribute('skinWeight', new THREE.Float32BufferAttribute(A.w, 4)); gr.add(lega(ga, materiale({ coloriVertice: true, lati: THREE.DoubleSide, normaleFissa: true, morbido: 0.4, terra: false }), sk));
  const v = viso(sk.b.testa, [0, 0.48, 0], f, { x: 0.07, y: 0.598, r: 0.038, iride: '#7a4a24', scuro: '#3a2012', palpebra: '#e0c294', ciglio: '#7b5438', naso: [0.024, 0.556, 0], bocca: 0.04, boccaY: 0.518 });
  return { gr, sk, v };
}

// ─────────────── PAPERE ───────────────
function creaPapera(piccola: boolean) {
  const gr = new THREE.Group(), testa = new THREE.Group(), z = piccola ? 1.25 : 1; const P: Pezzo[] = [{ osso: 0, a: [0, 0.06, 0], ra: 0, r: [0.13, 0.1, 0.2] }, { osso: 0, a: [0, 0.11, -0.16], b: [0, 0.19, -0.25], ra: 0.06, rb: 0.014, k: 0.06 }, { osso: 0, a: [0, 0.1, 0.13], b: [0, 0.2, 0.15], ra: 0.07, rb: 0.05, k: 0.06 }];
  const T: Pezzo[] = [{ osso: 0, a: [0, 0, 0], ra: 0, r: [0.083 * z, 0.08 * z, 0.086 * z] }, { osso: 0, a: [0, -0.07, -0.01], b: [0, 0, 0], ra: 0.052, k: 0.04 }]; const bianco = piccola ? C('#f6cf5c') : C('#e6dfd0'), ombra = piccola ? C('#dc9c34') : C('#bfb39f');
  const mat = materiale({ coloriVertice: true, morbido: 0.55, terra: false, grana: '{ vec2 u = vec2(atan(vLocale.x, vLocale.y) * 5., vLocale.z * 26.); u.x += floor(u.y) * .5; vec2 f = fract(u) - vec2(.5, 0.); float d = length(f * vec2(1., 1.1)); c *= 1. - .1 * smoothstep(.4, .5, d) * smoothstep(.62, .5, d) * step(vLocale.z, .1); c *= .95 + .08 * rum3(vLocale * 60.); }' });
  const fa = (p: Pezzo[], a: V, b: V) => { const viso = p === T, o = new THREE.Mesh(geometria(campo(p), p, a, b, piccola ? 0.022 : 0.016, (x, y, q) => [...mix(ombra, bianco, sm(y, -0.02, 0.1)), viso ? 0.75 * sm(Math.hypot(Math.abs(x) - 0.056 * z, y - 0.022 * z, q - 0.053 * z), 0.012, 0.034) * (1 - sm(q, 0.06, 0.085)) : 1] as [number, number, number, number]), mat); o.castShadow = o.receiveShadow = true;
    const pe = pelo(o.geometry, piccola ? 5 : 7, piccola ? 0.026 : 0.016, piccola ? 90 : 120), s = new THREE.Mesh(pe.g, pe.m); s.receiveShadow = true; o.add(s); return o; };
  gr.add(fa(P, [-0.16, -0.06, -0.29], [0.16, 0.27, 0.24])); const te = fa(T, [-0.13, -0.15, -0.13], [0.13, 0.13, 0.13]); testa.add(te); testa.position.set(0, 0.285, 0.165); gr.add(testa);
  for (const s of [1, -1]) { const W: Pezzo[] = [{ osso: 0, a: [0, 0, 0], ra: 0, r: [0.03, 0.062, 0.12] }, { osso: 0, a: [0, 0.02, -0.08], b: [0, 0.05, -0.17], ra: 0.035, rb: 0.008, k: 0.04 }]; const w = fa(W, [-0.06, -0.09, -0.2], [0.06, 0.09, 0.15]); w.position.set(s * 0.115, 0.09, -0.02); w.rotation.y = s * 0.12; gr.add(w); w.name = 'ala'; }
  const arancio = materiale({ colore: '#ee9332', morbido: 0.5, terra: false }), be = new THREE.Mesh(mergeGeometries([new THREE.SphereGeometry(1, 14, 10).scale(0.042, 0.014, 0.062).translate(0, 0.004, 0), new THREE.SphereGeometry(1, 14, 10).scale(0.035, 0.01, 0.05).translate(0, -0.014, -0.004)])!, arancio); be.position.set(0, -0.012, 0.115 * (piccola ? 1.1 : 1)); testa.add(be);
  const oc = new THREE.MeshBasicMaterial({ color: '#1c1413' }), lu = new THREE.MeshBasicMaterial({ color: '#ffffff' }); for (const s of [1, -1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.0185 * z, 12, 10), oc); e.position.set(s * 0.056 * z, 0.022 * z, 0.053 * z); testa.add(e); const h = new THREE.Mesh(new THREE.SphereGeometry(0.005 * z, 6, 5), lu); h.position.set(s * 0.061 * z, 0.029 * z, 0.066 * z); testa.add(h); }
  if (piccola) gr.scale.setScalar(0.46); gr.userData.testa = testa; return gr;
}

/** Il resto del villaggio: chi passeggia in tondo, chi sta seduto, chi chiacchiera, chi si appollaia. */
function creaVicini() {
  const gr = new THREE.Group(), curva = (p: [number, number][]) => new THREE.CatmullRomCurve3(p.map(([x, z]) => new THREE.Vector3(x, 0, z)), true);
  const prato = curva([[-2.4, 1.2], [-4.2, 0.9], [-5.4, 0.2], [-6.6, -0.9], [-5.6, -1.6], [-4.7, 0.1], [-3.5, 0.2]]), davanti = curva([[0.7, 4.3], [2.4, 4.7], [4.6, 4.6], [5.9, 3.4], [6.2, 4.6], [4.2, 5.6], [1.6, 5.6]]), dietro = curva([[2.2, -2.9], [3.7, -1.9], [4.6, -3.6], [6.6, -3.4], [6.9, -4.9], [4.9, -5.4], [1.6, -5.2], [0.7, -4.0]]);
  type Vicino = { b: Bestia; via?: THREE.CatmullRomCurve3; vel?: number; da?: number; x?: number; z?: number; y?: number; giro?: number; seduto?: boolean; parla?: number; saluta?: number };
  const v: Vicino[] = [
    { b: creaSpecie('cavallo'), via: dietro, vel: 0.42, da: 0.12 }, { b: creaSpecie('daino'), via: dietro, vel: 0.38, da: 0.62 },
    { b: creaSpecie('lepre'), via: prato, vel: 0.4, da: 0.1 }, { b: creaSpecie('asino'), via: davanti, vel: 0.34, da: 0.05 },
    { b: creaSpecie('mucca'), x: -3.95, z: 3.35, giro: 0.95, parla: 0 }, { b: creaSpecie('maiale'), x: -3.05, z: 3.8, giro: -0.75, parla: 3.1 },
    { b: creaSpecie('scoiattolo'), x: 1.35, z: -0.55, giro: -0.1, saluta: 8 }, { b: creaSpecie('papera'), x: 0.95, z: 3.45, giro: 0.7 }];
  const c = Math.cos(CASA.giro), s = Math.sin(CASA.giro); v.push({ b: creaSpecie('tasso'), x: CASA.x + c * 0.72 + s * 1.47, z: CASA.z - s * 0.72 + c * 1.47, y: 0.055, giro: CASA.giro + 0.05, seduto: true });
  const pc = PALI[0][3], pr = PALI[1][1]; v.push({ b: creaSpecie('corvo'), x: pc[0], z: pc[1], y: altezza(pc[0], pc[1]) + 0.655, giro: 0.7 }, { b: creaSpecie('pettirosso'), x: pr[0], z: pr[1], y: altezza(pr[0], pr[1]) + 0.655, giro: 0.1 });
  for (const q of v) { gr.add(q.b.gr); q.b.gr.traverse((o) => { o.userData.vivo = true; }); }
  const p = new THREE.Vector3(), tg = new THREE.Vector3();
  return { gr, v, muovi(t: number) { v.forEach((q, i) => {
    const g = q.b.gr, sguardo = Math.sin(t * 0.4 + i * 1.9) * 0.55 * Math.max(0, Math.sin(t * 0.23 + i * 2.3));
    if (q.via) { const l = q.via.getLength(), d = t * q.vel!; q.via.getPointAt((q.da! + d / l) % 1, p); q.via.getTangentAt((q.da! + d / l) % 1, tg); const fase = d / (0.105 * q.b.scala); g.position.set(p.x, altezza(p.x, p.z) + 0.01 - giuPasso(fase, 0.9) * q.b.scala, p.z); g.rotation.y = Math.atan2(tg.x, tg.z); muoviBipede(q.b, t, fase, 0.9, 0, sguardo * 0.5, i); return; }
    const k = q.saluta ? (t % q.saluta) - 2 : 9, sal = q.saluta ? sm(k, 0, 0.6) * (1 - sm(k, 2.8, 3.4)) : 0; g.position.set(q.x!, q.y ?? altezza(q.x!, q.z!) + 0.005, q.z!); g.rotation.y = q.giro!; muoviBipede(q.b, t, 0, 0, sal, sguardo, i);
    const b = q.b.sk.b;
    if (q.seduto) { g.position.y = 0.355 - 0.31 * q.b.scala; b.coS.rotation.set(-1.4, 0.12, 0); b.coD.rotation.set(-1.4, -0.12, 0); b.stS.rotation.x = 1.25 + Math.sin(t * 1.6) * 0.12; b.stD.rotation.x = 1.25 - Math.sin(t * 1.6) * 0.12; b.brS.rotation.set(-0.45, 0, -0.62); b.brD.rotation.set(-0.45, 0, 0.62); }
    // chi parla muove le braccia e annuisce, a turno
    if (q.parla !== undefined) { const o = sm(Math.sin(t * 0.55 + q.parla), 0.1, 0.5); b.testa.rotation.x += Math.sin(t * 5.2) * 0.05 * o; b.brS.rotation.set(-0.75 * o + Math.sin(t * 3.4) * 0.22 * o, 0, -0.72 + 0.3 * o); b.avS.rotation.set(-0.9 * o, 0, -0.22 + Math.sin(t * 3.4 + 1) * 0.2 * o); b.brD.rotation.set(-0.45 * o - Math.sin(t * 2.9) * 0.18 * o, 0, 0.72 - 0.2 * o); b.avD.rotation.set(-0.7 * o, 0, 0.22); }
  }); } };
}

export function creaAnimali(pontile: THREE.Object3D) {
  const gruppo = new THREE.Group(), volpe = creaVolpe(), riccio = creaRiccio(); volpe.gr.scale.setScalar(1.0);
  gruppo.add(volpe.gr, riccio.gr);
  // il riccio pesca seduto in fondo al pontile
  pontile.updateMatrixWorld(); riccio.gr.position.copy(pontile.localToWorld(new THREE.Vector3(0.04, 0.025 - 0.125, 1.2))); riccio.gr.rotation.y = pontile.rotation.y;
  const canna = new THREE.Group(); canna.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, -0.05, -0.12], [0, 0.16, 0.24], [0, 0.42, 0.62], [0, 0.55, 0.98]].map((p) => new THREE.Vector3(...(p as V)))), 20, 0.0085, 6), materiale({ colore: '#a8743f', grana: GRANA.legno, terra: false }))); canna.children[0].castShadow = true; canna.position.set(0, 0.3, 0.17); riccio.gr.add(canna);
  const filo = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3)), new THREE.LineBasicMaterial({ color: '#f5efe2', transparent: true, opacity: 0.75 })); filo.frustumCulled = false; gruppo.add(filo);
  const gall = new THREE.Group(), su = new THREE.Mesh(new THREE.SphereGeometry(0.034, 14, 8, 0, 7, 0, 1.571), materiale({ colore: '#d8402f', terra: false })), giu = new THREE.Mesh(new THREE.SphereGeometry(0.034, 14, 8, 0, 7, 1.571, 1.571), materiale({ colore: '#fbf4e6', terra: false })); gall.add(su, giu); gruppo.add(gall);
  const vicini = creaVicini(); gruppo.add(vicini.gr);
  const papere = [creaPapera(false), creaPapera(true), creaPapera(true)]; gruppo.add(...papere);
  gruppo.traverse((o) => { o.userData.vivo = true; });

  const st = { u: 0.36, verso: 1, fermo: 0, passo: 0, giro: 0, v: 0, saluta: 0 }; let primaT = -1;
  const p = new THREE.Vector3(), tg = new THREE.Vector3(), lung = SENTIERO.getLength();
  const giro = (k: number) => { const a = k; return [LAGO.x + 0.2 + Math.cos(a) * 0.85, LAGO.z + 0.12 + Math.sin(a) * 0.62] as const; };
  /** la volpe va e viene sul sentiero e ogni tanto si ferma a salutare: tutto dipende solo da t, così ogni istante si può ridisegnare */
  const GIRO = 30, tappe = (t: number) => { const k = ((t % GIRO) + GIRO) % GIRO; // 0-7 ferma e saluta, 7-14 va alla porta, 14-17 ferma, 17-26 torna, 26-30 si gira
    const e = (a: number, b: number) => { const q = Math.min(1, Math.max(0, (k - a) / (b - a))); return q * q * (3 - 2 * q) * 0.35 + q * 0.65; };
    if (k < 7) return { u: 0.33, va: 0, dir: 0 }; if (k < 14) return { u: L(0.33, 0.06, e(7, 14)), va: 1, dir: -1 }; if (k < 17) return { u: 0.06, va: 0, dir: 0 }; if (k < 26) return { u: L(0.06, 0.33, e(17, 26)), va: 1, dir: 1 }; return { u: 0.33, va: 0, dir: 0 }; };

  return {
    gruppo,
    muovi(t: number, dt: number) {
      if (t < primaT) st.v = 0; primaT = t;
      // VOLPE
      const s = tappe(t); SENTIERO.getPointAt(s.u, p); SENTIERO.getTangentAt(s.u, tg); st.v += (s.va - st.v) * Math.min(1, dt * 6); const mira = s.dir === 0 ? 0.12 : Math.atan2(tg.x * s.dir, tg.z * s.dir); let dg = mira - st.giro; dg = Math.atan2(Math.sin(dg), Math.cos(dg)); st.giro += dg * Math.min(1, dt * 5);
      const fase = (s.u * lung) / 0.105, v = st.v;
      volpe.gr.position.set(p.x, altezza(p.x, p.z) + 0.012 - giuPasso(fase, v), p.z); volpe.gr.rotation.y = st.giro;
      const k = ((t % GIRO) + GIRO) % GIRO, sal = sm(k, 1.0, 1.7) * (1 - sm(k, 5.2, 5.9));
      muoviBipede(volpe, t, fase, v, sal, Math.sin(t * 0.43) * 0.5 * Math.max(0, Math.sin(t * 0.21 + 1)) * (1 - v));
      // RICCIO
      const r = riccio.sk.b, res2 = Math.sin(t * 1.8 + 1), tira = Math.max(0, Math.sin(t * 0.5) - 0.94) * 14; r.bacino.rotation.set(-0.06, 0, 0); r.busto.rotation.set(0.06 + res2 * 0.012 - tira * 0.06, 0, 0); r.busto.scale.setScalar(1 + res2 * 0.01); r.collo.rotation.set(0.06, 0, 0); r.testa.rotation.set(0.1 + Math.sin(t * 0.6) * 0.03, 0.3 * Math.sin(t * 0.33 + 1), Math.sin(t * 0.5) * 0.06);
      r.coS.rotation.set(-1.36, 0.16, 0); r.coD.rotation.set(-1.36, -0.16, 0); r.stS.rotation.x = 1.0 + Math.sin(t * 2.2) * 0.28; r.stD.rotation.x = 1.0 - Math.sin(t * 2.2) * 0.28;
      r.brS.rotation.set(-0.75, -0.55, -0.35); r.avS.rotation.set(-0.7, -0.5, -0.2); r.brD.rotation.set(-0.85, 0.55, 0.35); r.avD.rotation.set(-0.7, 0.5, 0.2); occhi(riccio.v, batti(t, 1.7), Math.sin(t * 0.33 + 1) * 0.25, -0.12);
      canna.rotation.x = -tira * 0.12 + Math.sin(t * 0.9) * 0.015; riccio.gr.updateMatrixWorld(); const punta = canna.localToWorld(new THREE.Vector3(0, 0.55, 0.98)); gall.position.set(punta.x + 0.12, LAGO.acqua + 0.008 + Math.sin(t * 2.3) * 0.006 - tira * 0.02, punta.z + 0.1); gall.rotation.z = Math.sin(t * 1.9) * 0.15; const fa = filo.geometry.attributes.position; fa.setXYZ(0, punta.x, punta.y, punta.z); fa.setXYZ(1, gall.position.x, gall.position.y + 0.034, gall.position.z); fa.needsUpdate = true;
      vicini.muovi(t);
      // PAPERE in fila
      papere.forEach((q, i) => { const a = t * 0.16 + 3.9 - i * 0.42 - (i ? 0.12 : 0), [x, z] = giro(a), [x2, z2] = giro(a + 0.05); q.position.set(x, LAGO.acqua - 0.012 + Math.sin(t * 2 + i) * 0.005, z); q.rotation.set(Math.sin(t * 1.7 + i) * 0.02, Math.atan2(x2 - x, z2 - z), Math.sin(t * 2.3 + i * 2) * 0.03); const te = q.userData.testa as THREE.Object3D; te.rotation.set(Math.sin(t * 1.1 + i) * 0.06, Math.sin(t * 0.6 + i * 2) * 0.35, 0); });
    },
    /** da lontano bastano pochi strati di pelo */
    lontani(cam: THREE.Vector3) { gruppo.traverse((o) => { if (o.name !== 'pelo') return; const g = (o as THREE.Mesh).geometry, d = o.parent!.position.distanceTo(cam); g.setDrawRange(0, d > 13 ? Math.floor(g.userData.pieno * 0.5 / 3) * 3 : Infinity); }); },
    passi(a: THREE.Vector4[], c: THREE.Vector4[]) { const f = volpe.gr.position; a[0].set(f.x, f.z, 0.42, 1); { const g = vicini.v[3].b.gr.position; a[1].set(g.x, g.z, 0.42, 1); }; c[0].set(papere[0].position.x, papere[0].position.z, 0.75, 0.7); c[1].set(gall.position.x, gall.position.z, 0.42, 0.6); c[2].set(papere[2].position.x, papere[2].position.z, 0.45, 0.5); },
  };
}
