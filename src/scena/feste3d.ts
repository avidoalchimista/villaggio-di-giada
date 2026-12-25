// Gli addobbi delle feste dell'anno in 3D (vedi lib/feste.ts): spuntano per qualche giorno e poi spariscono.
// Natale: l'abete in piazza (spoglio finché Giada non aiuta gli animali a farlo, poi con palline, luci,
// puntale e qualcosa sotto, come ha scelto lei), i bastoncini di zucchero con le lucine, le stelle di Natale
// davanti alle porte e, quando c'è la neve, un pupazzo. Capodanno: fuochi d'artificio la sera. Befana: le calze.
// Le altre feste: festoni, coriandoli, cuori, mimose, uova, bandierine, lanterne, zucche, castagnata.
import * as THREE from 'three';
import { abeteVero } from './nuovo/luoghi';
import { NUOVO } from './nuovo/stile';
import type { IdFesta } from '../lib/feste';
import { contorno, materiale, spriteTesto, texture } from './ps1';
import { festone, lanternaDiCarta, puntoLuce, striscione } from './festa';
import { geo, mat, mesh, unisciPezzi } from './modelli';

export interface AlberoScelto { palline?: string; luci?: string; puntale?: string; sotto?: string }
export type Cappello = 'natale' | 'carnevale' | 'halloween' | null;

export interface DoveAddobbi {
  /** Il centro della piazza (dove va l'albero, o l'uovo, o il braciere). */
  piazza: THREE.Vector3;
  /** Accanto alle porte delle case: per le stelle di Natale, le mimose, le zucche. */
  porte: { x: number; z: number; verso: number }[];
  /** Posti liberi nel prato (per le uova di Pasqua e i coriandoli). */
  prato: { x: number; z: number }[];
  /** Pali e bastoncini intorno alla piazza: solo dove c'è posto. */
  libero: (x: number, z: number, r: number) => boolean;
  altezza: (x: number, z: number) => number;
}

const ARCOBALENO = ['#ff5c7a', '#ffd166', '#6fe0a0', '#6fc8ff', '#c39bff', '#ff9a4a'];
const FUOCHI = ['#ffd166', '#ff5c7a', '#6fe0ff', '#8cff7a', '#ffffff', '#d49bff', '#ffa040'];

/** Le palline secondo la scelta di Giada. */
const PALLINE: Record<string, string[]> = {
  rosso: ['#e23b3b', '#f2c14e', '#c8202f', '#ffd76a'],
  blu: ['#3a6fd8', '#d9e3ef', '#1f4aa8', '#b8c6d8'],
  tutti: ARCOBALENO,
};
const LUCI: Record<string, string[]> = {
  calde: ['#ffd27a'],
  colorate: ['#ff5c5c', '#ffd166', '#6fe08a', '#6fb8ff', '#d49bff'],
  lampeggianti: ['#ffffff', '#ffd166', '#6fe0ff', '#ff7ab0'],
};

// ---------- l'abete ----------

/** I palchi dell'abete: [raggio alla base, altezza della base, altezza del palco]. */
const PALCHI: [number, number, number][] = [[1.25, 0.45, 1.15], [1.0, 1.15, 1.0], [0.74, 1.8, 0.9], [0.45, 2.4, 0.8]];
const CIMA = 3.2;
/** Quanto è largo l'abete a quell'altezza (il palco più largo che c'è lì). */
function raggioAbete(y: number): number {
  let r = 0;
  for (const [R, y0, h] of PALCHI) if (y >= y0 && y <= y0 + h) r = Math.max(r, R * (1 - (y - y0) / h));
  return r;
}

function abete(): THREE.Group {
  if (NUOVO.attivo) return abeteVero(PALCHI);
  const g = new THREE.Group();
  g.add(mesh(geo.cil(0.17, 0.22, 0.6, 10), mat('#7a4a2a'), 0, 0.3, 0));
  for (const [i, [R, y0, h]] of PALCHI.entries()) {
    const c = mesh(geo.cono(R, h, 14), mat(i % 2 ? '#2f7a45' : '#2a6e3f', { rim: 0.25 }), 0, y0 + h / 2, 0);
    c.rotation.y = i * 0.4;
    g.add(c);
  }
  return g;
}

function stella(r: number, spessore: number, colore: string, luce = 0.6): THREE.Mesh {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r;
    if (i === 0) s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); else s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  const geom = new THREE.ExtrudeGeometry(s, { depth: spessore, bevelEnabled: true, bevelSize: spessore * 0.4, bevelThickness: spessore * 0.4, bevelSegments: 1 });
  geom.center();
  return new THREE.Mesh(geom, mat(colore, { emissive: colore, emissiveIntensity: luce, rim: 0.4 }));
}

