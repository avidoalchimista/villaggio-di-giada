// Le parti comuni di ogni animale: ossa, pelo, viso, stoffe, movimenti.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { condiviso, U, materiale } from './luce';
import { pendenza } from './forma';

export type V = [number, number, number];
export const C = (h: string) => { const c = new THREE.Color(h); return [c.r, c.g, c.b] as V; };
export const mix = (a: V, b: V, t: number) => a.map((q, i) => q + (b[i] - q) * t) as V;
export const sm = THREE.MathUtils.smoothstep, L = THREE.MathUtils.lerp;

// ossa comuni
export const OSSA = ['bacino', 'busto', 'collo', 'testa', 'orS', 'orD', 'brS', 'avS', 'brD', 'avD', 'coS', 'stS', 'coD', 'stD', 'c1', 'c2', 'c3', 'c4'] as const;
export type Osso = (typeof OSSA)[number]; export const N = Object.fromEntries(OSSA.map((o, i) => [o, i])) as Record<Osso, number>;
const PADRE: Record<Osso, Osso | null> = { bacino: null, busto: 'bacino', collo: 'busto', testa: 'collo', orS: 'testa', orD: 'testa', brS: 'busto', avS: 'brS', brD: 'busto', avD: 'brD', coS: 'bacino', stS: 'coS', coD: 'bacino', stD: 'coD', c1: 'bacino', c2: 'c1', c3: 'c2', c4: 'c3' };
export type Scheletro = { b: Record<Osso, THREE.Bone>; s: THREE.Skeleton; radice: THREE.Bone };
export function scheletro(dove: Record<Osso, V>): Scheletro {
  const b = {} as Record<Osso, THREE.Bone>; for (const o of OSSA) { b[o] = new THREE.Bone(); b[o].name = o; }
  for (const o of OSSA) { const p = PADRE[o], d = dove[o], q = p ? dove[p] : ([0, 0, 0] as V); b[o].position.set(d[0] - q[0], d[1] - q[1], d[2] - q[2]); if (p) b[p].add(b[o]); }
  b.bacino.updateMatrixWorld(true); return { b, s: new THREE.Skeleton(OSSA.map((o) => b[o])), radice: b.bacino };
}
export const lega = (g: THREE.BufferGeometry, m: THREE.Material, sk: Scheletro, ombra = true) => { const o = new THREE.SkinnedMesh(g, m); o.castShadow = ombra; o.receiveShadow = true; o.frustumCulled = false; o.bind(sk.s, new THREE.Matrix4()); return o; };

