// Volpe, riccio e papere, da zero: pelle liscia, pelo corto e pettinato, occhi vivi, vestiti sulla forma del corpo.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { GRANA, U, materiale } from './luce';
import { campo, geometria, maxMorbido, pendenza, type Pezzo } from './forma';
import { altezza, LAGO, SENTIERO } from './terreno';

type V = [number, number, number];
const C = (h: string) => { const c = new THREE.Color(h); return [c.r, c.g, c.b] as V; };
const mix = (a: V, b: V, t: number) => a.map((q, i) => q + (b[i] - q) * t) as V;
const sm = THREE.MathUtils.smoothstep, L = THREE.MathUtils.lerp;

// ossa comuni
const OSSA = ['bacino', 'busto', 'collo', 'testa', 'orS', 'orD', 'brS', 'avS', 'brD', 'avD', 'coS', 'stS', 'coD', 'stD', 'c1', 'c2', 'c3', 'c4'] as const;
type Osso = (typeof OSSA)[number]; const N = Object.fromEntries(OSSA.map((o, i) => [o, i])) as Record<Osso, number>;
const PADRE: Record<Osso, Osso | null> = { bacino: null, busto: 'bacino', collo: 'busto', testa: 'collo', orS: 'testa', orD: 'testa', brS: 'busto', avS: 'brS', brD: 'busto', avD: 'brD', coS: 'bacino', stS: 'coS', coD: 'bacino', stD: 'coD', c1: 'bacino', c2: 'c1', c3: 'c2', c4: 'c3' };
type Scheletro = { b: Record<Osso, THREE.Bone>; s: THREE.Skeleton; radice: THREE.Bone };
function scheletro(dove: Record<Osso, V>): Scheletro {
  const b = {} as Record<Osso, THREE.Bone>; for (const o of OSSA) { b[o] = new THREE.Bone(); b[o].name = o; }
  for (const o of OSSA) { const p = PADRE[o], d = dove[o], q = p ? dove[p] : ([0, 0, 0] as V); b[o].position.set(d[0] - q[0], d[1] - q[1], d[2] - q[2]); if (p) b[p].add(b[o]); }
  b.bacino.updateMatrixWorld(true); return { b, s: new THREE.Skeleton(OSSA.map((o) => b[o])), radice: b.bacino };
}
const lega = (g: THREE.BufferGeometry, m: THREE.Material, sk: Scheletro, ombra = true) => { const o = new THREE.SkinnedMesh(g, m); o.castShadow = ombra; o.receiveShadow = true; o.frustumCulled = false; o.bind(sk.s, new THREE.Matrix4()); return o; };

// PELO: strati della stessa pelle in un disegno solo; ogni pelo è un punto sparso a caso, pettinato verso il basso e all'indietro
function pelo(g: THREE.BufferGeometry, strati: number, lungo: number, fitto: number) {
  const n = g.attributes.position.count, out = new THREE.BufferGeometry(), idx: number[] = [], st = new Float32Array(n * strati), gi = g.index!.array;
  for (const k of ['position', 'normal', 'color', 'aPelo', 'skinIndex', 'skinWeight']) { const a = g.attributes[k], A = a.array as Float32Array, B = new (A.constructor as Float32ArrayConstructor)(A.length * strati); for (let s = 0; s < strati; s++) B.set(A, A.length * s); out.setAttribute(k, new THREE.BufferAttribute(B, a.itemSize)); }
  for (let s = 0; s < strati; s++) { st.fill((s + 1) / strati, n * s, n * (s + 1)); for (let i = 0; i < gi.length; i++) idx.push(gi[i] + n * s); }
  // dove non c'è pelo (viso, sotto i vestiti) gli strati non servono
  const lu = g.attributes.aPelo.array, utili = idx.filter((_, i) => { const q = i - (i % 3); return Math.max(lu[idx[q] % n], lu[idx[q + 1] % n], lu[idx[q + 2] % n]) > 0.12; });
  out.setAttribute('aStrato', new THREE.BufferAttribute(st, 1)); out.setIndex(utili);
  const m = materiale({ coloriVertice: true, morbido: 0.5, passa: 0.12, copertura: true, terra: false,
    testaV: 'attribute float aPelo; attribute float aStrato; varying float vK, vPe; varying vec3 vPet;',
    prima: `{ float k = aStrato; vK = k; vPe = aPelo; vec3 giu = vec3(0., -.75, -.65); vec3 pet = giu - normal * dot(giu, normal); vPet = pet; vec3 ar = vec3(sin(uT * 1.9 + position.y * 7. + position.x * 5.), 0., cos(uT * 1.5 + position.z * 6.)) * .12;
      transformed += (normal * k * .85 + (pet * .75 + ar) * k * k) * ${lungo.toFixed(4)} * aPelo; }`,
    testaF: 'varying float vK, vPe; varying vec3 vPet;',
    grana: `{ vec3 q = (vLocale - vPet * vK * .006) * ${fitto.toFixed(1)}; float px = length(fwidth(vLocale)) * ${fitto.toFixed(1)}; vec3 b = floor(q - .5); float dm = 9.; float id = 0.;
      for (int i = 0; i < 8; i++) { vec3 ce = b + vec3(float(i & 1), float((i >> 1) & 1), float(i >> 2)); vec3 h = h33(ce); float d = length(q - ce - .5 - (h - .5) * .75); if (d < dm) { dm = d; id = h.x; } }
      float rag = .66 * (1. - vK * .78) * smoothstep(vK - .28, vK, .5 + .55 * id); float a = smoothstep(rag + .1 + px * .5, rag - .1 - px * .5, dm); a = mix(a, 1. - vK * .8, smoothstep(.9, 2.2, px));
      if (vPe < .12) discard; diffuseColor.a = a; if (a < .06) discard;
      c *= mix(.66, 1.1, vK) * mix(.93 + .14 * id, 1., smoothstep(.8, 2., px)); }` });
  return { g: out, m };
}