function puntale(tipo: string): THREE.Group {
  const g = new THREE.Group();
  if (tipo === 'cometa') {
    g.add(stella(0.24, 0.06, '#ffd23f'));
    // la coda: tre scie che scendono di lato
    for (let i = 0; i < 3; i++) {
      const sc = mesh(geo.cono(0.05 - i * 0.012, 0.75 - i * 0.15, 6), mat('#ffe9a0', { emissive: '#ffd23f', emissiveIntensity: 0.5, rim: 0 }), 0.26 + i * 0.02, -0.3 + i * 0.12, -0.04 + i * 0.04);
      sc.rotation.z = 2.3 + i * 0.12;
      g.add(sc);
    }
  } else if (tipo === 'fiocco') {
    const m = mat('#eaf6ff', { emissive: '#bfe6ff', emissiveIntensity: 0.6, rim: 0.4 });
    for (let i = 0; i < 3; i++) {
      const b = mesh(geo.scatola(0.05, 0.5, 0.05), m);
      b.rotation.z = (i * Math.PI) / 3;
      g.add(b);
      for (const s of [-1, 1]) for (const d of [0.14, -0.14]) {
        const rametto = mesh(geo.scatola(0.03, 0.12, 0.03), m, 0, 0, 0);
        const a = (i * Math.PI) / 3;
        rametto.position.set(-Math.sin(a) * 0.17 * s, Math.cos(a) * 0.17 * s, 0);
        rametto.rotation.z = a + d * 5;
        g.add(rametto);
      }
    }
  } else g.add(stella(0.27, 0.07, '#ffd23f'));
  g.name = 'puntale';
  return g;
}

function pacchetto(l: number, a: number, colore: string, nastro: string): THREE.Group {
  const g = new THREE.Group();
  g.add(mesh(geo.scatola(l, a, l * 0.9), mat(colore), 0, a / 2, 0));
  g.add(mesh(geo.scatola(l + 0.02, a + 0.02, 0.06), mat(nastro), 0, a / 2, 0));
  g.add(mesh(geo.scatola(0.06, a + 0.02, l * 0.9 + 0.02), mat(nastro), 0, a / 2, 0));
  for (const s of [-1, 1]) {
    const f = mesh(geo.palla(0.06, 8), mat(nastro), s * 0.05, a + 0.04, 0);
    f.scale.set(1.2, 0.7, 0.7);
    g.add(f);
  }
  return g;
}

export function pupazzoDiNeve(): THREE.Group {
  const g = new THREE.Group();
  const neve = mat('#f6fbff', { rim: 0.5 });
  g.add(mesh(geo.palla(0.42, 16), neve, 0, 0.36, 0));
  g.add(mesh(geo.palla(0.3, 16), neve, 0, 0.9, 0));
  g.add(mesh(geo.palla(0.21, 14), neve, 0, 1.32, 0));
  const naso = mesh(geo.cono(0.04, 0.2, 8), mat('#ff8a1a'), 0, 1.32, 0.27);
  naso.rotation.x = Math.PI / 2;
  g.add(naso);
  for (const x of [-0.07, 0.07]) g.add(mesh(geo.palla(0.028, 6), mat('#2a2230'), x, 1.39, 0.18));
  for (let i = 0; i < 3; i++) g.add(mesh(geo.palla(0.032, 6), mat('#2a2230'), 0, 0.82 + i * 0.12, 0.28 - Math.abs(i - 1) * 0.012));
  // sciarpa e cappello
  const sciarpa = mesh(new THREE.TorusGeometry(0.19, 0.055, 6, 16), mat('#e23b3b'), 0, 1.13, 0);
  sciarpa.rotation.x = Math.PI / 2;
  g.add(sciarpa);
  g.add(mesh(geo.scatola(0.09, 0.28, 0.04), mat('#e23b3b'), 0.12, 1.0, 0.16));
  g.add(mesh(geo.cil(0.2, 0.2, 0.03, 14), mat('#2a2230'), 0, 1.5, 0));
  g.add(mesh(geo.cil(0.13, 0.14, 0.22, 14), mat('#2a2230'), 0, 1.62, 0));
  // braccia di legnetto
  for (const s of [-1, 1]) {
    const b = mesh(geo.cil(0.018, 0.022, 0.5, 5), mat('#6a4a2a'), s * 0.42, 1.02, 0);
    b.rotation.z = s * -1.0;
    g.add(b);
  }
  return g;
}

function trenino(): THREE.Group {
  const g = new THREE.Group();
  const binario = mesh(new THREE.TorusGeometry(0.95, 0.03, 4, 40), mat('#6a4a2a'), 0, 0.03, 0);
  binario.rotation.x = Math.PI / 2;
  g.add(binario);
  const giro = new THREE.Group();
  giro.name = 'giro';
  const pezzi: [string, number][] = [['#e23b3b', 0], ['#3a6fd8', -0.55], ['#2e9e4f', -1.05]];
  for (const [c, a] of pezzi) {
    const v = new THREE.Group();
    v.add(mesh(geo.scatola(0.32, 0.18, 0.2), mat(c), 0, 0.15, 0));
    for (const x of [-0.1, 0.1]) for (const z of [-0.11, 0.11]) {
      const ruota = mesh(geo.cil(0.05, 0.05, 0.03, 8), mat('#2a2230'), x, 0.06, z);
      ruota.rotation.x = Math.PI / 2;
      v.add(ruota);
    }
    if (a === 0) {
      v.add(mesh(geo.cil(0.07, 0.07, 0.2, 8), mat('#2a2230'), 0.08, 0.32, 0));
      v.add(mesh(geo.scatola(0.14, 0.16, 0.2), mat('#ffd166'), -0.1, 0.32, 0));
    } else v.add(mesh(geo.scatola(0.26, 0.08, 0.16), mat('#ffd166'), 0, 0.28, 0));
    v.position.set(Math.cos(a) * 0.95, 0, Math.sin(a) * 0.95);
    v.rotation.y = -a;
    giro.add(v);
  }
  g.add(giro);
  return g;
}

