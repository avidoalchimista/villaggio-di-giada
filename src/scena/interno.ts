// Dentro casa: una stanza "da casa delle bambole" (due pareti, il resto aperto verso di noi)
// dove si vede la famiglia che ci abita fare le sue cose, secondo l'ora e il carattere di ognuno.
// Due tipi di casa: la casa di chi ha un mestiere (con il banco da lavoro) e la tana sotto il grande
// albero, dove vivono insieme i piccoli che una casa loro non ce l'hanno ancora.
import * as THREE from 'three';
import { carattereDi, cosaFaInCasa, type Arredo, type AttivitaCasa, type Momento, type Posto } from '../lib/carattere';
import { hash } from '../lib/caso';
import type { Animale } from '../lib/tipi';
import { aggiornaMestiere, ampiezzaPasso, creaAnimale, espressione, geo as geoVillaggio, mat, posa, rifinisci, seduta, SIMBOLI_MESTIERE, type ModelloAnimale } from './modelli';
import { contorno, CURVA, macchie, ombra, spriteTesto, texture } from './ps1';
import { conOmbra, disegnaA, ombreATutti, preparaDisegno } from './nuovo/luce-stanza';
import { arrediDi, banchiScuola, HA_CUCINA, poltrona, scaffaleBottega, stufetta } from './nuovo/bottega-dentro';
import { nomeAnimale } from '../lib/gioco';
import { MESTIERI } from '../lib/mestieri';
import { creaAttrezzo } from './botteghe';
import { arredoVero, bancoVero, cassaVera, corniceVera, cucinaVera, finestraVera, lettinoVero, lettoVero, palloneVero, stanzaVera, tappetoVero, tavoloVero, vasettoFiorito } from './nuovo/mobili';
import { NUOVO } from './nuovo/stile';
import type { Torta, Vaso } from '../lib/minigiochi';
import { stanzaDipinta, type InternoArredato, type Motivo, type StanzaDipinta } from '../lib/interni';
import { Arredatore, giraX, giraZ, type Opzioni, type PezzoScelto } from './arreda-stanza';
import { appesi, PER_LA_FESTA, PER_TERRA, type FestaInCasa } from './nuovo/addobbi-dentro';
import { geometriaVaso } from './minigiochi/tornio';
import { creaDecoro } from './minigiochi/torta';

const geo = {
  // (stesse forme del villaggio: nell'aspetto nuovo gli spigoli sono smussati)
  palla: (r: number, s = 16) => new THREE.SphereGeometry(r, s, Math.round(s * 0.75)),
  cono: (r: number, h: number, s = 12) => new THREE.ConeGeometry(r, h, s),
  cil: (r1: number, r2: number, h: number, s = 14) => new THREE.CylinderGeometry(r1, r2, h, s),
  scatola: geoVillaggio.scatola,
  toro: (r: number, t: number) => new THREE.TorusGeometry(r, t, 8, 20),
};
function mesh(g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  return o;
}

// misure della stanza
const LX = 3.6; // metà larghezza
const LZ = 2.6; // metà profondità
const ALTO = 3.3;

type Tipo = 'casa' | 'tana';

/** Tiene un punto dentro la stanza, lontano dai due muri quanto basta perché un animale non ci entri. */
function dentroStanza(p: THREE.Vector3): THREE.Vector3 {
  p.x = THREE.MathUtils.clamp(p.x, -LX + 0.6, LX - 0.45);
  p.z = THREE.MathUtils.clamp(p.z, -LZ + 0.55, LZ - 0.35);
  return p;
}

/** Libera la memoria del telefono da pezzi che non servono più (i materiali sono condivisi e restano). */
function butta(o: THREE.Object3D) { o.traverse((c) => (c as THREE.Mesh).geometry?.dispose()); }

const NOMI_ARREDO: Record<Arredo, string> = {
  telescopio: 'Il telescopio', grammofono: 'Il grammofono', scaffale: 'Lo scaffale dei barattoli', cuscinone: 'Il cuscinone', attrezzi: 'Gli attrezzi da ginnastica',
  dondolo: 'La sedia a dondolo', vetrina: 'La vetrina', piante: 'Le piante',
};
const NOMI_ATTREZZI: Record<string, string> = {
  incudine: "L'incudine", ferri: 'I ferri', tanica: 'La tanica', gomme: 'Le gomme', idrante: "L'idrante", secchio: 'Il secchio', ceppo: 'Il ceppo', legna: 'La legna', lanterna: 'La lanterna', zaino: 'Lo zaino',
  mappamondo: 'Il mappamondo', botte: 'La botte', sacchi: 'I sacchi', torta: 'La torta', 'carretto-gelati': 'Il carretto dei gelati', erbe: 'Le erbe', panca: 'La panca', 'buca-lettere': 'La buca delle lettere',
  pacchi: 'I pacchi', sedia: 'La sedia', 'cavalletto-sega': 'Il cavalletto', libri: 'I libri',
  annaffiatoio: "L'annaffiatoio", bandiera: 'La bandiera', barattoli: 'I barattoli', bidoni: 'I bidoni', cassa: 'La cassa', 'cassette-frutta': 'Le cassette di frutta', cavalletto: 'Il cavalletto', contrabbasso: 'Il contrabbasso',
  formaggi: 'I formaggi', ingranaggi: 'Gli ingranaggi', manichino: 'Il manichino', mattoni: 'I mattoni', orologio: "L'orologio", rete: 'La rete', rocchetti: 'I rocchetti', scarpe: 'Le scarpe', scope: 'Le scope',
  sgabello: 'Lo sgabello', stivalone: 'Lo stivalone', tamburo: 'Il tamburo', tele: 'Le tele', telescopio: 'Il telescopio', treppiede: 'Il treppiede', vasetti: 'I vasetti', vasi: 'I vasi', 'vasi-fiori': 'I vasi di fiori', zucche: 'Le zucche',
};
/** Le decorazioni che si possono spostare: a che pezzo appartengono, come si chiamano. */
const DECORI: Record<string, [chiave: string, nome: string, o?: Opzioni]> = {
  poesie: ['poesie', 'Le poesie', { tipo: 'muro' }], orologio: ['orologio', "L'orologio", { tipo: 'muro' }], coppe: ['coppe', 'Le coppe', { tipo: 'muro' }], mappa: ['mappa', 'La mappa', { tipo: 'muro' }],
  biscotti: ['tavolo', 'Il tavolo'], piume: ['tavolo', 'Il tavolo'], vasetti: ['finestra', 'La finestra', { tipo: 'fisso' }],
  coperte: ['coperte', 'Le coperte'], palla: ['palla', 'La palla'], regali: ['regali', 'I regali'], libri: ['libri', 'I libri'],
};

interface Ospite {
  dati: Animale;
  m: ModelloAnimale;
  att: AttivitaCasa;
  meta: THREE.Vector3;
  guarda: number; // verso dove si gira una volta arrivato
  tappa: THREE.Vector3 | null; // passa dal centro della stanza, così non attraversa i mobili
  passo: number;
  eretto: number;
  fumetto: number;
  z: THREE.Sprite[];
  salto: number;
  turno: number;
  ammicca: number;
  chiave: string; // il punto della stanza dove sta andando
  sedile: number; // se si siede: quanto è alto il posto (0 = per terra)
  inPiedi: boolean; // a tavola senza sedia: mangia in piedi
  giro: { b: Mobile; s: number } | null; // il mobile che sta aggirando, e da che parte
}

/** Un mobile visto dall'alto (con un po' di margine): chi cammina ci gira intorno. */
interface Mobile { x0: number; x1: number; z0: number; z1: number }

export interface StatoOspite {
  id: string;
  testo: string;
}

/** Dove sta ogni posto della stanza: [x, z, verso cui guardare]. */
type Ancora = [number, number, number];

export class Interno {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(42, 1, 0.1, 60);
  private luceLampada = new THREE.PointLight('#ffc977', 0, 9, 1.4);
  private sole = new THREE.DirectionalLight('#fff1d6', 1.2);
  private ambiente = new THREE.HemisphereLight('#fff4e0', '#8a6a4a', 1.2);
  private paralume!: THREE.Mesh;
  private vetro!: THREE.Mesh;
  private ospiti: Ospite[] = [];
  private ancore = new Map<string, Ancora>(); // posto (+ id per quelli personali) → dove
  private effimeri: { o: THREE.Object3D; vita: number; vel: THREE.Vector3 }[] = [];
  private orologio = new THREE.Clock();
  private raf = 0;
  private angolo = 0;
  private angoloVoluto = 0;
  private alza = 0;
  private trascina: { x: number; y: number; id: number; mosso: number; pezzo?: NonNullable<ReturnType<Arredatore['sotto']>>; preso?: boolean } | null = null;
  private resizeObs: ResizeObserver;
  private momentoAttuale: Momento;
  private lancette: THREE.Object3D | null = null;
  private grammofono: THREE.Object3D | null = null;
  onTocco: (id: string) => void = () => {};
  onCambio: () => void = () => {};
  /** Mentre Giada arreda: quale mobile ha scelto, e com'è la stanza dopo averlo spostato (o perché non si può). */
  onScelto: (p: PezzoScelto | null) => void = () => {};
  onArredo: (d: InternoArredato | null, perche: string) => void = () => {};
  private arredatore = new Arredatore(this.scene, this.ancore, LX, LZ, ALTO);
  private dati: InternoArredato = {};
  private festa?: FestaInCasa;

  constructor(
    private canvas: HTMLCanvasElement,
    private tipo: Tipo,
    abitanti: Animale[],
    private momento: () => Momento,
    proprietario?: Animale,
    private ricordi: { vasi?: Vaso[]; torta?: Torta } = {},
    arredo: { dati?: InternoArredato; festa?: FestaInCasa } = {},
  ) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NoToneMapping;
    if (NUOVO.attivo) { preparaDisegno(this.renderer); conOmbra(this.sole, 6, 2048); }
    this.scene.add(this.ambiente, this.sole, this.luceLampada);
    if (NUOVO.attivo) this.sole.position.set(5.5, 9, 7); // (dal lato aperto: la stanza prende luce e le ombre vanno verso i muri)
    else this.sole.position.set(1, 6, -6);
    this.luceLampada.position.set(0.2, 2.6, 0.2);
    this.momentoAttuale = momento();

    const chi = proprietario ?? abitanti[0];
    if (tipo === 'casa' && chi) this.arredaCasa(chi);
    else this.arredaTana(abitanti);
    if (NUOVO.attivo) {
      this.festa = arredo.festa;
      if (this.festa) this.addobba(this.festa);
      this.applica(arredo.dati ?? {});
    } else this.trovaMobili();
    for (const a of abitanti) this.aggiungiOspite(a);
    this.luci();

