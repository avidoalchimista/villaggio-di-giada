// PROVA (spenta di suo): i modelli 3D ricavati dai disegni di Muse al posto di quelli disegnati dal gioco.
// Si accende solo con ?muse nell'indirizzo. Dove un modello non c'è ancora, resta quello di sempre.
// I file stanno in public/muse/modelli/ con un indice (indice.json): per aggiungerne uno basta il file e una riga.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { clone as clonaConOssa } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { materiale } from './ps1';

interface Voce { file: string; altezza: number; giro: number; ossa?: boolean; arti?: boolean }
interface Indice { animali: Record<string, Voce>; case: Record<string, Voce>; natura?: Record<string, Voce>; postazioni?: Record<string, Voce> }

const texture = new Map<string, THREE.Texture>();

/** Quello che serve del modello di sempre per copiarne i movimenti. */
interface Mosso { corpo: THREE.Object3D; zampe: THREE.Object3D[] }

/** animali: spento di suo. Deciso con Avido (2026-12-09): mondo nuovo di Muse, animali di sempre finché i nuovi non si muovono altrettanto bene. */
export const MUSE = { attivo: false, pronto: false, animali: false, stagione: '' as '' | 'autunno' | 'inverno' };
const pronti = new Map<string, THREE.Object3D>();

/** Carica tutti i modelli dell'indice (una volta sola, all'avvio, solo se la prova è accesa). */
export async function caricaModelliMuse(base = './muse/modelli/'): Promise<void> {
  if (!MUSE.attivo || MUSE.pronto) return;
  const gltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  let indice: Indice;
  try { indice = await (await fetch(base + 'indice.json')).json(); } catch { return; }
  const carica = async (chiave: string, v: Voce) => {
    try {
      const g = (await gltf.loadAsync(base + v.file)).scene;
      // alberi e cespugli ondeggiano col vento (vedi effetti.ts); sassi, tronchi, funghi e case no
      const nome = chiave.slice(chiave.indexOf(':') + 1);
      const vento = !chiave.startsWith('natura:') ? 0 : /^pino/.test(nome) ? 0.6 : /^(albero|alberello|castagno|cespuglio)/.test(nome) ? 1 : 0;
      g.traverse((o) => {
        const me = o as THREE.Mesh;
        if (!me.isMesh) return;
        if (!me.geometry.attributes.normal) me.geometry.computeVertexNormals();
        const map = (me.material as THREE.MeshStandardMaterial).map ?? null;
        if (map) map.colorSpace = THREE.SRGBColorSpace;
        me.material = materiale({ color: '#ffffff', map, rim: 0.25, vento }); // la stessa luce a bande del gioco
        me.castShadow = true;
      });
      // a terra, centrato, alto quanto dice l'indice, girato in avanti
      const b = new THREE.Box3().setFromObject(g);
      g.scale.setScalar(v.altezza / (b.max.y - b.min.y));
      const dentro = new THREE.Group(); dentro.add(g); dentro.rotation.y = v.giro;
      const b2 = new THREE.Box3().setFromObject(dentro), c = b2.getCenter(new THREE.Vector3());
      dentro.position.set(-c.x, -b2.min.y, -c.z);
      const fuori = new THREE.Group(); fuori.add(dentro);
      if (chiave.startsWith('animale:')) grezzi.set(chiave.slice(8), grezzo(fuori)); // la forma nuda, per legarla allo scheletro di sempre
      if (v.arti) mettiArti(fuori, v.altezza); // adulti in piedi a braccia aperte: braccia e gambe che si muovono
      pronti.set(chiave, fuori);
    } catch { /* manca il file: resta il modello di sempre */ }
  };
  const tex = async (nome: string) => {
    try {
      const t = await new THREE.TextureLoader().loadAsync(base + '../texture/terreno/' + nome + '.png');
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
      texture.set(nome, t);
    } catch { /* resta il terreno di sempre */ }
  };
  await Promise.all([
    ...['erba-lontana', 'erba-prato', 'terra-battuta', 'sentiero-sassi', 'sentiero-mattoni'].map(tex),
    ...Object.entries(indice.natura ?? {}).map(([k, v]) => carica('natura:' + k, v)),
    ...Object.entries(indice.postazioni ?? {}).map(([k, v]) => carica('postazione:' + k, v)),
    ...(MUSE.animali ? Object.entries(indice.animali ?? {}).map(([k, v]) => carica('animale:' + k, v)) : []), // solo per la vecchia prova
    ...Object.entries(indice.case ?? {}).map(([k, v]) => carica('casa:' + k, v)),
  ]);
  MUSE.pronto = true;
}

/**
 * Il modello di Muse per questo animale (una copia), o null se non c'è. Il giovane usa il suo modello, e se manca
 * quello dell'adulto; il maestro quello dell'adulto. Con la divisa da lavoro, se c'è, quello già vestito.
 */
