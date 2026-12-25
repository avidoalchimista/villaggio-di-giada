// Le ali del corvo: penna per penna, chiuse si posano sul fianco come tegole, aperte fanno un ventaglio vero.
// Ogni penna ha due posizioni (chiusa e aperta) e un suo ossicino: un solo disegno per ala.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { V } from './corpo';
import { condiviso } from './luce';
import { penna } from './uccelli';

const PI = Math.PI, lerp = THREE.MathUtils.lerp, v3 = (a: V) => new THREE.Vector3(...a);
interface Stecca { osso: THREE.Bone; p0: THREE.Vector3; p1: THREE.Vector3; q0: THREE.Quaternion; q1: THREE.Quaternion }
export interface AlaCorvo { s: number; stecche: Stecca[]; aperta: number }

/** Dove sta una penna: la punta verso `giu`, la faccia di fuori verso `fuori`. */
function verso(giu: THREE.Vector3, fuori: THREE.Vector3) {
  const y = giu.clone().normalize().negate(), z = fuori.clone().addScaledVector(y, -fuori.dot(y)).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(y, z), y, z));
}

/** `torso`: la forma del corpo (distanza dalla pelle), per posarci sopra l'ala chiusa. */
export function alaCorvo(s: number, torso: (x: number, y: number, z: number) => number): { gruppo: THREE.Group; ala: AlaCorvo } {
  const stecche: Stecca[] = [], g: THREE.BufferGeometry[] = [], gruppo = new THREE.Group();
  const osso = (p0: THREE.Vector3, p1: THREE.Vector3, q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion()) => { const o = new THREE.Bone(); gruppo.add(o); stecche.push({ osso: o, p0, p1, q0, q1 }); return stecche.length - 1; };
  const pesa = (geo: THREE.BufferGeometry, pesi: (i: number) => [number, number, number]) => {
    const n = geo.attributes.position.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { const [a, b, w] = pesi(i); si.set([a, b, 0, 0], i * 4); sw.set([1 - w, w, 0, 0], i * 4); }
    geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); g.push(geo);
  };
  /** Il punto del fianco a quell'altezza e profondità, staccato dalla pelle di `d`, e da che parte guarda. */
  const fianco = (y: number, z: number, d: number) => {
    let x = 0.32; for (let i = 0; i < 40; i++) { const e = torso(x, y, z) - d; if (e < 0.0005 || x < 0.02) break; x -= e * 0.8; }
    const h = 0.012, f = (a: number, b: number, c: number) => torso(a, b, c), n = new THREE.Vector3(f(x + h, y, z) - f(x - h, y, z), f(x, y + h, z) - f(x, y - h, z), f(x, y, z + h) - f(x, y, z - h)).normalize();
    n.y *= 0.4; n.normalize();
    return { p: new THREE.Vector3(x * s, y, z), n: new THREE.Vector3(n.x * s, n.y, n.z) };
  };
  // il braccio dell'ala, chiuso e aperto: spalla, gomito, polso, punta
  const aperto = [[0.1, 0.615, -0.005], [0.2, 0.675, -0.03], [0.315, 0.725, -0.03], [0.385, 0.715, -0.045]].map((a) => v3([a[0] * s, a[1], a[2]]));
  const lungoAperto = (u: number) => { const k = Math.min(2.999, u * 3), i = Math.floor(k); return aperto[i].clone().lerp(aperto[i + 1], k - i); };
  const scuro = new THREE.Color('#29324e'), medio = new THREE.Color('#35415f'), chiaro = new THREE.Color('#44527a'), bordo = new THREE.Color('#7686b0');
  // le file, da sotto a sopra. y, z: attacco sul fianco; an: quanto va indietro la punta; u: dove si attacca sul braccio aperto; ap: verso della punta da aperta (0 = in fuori, 90 gradi = in giù)
  const FILE: { n: number; l: [number, number]; w: number; c: THREE.Color; d: number; y: [number, number]; z: [number, number]; an: [number, number]; u: [number, number]; ap: [number, number]; av: number }[] = [
    { n: 8, l: [0.2, 0.41], w: 0.032, c: scuro, d: 0.012, y: [0.46, 0.54], z: [0.02, -0.05], an: [0.7, 0.66], u: [0.62, 1], ap: [66, -14], av: 0 }, // remiganti lunghe
    { n: 8, l: [0.14, 0.27], w: 0.034, c: medio, d: 0.019, y: [0.49, 0.57], z: [0.075, -0.065], an: [0.5, 0.68], u: [0.6, 0.06], ap: [72, 96], av: 0.002 }, // remiganti corte
    { n: 9, l: [0.11, 0.15], w: 0.034, c: medio, d: 0.028, y: [0.535, 0.605], z: [0.085, -0.065], an: [0.34, 0.74], u: [0.98, 0.04], ap: [8, 96], av: 0.012 }, // copritrici
    { n: 8, l: [0.08, 0.085], w: 0.03, c: chiaro, d: 0.036, y: [0.58, 0.625], z: [0.078, -0.055], an: [0.26, 0.7], u: [0.9, 0.05], ap: [22, 96], av: 0.02 },
    { n: 6, l: [0.066, 0.066], w: 0.029, c: chiaro, d: 0.042, y: [0.625, 0.645], z: [0.052, -0.04], an: [0.2, 0.6], u: [0.72, 0.08], ap: [40, 96], av: 0.026 },
  ];
  for (const f of FILE) for (let i = 0; i < f.n; i++) {
    const q = i / (f.n - 1), an = lerp(f.an[0], f.an[1], q), { p, n } = fianco(lerp(f.y[0], f.y[1], q), lerp(f.z[0], f.z[1], q), f.d + q * 0.004);
    const giu = new THREE.Vector3(0, -Math.cos(an), -Math.sin(an));
    const r = (lerp(f.ap[0], f.ap[1], q) * PI) / 180, giuA = new THREE.Vector3(Math.cos(r) * s, -Math.sin(r), -0.1), pA = lungoAperto(lerp(f.u[0], f.u[1], q));
    pA.z -= f.av + q * 0.003; // (da aperta la faccia di fuori guarda indietro: le file corte stanno dietro)
    const o = osso(p, pA, verso(giu, n), verso(giuA, new THREE.Vector3(0, 0, -1)));
    pesa(penna(lerp(f.l[0], f.l[1], q), f.w * (f === FILE[0] ? 1.05 : 1), f.c.clone().multiplyScalar(0.94 + 0.12 * (i % 2)), bordo), () => [o, o, 0]);
    // sotto l'ala: una fila di penne corte davanti, che si vede solo quando si apre
    if (f === FILE[2] || f === FILE[3]) { const pD = pA.clone(); pD.z = lungoAperto(lerp(f.u[0], f.u[1], q)).z + (f === FILE[3] ? 0.016 : 0.009); const { p: pi, n: ni } = fianco(lerp(f.y[0], f.y[1], q) - 0.02, lerp(f.z[0], f.z[1], q), 0.004), o2 = osso(pi, pD, verso(giu, ni), verso(giuA, new THREE.Vector3(0, 0, 1))); pesa(penna(f.l[0], f.w, medio, chiaro), () => [o2, o2, 0]); }
  }
  // il braccio di piume lungo il bordo davanti
  const chiuso = ([[0.63, 0.0, 0.004], [0.6, 0.045, 0.012], [0.53, 0.05, 0.004], [0.48, 0.01, 0.002]] as const).map(([y, z, d]) => fianco(y, z, d).p), snodi = [0, 1, 2, 3].map((i) => osso(chiuso[i], aperto[i]));
  const NT = 24, NA = 10, pos: number[] = [], idx: number[] = [], col: number[] = [], pesi: [number, number, number][] = [];
  for (let i = 0; i <= NT; i++) {
    const t = (i / NT) * 3, a = Math.min(2, Math.floor(t)), w = t - a, r = lerp(0.036, 0.013, t / 3) * (i === NT ? 0.05 : 1);
    for (let j = 0; j <= NA; j++) { const k = (j / NA) * PI * 2; pos.push(0, Math.cos(k) * r, Math.sin(k) * r * 0.75); col.push(...medio.clone().lerp(chiaro, 0.5 + 0.5 * Math.cos(k)).toArray()); pesi.push([snodi[a], snodi[a + 1], THREE.MathUtils.smoothstep(w, 0, 1) * 0.4 + w * 0.6]); }
  }
  for (let i = 0; i < NT; i++) for (let j = 0; j < NA; j++) { const p = i * (NA + 1) + j; s > 0 ? idx.push(p, p + 1, p + NA + 1, p + 1, p + NA + 2, p + NA + 1) : idx.push(p, p + NA + 1, p + 1, p + 1, p + NA + 1, p + NA + 2); }
  const tubo = new THREE.BufferGeometry(); tubo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); tubo.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((c, i) => c / (Math.hypot(pos[i - (i % 3) + 1], pos[i - (i % 3) + 2]) || 1)), 3)); tubo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); tubo.setIndex(idx);
  pesa(tubo, (i) => pesi[i]);

  const m = new THREE.SkinnedMesh(mergeGeometries(g)!, condiviso({ coloriVertice: true, lati: THREE.DoubleSide, morbido: 0.45, terra: false }));
  m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.userData.vivo = true;
  // (le penne sono disegnate già nelle misure del loro ossicino)
  m.bind(new THREE.Skeleton(stecche.map((x) => x.osso), stecche.map(() => new THREE.Matrix4())), new THREE.Matrix4());
  gruppo.add(m);
  const ala = { s, stecche, aperta: -1 }; muoviAla(ala, 0);
  return { gruppo, ala };
}