    this.resizeObs = new ResizeObserver(() => this.ridimensiona());
    this.resizeObs.observe(canvas);
    this.ridimensiona();
    this.collegaInput();
    this.ciclo();
  }

  // ---------- i mobili come ostacoli ----------

  private mobili: Mobile[] = [];
  private conSedie = false;
  /** Tutto quello che sta per terra ed è alto abbastanza da sbatterci contro (non i tappeti, i quadri, le mensole). */
  private trovaMobili() {
    const scatola = new THREE.Box3();
    this.mobili = [];
    this.scene.updateMatrixWorld(true);
    for (const c of this.scene.children) {
      if ((c as THREE.Light).isLight || (c as THREE.Sprite).isSprite || !c.visible || c.userData.ospite || c.name === 'evidenza') continue;
      scatola.setFromObject(c);
      if (scatola.isEmpty()) continue;
      const lx = scatola.max.x - scatola.min.x, lz = scatola.max.z - scatola.min.z;
      if (scatola.max.y < 0.22 || scatola.min.y > 0.6 || lx > LX * 1.5 || lz > LZ * 1.5) continue;
      // (attaccati al muro e sottili: quadri, tende)
      if (Math.min(lx, lz) < 0.12) continue;
      const m = 0.16;
      this.mobili.push({ x0: scatola.min.x - m, x1: scatola.max.x + m, z0: scatola.min.z - m, z1: scatola.max.z + m });
    }
  }

  /** Chi cammina non passa dentro i mobili: scivola lungo il bordo dalla parte più corta verso dove sta andando. */
  private scansa(o: Ospite, p: THREE.Vector3, meta: THREE.Vector3, dt: number) {
    let toccato = false;
    for (const b of this.mobili) {
      // il mobile dove sta andando (il letto, la sedia) non conta
      if (meta.x > b.x0 - 0.12 && meta.x < b.x1 + 0.12 && meta.z > b.z0 - 0.12 && meta.z < b.z1 + 0.12) continue;
      if (p.x <= b.x0 || p.x >= b.x1 || p.z <= b.z0 || p.z >= b.z1) continue;
      toccato = true;
      const dx0 = p.x - b.x0, dx1 = b.x1 - p.x, dz0 = p.z - b.z0, dz1 = b.z1 - p.z;
      const min = Math.min(dx0, dx1, dz0, dz1);
      const latoX = min === dx0 || min === dx1;
      if (o.giro?.b !== b) {
        const [q, m0, a0, a1] = latoX ? [p.z, meta.z, b.z0, b.z1] : [p.x, meta.x, b.x0, b.x1];
        o.giro = { b, s: Math.abs(q - a0) + Math.abs(m0 - a0) < Math.abs(q - a1) + Math.abs(m0 - a1) ? -1 : 1 };
      }
      if (latoX) { p.x = min === dx0 ? b.x0 : b.x1; p.z += o.giro.s * dt * 1.0; }
      else { p.z = min === dz0 ? b.z0 : b.z1; p.x += o.giro.s * dt * 1.0; }
    }
    if (!toccato) o.giro = null;
  }

  // ---------- arredare ----------

  /** Un mobile che Giada può spostare e dipingere (vedi arreda-stanza.ts). */
  private pezzo(chiave: string, nome: string, fai: () => void, o: Opzioni = {}) {
    if (NUOVO.attivo) this.arredatore.pezzo(chiave, nome, fai, o); else fai();
  }

  /** Gli addobbi della festa: quello che sta per terra è un mobile come gli altri, il resto lo appende `applica`. */
  private addobba(f: FestaInCasa) {
    const [nome, fai] = PER_TERRA[f];
    this.pezzo('festa:' + f, nome, () => {
      const g = fai(), x = 2.75, z = 0.75;
      g.position.set(x, 0, z);
      this.scene.add(g);
      this.ancore.set('addobbi', [x, z + 0.95, Math.PI]);
    }, { nudo: true });
  }

  private addobbi: THREE.Group | null = null;
  private addobbiPer = '';
  /** Quello che pende dal soffitto e la fila di lucine: lasciano il posto agli addobbi del tema o della festa. */
  private inAria = new THREE.Group();
  /** La stanza com'è adesso: colori, mobili, tema, addobbi. */
  applica(d: InternoArredato) {
    this.dati = d;
    this.dipingiStanza(stanzaDipinta(d));
    this.arredatore.applica(d);
    const per = this.festa ?? d.tema ?? '';
    if (per !== this.addobbiPer) {
      this.addobbiPer = per;
      if (this.addobbi) { this.scene.remove(this.addobbi); butta(this.addobbi); }
      this.addobbi = per ? appesi({ festa: this.festa, tema: d.tema }, LX, LZ, ALTO, this.tipo === 'casa') : null;
      if (this.addobbi) this.scene.add(this.addobbi);
      this.inAria.visible = !per;
    }
    this.trovaMobili();
    this.liberaFinestra();
  }
  /** Se davanti alla finestra adesso c'è un mobile, si guarda fuori da un po' più in là. */
  private liberaFinestra() {
    const f = this.ancore.get('finestra');
    if (!f || !NUOVO.attivo) return;
    const occupato = (x: number, z: number) => this.mobili.some((b) => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1);
    for (let dz = 0; dz < 2.4; dz += 0.2) for (const dx of [0, 0.35, -0.35, 0.7, -0.7]) if (!occupato(f[0] + dx, f[1] + dz)) { this.ancore.set('finestra', [f[0] + dx, f[1] + dz, f[2]]); return; }
  }

  private modo = false;
  /** Si arreda: gli animali aspettano fuori, il dito sceglie e sposta i mobili. */
  modoArredo(si: boolean) {
    this.modo = si;
    this.arredatore.evidenzia(null);
    for (const o of this.ospiti) { o.m.gruppo.visible = !si; if (!si) this.destinazione(o, true); }
    for (const e of this.effimeri) e.o.visible = !si;
  }
  scegli(chiave: string | null) {
    this.arredatore.evidenzia(chiave ? this.arredatore.pezzi.get(chiave) ?? null : null);
    this.onScelto(this.arredatore.scheda(chiave));
  }
  /** Tutto quello che si può spostare o dipingere. */
  elenco() { return [...this.arredatore.pezzi.values()].filter((p) => p.g.visible).map((p) => ({ chiave: p.chiave, nome: p.nome })); }
  scheda(chiave: string) { return this.arredatore.scheda(chiave); }
  gira(chiave: string) { return this.arredatore.gira(chiave); }
  alSuoPosto(chiave: string) { return this.arredatore.alSuoPosto(chiave); }

  // ---------- la stanza ----------

  private guscio = new THREE.Group();
  private stanzaPrima = { muro: null as THREE.Material | null, colore: '#c9a27a', motivo: 'liscia' as Motivo, legno: '#8a5a36' };
  private stanzaFatta = '-';
  /** Pareti, pavimento e travi nei colori scelti (quello che manca resta com'era). */
  private dipingiStanza(d: StanzaDipinta) {
    const chiave = JSON.stringify([d.parete, d.motivo, d.perlina, d.pavimento, d.piastrelle, d.legno]);
    if (chiave === this.stanzaFatta) return;
    this.stanzaFatta = chiave;
    const prima = this.stanzaPrima;
    for (const c of [...this.guscio.children]) { this.guscio.remove(c); butta(c); }
    const muro = d.parete || d.motivo ? this.carta(d.parete ?? prima.colore, d.motivo ?? prima.motivo) : prima.muro!;
    // (il disegno della carta da parati resta della stessa grandezza su tutti e due i muri)
    const parete = (w: number, p: number) => { const b = geo.scatola(w, ALTO, p).clone(), uv = b.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * (Math.max(w, p) / ALTO)); return b; };
    this.guscio.add(mesh(parete(LX * 2 + 0.3, 0.2), muro, 0, ALTO / 2, -LZ - 0.1), mesh(parete(0.2, LZ * 2 + 0.3), muro, -LX - 0.1, ALTO / 2, 0));
    this.guscio.add(stanzaVera(LX, LZ, ALTO, { terra: this.tipo === 'tana' && d.piastrelle === undefined, legno: d.legno ?? prima.legno, perlina: d.perlina ?? '#efe2ca', pavimento: d.pavimento, piastrelle: d.piastrelle }));
    this.scene.add(this.guscio);
  }

  private stanza(muro: THREE.Material, pavimento: THREE.Material, battiscopa: string) {
    if (NUOVO.attivo) {
      this.stanzaPrima.muro = muro;
      this.stanzaPrima.legno = battiscopa;
      return; // (la costruisce `applica`, con i colori scelti)
    }
    const pav = mesh(geo.scatola(LX * 2 + 0.3, 0.2, LZ * 2 + 0.3), pavimento, 0, -0.1, 0);
    this.scene.add(pav);
    const fondo = mesh(geo.scatola(LX * 2 + 0.3, ALTO, 0.2), muro, 0, ALTO / 2, -LZ - 0.1);
    const lato = mesh(geo.scatola(0.2, ALTO, LZ * 2 + 0.3), muro, -LX - 0.1, ALTO / 2, 0);
    this.scene.add(fondo, lato);
    // battiscopa e travetto in alto: fanno subito "casetta"
    const legno = mat(battiscopa);
    this.scene.add(mesh(geo.scatola(LX * 2 + 0.3, 0.16, 0.06), legno, 0, 0.08, -LZ + 0.01));
    this.scene.add(mesh(geo.scatola(0.06, 0.16, LZ * 2 + 0.3), legno, -LX + 0.01, 0.08, 0));
    const trave1 = mesh(geo.scatola(LX * 2 + 0.5, 0.22, 0.3), legno, 0, ALTO + 0.05, -LZ - 0.05);
    const trave2 = mesh(geo.scatola(0.3, 0.22, LZ * 2 + 0.5), legno, -LX - 0.05, ALTO + 0.05, 0);
    this.scene.add(contorno(trave1), contorno(trave2));
    // bordo del pavimento tagliato, come una casa delle bambole
    const bordo = mat('#6a4a30');
    this.scene.add(mesh(geo.scatola(LX * 2 + 0.3, 0.28, 0.08), bordo, 0, -0.06, LZ + 0.16));
    this.scene.add(mesh(geo.scatola(0.08, 0.28, LZ * 2 + 0.3), bordo, LX + 0.16, -0.06, 0));
  }

  private tenda = '#f3dccb';
  private finestra(x: number, y: number, tonda = false) {
    const g = new THREE.Group();
    const cornice = mat('#f6ead2');
    if (NUOVO.attivo) {
      this.vetro = mesh(tonda ? new THREE.CircleGeometry(0.62, 32) : new THREE.PlaneGeometry(1.44, 1.26), new THREE.MeshBasicMaterial({ color: '#a9d8f0' }), 0, 0, -0.03);
      g.add(this.vetro, finestraVera(this.tenda, tonda));
      g.position.set(x, y, -LZ + 0.07);
      this.scene.add(g);
      return;
    }
    if (tonda) {
      g.add(mesh(geo.toro(0.62, 0.09), cornice));
      this.vetro = mesh(new THREE.CircleGeometry(0.6, 24), new THREE.MeshBasicMaterial({ color: '#a9d8f0' }), 0, 0, 0);
      g.add(this.vetro);
    } else {
      for (const [w, h, px, py] of [[1.5, 0.12, 0, 0.62], [1.5, 0.12, 0, -0.62], [0.12, 1.36, -0.72, 0], [0.12, 1.36, 0.72, 0], [0.08, 1.2, 0, 0], [1.4, 0.08, 0, 0]] as const)
        g.add(mesh(geo.scatola(w, h, 0.1), cornice, px, py, 0.02));
      this.vetro = mesh(new THREE.PlaneGeometry(1.4, 1.2), new THREE.MeshBasicMaterial({ color: '#a9d8f0' }), 0, 0, -0.01);
      g.add(this.vetro);
      // davanzale e tendine
      g.add(mesh(geo.scatola(1.7, 0.08, 0.3), cornice, 0, -0.7, 0.12));
      for (const s of [-1, 1]) {
        const tenda = mesh(geo.scatola(0.32, 1.45, 0.04), mat('#fff4f0'), s * 0.92, 0.04, 0.12);
        tenda.rotation.z = s * 0.04;
        g.add(tenda);
      }
    }
    g.position.set(x, y, -LZ + 0.07);
    this.scene.add(contorno(g));
  }

  private lampada(x: number, z: number) {
    const g = new THREE.Group();
    g.add(mesh(geo.cil(0.012, 0.012, 0.6, 6), mat('#4a3424'), 0, 0.3, 0));
    this.paralume = mesh(geo.cono(0.36, 0.34, 16), mat('#ffe3a0', { emissive: '#ffb84a', emissiveIntensity: 0 }), 0, -0.05, 0);
    g.add(this.paralume);
    g.position.set(x, ALTO - 0.6, z);
    this.scene.add(contorno(g));
    this.luceLampada.position.set(x, ALTO - 0.9, z);
  }

  private tappeto(x: number, z: number, a: string, b: string, r = 1.0) {
    if (NUOVO.attivo) { const t = tappetoVero(a, b, r); t.position.set(x, 0, z); t.scale.set(1.3, 1, 1); this.scene.add(t); return; }
    const t = mesh(new THREE.CircleGeometry(r, 28), mat('#ffffff', { map: texture(128, (c, l) => {
      c.fillStyle = a; c.fillRect(0, 0, l, l);
      c.strokeStyle = b; c.lineWidth = l * 0.06;
      for (let i = 1; i < 5; i++) { c.beginPath(); c.arc(l / 2, l / 2, (l / 2) * (i / 5), 0, Math.PI * 2); c.stroke(); }
    }), rim: 0 }), x, 0.02, z);
    t.rotation.x = -Math.PI / 2;
    t.scale.set(1.3, 1, 1);
    this.scene.add(t);
  }

  private carta(colore: string, motivo: Motivo) {
    // (sui colori scuri il disegno è più chiaro del fondo, su quelli chiari più scuro)
    const fondo = new THREE.Color(colore), buio = fondo.getHSL({ h: 0, s: 0, l: 0 }).l < 0.45;
    const segno = '#' + (buio ? fondo.clone().lerp(new THREE.Color('#fff0c0'), motivo === 'stelle' ? 0.6 : 0.16) : fondo.clone().offsetHSL(0, 0.02, -0.07)).getHexString();
    return mat('#ffffff', { rim: 0, map: texture(NUOVO.attivo ? 256 : 128, (c, lato) => {
      c.fillStyle = colore; c.fillRect(0, 0, lato, lato);
      c.scale(lato / 128, lato / 128);
      const l = 128;
      c.fillStyle = segno; c.strokeStyle = segno; c.lineCap = 'round';
      /** Una figura ripetuta a file sfalsate (sul bordo si ripete dall'altra parte, così non si vede il taglio). */
      const file = (n: number, m: number, fai: (i: number) => void) => { for (let j = 0; j < m; j++) for (let i = 0; i <= n; i++) for (const giu of j ? [0] : [0, 1]) { c.save(); c.translate(((i + (j % 2) * 0.5) * l) / n, ((j + 0.5 + giu * m) * l) / m); fai(i + j); c.restore(); } };
      if (motivo === 'righe') for (let i = 0; i < 8; i += 2) c.fillRect((i * l) / 8, 0, l / 16, l);
      else if (motivo === 'pois') file(4, 4, () => { c.beginPath(); c.arc(0, 0, l * 0.025, 0, 7); c.fill(); });
      else if (motivo === 'fiori') file(3, 4, () => { for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(Math.cos(k * 1.256) * 6, Math.sin(k * 1.256) * 6, 4.5, 0, 7); c.fill(); } });
      else if (motivo === 'cuori') file(3, 4, () => { c.beginPath(); c.moveTo(0, 7); c.bezierCurveTo(-14, -3, -6, -11, 0, -4); c.bezierCurveTo(6, -11, 14, -3, 0, 7); c.fill(); });
      else if (motivo === 'stelle') file(3, 4, (i) => { const g = i % 2 ? 4 : 7; c.beginPath(); for (let k = 0; k < 10; k++) { const a = (k * Math.PI) / 5 - Math.PI / 2, q = k % 2 ? g * 0.45 : g; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.fill(); });
      else if (motivo === 'foglie') file(3, 4, (i) => { c.rotate(i % 2 ? 0.7 : -0.7); c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, 13); c.lineTo(0, -10); c.stroke(); for (const y of [-8, 0, 7]) for (const v of [-1, 1]) { c.beginPath(); c.ellipse(v * 5, y, 5.5, 2.6, v * -0.6, 0, 7); c.fill(); } });
      else if (motivo === 'onde') { c.lineWidth = 3; for (let j = 0; j < 5; j++) { c.beginPath(); for (let x = -4; x <= l + 4; x += 2) c.lineTo(x, (j + 0.5) * l / 5 + Math.sin((x / l) * Math.PI * 6 + j * Math.PI) * 5); c.stroke(); } }
      else if (motivo === 'quadri') { c.globalAlpha = 0.5; for (let i = 0; i < 6; i += 2) { c.fillRect((i * l) / 6, 0, l / 6, l); c.fillRect(0, (i * l) / 6, l, l / 6); } c.globalAlpha = 1; }
    }, 4) });
  }

  private parquet(a = '#c8935e', b = '#b07a48') {
    return mat('#ffffff', { rim: 0, map: texture(128, (c, l) => {
      for (let i = 0; i < 8; i++) {
        c.fillStyle = i % 2 ? a : b; c.fillRect(0, (i * l) / 8, l, l / 8);
        c.fillStyle = '#00000018'; c.fillRect(((i * 37) % 100) / 100 * l, (i * l) / 8, 2, l / 8);
      }
    }, 3) });
  }

  // ---------- la casa di chi ha un mestiere ----------

  private arredaCasa(a: Animale) {
    const c = carattereDi(a);
    this.tenda = '#' + new THREE.Color(c.coperta).lerp(new THREE.Color('#fff4e4'), 0.45).getHexString();
    const terra = a.specie === 'tasso' || a.specie === 'riccio';
    const motivo = (['pois', 'righe', 'fiori'] as const)[hash(a.id) % 3];
    if (!terra) { this.stanzaPrima.colore = c.muro; this.stanzaPrima.motivo = motivo; }
    const muro = terra ? mat('#ffffff', { rim: 0, map: texture(128, macchie(['#c9a27a', '#b88f66', '#d8b58c'], 0.8, 7), 3) }) : this.carta(c.muro, motivo);
    this.stanza(muro, this.parquet(), '#8a5a36');
    this.scene.add(this.inAria);
    this.pezzo('finestra', 'La finestra', () => { this.finestra(0.4, 1.9); this.ancore.set('finestra', [0.4, -1.55, Math.PI]); }, { tipo: 'fisso', stoffa: true });
    this.lampada(0.3, 0.3);
    this.pezzo('tappeto', 'Il tappeto', () => { this.tappeto(1.3, -0.3, c.coperta, '#fff4e0'); this.ancore.set('tappeto', [1.3, -0.2, 0.4]); }, { tipo: 'terra', stoffa: true });

    // letto
    this.bottega = NUOVO.attivo && !!a.mestiere;
    if (this.bottega) this.arredaBottega(a.mestiere!, c.coperta);
    else this.pezzo('letto', 'Il letto', () => this.letto(-2.5, -1.6, c.coperta, 'letto'), { stoffa: true });
    // tavolo con due sedie
    if (!this.scuola) this.pezzo('tavolo', 'Il tavolo', () => this.tavolo(0.2, 1.3, false, !this.bottega || HA_CUCINA.has(a.mestiere!), MESTIERI.find((m) => m.id === a.mestiere)?.colore), { stoffa: true });
    // cucina sulla parete di sinistra
    if (!this.bottega || HA_CUCINA.has(a.mestiere!)) this.pezzo('cucina', 'La cucina', () => this.cucina(-LX + 0.4, -0.1), { tipo: 'parete', scatole: [{ x: 0, z: 0, hx: 0.42, hz: 0.68, a: 0, y0: 0, y1: 1.35 }, { x: -0.22, z: 0, hx: 0.18, hz: 0.68, a: 0, y0: 1.5, y1: 2.25 }] });
    // il pezzo che racconta il carattere
    this.pezzoCarattere(this.bottega && c.arredo === 'cuscinone' ? 'scaffale' : c.arredo, 2.4, -1.6, 'hobby');
    // il banco del mestiere
    if (a.mestiere) this.pezzo('banco', 'Il banco da lavoro', () => this.banco(a.mestiere!, -LX + 0.5, 1.6), { tipo: 'parete', scatole: [{ x: 0, z: 0, hx: 0.42, hz: 0.82, a: 0, y0: 0, y1: 1.2 }, { x: -0.36, z: 0, hx: 0.06, hz: 0.33, a: 0, y0: 1.28, y1: 1.92 }] });
    else this.ancore.set('lavoro', [1.3, -0.2, 0]);
    // decorazioni
    // (coperte e barattolo dei biscotti stanno nelle case, non in bottega)
    for (const d of c.decorazioni) if (!this.bottega || (d !== 'coperte' && (d !== 'biscotti' || HA_CUCINA.has(a.mestiere!)))) this.decorazione(d, a);
    // le cose che arrivano migliorando la casa (vedi lib/migliorie.ts), senza doppioni né cose sovrapposte
    const livello = a.livelloCasa ?? 1;
    const extra: string[] = [];
    if (livello >= 2) extra.push('vasetti');
    if (livello >= 3 && !c.decorazioni.some((d) => d === 'bandierine' || d === 'stelle')) extra.push('lucine');
    if (livello >= 4) extra.push('foto', 'palloncini');
    for (const d of extra) if (!c.decorazioni.includes(d)) this.decorazione(d, a);
    // le cose fatte con Giada nei minigiochi: i vasi sulla mensola, la torta sul tavolo
    if (this.ricordi.vasi?.length) this.pezzo('vasi', 'La mensola dei vasi', () => this.mensolaVasi(this.ricordi.vasi!.slice(-5)), { tipo: 'muro' }); // in casa gli ultimi cinque, gli altri fuori
    if (this.ricordi.torta) this.pezzo(this.scuola ? 'banchi' : 'tavolo', 'Il tavolo', () => this.tortaFatta(this.ricordi.torta!, 0.2 - 0.05, 1.3 + 0.28, 0.79));
    // il ritratto di Giada (un cuoricino) sopra il letto: ogni casa ne ha uno
    this.quadretto(this.scuola ? 2.4 : this.bottega ? -1.25 : -2.5, 2.3, '♥', '#ff8fb1', 'fondo', 'ritratto', 'Il quadretto col cuore');
  }

  /** Casa di chi ha un mestiere (aspetto nuovo): è una bottega, una scuola, un ufficio. */
  private bottega = false;
  private scuola = false;
  /** I posti a sedere al posto del tavolo tondo (i banchi di scuola): x, z, verso. */
  private banchi: Ancora[] = [];
  private arredaBottega(mestiere: string, coperta: string) {
    const metti = (o: THREE.Object3D, x: number, z: number, giro = 0, scala = 1) => { o.position.set(x, 0, z); o.rotation.y = giro; o.scale.setScalar(scala); this.scene.add(o); };
    const { roba, cose } = arrediDi(mestiere), def = MESTIERI.find((m) => m.id === mestiere);
    this.scuola = mestiere === 'maestro';
    if (this.scuola) {
      // la lavagna grande sulla parete, i banchi davanti, lo scaffale basso dei libri nell'angolo
      const l = mesh(geo.scatola(1.9, 1.05, 0.05), mat('#ffffff', { rim: 0, map: texture(256, (c, w) => {
        c.fillStyle = '#2f5a48'; c.fillRect(0, 0, w, w); c.fillStyle = '#ffffff10'; for (let i = 0; i < 9; i++) c.fillRect((i * 61) % w, (i * 97) % w, 90, 14);
        c.fillStyle = '#fbf6e6'; c.textAlign = 'center'; c.font = `700 ${w * 0.26}px 'Baloo 2 Variable', sans-serif`; c.save(); c.scale(0.62, 1); c.fillText('A B C', (w * 0.5) / 0.62, w * 0.36); c.font = `700 ${w * 0.19}px 'Baloo 2 Variable', sans-serif`; c.fillText('2 + 2 = 4', (w * 0.5) / 0.62, w * 0.68); c.restore();
        c.strokeStyle = '#ffd98a'; c.lineWidth = 3; c.beginPath(); for (let i = 0; i <= 40; i++) c.lineTo(w * 0.1 + (i / 40) * w * 0.8, w * 0.86 + Math.sin(i * 0.8) * 6); c.stroke();
      }) }), -2.35, 1.62, -LZ + 0.05);
      this.pezzo('lavagna', 'La lavagna', () => { this.scene.add(l); const co = corniceVera(1.9, 1.05); co.position.copy(l.position); this.scene.add(co); }, { tipo: 'muro' });
      this.banchi = [-0.85, 0.9, -0.35, 0.4].map((x) => [x, 1.77, Math.PI]);
      this.pezzo('banchi', 'I banchi', () => { const b = banchiScuola([-0.62, 0.62]); b.position.set(0.05, 0, 1.15); this.scene.add(b); this.ancore.set('tavolo', [0.05, 1.77, Math.PI]); });
      this.pezzo('scaffale', 'Lo scaffale', () => metti(scaffaleBottega(roba), -LX + 0.3, -1.45, Math.PI / 2, 0.62));
    } else this.pezzo('scaffale', 'Lo scaffale', () => metti(scaffaleBottega(roba), -2.65, -LZ + 0.28));
    this.pezzo('poltrona', 'La poltrona', () => { metti(poltrona(coperta), -1.25, -1.9); this.ancore.set('letto', [-1.25, -1.82, 0]); }, { stoffa: true });
    if (!HA_CUCINA.has(mestiere)) this.pezzo('stufetta', 'La stufetta', () => { metti(stufetta(), -LX + 0.45, -0.2); this.ancore.set('cucina', [-LX + 1.2, -0.15, -Math.PI / 2]); }, { mattoni: true, suo: true });
    for (const [id, x, z, giro, scala] of cose) this.pezzo('attrezzo:' + id, NOMI_ATTREZZI[id] ?? 'Le cose del mestiere', () => metti(contorno(creaAttrezzo(id, def)), x, z, giro, scala), { suo: true, stoffa: true });
  }

  /** La mensola sulla parete di fondo con i vasi fatti al tornio (vedi minigiochi/tornio.ts). */
  private mensolaVasi(vasi: Vaso[]) {
    const g = new THREE.Group();
    const largo = 0.3 * vasi.length + 0.2;
    g.add(mesh(geo.scatola(largo, 0.06, 0.32), mat('#9a6c44'), 0, 0, 0));
    for (const s of [-1, 1]) g.add(mesh(geo.scatola(0.05, 0.18, 0.05), mat('#7a5232'), s * (largo / 2 - 0.12), -0.1, -0.1));
    vasi.forEach((v, i) => {
      const o = mesh(geometriaVaso(v.profilo, v.alto, 0.3, 0.42), mat(v.colore, { rim: 0.45 }), -largo / 2 + 0.25 + i * 0.3, 0.03, 0.02);
      g.add(o);
    });
    // sulla parete di fondo, tra il letto e la finestra
    g.position.set(-1.05, 1.25, -LZ + 0.2);
    this.scene.add(contorno(g));
  }

  /** La torta decorata con Giada, su un'alzatina (vedi minigiochi/torta.ts). */
  private tortaFatta(t: Torta, x: number, z: number, y: number) {
    const g = new THREE.Group();
    const r = 0.22;
    g.add(mesh(geo.cil(0.05, 0.07, 0.12, 10), mat('#ffffff', { rim: 0.4 }), 0, 0.06, 0));
    g.add(mesh(geo.cil(r + 0.05, r + 0.04, 0.02, 20), mat('#ffffff', { rim: 0.4 }), 0, 0.13, 0));
    g.add(mesh(geo.cil(r, r, 0.14, 20), mat(t.base, { rim: 0.3 }), 0, 0.21, 0));
    for (const p of t.pezzi) {
      const d = creaDecoro(p.tipo);
      d.scale.setScalar(0.45);
      d.position.set(p.x * r, 0.28, p.y * r);
      g.add(d);
    }
    g.position.set(x, y, z);
    this.scene.add(contorno(g));
  }

  // ---------- la tana dei piccoli sotto il grande albero ----------

  private arredaTana(abitanti: Animale[]) {
    const muro = mat('#ffffff', { rim: 0, map: texture(128, macchie(NUOVO.attivo ? ['#b39a7c', '#a88e70', '#bda68a'] : ['#a77b52', '#946a44', '#b88d62', '#8a6040'], 0.9, 3), 3) });
    this.stanza(muro, mat('#ffffff', { rim: 0, map: texture(128, macchie(['#b08a5e', '#a07a50', '#c09a6c'], 0.8, 11), 3) }), '#6a4a30');
    this.scene.add(this.inAria);
    // radici che scendono dal soffitto
    for (const [x, z, h] of [[-2.6, -LZ + 0.15, 1.1], [-1.2, -LZ + 0.12, 0.7], [2.6, -LZ + 0.15, 0.9], [-LX + 0.15, 1.4, 0.8], [-LX + 0.12, -0.6, 1.2]]) {
      const r = mesh(geo.cono(0.09, h, 6), mat('#6a4a2a'), x, ALTO - h / 2, z);
      r.rotation.x = Math.PI;
      (x < -LX + 0.2 ? this.inAria : this.scene).add(contorno(r)); // (quelle sulla parete di sinistra lasciano il posto agli addobbi)
    }
    this.pezzo('finestra', 'La finestra', () => { this.finestra(1.2, 2.0, true); this.ancore.set('finestra', [1.2, -1.4, Math.PI]); }, { tipo: 'fisso', stoffa: true });
    this.lampada(0.2, 0.4);
    this.pezzo('tappeto', 'Il tappeto', () => { this.tappeto(0.5, 0.6, '#e8c27a', '#c9873e', 1.15); this.ancore.set('tappeto', [0.5, 0.6, 0.4]); this.ancore.set('lavoro', [0.5, 0.6, 0.4]); }, { tipo: 'terra', stoffa: true });
    this.pezzo('tavolo', 'Il tavolino', () => { this.tavolo(-1.2, 1.2, true); this.ancore.set('cucina', [-1.2, 0.5, 0]); }, { stoffa: true });
    // un lettino a nido per ognuno: lungo il fondo, poi lungo la parete di sinistra
    abitanti.forEach((a, i) => {
      const c = carattereDi(a);
      const [x, z, r] = i < 4 ? [-2.95 + i * 0.92, -1.85, 0] : [-2.85, -0.6 + (i - 4) * 0.95, Math.PI / 2];
      this.pezzo('letto:' + a.id, `Il lettino di ${a.nome || nomeAnimale(a)}`, () => this.lettino(x, z, r, c.coperta, 'letto:' + a.id, a.nome), { stoffa: true });
    });
    // gli angolini dei caratteri presenti (al massimo due, gli altri giocano sul tappeto)
    const caratteri = [...new Set(abitanti.map((a) => carattereDi(a).arredo))];
    const posti: [number, number][] = [[2.6, -1.6], [2.9, 1.3]];
    caratteri.slice(0, 2).forEach((arr, i) => this.pezzoCarattere(arr, posti[i][0], posti[i][1], 'hobby:' + arr, 0.85));
    // la cassa dei giochi e i disegni dei piccoli
    this.pezzo('giochi', 'La cassa dei giochi', () => this.cassaGiochi(-2.7, 2.0));
    this.quadretto(-0.2, 2.3, '☀', '#ffd166', 'fondo', 'sole', 'Il disegno del sole');
    this.quadretto(2.4, 2.4, '✿', '#ff8fb1', 'fondo', 'fiore', 'Il disegno del fiore');
    if (NUOVO.attivo) this.pezzo('pallone', 'Il pallone', () => { const p = palloneVero(); p.position.set(-1.9, 0, 2.1); this.scene.add(p); }, { nudo: true }); else
    this.scene.add(contorno(mesh(geo.palla(0.2), mat('#e85a4a'), -1.9, 0.2, 2.1)));
  }

  // ---------- mobili ----------

  private letto(x: number, z: number, coperta: string, chiave: string) {
    if (NUOVO.attivo) { const l = lettoVero(coperta); l.position.set(x, 0, z); this.scene.add(l); this.ancore.set(chiave, [x + 0.55, z, 0]); return; }
    const g = new THREE.Group();
    const legno = mat('#a8703e');
    g.add(mesh(geo.scatola(2.0, 0.4, 1.2), legno, 0, 0.2, 0));
    g.add(mesh(geo.scatola(0.12, 1.1, 1.3), legno, -1.0, 0.55, 0));
    g.add(mesh(geo.scatola(0.12, 0.7, 1.3), legno, 1.0, 0.35, 0));
    g.add(mesh(geo.scatola(1.9, 0.16, 1.15), mat('#fffaf0'), 0, 0.46, 0));
    const cop = mesh(geo.scatola(1.3, 0.12, 1.2), mat('#ffffff', { map: texture(64, (c, l) => {
      c.fillStyle = coperta; c.fillRect(0, 0, l, l);
      c.fillStyle = '#ffffff44';
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) c.fillRect((i * l) / 4, (j * l) / 4, l / 4, l / 4);
    }) }), 0.3, 0.55, 0);
    g.add(cop);
    const cuscino = mesh(geo.palla(0.3), mat('#ffffff'), -0.62, 0.62, 0);
    cuscino.scale.set(0.9, 0.42, 1.5);
    g.add(cuscino);
    g.position.set(x, 0, z);
    this.scene.add(contorno(g));
    // ci si sdraia verso il cuscino (a sinistra): il punto d'appoggio sta dalla parte dei piedi, così la testa non entra nel muro
    this.ancore.set(chiave, [x + 0.55, z, 0]);
  }

  private lettino(x: number, z: number, rot: number, coperta: string, chiave: string, nome: string) {
    const g = new THREE.Group();
    const nido = mesh(geo.toro(0.38, 0.14), mat('#8a6a3a', { map: texture(64, macchie(['#8a6a3a', '#a8844e', '#6a8a3a'], 1, 5)) }), 0, 0.12, 0);
    nido.rotation.x = Math.PI / 2;
    g.add(nido);
    const cuscino = mesh(geo.cil(0.36, 0.36, 0.1, 18), mat(coperta), 0, 0.08, 0);
    g.add(cuscino);
    if (NUOVO.attivo) { g.clear(); g.add(lettinoVero(coperta, hash(chiave) % 99)); }
    g.position.set(x, 0, z);
    g.rotation.y = rot;
    this.scene.add(contorno(g));
    // il nome scritto su una tavoletta
    if (nome) {
      const t = spriteTesto(nome.slice(0, 1).toUpperCase(), '#fff4e0', 64);
      t.scale.setScalar(0.32);
      t.position.set(x, 0.55, z - (rot ? 0 : 0.35));
      if (rot) t.position.x -= 0.35;
      this.scene.add(t);
    }
    this.ancore.set(chiave, [x, z, rot ? Math.PI / 2 : 0]);
  }

  private tavolo(x: number, z: number, basso = false, pasto = true, tovaglia?: string) {
    if (NUOVO.attivo) { this.conSedie = !basso; const t = tavoloVero(basso ? 0.45 : 0.75, !basso, pasto ? undefined : tovaglia, pasto); t.position.set(x, 0, z); this.scene.add(t); this.ancore.set('tavolo', [x, z, 0]); return; }
    const g = new THREE.Group();
    const h = basso ? 0.45 : 0.75;
    const legno = mat('#c08850');
    g.add(mesh(geo.cil(0.62, 0.62, 0.08, 20), mat('#ffffff', { map: texture(64, (c, l) => {
      c.fillStyle = '#fff4f0'; c.fillRect(0, 0, l, l);
      c.fillStyle = '#e86a6a';
      for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) c.fillRect((i * l) / 8, (j * l) / 8, l / 8, l / 8);
    }) }), 0, h, 0));
    g.add(mesh(geo.cil(0.07, 0.12, h, 8), legno, 0, h / 2, 0));
    // scodelle
    for (const [px, pz] of [[0.28, 0.12], [-0.22, -0.2]]) {
      g.add(mesh(geo.cil(0.12, 0.08, 0.08, 12), mat('#fffaf0'), px, h + 0.08, pz));
      g.add(mesh(geo.cil(0.1, 0.1, 0.02, 12), mat('#e8b04e'), px, h + 0.11, pz));
    }
    this.conSedie = !basso;
    if (!basso) for (const a of [0.6, 2.6]) {
      const sedia = new THREE.Group();
      sedia.add(mesh(geo.scatola(0.44, 0.06, 0.44), legno, 0, 0.42, 0));
      for (const [lx, lz] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) sedia.add(mesh(geo.scatola(0.05, 0.42, 0.05), legno, lx, 0.21, lz));
      sedia.add(mesh(geo.scatola(0.44, 0.5, 0.05), legno, 0, 0.7, -0.2));
      sedia.position.set(Math.cos(a) * 0.95, 0, Math.sin(a) * 0.95);
      sedia.rotation.y = -a - Math.PI / 2;
      g.add(sedia);
    }
    g.add(ombra(0.8));
    g.position.set(x, 0, z);
    this.scene.add(contorno(g));
    this.ancore.set('tavolo', [x, z, 0]);
  }

  private cucina(x: number, z: number) {
    if (NUOVO.attivo) { const c = cucinaVera(); c.position.set(x, 0, z); this.scene.add(c); this.ancore.set('cucina', [x + 0.95, z + 0.15, -Math.PI / 2]); return; }
    const g = new THREE.Group();
    g.add(mesh(geo.scatola(0.8, 0.9, 1.2), mat('#f2e6d0'), 0, 0.45, 0));
    g.add(mesh(geo.scatola(0.82, 0.06, 1.22), mat('#8a6a4a'), 0, 0.92, 0));
    g.add(mesh(geo.scatola(0.05, 0.4, 0.5), mat('#3a2a20'), 0.41, 0.4, 0));
    const fuoco = mesh(geo.scatola(0.04, 0.2, 0.36), mat('#ff9a3a', { emissive: '#ff7a1a', emissiveIntensity: 0.9 }), 0.42, 0.34, 0);
    fuoco.name = 'fuoco';
    g.add(fuoco);
    // pentola
    g.add(mesh(geo.cil(0.22, 0.2, 0.26, 14), mat('#5a6a7a'), 0.05, 1.08, 0.2));
    g.add(mesh(geo.cil(0.2, 0.2, 0.02, 14), mat('#e8a24e'), 0.05, 1.21, 0.2));
    // mestolo e barattoli
    g.add(mesh(geo.cil(0.08, 0.08, 0.18, 10), mat('#d8c0a0'), 0, 1.04, -0.35));
    // mensola con piatti
    g.add(mesh(geo.scatola(0.3, 0.05, 1.2), mat('#a8703e'), -0.25, 1.85, 0));
    for (const pz of [-0.4, -0.1, 0.2]) g.add(mesh(geo.cil(0.13, 0.13, 0.03, 14), mat('#ffffff'), -0.25, 2.0, pz).rotateZ(Math.PI / 2));
    g.position.set(x, 0, z);
    this.scene.add(contorno(g));
    this.ancore.set('cucina', [x + 0.95, z + 0.15, -Math.PI / 2]);
  }

  private banco(mestiere: string, x: number, z: number) {
    const g = new THREE.Group();
    const legno = mat('#9a6a3a');
    g.add(mesh(geo.scatola(1.6, 0.1, 0.8), legno, 0, 0.8, 0));
    for (const [lx, lz] of [[-0.7, -0.3], [0.7, -0.3], [-0.7, 0.3], [0.7, 0.3]]) g.add(mesh(geo.scatola(0.08, 0.8, 0.08), legno, lx, 0.4, lz));
    // gli attrezzi del mestiere sopra il banco
    const simbolo = SIMBOLI_MESTIERE[mestiere] ?? '★';
    const insegna = mesh(geo.scatola(0.6, 0.6, 0.04), mat('#ffffff', { rim: 0, map: texture(64, (c, l) => {
      c.fillStyle = '#fff8e7'; c.fillRect(0, 0, l, l);
      c.strokeStyle = '#8a5a36'; c.lineWidth = 6; c.strokeRect(3, 3, l - 6, l - 6);
      c.font = `${l * 0.55}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillStyle = '#4a3424'; c.fillText(simbolo, l / 2, l / 2 + 2);
    }) }), 0, 1.6, -0.3);
    insegna.rotation.x = -0.1;
    g.add(insegna);
    if (NUOVO.attivo) { g.clear(); insegna.position.z = -0.38; insegna.rotation.x = 0; const co = corniceVera(0.6); co.position.copy(insegna.position); g.add(insegna, co, bancoVero(mestiere)); }
    const roba: Record<string, () => void> = {
      cuoco: () => { g.add(mesh(geo.cil(0.24, 0.2, 0.3, 14), mat('#b0b8c0'), -0.3, 1.0, 0)); g.add(mesh(geo.palla(0.1), mat('#e85a4a'), 0.3, 0.92, 0.1)); g.add(mesh(geo.palla(0.09), mat('#7ccf6a'), 0.48, 0.91, -0.05)); },
      musicista: () => { const v = mesh(geo.palla(0.22), mat('#b0683a'), 0, 0.98, 0); v.scale.set(1, 0.4, 1.4); g.add(v); g.add(mesh(geo.scatola(0.06, 0.04, 0.6), mat('#3a2a20'), 0, 1.02, 0.5)); },
      artigiano: () => { g.add(mesh(geo.scatola(0.4, 0.2, 0.3), mat('#d8b080'), -0.3, 0.95, 0)); g.add(mesh(geo.cil(0.03, 0.03, 0.4, 6), mat('#6a4a2a'), 0.35, 0.88, 0).rotateZ(Math.PI / 2)); },
      pittore: () => { const t = mesh(geo.scatola(0.5, 0.6, 0.04), mat('#ffffff', { map: texture(64, macchie(['#fffaf0', '#ff8fb1', '#8fd3ff', '#ffd166'], 0.4, 9)) }), 0, 1.15, 0); t.rotation.x = -0.3; g.add(t); },
    };
    if (!NUOVO.attivo) (roba[mestiere] ?? (() => { g.add(mesh(geo.scatola(0.4, 0.2, 0.3), mat('#d8b080'), -0.3, 0.95, 0)); g.add(mesh(geo.palla(0.12), mat('#f2c94c'), 0.3, 0.97, 0)); }))();
    g.position.set(x, 0, z);
    g.rotation.y = Math.PI / 2; // contro la parete di sinistra, il davanti verso la stanza
    this.scene.add(contorno(g));
    this.ancore.set('lavoro', [x + 0.95, z, -Math.PI / 2]);
  }

  private cassaGiochi(x: number, z: number) {
    if (NUOVO.attivo) { const c = cassaVera(); c.position.set(x, 0, z); this.scene.add(c); return; }
    const g = new THREE.Group();
    g.add(mesh(geo.scatola(0.9, 0.5, 0.6), mat('#e8a24e'), 0, 0.25, 0));
    g.add(mesh(geo.scatola(0.25, 0.25, 0.25), mat('#7ccf6a'), -0.2, 0.62, 0));
    g.add(mesh(geo.scatola(0.22, 0.22, 0.22), mat('#8fd3ff'), 0.15, 0.6, 0.05).rotateY(0.5));
    g.position.set(x, 0, z);
    this.scene.add(contorno(g));
  }

  private quadretto(x: number, y: number, simbolo: string, colore: string, parete: 'fondo' | 'lato', chiave: string, nome: string) {
    this.pezzo(chiave, nome, () => this.quadrettoAppeso(x, y, simbolo, colore, parete), { tipo: 'muro', lato: parete === 'lato' });
  }
  private quadrettoAppeso(x: number, y: number, simbolo: string, colore: string, parete: 'fondo' | 'lato') {
    const q = mesh(geo.scatola(0.55, 0.55, 0.05), mat('#ffffff', { rim: 0, map: texture(64, (c, l) => {
      c.fillStyle = '#a8703e'; c.fillRect(0, 0, l, l);
      c.fillStyle = '#fffaf0'; c.fillRect(6, 6, l - 12, l - 12);
      c.font = `900 ${l * 0.5}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillStyle = colore; c.fillText(simbolo, l / 2, l / 2 + 2);
    }) }));
    if (parete === 'fondo') q.position.set(x, y, -LZ + 0.03);
    else { q.position.set(-LX + 0.03, y, x); q.rotation.y = Math.PI / 2; }
    this.scene.add(q);
    if (NUOVO.attivo) { const c = corniceVera(0.52); c.position.copy(q.position); c.rotation.copy(q.rotation); this.scene.add(c); }
  }

  /** Il mobile del carattere: telescopio, grammofono, scaffale dei barattoli, cuscinone... */
  private pezzoCarattere(arr: Arredo, x: number, z: number, chiave: string, scala = 1) {
    this.pezzo(chiave, NOMI_ARREDO[arr], () => this.arredoCarattere(arr, x, z, chiave, scala), { stoffa: true });
  }
  private arredoCarattere(arr: Arredo, x: number, z: number, chiave: string, scala: number) {
    const g = new THREE.Group();
    let davanti: [number, number] = [-0.9, 0.4]; // dove si mette l'animale (rispetto al mobile)
    switch (arr) {
      case 'telescopio': {
        for (const a of [0, 2.1, 4.2]) { const gamba = mesh(geo.cil(0.025, 0.025, 1.1, 6), mat('#6a4a2a'), Math.cos(a) * 0.2, 0.5, Math.sin(a) * 0.2); gamba.rotation.set(Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3); g.add(gamba); }
        const tubo = mesh(geo.cil(0.09, 0.13, 1.0, 14), mat('#3a4a8a'), 0, 1.25, 0);
        tubo.rotation.set(-0.6, 0, 0.5);
        g.add(tubo);
        g.add(mesh(geo.toro(0.12, 0.03), mat('#f2c94c'), -0.2, 1.5, -0.25));
        davanti = [-0.7, 0.5];
        break;
      }
      case 'grammofono': {
        g.add(mesh(geo.scatola(0.7, 0.7, 0.6), mat('#8a4a2a'), 0, 0.35, 0));
        g.add(mesh(geo.cil(0.25, 0.25, 0.03, 20), mat('#2a2a2a'), 0, 0.72, 0));
        const tromba = mesh(geo.cono(0.35, 0.6, 16, ), mat('#f2c94c'), -0.15, 1.15, 0);
        tromba.rotation.z = 0.9;
        g.add(tromba);
        g.name = 'grammofono';
        break;
      }
      case 'scaffale': {
        g.add(mesh(geo.scatola(1.4, 2.2, 0.4), mat('#b07a48'), 0, 1.1, 0));
        const colori = ['#e85a4a', '#f2c94c', '#7ccf6a', '#8fd3ff', '#c77dff'];
        for (let r = 0; r < 4; r++) {
          g.add(mesh(geo.scatola(1.3, 0.04, 0.38), mat('#8a5a36'), 0, 0.25 + r * 0.52, 0.02));
          for (let k = 0; k < 4; k++) {
            g.add(mesh(geo.cil(0.11, 0.11, 0.26, 10), mat('#e8f4ff', { opacity: 0.85, transparent: true }), -0.45 + k * 0.3, 0.42 + r * 0.52, 0.06));
            g.add(mesh(geo.cil(0.09, 0.09, 0.16, 10), mat(colori[(r + k) % colori.length]), -0.45 + k * 0.3, 0.38 + r * 0.52, 0.06));
            g.add(mesh(geo.cil(0.115, 0.115, 0.04, 10), mat('#e86a6a'), -0.45 + k * 0.3, 0.57 + r * 0.52, 0.06));
          }
        }
        davanti = [-0.6, 0.75];
        break;
      }
      case 'cuscinone': {
        const c = mesh(geo.palla(0.8, 20), mat('#c49be0'), 0, 0.3, 0);
        c.scale.set(1.1, 0.4, 1);
        g.add(c);
        const coperta = mesh(geo.scatola(0.9, 0.06, 0.7), mat('#ffd6e8'), 0.3, 0.6, 0.2);
        coperta.rotation.z = -0.2;
        g.add(coperta);
        g.add(mesh(geo.cil(0.18, 0.15, 0.22, 12), mat('#f2c94c'), 0.95, 0.11, 0.6));
        for (let k = 0; k < 3; k++) g.add(mesh(geo.cil(0.07, 0.07, 0.03, 10), mat('#c08850'), 0.9 + k * 0.05, 0.26 + k * 0.035, 0.6));
        davanti = [0, 0];
        break;
      }
      case 'attrezzi': {
        const bil = new THREE.Group();
        bil.add(mesh(geo.cil(0.03, 0.03, 0.9, 6), mat('#8a8a94'), 0, 0, 0).rotateZ(Math.PI / 2));
        for (const s of [-1, 1]) { const gh = mesh(geo.palla(0.2), mat('#b07a48'), s * 0.45, 0, 0); gh.scale.set(0.9, 1.1, 0.9); bil.add(gh); bil.add(mesh(geo.cono(0.21, 0.14, 12), mat('#6a4a2a'), s * 0.45, 0.2, 0)); }
        bil.position.set(0, 0.2, 0.2);
        g.add(bil);
        g.add(mesh(geo.scatola(1.1, 0.04, 0.6), mat('#7ccf6a'), -0.5, 0.02, 0.8));
        const corda = mesh(geo.toro(0.3, 0.02), mat('#e85a4a'), 0.4, 0.5, -0.2);
        g.add(corda);
        davanti = [-0.5, 0.8];
        break;
      }
      case 'dondolo': {
        const legno = mat('#8a5a36');
        g.add(mesh(geo.scatola(0.8, 0.12, 0.7), mat('#a85a4a'), 0, 0.5, 0));
        g.add(mesh(geo.scatola(0.8, 0.9, 0.12), mat('#a85a4a'), 0, 0.95, -0.3));
        for (const s of [-1, 1]) {
          g.add(mesh(geo.scatola(0.08, 0.35, 0.6), legno, s * 0.38, 0.7, 0));
          const arco = mesh(new THREE.TorusGeometry(0.6, 0.04, 6, 16, 1.6), legno, s * 0.38, 0.62, 0);
          arco.rotation.set(0, Math.PI / 2, Math.PI + 0.75);
          g.add(arco);
        }
        // cesto di gomitoli e teiera
        g.add(mesh(geo.cil(0.3, 0.24, 0.24, 12), mat('#c8a06a'), 0.85, 0.12, 0.3));
        for (const [i, col] of ['#e85a4a', '#7ccf6a', '#8fd3ff'].entries()) g.add(mesh(geo.palla(0.12), mat(col), 0.75 + i * 0.1, 0.3, 0.25 + (i % 2) * 0.1));
        g.name = 'dondolo';
        davanti = [0, 0.05];
        break;
      }
      case 'vetrina': {
        g.add(mesh(geo.scatola(1.3, 1.9, 0.45), mat('#7a5232'), 0, 0.95, 0));
        g.add(mesh(geo.scatola(1.15, 1.7, 0.02), mat('#cfeaff', { opacity: 0.35, transparent: true }), 0, 1.0, 0.23));
        const cose = ['#d8d0c4', '#f6c0d0', '#8fd3ff', '#f2c94c', '#9a9aa4', '#e8b04e'];
        for (let r = 0; r < 3; r++) {
          g.add(mesh(geo.scatola(1.15, 0.03, 0.4), mat('#5a3a22'), 0, 0.4 + r * 0.55, 0));
          for (let k = 0; k < 3; k++) {
            const o = mesh(k % 2 ? geo.palla(0.1, 8) : geo.cono(0.1, 0.2, 5), mat(cose[(r * 3 + k) % cose.length]), -0.35 + k * 0.35, 0.52 + r * 0.55, 0);
            g.add(o);
          }
        }
        // lente d'ingrandimento sul davanzale
        g.add(mesh(geo.toro(0.12, 0.025), mat('#f2c94c'), 0.75, 0.25, 0.3));
        davanti = [-0.55, 0.75];
        break;
      }
      case 'piante': {
        for (const [px, pz, h, col] of [[0, 0, 1.2, '#5aa04a'], [0.6, 0.3, 0.8, '#7ccf6a'], [-0.5, 0.25, 0.6, '#4a8a3a']] as const) {
          g.add(mesh(geo.cil(0.22, 0.16, 0.34, 12), mat('#d0703a'), px, 0.17, pz));
          const chioma = mesh(geo.palla(0.3 + h * 0.15), mat(col), px, 0.34 + h * 0.45, pz);
          chioma.scale.set(1, 1.2, 1);
          g.add(chioma);
          if (h < 1) for (let k = 0; k < 3; k++) g.add(mesh(geo.palla(0.06, 8), mat(k % 2 ? '#ff8fb1' : '#ffd166'), px + Math.cos(k * 2) * 0.25, 0.4 + h * 0.6, pz + Math.sin(k * 2) * 0.25));
        }
        // annaffiatoio
        g.add(mesh(geo.cil(0.14, 0.16, 0.26, 12), mat('#7ab0d8'), -0.9, 0.13, 0.6));
        davanti = [-0.8, 0.85];
        break;
      }
    }
    if (NUOVO.attivo) { const n = arredoVero(arr); if (n) { g.clear(); g.add(...n.children); } } else
    g.add(ombra(0.8));
    g.scale.setScalar(scala);
    g.position.set(x, 0, z);
    g.rotation.y = x > 0 ? -0.5 : 0.3;
    this.scene.add(contorno(g));
    if (arr === 'grammofono') { this.grammofono = g; }
    const dav = new THREE.Vector3(davanti[0], 0, davanti[1]).applyAxisAngle(new THREE.Vector3(0, 1, 0), g.rotation.y).multiplyScalar(scala);
    const px = x + dav.x, pz = z + dav.z;
    this.ancore.set(chiave, [px, pz, Math.atan2(x - px, z - pz) || 0]);
  }

  private decorazione(d: string, a: Animale) {
    const def = DECORI[d];
    // (biscotti e piume stanno sul tavolo e si spostano con lui, i vasetti sul davanzale)
    if (def) this.pezzo(def[0] === 'tavolo' && this.scuola ? 'banchi' : def[0], def[1], () => this.metteDecorazione(d, a), def[2]);
    else this.metteDecorazione(d, a);
  }
  private metteDecorazione(d: string, a: Animale) {
    const c = carattereDi(a);
    switch (d) {
      case 'stelle':
        for (let i = 0; i < 6; i++) {
          const x = -2.8 + i * 1.1, h = 0.4 + (i % 3) * 0.25;
          this.inAria.add(mesh(geo.cil(0.005, 0.005, h, 4), mat('#ffffff'), x, ALTO - h / 2, -LZ + 0.3));
          const st = spriteTesto('★', '#ffe08a');
          st.scale.setScalar(0.35);
          st.position.set(x, ALTO - h - 0.1, -LZ + 0.3);
          st.name = 'pendente';
          this.inAria.add(st);
        }
        break;
      case 'lucine':
      case 'bandierine': {
        for (let i = 0; i < 14; i++) {
          const x = -LX + 0.3 + i * 0.5, y = ALTO - 0.25 - Math.sin((i / 13) * Math.PI) * 0.35;
          const col = ['#ff8fb1', '#ffd166', '#7ccf6a', '#8fd3ff'][i % 4];
          if (d === 'lucine') this.inAria.add(mesh(geo.palla(0.06, 8), mat(col, { emissive: col, emissiveIntensity: 0.8 }), x, y, -LZ + 0.08));
          else { const b = mesh(geo.cono(0.14, 0.3, 3), mat(col), x, y - 0.12, -LZ + 0.08); b.rotation.x = Math.PI; this.inAria.add(b); }
        }
        break;
      }
      case 'poesie':
        for (let i = 0; i < 3; i++) {
          const f = mesh(geo.scatola(0.35, 0.45, 0.01), mat('#ffffff', { rim: 0, map: texture(32, (cx, l) => { cx.fillStyle = '#fffaf0'; cx.fillRect(0, 0, l, l); cx.fillStyle = '#8a8aa8'; for (let r = 0; r < 5; r++) cx.fillRect(4, 5 + r * 5, l - 8 - (r % 2) * 6, 1.5); }) }), 1.8 + i * 0.45, 1.9 + (i % 2) * 0.2, -LZ + 0.03);
          f.rotation.z = (i - 1) * 0.12;
          this.scene.add(f);
        }
        break;
      case 'palloncini':
        for (let i = 0; i < 3; i++) {
          const p = mesh(geo.palla(0.22), mat(['#ff7a8a', '#ffd166', '#8fd3ff'][i]), 1.8 + i * 0.3, 2.4 + (i % 2) * 0.25, -1.4);
          p.scale.y = 1.2;
          p.name = 'pendente';
          this.scene.add(contorno(p));
        }
        break;
      case 'quadri':
        this.quadretto(1.6, 2.2, ['✿', '☀', '♪', '♥'][hash(a.id) % 4], c.coperta, 'fondo', 'quadro1', 'Il quadretto');
        this.quadretto(0.6, 2.3, '☁', '#8fb3e8', 'lato', 'quadro2', 'Il quadretto della nuvola');
        break;
      case 'orologio': {
        const o = new THREE.Group();
        o.add(mesh(geo.cil(0.32, 0.32, 0.06, 24), mat('#fffaf0'), 0, 0, 0).rotateX(Math.PI / 2));
        o.add(mesh(geo.toro(0.32, 0.04), mat('#8a5a36')));
        const lanc = new THREE.Group();
        lanc.add(mesh(geo.scatola(0.03, 0.22, 0.02), mat('#3a2a20'), 0, 0.1, 0.05));
        o.add(lanc);
        this.lancette = lanc;
        o.position.set(-1.4, 2.4, -LZ + 0.06);
        this.scene.add(contorno(o));
        break;
      }
      case 'biscotti':
        this.scene.add(contorno(mesh(geo.cil(0.16, 0.16, 0.3, 12), mat('#e8f4ff', { opacity: 0.8, transparent: true }), 0.45, 0.94, 1.45)));
        break;
      case 'coperte':
        for (let i = 0; i < 3; i++) this.scene.add(contorno(mesh(geo.scatola(0.7, 0.12, 0.5), mat(['#ffd6e8', '#c4e0ff', '#fff0b0'][i]), 2.9, 0.06 + i * 0.13, 0.9)));
        break;
      case 'coppe':
        for (let i = 0; i < 3; i++) {
          const k = new THREE.Group();
          k.add(mesh(geo.cil(0.14, 0.06, 0.22, 12), mat('#f2c94c', { emissive: '#f2c94c', emissiveIntensity: 0.15 }), 0, 0.2, 0));
          k.add(mesh(geo.cil(0.08, 0.1, 0.08, 8), mat('#8a5a36'), 0, 0.04, 0));
          k.position.set(1.4 + i * 0.45, 1.55, -LZ + 0.2);
          this.scene.add(contorno(k));
        }
        this.scene.add(contorno(mesh(geo.scatola(1.5, 0.06, 0.35), mat('#8a5a36'), 1.85, 1.55, -LZ + 0.2)));
        break;
      case 'palla':
        this.scene.add(contorno(mesh(geo.palla(0.22), mat('#ffffff', { map: texture(32, (cx, l) => { cx.fillStyle = '#fff'; cx.fillRect(0, 0, l, l); cx.fillStyle = '#e85a4a'; cx.fillRect(0, l * 0.35, l, l * 0.3); }) }), 2.4, 0.22, 1.0)));
        break;
      case 'gomitoli':
      case 'regali':
        for (let i = 0; i < 3; i++) {
          const col = ['#e85a4a', '#7ccf6a', '#8fd3ff'][i];
          if (d === 'regali') {
            const r = new THREE.Group();
            r.add(mesh(geo.scatola(0.34, 0.28, 0.34), mat(col), 0, 0.14, 0));
            r.add(mesh(geo.scatola(0.36, 0.3, 0.06), mat('#fff4e0'), 0, 0.14, 0));
            r.position.set(2.5 + i * 0.4, 0, 0.6 + (i % 2) * 0.35);
            r.rotation.y = i;
            this.scene.add(contorno(r));
          }
        }
        break;
      case 'mappa':
        this.scene.add(mesh(geo.scatola(0.05, 0.9, 1.2), mat('#ffffff', { rim: 0, map: texture(64, (cx, l) => {
          cx.fillStyle = '#f2e2b8'; cx.fillRect(0, 0, l, l);
          cx.strokeStyle = '#8a5a36'; cx.setLineDash([3, 3]); cx.lineWidth = 2;
          cx.beginPath(); cx.moveTo(8, 50); cx.bezierCurveTo(20, 10, 40, 60, 56, 14); cx.stroke();
          cx.fillStyle = '#e85a4a'; cx.font = '900 14px sans-serif'; cx.fillText('✕', 48, 20);
          cx.fillStyle = '#5aa04a'; for (const [px, py] of [[14, 20], [30, 44], [44, 36]]) { cx.beginPath(); cx.arc(px, py, 5, 0, 7); cx.fill(); }
        }) }), -1.3, 2.0, -LZ + 0.04).rotateY(Math.PI / 2));
        break;
      case 'libri':
        for (let i = 0; i < 4; i++) this.scene.add(contorno(mesh(geo.scatola(0.5 - i * 0.04, 0.1, 0.36), mat(['#3a6aa8', '#a83a3a', '#5aa04a', '#e8a24e'][i]), 2.8, 0.05 + i * 0.1, 0.8).rotateY(i * 0.2)));
        break;
      case 'piume':
        this.scene.add(contorno(mesh(geo.cil(0.08, 0.1, 0.22, 10), mat('#8fd3ff'), -0.05, 0.9, 1.1)));
        for (let i = 0; i < 3; i++) { const p = mesh(geo.cono(0.04, 0.4, 6), mat(['#3a3a48', '#f2c94c', '#ffffff'][i]), -0.05 + (i - 1) * 0.06, 1.2, 1.1); p.rotation.z = (i - 1) * 0.3; this.scene.add(p); }
        break;
      case 'foto':
        for (let i = 0; i < 3; i++) this.quadretto(-2.0 + i * 0.7, 2.25 - (i % 2) * 0.15, '♥', ['#ff8fb1', '#ffd166', '#8fd3ff'][i], 'lato', 'foto' + i, 'La foto');
        break;
      case 'vasetti':
        for (let i = 0; i < 3; i++) {
          if (NUOVO.attivo) { const v = vasettoFiorito(['#e98aa8', '#eec25a', '#b48ad8'][i]); v.position.set(-0.1 + i * 0.5, 1.235, -LZ + 0.2); this.scene.add(v); continue; }
          this.scene.add(contorno(mesh(geo.cil(0.09, 0.07, 0.14, 10), mat('#d0703a'), -0.1 + i * 0.5, 1.29, -LZ + 0.15)));
          this.scene.add(mesh(geo.palla(0.09, 8), mat(['#ff8fb1', '#ffd166', '#c77dff'][i]), -0.1 + i * 0.5, 1.43, -LZ + 0.15));
        }
        break;
      default:
        break;
    }
  }

  // ---------- chi abita qui ----------

  private aggiungiOspite(a: Animale) {
    const m = creaAnimale(a);
    aggiornaMestiere(m, a.mestiere);
    const scala = ({ cucciolo: 1.15, giovane: 1.22, adulto: 1.28, maestro: 1.32, uovo: 1 } as const)[a.fase] * 0.82;
    // in casa i grandi (cavallo, mucca) si fanno un po' più piccoli, se no non ci stanno
    m.gruppo.scale.setScalar(scala * Math.min(1.02, (m.gruppo.userData.taglia as number) ?? 1));
    m.testa.scale.setScalar(({ cucciolo: 1.12, giovane: 1.0, adulto: 0.9, maestro: 0.9, uovo: 1 } as const)[a.fase]);
    m.gruppo.userData.ospite = a.id;
    const i = this.ospiti.length;
    m.gruppo.position.set(0.6 + (i % 3) * 0.6 - 0.6, 0, 1.0 + Math.floor(i / 3) * 0.5);
    this.scene.add(m.gruppo);
    const o: Ospite = {
      dati: a, m, att: this.cosaFa(a, i === 0 && this.festa ? 4 : 0), meta: new THREE.Vector3(), guarda: 0, tappa: null,
      passo: Math.random() * 6, eretto: a.fase === 'cucciolo' ? 0 : 1, fumetto: 1 + Math.random() * 2, z: [], salto: 0, turno: 0, ammicca: Math.random() * 3, chiave: '', sedile: 0, inPiedi: false, giro: null,
    };
    this.ospiti.push(o);
    this.destinazione(o, true);
  }

  /** Quello che fa in casa a quest'ora; sotto le feste, ogni tanto, sistema gli addobbi. */
  private cosaFa(a: Animale, turno: number): AttivitaCasa {
    const att = cosaFaInCasa(a, this.momentoAttuale, turno, this.bottega);
    if (!this.festa || att.gesto === 'dorme' || turno % 5 !== 4 || !this.arredatore.pezzi.get('festa:' + this.festa)?.g.visible) return att;
    return { gesto: 'spolvera', posto: 'addobbi', testo: `sta sistemando gli addobbi per ${PER_LA_FESTA[this.festa]}`, fumetto: '♥' };
  }

  /** Dove deve andare per fare la sua attività (più animali nello stesso posto si mettono vicini). */
  private destinazione(o: Ospite, subito = false) {
    const p = o.att.posto;
    // il posto vero: il suo lettino, l'angolo del suo carattere, o quello comune
    const chiavi = [p + ':' + o.dati.id, ...(p === 'hobby' ? ['hobby:' + carattereDi(o.dati).arredo] : []), p, 'tappeto'];
    const chiave = chiavi.find((c) => this.ancore.has(c));
    const anc = chiave ? this.ancore.get(chiave)! : ([0.8, 0.3, 0.4] as Ancora);
    const [x, z, verso] = anc;
    o.chiave = `${anc[0]},${anc[1]}`;
    // chi va nello stesso punto si mette accanto, non addosso
    const qui = this.ospiti.filter((b) => b.chiave === o.chiave).indexOf(o);
    let dx = 0, dz = 0, vv = verso;
    o.sedile = 0; o.inPiedi = false;
    if (p === 'letto' && this.bottega) {
      // in poltrona ci si siede solo per dormire; per il resto ci si sta davanti
      if (o.att.gesto === 'dorme') o.sedile = 0.45; else { dx = Math.sin(verso) * 0.95; dz = Math.cos(verso) * 0.95; if (o.att.gesto === 'spolvera') vv = verso + Math.PI; }
    } else if (p === 'tavolo' && this.banchi.length) {
      const b = this.banchi[Math.max(0, qui) % this.banchi.length];
      const g = verso - Math.PI, bx = b[0] - 0.05, bz = b[1] - 1.77; // (i banchi possono essere stati girati)
      dx = giraX(bx, bz, g); dz = giraZ(bx, bz, g); vv = b[2] + g; o.sedile = 0.36;
    } else if (p === 'tavolo') {
      // intorno al tavolo, ognuno dal suo lato: i primi due sulle sedie, gli altri in piedi un passo più in là
      const k = Math.max(0, qui) % 5;
      const ang = [0.6, 2.6, 1.6, -0.6, 3.6][k];
      const suSedia = this.conSedie && k < 2;
      o.sedile = suSedia ? 0.45 : 0;
      o.inPiedi = this.conSedie && !suSedia;
      const r = o.inPiedi ? 1.12 : suSedia ? 0.98 : 1.05;
      dx = giraX(Math.cos(ang) * r, Math.sin(ang) * r, verso); dz = giraZ(Math.cos(ang) * r, Math.sin(ang) * r, verso);
      vv = Math.atan2(-dx, -dz);
    } else if (chiave === 'tappeto' && qui > 0) {
      // sul tappeto si gioca in cerchio
      const ang = qui * 2.2;
      dx = Math.cos(ang) * 1.35; dz = Math.sin(ang) * 1.0;
      vv = Math.atan2(-dx, -dz);
    } else if (qui > 0) {
      dx = ((qui % 2) ? 1 : -1) * Math.ceil(qui / 2) * 1.0;
      dz = Math.ceil(qui / 2) * 0.45;
    }
    o.meta.copy(dentroStanza(new THREE.Vector3(x + dx, 0, z + dz)));
    o.guarda = vv;
    if (subito) {
      o.m.gruppo.position.copy(o.meta);
      o.m.gruppo.rotation.y = vv;
      o.tappa = null;
    } else {
      o.tappa = o.m.gruppo.position.distanceTo(o.meta) > 1.6 ? new THREE.Vector3(0.6, 0, 0.7) : null;
    }
  }

  stato(): StatoOspite[] {
    return this.ospiti.map((o) => ({ id: o.dati.id, testo: o.att.testo }));
  }

  /** Fa saltare di gioia chi viene toccato (e lo fa girare verso di noi). */
  saluta(id: string) {
    const o = this.ospiti.find((x) => x.dati.id === id);
    if (!o) return;
    if (o.att.gesto !== 'dorme') o.salto = 0.5;
    this.fumetto(o, o.att.gesto === 'dorme' ? 'z' : '♥');
  }

  // ---------- luce del momento ----------

  private luci() {
    const m = this.momentoAttuale;
    const cielo = ({ mattina: '#ffd6b0', lavoro: '#a9d8f0', pranzo: '#a9d8f0', sera: '#f4a070', notte: '#1f2a5c' } as const)[m];
    const v = this.vetro.material as THREE.MeshBasicMaterial;
    if (m === 'notte' || m === 'sera') {
      v.map = texture(64, (c, l) => {
        const g = c.createLinearGradient(0, 0, 0, l);
        g.addColorStop(0, m === 'notte' ? '#141c44' : '#6a5aa8');
        g.addColorStop(1, m === 'notte' ? '#2a3a7a' : '#f4a070');
        c.fillStyle = g; c.fillRect(0, 0, l, l);
        c.fillStyle = '#fff8d0';
        for (let i = 0; i < (m === 'notte' ? 14 : 4); i++) c.fillRect((i * 37) % l, (i * 23) % (l * 0.6), 2, 2);
        if (m === 'notte') { c.beginPath(); c.arc(l * 0.7, l * 0.3, l * 0.12, 0, 7); c.fill(); c.fillStyle = '#141c44'; c.beginPath(); c.arc(l * 0.75, l * 0.27, l * 0.11, 0, 7); c.fill(); }
      });
      v.color.set('#ffffff');
    } else {
      v.map = null;
      v.color.set(cielo);
    }
    v.needsUpdate = true;
    const notte = m === 'notte', sera = m === 'sera';
    this.scene.background = new THREE.Color(notte ? '#1a1830' : sera ? '#3a2a3a' : '#f3e6cf');
    this.sole.intensity = notte ? 0.15 : sera ? 0.5 : 1.3;
    this.sole.color.set(notte ? '#8fa0ff' : sera ? '#ffb070' : '#fff1d6');
    this.ambiente.intensity = notte ? 0.8 : sera ? 0.95 : 1.25;
    this.ambiente.color.set(notte ? '#7c88d8' : '#fff4e0');
    // la lampada si accende la sera; di notte resta una lucina
    this.luceLampada.intensity = notte ? 1.2 : sera ? 5 : 0;
    if (NUOVO.attivo) {
      this.sole.color.set(notte ? '#9fb0ff' : sera ? '#ffd9bc' : m === 'mattina' ? '#ffdcae' : '#fff0d8');
      this.sole.intensity = notte ? 1.1 : sera ? 1.5 : 2.7;
      this.ambiente.color.set(notte ? '#8f9ce6' : sera ? '#d9c8e4' : '#e8eefb'); this.ambiente.groundColor.set(notte ? '#4c4668' : '#b08a62');
      this.ambiente.intensity = notte ? 1.35 : sera ? 1.25 : 1.75;
      this.luceLampada.intensity = notte ? 2.2 : sera ? 9 : 0; this.luceLampada.color.set('#ffcf96');
    }
    const pm = this.paralume.material as THREE.MeshToonMaterial;
    pm.emissiveIntensity = notte ? 0.3 : sera ? 0.9 : 0;
  }

  // ---------- input ----------

  private ascolto = new AbortController();
  private collegaInput() {
    const c = this.canvas;
    const { signal } = this.ascolto;
    c.addEventListener('pointerdown', (e) => {
      if (this.trascina) return; // (un dito alla volta)
      this.trascina = { x: e.clientX, mosso: 0, y: e.clientY, id: e.pointerId };
      c.setPointerCapture(e.pointerId);
      if (!this.modo) return;
      const s = this.arredatore.sotto(this.raggio(e.clientX, e.clientY));
      this.scegli(s?.p.chiave ?? null);
      if (s) this.trascina.pezzo = s;
    }, { signal });
    c.addEventListener('pointermove', (e) => {
      const t = this.trascina;
      if (!t || e.pointerId !== t.id) return;
      const dx = e.clientX - t.x;
      t.mosso += Math.hypot(dx, e.clientY - t.y);
      t.x = e.clientX; t.y = e.clientY;
      if (t.pezzo) {
        // un tocco un po' mosso sceglie soltanto: si sposta solo se lo si trascina davvero
        if (!t.preso && t.mosso > 10) t.preso = this.arredatore.prendi(t.pezzo.p, t.pezzo.punto, this.raggio(e.clientX, e.clientY));
        if (t.preso) { this.arredatore.trascina(this.raggio(e.clientX, e.clientY)); return; }
        if (t.pezzo.p.tipo !== 'fisso') return;
      }
      this.angoloVoluto = THREE.MathUtils.clamp(this.angoloVoluto - dx * 0.004, -0.45, 0.35);
    }, { signal });
    const fine = (e: PointerEvent) => {
      const t = this.trascina;
      if (!t || e.pointerId !== t.id) return;
      this.trascina = null;
      if (t.preso) { const { dati, perche } = this.arredatore.lascia(); this.onArredo(dati, perche); return; }
      if (!this.modo && t.mosso < 8 && e.type === 'pointerup') this.tocca(e.clientX, e.clientY);
    };
    c.addEventListener('pointerup', fine, { signal });
    c.addEventListener('pointercancel', fine, { signal });
  }

  private raggio(x: number, y: number) {
    const r = this.canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    const ray = new THREE.Raycaster();
    ray.setFromCamera(ndc, this.camera);
    return ray;
  }

  private tocca(x: number, y: number) {
    const ray = this.raggio(x, y);
    const hit = ray.intersectObjects(this.ospiti.map((o) => o.m.gruppo), true)[0];
    let o: THREE.Object3D | null = hit?.object ?? null;
    while (o && !o.userData.ospite) o = o.parent;
    if (o) this.onTocco(o.userData.ospite as string);
  }

  // ---------- ciclo ----------

  private ridimensiona() {
    const w = this.canvas.clientWidth || 1, h = this.canvas.clientHeight || 1;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  private ciclo = () => {
    this.raf = requestAnimationFrame(this.ciclo);
    const dt = Math.min(0.05, this.orologio.getDelta());
    this.passo(dt, this.orologio.elapsedTime);
  };

  /** Un passo di vita (separato dal ciclo, così le prove lo possono accelerare). */
  passo(dt: number, t: number) {
    // il momento della giornata cambia mentre guardi? cambiano anche le attività
    const m = this.momento();
    if (m !== this.momentoAttuale) {
      this.momentoAttuale = m;
      this.luci();
      for (const o of this.ospiti) this.nuovaAttivita(o);
    }

    // la telecamera: di tre quarti, come guardare dentro una casa delle bambole
    this.angolo += (this.angoloVoluto - this.angolo) * Math.min(1, dt * 5);
    // la stanza deve stare tutta in larghezza; in alto il titolo, in basso chi abita qui
    const asp = this.camera.aspect;
    this.camera.fov = 40;
    const mezzoOrizz = Math.atan(Math.tan(THREE.MathUtils.degToRad(20)) * asp);
    const dist = Math.min(19, Math.max(9.5, 5.9 / Math.tan(mezzoOrizz)));
    const base = 0.36 + this.angolo;
    const w = this.canvas.clientWidth || 1, h = this.canvas.clientHeight || 1;
    // il centro della stanza va un po' più in alto del centro dello schermo (sotto c'è l'elenco)
    // (mentre si arreda sotto c'è il pannello: la stanza sale)
    this.alza += ((this.modo ? (asp < 0.9 ? 0.17 : 0.2) : asp < 0.9 ? 0 : 0.05) - this.alza) * Math.min(1, dt * 6);
    this.camera.setViewOffset(w, h, 0, h * this.alza, w, h);
    this.camera.updateProjectionMatrix();
    this.camera.position.set(Math.sin(base) * dist, dist * (asp < 0.9 ? 0.8 : 0.55), Math.cos(base) * dist);
    this.camera.lookAt(-0.35, 0.9, -0.1);

    if (!this.modo) for (const o of this.ospiti) {
      this.muovi(o, dt, t);
      espressione(o.m, o.att.gesto === 'dorme' ? 'sonno' : o.salto > 0 ? 'gioia' : o.att.gesto === 'lavora' ? 'impegno' : 'fiducia');
      rifinisci(o.m, dt, t);
    }

    if (this.lancette) this.lancette.rotation.z = -t * 0.5;
    if (this.grammofono && this.ospiti.some((o) => o.att.posto === 'hobby' && o.att.gesto !== 'dorme')) {
      const disco = this.grammofono.children[1];
      if (disco) disco.rotation.y += dt * 3;
    }
    this.scene.traverse((c) => { if (c.name === 'pendente') c.position.y += Math.sin(t * 1.5 + c.position.x) * 0.0015; });

    this.effimeri = this.effimeri.filter((e) => {
      e.vita -= dt;
      e.o.position.addScaledVector(e.vel, dt);
      ((e.o as THREE.Sprite).material as THREE.SpriteMaterial).opacity = Math.min(1, e.vita * 1.5);
      if (e.vita > 0) return true;
      this.scene.remove(e.o);
      return false;
    });

    // dentro casa il mondo non è curvo
    const curva = CURVA.valore;
    CURVA.valore = 0;
    if (NUOVO.attivo) { ombreATutti(this.scene); disegnaA(this.momentoAttuale === 'notte' ? 1 : this.momentoAttuale === 'sera' ? 0.6 : 0, () => this.renderer.render(this.scene, this.camera)); }
    else this.renderer.render(this.scene, this.camera);
    CURVA.valore = curva;
  }

  private nuovaAttivita(o: Ospite) {
    const prima = o.att.testo;
    o.att = this.cosaFa(o.dati, Math.floor(o.turno));
    this.destinazione(o);
    // se continua a fare la stessa cosa, prima fa due passi per la stanza (alla finestra, a sgranchirsi)
    if (prima === o.att.testo && o.att.gesto !== 'dorme') {
      const giro = Math.random() * Math.PI * 2;
      o.tappa = dentroStanza(new THREE.Vector3(0.4 + Math.cos(giro) * 1.4, 0, 0.5 + Math.sin(giro) * 0.9));
    }
    if (prima !== o.att.testo) this.onCambio();
  }

  private fumetto(o: Ospite, simbolo: string) {
    const colore = simbolo === '♥' ? '#ff6b8a' : simbolo === '♪' || simbolo === '♫' ? '#8fd3ff' : simbolo === '✿' ? '#ffd166' : '#ffffff';
    const f = spriteTesto(simbolo, colore);
    f.scale.setScalar(0.4);
    f.position.copy(o.m.gruppo.position).add(new THREE.Vector3(0, 1.6 * o.m.gruppo.scale.x, 0));
    this.scene.add(f);
    this.effimeri.push({ o: f, vita: 1.2, vel: new THREE.Vector3(0, 0.35, 0) });
  }

  private zeta(o: Ospite, accese: boolean) {
    if (accese && !o.z.length) {
      for (let i = 0; i < 3; i++) {
        const z = spriteTesto('z', '#ffffff');
        z.scale.setScalar(0.25 + i * 0.07);
        o.m.gruppo.add(z);
        o.z.push(z);
      }
    } else if (!accese && o.z.length) {
      o.z.forEach((z) => o.m.gruppo.remove(z));
      o.z = [];
    }
  }

  private muovi(o: Ospite, dt: number, t: number) {
    const g = o.m.gruppo, m = o.m;
    // occhi che sbattono
    o.ammicca -= dt;
    if (o.ammicca <= 0) o.ammicca = 2 + Math.random() * 4;
    const dorme = o.att.gesto === 'dorme';
    for (const e of m.occhi) e.scale.y = dorme ? 0.12 : o.ammicca < 0.12 ? 0.15 : 1;
    if (m.accessorio?.userData.grembiule) m.accessorio.visible = o.att.gesto === 'lavora';

    // ogni tanto cambia attività (ma resta dentro il suo carattere)
    o.turno += dt / 14;
    if (Math.floor(o.turno) !== Math.floor(o.turno - dt / 14) && !dorme) this.nuovaAttivita(o);

    const meta = o.tappa ?? o.meta;
    const dir = meta.clone().sub(g.position).setY(0);
    const dist = dir.length();
    const cammina = dist > 0.06;
    // in casa camminano a quattro zampe e si alzano solo per fare le loro cose (leggere, cucinare, suonare...)
    // (da grandi stanno in piedi; i cuccioli a quattro zampe)
    o.eretto = m.bipede ? 1 : 0;
    posa(m, o.eretto);

    if (o.salto > 0) {
      o.salto = Math.max(0, o.salto - dt * 1.6);
      m.corpo.position.y = Math.sin(((o.salto % 0.5) / 0.5) * Math.PI) * 0.4;
      return;
    }

    if (cammina) {
      if (o.z.length) this.zeta(o, false);
      m.corpo.rotation.z = THREE.MathUtils.lerp(m.corpo.rotation.z, 0, dt * 6);
      m.corpo.rotation.x = 0;
      dir.normalize();
      g.position.addScaledVector(dir, Math.min(dist, 1.0 * dt));
      this.scansa(o, g.position, meta, dt);
      dentroStanza(g.position);
      const verso = Math.atan2(dir.x, dir.z);
      g.rotation.y += Math.atan2(Math.sin(verso - g.rotation.y), Math.cos(verso - g.rotation.y)) * Math.min(1, dt * 7);
      m.testa.rotation.set(0, 0, 0);
      if (o.eretto > 0.6) {
        o.passo += dt * 8;
        m.corpo.position.y = Math.abs(Math.sin(o.passo)) * 0.05;
        m.corpo.rotation.z = Math.sin(o.passo) * 0.06;
        m.zampe.forEach((z, i) => (z.rotation.x = Math.sin(o.passo + (i % 2 === 0 ? 0 : Math.PI) + (i < 2 ? Math.PI : 0)) * (i < 2 ? 0.5 : 0.65)));
      } else {
        o.passo += dt * 11;
        m.corpo.position.y = Math.abs(Math.sin(o.passo)) * 0.1;
        m.zampe.forEach((z, i) => (z.rotation.x = Math.sin(o.passo + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.7 * ampiezzaPasso(m)));
      }
      if (m.coda) m.coda.rotation.y = Math.sin(o.passo) * 0.4;
      return;
    }
    if (o.tappa) { o.tappa = null; return; }

    // arrivato: si gira e fa la sua cosa
    g.rotation.y += Math.atan2(Math.sin(o.guarda - g.rotation.y), Math.cos(o.guarda - g.rotation.y)) * Math.min(1, dt * 5);
    o.fumetto -= dt;
    if (o.fumetto <= 0) {
      o.fumetto = dorme ? 2.2 : 1.8 + Math.random() * 1.8;
      if (!dorme && o.att.fumetto) this.fumetto(o, o.att.fumetto);
    }
    this.gesto(o, dt, t);
  }

  private gesto(o: Ospite, dt: number, t: number) {
    const m = o.m;
    const braccia = m.zampe.slice(0, 2);
    const lerp = (a: number, b: number) => THREE.MathUtils.lerp(a, b, Math.min(1, dt * 5));
    const acciambellato = o.att.gesto === 'dorme' && o.att.posto === 'letto' && this.ancore.has('letto:' + o.dati.id);
    if (!acciambellato) m.corpo.rotation.x = lerp(m.corpo.rotation.x, 0);
    if (o.att.gesto !== 'dorme') {
      if (o.z.length) this.zeta(o, false);
      m.corpo.rotation.z = lerp(m.corpo.rotation.z, 0);
      m.corpo.scale.set(1, 1, 1);
    }
    m.testa.rotation.set(0, 0, 0);
    const gambe = m.zampe.slice(2);
    const siSiede = ['mangia', 'legge', 'scrive', 'maglia', 'beve', 'seduto'].includes(o.att.gesto) || !['dorme', 'cucina', 'guarda', 'osserva', 'balla', 'canta', 'ginnastica', 'salta', 'stiracchia', 'spolvera', 'annaffia', 'lavora'].includes(o.att.gesto);
    // chi non è seduto ha le gambe dritte sotto di sé
    if ((!siSiede || o.inPiedi) && o.att.gesto !== 'balla') {
      gambe.forEach((z) => (z.rotation.x = lerp(z.rotation.x, 0)));
      if (o.att.gesto !== 'dorme' && o.att.gesto !== 'ginnastica' && o.att.gesto !== 'salta') m.corpo.position.y = lerp(m.corpo.position.y, 0);
    }
    /** Seduto: per terra, o sulla sedia se ce n'è una (le gambe in avanti, sotto il tavolo). */
    const seduto = () => {
      if (o.inPiedi) return;
      const s = seduta(m);
      m.corpo.position.y = lerp(m.corpo.position.y, s.giu + o.sedile / m.gruppo.scale.y);
      if (m.bipede) gambe.forEach((z) => (z.rotation.x = lerp(z.rotation.x, s.gambe)));
    };
    switch (o.att.gesto) {
      case 'dorme': {
        if (!o.z.length) this.zeta(o, true);
        if (o.sedile) { // in poltrona: seduto, con la testa che ciondola
          seduto(); m.corpo.rotation.z = lerp(m.corpo.rotation.z, 0); m.corpo.scale.y = 1 + Math.sin(t * 1.5) * 0.015; m.testa.rotation.x = 0.38 + Math.sin(t * 1.5) * 0.03; m.testa.rotation.z = 0.2;
          o.z.forEach((z, i) => { const f = (t * 0.5 + i / 3) % 1; z.position.set(0.3 + f * 0.3, 1.2 + f * 0.8, 0); z.material.opacity = 1 - f; });
          break;
        }
        // sdraiato sul letto (o sul lettino, o sul cuscinone)
        const suLetto = o.att.posto === 'letto' && !this.ancore.has('letto:' + o.dati.id);
        if (acciambellato) {
          // nel lettino a nido ci si acciambella a pancia in giù, verso la stanza: niente muri né vicini addosso
          m.corpo.rotation.z = lerp(m.corpo.rotation.z, 0.15);
          m.corpo.rotation.x = THREE.MathUtils.lerp(m.corpo.rotation.x, 0.95, Math.min(1, dt * 5));
        } else m.corpo.rotation.z = lerp(m.corpo.rotation.z, 1.35);
        m.corpo.position.y = lerp(m.corpo.position.y, suLetto ? 0.5 : o.att.posto === 'hobby' ? 0.2 : 0.06);
        m.corpo.scale.y = 1 + Math.sin(t * 1.5) * 0.03;
        o.z.forEach((z, i) => {
          const f = (t * 0.5 + i / 3) % 1;
          z.position.set(0.3 + f * 0.3, 0.9 + f * 0.9, 0);
          z.material.opacity = 1 - f;
        });
        break;
      }
      case 'mangia':
        seduto();
        m.testa.rotation.x = 0.2 + Math.max(0, Math.sin(t * 3)) * 0.15;
        braccia[0].rotation.x = -1.3 + Math.max(0, Math.sin(t * 3)) * 0.5;
        braccia[1].rotation.x = lerp(braccia[1].rotation.x, -0.6);
        break;
      case 'cucina':
        m.testa.rotation.x = 0.3;
        braccia[0].rotation.x = -1.1 + Math.sin(t * 5) * 0.25;
        braccia[0].rotation.z = Math.cos(t * 5) * 0.3;
        braccia[1].rotation.x = lerp(braccia[1].rotation.x, -0.5);
        break;
      case 'legge':
        seduto();
        m.testa.rotation.x = 0.35;
        m.testa.rotation.y = Math.sin(t * 0.7) * 0.15;
        braccia.forEach((z) => (z.rotation.x = lerp(z.rotation.x, -1.1)));
        break;
      case 'scrive':
        seduto();
        m.testa.rotation.x = 0.35;
        m.testa.rotation.z = Math.sin(t * 1.3) * 0.08;
        braccia[0].rotation.x = -1.0 + Math.sin(t * 10) * 0.12;
        braccia[1].rotation.x = lerp(braccia[1].rotation.x, -0.7);
        break;
      case 'guarda':
        m.testa.rotation.x = -0.3;
        m.testa.rotation.z = Math.sin(t * 0.8) * 0.15;
        m.corpo.position.y = Math.sin(t * 1.5) * 0.01;
        break;
      case 'osserva':
        m.corpo.rotation.x = 0.25 + Math.sin(t * 0.9) * 0.08;
        m.testa.rotation.x = -0.15 + Math.sin(t * 1.7) * 0.1;
        braccia[0].rotation.x = -1.3;
        break;
      case 'balla':
        o.m.gruppo.rotation.y += dt * 3;
        m.corpo.position.y = Math.abs(Math.sin(t * 7)) * 0.14;
        m.zampe.forEach((z, i) => (z.rotation.x = Math.sin(t * 7 + i) * 0.8));
        break;
      case 'canta':
        m.testa.rotation.z = Math.sin(t * 3) * 0.2;
        m.testa.rotation.x = -0.2;
        braccia.forEach((z) => (z.rotation.x = -1.3 + Math.sin(t * 3) * 0.2));
        break;
      case 'ginnastica':
        m.corpo.position.y = -Math.abs(Math.sin(t * 3)) * 0.15;
        braccia.forEach((z) => (z.rotation.x = -2.6 + Math.abs(Math.sin(t * 3)) * 1.6));
        break;
      case 'salta':
        m.corpo.position.y = Math.abs(Math.sin(t * 5)) * 0.35;
        braccia.forEach((z, i) => (z.rotation.x = -1.5 + Math.sin(t * 10 + i) * 0.4));
        break;
      case 'stiracchia':
        m.corpo.scale.y = 1 + Math.max(0, Math.sin(t * 0.9)) * 0.08;
        braccia.forEach((z) => (z.rotation.x = -2.8 + Math.max(0, -Math.sin(t * 0.9)) * 2));
        m.testa.rotation.x = -0.2;
        break;
      case 'maglia':
        seduto();
        m.testa.rotation.x = 0.3;
        braccia.forEach((z, i) => (z.rotation.x = -1.1 + Math.sin(t * 9 + i * Math.PI) * 0.15));
        if (o.att.posto === 'hobby') m.corpo.rotation.x = Math.sin(t * 1.2) * 0.08; // dondola
        break;
      case 'spolvera':
        braccia[0].rotation.x = -1.6 + Math.sin(t * 6) * 0.4;
        braccia[0].rotation.z = Math.sin(t * 3) * 0.5;
        m.testa.rotation.z = Math.sin(t * 3) * 0.1;
        break;
      case 'annaffia':
        m.corpo.rotation.x = 0.25;
        braccia[0].rotation.x = -1.2 + Math.sin(t * 1.5) * 0.15;
        m.testa.rotation.x = 0.25;
        break;
      case 'beve':
        seduto();
        braccia[0].rotation.x = -1.2 - Math.max(0, Math.sin(t * 1.2)) * 0.6;
        m.testa.rotation.x = -Math.max(0, Math.sin(t * 1.2)) * 0.2;
        if (o.att.posto === 'hobby') m.corpo.rotation.x = Math.sin(t * 1.2) * 0.08;
        break;
      case 'lavora':
        m.testa.rotation.x = 0.25;
        braccia.forEach((z, i) => (z.rotation.x = -1.0 + Math.sin(t * 7 + i * Math.PI) * 0.35));
        m.corpo.position.y = Math.abs(Math.sin(t * 7)) * 0.02;
        if (o.fumetto <= 0.05) this.fumetto(o, SIMBOLI_MESTIERE[o.dati.mestiere ?? ''] ?? '★');
        break;
      case 'seduto':
      default:
        seduto();
        m.testa.rotation.z = Math.sin(t * 0.8) * 0.15;
        braccia.forEach((z) => (z.rotation.x = lerp(z.rotation.x, 0)));
        break;
    }
    if (m.coda) m.coda.rotation.y = Math.sin(t * 2.5) * 0.3;
  }

  /** Solo per le prove: fa passare il tempo (per mandare ognuno al suo posto). */
  avanza(secondi: number) {
    for (let k = 0; k < secondi * 30; k++) this.passo(1 / 30, k / 30);
  }

  distruggi() {
    cancelAnimationFrame(this.raf);
    this.ascolto.abort();
    this.resizeObs.disconnect();
    this.renderer.dispose();
    this.renderer.forceContextLoss(); // libera subito il disegno 3D: il telefono ne tiene pochi aperti insieme
  }
}

export type { Posto };