// PELO: strati della stessa pelle in un disegno solo; ogni pelo è un punto sparso a caso, pettinato verso il basso e all'indietro
export function pelo(g: THREE.BufferGeometry, strati: number, lungo: number, fitto: number) {
  const n = g.attributes.position.count, out = new THREE.BufferGeometry(), idx: number[] = [], st = new Float32Array(n * strati), gi = g.index!.array;
  for (const k of ['position', 'normal', 'color', 'aPelo', 'skinIndex', 'skinWeight']) { const a = g.attributes[k], A = a.array as Float32Array, B = new (A.constructor as Float32ArrayConstructor)(A.length * strati); for (let s = 0; s < strati; s++) B.set(A, A.length * s); out.setAttribute(k, new THREE.BufferAttribute(B, a.itemSize)); }
  for (let s = 0; s < strati; s++) { st.fill((s + 1) / strati, n * s, n * (s + 1)); for (let i = 0; i < gi.length; i++) idx.push(gi[i] + n * s); }
  // dove non c'è pelo (viso, sotto i vestiti) gli strati non servono
  const lu = g.attributes.aPelo.array, utili = idx.filter((_, i) => { const q = i - (i % 3); return Math.max(lu[idx[q] % n], lu[idx[q + 1] % n], lu[idx[q + 2] % n]) > 0.12; });
  out.userData.pieno = utili.length;
  out.setAttribute('aStrato', new THREE.BufferAttribute(st, 1)); out.setIndex(utili);
  const m = condiviso({ coloriVertice: true, morbido: 0.5, passa: 0.12, copertura: true, terra: false,
    testaV: 'attribute float aPelo; attribute float aStrato; varying float vK, vPe; varying vec3 vPet;',
    prima: `{ float k = aStrato; vK = k; vPe = aPelo; vec3 giu = vec3(0., -.75, -.65); vec3 pet = giu - normal * dot(giu, normal); vPet = pet; vec3 ar = vec3(sin(uT * 1.9 + position.y * 7. + position.x * 5.), 0., cos(uT * 1.5 + position.z * 6.)) * .12;
      transformed += (normal * k * .85 + (pet * .75 + ar) * k * k) * ${lungo.toFixed(4)} * aPelo; }`,
    testaF: 'varying float vK, vPe; varying vec3 vPet;',
    grana: `{ vec3 q = (vLocale - vPet * vK * .006) * ${fitto.toFixed(1)}; float px = length(fwidth(vLocale)) * ${fitto.toFixed(1)}; vec3 b = floor(q - .5); float dm = 9.; float id = 0.;
      for (int i = 0; i < 8; i++) { vec3 ce = b + vec3(float(i & 1), float((i >> 1) & 1), float(i >> 2)); vec3 h = h33(ce); float d = length(q - ce - .5 - (h - .5) * .75); if (d < dm) { dm = d; id = h.x; } }
      float rag = .66 * (1. - vK * .78) * smoothstep(vK - .28, vK, .5 + .55 * id); float a = smoothstep(rag + .1 + px * .5, rag - .1 - px * .5, dm); a = mix(a, 1. - vK * .9, smoothstep(.5, 1.2, px));
      if (vPe < .12) discard; diffuseColor.a = a; if (a < .06) discard;
      c *= mix(mix(.66, 1.1, vK), mix(.86, 1.02, vK), smoothstep(.5, 1.2, px)) * mix(.93 + .14 * id, 1., smoothstep(.5, 1.2, px)); }` });
  // i peli bucano il disegno a puntini: la trasparenza non deve finire nella tela, se no si vede la pagina dietro
  Object.assign(m, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendEquationAlpha: THREE.MaxEquation, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor });
  return { g: out, m };
}