export function animaleMuse(specie: string, fase: string, divisa = false): THREE.Object3D | null {
  if (!MUSE.attivo || !MUSE.animali) return null;
  const f = fase === 'maestro' ? 'adulto' : fase;
  const o = (divisa && f === 'adulto' ? pronti.get(`animale:${specie}_adulto_vestito`) : undefined)
    ?? pronti.get(`animale:${specie}_${f}`) ?? (f === 'giovane' ? pronti.get(`animale:${specie}_adulto`) : undefined);
  if (!o) return null;
  return clonaConOssa(o); // copia anche le ossa, se ci sono
}

// ---------- il modello di Muse legato allo scheletro di sempre ----------
interface Grezzo { P: Float32Array; uv: Float32Array | null; indice: THREE.BufferAttribute | null; mat: THREE.Material | THREE.Material[] }
const grezzi = new Map<string, Grezzo[]>();
function grezzo(fuori: THREE.Object3D): Grezzo[] {
  fuori.updateWorldMatrix(true, true);
  const esce: Grezzo[] = [], v = new THREE.Vector3();
  fuori.traverse((o) => {
    const me = o as THREE.Mesh;
    if (!me.isMesh) return;
    const pos = me.geometry.attributes.position, n = pos.count, P = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(me.matrixWorld); P[i * 3] = v.x; P[i * 3 + 1] = v.y; P[i * 3 + 2] = v.z; }
    const u0 = me.geometry.attributes.uv; let uv: Float32Array | null = null;
    if (u0) { uv = new Float32Array(n * 2); for (let i = 0; i < n; i++) { uv[i * 2] = u0.getX(i); uv[i * 2 + 1] = u0.getY(i); } }
    esce.push({ P, uv, indice: me.geometry.index ? me.geometry.index.clone() : null, mat: me.material });
  });
  return esce;
}

/** Quello che serve dell'animale di sempre per vestirlo con la forma di Muse. */
interface Legabile { gruppo: THREE.Object3D; corpo: THREE.Object3D; zampe: THREE.Object3D[]; mani: THREE.Object3D[]; bipede: boolean; vivo: { gomiti: THREE.Object3D[] } }

/**
 * Veste lo scheletro di sempre con la forma disegnata da Muse: ogni punto del modello nuovo prende le ossa del punto
 * più vicino del corpo di sempre (messo prima nella stessa posa del disegno). Così tutte le giunture (schiena, collo,
 * testa, gomiti, ginocchia, coda, orecchie) e tutti i movimenti del gioco valgono anche per il modello nuovo.
 * Va chiamata appena fatto l'animale, quando è ancora fermo all'origine. Dice se c'è riuscita.
 */
