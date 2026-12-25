// Pesci e funghi da vicino (pesca, acquario, museo, collezioni): squame, pinne a raggi, lamelle sotto il cappello.
import * as THREE from 'three';
import type { DefFungo } from '../../lib/funghi';
import type { DefPesce } from '../../lib/pesca';
import { bastone, Cantiere } from './cantiere';
import { insieme } from './corpo';
import { condiviso } from './luce';

const PI = Math.PI, sm = THREE.MathUtils.smoothstep;
const mio = (g: THREE.BufferGeometry, m: THREE.Material) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; o.userData.senzaContorno = true; o.userData.ombraFatta = true; return o; };
function tinge(g: THREE.BufferGeometry, f: (x: number, y: number, z: number) => THREE.Color) { const p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) f(p.getX(i), p.getY(i), p.getZ(i)).toArray(c, i * 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); return g; }
/** Una pinna a ventaglio nel piano y-z: contorno mosso, raggi in rilievo. */
function pinna(larga: number, lunga: number, taglio: number, colore: THREE.Color) {
  const g = new THREE.PlaneGeometry(1, 1, 14, 6), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) * 2, v = p.getY(i) + 0.5, r = v * lunga * (1 - taglio * (1 - u * u)) * (1 + 0.05 * Math.cos(u * 18)); p.setXYZ(i, 0.004 * Math.sin(u * 20) * v, u * (0.3 + 0.7 * v) * larga, -r); }
  return tinge(g, (_x, _y, z) => colore.clone().multiplyScalar(0.7 + 0.45 * Math.min(1, -z / lunga)));
}
const matPinna = () => condiviso({ coloriVertice: true, lati: THREE.DoubleSide, passa: 0.35, morbido: 0.5, terra: false });
export function pesceNuovo(p: DefPesce): THREE.Group {
  const g = new THREE.Group(), lungo = p.forma === 'lungo' ? 1.35 : p.forma === 'serpente' ? 2.2 : p.forma === 'tondo' ? 0.85 : 1, alto = p.forma === 'tondo' ? 1.3 : p.forma === 'serpente' ? 0.45 : p.forma === 'lungo' ? 0.8 : 1;
  const L = 0.15 * lungo, H = 0.085 * alto, W = 0.055 * (p.forma === 'serpente' ? 0.75 : 1), dorso = new THREE.Color(p.colore), pa = new THREE.Color(p.pancia), pi = new THREE.Color(p.pinne), scuro = dorso.clone().multiplyScalar(0.55);
  const b = new THREE.SphereGeometry(1, 30, 22).rotateX(PI / 2), q = b.attributes.position; // muso davanti (+z), si assottiglia verso la coda
  for (let i = 0; i < q.count; i++) { const z = q.getZ(i), t = (z + 1) / 2, s = 0.24 + 0.76 * sm(t, 0, 0.55), muso = 1 - 0.18 * sm(t, 0.8, 1); q.setXYZ(i, q.getX(i) * W * s * muso, q.getY(i) * H * s * muso + (q.getY(i) < 0 ? -0.006 : 0.004) * alto * s, z * L); }
  tinge(b, (x, y, z) => { const k = sm(y, -H * 0.55, H * 0.1), c = pa.clone().lerp(dorso, k).lerp(scuro, sm(y, H * 0.35, H) * 0.7); if (z / L > 0.42 && z / L < 0.5) c.multiplyScalar(0.82); void x; return c; });
  g.add(mio(b, condiviso({ coloriVertice: true, morbido: 0.4, terra: false, forzaRilievo: 0.004, grana: 'vec2 q = vec2(vLocale.z * 95., vLocale.y * 110.); q.y += mod(floor(q.x), 2.) * .5; vec2 f = fract(q) - vec2(.2, .5); float sq = smoothstep(.62, .3, length(f)) * smoothstep(.07, .02, vLocale.z); rilievo = sq; c *= .84 + .3 * sq; c += .05 * smoothstep(.8, 1., sin(vLocale.z * 60. + vLocale.y * 90.));' })));
  const coda = new THREE.Group(); coda.name = 'coda'; coda.position.z = -L * 0.93; const cg = pinna(0.062 * alto + 0.02, 0.1 + 0.02 * lungo, 0.42, pi); coda.add(mio(cg, matPinna())); g.add(coda);
  const su = pinna(0.05 * lungo, 0.055 * alto + 0.012, 0.1, pi); su.rotateX(-PI / 2 - 0.35).translate(0, H * 0.82, -L * 0.1); g.add(mio(su, matPinna())); const giu = pinna(0.03 * lungo, 0.035, 0.1, pi); giu.rotateX(PI / 2 + 0.6).translate(0, -H * 0.66, -L * 0.35); g.add(mio(giu, matPinna()));
  for (const s of [-1, 1]) { const f = pinna(0.022, 0.055, 0.15, pi); f.rotateY(s * 0.75).rotateZ(s * 0.4).translate(s * W * 0.9, -H * 0.28, L * 0.32); g.add(mio(f, matPinna())); }
  const z = L * 0.66, ry = 0.013 + 0.004 * alto, xo = W * 0.7, rosso = p.id === 'tinca'; // occhi
  const o = insieme([-1, 1].flatMap((s): [THREE.BufferGeometry, string][] => [[new THREE.SphereGeometry(ry * 1.25, 14, 10).scale(0.6, 1, 1).translate(s * xo, H * 0.2, z), '#f6f0e2'], [new THREE.SphereGeometry(ry * 0.92, 14, 10).scale(0.6, 1, 1).translate(s * (xo + ry * 0.36), H * 0.2, z + 0.002), rosso ? '#c0402e' : '#2a2020'], [new THREE.SphereGeometry(ry * 0.3, 8, 6).translate(s * (xo + ry * 0.78), H * 0.2 + ry * 0.35, z + ry * 0.35), '#ffffff']])); o.userData.senzaContorno = true; g.add(o);
  g.userData.rinnovata = true; return g;
}