function bastoncino(): THREE.Group {
  const g = new THREE.Group();
  const righe = texture(32, (c, l) => {
    c.fillStyle = '#ffffff'; c.fillRect(0, 0, l, l);
    c.fillStyle = '#e23b3b';
    for (let i = -2; i < 6; i++) { c.beginPath(); c.moveTo(0, i * l / 4); c.lineTo(l, i * l / 4 + l / 4); c.lineTo(l, i * l / 4 + l / 4 + l / 8); c.lineTo(0, i * l / 4 + l / 8); c.fill(); }
  }, 3);
  const m = mat('#ffffff', { map: righe, rim: 0.4 });
  g.add(mesh(geo.cil(0.08, 0.08, 1.55, 10), m, 0, 0.78, 0));
  const uncino = mesh(new THREE.TorusGeometry(0.17, 0.08, 8, 12, Math.PI), m, -0.17, 1.55, 0);
  g.add(uncino);
  return g;
}

function stellaDiNatale(): THREE.Group {
  const g = new THREE.Group();
  g.add(mesh(geo.cil(0.16, 0.12, 0.24, 10), mat('#c8643a'), 0, 0.12, 0));
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const f = mesh(geo.cono(0.08, 0.26, 4), mat(i % 2 ? '#2f7a45' : '#d42a3a'), Math.cos(a) * 0.13, 0.3, Math.sin(a) * 0.13);
    f.rotation.set(Math.sin(a) * 1.25, 0, -Math.cos(a) * 1.25);
    f.scale.z = 0.35;
    g.add(f);
  }
  g.add(mesh(geo.palla(0.04, 6), mat('#ffd166'), 0, 0.33, 0));
  return unisciPezzi(g);
}

function mimosa(): THREE.Group {
  const g = new THREE.Group();
  g.add(mesh(geo.cil(0.15, 0.11, 0.24, 10), mat('#3a6fd8'), 0, 0.12, 0));
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const r = mesh(geo.cil(0.012, 0.015, 0.5, 4), mat('#4a7a3a'), Math.cos(a) * 0.06, 0.45, Math.sin(a) * 0.06);
    r.rotation.set(Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35);
    g.add(r);
  }
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4, h = 0.42 + (i % 7) * 0.06, rr = 0.06 + (i % 5) * 0.035;
    g.add(mesh(geo.palla(0.045, 6), mat('#ffd21f', { emissive: '#ffb800', emissiveIntensity: 0.15 }), Math.cos(a) * rr, h, Math.sin(a) * rr));
  }
  return unisciPezzi(g);
}

function zucca(occhi: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const s = mesh(geo.palla(0.2, 12), mat('#ff8a1a', { rim: 0.4 }), Math.cos(a) * 0.08, 0.2, Math.sin(a) * 0.08);
    s.scale.set(0.8, 0.85, 0.8);
    g.add(s);
  }
  g.add(mesh(geo.cil(0.025, 0.035, 0.12, 6), mat('#4a6a2a'), 0, 0.42, 0));
  // la faccia intagliata: si accende la sera
  const tri = new THREE.BufferGeometry();
  tri.setAttribute('position', new THREE.Float32BufferAttribute([-0.05, 0, 0, 0.05, 0, 0, 0, 0.07, 0], 3));
  tri.computeVertexNormals();
  for (const x of [-0.08, 0.08]) { const o = new THREE.Mesh(tri, occhi); o.position.set(x, 0.24, 0.255); g.add(o); }
  const bocca = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.05), occhi);
  bocca.position.set(0, 0.13, 0.25);
  g.add(bocca);
  for (const c of g.children.slice(-3)) c.userData.senzaContorno = true;
  return g;
}

function calza(colore: string): THREE.Group {
  const g = new THREE.Group();
  g.add(mesh(geo.scatola(0.14, 0.26, 0.08), mat(colore), 0, -0.2, 0));
  g.add(mesh(geo.scatola(0.12, 0.09, 0.08), mat(colore), 0.07, -0.31, 0));
  g.add(mesh(geo.scatola(0.17, 0.07, 0.1), mat('#ffffff'), 0, -0.07, 0));
  return g;
}

function cuore(colore: string): THREE.Mesh {
  const s = new THREE.Shape();
  s.moveTo(0, -0.12);
  s.bezierCurveTo(-0.16, -0.02, -0.13, 0.11, -0.06, 0.11);
  s.bezierCurveTo(-0.02, 0.11, 0, 0.07, 0, 0.05);
  s.bezierCurveTo(0, 0.07, 0.02, 0.11, 0.06, 0.11);
  s.bezierCurveTo(0.13, 0.11, 0.16, -0.02, 0, -0.12);
  const m = new THREE.Mesh(new THREE.ShapeGeometry(s, 6), mat(colore, { rim: 0, side: THREE.DoubleSide }));
  m.userData.senzaContorno = true;
  return m;
}

