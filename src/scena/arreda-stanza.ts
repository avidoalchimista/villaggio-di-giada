// I mobili di una stanza che Giada può spostare e dipingere (vedi lib/interni.ts).
// Ogni mobile è un "pezzo": un gruppo con il suo posto di partenza, l'ingombro, i punti dove si mettono gli
// animali per usarlo (si spostano con lui) e le parti che si possono dipingere.
import * as THREE from 'three';
import { coloriDi, type ColoriMobile, type InternoArredato, type PostoMobile } from '../lib/interni';
import { DI } from './nuovo/cantiere';

export type Ancora = [x: number, z: number, verso: number];
/**
 * mobile: per terra, ovunque · terra: piatto, ci si passa sopra (il tappeto) · parete: appoggiato al muro (cucina, banco)
 * muro: appeso (quadri, mensole) · fisso: non si sposta, si dipinge soltanto (la finestra)
 */
export type TipoPezzo = 'mobile' | 'terra' | 'parete' | 'muro' | 'fisso';
export interface Opzioni { tipo?: TipoPezzo; stoffa?: boolean; mattoni?: boolean; 
  /** suo: gli attrezzi, che non cambiano colore col tema · nudo: non si dipinge */
  suo?: boolean; scatole?: Scatola[]; lato?: boolean; nudo?: boolean }
/** Un ingombro: centro e mezze misure rispetto al pezzo, girato di `a`, alto da y0 a y1. */
export interface Scatola { x: number; z: number; hx: number; hz: number; a: number; y0: number; y1: number }

export interface Pezzo {
  chiave: string; nome: string; tipo: TipoPezzo; g: THREE.Group;
  base: { x: number; y: number; z: number };
  lato: boolean; // (muro) di partenza sta sulla parete di sinistra
  scatole: Scatola[];
  ancore: [string, Ancora][];
  suo: boolean; // gli attrezzi del mestiere: non cambiano colore col tema
  parti: { legno?: string; stoffa?: string }; // nome della parte, se c'è
  dipinto: string;
}
export interface PezzoScelto { chiave: string; nome: string; gira: boolean; sposta: boolean; parti: { legno?: string; stoffa?: string }; spostato: boolean }

const TIPI = { legno: [DI.legno, DI.assi] as number[], stoffa: [DI.stoffa, DI.quadri] as number[], mattoni: [DI.mattoni] as number[] };
/** Un punto girato di `r` attorno all'origine, come fa three.js con rotation.y. */
export const giraX = (x: number, z: number, r: number) => x * Math.cos(r) + z * Math.sin(r);
export const giraZ = (x: number, z: number, r: number) => -x * Math.sin(r) + z * Math.cos(r);

/** Due rettangoli girati si toccano? (separazione sugli assi) */
function siToccano(a: Scatola, b: Scatola, aria: number): boolean {
  if (a.y1 - 0.02 <= b.y0 || b.y1 - 0.02 <= a.y0) return false;
  const dx = b.x - a.x, dz = b.z - a.z;
  for (const ang of [a.a, a.a + Math.PI / 2, b.a, b.a + Math.PI / 2]) {
    const ux = Math.cos(ang), uz = -Math.sin(ang);
    const largo = (s: Scatola) => Math.abs(s.hx * Math.cos(s.a - ang)) + Math.abs(s.hz * Math.sin(s.a - ang));
    if (Math.abs(dx * ux + dz * uz) >= largo(a) + largo(b) - aria) return false;
  }
  return true;
}

export class Arredatore {
  readonly pezzi = new Map<string, Pezzo>();
  private dati: InternoArredato = {};
  private evidenza = new THREE.Group();
  private evidenziato: Pezzo | null = null;
  private matSi = new THREE.MeshBasicMaterial({ color: '#7be08a', transparent: true, opacity: 0.62, depthWrite: false, toneMapped: false });
  private matNo = new THREE.MeshBasicMaterial({ color: '#ff5a4a', transparent: true, opacity: 0.65, depthWrite: false, toneMapped: false });

