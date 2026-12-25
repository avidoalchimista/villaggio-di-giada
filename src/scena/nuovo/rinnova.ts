// Dà l'aspetto nuovo alle cose costruite con le forme semplici di sempre (giardini, attrezzi, addobbi...):
// le palle verdi diventano cespugli di foglie, i coni sui muri tetti di coppi, legno e sassi prendono vena e forma vere.
// Tocca solo i pezzi fermi: quelli con un nome, dei figli o che servono a qualcosa restano come sono.
import * as THREE from 'three';
import { Cantiere, smusso } from './cantiere';
import { RINNOVO } from './stile';
import { fogliame } from './verde';

type Che = 'foglie' | 'siepe' | 'legno' | 'sasso' | 'pietra' | 'tetto' | 'punta' | 'falda' | null;
const _h = { h: 0, s: 0, l: 0 };
const V3 = THREE.Vector3;

function cheE(m: THREE.Mesh): Che {
  const t = m.material as THREE.MeshToonMaterial, g = m.geometry as THREE.BufferGeometry & { parameters?: Record<string, number> }, p = g.parameters ?? {};
  if (!t.isMeshToonMaterial || t.map || t.transparent || t.emissive.getHex() || t.userData.vento) return null;
  t.color.getHSL(_h, THREE.SRGBColorSpace);
  const verde = _h.h > 0.2 && _h.h < 0.42 && _h.s > 0.22 && _h.l < 0.68, s = m.scale;
  if (g.type === 'SphereGeometry' && p.thetaLength > 3 && !p.phiStart) {
    if (verde && p.radius * Math.max(s.x, s.y, s.z) > 0.1) return 'foglie';
    if (_h.s < 0.2 && _h.l > 0.3 && _h.l < 0.8 && _h.h < 0.2 && p.radius > 0.06) return 'sasso';
    return null;
  }
  if (g.type === 'BoxGeometry' && verde && Math.min(p.width * s.x, p.height * s.y, p.depth * s.z) > 0.14) return 'siepe';
  if (g.type === 'ConeGeometry') {
    if (p.radialSegments === 4 && p.radius > 0.4 && p.height > 0.2 && Math.abs(m.rotation.x) + Math.abs(m.rotation.z) < 0.01) return 'tetto';
    if (p.radialSegments >= 6 && p.radius > 0.45 && p.height > 0.3 && Math.abs(m.rotation.x) + Math.abs(m.rotation.z) < 0.01 && !verde && _h.l < 0.85) return 'punta';
  }
  // una tavola larga e inclinata, in alto: è una tettoia
  if (g.type === 'BoxGeometry' && p.height < 0.1 && p.width > 0.75 && p.depth > 0.35 && Math.abs(m.rotation.x) > 0.08 && Math.abs(m.rotation.x) < 0.7 && !m.rotation.z && m.position.y > 0.7 && _h.s > 0.2) return 'falda';
  if (g.type !== 'BoxGeometry' && g.type !== 'CylinderGeometry') return null;
  if (_h.h > 0.035 && _h.h < 0.115 && _h.s > 0.22 && _h.l < 0.7 && _h.l > 0.1) return 'legno';
  if (_h.s < 0.16 && _h.h < 0.2 && _h.h > 0.02 && _h.l > 0.35 && _h.l < 0.78) return 'pietra';
  return null;
}

/** Le due tinte (ombra e luce) di un cespuglio, dal verde che aveva. */
const tinte = (c: THREE.Color): [string, string] => { c.getHSL(_h, THREE.SRGBColorSpace); const h = Math.min(_h.h, 0.33); return ['#' + new THREE.Color().setHSL(h + 0.01, 0.46, 0.24, THREE.SRGBColorSpace).getHexString(), '#' + new THREE.Color().setHSL(h - 0.045, 0.42, THREE.MathUtils.clamp(_h.l * 1.12, 0.42, 0.62), THREE.SRGBColorSpace).getHexString()]; };

