// Lo spazio del villaggio visto dall'alto: ogni cosa ferma ha la sua "impronta" per terra
// (un cerchio o un rettangolo girato), ogni animale è una capsula lunga quanto il suo corpo.
// Serve a due cose: gli animali non entrano nelle cose (né l'uno nell'altro), e le cose
// non si mettono una dentro l'altra.
import * as THREE from 'three';

export type Impronta =
  | { tipo: 'cerchio'; x: number; z: number; r: number; chi?: string; nome?: string; soloPosto?: boolean; sopra?: number; strati?: Impronta[] }
  | { tipo: 'scatola'; x: number; z: number; hx: number; hz: number; rot: number; chi?: string; nome?: string; soloPosto?: boolean; sopra?: number; strati?: Impronta[] };
// (`sopra`: l'impronta di una parte alta — una chioma, una grondaia, una tenda — che comincia a quell'altezza:
//  chi è più basso ci passa sotto, chi è più alto ci sbatterebbe la testa e quindi le gira intorno)

const _m = new THREE.Matrix4();
const _inv = new THREE.Matrix4();
const _b = new THREE.Box3();

/**
 * Il rettangolo per terra delle parti di `o` che toccano il suolo (che cominciano sotto `quota`),
 * nel sistema dell'oggetto senza la sua rotazione: [minX, maxX, minZ, maxZ], in metri del mondo.
 * Le chiome degli alberi e i tetti sporgenti non contano (ci si passa sotto), i dischi piatti nemmeno.
 */
export function rettangoloAlSuolo(o: THREE.Object3D, quota = 0.9, daQuota = -Infinity): [number, number, number, number] | null {
  BASE.y = Infinity;
  // il sistema dell'oggetto con la sola rotazione intorno all'asse verticale (la scala resta nelle misure)
  const w = postoNelMondo(o);
  o.updateMatrixWorld(true);
  _inv.makeRotationY(w.rot).setPosition(w.x, 0, w.z).invert();
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  o.traverse((ch) => {
    if (!(ch instanceof THREE.Mesh) || ch instanceof THREE.Sprite) return;
    let p: THREE.Object3D | null = ch;
    // le parti nascoste, e quelle che hanno un'impronta loro (gli attrezzi davanti alle case), non contano
    while (p && p !== o) { if (!p.visible || p.userData.nonIngombra || p.userData.spazio) return; p = p.parent; }
    const g = ch.geometry as THREE.BufferGeometry;
    if (!g.boundingBox) g.computeBoundingBox();
    _m.multiplyMatrices(_inv, ch.matrixWorld);
    _b.copy(g.boundingBox!).applyMatrix4(_m);
    if (_b.min.y > quota) return; // in alto: chiome, tetti, insegne
    if (_b.min.y <= daQuota) return; // (quando si cercano solo le parti alte: quello che parte da terra non conta)
    BASE.y = Math.min(BASE.y, _b.min.y);
    if (_b.max.y - _b.min.y < 0.03) return; // per terra e piatto: tappeti, ombre, terriccio
    minX = Math.min(minX, _b.min.x); maxX = Math.max(maxX, _b.max.x);
    minZ = Math.min(minZ, _b.min.z); maxZ = Math.max(maxZ, _b.max.z);
  });
  return minX < Infinity ? [minX, maxX, minZ, maxZ] : null;
}

/** Da che altezza cominciano le parti trovate dall'ultima chiamata di rettangoloAlSuolo. */
const BASE = { y: Infinity };

const _pos = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _e = new THREE.Euler();

/** Posizione e rotazione (intorno alla verticale) di un oggetto nel mondo. */
export function postoNelMondo(o: THREE.Object3D): { x: number; z: number; rot: number; scala: number } {
  o.updateWorldMatrix(true, false);
  o.matrixWorld.decompose(_pos, _q, _s);
  return { x: _pos.x, z: _pos.z, rot: _e.setFromQuaternion(_q, 'YXZ').y, scala: _s.x };
}