  constructor(private scena: THREE.Scene, private ancore: Map<string, Ancora>, private LX: number, private LZ: number, private ALTO: number) {
    this.evidenza.name = 'evidenza';
    scena.add(this.evidenza);
  }

  /** Quello che `fai` mette nella stanza diventa un pezzo (o si aggiunge a quello che c'è già con la stessa chiave). */
  pezzo(chiave: string, nome: string, fai: () => void, o: Opzioni = {}) {
    const prima = new Set(this.scena.children), primaAncore = new Map(this.ancore);
    fai();
    const nuovi = this.scena.children.filter((c) => !prima.has(c));
    if (!nuovi.length) return;
    let p = this.pezzi.get(chiave);
    const tipo = o.tipo ?? 'mobile';
    if (!p) {
      const q = nuovi[0].position, g = new THREE.Group(), lato = !!o.lato;
      const base = tipo === 'muro' ? (lato ? { x: -this.LX, y: q.y, z: q.z } : { x: q.x, y: q.y, z: -this.LZ }) : { x: q.x, y: 0, z: q.z };
      g.position.set(base.x, base.y, base.z);
      g.userData.pezzo = chiave;
      this.scena.add(g);
      p = { chiave, nome, tipo, g, base, lato, scatole: [], ancore: [], suo: !!o.suo, parti: {}, dipinto: '' };
      this.pezzi.set(chiave, p);
    }
    for (const n of nuovi) {
      n.position.sub(p.g.position);
      p.g.add(n);
      if (!o.scatole && !(n as THREE.Sprite).isSprite) { const s = this.ingombro(n); if (s) p.scatole.push(s); }
    }
    if (o.scatole) p.scatole.push(...o.scatole);
    for (const [k, v] of this.ancore) if (primaAncore.get(k) !== v) p.ancore.push([k, v]);
    // quali parti si possono dipingere
    p.g.traverse((c) => {
      const gr = (c as THREE.Mesh).isMesh ? (c as THREE.Mesh).geometry.attributes.aGrana : undefined;
      if (!gr || o.nudo) return;
      for (let i = 0; i < gr.count; i += 7) {
        const d = gr.getW(i);
        if (!o.mattoni && TIPI.legno.includes(d)) p!.parti.legno = 'Legno';
        if (o.mattoni && TIPI.mattoni.includes(d)) p!.parti.legno = 'Mattoni';
        if (o.stoffa && TIPI.stoffa.includes(d)) p!.parti.stoffa = 'Stoffa';
      }
    });
  }

  /** L'ingombro di un oggetto già dentro il suo pezzo (misurato dritto, poi girato). */
  private ingombro(o: THREE.Object3D): Scatola | null {
    const dritto = Math.abs(o.rotation.x) < 0.01 && Math.abs(o.rotation.z) < 0.01, a = dritto ? o.rotation.y : 0;
    const genitore = o.parent!;
    genitore.remove(o);
    const pos = o.position.clone();
    o.position.set(0, 0, 0);
    if (dritto) o.rotation.y = 0;
    o.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(o);
    o.position.copy(pos);
    if (dritto) o.rotation.y = a;
    genitore.add(o);
    if (b.isEmpty()) return null;
    const cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2;
    return { x: pos.x + giraX(cx, cz, a), z: pos.z + giraZ(cx, cz, a), hx: (b.max.x - b.min.x) / 2, hz: (b.max.z - b.min.z) / 2, a, y0: pos.y + b.min.y, y1: pos.y + b.max.y };
  }

  // ---------- posti ----------

