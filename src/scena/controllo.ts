// Le forme VERE, triangolo per triangolo: dice se un punto è dentro un tavolo, un muro, un attrezzo
// o il corpo di un altro animale. L'ingombro per terra (spazio.ts) è una semplificazione; qui si guarda
// la figura com'è disegnata. Serve in due posti:
// - nel gioco, per scegliere dove sta l'animale al suo banco di lavoro senza entrarci dentro (scena.ts);
// - nelle prove, per elencare tutte le compenetrazioni della scena (`compenetrazioni`).
import * as THREE from 'three';

export interface Solido {
  nome: string;
  min: THREE.Vector3; max: THREE.Vector3;
  /** triangoli nel mondo: 9 numeri ciascuno */
  tri: Float32Array;
  /** il rettangolo (x, z) di ogni triangolo: 4 numeri ciascuno */
  rett: Float32Array;
  /** segno della normale verso l'alto di ogni triangolo */
  su: Float32Array;
}

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _v = new THREE.Vector3();

export function solidoDi(m: THREE.Mesh, nome: string, posati?: Float32Array): Solido | null {
  const g = m.geometry as THREE.BufferGeometry;
  const pos = g.attributes.position;
  if (!pos) return null;
  const idx = g.index;
  const n = idx ? idx.count / 3 : pos.count / 3;
  const tri = new Float32Array(n * 9), rett = new Float32Array(n * 4), su = new Float32Array(n);
  const min = new THREE.Vector3(Infinity, Infinity, Infinity), max = new THREE.Vector3(-Infinity, -Infinity, -Infinity);
  m.updateWorldMatrix(true, false);
  const punto = (i: number, t: THREE.Vector3) => {
    if (posati) t.set(posati[i * 3], posati[i * 3 + 1], posati[i * 3 + 2]);
    else t.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld);
  };
  for (let k = 0; k < n; k++) {
    const i0 = idx ? idx.getX(k * 3) : k * 3, i1 = idx ? idx.getX(k * 3 + 1) : k * 3 + 1, i2 = idx ? idx.getX(k * 3 + 2) : k * 3 + 2;
    punto(i0, _a); punto(i1, _b); punto(i2, _c);
    tri.set([_a.x, _a.y, _a.z, _b.x, _b.y, _b.z, _c.x, _c.y, _c.z], k * 9);
    rett.set([Math.min(_a.x, _b.x, _c.x), Math.max(_a.x, _b.x, _c.x), Math.min(_a.z, _b.z, _c.z), Math.max(_a.z, _b.z, _c.z)], k * 4);
    // la normale verso l'alto (senza dividere: serve solo il segno)
    su[k] = Math.sign((_b.z - _a.z) * (_c.x - _a.x) - (_b.x - _a.x) * (_c.z - _a.z));
    for (const p of [_a, _b, _c]) { min.min(p); max.max(p); }
  }
  // (una scala negativa rovescia i triangoli)
  if (!posati && m.matrixWorld.determinant() < 0) for (let k = 0; k < n; k++) su[k] = -su[k];
  return { nome, min, max, tri, rett, su };
}

/**
 * Il punto è dentro il solido? Si contano le facce sopra e sotto con il loro verso: dentro una forma chiusa
 * si esce sia andando in su sia andando in giù. (Sotto una tettoia aperta o sopra un tappeto non si è "dentro".)
 */
export function dentro(s: Solido, x: number, y: number, z: number): boolean {
  if (x < s.min.x || x > s.max.x || y < s.min.y || y > s.max.y || z < s.min.z || z > s.max.z) return false;
  let sopra = 0, sotto = 0;
  const t = s.tri, r = s.rett;
  for (let k = 0, n = s.su.length; k < n; k++) {
    if (x < r[k * 4] || x > r[k * 4 + 1] || z < r[k * 4 + 2] || z > r[k * 4 + 3] || !s.su[k]) continue;
    const o = k * 9;
    const ax = t[o], az = t[o + 2], bx = t[o + 3], bz = t[o + 5], cx = t[o + 6], cz = t[o + 8];
    const d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
    if (Math.abs(d) < 1e-12) continue;
    const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d, v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d, w = 1 - u - v;
    if (u < 0 || v < 0 || w < 0) continue;
    const yt = u * t[o + 1] + v * t[o + 4] + w * t[o + 7];
    if (yt > y) sopra += s.su[k]; else sotto -= s.su[k];
  }
  return sopra > 0 && sotto > 0;
}