/** L'impronta di una cosa ferma: un cerchio se è tonda, un rettangolo girato se è lunga. */
export function improntaDi(o: THREE.Object3D, opz: { quota?: number; tonda?: boolean; squadrata?: boolean; margine?: number; nome?: string } = {}): Impronta | null {
  const w = postoNelMondo(o);
  const chiave = 'impronta|' + (opz.quota ?? 0.9) + '|' + w.scala.toFixed(2);
  let loc = o.userData[chiave] as { cx: number; cz: number; hx: number; hz: number } | null | undefined;
  if (loc === undefined) {
    const r = rettangoloAlSuolo(o, opz.quota);
    loc = r ? { cx: (r[0] + r[1]) / 2, cz: (r[2] + r[3]) / 2, hx: (r[1] - r[0]) / 2, hz: (r[3] - r[2]) / 2 } : null;
    o.userData[chiave] = loc;
  }
  if (!loc) return null;
  const m = opz.margine ?? 0;
  const c = Math.cos(w.rot), s = Math.sin(w.rot);
  // il centro del rettangolo girato con l'oggetto (rotazione intorno a y: x' = x c + z s, z' = -x s + z c)
  const x = w.x + loc.cx * c + loc.cz * s, z = w.z - loc.cx * s + loc.cz * c;
  const hx = loc.hx + m, hz = loc.hz + m;
  const lungo = Math.max(hx, hz), corto = Math.min(hx, hz);
  // (le case sono squadrate: con un cerchio gli spigoli resterebbero fuori e ci si passerebbe attraverso)
  if (opz.tonda || (!opz.squadrata && lungo < corto * 1.35)) return { tipo: 'cerchio', x, z, r: opz.tonda ? lungo : (hx + hz) / 2, nome: opz.nome };
  return { tipo: 'scatola', x, z, hx, hz, rot: w.rot, nome: opz.nome };
}

/** Ogni quanti metri d'altezza si misura quanto è larga una chioma. */
const FETTA = 0.25;

/**
 * Le parti ALTE di una cosa, quelle che cominciano tra `da` e `a` metri da terra: ci passa sotto chi è più basso.
 * - `tonda` (gli alberi): un cerchio solo, largo quanto la chioma all'altezza della testa di chi passa. Una chioma
 *   è stretta in basso e larga in alto: una lepre le gira vicino, un cavallo sta più alla larga (`strati`, vedi `strato`).
 * - le altre cose (case, chioschi): un rettangolo per ogni pezzo in alto che sporge (insegna, tenda, grondaia).
 * In `sopra` c'è l'altezza da cui comincia ogni impronta. `bassa` è l'impronta al suolo: quello che ci sta sopra non serve.
 */