export function legaMuse(m: Legabile, pelle: THREE.SkinnedMesh, specie: string, fase: string, divisa: boolean): boolean {
  if (!MUSE.attivo || !MUSE.animali) return false;
  const f = fase === 'cucciolo' ? 'cucciolo' : 'adulto';
  if ((f === 'cucciolo') === m.bipede) return false; // il disegno è a quattro zampe e l'animale in piedi, o viceversa
  const pezzi = (divisa && fase !== 'cucciolo' ? grezzi.get(`${specie}_adulto_vestito`) : undefined) ?? grezzi.get(`${specie}_${f}`);
  if (!pezzi) return false;
  const sk = pelle.skeleton, nO = sk.bones.length, g0 = pelle.geometry;
  const pos0 = g0.attributes.position, si = g0.attributes.skinIndex, sw = g0.attributes.skinWeight, n0 = pos0.count;
  const M = new Float32Array(nO * 16), tmp = new THREE.Matrix4();
  const aggiorna = () => {
    m.gruppo.updateMatrixWorld(true);
    for (let b = 0; b < nO; b++) { tmp.multiplyMatrices(sk.bones[b].matrixWorld, sk.boneInverses[b]); M.set(tmp.elements, b * 16); }
  };
  const V = new Float32Array(n0 * 3);
  const posati = () => {
    for (let i = 0; i < n0; i++) {
      const x = pos0.getX(i), y = pos0.getY(i), z = pos0.getZ(i); let X = 0, Y = 0, Z = 0, W = 0;
      for (let k = 0; k < 4; k++) {
        const w = sw.getComponent(i, k); if (!w) continue;
        const e = si.getComponent(i, k) * 16;
        X += w * (M[e] * x + M[e + 4] * y + M[e + 8] * z + M[e + 12]); Y += w * (M[e + 1] * x + M[e + 5] * y + M[e + 9] * z + M[e + 13]); Z += w * (M[e + 2] * x + M[e + 6] * y + M[e + 10] * z + M[e + 14]); W += w;
      }
      if (W > 0) { X /= W; Y /= W; Z /= W; }
      V[i * 3] = X; V[i * 3 + 1] = Y; V[i * 3 + 2] = Z;
    }
  };
  const scatola = (P: Float32Array) => { const b = new THREE.Box3(), v = new THREE.Vector3(); for (let i = 0; i < P.length; i += 3) b.expandByPoint(v.set(P[i], P[i + 1], P[i + 2])); return b; };
  /** Il punto più avanti della pancia (la coda sta dietro e cambia troppo da un disegno all'altro). */
  const pancia = (P: Float32Array, b: THREE.Box3) => { const H = b.max.y - b.min.y; let z = -Infinity; for (let i = 0; i < P.length; i += 3) { const y = (P[i + 1] - b.min.y) / H; if (y > 0.25 && y < 0.5 && Math.abs(P[i]) < H * 0.08 && P[i + 2] > z) z = P[i + 2]; } return z; };
  // la posa di adesso, per sapere quanto è alto; poi il modello di Muse portato alla stessa misura e nello stesso posto
  const prima = [...m.zampe, ...m.vivo.gomiti].map((o) => o.rotation.clone());
  m.vivo.gomiti.forEach((o) => o.rotation.set(0, 0, 0));
  aggiorna(); posati();
  let bV = scatola(V);
  const tutti = new Float32Array(pezzi.reduce((a, p) => a + p.P.length, 0));
  { let k = 0; for (const p of pezzi) { tutti.set(p.P, k); k += p.P.length; } }
  const bM = scatola(tutti);
  const s = (bV.max.y - bV.min.y) / (bM.max.y - bM.min.y);
  const dz = m.bipede ? pancia(V, bV) - pancia(tutti, bM) * s : (bV.max.z + bV.min.z) / 2 - (bM.max.z + bM.min.z) / 2 * s;
  const metti = (P: Float32Array) => { const Q = new Float32Array(P.length); for (let i = 0; i < P.length; i += 3) { Q[i] = P[i] * s; Q[i + 1] = (P[i + 1] - bM.min.y) * s + bV.min.y; Q[i + 2] = P[i + 2] * s + (isFinite(dz) ? dz : 0); } return Q; };
  const messi = pezzi.map((p) => metti(p.P));
  // le braccia: dove sono nel disegno (spalla, mano), per legarle a forma invece che al punto più vicino
  const Hh = bV.max.y - bV.min.y;
  const braccia: { lato: number; sp: THREE.Vector3; mx: number; my: number; su: number; giu: number; gom: number; dir: THREE.Vector3; ossa: Set<number> }[] = [];
  let mezzo = 0;
  if (m.bipede) {
    // mezza larghezza del busto: a fette di |x|, il busto è alto (arriva alla testa), il braccio è basso
    const fette = 40; let larg = 0;
    for (const Q of messi) for (let i = 0; i < Q.length; i += 3) larg = Math.max(larg, Math.abs(Q[i]));
    const lo = new Array(fette).fill(Infinity), hi = new Array(fette).fill(-Infinity);
    for (const Q of messi) for (let i = 0; i < Q.length; i += 3) { const y = Q[i + 1] - bV.min.y; if (y < Hh * 0.45) continue; const f = Math.min(fette - 1, Math.floor(Math.abs(Q[i]) / larg * fette)); lo[f] = Math.min(lo[f], y); hi[f] = Math.max(hi[f], y); }
    let fb = fette - 1;
    for (let f = 2; f < fette; f++) if (hi[f] - lo[f] < Hh * 0.26) { fb = f; break; }
    mezzo = (fb / fette) * larg;
    // le braccia di sempre aperte come nel disegno: per ogni lato si cerca l'angolo che punta la mano dove sta quella di Muse
    const a = new THREE.Vector3(), c = new THREE.Vector3();
    for (let l = 0; l < 2; l++) {
      const z = m.zampe[l]; z.rotation.set(0, 0, 0); m.gruppo.updateMatrixWorld(true);
      z.getWorldPosition(a);
      const lato = a.x >= 0 ? 1 : -1; let mx = 0, my = a.y;
      for (const Q of messi) for (let i = 0; i < Q.length; i += 3) if (Q[i] * lato > mx && Q[i + 1] > bV.min.y + (bV.max.y - bV.min.y) * 0.3) { mx = Q[i] * lato; my = Q[i + 1]; }
      const ora = Math.atan2(my - a.y, Math.max(0.01, mx - Math.abs(a.x)));
      const voluto = new THREE.Vector3(lato * Math.cos(ora), Math.sin(ora), 0);
      let meglio = -2, ang = 0;
      for (let k = -32; k <= 32; k++) { z.rotation.z = (k / 32) * Math.PI; z.updateWorldMatrix(false, true); const d = m.mani[l].getWorldPosition(c).sub(a).normalize().dot(voluto); if (d > meglio) { meglio = d; ang = z.rotation.z; } }
      z.rotation.z = ang;
      m.gruppo.updateMatrixWorld(true);
      const gomito = m.vivo.gomiti[l], su = sk.bones.indexOf(z as THREE.Bone), giu = gomito ? sk.bones.indexOf(gomito as THREE.Bone) : -1;
      const ossaB = new Set<number>(); z.traverse((o) => { const k = sk.bones.indexOf(o as THREE.Bone); if (k >= 0) ossaB.add(k); });
      if (su >= 0) braccia.push({ lato, sp: a.clone(), mx, my, su, giu: giu >= 0 ? giu : su, gom: gomito ? gomito.getWorldPosition(c).distanceTo(a) : 1, dir: voluto.clone(), ossa: ossaB });
    }
    aggiorna(); posati();
  }
  // un campione dei punti del corpo di sempre, in una griglia per trovarli in fretta
  const passo = Math.max(1, Math.floor(n0 / 9000)), cella = 0.06, griglia = new Map<number, number[]>();
  const ch = (x: number, y: number, z: number) => ((Math.floor(x / cella) + 512) * 1024 + Math.floor(y / cella) + 512) * 1024 + Math.floor(z / cella) + 512;
  for (let i = 0; i < n0; i += passo) { const k = ch(V[i * 3], V[i * 3 + 1], V[i * 3 + 2]); const l = griglia.get(k); if (l) l.push(i); else griglia.set(k, [i]); }
  // lo scheletro del modello nuovo: le stesse ossa (quindi gli stessi movimenti), ma con la posa del disegno come riposo.
  // Così i punti non vanno "riportati indietro" (mescolando rotazioni grandi si storcevano: braccia a mantello).
  const sk2 = new THREE.Skeleton(sk.bones, sk.bones.map((b) => b.matrixWorld.clone().invert()));
  const fatte: THREE.SkinnedMesh[] = [];
  const peso = new Float32Array(nO), usati: number[] = [], e = new Float32Array(16), mm = new THREE.Matrix4(), v = new THREE.Vector3();
  pezzi.forEach((p, ip) => {
    const Q = messi[ip], n = Q.length / 3, I = new Uint16Array(n * 4), K = new Float32Array(n * 4), R = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const x = Q[i * 3], y = Q[i * 3 + 1], z = Q[i * 3 + 2];
      // i tre più vicini (si allarga il giro finché se ne trovano)
      const vic: [number, number][] = [];
      for (let giro = 1; giro <= 8 && vic.length < 3; giro++) {
        vic.length = 0;
        const cx = Math.floor(x / cella), cy = Math.floor(y / cella), cz = Math.floor(z / cella);
        for (let ax = -giro; ax <= giro; ax++) for (let ay = -giro; ay <= giro; ay++) for (let az = -giro; az <= giro; az++) {
          const l = griglia.get(((cx + ax + 512) * 1024 + cy + ay + 512) * 1024 + cz + az + 512); if (!l) continue;
          for (const j of l) { const d = (V[j * 3] - x) ** 2 + (V[j * 3 + 1] - y) ** 2 + (V[j * 3 + 2] - z) ** 2; vic.push([d, j]); }
        }
      }
      vic.sort((p1, p2) => p1[0] - p2[0]); vic.length = Math.min(vic.length, 4);
      for (const b of usati) peso[b] = 0; usati.length = 0;
      for (const [d, j] of vic) { const w = 1 / (d + 1e-4); for (let k = 0; k < 4; k++) { const q = sw.getComponent(j, k); if (!q) continue; const b = si.getComponent(j, k); if (!peso[b]) usati.push(b); peso[b] += w * q; } }
      if (!usati.length) { usati.push(0); peso[0] = 1; }
      // le braccia: chi sta fuori dal busto, lungo la linea spalla-mano, segue il braccio (e oltre il gomito l'avambraccio);
      // tutto il resto non deve seguire le braccia per niente (se no restano lembi tirati tra braccio e fianco)
      for (const B of braccia) {
        const ax = x * B.lato; let quota = 0;
        if (ax > 0) {
          const lungo = (ax - mezzo) / Math.max(0.01, B.mx - mezzo), yB = B.sp.y + (B.my - B.sp.y) * lungo;
          if (ax > mezzo * 0.85 && y > yB - Hh * 0.14 && y < yB + Hh * 0.14 && y > bV.min.y + Hh * 0.3 && z > B.sp.z - Hh * 0.2) { const q = Math.min(1, Math.max(0, (ax - mezzo * 0.85) / (mezzo * 0.4))); quota = q * q * (3 - 2 * q); }
        }
        let somma = 0; for (const b of usati) { if (B.ossa.has(b)) peso[b] = 0; somma += peso[b]; }
        if (quota > 0) {
          if (somma <= 0) quota = 1;
          const d = (x - B.sp.x) * B.dir.x + (y - B.sp.y) * B.dir.y, q = Math.min(1, Math.max(0, (d - B.gom * 0.8) / (B.gom * 0.4))), sotto = q * q * (3 - 2 * q);
          const tot2 = somma > 0 ? somma * quota / Math.max(1e-6, 1 - quota) : 1; // così il braccio pesa "quota" sul totale
          const w2 = quota >= 1 ? 1 : tot2;
          if (quota >= 1) for (const b of usati) peso[b] = 0;
          for (const [b, w] of [[B.su, w2 * (1 - sotto)], [B.giu, w2 * sotto]] as [number, number][]) { if (w <= 0) continue; if (!usati.includes(b)) usati.push(b); peso[b] += w; }
        }
      }
      if (!usati.some((b) => peso[b] > 0)) peso[usati[0]] = 1;
      usati.sort((b1, b2) => peso[b2] - peso[b1]);
      let tot = 0; for (let k = 0; k < Math.min(4, usati.length); k++) tot += peso[usati[k]];
      e.fill(0);
      for (let k = 0; k < Math.min(4, usati.length); k++) { const b = usati[k], w = peso[b] / tot; I[i * 4 + k] = b; K[i * 4 + k] = w; for (let q = 0; q < 16; q++) e[q] += w * M[b * 16 + q]; }
      // dove sta quel punto quando lo scheletro è a riposo (il contrario della posa del disegno)
      v.set(x, y, z); // resta com'è nel disegno: lo scheletro del modello nuovo ha come riposo proprio questa posa
      R[i * 3] = v.x; R[i * 3 + 1] = v.y; R[i * 3 + 2] = v.z;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(R, 3));
    if (p.uv) g.setAttribute('uv', new THREE.BufferAttribute(p.uv, 2));
    if (p.indice) g.setIndex(p.indice);
    g.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(K, 4));
    g.computeVertexNormals();
    const nuova = new THREE.SkinnedMesh(g, p.mat);
    nuova.name = 'pelleMuse'; nuova.castShadow = true; nuova.frustumCulled = false;
    nuova.bind(sk2, new THREE.Matrix4());
    fatte.push(nuova);
  });
  [...m.zampe, ...m.vivo.gomiti].forEach((o, i) => o.rotation.copy(prima[i]));
  m.corpo.visible = false; // il corpo di sempre resta sotto, nascosto: muove le ossa, e il modello nuovo le segue
  fatte.forEach((x) => m.gruppo.add(x));
  m.gruppo.userData.museLegato = true;
  m.gruppo.updateMatrixWorld(true);
  return true;
}