// OCCHI: iride grande, bianco che si vede appena, due punti di luce; la palpebra è una calotta che scende
const disegniOcchio = new Map<string, THREE.Texture>();
function disegnoOcchio(iride: string, scuro: string) {
  const k = iride + scuro; if (disegniOcchio.has(k)) return disegniOcchio.get(k)!; const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d')!; x.fillStyle = '#fbf6ec'; x.fillRect(0, 0, 512, 256);
  // il davanti della palla (asse z) sta a u = 0.25 nella sfera di three girata
  const cx = 256, cy = 128, e = (rx: number, col: string | CanvasGradient, dx = 0, dy = 0, ry = rx) => { x.fillStyle = col; x.beginPath(); x.ellipse(cx + dx, cy + dy, rx, ry, 0, 0, 7); x.fill(); };
  e(66, scuro); const g = x.createRadialGradient(cx, cy + 26, 4, cx, cy, 62); g.addColorStop(0, '#ffe2a0'); g.addColorStop(0.45, iride); g.addColorStop(1, scuro); e(60, g); for (let i = 0; i < 40; i++) { const a = i * 0.157; x.strokeStyle = i % 2 ? '#ffffff22' : '#00000018'; x.lineWidth = 2; x.beginPath(); x.moveTo(cx + Math.cos(a) * 30, cy + Math.sin(a) * 30); x.lineTo(cx + Math.cos(a) * 58, cy + Math.sin(a) * 58); x.stroke(); }
  e(35, '#17100f'); e(17, '#ffffff', -23, -27, 19); e(8, '#ffffffdd', 24, 24); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; disegniOcchio.set(k, t); return t;
}
type Viso = { occhi: { palla: THREE.Object3D; su: THREE.Object3D; giu: THREE.Object3D }[]; ciglia: THREE.Object3D[] };
function viso(testa: THREE.Bone, centro: V, f: (x: number, y: number, z: number) => number, o: { x: number; y: number; r: number; iride: string; scuro: string; palpebra: string; ciglio: string; naso: V; bocca: number; boccaY: number }): Viso {
  const gr = new THREE.Group(); gr.position.set(-centro[0], -centro[1], -centro[2]); testa.add(gr);
  const su = (x: number, y: number) => { let z = 0.6; for (let i = 0; i < 60; i++) { const d = f(x, y, z); if (d < 0.0005) break; z -= d * 0.8; } return z; };
  const luce: THREE.Mesh[] = []; const pm = materiale({ colore: o.palpebra, lati: THREE.DoubleSide, morbido: 0.5, terra: false }), cm = materiale({ colore: o.ciglio, morbido: 0.5, terra: false }), nero = materiale({ colore: '#2a1c1a', morbido: 0.4, terra: false });
  const om = new THREE.MeshBasicMaterial({ map: disegnoOcchio(o.iride, o.scuro) }); om.onBeforeCompile = (s) => { s.uniforms.uNotte = U.uNotte; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNotte;').replace('#include <fog_fragment>', 'gl_FragColor.rgb *= mix(vec3(.95), vec3(.42, .42, .55), uNotte);'); };
  const v: Viso = { occhi: [], ciglia: [] };
  for (const s of [1, -1]) {
    const z = su(s * o.x, o.y), n = pendenza(f, s * o.x, o.y, z), socket = new THREE.Group(); socket.position.set(s * o.x - n[0] * o.r * 0.42, o.y - n[1] * o.r * 0.42, z - n[2] * o.r * 0.42); socket.rotation.set(-n[1] * 0.35, Math.atan2(n[0], n[2]) * 0.72, 0); socket.scale.set(1, 1.14, 0.82); gr.add(socket);
    const palla = new THREE.Mesh(new THREE.SphereGeometry(o.r, 28, 20).rotateY(-Math.PI / 2), om); socket.add(palla); luce.push(palla);
    const calotta = new THREE.SphereGeometry(o.r * 1.07, 24, 10, 0, 6.2832, 0, Math.PI * 0.5), a = new THREE.Mesh(calotta, pm), b = new THREE.Mesh(calotta, pm); b.scale.y = -1; const bordo = new THREE.Mesh(new THREE.TorusGeometry(o.r * 1.07, o.r * 0.075, 6, 30, Math.PI).rotateX(Math.PI / 2), nero); a.add(bordo); socket.add(a, b);
    v.occhi.push({ palla, su: a, giu: b });
    const cy = o.y + o.r * 1.62, cg = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([-1, 0, 1].map((k) => { const x = s * o.x * 1.02 + k * o.r * 0.72, y = -Math.abs(k) * o.r * 0.2; return new THREE.Vector3(x - s * o.x, y, su(x, cy + y) + 0.008); })), 10, o.r * 0.14, 7), cm); const fine = new THREE.Group(); fine.position.set(s * o.x, cy, 0); fine.add(cg); gr.add(fine); v.ciglia.push(fine);
  }
  const zn = su(0, o.naso[1]); const naso = new THREE.Mesh(new THREE.SphereGeometry(o.naso[0], 18, 14).scale(1.25, 0.9, 0.9), nero); naso.position.set(0, o.naso[1], zn + o.naso[0] * 0.25); gr.add(naso);
  const lucido = new THREE.Mesh(new THREE.SphereGeometry(o.naso[0] * 0.26, 8, 6).scale(1.4, 0.7, 0.5), new THREE.MeshBasicMaterial({ color: '#c9b8b2' })); lucido.position.set(-o.naso[0] * 0.3, o.naso[1] + o.naso[0] * 0.5, zn + o.naso[0] * 0.95); gr.add(lucido);
  for (const s of [-1, 1]) { const p: THREE.Vector3[] = []; for (let i = 0; i <= 6; i++) { const t = i / 6, x = s * o.bocca * t, y = o.boccaY - Math.sin(t * Math.PI) * o.bocca * 0.24 + t * t * o.bocca * 0.32; p.push(new THREE.Vector3(x, y, su(x, y) + 0.004)); } gr.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 14, 0.0052, 6), nero)); }
  gr.traverse((q) => { q.userData.vivo = true; if ((q as THREE.Mesh).isMesh) q.receiveShadow = true; }); return v;
}
/** chiudi: 0 aperti, 1 chiusi; guarda: x, y */
function occhi(v: Viso, chiudi: number, gx: number, gy: number, ciglia = 0) {
  for (const o of v.occhi) { o.su.rotation.x = L(-0.92, 0.28, chiudi); o.giu.rotation.x = L(1.0, 0.1, chiudi); o.palla.rotation.set(-gy, gx, 0); }
  v.ciglia.forEach((c, i) => { c.position.y = c.userData.y ??= c.position.y; c.position.y += ciglia * 0.012 - chiudi * 0.006; c.rotation.z = (i ? 1 : -1) * ciglia * -0.12; });
}
const batti = (t: number, f: number) => { const k = (t + f) % 4.3, d = (t * 0.37 + f) % 1 > 0.8 ? 0.32 : 9; const b = (x: number) => (x > 0 && x < 0.2 ? Math.sin((x / 0.2) * Math.PI) : 0); return Math.max(b(k), b(k - d)); };
const stoffa = (base: string, riga: string, passo: number, larga: number) => materiale({ colore: base, morbido: 0.45, terra: false, forzaRilievo: 0.005, uniformi: { uRiga: { value: new THREE.Color(riga) } }, testaF: 'uniform vec3 uRiga;',
  grana: `{ float an = atan(vLocale.x, vLocale.z); c = mix(c, uRiga, smoothstep(${larga.toFixed(2)}, ${(larga - 0.06).toFixed(2)}, abs(fract(vLocale.y * ${passo.toFixed(1)}) - .5) * 2.)); vec2 m = vec2(an * 24., vLocale.y * 95.); m.y += abs(fract(m.x) - .5) * 1.2; float mg = abs(fract(m.y) - .5) * 2. * (.5 + abs(fract(m.x) - .5)); c *= .84 + .24 * mg; rilievo = mg; }` });