export function impronteAlteDi(o: THREE.Object3D, da: number, a: number, opz: { tonda?: boolean; nome?: string; bassa?: Impronta | null } = {}): Impronta[] {
  const w = postoNelMondo(o);
  const chiave = 'alte|' + da + '|' + a + '|' + w.scala.toFixed(2);
  type Loc = { cx: number; cz: number; hx: number; hz: number; y: number; raggi?: number[] };
  let loc = o.userData[chiave] as Loc[] | undefined;
  if (loc === undefined) {
    loc = [];
    o.updateMatrixWorld(true);
    _inv.makeRotationY(w.rot).setPosition(w.x, 0, w.z).invert();
    const n = Math.ceil((a - da) / FETTA);
    const raggi = new Array<number>(n).fill(0);
    o.traverse((ch) => {
      if (!(ch instanceof THREE.Mesh) || ch instanceof THREE.Sprite) return;
      let p: THREE.Object3D | null = ch;
      while (p && p !== o) { if (!p.visible || p.userData.nonIngombra || p.userData.spazio) return; p = p.parent; }
      if (ch.parent instanceof THREE.Mesh && ch.parent.geometry === ch.geometry) return; // il contorno nero
      const g = ch.geometry as THREE.BufferGeometry;
      if (!g.boundingBox) g.computeBoundingBox();
      _m.multiplyMatrices(_inv, ch.matrixWorld);
      _b.copy(g.boundingBox!).applyMatrix4(_m);
      if (_b.min.y >= a || _b.max.y - _b.min.y < 0.03) return;
      if (opz.tonda) {
        // quanto è larga a ogni altezza (dai punti veri della forma)
        if (_b.max.y <= da) return;
        // (triangolo per triangolo: una faccia larga conta per tutte le altezze che attraversa)
        const pos = g.attributes.position, idx = g.index;
        const nt = (idx ? idx.count : pos.count) / 3;
        for (let t = 0; t < nt; t++) {
          let y0 = Infinity, y1 = -Infinity, r = 0;
          for (let j = 0; j < 3; j++) {
            _pos.fromBufferAttribute(pos, idx ? idx.getX(t * 3 + j) : t * 3 + j).applyMatrix4(_m);
            y0 = Math.min(y0, _pos.y); y1 = Math.max(y1, _pos.y); r = Math.max(r, Math.hypot(_pos.x, _pos.z));
          }
          const k0 = Math.max(0, Math.floor((y0 - 0.05 - da) / FETTA)), k1 = Math.min(n - 1, Math.floor((y1 + 0.05 - da) / FETTA));
          for (let k = k0; k <= k1; k++) if (r > raggi[k]) raggi[k] = r;
        }
        return;
      }
      if (_b.min.y <= da) return; // parte da terra: è già nell'impronta al suolo
      loc!.push({ cx: (_b.min.x + _b.max.x) / 2, cz: (_b.min.z + _b.max.z) / 2, hx: (_b.max.x - _b.min.x) / 2, hz: (_b.max.z - _b.min.z) / 2, y: _b.min.y });
    });
    if (opz.tonda) {
      // ogni fetta è larga almeno quanto quelle sotto (la testa passa, ma le spalle no)
      for (let k = 1; k < n; k++) raggi[k] = Math.max(raggi[k], raggi[k - 1]);
      const primo = raggi.findIndex((r) => r > 0.05);
      if (primo >= 0) loc.push({ cx: 0, cz: 0, hx: raggi[n - 1], hz: raggi[n - 1], y: da + primo * FETTA, raggi: raggi.slice(primo) });
    }
    o.userData[chiave] = loc;
  }
  // (se la cosa non si è mossa, le impronte sono quelle di prima: si chiede due volte al secondo per tutto il bosco)
  const fatta = o.userData[chiave + '|fatte'] as { x: number; z: number; rot: number; out: Impronta[] } | undefined;
  if (fatta && fatta.x === w.x && fatta.z === w.z && fatta.rot === w.rot) return fatta.out;
  const out: Impronta[] = [];
  o.userData[chiave + '|fatte'] = { x: w.x, z: w.z, rot: w.rot, out };
  const c = Math.cos(w.rot), s = Math.sin(w.rot);
  const b = opz.bassa;
  for (const l of loc) {
    const x = w.x + l.cx * c + l.cz * s, z = w.z - l.cx * s + l.cz * c;
    if (l.raggi) {
      // (fin dove è larga come il tronco non aggiunge niente: la chioma comincia dove si allarga)
      const rb = b && b.tipo === 'cerchio' ? b.r : 0;
      const k0 = l.raggi.findIndex((r) => r > rb + 0.03);
      if (k0 < 0) continue;
      const sopra = l.y + k0 * FETTA;
      const i: Impronta = { tipo: 'cerchio', x, z, r: l.hx, nome: opz.nome, sopra };
      i.strati = l.raggi.slice(k0).map((r) => ({ tipo: 'cerchio', x, z, r, nome: opz.nome, sopra }));
      out.push(i);
      continue;
    }
    // un pezzo che sta tutto sopra l'impronta al suolo (una finestra, il tetto senza grondaia) non aggiunge niente
    if (b && b.tipo === 'scatola' && Math.abs(b.rot - w.rot) < 1e-3) {
      const dx = x - b.x, dz = z - b.z, lx = dx * c - dz * s, lz = dx * s + dz * c;
      if (Math.abs(lx) + l.hx <= b.hx + 0.04 && Math.abs(lz) + l.hz <= b.hz + 0.04) continue;
    }
    out.push({ tipo: 'scatola', x, z, hx: l.hx, hz: l.hz, rot: w.rot, nome: opz.nome, sopra: l.y });
  }
  return out;
}

/**
 * L'impronta com'è per chi è alto `alta`: null se ci passa sotto; per una chioma, il cerchio largo
 * quanto la chioma all'altezza della sua testa.
 */