/** I solidi (le forme chiuse, nel mondo) di tutto quello che c'è sotto `radice` e si vede. */
export function solidiDi(radice: THREE.Object3D, opz: { nomi?: (o: THREE.Object3D) => string | null; salta?: (o: THREE.Object3D) => boolean } = {}): Solido[] {
  const solidi: Solido[] = [];
  const visita = (o: THREE.Object3D, nome: string | null) => {
    if (!o.visible || opz.salta?.(o)) return;
    const n = opz.nomi?.(o) ?? nome;
    if (o instanceof THREE.Mesh && !(o instanceof THREE.SkinnedMesh) && !(o instanceof THREE.InstancedMesh)) {
      const guscio = o.parent instanceof THREE.Mesh && o.parent.geometry === o.geometry; // il contorno nero
      const mat = (Array.isArray(o.material) ? o.material[0] : o.material) as THREE.Material & { opacity?: number };
      if (!guscio && !(mat instanceof THREE.MeshBasicMaterial) && !(mat.transparent && (mat.opacity ?? 1) < 0.6)) {
        const s = solidoDi(o, n ?? o.name ?? 'cosa');
        // per terra e piatto, minuscolo (un coriandolo), o enorme (il prato, il cielo, l'acqua): non conta
        const largo = s ? Math.max(s.max.x - s.min.x, s.max.z - s.min.z) : 0;
        if (s && s.max.y > 0.08 && s.max.y - s.min.y > 0.05 && largo < 12 && Math.max(largo, s.max.y - s.min.y) > 0.12) solidi.push(s);
      }
    }
    for (const c of o.children) visita(c, n);
  };
  radice.updateWorldMatrix(true, true);
  visita(radice, null);
  return solidi;
}

/**
 * I punti della pelle di un animale (uno ogni `passo`), dove sono adesso nel mondo, con la parte del corpo
 * a cui appartengono. Le braccia si possono lasciare fuori: le mani toccano gli attrezzi apposta.
 */
export function puntiPelle(a: Animale, passo = 3, soloCampione = false): { pos: Float32Array; parte: string[]; tutti: Float32Array } {
  a.gruppo.updateWorldMatrix(true, false);
  a.gruppo.updateMatrixWorld(true); // (rifà anche la matrice con cui la pelle è legata alle ossa)
  a.pelle.skeleton.update();
  const n = a.pelle.geometry.attributes.position.count;
  // (tutti i punti servono solo a chi vuole la forma intera, per guardare se un ALTRO ci entra)
  const tutti = new Float32Array(soloCampione ? 0 : n * 3);
  if (!soloCampione) for (let i = 0; i < n; i++) { a.pelle.getVertexPosition(i, _v).applyMatrix4(a.pelle.matrixWorld); tutti[i * 3] = _v.x; tutti[i * 3 + 1] = _v.y; tutti[i * 3 + 2] = _v.z; }
  const ossa = a.pelle.skeleton.bones;
  const sotto = (b: THREE.Object3D, radici: (THREE.Object3D | null)[]) => { for (let p: THREE.Object3D | null = b; p && p !== a.gruppo; p = p.parent) if (radici.includes(p)) return true; return false; };
  let parteOsso = a.pelle.userData.parteOsso as string[] | undefined;
  if (!parteOsso || parteOsso.length !== ossa.length) a.pelle.userData.parteOsso = parteOsso = ossa.map((b) => (sotto(b, a.braccia) ? 'braccia' : sotto(b, [a.coda]) ? 'coda' : sotto(b, [a.testa]) ? 'testa' : 'corpo'));
  const si = a.pelle.geometry.attributes.skinIndex, sw = a.pelle.geometry.attributes.skinWeight;
  const m = Math.ceil(n / passo);
  const pos = new Float32Array(m * 3), parte: string[] = [];
  for (let i = 0, k = 0; i < n; i += passo, k++) {
    // l'osso che comanda questo punto
    let osso = si.getX(i), peso = sw.getX(i);
    const y = sw.getY(i), z = sw.getZ(i), w = sw.getW(i);
    if (y > peso) { peso = y; osso = si.getY(i); }
    if (z > peso) { peso = z; osso = si.getZ(i); }
    if (w > peso) { peso = w; osso = si.getW(i); }
    parte.push(parteOsso[osso] ?? 'corpo');
    if (soloCampione) { a.pelle.getVertexPosition(i, _v).applyMatrix4(a.pelle.matrixWorld); pos[k * 3] = _v.x; pos[k * 3 + 1] = _v.y; pos[k * 3 + 2] = _v.z; }
    else { pos[k * 3] = tutti[i * 3]; pos[k * 3 + 1] = tutti[i * 3 + 1]; pos[k * 3 + 2] = tutti[i * 3 + 2]; }
  }
  return { pos, parte, tutti };
}