/** La postazione di lavoro (madia, pentolone, banco...) ricavata dal disegno di Muse, o null. */
export function postazioneMuse(id: string): THREE.Object3D | null {
  if (!MUSE.attivo) return null;
  const o = pronti.get('postazione:' + id);
  return o ? o.clone() : null;
}

export function casaMuse(specie: string): THREE.Object3D | null {
  if (!MUSE.attivo) return null;
  const o = pronti.get('casa:' + specie);
  return o ? o.clone() : null;
}

/**
 * I modelli di Muse non hanno ancora le ossa: si muovono tutti interi. Qui il passo: un saltello e un
 * dondolio mentre camminano, un respiro quando stanno fermi. Si chiama a ogni fotogramma.
 */
export function muoviMuse(gruppo: THREE.Object3D, dt: number, t: number, m?: Mosso) {
  const o = gruppo.userData.muse as THREE.Object3D | undefined;
  if (!o || gruppo.userData.museLegato) return;
  const ossaM = ossaDi(o);
  if (m && ossaM) {
    // come si sono sempre mossi: il gioco muove il corpo di sempre (nascosto), qui lo si copia sul modello nuovo.
    // Camminare, lavorare al banco, sedersi, dormire, salutare: tutto arriva da lì, senza riscrivere niente.
    o.position.y = m.corpo.position.y - (gruppo.userData.museY0 ?? m.corpo.position.y);
    o.rotation.x = m.corpo.rotation.x; o.rotation.z = m.corpo.rotation.z;
    const lato = (z: THREE.Object3D) => { let p: THREE.Object3D | null = z; while (p && p !== m.corpo && Math.abs(p.position.x) < 1e-3) p = p.parent; return (p?.position.x ?? 1) >= 0 ? 'Left' : 'Right'; };
    m.zampe.forEach((z, i) => {
      const L = lato(z);
      if (i < 2) {
        const giu = ossaM.get(L + 'Arm')?.osso.userData.giu ?? 0;
        // il braccio di sempre si alza anche di lato (rotation.z): qui si toglie dall'abbassamento
        gira(ossaM, L + 'Arm', ASSE_Z, giu + z.rotation.z, ASSE_X, z.rotation.x);
      } else gira(ossaM, L + 'UpLeg', ASSE_X, z.rotation.x);
    });
    return;
  }
  const s = gruppo.userData.museStato ?? (gruppo.userData.museStato = { x: gruppo.position.x, z: gruppo.position.z, vel: 0, fase: 0 });
  const d = Math.hypot(gruppo.position.x - s.x, gruppo.position.z - s.z);
  s.x = gruppo.position.x; s.z = gruppo.position.z;
  const vel = dt > 0 ? Math.min(3, d / dt) : 0;
  s.vel += (vel - s.vel) * Math.min(1, dt * 8);
  const cammina = Math.min(1, s.vel / 0.6);
  s.fase += dt * (4 + s.vel * 5);
  o.position.y = Math.abs(Math.sin(s.fase)) * 0.06 * cammina;
  o.rotation.z = Math.sin(s.fase) * 0.07 * cammina;
  o.rotation.x = 0.06 * cammina;
  const ossa = ossaM;
  if (ossa) {
    // con le ossa: niente saltello di tutto il corpo, si muovono braccia e gambe
    o.position.y = Math.abs(Math.sin(s.fase)) * 0.02 * cammina;
    o.rotation.z = 0; o.rotation.x = 0.04 * cammina;
    const passo = Math.sin(s.fase) * cammina, fermo = 1 - cammina;
    const dondola = Math.sin(t * 1.4 + s.x) * 0.04 * fermo;
    gira(ossa, 'LeftArm', ASSE_Z, (ossa.get('LeftArm')?.osso.userData.giu ?? 0) + dondola, ASSE_X, -passo * 0.55);
    gira(ossa, 'RightArm', ASSE_Z, (ossa.get('RightArm')?.osso.userData.giu ?? 0) - dondola, ASSE_X, passo * 0.55);
    gira(ossa, 'LeftForeArm', ASSE_X, -0.25 - Math.max(0, passo) * 0.4);
    gira(ossa, 'RightForeArm', ASSE_X, -0.25 - Math.max(0, -passo) * 0.4);
    gira(ossa, 'LeftUpLeg', ASSE_X, passo * 0.5);
    gira(ossa, 'RightUpLeg', ASSE_X, -passo * 0.5);
    gira(ossa, 'LeftLeg', ASSE_X, Math.max(0, -passo) * 0.6);
    gira(ossa, 'RightLeg', ASSE_X, Math.max(0, passo) * 0.6);
    gira(ossa, 'Head', ASSE_Y, Math.sin(t * 0.7 + s.z) * 0.18 * fermo, ASSE_X, Math.sin(t * 1.8) * 0.03);
    gira(ossa, 'Spine01', ASSE_Y, -passo * 0.08);
    return;
  }
  const respiro = 1 + Math.sin(t * 1.8 + s.x) * 0.012 * (1 - cammina);
  o.scale.set(1 / Math.sqrt(respiro), respiro, 1 / Math.sqrt(respiro));
}