export function strato(o: Impronta, alta: number): Impronta | null {
  if (o.sopra === undefined) return o;
  if (alta <= o.sopra) return null;
  if (!o.strati) return o;
  return o.strati[Math.min(o.strati.length - 1, Math.floor((alta - o.sopra) / FETTA))];
}

/**
 * Di quanto un cerchio (px, pz, r) entra in un'impronta, e verso dove spingerlo fuori.
 * Restituisce null se non si toccano.
 */
export function spintaFuori(px: number, pz: number, r: number, o: Impronta): { x: number; z: number; d: number } | null {
  if (o.tipo === 'cerchio') {
    const dx = px - o.x, dz = pz - o.z, d = Math.hypot(dx, dz), R = o.r + r;
    if (d >= R) return null;
    if (d < 1e-4) return { x: 1, z: 0, d: R };
    return { x: dx / d, z: dz / d, d: R - d };
  }
  // nel sistema del rettangolo
  const c = Math.cos(o.rot), s = Math.sin(o.rot);
  const dx = px - o.x, dz = pz - o.z;
  const lx = dx * c - dz * s, lz = dx * s + dz * c;
  const qx = THREE.MathUtils.clamp(lx, -o.hx, o.hx), qz = THREE.MathUtils.clamp(lz, -o.hz, o.hz);
  let nx: number, nz: number, d: number;
  if (qx === lx && qz === lz) {
    // il centro è dentro: esce dal lato più vicino
    const ex = o.hx - Math.abs(lx), ez = o.hz - Math.abs(lz);
    if (ex < ez) { nx = Math.sign(lx) || 1; nz = 0; d = ex + r; }
    else { nx = 0; nz = Math.sign(lz) || 1; d = ez + r; }
  } else {
    const ox = lx - qx, oz = lz - qz, l = Math.hypot(ox, oz);
    if (l >= r) return null;
    nx = ox / l; nz = oz / l; d = r - l;
  }
  // di nuovo nel mondo
  return { x: nx * c + nz * s, z: -nx * s + nz * c, d };
}

/** Distanza (con segno: negativa se si sovrappongono) tra due impronte. Per i rettangoli usa i lati. */
export function sovrapposte(a: Impronta, b: Impronta, margine = 0): boolean {
  if (a.tipo === 'cerchio') return !!spintaFuori(a.x, a.z, a.r + margine, b);
  if (b.tipo === 'cerchio') return !!spintaFuori(b.x, b.z, b.r + margine, a);
  // due rettangoli: assi separatori (i 4 lati)
  const assi = [a.rot, a.rot + Math.PI / 2, b.rot, b.rot + Math.PI / 2];
  for (const ang of assi) {
    const ax = Math.cos(ang), az = -Math.sin(ang);
    const proietta = (o: Extract<Impronta, { tipo: 'scatola' }>) => {
      const c = Math.cos(o.rot), s = Math.sin(o.rot);
      // gli assi del rettangolo nel mondo
      const ux = c, uz = -s, vx = s, vz = c;
      const centro = o.x * ax + o.z * az;
      const raggio = Math.abs(ux * ax + uz * az) * o.hx + Math.abs(vx * ax + vz * az) * o.hz;
      return [centro - raggio, centro + raggio];
    };
    const [a0, a1] = proietta(a), [b0, b1] = proietta(b);
    if (a1 + margine <= b0 || b1 + margine <= a0) return false;
  }
  return true;
}

/** Il raggio di un'impronta, per i controlli veloci. */
export function raggioDi(o: Impronta): number {
  return o.tipo === 'cerchio' ? o.r : Math.hypot(o.hx, o.hz);
}

/** Un animale visto dall'alto: una capsula lungo la direzione in cui guarda. */
export interface Capsula { x: number; z: number; dx: number; dz: number; mezza: number; r: number }

/** I tre punti (davanti, in mezzo, dietro) con cui una capsula si controlla contro le cose. */
export function puntiCapsula(c: Capsula): [number, number][] {
  if (c.mezza < 0.05) return [[c.x, c.z]];
  return [[c.x + c.dx * c.mezza, c.z + c.dz * c.mezza], [c.x, c.z], [c.x - c.dx * c.mezza, c.z - c.dz * c.mezza]];
}

