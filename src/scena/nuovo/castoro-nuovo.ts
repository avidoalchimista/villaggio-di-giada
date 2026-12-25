// Il castoro con la stessa mano degli altri animali: corpo fuso, pelo corto, viso vero. Stessi nomi (corpo, testa, coda, zampa) di prima, così si muove uguale.
import * as THREE from 'three';
import { C, insieme, mix, pelo, viso, type Viso } from './corpo';
import { campo, geometria, type Pezzo } from './forma';
import { condiviso, materiale } from './luce';

export function castoroNuovo(): { gruppo: THREE.Group; viso: Viso } {
  const g = new THREE.Group(), corpo = new THREE.Group(), testa = new THREE.Group(), coda = new THREE.Group(); corpo.name = 'corpo'; testa.name = 'testa'; coda.name = 'coda'; g.add(corpo); corpo.add(testa, coda);
  const PELO = C('#8a5a36'), CHIARO = C('#c79a6a'), SCURO = C('#5a3a28'), sm = THREE.MathUtils.smoothstep;
  const fai = (pezzi: Pezzo[], min: [number, number, number], max: [number, number, number], colore: (x: number, y: number, z: number, n: [number, number, number]) => [number, number, number, number], dove: THREE.Object3D) => {
    const f = campo(pezzi), geo = geometria(f, pezzi, min, max, 0.021, colore), o = new THREE.Mesh(geo, condiviso({ coloriVertice: true, morbido: 0.5, terra: false })); o.castShadow = o.receiveShadow = true; o.userData.senzaContorno = true; o.userData.ombraFatta = true; dove.add(o);
    const p = pelo(geo, 6, 0.028, 105), s = new THREE.Mesh(p.g, p.m); s.receiveShadow = true; s.raycast = () => {}; s.userData.senzaContorno = true; s.userData.ombraFatta = true; dove.add(s); return f;
  };
  fai([
    { osso: 0, a: [0, 0.27, -0.12], ra: 0, r: [0.28, 0.25, 0.27], k: 0.1 }, { osso: 0, a: [0, 0.33, 0.12], ra: 0, r: [0.21, 0.21, 0.2], k: 0.12 }, { osso: 0, a: [0, 0.4, 0.24], ra: 0.13, k: 0.1 },
    ...[-1, 1].flatMap((s): Pezzo[] => [{ osso: 0, a: [s * 0.18, 0.13, -0.1], b: [s * 0.2, 0.05, 0.04], ra: 0.105, rb: 0.055, k: 0.05 }, { osso: 0, a: [s * 0.15, 0.3, 0.2], b: [s * 0.12, 0.2, 0.34], ra: 0.065, rb: 0.045, k: 0.04 }, { osso: 0, a: [s * 0.12, 0.2, 0.34], b: [s * 0.055, 0.25, 0.42], ra: 0.043, rb: 0.038, k: 0.03 }]),
  ], [-0.4, -0.02, -0.5], [0.4, 0.62, 0.52], (x, y, z, n) => { const pancia = sm(z, 0.0, 0.2) * sm(0.17 - Math.abs(x), 0, 0.08) * sm(0.42 - y, 0, 0.1) * sm(n[2] + 0.4, 0, 0.6), piede = Math.max(sm(0.075 - y, 0, 0.03), sm(z, 0.33, 0.4)); return [...mix(mix(PELO, CHIARO, pancia * 0.85), SCURO, piede * 0.8), 1 - piede * 0.8] as [number, number, number, number]; }, corpo);
  testa.position.set(0, 0.46, 0.33); corpo.scale.setScalar(1);
  const ft = fai([
    { osso: 0, a: [0, 0.03, 0], ra: 0, r: [0.185, 0.17, 0.175], k: 0.08 }, { osso: 0, a: [0, -0.045, 0.13], ra: 0, r: [0.115, 0.085, 0.1], k: 0.06 }, ...[-1, 1].flatMap((s): Pezzo[] => [{ osso: 0, a: [s * 0.095, -0.05, 0.07], ra: 0.085, k: 0.07 }, { osso: 0, a: [s * 0.135, 0.165, -0.03], ra: 0, r: [0.05, 0.055, 0.028], k: 0.03 }, { osso: 0, a: [s * 0.137, 0.168, 0.012], ra: 0.026, k: 0.014, meno: true }]),
  ], [-0.26, -0.18, -0.22], [0.26, 0.27, 0.28], (x, y, z) => { const muso = sm(z, 0.09, 0.17) * sm(0.03 - y, 0, 0.05), guancia = sm(0.13 - Math.hypot(Math.abs(x) - 0.1, y + 0.06), 0, 0.06) * sm(z, 0.04, 0.12) * 0.6, oc = sm(0.075 - Math.hypot(Math.abs(x) - 0.085, y - 0.045), 0, 0.03) * sm(z, 0.05, 0.1), or = sm(y, 0.13, 0.17) * sm(z, -0.02, 0.01); return [...mix(mix(PELO, CHIARO, Math.max(muso, guancia)), SCURO, or * 0.6), Math.max(0, 1 - Math.max(oc * 1.2, muso, or * 0.6) * 0.95)] as [number, number, number, number]; }, testa);
  const v = viso(testa as unknown as THREE.Bone, [0, 0, 0], ft, { x: 0.083, y: 0.05, r: 0.036, iride: '#8a5a2c', scuro: '#3c2414', palpebra: '#7d5030', ciglio: '#4a2e1e', naso: [0.03, -0.008, 0], bocca: 0.045, boccaY: -0.078 });
  const z0 = v.su(0, -0.095), denti = insieme([-1, 1].map((s): [THREE.BufferGeometry, string] => [new THREE.BoxGeometry(0.026, 0.055, 0.016, 1, 1, 1).translate(s * 0.0142, -0.113, z0 + 0.004), '#f0a63c'])); denti.userData.senzaContorno = true; testa.add(denti);
  // la coda a paletta, con le squame
  const cg = new THREE.SphereGeometry(1, 30, 16), p = cg.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i), l = 0.6 + 0.4 * sm(-z, -0.9, 0.1); p.setXYZ(i, p.getX(i) * 0.17 * l, p.getY(i) * 0.036, z * 0.3 - 0.24); } cg.computeVertexNormals();
  const pala = new THREE.Mesh(cg, materiale({ colore: '#57453d', morbido: 0.4, terra: false, forzaRilievo: 0.012, grana: 'vec2 q = vLocale.xz * vec2(38., 34.); q.x += mod(floor(q.y), 2.) * .5; vec2 f = fract(q) - .5; float d = length(f * vec2(1., .9)); rilievo = smoothstep(.55, .2, d); c *= .68 + .5 * rilievo;' })); pala.castShadow = pala.receiveShadow = true; pala.userData.senzaContorno = true; pala.userData.ombraFatta = true; coda.add(pala); coda.position.set(0, 0.1, -0.3); coda.rotation.x = -0.15;
  return { gruppo: g, viso: v };
}