// OCCHI: iride grande, bianco che si vede appena, due punti di luce; la palpebra è una calotta che scende
const disegniOcchio = new Map<string, THREE.Texture>();
function disegnoOcchio(iride: string, scuro: string, tutto = false) {
  const k = iride + scuro + tutto; if (disegniOcchio.has(k)) return disegniOcchio.get(k)!; const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d')!; x.fillStyle = tutto ? scuro : '#fbf6ec'; x.fillRect(0, 0, 512, 256);
  // il davanti della palla (asse z) sta a u = 0.25 nella sfera di three girata
  const cx = 256, cy = 128, e = (rx: number, col: string | CanvasGradient, dx = 0, dy = 0, ry = rx) => { x.fillStyle = col; x.beginPath(); x.ellipse(cx + dx, cy + dy, rx, ry, 0, 0, 7); x.fill(); };
  e(66, scuro); const g = x.createRadialGradient(cx, cy + 26, 4, cx, cy, 62); g.addColorStop(0, '#ffe2a0'); g.addColorStop(0.45, iride); g.addColorStop(1, scuro); e(60, g); for (let i = 0; i < 40; i++) { const a = i * 0.157; x.strokeStyle = i % 2 ? '#ffffff22' : '#00000018'; x.lineWidth = 2; x.beginPath(); x.moveTo(cx + Math.cos(a) * 30, cy + Math.sin(a) * 30); x.lineTo(cx + Math.cos(a) * 58, cy + Math.sin(a) * 58); x.stroke(); }
  e(35, '#17100f'); e(17, '#ffffff', -23, -27, 19); e(8, '#ffffffdd', 24, 24); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; disegniOcchio.set(k, t); return t;
}
export type Viso = { occhi: { palla: THREE.Object3D; su: THREE.Object3D; giu: THREE.Object3D }[]; ciglia: THREE.Object3D[]; /** la linea della bocca (scala y: sorriso, broncio) e la bocca che si apre */ bocca?: THREE.Object3D; aperta?: THREE.Object3D; /** quanto sporge il viso in un punto */ su: (x: number, y: number) => number };
/** Pezzi piccoli di colori diversi in un disegno solo. */
export function insieme(pezzi: [THREE.BufferGeometry, string][]) {
  const g = mergeGeometries(pezzi.map(([a, col]) => { const q = a.index ? a.toNonIndexed() : a, n = q.attributes.position.count, k = C(col), c = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.set(k, i * 3); q.deleteAttribute('uv'); q.setAttribute('color', new THREE.BufferAttribute(c, 3)); return q; }))!;
  return new THREE.Mesh(g, condiviso({ coloriVertice: true, lati: THREE.DoubleSide, morbido: 0.45, terra: false }));
}
const matOcchi = new Map<string, THREE.Material>();
function matOcchio(iride: string, scuro: string, tutto = false) {
  const k = iride + scuro + tutto, gia = matOcchi.get(k); if (gia) return gia;
  const om = new THREE.MeshBasicMaterial({ map: disegnoOcchio(iride, scuro, tutto) }); om.customProgramCacheKey = () => 'occhio-nuovo';
  om.onBeforeCompile = (s) => { s.uniforms.uNotte = U.uNotte; s.uniforms.uCurva = U.uCurva; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uCurva;').replace('#include <project_vertex>', '#include <project_vertex>\nmvPosition.y -= mvPosition.z * mvPosition.z * uCurva; gl_Position = projectionMatrix * mvPosition;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNotte;').replace('#include <fog_fragment>', 'gl_FragColor.rgb *= mix(vec3(.95), vec3(.5, .5, .62), uNotte);\n#include <fog_fragment>'); };
  matOcchi.set(k, om); return om;
}
export function viso(testa: THREE.Bone, centro: V, f: (x: number, y: number, z: number) => number, o: { x: number; y: number; r: number; iride: string; scuro: string; /** occhio di un altro colore: lato e iride */ diverso?: [number, string, string]; folte?: boolean; cuore?: boolean; palpebra: string; ciglio: string; naso: V; narici?: V; lucido?: boolean; becco?: boolean; bocca: number; boccaY: number }): Viso {
  const gr = new THREE.Group(); gr.position.set(-centro[0], -centro[1], -centro[2]); testa.add(gr); const NERO = '#2a1c1a';
  const su = (x: number, y: number): number => { let z = 0.6; for (let i = 0; i < 60; i++) { const d = f(x, y, z); if (d < 0.0005) return z; z -= d * 0.8; } return Math.abs(x) > 0.02 ? su(x * 0.88, y) : z; };
  const v: Viso = { occhi: [], ciglia: [], su };
  for (const s of [1, -1]) {
    const z = su(s * o.x, o.y), n = pendenza(f, s * o.x, o.y, z), socket = new THREE.Group(); socket.position.set(s * o.x - n[0] * o.r * 0.42, o.y - n[1] * o.r * 0.42, z - n[2] * o.r * 0.42); socket.rotation.set(-n[1] * 0.35, Math.atan2(n[0], n[2]) * 0.72, 0); socket.scale.set(1, 1.14, 0.82); gr.add(socket);
    const palla = new THREE.Mesh(new THREE.SphereGeometry(o.r, 28, 20).rotateY(-Math.PI / 2), o.diverso?.[0] === s ? matOcchio(o.diverso[1], o.diverso[2], o.becco) : matOcchio(o.iride, o.scuro, o.becco)); socket.add(palla);
    const calotta = () => new THREE.SphereGeometry(o.r * 1.07, 24, 10, 0, 6.2832, 0, Math.PI * 0.5), a = insieme([[calotta(), o.palpebra], [new THREE.TorusGeometry(o.r * 1.07, o.r * 0.075, 6, 30, Math.PI).rotateX(Math.PI / 2), NERO]]), b = insieme([[calotta(), o.palpebra]]); b.scale.y = -1; socket.add(a, b);
    v.occhi.push({ palla, su: a, giu: b });
    const cy = o.y + o.r * 1.62, cg = insieme([[new THREE.TubeGeometry(new THREE.CatmullRomCurve3([-1, 0, 1].map((k) => { const x = s * o.x * 1.02 + k * o.r * 0.68, y = -Math.abs(k) * o.r * 0.24 + s * k * -o.r * 0.12; return new THREE.Vector3(x - s * o.x, y, su(x, cy + y) + 0.013); })), 10, o.r * (o.folte ? 0.3 : o.becco ? 0.13 : 0.17), 7), o.ciglio]]); const fine = new THREE.Group(); fine.position.set(s * o.x, cy, 0); fine.add(cg); gr.add(fine); v.ciglia.push(fine);
  }
  const fatto = () => { gr.traverse((q) => { q.userData.vivo = true; if ((q as THREE.Mesh).isMesh) { q.receiveShadow = true; q.raycast = () => {}; } }); return v; };
  if (o.becco) return fatto();
  const zn = su(0, o.naso[1]), r = o.naso[0], P: [THREE.BufferGeometry, string][] = [];
  if (o.narici) for (const s of [-1, 1]) P.push([new THREE.SphereGeometry(o.narici[2], 10, 8).scale(0.75, 1.15, 0.5).translate(s * o.narici[0], o.narici[1], su(s * o.narici[0], o.narici[1]) + 0.001), NERO]);
  else if (o.cuore) { const z = zn + r * 0.3; for (const s of [-1, 1]) P.push([new THREE.SphereGeometry(r * 0.72, 14, 10).scale(1, 0.95, 0.8).translate(s * r * 0.5, o.naso[1] + r * 0.22, z), '#d9707c']); P.push([new THREE.ConeGeometry(r * 1.02, r * 1.25, 14).rotateX(Math.PI).scale(1, 1, 0.7).translate(0, o.naso[1] - r * 0.52, z), '#d9707c']); }
  else P.push([new THREE.SphereGeometry(r, 18, 14).scale(1.25, 0.9, 0.9).translate(0, o.naso[1], zn + r * 0.25), NERO], [new THREE.SphereGeometry(r * 0.26, 8, 6).scale(1.4, 0.7, 0.5).translate(-r * 0.3, o.naso[1] + r * 0.5, zn + r * 0.95), '#f4e8e2']);
  gr.add(insieme(P));
  const linee: [THREE.BufferGeometry, string][] = [];
  for (const s of [-1, 1]) { const p: THREE.Vector3[] = []; for (let i = 0; i <= 6; i++) { const t = i / 6, x = s * o.bocca * t, y = o.boccaY - Math.sin(t * Math.PI) * o.bocca * 0.24 + t * t * o.bocca * 0.32; p.push(new THREE.Vector3(x, y - o.boccaY, su(x, y) + 0.004)); } linee.push([new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 14, 0.0052, 6), NERO]); }
  const bo = insieme(linee); bo.position.y = o.boccaY; gr.add(bo); v.bocca = bo;
  { const y = o.boccaY - o.bocca * 0.2, z = su(0, y), n = pendenza(f, 0, y, z), b = o.bocca, a = insieme([[new THREE.SphereGeometry(b * 0.5, 18, 12).scale(1.1, 1, 0.3), '#7a2f33'], [new THREE.SphereGeometry(b * 0.3, 14, 10).scale(1.15, 0.7, 0.3).translate(0, -b * 0.24, b * 0.09), '#e58a86']]); a.position.set(0, y, z + 0.002); a.rotation.x = Math.asin(-n[1]) * 0.8; a.visible = false; gr.add(a); v.aperta = a; }
  return fatto();
}
/** chiudi: 0 aperti, 1 chiusi; guarda: x, y */
export function occhi(v: Viso, chiudi: number, gx: number, gy: number, ciglia = 0) {
  for (const o of v.occhi) { o.su.rotation.x = L(-0.92, 0.28, chiudi); o.giu.rotation.x = L(1.0, 0.1, chiudi); o.palla.rotation.set(-gy, gx, 0); }
  v.ciglia.forEach((c, i) => { c.position.y = c.userData.y ??= c.position.y; c.position.y += ciglia * 0.012 - chiudi * 0.006; c.rotation.z = (i ? 1 : -1) * ciglia * -0.12; });
}
export const batti = (t: number, f: number) => { const k = (t + f) % 4.3, d = (t * 0.37 + f) % 1 > 0.8 ? 0.32 : 9; const b = (x: number) => (x > 0 && x < 0.2 ? Math.sin((x / 0.2) * Math.PI) : 0); return Math.max(b(k), b(k - d)); };
export const stoffa = (base: string, riga: string, passo: number, larga: number) => materiale({ colore: base, morbido: 0.45, terra: false, forzaRilievo: 0.005, uniformi: { uRiga: { value: new THREE.Color(riga) } }, testaF: 'uniform vec3 uRiga;',
  grana: `{ float an = atan(vLocale.x, vLocale.z); c = mix(c, uRiga, smoothstep(${larga.toFixed(2)}, ${(larga - 0.06).toFixed(2)}, abs(fract(vLocale.y * ${passo.toFixed(1)}) - .5) * 2.)); vec2 m = vec2(an * 24., vLocale.y * 95.); m.y += abs(fract(m.x) - .5) * 1.2; float mg = abs(fract(m.y) - .5) * 2. * (.5 + abs(fract(m.x) - .5)); c *= .84 + .24 * mg; rilievo = mg; }` });