function braciere(): { g: THREE.Group; brace: THREE.Mesh[] } {
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const z = mesh(geo.cil(0.03, 0.03, 0.75, 5), mat('#3a3a40'), Math.cos(a) * 0.3, 0.36, Math.sin(a) * 0.3);
    z.rotation.set(Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3);
    g.add(z);
  }
  g.add(mesh(geo.cil(0.48, 0.3, 0.16, 16), mat('#2a2a30'), 0, 0.75, 0));
  const brace: THREE.Mesh[] = [];
  const mb = mat('#ff7a1a', { emissive: '#ff4a00', emissiveIntensity: 1.2, rim: 0 });
  for (let i = 0; i < 10; i++) {
    const a = i * 2.1, r = 0.1 + (i % 4) * 0.08;
    const b = mesh(geo.palla(0.06, 6), mb, Math.cos(a) * r, 0.82, Math.sin(a) * r);
    brace.push(b);
    g.add(b);
  }
  for (let i = 0; i < 14; i++) {
    const a = i * 1.7, r = 0.08 + (i % 5) * 0.07;
    const c = mesh(geo.palla(0.065, 8), mat('#6b3a1e', { rim: 0.4 }), Math.cos(a) * r, 0.88, Math.sin(a) * r);
    c.scale.y = 0.75;
    g.add(c);
  }
  return { g, brace };
}

/** Una fila di lucine che pende tra due punti: tante palline che brillano la sera. */
function filoDiLuci(a: THREE.Vector3, b: THREE.Vector3, mats: THREE.MeshToonMaterial[]): THREE.Group {
  const g = new THREE.Group();
  const n = Math.max(6, Math.round(a.distanceTo(b) / 0.22));
  const punti: THREE.Vector3[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const p = a.clone().lerp(b, t);
    p.y -= Math.sin(t * Math.PI) * 0.35;
    punti.push(p);
  }
  g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(punti), new THREE.LineBasicMaterial({ color: '#2a4a2a' })));
  for (let i = 1; i < n; i++) {
    const l = mesh(geo.palla(0.045, 6), mats[i % mats.length]);
    l.position.copy(punti[i]);
    l.userData.senzaContorno = true;
    g.add(l);
  }
  return g;
}

interface Scoppio { punti: THREE.Points; vel: Float32Array; vita: number }

export class Addobbi {
  readonly gruppo = new THREE.Group();
  private albero: THREE.Group | null = null;
  private decori = new THREE.Group();
  private luci: { m: THREE.MeshToonMaterial; fase: number; lampeggia: boolean }[] = [];
  private luciPiazza: THREE.MeshToonMaterial[] = [];
  private brillano: THREE.MeshToonMaterial[] = []; // zucche, lanterne, braci: si accendono la sera
  private brace: THREE.Mesh[] = [];
  private pupazzo: THREE.Group | null = null;
  private giro: THREE.Object3D | null = null;
  private bandierine: THREE.Object3D[] = [];
  private fumo: { o: THREE.Sprite; vita: number }[] = [];
  private prossimoFumo = 0;
  private scoppi: Scoppio[] = [];
  private prossimoFuoco = 2;
  private fuochi: boolean;
  private ostacoliFermi: { x: number; z: number; r: number }[] = [];