export interface Trovata { chi: string; parte: string; cosa: string; punti: number; dove: [number, number, number] }

export interface Animale { id: string; specie: string; gruppo: THREE.Object3D; pelle: THREE.SkinnedMesh; braccia: THREE.Object3D[]; testa: THREE.Object3D; coda: THREE.Object3D | null }

/**
 * Tutte le compenetrazioni vere della scena in questo momento.
 * `margine`: quanti metri "sotto pelle" si guarda (un contatto a filo non conta).
 * `nomi`: dà un nome alle cose (la casa di chi, il tavolo, l'albero...).
 */
export function compenetrazioni(scena: THREE.Scene, animali: Animale[], opz: { margine?: number; nomi?: (o: THREE.Object3D) => string | null; salta?: (o: THREE.Object3D) => boolean; passo?: number } = {}): Trovata[] {
  const margine = opz.margine ?? 0.04, passo = opz.passo ?? 3;
  const gruppi = new Set(animali.map((a) => a.gruppo));
  // ---- le cose ferme ----
  const solidi = solidiDi(scena, { nomi: opz.nomi, salta: (o) => gruppi.has(o) || !!opz.salta?.(o) });
  // ---- gli animali: i punti della pelle, portati dove sono davvero (con le ossa) ----
  const out: Trovata[] = [];
  const corpi = animali.filter((a) => a.gruppo.visible).map((a) => {
    const p = puntiPelle(a, passo);
    return { a, ...p, solido: solidoDi(a.pelle, 'animale:' + a.specie, p.tutti) };
  });
  const centro = new THREE.Vector3();
  for (const { a, pos, parte } of corpi) {
    a.gruppo.getWorldPosition(centro);
    const conta = new Map<string, Trovata>();
    for (let i = 0; i < parte.length; i++) {
      // un po' sotto pelle, verso l'asse del corpo
      let x = pos[i * 3], z = pos[i * 3 + 2];
      const y = pos[i * 3 + 1];
      const dx = centro.x - x, dz = centro.z - z, l = Math.hypot(dx, dz);
      if (l > Math.abs(margine)) { x += (dx / l) * margine; z += (dz / l) * margine; }
      const segna = (cosa: string) => {
        const k = parte[i] + '|' + cosa;
        const t = conta.get(k);
        if (t) t.punti++; else conta.set(k, { chi: a.id, parte: parte[i], cosa, punti: 1, dove: [+x.toFixed(2), +y.toFixed(2), +z.toFixed(2)] });
      };
      for (const s of solidi) if (dentro(s, x, y, z)) segna(s.nome);
      for (const altro of corpi) if (altro.a !== a && altro.solido && dentro(altro.solido, x, y, z)) segna('animale:' + altro.a.id);
    }
    out.push(...conta.values());
  }
  return out;
}