const batte = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1), spalla = new THREE.Vector3();
/** Quanto tenere aperte le ali in questo istante: parlando gesticola, da solo ogni tanto se le sgranchisce. */
export const gestoAli = (parla: boolean, t: number) => parla ? (Math.sin(t * 1.7) > -0.1 ? 0.52 + Math.sin(t * 8) * 0.13 : 0.1) : Math.sin(t * 0.45) > 0.95 ? 0.6 + Math.sin(t * 10) * 0.16 : 0;
/** `alza`: 0 = chiusa, 0.6 = tutta aperta; da lì in poi si alza e si abbassa per battere. */
export function muoviAla(a: AlaCorvo, alza: number) {
  if (Math.abs(alza - a.aperta) < 0.0005) return;
  a.aperta = alza;
  const k = THREE.MathUtils.smootherstep(alza, 0, 0.6);
  batte.setFromAxisAngle(Z, a.s * (alza - 0.6) * 0.9 * k); spalla.set(0.1 * a.s, 0.615, 0);
  for (const { osso, p0, p1, q0, q1 } of a.stecche) {
    osso.position.lerpVectors(p0, p1, k); osso.quaternion.slerpQuaternions(q0, q1, k);
    // a metà strada l'ala passa larga, non dentro al corpo
    osso.position.x += a.s * Math.sin(k * PI) * 0.03;
    osso.position.sub(spalla).applyQuaternion(batte).add(spalla); osso.quaternion.premultiply(batte);
  }
}