  constructor(private scene: THREE.Scene, readonly feste: IdFesta[], private dove: DoveAddobbi, albero: AlberoScelto | null) {
    const P = dove.piazza;
    const h = (x: number, z: number) => dove.altezza(x, z);
    const metti = (o: THREE.Object3D, x: number, z: number, verso = 0) => {
      o.position.set(x, h(x, z), z);
      o.rotation.y = verso;
      this.gruppo.add(o);
      return o;
    };
    const ha = (id: IdFesta) => feste.includes(id);
    this.fuochi = ha('capodanno');

    if (ha('natale')) {
      this.albero = abete();
      this.albero.add(this.decori);
      metti(this.albero, P.x, P.z);
      this.ostacoliFermi.push({ x: P.x, z: P.z, r: 1.35 });
      this.impostaAlbero(albero);
      // i bastoncini di zucchero intorno, legati dalle lucine (niente davanti alla telecamera)
      const mats = ['#ff5c5c', '#ffd166', '#6fe08a', '#6fb8ff'].map((c) => materiale({ color: c, emissive: c, emissiveIntensity: 0.3, rim: 0 }));
      this.luciPiazza = mats;
      const cime: (THREE.Vector3 | null)[] = [];
      const n = 7, r = 2.7;
      for (let i = 0; i < n; i++) {
        const a = Math.PI / 2 + Math.PI / n + (i / n) * Math.PI * 2;
        const x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r;
        if (Math.sin(a) > 0.75 || !dove.libero(x, z, 0.2)) { cime.push(null); continue; }
        const b = contorno(bastoncino());
        metti(b, x, z, -a);
        this.ostacoliFermi.push({ x, z, r: 0.14 });
        cime.push(new THREE.Vector3(x, h(x, z) + 1.5, z));
      }
      for (let i = 0; i < n; i++) {
        const a = cime[i], b = cime[(i + 1) % n];
        if (!a || !b) continue;
        this.gruppo.add(filoDiLuci(a, b, mats));
        if (ha('befana')) {
          // le calze della Befana, appese al filo
          const c = contorno(calza(ARCOBALENO[i % ARCOBALENO.length]));
          c.position.copy(a.clone().lerp(b, 0.5)).y -= 0.33;
          c.rotation.y = Math.atan2(b.x - a.x, b.z - a.z) + Math.PI / 2;
          this.gruppo.add(c);
        }
      }
      for (const p of dove.porte) metti(contorno(stellaDiNatale()), p.x, p.z, p.verso);
      // il pupazzo di neve: compare quando la neve si posa
      this.pupazzo = contorno(pupazzoDiNeve());
      const ap = 0.15; // di fianco all'albero, non davanti
      const px = P.x + Math.cos(ap) * 1.9, pz = P.z + Math.sin(ap) * 1.9;
      if (dove.libero(px, pz, 0.45)) {
        metti(this.pupazzo, px, pz, 0.3);
        this.pupazzo.scale.setScalar(0.01);
        this.pupazzo.visible = false;
        this.ostacoliFermi.push({ x: px, z: pz, r: 0.4 });
      } else this.pupazzo = null;
    }
    if (ha('capodanno')) {
      const s = striscione('BUON ANNO!');
      contorno(s);
      metti(s, P.x, P.z - 3.4);
    }

    // festoni in cerchio intorno alla piazza, per le feste che li hanno
    const anello = (colori: string[] | null, appendi?: (a: THREE.Vector3, b: THREE.Vector3, i: number) => void) => {
      const n = 8, r = 3.4;
      const cime: (THREE.Vector3 | null)[] = [];
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + Math.PI / n;
        const x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r;
        if (Math.sin(a) > 0.6 || !dove.libero(x, z, 0.15)) { cime.push(null); continue; } // niente pali davanti alla telecamera
        const palo = new THREE.Group();
        palo.add(mesh(geo.cil(0.05, 0.06, 2.4, 8), mat('#8a5a36'), 0, 1.2, 0));
        palo.add(mesh(geo.palla(0.08, 8), mat(colori?.[i % colori.length] ?? '#ffd166'), 0, 2.44, 0));
        metti(contorno(palo), x, z);
        this.ostacoliFermi.push({ x, z, r: 0.1 });
        cime.push(new THREE.Vector3(x, h(x, z) + 2.3, z));
      }
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + Math.PI / n, b2 = ((i + 1) / n) * Math.PI * 2 + Math.PI / n;
        const A = cime[i], B = cime[(i + 1) % n];
        if (!A || !B || Math.sin((a + b2) / 2) > 0.8) continue;
        if (colori) {
          const f = festone(A, B, i, colori);
          f.traverse((o) => o.userData.bandierina && this.bandierine.push(o));
          this.gruppo.add(f);
        }
        appendi?.(A, B, i);
      }
    };
    const pendente = (A: THREE.Vector3, B: THREE.Vector3, t: number) => { const p = A.clone().lerp(B, t); p.y -= Math.sin(t * Math.PI) * 0.45; return p; };

    if (ha('carnevale')) {
      anello(ARCOBALENO);
      this.gruppo.add(this.coriandoli(dove.prato, 700));
    }
    if (ha('sanvalentino')) {
      anello(null, (A, B, i) => {
        const filo = [0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => pendente(A, B, t));
        this.gruppo.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(filo), new THREE.LineBasicMaterial({ color: '#8a3a4a' })));
        for (let k = 1; k < 5; k++) {
          const c = cuore(['#e8465f', '#ff8fb1', '#ffffff', '#c8202f'][(k + i) % 4]);
          c.position.copy(pendente(A, B, k / 5)).y -= 0.14;
          c.lookAt(c.position.clone().add(new THREE.Vector3(B.z - A.z, 0, A.x - B.x)));
          c.userData.bandierina = k;
          this.bandierine.push(c);
          this.gruppo.add(c);
        }
      });
      const grande = cuore('#e8465f');
      grande.scale.setScalar(5);
      grande.position.set(P.x, h(P.x, P.z) + 1.3, P.z);
      this.gruppo.add(grande);
      this.giro = grande;
    }
    if (ha('donna')) for (const p of dove.porte) metti(contorno(mimosa()), p.x, p.z, p.verso);
    if (ha('pasqua')) {
      // l'uovo di cioccolato in piazza e le uova colorate nascoste nel prato
      const u = new THREE.Group();
      const guscio = mesh(geo.palla(0.55, 20), mat('#6b3a1e', { rim: 0.5 }), 0, 0.7, 0);
      guscio.scale.y = 1.3;
      u.add(guscio);
      const fascia = mesh(new THREE.TorusGeometry(0.555, 0.05, 6, 24), mat('#ff8fb1'), 0, 0.7, 0);
      fascia.rotation.x = Math.PI / 2;
      u.add(fascia);
      for (const s of [-1, 1]) { const f = mesh(geo.palla(0.14, 10), mat('#ff8fb1'), s * 0.14, 1.42, 0); f.scale.set(1.3, 0.7, 0.6); u.add(f); }
      metti(contorno(u), P.x, P.z);
      this.ostacoliFermi.push({ x: P.x, z: P.z, r: 0.6 });
      const uova = new THREE.Group();
      for (const [i, q] of dove.prato.slice(0, 36).entries()) {
        const o = mesh(geo.palla(0.085, 10), mat(ARCOBALENO[i % ARCOBALENO.length], { rim: 0.4 }), q.x, h(q.x, q.z) + 0.09, q.z);
        o.scale.y = 1.3;
        o.rotation.z = ((i % 5) - 2) * 0.25;
        uova.add(o);
      }
      this.gruppo.add(contorno(unisciPezzi(uova)));
    }
    if (ha('repubblica')) anello(['#2e9e4f', '#ffffff', '#e23b3b']);
    if (ha('ferragosto')) {
      anello(null, (A, B, i) => {
        const filo = [0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => pendente(A, B, t));
        this.gruppo.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(filo), new THREE.LineBasicMaterial({ color: '#5a3a24' })));
        for (let k = 1; k < 4; k++) {
          const c = ['#ff9a4a', '#ff5c7a', '#ffd166', '#c39bff'][(k + i) % 4];
          const l = lanternaDiCarta(c);
          const carta = l.getObjectByName('carta') as THREE.Mesh;
          carta.material = materiale({ color: c, emissive: c, emissiveIntensity: 0.25, rim: 0 });
          this.brillano.push(carta.material as THREE.MeshToonMaterial);
          l.position.copy(pendente(A, B, k / 4));
          this.gruppo.add(l);
        }
      });
    }
    if (ha('halloween')) {
      anello(['#ff8a1a', '#2a2230', '#ffb347', '#7b4bb7']);
      const occhi = materiale({ color: '#ffd23f', emissive: '#ffb000', emissiveIntensity: 0.2, rim: 0, side: THREE.DoubleSide });
      this.brillano.push(occhi);
      for (const p of dove.porte) metti(contorno(zucca(occhi)), p.x, p.z, p.verso);
      const grande = contorno(zucca(occhi));
      grande.scale.setScalar(2.4);
      metti(grande, P.x, P.z);
      this.ostacoliFermi.push({ x: P.x, z: P.z, r: 0.6 });
    }
    if (ha('sanmartino')) {
      anello(['#c8643a', '#ffd166', '#8a5a36', '#ff9a4a']);
      const b = braciere();
      metti(contorno(b.g), P.x, P.z);
      this.brace = b.brace;
      this.ostacoliFermi.push({ x: P.x, z: P.z, r: 0.55 });
    }

    this.gruppo.traverse((o) => (o.raycast = () => {}));
    scene.add(this.gruppo);
  }

  /** Le cose ferme degli addobbi: chi cammina ci gira intorno. */
  ostacoli(): { x: number; z: number; r: number }[] {
    return this.ostacoliFermi;
  }

  get piazza(): THREE.Vector3 {
    return this.dove.piazza;
  }

  get haAlbero(): boolean {
    return !!this.albero;
  }

  /** L'albero com'è adesso: spoglio (con gli scatoloni accanto) o con le scelte di Giada, anche a metà. */
  impostaAlbero(sc: AlberoScelto | null) {
    if (!this.albero) return;
    this.albero.remove(this.decori);
    this.decori = new THREE.Group();
    this.luci = [];
    const d = this.decori;
    if (!sc || (!sc.palline && !sc.luci && !sc.puntale && !sc.sotto)) {
      // gli scatoloni degli addobbi, ancora chiusi
      for (const [x, z, c] of [[0.95, 0.5, '#c89a5a'], [1.15, -0.15, '#b8884a']] as [number, number, string][]) {
        const s = mesh(geo.scatola(0.42, 0.3, 0.34), mat(c), x, 0.15, z);
        s.rotation.y = x;
        d.add(s);
      }
      d.add(mesh(geo.palla(0.08, 8), mat('#e23b3b'), 0.95, 0.36, 0.5));
      d.add(mesh(geo.palla(0.08, 8), mat('#ffd166'), 1.05, 0.36, 0.42));
    }
    if (sc?.palline) {
      const colori = PALLINE[sc.palline] ?? PALLINE.tutti;
      const pal = new THREE.Group();
      let k = 0;
      for (const [R, y0, h] of PALCHI) {
        const n = Math.round(R * 9);
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2 + y0 * 1.7;
          const y = y0 + h * (0.12 + (i % 2) * 0.14);
          const r = raggioAbete(y) + 0.03;
          pal.add(mesh(geo.palla(0.075, 10), mat(colori[k++ % colori.length], { rim: 0.8 }), Math.cos(a) * r, y - 0.04, Math.sin(a) * r));
        }
      }
      d.add(unisciPezzi(pal));
    }
    if (sc?.luci) {
      const colori = LUCI[sc.luci] ?? LUCI.calde;
      const mats = colori.map((c, i) => {
        const m = materiale({ color: c, emissive: c, emissiveIntensity: 0.6, rim: 0 });
        this.luci.push({ m, fase: i * 1.7, lampeggia: sc.luci === 'lampeggianti' });
        return m;
      });
      const n = 64;
      for (let i = 0; i < n; i++) {
        const t = i / n;
        const y = 0.55 + t * (CIMA - 0.7);
        const r = raggioAbete(y) + 0.02;
        const a = t * Math.PI * 9;
        const l = mesh(geo.palla(0.04, 6), mats[i % mats.length], Math.cos(a) * r, y, Math.sin(a) * r);
        l.userData.senzaContorno = true;
        d.add(l);
      }
    }
    if (sc?.puntale) {
      const p = puntale(sc.puntale);
      p.position.y = CIMA + 0.15;
      d.add(contorno(p));
    }
    if (sc?.sotto === 'regali') {
      const r: [number, number, number, number, string, string][] = [
        [0.85, 0.55, 0.36, 0.3, '#e23b3b', '#ffd166'], [0.55, 0.95, 0.28, 0.22, '#3a6fd8', '#ffffff'],
        [-0.8, 0.6, 0.4, 0.26, '#2e9e4f', '#e23b3b'], [-0.3, 1.0, 0.3, 0.36, '#c39bff', '#ffd166'], [1.05, -0.1, 0.26, 0.2, '#ffd166', '#e23b3b'],
      ];
      for (const [x, z, l, a, c, n] of r) {
        const g = pacchetto(l, a, c, n);
        g.position.set(x, 0, z);
        g.rotation.y = x * 1.3;
        d.add(contorno(g));
      }
    } else if (sc?.sotto === 'trenino') {
      const t = trenino();
      this.giro = t.getObjectByName('giro')!;
      d.add(contorno(t));
    } else if (sc?.sotto === 'pupazzo') {
      const p = pupazzoDiNeve();
      p.scale.setScalar(0.55);
      p.position.set(0.75, 0, 0.75);
      p.rotation.y = 0.8;
      d.add(contorno(p));
    }
    d.traverse((o) => (o.raycast = () => {}));
    this.albero.add(d);
  }

  /** Coriandoli sparsi per terra: un solo pezzo, colori diversi. */
  private coriandoli(prato: { x: number; z: number }[], n: number): THREE.Mesh {
    const pos: number[] = [], col: number[] = [];
    const c = new THREE.Color();
    let seme = 7;
    const r = () => ((seme = (seme * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < n && prato.length; i++) {
      const q = prato[i % prato.length];
      const x = q.x + (r() - 0.5) * 1.6, z = q.z + (r() - 0.5) * 1.6, y = this.dove.altezza(x, z) + 0.015;
      const a = r() * Math.PI, s = 0.06;
      const dx = Math.cos(a) * s, dz = Math.sin(a) * s;
      pos.push(x - dx, y, z - dz, x + dz, y, z - dx, x + dx, y, z + dz, x - dx, y, z - dz, x + dx, y, z + dz, x - dz, y, z + dx);
      c.set(ARCOBALENO[i % ARCOBALENO.length]);
      for (let k = 0; k < 6; k++) col.push(c.r, c.g, c.b);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, materiale({ color: '#ffffff', vertexColors: true, rim: 0, side: THREE.DoubleSide }));
    m.userData.senzaContorno = true;
    return m;
  }

  private fuocoDArtificio() {
    const n = 110;
    const pos = new Float32Array(n * 3);
    const vel = new Float32Array(n * 3);
    // in fondo al villaggio, dove la telecamera di sempre vede il cielo sopra gli alberi
    const centro = new THREE.Vector3((Math.random() - 0.5) * 12, 4.5 + Math.random() * 2.5, -9 - Math.random() * 5);
    const forza = 2.6 + Math.random() * 1.4;
    for (let i = 0; i < n; i++) {
      pos.set([centro.x, centro.y, centro.z], i * 3);
      const d = new THREE.Vector3().randomDirection().multiplyScalar(forza * (0.85 + Math.random() * 0.3));
      vel.set([d.x, d.y, d.z], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const m = new THREE.PointsMaterial({ color: FUOCHI[Math.floor(Math.random() * FUOCHI.length)], size: 0.55, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, map: puntoLuce(), fog: false });
    const punti = new THREE.Points(g, m);
    punti.frustumCulled = false;
    this.scene.add(punti);
    this.scoppi.push({ punti, vel, vita: 1.8 });
  }

  /** Ogni fotogramma: lucine che brillano (di più la sera), fuochi a Capodanno, il pupazzo quando c'è neve. */
  aggiorna(dt: number, t: number, buio: number, neve: number) {
    for (const l of this.luci) {
      const base = 0.35 + buio * 1.8;
      l.m.emissiveIntensity = l.lampeggia ? base * (Math.sin(t * 3 + l.fase) > 0 ? 1.15 : 0.25) : base * (0.92 + Math.sin(t * 1.3 + l.fase) * 0.08);
    }
    for (const [i, m] of this.luciPiazza.entries()) m.emissiveIntensity = (0.25 + buio * 1.6) * (0.75 + Math.sin(t * 2 + i * 1.6) * 0.25);
    for (const m of this.brillano) m.emissiveIntensity = 0.2 + buio * 1.8;
    for (const [i, b] of this.brace.entries()) (b.material as THREE.MeshToonMaterial).emissiveIntensity = 1 + Math.sin(t * 5 + i) * 0.3;
    for (const [i, b] of this.bandierine.entries()) b.rotation.x = Math.sin(t * 2.4 + i * 0.7) * 0.25;
    if (this.giro) {
      if (this.giro.name === 'giro') this.giro.rotation.y = -t * 0.6; // il trenino
      else { this.giro.rotation.y = Math.sin(t * 0.8) * 0.5; this.giro.position.y = this.dove.altezza(this.dove.piazza.x, this.dove.piazza.z) + 1.3 + Math.sin(t * 1.6) * 0.08; }
    }
    if (this.pupazzo) {
      const c = neve > 0.35;
      if (c) this.pupazzo.visible = true;
      const s = THREE.MathUtils.lerp(this.pupazzo.scale.x, c ? 1 : 0.01, Math.min(1, dt * 0.8));
      this.pupazzo.scale.setScalar(s);
      if (s < 0.02 && !c) this.pupazzo.visible = false;
    }
    // il fumo delle caldarroste
    if (this.brace.length) {
      this.prossimoFumo -= dt;
      if (this.prossimoFumo <= 0) {
        this.prossimoFumo = 0.5;
        const s = spriteTesto('●', '#e8e8f0');
        (s.material as THREE.SpriteMaterial).opacity = 0.5;
        s.scale.setScalar(0.2);
        const P = this.dove.piazza;
        s.position.set(P.x + (Math.random() - 0.5) * 0.3, this.dove.altezza(P.x, P.z) + 1.0, P.z + (Math.random() - 0.5) * 0.3);
        this.scene.add(s);
        this.fumo.push({ o: s, vita: 2.5 });
      }
    }
    this.fumo = this.fumo.filter((f) => {
      f.vita -= dt;
      f.o.position.y += dt * 0.5;
      f.o.scale.setScalar(0.2 + (2.5 - f.vita) * 0.18);
      (f.o.material as THREE.SpriteMaterial).opacity = Math.max(0, f.vita / 2.5) * 0.45;
      if (f.vita > 0) return true;
      this.scene.remove(f.o);
      (f.o.material as THREE.Material).dispose();
      return false;
    });
    // Capodanno: i fuochi d'artificio quando è buio
    if (this.fuochi) {
      this.prossimoFuoco -= dt;
      if (this.prossimoFuoco <= 0 && buio > 0.5) {
        this.fuocoDArtificio();
        if (Math.random() < 0.35) this.fuocoDArtificio();
        this.prossimoFuoco = 0.8 + Math.random() * 1.8;
      }
    }
    this.scoppi = this.scoppi.filter((s) => {
      s.vita -= dt;
      const a = s.punti.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < a.count; i++) {
        s.vel[i * 3 + 1] -= 1.6 * dt;
        for (let k = 0; k < 3; k++) s.vel[i * 3 + k] *= 1 - dt * 0.9;
        a.setXYZ(i, a.getX(i) + s.vel[i * 3] * dt, a.getY(i) + s.vel[i * 3 + 1] * dt, a.getZ(i) + s.vel[i * 3 + 2] * dt);
      }
      a.needsUpdate = true;
      (s.punti.material as THREE.PointsMaterial).opacity = Math.min(1, s.vita / 0.8);
      if (s.vita > 0) return true;
      this.scene.remove(s.punti);
      s.punti.geometry.dispose();
      (s.punti.material as THREE.Material).dispose();
      return false;
    });
  }

  distruggi() {
    this.scene.remove(this.gruppo);
    for (const s of this.scoppi) this.scene.remove(s.punti);
    for (const f of this.fumo) this.scene.remove(f.o);
    this.scoppi = [];
    this.fumo = [];
  }
}

// ---------- i cappelli delle feste, per gli animali ----------

/** Il berretto di Natale, il cappello da strega o il cappellino di Carnevale (come quello del compleanno). */
export function cappelloDiFesta(tipo: Exclude<Cappello, null>, k: number): THREE.Group {
  const g = new THREE.Group();
  if (tipo === 'natale') {
    const cono = mesh(geo.cono(0.15, 0.36, 12), mat('#d42a3a', { rim: 0.3 }), 0.03, 0.2, 0);
    cono.rotation.z = -0.35;
    g.add(cono);
    const bordo = mesh(new THREE.TorusGeometry(0.14, 0.045, 6, 16), mat('#ffffff'), 0, 0.03, 0);
    bordo.rotation.x = Math.PI / 2;
    g.add(bordo);
    g.add(mesh(geo.palla(0.06, 8), mat('#ffffff'), 0.13, 0.33, 0));
  } else if (tipo === 'halloween') {
    g.add(mesh(geo.cil(0.24, 0.24, 0.025, 16), mat('#2a2230'), 0, 0.01, 0));
    const cono = mesh(geo.cono(0.13, 0.4, 12), mat('#2a2230', { rim: 0.4 }), 0, 0.22, 0);
    cono.rotation.z = 0.2;
    g.add(cono);
    g.add(mesh(geo.cil(0.135, 0.135, 0.05, 12), mat('#7b4bb7'), 0, 0.05, 0));
  } else {
    const c1 = ARCOBALENO[k % ARCOBALENO.length], c2 = ARCOBALENO[(k + 3) % ARCOBALENO.length];
    // il cappello da giullare: due punte con i sonagli
    for (const s of [-1, 1]) {
      const p = mesh(geo.cono(0.08, 0.3, 8), mat(s < 0 ? c1 : c2, { rim: 0.3 }), s * 0.09, 0.14, 0);
      p.rotation.z = s * -0.7;
      g.add(p);
      g.add(mesh(geo.palla(0.045, 8), mat('#ffd166'), s * 0.21, 0.24, 0));
    }
    g.add(mesh(geo.cil(0.14, 0.14, 0.06, 12), mat(c2), 0, 0.03, 0));
  }
  g.name = 'cappellinoFesta';
  contorno(g);
  return g;
}