/** Alberi, pini, cespugli, funghi, sassi, pozzo: il modello di Muse (una copia, già in scala), o null se non c'è ancora. */
export function naturaMuse(nome: string, scala = 1): THREE.Group | null {
  if (!MUSE.attivo) return null;
  // d'autunno e d'inverno, se Muse ha disegnato la versione di stagione, si usa quella
  const o = (MUSE.stagione ? pronti.get(`natura:${nome}_${MUSE.stagione}`) : undefined) ?? pronti.get('natura:' + nome);
  if (!o) return null;
  const g = new THREE.Group();
  const c = o.clone(); c.scale.setScalar(scala); g.add(c);
  return g;
}

/** Il prato e i sentieri dipinti da Muse sul terreno del gioco. */
export function terrenoMuse(mat: THREE.Material) {
  if (!MUSE.attivo) return;
  const u = mat.userData.uniform as Record<string, { value: unknown }> | undefined;
  if (!u) return;
  const metti = (uniforme: string, nome: string) => { const t = texture.get(nome); if (t && u[uniforme]) u[uniforme].value = t; };
  metti('tErba', 'erba-lontana'); metti('tPrato', 'erba-prato'); if (texture.get('erba-prato') && u.uPrato) u.uPrato.value = 1; metti('tTerra', 'terra-battuta'); metti('tSassi', 'sentiero-sassi'); metti('tMattoni', 'sentiero-mattoni');
}