// ─────────────── VOLPE ───────────────
function creaVolpe() {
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
function creaRiccio() {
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

export function creaAnimali(pontile: THREE.Object3D) {
  const gruppo = new THREE.Group(), volpe = creaVolpe(), riccio = creaRiccio(); volpe.gr.scale.setScalar(1.0);
  gruppo.add(volpe.gr, riccio.gr);
  // il riccio pesca seduto in fondo al pontile
  pontile.updateMatrixWorld(); riccio.gr.position.copy(pontile.localToWorld(new THREE.Vector3(0.04, 0.025 - 0.125, 1.2))); riccio.gr.rotation.y = pontile.rotation.y;
  const canna = new THREE.Group(); canna.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, -0.05, -0.12], [0, 0.16, 0.24], [0, 0.42, 0.62], [0, 0.55, 0.98]].map((p) => new THREE.Vector3(...(p as V)))), 20, 0.0085, 6), materiale({ colore: '#a8743f', grana: GRANA.legno, terra: false }))); canna.children[0].castShadow = true; canna.position.set(0, 0.3, 0.17); riccio.gr.add(canna);
  const filo = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3)), new THREE.LineBasicMaterial({ color: '#f5efe2', transparent: true, opacity: 0.75 })); filo.frustumCulled = false; gruppo.add(filo);
  const gall = new THREE.Group(), su = new THREE.Mesh(new THREE.SphereGeometry(0.034, 14, 8, 0, 7, 0, 1.571), materiale({ colore: '#d8402f', terra: false })), giu = new THREE.Mesh(new THREE.SphereGeometry(0.034, 14, 8, 0, 7, 1.571, 1.571), materiale({ colore: '#fbf4e6', terra: false })); gall.add(su, giu); gruppo.add(gall);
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
      const b = volpe.sk.b, fase = (s.u * lung) / 0.105, v = st.v, sw = Math.sin(fase), res = Math.sin(t * 2.1);
      volpe.gr.position.set(p.x, altezza(p.x, p.z) + 0.012 - (1 - Math.cos(0.54 * sw)) * 0.3 * v, p.z); volpe.gr.rotation.y = st.giro;
      const k = ((t % GIRO) + GIRO) % GIRO, sal = sm(k, 1.0, 1.7) * (1 - sm(k, 5.2, 5.9));
      b.bacino.rotation.set(0, sw * 0.07 * v, Math.sin(fase) * 0.03 * v + (1 - v) * 0.03); b.busto.rotation.set(0.05 * v + res * 0.012, -sw * 0.12 * v, -(1 - v) * 0.02); b.busto.scale.setScalar(1 + res * 0.008);
      const guardo = Math.sin(t * 0.43) * 0.5 * Math.max(0, Math.sin(t * 0.21 + 1)) * (1 - v); b.collo.rotation.set(0, guardo * 0.4, 0); b.testa.rotation.set(-0.03 + res * 0.012 - sal * 0.05, guardo * 0.6 * (1 - sal), sal * 0.13 + Math.sin(t * 0.7) * 0.03);
      b.coS.rotation.x = -sw * 0.54 * v; b.coD.rotation.x = sw * 0.54 * v; b.stS.rotation.x = Math.max(0, Math.cos(fase)) * 0.75 * v; b.stD.rotation.x = Math.max(0, -Math.cos(fase)) * 0.75 * v;
      b.brS.rotation.set(sw * 0.5 * v, 0, L(-0.72, 0.78, sal)); b.avS.rotation.set(-0.35 * v, 0, L(-0.22, 1.05 + Math.sin(t * 8.5) * 0.38, sal)); b.brD.rotation.set(-sw * 0.5 * v, 0, 0.72); b.avD.rotation.set(-0.35 * v, 0, 0.22);
      const co = Math.sin(t * 1.7) * 0.16 + sal * Math.sin(t * 6) * 0.14; b.c1.rotation.set(0, co * 0.6 - sw * 0.1 * v, 0); b.c2.rotation.set(0.05 * Math.sin(t * 1.3), co, 0); b.c3.rotation.set(0, co * 1.1, 0); b.c4.rotation.set(0, co * 1.2, 0);
      const orr = Math.max(0, Math.sin(t * 0.9) - 0.93) * 4; b.orS.rotation.set(0, 0, -0.05 - orr - v * 0.05); b.orD.rotation.set(0, 0, 0.05 + v * 0.05); occhi(volpe.v, Math.max(batti(t, 0), sal * 0.12), guardo * 0.3, 0, sal);
      // RICCIO
      const r = riccio.sk.b, res2 = Math.sin(t * 1.8 + 1), tira = Math.max(0, Math.sin(t * 0.5) - 0.94) * 14; r.bacino.rotation.set(-0.06, 0, 0); r.busto.rotation.set(0.06 + res2 * 0.012 - tira * 0.06, 0, 0); r.busto.scale.setScalar(1 + res2 * 0.01); r.collo.rotation.set(0.06, 0, 0); r.testa.rotation.set(0.1 + Math.sin(t * 0.6) * 0.03, 0.3 * Math.sin(t * 0.33 + 1), Math.sin(t * 0.5) * 0.06);
      r.coS.rotation.set(-1.36, 0.16, 0); r.coD.rotation.set(-1.36, -0.16, 0); r.stS.rotation.x = 1.0 + Math.sin(t * 2.2) * 0.28; r.stD.rotation.x = 1.0 - Math.sin(t * 2.2) * 0.28;
      r.brS.rotation.set(-0.75, -0.55, -0.35); r.avS.rotation.set(-0.7, -0.5, -0.2); r.brD.rotation.set(-0.85, 0.55, 0.35); r.avD.rotation.set(-0.7, 0.5, 0.2); occhi(riccio.v, batti(t, 1.7), Math.sin(t * 0.33 + 1) * 0.25, -0.12);
      canna.rotation.x = -tira * 0.12 + Math.sin(t * 0.9) * 0.015; riccio.gr.updateMatrixWorld(); const punta = canna.localToWorld(new THREE.Vector3(0, 0.55, 0.98)); gall.position.set(punta.x + 0.12, LAGO.acqua + 0.008 + Math.sin(t * 2.3) * 0.006 - tira * 0.02, punta.z + 0.1); gall.rotation.z = Math.sin(t * 1.9) * 0.15; const fa = filo.geometry.attributes.position; fa.setXYZ(0, punta.x, punta.y, punta.z); fa.setXYZ(1, gall.position.x, gall.position.y + 0.034, gall.position.z); fa.needsUpdate = true;
      // PAPERE in fila
      papere.forEach((q, i) => { const a = t * 0.16 + 3.9 - i * 0.42 - (i ? 0.12 : 0), [x, z] = giro(a), [x2, z2] = giro(a + 0.05); q.position.set(x, LAGO.acqua - 0.012 + Math.sin(t * 2 + i) * 0.005, z); q.rotation.set(Math.sin(t * 1.7 + i) * 0.02, Math.atan2(x2 - x, z2 - z), Math.sin(t * 2.3 + i * 2) * 0.03); const te = q.userData.testa as THREE.Object3D; te.rotation.set(Math.sin(t * 1.1 + i) * 0.06, Math.sin(t * 0.6 + i * 2) * 0.35, 0); });
    },
    passi(a: THREE.Vector4[], c: THREE.Vector4[]) { const f = volpe.gr.position; a[0].set(f.x, f.z, 0.42, 1); a[1].set(0, 0, 0, 0); c[0].set(papere[0].position.x, papere[0].position.z, 0.75, 0.7); c[1].set(gall.position.x, gall.position.z, 0.42, 0.6); c[2].set(papere[2].position.x, papere[2].position.z, 0.45, 0.5); },
  };
}