/** Fungo grande da vetrina. Torna null per le forme che restano quelle di sempre. */
export function fungoGrande(d: DefFungo): THREE.Group | null {
  const k = new Cantiere(d.id.length * 13 + 5), PINTA = d.cappello, GAMBO = d.gambo, g = new THREE.Group();
  const cappello = (x: number, y: number, z: number, r: number, h: number, rx = 0, rz = 0, imbuto = 0) => { // sopra lucido, orlo che gira, lamelle sotto
    const pr: [number, number][] = []; for (let i = 0; i <= 12; i++) { const t = i / 12; pr.push([Math.max(0.001, r * Math.sin((t * PI) / 2)), h * Math.cos((t * PI) / 2) - imbuto * h * 1.2 * (1 - t) ** 1.5]); } pr.push([r * 0.985, -h * 0.13], [r * 0.93, -h * 0.17]);
    const c = new THREE.LatheGeometry(pr.map(([a, b]) => new THREE.Vector2(a, b)), 36), p = c.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), q = Math.hypot(p.getX(i), p.getZ(i)) / r; p.setY(i, p.getY(i) + h * 0.06 * q * Math.sin(a * 3 + x * 9) + h * 0.04 * q * Math.sin(a * 5)); } c.computeVertexNormals(); const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, 0, rz)).setPosition(x, y, z); k.metti(c, PINTA, 'liscio', m, undefined);
    const l = new THREE.CylinderGeometry(r * 0.22, r * 0.94, h * 0.2, 72, 1, true), q = l.attributes.position; for (let i = 0; i < q.count; i++) { const a = Math.atan2(q.getZ(i), q.getX(i)); if (i % 2) q.setY(i, q.getY(i) - h * 0.09 * (Math.abs(Math.sin(a * 18)))); } l.computeVertexNormals(); k.metti(l, new THREE.Color(GAMBO).multiplyScalar(0.9), 'paglia', m.clone().multiply(new THREE.Matrix4().makeTranslation(0, -h * 0.06, 0).multiply(new THREE.Matrix4().makeRotationX(0)))); return m;
  };
  const gambo = (x: number, z: number, x1: number, y1: number, z1: number, r: number, pancia = 1.25) => k.metti(bastone([[x, 0, z], [x + (x1 - x) * 0.3, y1 * 0.4, z + (z1 - z) * 0.3], [x1, y1, z1]], [r * pancia, r * 1.05, r * 0.85], 14, 10), GAMBO, 'legno');
  switch (d.forma) {
    case 'porcino': k.a(new THREE.LatheGeometry([[0.001, 0], [0.2, 0.01], [0.29, 0.14], [0.27, 0.32], [0.18, 0.56], [0.16, 0.66]].map(([a, b]) => new THREE.Vector2(a, b)), 28), GAMBO, 'intonaco'); cappello(0, 0.64, 0, 0.5, 0.32, 0.06, 0.05); break;
    case 'gruppetto': for (const [x, z, h] of [[0, 0, 0.75], [0.25, 0.1, 0.55], [-0.22, 0.12, 0.6], [0.05, -0.24, 0.5], [0.12, 0.27, 0.36]]) { gambo(x * 0.4, z * 0.4, x, h, z, 0.055); cappello(x, h, z, 0.19, 0.13, z * 0.7, -x * 0.7); } break;
    case 'mazza': gambo(0, 0, 0.03, 1.08, 0, 0.075); k.a(new THREE.TorusGeometry(0.1, 0.022, 7, 20), GAMBO, 'liscio', 0.02, 0.75, 0, PI / 2); cappello(0.03, 1.05, 0, 0.55, 0.3); for (let i = 0; i < 22; i++) { const a = i * 2.4, t = Math.sqrt((i + 1) / 23) * 0.95, r = 0.55 * Math.sin((t * PI) / 2); k.a(new THREE.SphereGeometry(0.045, 8, 6), new THREE.Color(PINTA).multiplyScalar(0.62), 'liscio', 0.03 + Math.cos(a) * r, 1.06 + 0.3 * Math.cos((t * PI) / 2), Math.sin(a) * r, 0, a, 0, 1, 0.35, 0.8); } break;
    case 'imbuto': gambo(0, 0, 0, 0.45, 0, 0.1); cappello(0, 0.55, 0, 0.44, 0.26, 0, 0, 0.95); break;
    case 'palla': k.a(new THREE.SphereGeometry(0.3, 26, 18), PINTA, 'intonaco', 0, 0.28, 0, 0, 0, 0, 1.05, 0.95, 1); break;
    case 'mensola': case 'orecchio': case 'spugna': case 'tartufo': case 'gabbia': case 'corallo': return null;
    default: gambo(0, 0, 0.02, 0.74, 0, 0.12); k.a(new THREE.LatheGeometry([[0.12, 0.04], [0.2, -0.02], [0.215, -0.05], [0.13, 0.02]].map(([a, b]) => new THREE.Vector2(a, b)), 24), GAMBO, 'liscio', 0.01, 0.52, 0); cappello(0.02, 0.74, 0, 0.44, 0.27, 0.05, -0.04);
      if (d.pois) for (let i = 0; i < 17; i++) { const a = i * 2.4, t = Math.sqrt((i + 0.4) / 18) * 0.94, r = 0.44 * Math.sin((t * PI) / 2), n = new THREE.Vector3(Math.cos(a) * r * 0.61, 0.27 * Math.cos((t * PI) / 2) * 1.63, Math.sin(a) * r * 0.61).normalize(), m = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n)).setPosition(0.02 + Math.cos(a) * r, 0.745 + 0.27 * Math.cos((t * PI) / 2), Math.sin(a) * r).multiply(new THREE.Matrix4().makeScale(1, 0.4, 0.9)); k.metti(new THREE.SphereGeometry(k.tra(0.028, 0.052), 10, 7), '#fbf5e8', 'intonaco', m); }
  }
  g.add(...k.chiudi(99)); return g;
}

/** Quant'è grosso il tronco di un albero a una certa altezza, e dove passa (misure dell'albero, prima della sua scala). */
export function tronco(albero: THREE.Object3D, y: number): { x: number; z: number; r: number } {
  const v = new THREE.Vector3(); let x0 = 9, x1 = -9, z0 = 9, z1 = -9;
  for (const o of albero.children) { // (il primo pezzo che passa a quell'altezza è il tronco)
    const g = (o as THREE.Mesh).geometry as THREE.BufferGeometry | undefined; if (!g || o.userData.nonIngombra || g.attributes.aC) continue;
    o.updateMatrix(); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrix); if (Math.abs(v.y - y) < 0.1 && Math.hypot(v.x, v.z) < 0.6) { x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); z0 = Math.min(z0, v.z); z1 = Math.max(z1, v.z); } }
    if (x1 > x0) break;
  }
  return x1 > x0 ? { x: (x0 + x1) / 2, z: (z0 + z1) / 2, r: Math.max(x1 - x0, z1 - z0) / 2 } : { x: 0, z: 0, r: 0.22 };
}