// ---------- le ossa (i modelli passati dal "rigging": scheletro con testa, schiena, braccia, gambe) ----------
interface Osso { osso: THREE.Bone; riposo: THREE.Quaternion; genitore: THREE.Quaternion }
const ASSE_X = new THREE.Vector3(1, 0, 0), ASSE_Y = new THREE.Vector3(0, 1, 0), ASSE_Z = new THREE.Vector3(0, 0, 1);
const _q = new THREE.Quaternion(), _r = new THREE.Quaternion(), _i = new THREE.Quaternion();

/** Le ossa del modello, con la posa di riposo e l'orientamento del genitore visto dal modello (davanti = +z, su = +y). */
function ossaDi(o: THREE.Object3D): Map<string, Osso> | null {
  if (o.userData.ossaMuse !== undefined) return o.userData.ossaMuse;
  const mappa = new Map<string, Osso>();
  o.updateWorldMatrix(true, true);
  const base = o.getWorldQuaternion(new THREE.Quaternion()).invert();
  o.traverse((x) => {
    const b = x as THREE.Bone;
    if (!b.isBone || !b.parent) return;
    mappa.set(b.name, { osso: b, riposo: b.quaternion.clone(), genitore: base.clone().multiply(b.parent.getWorldQuaternion(new THREE.Quaternion())) });
  });
  return (o.userData.ossaMuse = mappa.size ? mappa : null);
}