function pianta(padre: THREE.Object3D) {
  const verdi = new Map<string, { t: [string, string]; punti: { p: THREE.Vector3; n: THREE.Vector3 }[]; lato: number; piccole: boolean }>();
  const k = new Cantiere(padre.children.length * 13 + 5), via: THREE.Object3D[] = [];
  for (const o of padre.children) {
    const m = o as THREE.Mesh; if (!m.isMesh || (m as THREE.SkinnedMesh).isSkinnedMesh || (m as THREE.InstancedMesh).isInstancedMesh || m.name || m.children.length || !m.visible || Array.isArray(m.material)) continue;
    if (Object.keys(m.userData).some((x) => x !== 'senzaContorno')) continue;
    const che = cheE(m); if (!che) continue;
    const c = (m.material as THREE.MeshToonMaterial).color, p = (m.geometry as THREE.SphereGeometry).parameters as unknown as Record<string, number>; m.updateMatrix();
    if (che === 'foglie' || che === 'siepe') {
      const ch = c.getHexString(), nm = new THREE.Matrix3().getNormalMatrix(m.matrix); let v = verdi.get(ch); if (!v) verdi.set(ch, (v = { t: tinte(c), punti: [], lato: 0, piccole: true }));
      if (che === 'foglie') {
        const r = p.radius * Math.max(m.scale.x, m.scale.z), n = Math.round(THREE.MathUtils.clamp(14 + r * 120, 14, 90)); v.lato = Math.max(v.lato, THREE.MathUtils.clamp(r * 0.62, 0.09, 0.42));
        for (let i = 0; i < n; i++) { const y = 1 - (2 * (i + 0.5)) / n, q = Math.sqrt(1 - y * y), f = i * 2.39996; if (y < -0.75) continue; const w = new V3(Math.cos(f) * q, y, Math.sin(f) * q); v.punti.push({ p: w.clone().multiplyScalar(p.radius * k.tra(0.72, 0.98)).applyMatrix4(m.matrix), n: w.applyMatrix3(nm).normalize() }); }
      } else {
        const w = p.width, h = p.height, d = p.depth, metti = (a: number, b: number, asse: 0 | 1 | 2, verso: number) => { const n = Math.ceil((a * b) / 0.012); for (let i = 0; i < n; i++) { const u = k.tra(-0.5, 0.5) * a, z = k.tra(-0.5, 0.5) * b, q = asse === 0 ? new V3((verso * w) / 2, u, z) : asse === 1 ? new V3(u, (verso * h) / 2, z) : new V3(u, z, (verso * d) / 2), nn = new V3(asse === 0 ? verso : 0, asse === 1 ? verso : 0.35, asse === 2 ? verso : 0); v!.punti.push({ p: q.multiplyScalar(0.96).applyMatrix4(m.matrix), n: nn.applyMatrix3(nm).normalize() }); } };
        metti(h, d, 0, 1); metti(h, d, 0, -1); metti(w, d, 1, 1); metti(w, h, 2, 1); metti(w, h, 2, -1); v.lato = Math.max(v.lato, 0.15);
      }
    } else if (che === 'tetto') k.padiglione(p.radius, p.height, m.matrix, '#' + c.getHexString());
    else if (che === 'punta') { k.qui = m.matrix.clone(); k.punta(p.radius, p.height, -p.height / 2, '#' + c.getHexString(), 'coppo', THREE.MathUtils.clamp(p.radius * 0.17, 0.12, 0.21)); k.qui = new THREE.Matrix4(); }
    else if (che === 'falda') { const su = m.rotation.x > 0; k.qui = new THREE.Matrix4().makeRotationY(m.rotation.y + (su ? 0 : Math.PI)).setPosition(m.position); const a = Math.abs(m.rotation.x); k.spiovente(p.width, p.depth, (Math.sin(a) * p.depth) / 2, (-Math.cos(a) * p.depth) / 2, a, '#' + c.getHexString(), 0.15); k.qui = new THREE.Matrix4(); }
    else if (che === 'sasso') { const g = smusso(p.radius * 1.9, p.radius * 1.9, p.radius * 1.9, p.radius * 0.62); k.metti(g, k.varia('#' + c.getHexString(), 0.05), 'pietra', new THREE.Matrix4().makeRotationY(k.tra(-0.4, 0.4)).premultiply(m.matrix)); }
    else k.metti(m.geometry, che === 'legno' ? k.varia('#' + c.getHexString(), 0.025) : c, che, m.matrix, undefined, false);
    via.push(m);
  }
  if (!via.length) return;
  for (const m of via) padre.remove(m);
  for (const m of k.chiudi()) padre.add(m);
  for (const v of verdi.values()) padre.add(fogliame(v.punti, v.lato, v.t, 'piccola', 0.3));
}

export function rinnova<T extends THREE.Object3D>(g: T): T {
  if (g.userData.rinnovata) return g;
  const nodi: THREE.Object3D[] = []; g.traverse((o) => { if (o.children.length && !(o as THREE.Mesh).isMesh && !o.userData.rinnovata && !(o as THREE.Bone).isBone) nodi.push(o); });
  for (const n of nodi) { pianta(n); n.userData.rinnovata = true; }
  return g;
}
RINNOVO.fai = rinnova;