/** Il punto della spina di una capsula più vicino a (px, pz). */
export function piuVicinoCapsula(c: Capsula, px: number, pz: number): [number, number] {
  const t = THREE.MathUtils.clamp((px - c.x) * c.dx + (pz - c.z) * c.dz, -c.mezza, c.mezza);
  return [c.x + c.dx * t, c.z + c.dz * t];
}

/** Il punto più vicino tra due segmenti (le spine di due capsule): restituisce i due punti. */
export function piuViciniCapsule(a: Capsula, b: Capsula): [number, number, number, number] {
  const p1x = a.x - a.dx * a.mezza, p1z = a.z - a.dz * a.mezza;
  const d1x = a.dx * a.mezza * 2, d1z = a.dz * a.mezza * 2;
  const p2x = b.x - b.dx * b.mezza, p2z = b.z - b.dz * b.mezza;
  const d2x = b.dx * b.mezza * 2, d2z = b.dz * b.mezza * 2;
  const rx = p1x - p2x, rz = p1z - p2z;
  const A = d1x * d1x + d1z * d1z, E = d2x * d2x + d2z * d2z, F = d2x * rx + d2z * rz;
  let s = 0, t = 0;
  if (A < 1e-8 && E < 1e-8) { s = 0; t = 0; }
  else if (A < 1e-8) { s = 0; t = THREE.MathUtils.clamp(F / E, 0, 1); }
  else {
    const C = d1x * rx + d1z * rz;
    if (E < 1e-8) { t = 0; s = THREE.MathUtils.clamp(-C / A, 0, 1); }
    else {
      const B = d1x * d2x + d1z * d2z, den = A * E - B * B;
      s = den > 1e-8 ? THREE.MathUtils.clamp((B * F - C * E) / den, 0, 1) : 0;
      t = (B * s + F) / E;
      if (t < 0) { t = 0; s = THREE.MathUtils.clamp(-C / A, 0, 1); }
      else if (t > 1) { t = 1; s = THREE.MathUtils.clamp((B - C) / A, 0, 1); }
    }
  }
  return [p1x + d1x * s, p1z + d1z * s, p2x + d2x * t, p2z + d2z * t];
}

/**
 * La strada tra due punti girando intorno alle cose (griglia a quadretti, cerca il percorso più corto).
 * `libero(x, z)` dice se lì ci si può stare. Restituisce le tappe (l'ultima è la meta), o null se non c'è strada.
 */