/** Gira un osso rispetto alla posa di riposo, attorno ad assi del modello (non dell'osso): prima a1, poi a2. */
function gira(ossa: Map<string, Osso>, nome: string, a1: THREE.Vector3, ang1: number, a2?: THREE.Vector3, ang2 = 0) {
  const b = ossa.get(nome);
  if (!b) return;
  _r.setFromAxisAngle(a1, ang1);
  if (a2) _r.premultiply(_q.setFromAxisAngle(a2, ang2));
  _i.copy(b.genitore).invert();
  b.osso.quaternion.copy(_i).multiply(_r).multiply(b.genitore).multiply(b.riposo);
}

/** Dove agganciare i vestiti separati: la testa e il busto del modello (se ha le ossa), altrimenti null. */
export function agganciMuse(gruppo: THREE.Object3D): { testa: THREE.Object3D; busto: THREE.Object3D; mani: THREE.Object3D[] } | null {
  const o = gruppo.userData.muse as THREE.Object3D | undefined;
  const ossa = o ? ossaDi(o) : null;
  const testa = ossa?.get('Head')?.osso, busto = ossa?.get('Spine02')?.osso ?? ossa?.get('Spine01')?.osso;
  if (!testa || !busto) return null;
  return { testa, busto, mani: [ossa!.get('LeftHand')?.osso, ossa!.get('RightHand')?.osso].filter(Boolean) as THREE.Object3D[] };
}

/**
 * Mette braccia e gambe mobili a un adulto disegnato in piedi a braccia aperte, senza strumenti esterni:
 * guarda la forma (dove finisce il busto e cominciano le braccia, dove si dividono le gambe) e lega ogni punto
 * del modello all'osso giusto. Funziona perché Muse disegna tutti gli adulti nella stessa posa, di fronte.
 */