/** Muove un animale in piedi: respiro, passo, saluto, sguardo, coda, orecchie. Tutto dipende da t e dalla fase del passo. */
export function muoviBipede(m: { sk: Scheletro; v: Viso }, t: number, fase: number, v: number, sal: number, guardo: number, giri = 0) {
  const b = m.sk.b, sw = Math.sin(fase), res = Math.sin(t * 2.1 + giri);
  b.bacino.rotation.set(0, sw * 0.07 * v, sw * 0.03 * v + (1 - v) * 0.03); b.busto.rotation.set(0.05 * v + res * 0.012, -sw * 0.12 * v, -(1 - v) * 0.02); b.busto.scale.setScalar(1 + res * 0.008);
  b.collo.rotation.set(0, guardo * 0.4, 0); b.testa.rotation.set(-0.03 + res * 0.012 - sal * 0.05, guardo * 0.6 * (1 - sal), sal * 0.13 + Math.sin(t * 0.7 + giri) * 0.03);
  b.coS.rotation.x = -sw * 0.54 * v; b.coD.rotation.x = sw * 0.54 * v; b.stS.rotation.x = Math.max(0, Math.cos(fase)) * 0.75 * v; b.stD.rotation.x = Math.max(0, -Math.cos(fase)) * 0.75 * v;
  b.brS.rotation.set(sw * 0.5 * v, 0, L(-0.72, 0.78, sal)); b.avS.rotation.set(-0.35 * v, 0, L(-0.22, 1.05 + Math.sin(t * 8.5) * 0.38, sal)); b.brD.rotation.set(-sw * 0.5 * v, 0, 0.72); b.avD.rotation.set(-0.35 * v, 0, 0.22);
  const co = Math.sin(t * 1.7 + giri) * 0.16 + sal * Math.sin(t * 6) * 0.14; b.c1.rotation.set(0, co * 0.6 - sw * 0.1 * v, 0); b.c2.rotation.set(0.05 * Math.sin(t * 1.3), co, 0); b.c3.rotation.set(0, co * 1.1, 0); b.c4.rotation.set(0, co * 1.2, 0);
  const orr = Math.max(0, Math.sin(t * 0.9 + giri) - 0.93) * 4; b.orS.rotation.set(0, 0, -0.05 - orr - v * 0.05); b.orD.rotation.set(0, 0, 0.05 + v * 0.05); occhi(m.v, Math.max(batti(t, giri), sal * 0.12), guardo * 0.3, 0, sal);
}
/** quanto si abbassa il corpo quando le gambe si aprono, perché i piedi restino a terra */
export const giuPasso = (fase: number, v: number) => (1 - Math.cos(0.54 * Math.sin(fase))) * 0.3 * v;