export function trovaStrada(da: [number, number], a: [number, number], libero: (x: number, z: number) => boolean, lim: number, passo = 0.5, giriMax = 30000, finDove = false): [number, number][] | null {
  const N = Math.ceil((lim * 2) / passo) + 1;
  const cella = (v: number) => Math.round((v + lim) / passo);
  const mondo = (i: number) => i * passo - lim;
  const dentro = (i: number, j: number) => i >= 0 && j >= 0 && i < N && j < N;
  const memo = new Map<number, boolean>();
  const ok = (i: number, j: number) => {
    if (!dentro(i, j)) return false;
    const k = i * N + j;
    let v = memo.get(k);
    if (v === undefined) memo.set(k, (v = libero(mondo(i), mondo(j))));
    return v;
  };
  let si = cella(da[0]), sj = cella(da[1]);
  let gi = cella(a[0]), gj = cella(a[1]);
  if (!dentro(si, sj) || !dentro(gi, gj)) return null;
  // chi parte da dentro una cosa (gli hanno messo una casa addosso) esce prima dal quadretto libero più vicino
  let uscita: [number, number] | null = null;
  if (!ok(si, sj)) {
    let dm = Infinity;
    for (let r = 1; r <= 8 && !uscita; r++) for (let di = -r; di <= r; di++) for (let dj = -r; dj <= r; dj++) {
      if (Math.max(Math.abs(di), Math.abs(dj)) !== r || !ok(si + di, sj + dj)) continue;
      const d = Math.hypot(di, dj);
      if (d < dm) { dm = d; uscita = [si + di, sj + dj]; }
    }
    if (!uscita) return null;
    [si, sj] = uscita;
  }
  // la meta può essere attaccata a un mobile (una postazione, una porta): si arriva al quadretto libero più vicino
  if (!ok(gi, gj)) {
    let meglio: [number, number] | null = null, dm = Infinity;
    for (let r = 1; r <= 4 && !meglio; r++) for (let di = -r; di <= r; di++) for (let dj = -r; dj <= r; dj++) {
      if (Math.max(Math.abs(di), Math.abs(dj)) !== r || !ok(gi + di, gj + dj)) continue;
      const d = Math.hypot(mondo(gi + di) - a[0], mondo(gj + dj) - a[1]);
      if (d < dm) { dm = d; meglio = [gi + di, gj + dj]; }
    }
    if (!meglio) return null;
    [gi, gj] = meglio;
  }
  const g = new Map<number, number>(), da_ = new Map<number, number>();
  // (i quadretti da guardare stanno in un mucchio ordinato: si prende subito il più promettente senza scorrerli tutti)
  const aperti: [number, number][] = []; // [stima, cella]
  const metti = (v: [number, number]) => {
    let i = aperti.push(v) - 1;
    while (i > 0) { const su = (i - 1) >> 1; if (aperti[su][0] <= v[0]) break; aperti[i] = aperti[su]; i = su; }
    aperti[i] = v;
  };
  const togli = (): [number, number] => {
    const primo = aperti[0], ultimo = aperti.pop()!;
    const n = aperti.length;
    if (n) {
      let i = 0;
      for (;;) {
        let f = i * 2 + 1;
        if (f >= n) break;
        if (f + 1 < n && aperti[f + 1][0] < aperti[f][0]) f++;
        if (aperti[f][0] >= ultimo[0]) break;
        aperti[i] = aperti[f]; i = f;
      }
      aperti[i] = ultimo;
    }
    return primo;
  };
  metti([Math.hypot(gi - si, gj - sj), si * N + sj]);
  g.set(si * N + sj, 0);
  const chiusi = new Set<number>();
  let trovato = false;
  let piuVicino = si * N + sj, mancaMeno = Math.hypot(gi - si, gj - sj);
  for (let giri = 0; aperti.length && giri < giriMax; giri++) {
    const [, c] = togli();
    if (chiusi.has(c)) continue;
    chiusi.add(c);
    const i = Math.floor(c / N), j = c % N;
    if (i === gi && j === gj) { trovato = true; break; }
    const manca = Math.hypot(gi - i, gj - j);
    if (manca < mancaMeno) { mancaMeno = manca; piuVicino = c; }
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
      if (!di && !dj) continue;
      const ni = i + di, nj = j + dj;
      if (!ok(ni, nj) || chiusi.has(ni * N + nj)) continue;
      // in diagonale solo se non si taglia uno spigolo
      if (di && dj && (!ok(i + di, j) || !ok(i, j + dj))) continue;
      const costo = g.get(c)! + (di && dj ? 1.414 : 1);
      const n = ni * N + nj;
      if (costo >= (g.get(n) ?? Infinity)) continue;
      g.set(n, costo);
      da_.set(n, c);
      metti([costo + Math.hypot(gi - ni, gj - nj), n]);
    }
  }
  // non ci si arriva: (se richiesto) la strada fino al punto più vicino dove si può arrivare
  if (!trovato && (!finDove || piuVicino === si * N + sj)) return null;
  const punti: [number, number][] = [];
  for (let c: number | undefined = trovato ? gi * N + gj : piuVicino; c !== undefined && c !== si * N + sj; c = da_.get(c)) punti.unshift([mondo(Math.floor(c / N)), mondo(c % N)]);
  if (trovato) punti.push(a);
  // si tolgono le tappe inutili: da ognuna si va dritti alla più lontana che si vede
  const vede = (p: [number, number], q: [number, number]) => {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.ceil(l / (passo * 0.4));
    for (let k = 1; k < n; k++) if (!libero(p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n)) return false;
    return true;
  };
  const out: [number, number][] = [];
  let qui: [number, number] = uscita ? [mondo(si), mondo(sj)] : da, k = 0;
  if (uscita) out.push(qui);
  while (k < punti.length) {
    let far = k;
    for (let m = punti.length - 1; m > k; m--) if (vede(qui, punti[m])) { far = m; break; }
    out.push(punti[far]);
    qui = punti[far];
    k = far + 1;
  }
  return out;
}