  private posto(p: Pezzo): PostoMobile { return { x: p.g.position.x, z: p.g.position.z, r: p.g.rotation.y, y: p.g.position.y }; }
  private metti(p: Pezzo, q: PostoMobile) { p.g.position.set(q.x, p.tipo === 'muro' ? q.y ?? p.base.y : p.base.y, q.z); p.g.rotation.y = q.r; }
  /** Gli ingombri nella stanza, con il pezzo in `q`. */
  private nelMondo(p: Pezzo, q: PostoMobile = this.posto(p)): Scatola[] {
    const y = p.tipo === 'muro' ? q.y ?? p.base.y : p.base.y;
    return p.scatole.map((s) => ({ x: q.x + giraX(s.x, s.z, q.r), z: q.z + giraZ(s.x, s.z, q.r), hx: s.hx, hz: s.hz, a: s.a + q.r, y0: s.y0 + y, y1: s.y1 + y }));
  }
  /** Lo riporta dentro la stanza, se sporge. */
  private dentro(p: Pezzo, q: PostoMobile): PostoMobile {
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const s of this.nelMondo(p, q)) {
      const lx = Math.abs(s.hx * Math.cos(s.a)) + Math.abs(s.hz * Math.sin(s.a)), lz = Math.abs(s.hx * Math.sin(s.a)) + Math.abs(s.hz * Math.cos(s.a));
      x0 = Math.min(x0, s.x - lx); x1 = Math.max(x1, s.x + lx); z0 = Math.min(z0, s.z - lz); z1 = Math.max(z1, s.z + lz); y0 = Math.min(y0, s.y0); y1 = Math.max(y1, s.y1);
    }
    const r = { ...q }, m = 0.05, suLato = p.tipo === 'muro' && this.suLato(p, q), suFondo = p.tipo === 'muro' && !suLato;
    if (!suLato) { if (x0 < -this.LX + m) r.x += -this.LX + m - x0; else if (x1 > this.LX) r.x += this.LX - x1; }
    if (!suFondo) { if (z0 < -this.LZ + m) r.z += -this.LZ + m - z0; else if (z1 > this.LZ) r.z += this.LZ - z1; }
    if (p.tipo === 'muro') { const basso = 1.1, alto = this.ALTO - 0.12, y = q.y ?? p.base.y; if (y0 < basso) r.y = y + basso - y0; else if (y1 > alto) r.y = y + alto - y1; }
    return r;
  }
  private suLato(p: Pezzo, q: PostoMobile) { return p.lato === Math.abs(q.r) < 0.1; }

  /** Va bene lì? '' = sì, altrimenti il perché. */
  private problema(p: Pezzo, q: PostoMobile): string {
    if (p.tipo === 'terra' || p.tipo === 'fisso') return '';
    const mie = this.nelMondo(p, q);
    for (const o of this.pezzi.values()) {
      if (o === p || o.tipo === 'terra' || !o.g.visible) continue;
      const loro = this.nelMondo(o);
      if (mie.some((a) => loro.some((b) => siToccano(a, b, 0.05)))) return `Lì c'è già ${o.nome.charAt(0).toLowerCase() + o.nome.slice(1)}.`;
      if (p.tipo === 'muro' || o.tipo === 'fisso') continue;
      // davanti alle cose che si usano resta il posto per un animale
      for (const [, a] of o.ancore) if (this.fuori(o, a) && mie.some((s) => s.y0 < 1 && this.copre(s, ...this.sposta(o, a, this.posto(o)), 0.2))) return `Così non si arriva più davanti a ${o.nome.charAt(0).toLowerCase() + o.nome.slice(1)}.`;
      for (const [, a] of p.ancore) if (this.fuori(p, a) && loro.some((s) => s.y0 < 1 && this.copre(s, ...this.sposta(p, a, q), 0.2))) return 'Serve un po\' di posto davanti, per poterlo usare.';
    }
    for (const [, a] of p.ancore) if (this.fuori(p, a)) { const [x, z] = this.sposta(p, a, q); if (x < -this.LX + 0.35 || x > this.LX - 0.25 || z < -this.LZ + 0.35 || z > this.LZ - 0.1) return 'Così è girato contro il muro: serve un po\' di posto davanti.'; }
    return '';
  }
  /** Il punto dove sta l'animale è accanto al mobile (non seduto sopra). */
  private fuori(p: Pezzo, a: Ancora) { return !this.nelMondo(p, { x: p.base.x, z: p.base.z, r: 0, y: p.base.y }).some((s) => this.copre(s, a[0], a[1], a[2], 0)) && p.tipo !== 'terra'; }
  private copre(s: Scatola, x: number, z: number, _v: number, m: number) { const dx = x - s.x, dz = z - s.z; return Math.abs(giraX(dx, dz, -s.a)) < s.hx + m && Math.abs(giraZ(dx, dz, -s.a)) < s.hz + m; }
  private sposta(p: Pezzo, a: Ancora, q: PostoMobile): Ancora {
    const dx = a[0] - p.base.x, dz = a[1] - p.base.z;
    return [q.x + giraX(dx, dz, q.r), q.z + giraZ(dx, dz, q.r), a[2] + q.r];
  }

  /** Il posto libero più vicino a `q` (lo stesso, se va già bene). */
  private vicinoLibero(p: Pezzo, q: PostoMobile, giri = [0]): PostoMobile | null {
    for (let d = 0; d <= 4.5; d += 0.15) {
      const n = d ? Math.max(6, Math.round(d * 14)) : 1;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2, u = Math.cos(a) * d, v = Math.sin(a) * d;
        for (const g of giri) {
          const t = p.tipo === 'muro' ? (this.suLato(p, q) ? { ...q, z: q.z + u, y: (q.y ?? p.base.y) + v } : { ...q, x: q.x + u, y: (q.y ?? p.base.y) + v })
            : p.tipo === 'parete' ? this.allaParete(p, q.x + u, q.z + v, q) : { ...q, x: q.x + u, z: q.z + v, r: q.r + g };
          const s = this.dentro(p, t);
          if (!this.problema(p, s)) return s;
        }
      }
    }
    return null;
  }
  /** Le cose appoggiate al muro scorrono lungo la parete più vicina e si girano da sole. */
  private allaParete(p: Pezzo, x: number, z: number, ora: PostoMobile): PostoMobile {
    const distanza = p.base.x + this.LX, inFondo = Math.abs(ora.r) > 0.1;
    const dl = x + this.LX - (inFondo ? 0 : 0.35), df = z + this.LZ - (inFondo ? 0.35 : 0);
    return this.dentro(p, df < dl ? { x, z: -this.LZ + distanza, r: -Math.PI / 2 } : { x: -this.LX + distanza, z, r: 0 });
  }

  // ---------- tutto insieme ----------

  /** Mette ogni cosa dove l'ha voluta Giada e del colore che ha scelto lei. */
  applica(d: InternoArredato) {
    this.dati = d;
    const suoi = d.mobili ?? {};
    for (const p of this.pezzi.values()) { p.g.visible = true; this.metti(p, suoi[p.chiave] ?? { x: p.base.x, z: p.base.z, r: 0, y: p.base.y }); }
    // le cose nuove (un quadretto arrivato con la casa più bella, l'albero di Natale) non finiscono addosso a quelle spostate
    const spostati = [...this.pezzi.values()].filter((p) => suoi[p.chiave]);
    for (const p of this.pezzi.values()) {
      if (suoi[p.chiave] || p.tipo === 'terra' || p.tipo === 'fisso') continue;
      const arriva = p.chiave.startsWith('festa:');
      if (!arriva && !spostati.some((o) => o.tipo !== 'terra' && this.nelMondo(o).some((a) => this.nelMondo(p).some((b) => siToccano(a, b, 0.05))))) continue;
      const q = this.vicinoLibero(p, this.posto(p), p.tipo === 'mobile' ? [0, Math.PI / 4, -Math.PI / 4] : [0]);
      if (q) this.metti(p, q); else if (arriva) p.g.visible = false; // proprio non c'è posto
    }
    for (const p of this.pezzi.values()) {
      for (const [k, a] of p.ancore) this.ancore.set(k, this.sposta(p, a, this.posto(p)));
      this.dipingi(p, coloriDi(p.suo ? { colori: d.colori } : d, p.chiave));
    }
    this.evidenzia(this.evidenziato);
  }

  private dipingi(p: Pezzo, c: ColoriMobile) {
    const chiave = `${p.parti.legno ? c.legno ?? '' : ''}|${p.parti.stoffa ? c.stoffa ?? '' : ''}`;
    if (chiave === p.dipinto || (chiave === '|' && !p.dipinto)) return;
    p.dipinto = chiave;
    const parti: [number[], string | undefined][] = [[p.parti.legno === 'Mattoni' ? TIPI.mattoni : TIPI.legno, p.parti.legno && c.legno], [TIPI.stoffa, p.parti.stoffa && c.stoffa]];
    p.g.traverse((o) => {
      const m = o as THREE.Mesh, gr = m.isMesh ? m.geometry.attributes.aGrana : undefined;
      if (!gr) return;
      // (la forma può essere condivisa con altre case: si cambia solo la copia di questa)
      if (!m.userData.coloriPrima) { m.geometry = m.geometry.clone(); m.userData.coloriPrima = (m.geometry.attributes.color.array as Float32Array).slice(); }
      const prima = m.userData.coloriPrima as Float32Array, co = m.geometry.attributes.color as THREE.BufferAttribute, a = co.array as Float32Array, g2 = m.geometry.attributes.aGrana;
      a.set(prima);
      for (const [tipi, colore] of parti) {
        if (!colore) continue;
        const nuovo = new THREE.Color(colore), luce = (i: number) => prima[i * 3] * 0.3 + prima[i * 3 + 1] * 0.6 + prima[i * 3 + 2] * 0.1;
        let somma = 0, n = 0;
        for (let i = 0; i < co.count; i++) if (tipi.includes(g2.getW(i))) { somma += luce(i); n++; }
        const media = n ? somma / n : 1;
        // le parti più chiare restano più chiare, quelle scure più scure
        for (let i = 0; i < co.count; i++) if (tipi.includes(g2.getW(i))) { const k = THREE.MathUtils.clamp(luce(i) / media, 0.6, 1.5); a[i * 3] = nuovo.r * k; a[i * 3 + 1] = nuovo.g * k; a[i * 3 + 2] = nuovo.b * k; }
      }
      co.needsUpdate = true;
    });
  }

  // ---------- scegliere e trascinare ----------

  /** Il pezzo sotto il dito. */
  sotto(ray: THREE.Raycaster): { p: Pezzo; punto: THREE.Vector3 } | null {
    const hit = ray.intersectObjects([...this.pezzi.values()].filter((p) => p.g.visible).map((p) => p.g), true)[0];
    let o: THREE.Object3D | null = hit?.object ?? null;
    while (o && !o.userData.pezzo) o = o.parent;
    return o ? { p: this.pezzi.get(o.userData.pezzo as string)!, punto: hit!.point } : null;
  }
  scheda(chiave: string | null): PezzoScelto | null {
    const p = chiave ? this.pezzi.get(chiave) : null;
    return p ? { chiave: p.chiave, nome: p.nome, gira: p.tipo === 'mobile', sposta: p.tipo !== 'fisso', parti: { ...p.parti }, spostato: !!this.dati.mobili?.[p.chiave] } : null;
  }
  evidenzia(p: Pezzo | null, no = false) {
    this.evidenziato = p;
    for (const c of [...this.evidenza.children]) { (c as THREE.Mesh).geometry.dispose(); this.evidenza.remove(c); }
    if (!p) return;
    for (const s of this.nelMondo(p)) {
      const appeso = p.tipo === 'muro' || p.tipo === 'fisso';
      if (!appeso && s.y0 > 0.6) continue;
      const m = new THREE.Mesh(new THREE.BoxGeometry(s.hx * 2 + 0.14, appeso ? s.y1 - s.y0 + 0.14 : 0.012, s.hz * 2 + (appeso ? 0.03 : 0.14)), no ? this.matNo : this.matSi);
      m.position.set(s.x, appeso ? (s.y0 + s.y1) / 2 : 0.045, s.z); m.rotation.y = s.a; m.renderOrder = 5; m.userData.ombraFatta = true;
      this.evidenza.add(m);
    }
  }

  private presa: { p: Pezzo; prima: PostoMobile; buono: PostoMobile; dx: number; dy: number; dz: number; perche: string } | null = null;
  prendi(p: Pezzo, punto: THREE.Vector3, ray: THREE.Raycaster) {
    if (p.tipo === 'fisso') return false;
    const q = this.posto(p), t = this.punta(p, ray) ?? punto;
    this.presa = { p, prima: q, buono: q, dx: q.x - t.x, dy: (q.y ?? 0) - t.y, dz: q.z - t.z, perche: '' };
    return true;
  }
  /** Dove punta il dito: sul pavimento, o sulla parete per le cose appese. */
  private punta(p: Pezzo, ray: THREE.Raycaster): THREE.Vector3 | null {
    const v = new THREE.Vector3();
    if (p.tipo !== 'muro') return ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), v);
    const f = ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 0, 1), this.LZ), v);
    if (f && f.x > -this.LX) return f;
    return ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(1, 0, 0), this.LX), new THREE.Vector3());
  }
  trascina(ray: THREE.Raycaster) {
    const s = this.presa;
    const t = s && this.punta(s.p, ray);
    if (!s || !t) return;
    let q: PostoMobile;
    if (s.p.tipo === 'muro') {
      const lato = t.x <= -this.LX + 0.001, eraLato = this.suLato(s.p, s.prima), y = t.y + s.dy;
      q = lato ? { x: -this.LX, z: t.z + (eraLato ? s.dz : 0), y, r: s.p.lato ? 0 : Math.PI / 2 } : { x: t.x + (eraLato ? 0 : s.dx), z: -this.LZ, y, r: s.p.lato ? -Math.PI / 2 : 0 };
    } else if (s.p.tipo === 'parete') q = this.allaParete(s.p, t.x + s.dx, t.z + s.dz, this.posto(s.p));
    else q = { x: t.x + s.dx, z: t.z + s.dz, r: s.prima.r };
    q = this.dentro(s.p, q);
    s.perche = this.problema(s.p, q);
    if (!s.perche) s.buono = q;
    this.metti(s.p, q);
    this.evidenzia(s.p, !!s.perche);
  }
  /** Lasciato: resta lì, o torna all'ultimo punto dove andava bene. */
  lascia(): { dati: InternoArredato | null; perche: string } {
    const s = this.presa;
    this.presa = null;
    if (!s) return { dati: null, perche: '' };
    this.metti(s.p, s.buono);
    this.evidenzia(s.p);
    return { dati: s.buono === s.prima ? null : this.segna(s.p, s.buono), perche: s.perche };
  }
  private segna(p: Pezzo, q: PostoMobile): InternoArredato {
    const c = (n: number) => Math.round(n * 100) / 100;
    return { ...this.dati, mobili: { ...this.dati.mobili, [p.chiave]: { x: c(q.x), z: c(q.z), r: Math.round(q.r * 1000) / 1000, ...(p.tipo === 'muro' ? { y: c(q.y ?? p.base.y) } : {}) } } };
  }

  /** Un ottavo di giro (se lì non ci sta girato, si scosta un poco). */
  gira(chiave: string): InternoArredato | null {
    const p = this.pezzi.get(chiave);
    if (!p || p.tipo !== 'mobile') return null;
    const ora = this.posto(p);
    for (let i = 1; i < 8; i++) {
      const r = ora.r + (i * Math.PI) / 4, q = this.vicinoLibero(p, { ...ora, r: Math.atan2(Math.sin(r), Math.cos(r)) });
      if (q && Math.hypot(q.x - ora.x, q.z - ora.z) < 0.8) return this.segna(p, q);
    }
    return null;
  }
  /** Torna dove l'aveva messo il padrone di casa (o lì vicino, se il posto è occupato). */
  alSuoPosto(chiave: string): InternoArredato | null {
    const p = this.pezzi.get(chiave);
    if (!p || !this.dati.mobili?.[chiave]) return null;
    const base = { x: p.base.x, z: p.base.z, r: 0, y: p.base.y }, mobili = { ...this.dati.mobili };
    delete mobili[chiave];
    if (Object.keys(mobili).length && this.problema(p, base)) { const q = this.vicinoLibero(p, base); return q ? this.segna(p, q) : null; }
    return { ...this.dati, mobili };
  }
}