function mettiArti(fuori: THREE.Object3D, H: number) {
  fuori.updateWorldMatrix(true, true);
  const maglie: THREE.Mesh[] = [];
  fuori.traverse((o) => { if ((o as THREE.Mesh).isMesh) maglie.push(o as THREE.Mesh); });
  for (const me of maglie) {
    // la forma nelle misure del gioco (metri, davanti = +z), con i punti come numeri normali
    const vecchia = me.geometry, pos0 = vecchia.attributes.position, n = pos0.count;
    const P = new Float32Array(n * 3), v = new THREE.Vector3();
    for (let i = 0; i < n; i++) { v.fromBufferAttribute(pos0, i).applyMatrix4(me.matrixWorld); P[i * 3] = v.x; P[i * 3 + 1] = v.y; P[i * 3 + 2] = v.z; }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P, 3));
    if (vecchia.attributes.uv) { const u0 = vecchia.attributes.uv, U = new Float32Array(n * 2); for (let i = 0; i < n; i++) { U[i * 2] = u0.getX(i); U[i * 2 + 1] = u0.getY(i); } g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); }
    if (vecchia.index) g.setIndex(vecchia.index.clone());
    g.computeVertexNormals();
    // dove finisce il busto: a fette di |x|, sopra metà altezza il busto è alto (arriva alla testa), il braccio è basso
    const fette = 40, larg = Math.max(...Array.from({ length: n }, (_, i) => Math.abs(P[i * 3]))) || 1;
    const lo = new Array(fette).fill(Infinity), hi = new Array(fette).fill(-Infinity);
    for (let i = 0; i < n; i++) { const y = P[i * 3 + 1]; if (y < H * 0.45) continue; const f = Math.min(fette - 1, Math.floor(Math.abs(P[i * 3]) / larg * fette)); lo[f] = Math.min(lo[f], y); hi[f] = Math.max(hi[f], y); }
    let fb = fette - 1;
    for (let f = 2; f < fette; f++) if (hi[f] - lo[f] < H * 0.26) { fb = f; break; }
    const w = (fb / fette) * larg; // mezza larghezza del busto
    // la spalla: l'altezza media del braccio appena fuori dal busto; la mano: il punto più lontano
    const spalla = [new THREE.Vector3(), new THREE.Vector3()], cs = [0, 0], mano = [new THREE.Vector3(), new THREE.Vector3()];
    for (let i = 0; i < n; i++) {
      const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], l = x > 0 ? 0 : 1, ax = Math.abs(x);
      if (y < H * 0.4) continue;
      if (ax > w && ax < w + larg * 0.12) { spalla[l].add(v.set(x, y, z)); cs[l]++; }
      if (ax > Math.abs(mano[l].x)) mano[l].set(x, y, z);
    }
    spalla.forEach((p, l) => { if (cs[l]) p.divideScalar(cs[l]); p.x = (l ? -1 : 1) * w; });
    // il cavallo: il punto più basso del corpo sulla riga di mezzo, davanti (la coda sta dietro)
    let cavallo = H * 0.3, basso = Infinity;
    for (let i = 0; i < n; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; if (Math.abs(x) < w * 0.12 && z > -0.05 && y < basso && y > H * 0.08) basso = y; }
    if (isFinite(basso)) cavallo = basso;
    const anca = [new THREE.Vector3(w * 0.5, cavallo + H * 0.04, 0), new THREE.Vector3(-w * 0.5, cavallo + H * 0.04, 0)];
    // i pesi: 0 corpo, 1-2 braccia (sinistra = +x), 3-4 gambe
    const I = new Uint16Array(n * 4), K = new Float32Array(n * 4);
    const liscio = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    for (let i = 0; i < n; i++) {
      const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], l = x > 0 ? 0 : 1, ax = Math.abs(x);
      let osso = 0, peso = 0;
      // braccio: fuori dal busto e non troppo sotto la linea spalla-mano (lì sotto c'è la coda)
      const lungo = (ax - w) / Math.max(0.01, Math.abs(mano[l].x) - w);
      const yBraccio = spalla[l].y + (mano[l].y - spalla[l].y) * lungo;
      if (ax > w * 0.85 && y > yBraccio - H * 0.14 && y > H * 0.3) { osso = 1 + l; peso = liscio(w * 0.85, w * 1.2, ax); }
      else if (y < cavallo + H * 0.06 && ax < w * 1.25 && z > -H * 0.16) { osso = 3 + l; peso = liscio(cavallo + H * 0.06, cavallo - H * 0.03, y); }
      I[i * 4] = osso; K[i * 4] = peso; I[i * 4 + 1] = 0; K[i * 4 + 1] = 1 - peso;
    }
    g.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(K, 4));
    // le ossa: una per il corpo, due spalle, due anche (più due "mani" in fondo alle braccia per gli attrezzi)
    const radice = new THREE.Bone(); radice.name = 'Hips';
    const nomi = ['LeftArm', 'RightArm', 'LeftUpLeg', 'RightUpLeg'], perni = [spalla[0], spalla[1], anca[0], anca[1]];
    const ossa = [radice, ...nomi.map((nome, k) => { const b = new THREE.Bone(); b.name = nome; b.position.copy(perni[k]); radice.add(b); return b; })];
    [0, 1].forEach((l) => {
      const d = mano[l].clone().sub(spalla[l]);
      const ora = Math.atan2(d.y, Math.abs(d.x)); // quanto è già abbassato il braccio (0 = orizzontale)
      ossa[1 + l].userData.giu = (l ? 1 : -1) * Math.max(0, 1.2 + ora); // lo porta quasi lungo il fianco
      const m = new THREE.Bone(); m.name = l ? 'RightHand' : 'LeftHand'; m.position.copy(d); ossa[1 + l].add(m);
    });
    const testa = new THREE.Bone(); testa.name = 'Head'; testa.position.set(0, H * 0.78, 0); radice.add(testa);
    const busto = new THREE.Bone(); busto.name = 'Spine02'; busto.position.set(0, cavallo + (H * 0.78 - cavallo) * 0.5, 0); radice.add(busto);
    const pelle = new THREE.SkinnedMesh(g, me.material);
    pelle.castShadow = true; pelle.frustumCulled = false;
    pelle.add(radice);
    pelle.bind(new THREE.Skeleton(ossa));
    me.parent?.remove(me);
    fuori.add(pelle);
  }
}
