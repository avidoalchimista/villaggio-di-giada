// La radura del villaggio in 3D. Gli animali girano liberi, dormono, festeggiano.
// Il villaggio si allarga quando arrivano nuovi abitanti e nascono nuovi mestieri.
import { MUSE, terrenoMuse } from './modelliMuse';
import { RisoluzioneAdattiva, colDito, preparaAnisotropia } from './qualita';
import { Cielo } from './cielo';
import * as THREE from 'three';
import { hash } from '../lib/caso';
import { COLORE_VIRTU } from '../lib/etichette';
import { emozioneDellaPagina, REGOLE } from '../lib/gioco';
import { defMestiere, virtuMestiere, type DefMestiere } from '../lib/mestieri';
import { creaBici, creaMoto, creaVasiFuori, trovaPostazione } from './botteghe';
import { geometriaVaso } from './minigiochi/tornio';
import { gestoAli } from './nuovo/ala-corvo';
import { CastoroInScena } from './castoro';
import { animaCostruzioneNuova, COSTRUZIONI_NUOVE, creaCostruzioneNuova, creaPezzoFila, fantasma, USO_COSTRUZIONE } from './esterni';
import { altezzaTerreno, arredoVuoto, conAcqua, FILA, pezziFila, type TipoFila, fasePianta, LATO_TERRENO, LIVELLO_ACQUA, N_TERRENO, PASSO_TERRENO, spazioTolto, toltoAncora, LATO_SENTIERO, CELLA, PIANTE, PREZZI, type Arredo, type Posto } from '../lib/arredo';
import type { Animale, StatoGioco, Virtu } from '../lib/tipi';
import {
  aggiornaMestiere, creaAiuola, creaAlbero, creaAnimale, creaCasaAnimale, creaCartello, creaChiosco, creaCorvo, creaFalo, SIMBOLI_MESTIERE,
  creaCespuglio, creaCiuffo, creaFungo, creaTronco, posa, ampiezzaPasso, rifinisci, espressione, parla, seduta, type Espressione, creaCastagno, creaCastagna, creaCanna,
  animaLaghetto, puntoLago, fuoriDalLago, SAGOMA_CASA, creaFiore, creaLaghetto, creaLanterna, creaMulino, creaNido, creaPanchina, creaPiazzaMusica, creaPino, creaPonticello, creaPozzo,
  creaQuaderno, creaSasso, creaStaccionata, creaTorretta, creaUovo, mat, type ModelloAnimale,
  creaCassetta, creaPianta, creaQuadretto, POSTI_CASSETTA, creaCartelloVia, accendiFinestre,
} from './modelli';
import { CURVA, GUSCI, NEVE, materiale, materialeTerreno, spriteTesto } from './ps1';
import { Lotti, STRATO_LOTTI } from './lotti';
import { OMBRE } from './ombre';
import { Erba, materialeTerrenoNuovo } from './nuovo/prato';
import { LuciSera, type Sorgente } from './nuovo/luci';
import { Istanze } from './nuovo/verde';
import { peloLontano } from './nuovo/animale';
import { NUOVO } from './nuovo/stile';
import { U } from './nuovo/luce';
import { Sciolti } from './nuovo/sciolti';
import { Finale, luceNuova } from './nuovo/finale';
import { albaConNebbiolina, Atmosfera, EFFETTI, GRAFICA, Raggi, seraDiLucine } from './effetti';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { CopyShader } from 'three/examples/jsm/shaders/CopyShader.js';
import { HorizontalTiltShiftShader } from 'three/examples/jsm/shaders/HorizontalTiltShiftShader.js';
import { VerticalTiltShiftShader } from 'three/examples/jsm/shaders/VerticalTiltShiftShader.js';
import type { Meteo } from '../lib/meteo';
import { cappellinoDiFesta, Festa, POSTO_TORTA } from './festa';
import { Addobbi, cappelloDiFesta, type AlberoScelto, type Cappello } from './feste3d';
import type { IdFesta } from '../lib/feste';
import { Pescata } from './pesca3d';
import { Gita } from './gita3d';
import { ABITANTI } from '../lib/escursioni';
import { AcquarioInScena, CENTRO_VASCA } from './acquario3d';
import { animaScintilla, creaScintilla, MuseoInScena, PORTA_MUSEO } from './museo3d';
import { ritrovamentoDelGiorno } from '../lib/museo';
import { SentieriInScena, sulSentiero } from './sentieri3d';
import { BIOMA, biomiScoperti, type DefBioma } from '../lib/biomi';
import { Taglio, type CosaTagliata } from './taglio';
import { dentro, puntiPelle, solidiDi } from './controllo';
import { impronteAlteDi, improntaDi, piuVicinoCapsula, piuViciniCapsule, postoNelMondo, puntiCapsula, raggioDi, rettangoloAlSuolo, sovrapposte, spintaFuori, strato, trovaStrada, type Capsula, type Impronta } from './spazio';

/** Dove sta una novità del giorno (vedi mostraNovita). */
export type DoveNovita =
  | { tipo: 'animale' | 'uovo' | 'casa' | 'edificio' | 'sentiero'; id: string }
  | { tipo: 'corvo' | 'castoro' };

export type Bersaglio =
  | { tipo: 'animale'; id: string }
  | { tipo: 'corvo' }
  | { tipo: 'quaderno' }
  | { tipo: 'uovo'; id: string }
  | { tipo: 'edificio'; tipo_edificio: string }
  | { tipo: 'bottega'; id: string }
  | { tipo: 'nido' }
  | { tipo: 'castagne' }
  | { tipo: 'aiuola'; id: string }
  | { tipo: 'quadretto'; id: string }
  | { tipo: 'laghetto' }
  | { tipo: 'castoro' }
  | { tipo: 'acquario' }
  | { tipo: 'museo' }
  | { tipo: 'ritrovamento' }
  | { tipo: 'sentiero'; id: string };

/** Cosa sta facendo Giada quando arreda il villaggio. */
export type ModoArredo = 'sposta' | 'togli' | 'sentiero' | 'terreno' | 'acqua' | 'fila' | 'orto' | 'quadri';

/** Quello che succede arredando: la schermata lo salva nello stato. */
export type EventoArredo =
  | { tipo: 'seleziona'; chiave: string | null }
  | { tipo: 'sposta'; chiave: string; posto: Posto }
  | { tipo: 'togli'; x: number; z: number; costo: number; cosa: string }
  | { tipo: 'poche'; costo: number; cosa: string }
  | { tipo: 'dipingi'; x: number; z: number }
  /** comincia un tratto di sentiero o di pala (per "Annulla": un tratto intero si annulla in un colpo) */
  | { tipo: 'tratto' }
  | { tipo: 'acqua'; x: number; z: number }
  | { tipo: 'fila'; pezzi: Posto[] }
  | { tipo: 'apri'; chiave: string };

/** Cose che non si possono spostare (sono sparse, o seguono altro). */
const FISSE = new Set(['sentiero', 'lanterne']);

const POSTO_CASTAGNO: [number, number] = [-7.5, -3.5];

/** Puntino rotondo e sfumato per neve, pioggia e lucciole (senza, i punti sono quadrati). */
let texPunto: THREE.CanvasTexture | null = null;
function puntoTondo(): THREE.CanvasTexture {
  if (texPunto) return texPunto;
  const cv = document.createElement('canvas');
  cv.width = cv.height = 32;
  const c = cv.getContext('2d')!;
  const g = c.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.5, 'rgba(255,255,255,0.8)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, 32, 32);
  texPunto = new THREE.CanvasTexture(cv);
  return texPunto;
}

/** Raggi di luce per la schiusa. */
let texR: THREE.CanvasTexture | null = null;
function texRaggi(): THREE.CanvasTexture {
  if (texR) return texR;
  const cv = document.createElement('canvas');
  cv.width = cv.height = 128;
  const c = cv.getContext('2d')!;
  c.translate(64, 64);
  for (let i = 0; i < 12; i++) {
    c.rotate((Math.PI * 2) / 12);
    const g = c.createLinearGradient(0, 0, 0, -64);
    g.addColorStop(0, 'rgba(255,255,255,0.9)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(-3, 0);
    c.lineTo(-(i % 2 ? 7 : 11), -64);
    c.lineTo(i % 2 ? 7 : 11, -64);
    c.lineTo(3, 0);
    c.fill();
  }
  texR = new THREE.CanvasTexture(cv);
  return texR;
}

/** Le due metà del guscio: quella di sopra vola via, quella di sotto resta nel nido. */
function creaGusci(): THREE.Mesh[] {
  const m = materiale({ color: '#fff7e6', rim: 0.5, side: THREE.DoubleSide });
  const sopra = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.42), m);
  sopra.scale.set(1, 1.3, 1);
  const sotto = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 8, 0, Math.PI * 2, Math.PI * 0.55, Math.PI * 0.45), m);
  sotto.scale.set(1, 1.3, 1);
  sopra.position.y = 0.2;
  // la metà di sotto la appoggio col fondo sul nido
  sotto.geometry.translate(0, 0.3, 0);
  return [sopra, sotto];
}

interface Abitante {
  m: ModelloAnimale;
  dati: Animale;
  meta: THREE.Vector3;
  pausa: number;
  passo: number;
  salto: number;
  ammicca: number;
  z: THREE.Sprite[];
  // cosa sta facendo tra quelle che sa fare; per il lavoro `giro` vuol dire che è in giro (consegne, visite)
  // e non alla sua postazione: in giro non si fanno i gesti del mestiere
  attivita: { id: string; tempo: number; prossimo: number; tappa?: number; giro?: boolean } | null;
  canna: THREE.Object3D | null;
  mezzo: THREE.Object3D | null; // la moto o la bici di chi lavora in giro
  eretto: number; // 0 = quattro zampe, 1 = in piedi
  /** quanto sta indietro dal suo banco (misurato sulle forme vere, vedi misuraBanco) */
  banco?: { casa: THREE.Object3D; mestiere: string | undefined; scala: number; d: number; r: number; x?: number; z?: number; rot?: number; ris?: { punto: THREE.Vector3; verso: number; banco: THREE.Vector3 } };
  amico: string | null; // con chi sta passando del tempo
  incontro: number; // secondi di chiacchierata rimasti
  prossimoBalloon: number;
  balloon: THREE.Sprite | null;
  sveglio: number; // di notte: secondi di veglia dopo una carezza
  ultimoColpo?: number; // per le scintille e i trucioli del lavoro
  latoSterza?: number; // da che parte gira intorno a quello che ha davanti
  deviazione?: THREE.Vector3 | null; // un passo di lato per girare intorno a quello che lo blocca
  fermo: number; // secondi in cui cammina senza riuscire ad avvicinarsi (bloccato da qualcosa)
  distPrima: number;
  vel: number; // velocità di adesso (parte piano, accelera, rallenta arrivando)
  usa?: THREE.Object3D | null; // la costruzione che sta usando (altalena, giostra...): quando arriva la fa muovere
  percorso?: THREE.Vector3[]; // le tappe per girare intorno a case e cose quando la strada dritta è chiusa
  percorsoPer?: THREE.Vector3; // la meta per cui è stato pensato il percorso
  prossimaStrada?: number; // secondi prima di poter ripensare la strada
  notteFermo?: number; // di notte: quante volte è rimasto bloccato tornando a casa
  inCasa?: THREE.Sprite[]; // dorme dentro la sua casa: lui non si vede, sopra il tetto salgono le «z»
  dormeQui?: { qui: THREE.Vector3; casa: THREE.Vector3 }; // non è riuscito ad arrivare alla porta: dorme qui vicino
  tentativi?: number; // quante volte è rimasto bloccato andando alla stessa meta
  stradaFineNo?: number; // fino a quando non riprova a cercare la strada a quadretti piccoli
  daPensare?: boolean; // ha una meta nuova: deve ancora guardare se la strada è libera
  velVera?: number; // quanto si è spostato davvero (se qualcosa lo trattiene le zampe rallentano)
  dovEra?: THREE.Vector3;
  metaVista?: THREE.Vector3; // l'ultima meta già controllata (vedi liberaMeta), com'era stata scelta
  metaLibera?: THREE.Vector3; // e dov'è finita dopo il controllo
  saluto?: number; // secondi in cui saluta con la zampa chi gli passa accanto
  salutoA?: string;
  prossimoSaluto?: number;
  modoIncontro?: number; // come passano il tempo due amici: 0 chiacchiere, 1 ridono, 2 ballano, 3 un abbraccio
}

/** Grandezza della radura: cresce con gli abitanti, i mestieri e le costruzioni. */
export function raggioVillaggio(s: StatoGioco): number {
  const nati = s.animali.filter((a) => a.fase !== 'uovo').length;
  const mestieri = s.animali.filter((a) => a.mestiere).length;
  // (le case sono larghe: davanti hanno la postazione di lavoro, quindi il villaggio cresce di più per ogni mestiere)
  return Math.min(26, 12 + nati * 0.6 + mestieri * 1.1 + s.edifici.length * 1.2 + (s.costruzioni?.length ?? 0) * 0.3);
}

/** Dove va ogni costruzione: [x, z, rotazione]. */
const POSTI_COSTRUZIONI: Record<string, [number, number, number]> = {
  cartello: [1.8, 8.2, -0.25],
  aiuola: [-1.9, -1.7, 0], // (prima stava sopra il nido)
  staccionata: [-2.8, 1.6, 0],
  panchina: [2.9, 0.6, -1.3],
  laghetto: [4.4, 2.6, 0],
  falo: [0, 0, 0],
  ponticello: [3.6, 2.6, Math.PI / 2 + 0.15], // attraversa il laghetto nel lato corto
  pozzo: [-4.6, -1.6, 0.6],
  torretta: [-5.6, 4.4, 0.4],
  mulino: [5.8, -3.6, -0.8],
  // grande e un po' in disparte, di lato al viale d'ingresso (poi Giada lo mette dove vuole)
  acquario: [6.4, 9.2, Math.atan2(-6.4, -9.2)],
  museo: [-6.4, 9.2, Math.atan2(6.4, -9.2)],
};

/** Le costruzioni grandi come una casa: stanno in disparte al bordo finché Giada non sceglie il posto. */
const GRANDI = new Set(['acquario', 'museo']);

/** Le costruzioni nuove (fontana, gazebo...): Giada sceglie dove metterle (vedi esterni.ts). */
const NUOVE = new Set<string>(COSTRUZIONI_NUOVE);
/** Quelle più grandi: lasciano più spazio intorno (niente fiori e cespugli addosso). */
const NUOVE_GRANDI = new Set(['gazebo', 'palco', 'serra', 'giostra', 'casaAlbero', 'faro', 'fontana']);

/**
 * Posti automatici per edifici e botteghe: un arco dietro la radura e poi i lati,
 * almeno 8 metri l'uno dall'altro (ogni casa ha la sua postazione di lavoro accanto alla porta);
 * quando non c'è più posto, un secondo giro più largo.
 * Il viale d'ingresso (davanti, verso la telecamera) resta sempre libero.
 */
export function postiCase(n: number, raggio: number): [number, number][] {
  const out: [number, number][] = [];
  // verso il bordo della radura, non in mezzo: più il villaggio è grande, più le case stanno larghe
  // (il secondo giro è 7 metri più in fuori, a cavallo del bosco: lì gli alberi si fanno da parte)
  const primo = Math.max(8, raggio - 4);
  const giri = [primo, primo + 7];
  for (const [g, d] of giri.entries()) {
    if (d < 6) continue;
    const passo = 8.4 / d; // angolo per stare a ~8,4 m di distanza
    const offset = g * passo * 0.5;
    for (let k = 0; out.length < n; k++) {
      const lato = k === 0 ? 0 : Math.ceil(k / 2) * (k % 2 ? 1 : -1);
      const a = Math.PI * 1.5 + lato * passo + offset;
      // fino a ~50° dal viale d'ingresso (che è a 90°): oltre si torna verso il davanti
      const dalViale = Math.abs(Math.atan2(Math.sin(a - Math.PI / 2), Math.cos(a - Math.PI / 2)));
      if (Math.abs(lato * passo) > Math.PI) break;
      if (dalViale < 0.9) continue;
      const x = Math.cos(a) * d, z = Math.sin(a) * d;
      if (out.some(([px, pz]) => Math.hypot(x - px, z - pz) < 8)) continue;
      out.push([x, z]);
    }
    if (out.length >= n) break;
  }
  // se proprio non c'è posto (tantissime case), si stringono sul giro esterno
  while (out.length < n) {
    const a = Math.PI * 1.5 + (out.length * 0.61) % (Math.PI * 1.4) - Math.PI * 0.7;
    out.push([Math.cos(a) * 18, Math.sin(a) * 18]);
  }
  return out;
}

const OMBRA_GIORNO = new THREE.Color(), OMBRA_NOTTE = new THREE.Color('#c8caea');

export class Scena {
  private renderer: THREE.WebGLRenderer;
  private qualita: RisoluzioneAdattiva;
  private cielo = new Cielo();
  private chiaveStelle = '';
  private thetaStelle: number | null = null;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(40, 1, 0.1, 120);
  private sole = new THREE.DirectionalLight('#fff1d6', 2.2);
  private direzioneSole = new THREE.Vector3(6, 12, 8).normalize();
  // effetti a tutto schermo (solo con la grafica piena): alone delle luci la sera ed effetto miniatura
  private composer: EffectComposer | null = null;
  private bagliore: UnrealBloomPass | null = null;
  private miniatura: ShaderPass[] = [];
  /** l'aspetto nuovo: colori, sfocatura e alone in un passaggio solo (vedi nuovo/finale.ts) */
  private finale: Finale | null = null;
  private erba: Erba | null = null;
  /** la palla, il gomitolo, le pigne: rotolano e rimbalzano (solo aspetto nuovo) */
  private sciolti: Sciolti | null = null;
  private luciSera: LuciSera | null = null;
  private sorgenti: Sorgente[] = [];
  private istanze: Istanze | null = null;
  private raggi = new Raggi();
  private atmosfera = new Atmosfera();
  /** com'è la luce adesso (la calcola luceDelGiorno) */
  private luce = { ora: 12, giorno: 1, tramonto: 0, coperto: 0 };
  private vAvanti = new THREE.Vector3();
  private tintaOmbra = new THREE.Color(1, 1, 1);
  private vSoleX = new THREE.Vector3();
  private vSoleY = new THREE.Vector3();
  private vSoleC = new THREE.Vector3();
  /** Larghezza del bordo morbido delle ombre, in metri. */
  private static MORBIDO = 0.11;
  /** Quanto si vede l'ombra tonda d'appoggio adesso (poca col sole pieno, piena col cielo coperto). */
  private ombraTonda = 1;
  private ambiente = new THREE.HemisphereLight('#bfe0ff', '#c9a27a', 1.25);
  private orologio = new THREE.Clock();
  private abitanti = new Map<string, Abitante>();
  private uova = new Map<string, THREE.Group>();
  private edifici = new Map<string, THREE.Group>();
  private botteghe = new Map<string, THREE.Group>();
  private bosco = new THREE.Group();
  /** Le cose ferme disegnate a lotti (vedi lotti.ts): molto meno lavoro per il telefono. */
  private lotti = new Lotti();
  private giaAggiornataSentieri = false;
  private castoro = new CastoroInScena();
  private acquario: AcquarioInScena | null = null;
  private museo: MuseoInScena | null = null;
  private scintilla: THREE.Group | null = null; // la cosa che brilla per terra (vedi lib/museo.ts)
  private aFunghi = new Set<string>(); // chi è nel bosco a cercare funghi
  private versoIlBosco = new Map<string, THREE.Vector3>(); // dove va chi parte per i funghi
  private gita: Gita | null = null;
  private sentieri = new SentieriInScena();
  private angoliSentieri: number[] = [];
  private lanterne: THREE.Mesh[] = [];
  private lucciole: THREE.Points;
  private corvo = creaCorvo();
  private quaderno = creaQuaderno();
  private nido = creaNido();
  private prato!: THREE.Mesh;
  private matTerreno!: THREE.MeshLambertMaterial;
  private terreno!: THREE.Mesh;
  private acquaScavata!: THREE.Mesh;
  private chiaveTerreno = '';
  private strutture = new Map<string, THREE.Object3D>();
  private grande: THREE.Object3D | null = null;
  private giaAggiornata = false;
  private fiamma: THREE.Mesh | null = null;
  private castagne = new THREE.Group();
  private esclamativo!: THREE.Sprite;
  private conRichiesta: string | null = null;
  private precipitazioni!: THREE.Points;
  private meteo: Meteo = 'sole';
  private neve = 0; // quanta neve si è posata (0-1)
  private meteoDato = false;
  private fulmine = 0;
  private pale: THREE.Group | null = null;
  private raggio = 0;
  private raggioMostrato = 5.5;
  private angolo = 0.0;
  private velAngolo = 0;
  private zoom = 1;
  private centro = new THREE.Vector3(); // punto guardato dalla telecamera
  private centroVoluto = new THREE.Vector3();
  private trascina: { x: number; y: number; mosso: number; dipinge?: boolean; ultimo?: THREE.Vector3; fila?: THREE.Vector3; ruota?: boolean; t?: number } | null = null;
  private mezzoDita: { x: number; y: number } | null = null;
  private dita = new Map<number, { x: number; y: number }>();
  private distanzaPizzico = 0;
  private angoloDita = 0;
  private raf = 0;
  private corvoParla = 0;
  private corvoAli = 0; // quanto sono aperte adesso
  private effimeri: { o: THREE.Object3D; vita: number; vel: THREE.Vector3 }[] = [];
  private resizeObs: ResizeObserver;
  onTocco: (b: Bersaglio) => void = () => {};
  // primo piano: la telecamera si avvicina a qualcosa (schiusa, riepilogo "mentre eri via")
  private cine: { segui: () => THREE.Vector3; dist: number; alt: number; guardaY: number; angolo: number; animale?: string; oggetto?: THREE.Object3D; torna?: boolean } | null = null;
  private nascostiCine = new Map<THREE.Object3D, boolean>(); // alberi e case tolti di mezzo durante il primo piano
  private morbido = 0; // secondi di passaggio dolce dopo il primo piano
  private posCam = new THREE.Vector3(0, 8, 14);
  private guardaCam = new THREE.Vector3(0, 0.6, 0);
  /** chi sta pescando in fondo al pontile, mandato da Giada (vedi pesca3d.ts) */
  pescata: Pescata | null = null;
  private trattenuti = new Set<string>(); // nati ma ancora mostrati come uova, finché non si vede la schiusa
  private ultimoStato: StatoGioco | null = null;
  private schiusaIn: {
    id: string; t: number; uovo: THREE.Group; crepe: number; alone: THREE.Sprite; raggi: THREE.Sprite; luce: THREE.PointLight;
    nato: boolean; gusci: THREE.Mesh[]; base: number; fatto: () => void; onFase?: (f: 'trema' | 'crepa' | 'luce' | 'nato') => void;
  } | null = null;
  private stelline: { o: THREE.Sprite; vita: number }[] = [];
  velocita = 1; // solo per le prove: accelera la schiusa
  // la festa di compleanno di Giada (vedi festa.ts): addobbi, torta, cappellini, fuochi
  private festa: Festa | null = null;
  // gli addobbi delle feste dell'anno (vedi feste3d.ts) e il cappello che mettono gli animali
  private addobbi: Addobbi | null = null;
  private firmaFeste = '';
  private cappelloFeste: Cappello = null;
  private buio = 0;

  // ---------- arredo ----------
  private castagno!: THREE.Group;
  private selvatici = new THREE.Group(); // sassi e albero grande dell'inizio: si possono togliere
  private arredo: Arredo = arredoVuoto();
  private aiuole = new Map<string, THREE.Group>();
  private quadri = new Map<string, THREE.Group>();
  private oggetti = new Map<string, THREE.Group>();
  private ghiande = 0;
  private chiaveBosco = '';
  private chiaveSentiero = '';
  private oggi = '';
  private selezionato: string | null = null;
  private anelloSel!: THREE.Mesh;
  private vistaAlta = 0;
  private spostando: string | null = null;
  private aiuoleCaricate = false; // oggetto trascinato col dito
  /** null = si gioca; altrimenti Giada sta arredando */
  modo: ModoArredo | null = null;
  /** materiale del sentiero (0 = gomma) */
  pennello = 1;
  /** cosa si mette in fila con lo strumento "In fila" (staccionata, siepe...) */
  tipoFila: TipoFila = 'recinto';
  /** il pezzo "fantasma" già pronto in fondo all'ultimo messo: si tocca e si mette */
  prossimaFila: Posto | null = null;
  private fantasmi = new THREE.Group();
  private tipoFantasmi = '';
  private sopraFila: Posto | null = null; // col mouse: dove andrebbe il pezzo sotto la freccia
  private zoomVoluto = 1;
  private velCentro = new THREE.Vector3(); // dopo aver trascinato la vista, continua a scivolare un poco
  private tasti = new Set<string>();
  onArredo: (e: EventoArredo) => void = () => {};

  // ---------- a piedi: la visuale in prima persona, per passeggiare e arredare da vicino ----------
  /** true = Giada cammina nel villaggio con gli occhi suoi (prima persona) */
  aPiedi = false;
  private piedi = new THREE.Vector3(); // dove sta Giada
  private imbardata = 0; // dove guarda (0 = come la telecamera di sempre con angolo 0)
  private beccheggio = -0.12; // in su e in giù
  private levetta = { x: 0, y: 0 }; // la levetta sullo schermo del telefono (x destra, y avanti)
  private passoTesta = 0; // la testa ondeggia appena camminando
  private static OCCHI = 1.45; // altezza degli occhi: una persona tra gli animali

  constructor(private canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    // risoluzione che si adatta: nitida quando si può, mai a scatti
    this.qualita = new RisoluzioneAdattiva(this.renderer);
    preparaAnisotropia(this.renderer);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    // niente tone mapping: così nebbia e cielo hanno esattamente lo stesso colore (prima gli alberi lontani sembravano fantasmi)
    this.renderer.toneMapping = THREE.NoToneMapping;

    this.scene.fog = new THREE.Fog('#a9cfe4', 60, 80);
    this.scene.add(this.ambiente, this.sole, this.sole.target, this.cielo.mesh);
    this.sole.position.set(6, 12, 8);
    // ombre vere: il sole (o la luna) proietta l'ombra di case, alberi e animali sul prato e sulle cose.
    // La "fotografia" delle ombre copre solo il pezzo di villaggio che si guarda, e segue la telecamera.
    // bordo morbido e ombra colorata: vedi ombre.ts
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.sole.castShadow = true;
    this.sole.shadow.mapSize.setScalar(colDito ? 1024 : 2048);
    this.sole.shadow.bias = -0.0006;
    this.sole.shadow.normalBias = 0.035;
    this.sole.shadow.camera.near = 1;
    this.sole.shadow.camera.far = 80;

    if (NUOVO.attivo) { this.finale = new Finale(this.renderer, this.scene, this.camera, GRAFICA.piena); this.composer = this.finale.composer; }
    else if (GRAFICA.piena) this.preparaEffetti();
    this.scene.add(this.raggi.gruppo, this.atmosfera.gruppo);

    this.costruisciFissi();
    this.scene.add(this.bosco);
    this.scene.add(this.castoro.gruppo);
    this.scene.add(this.sentieri.gruppo);
    this.lucciole = this.creaLucciole();
    this.scene.add(this.lucciole);
    this.allarga(5.5);
    this.scene.add(this.selvatici);
    this.scene.add(this.fantasmi);
    this.scene.add(this.lotti.gruppo);

    this.resizeObs = new ResizeObserver(() => this.ridimensiona());
    this.resizeObs.observe(canvas);
    this.ridimensiona();
    this.collegaInput();
    this.luceDelGiorno();
    this.ciclo();
  }

  /** Alone delle luci (bloom) ed effetto miniatura (tilt-shift): si disegna prima in un foglio a parte e poi si ritocca. */
  private preparaEffetti() {
    // il foglio è già in sRGB, come lo schermo: nebbia e colori vivi del gioco si calcolano dopo la conversione
    // (vedi materiale() in ps1.ts), quindi così vengono identici a prima; alla fine si copia e basta
    const foglio = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4, colorSpace: THREE.SRGBColorSpace });
    const c = new EffectComposer(this.renderer, foglio);
    // per three un foglio "XR" si disegna come lo schermo (in sRGB, con nebbia e colori calcolati dopo): è quello che serve
    for (const f of [c.renderTarget1, c.renderTarget2]) (f as THREE.WebGLRenderTarget & { isXRRenderTarget: boolean }).isXRRenderTarget = true;
    c.addPass(new RenderPass(this.scene, this.camera));
    // solo quello che brilla davvero (finestre accese, lanterne, falò) fa l'alone
    this.bagliore = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.7, 0.55, 0.62);
    c.addPass(this.bagliore);
    const h = new ShaderPass(HorizontalTiltShiftShader), v = new ShaderPass(VerticalTiltShiftShader);
    h.uniforms.r.value = v.uniforms.r.value = 0.5;
    this.miniatura = [h, v];
    c.addPass(h);
    c.addPass(v);
    c.addPass(new ShaderPass(CopyShader));
    this.composer = c;
  }

  // ---------- mondo ----------

  private costruisciFissi() {
    // suolo: erba e terra mescolate in coordinate del mondo (niente piastrelle che si ripetono)
    this.matTerreno = NUOVO.attivo ? materialeTerrenoNuovo() : materialeTerreno();
    terrenoMuse(this.matTerreno); // PROVA (?muse): prato e sentieri dipinti da Muse
    // il prato lontano (quadri da 2,5 m) ha un buco in mezzo: lì c'è il terreno che Giada modella con la pala
    // (un vertice ogni mezzo metro), così si possono scavare laghetti e alzare montagnole
    const lontano = new THREE.PlaneGeometry(240, 240, 96, 96);
    const idx = lontano.index!.array, tenuti: number[] = [];
    const pv = lontano.attributes.position;
    const mezzo = LATO_TERRENO / 2;
    for (let q = 0; q < idx.length; q += 6) {
      const tri = [idx[q], idx[q + 1], idx[q + 2], idx[q + 3], idx[q + 4], idx[q + 5]];
      const cx = tri.reduce((a, v) => a + pv.getX(v), 0) / 6, cy = tri.reduce((a, v) => a + pv.getY(v), 0) / 6;
      if (Math.abs(cx) < mezzo && Math.abs(cy) < mezzo) continue;
      tenuti.push(...tri);
    }
    lontano.setIndex(tenuti);
    this.prato = new THREE.Mesh(lontano, this.matTerreno);
    this.prato.rotation.x = -Math.PI / 2;
    this.scene.add(this.prato);
    this.terreno = new THREE.Mesh(new THREE.PlaneGeometry(LATO_TERRENO, LATO_TERRENO, N_TERRENO, N_TERRENO), this.matTerreno);
    this.terreno.rotation.x = -Math.PI / 2;
    this.scene.add(this.terreno);
    if (NUOVO.attivo) { this.erba = new Erba(GRAFICA.piena); this.scene.add(this.erba.mesh); this.sciolti = new Sciolti([['palla', 2.9, 3.4], ['gomitolo', -2.6, 3.1], ['pigna', 5.2, -3.4], ['pigna', 5.6, -3.1], ['pigna', -6.2, 2.2], ['pigna', -5.1, -5.4], ['pigna', 3.3, 7.6]]); this.scene.add(this.sciolti.gruppo); this.istanze = new Istanze(); this.scene.add(this.istanze.gruppo); this.luciSera = new LuciSera(this.scene, GRAFICA.piena ? 4 : 2); }
    // l'acqua dei laghetti scavati: un velo appena sotto il prato, si vede solo dove il terreno è più basso
    this.acquaScavata = new THREE.Mesh(
      new THREE.PlaneGeometry(LATO_TERRENO, LATO_TERRENO, 60, 60),
      materiale({ color: '#4f9fd4', emissive: '#2a6f9a', emissiveIntensity: 0.25, rim: 0.6 }),
    );
    this.acquaScavata.rotation.x = -Math.PI / 2;
    this.acquaScavata.position.y = LIVELLO_ACQUA + 0.02;
    this.acquaScavata.visible = false;
    this.acquaScavata.raycast = () => {};
    this.scene.add(this.acquaScavata);

    // all'inizio la radura è selvatica: qualche sasso e un tronco caduto
    for (const [x, z, s] of [[3.4, -1.2, 0.6], [-2.2, -3.0, 0.45], [2.4, 3.6, 0.5], [-4.6, 3.2, 0.7]]) {
      const sasso = creaSasso(s);
      sasso.position.set(x, sasso.position.y, z);
      this.selvatici.add(sasso);
    }

    // (il grande albero è la tana dei piccoli: non si abbatte)
    const grande = creaAlbero(1.5, 2);
    grande.position.set(-4.5, 0, -0.1); // un passo più in là: la staccionata del nido non ci entra dentro
    this.scene.add(grande);

    // anello giallo sotto la cosa scelta quando si arreda
    this.anelloSel = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.15, 32), new THREE.MeshBasicMaterial({ color: '#ffd166', transparent: true, opacity: 0.9, depthWrite: false }));
    this.anelloSel.rotation.x = -Math.PI / 2;
    this.anelloSel.position.y = 0.05;
    this.anelloSel.visible = false;
    this.anelloSel.raycast = () => {};
    this.scene.add(this.anelloSel);
    this.nido.scale.setScalar(1.3);
    this.nido.position.set(-2.8, 0, 1.6);
    this.scene.add(this.nido);
    // sotto il grande albero c'è la tana dei piccoli: toccando l'albero o il nido si sbircia dentro
    this.grande = grande;
    grande.userData.bersaglio = { tipo: 'nido' };
    this.nido.userData.bersaglio = { tipo: 'nido' };
    const porticina = new THREE.Group();
    porticina.add(new THREE.Mesh(new THREE.CircleGeometry(0.15, 18), mat('#4a3020', { rim: 0 })));
    const tondo = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.025, 6, 18), mat('#a8703e'));
    porticina.add(tondo);
    const pomello = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), mat('#f2c94c'));
    pomello.position.set(0.08, 0, 0.02);
    porticina.add(pomello);
    porticina.scale.y = 1.25;
    const fuori = NUOVO.attivo ? 0.215 : 0.235;
    porticina.position.set(Math.sin(0.6) * fuori, 0.17, Math.cos(0.6) * fuori);
    porticina.rotation.y = 0.6;
    grande.add(porticina);

    this.corvo.gruppo.position.set(-1.7, 0, 3.5);
    this.corvo.gruppo.rotation.y = 0.4;
    this.corvo.gruppo.userData.bersaglio = { tipo: 'corvo' };
    this.scene.add(this.corvo.gruppo);
    this.quaderno.position.set(1.6, 0, 3.7);
    this.quaderno.rotation.y = -0.3;
    this.quaderno.userData.bersaglio = { tipo: 'quaderno' };
    this.scene.add(this.quaderno);
    const brilla = spriteTesto('✎', '#ffe08a');
    brilla.scale.setScalar(0.5);
    brilla.position.set(0, 1.4, 0);
    brilla.name = 'brilla';
    this.quaderno.add(brilla);

    // il castagno: le castagne mature cadono qui sotto e si raccolgono toccandole
    const castagno = creaCastagno();
    castagno.position.set(POSTO_CASTAGNO[0], 0, POSTO_CASTAGNO[1]);
    this.castagno = castagno;
    this.scene.add(castagno);
    this.castagne.position.copy(castagno.position);
    this.castagne.userData.bersaglio = { tipo: 'castagne' };
    this.scene.add(this.castagne);

    // il "!" sopra chi ha una richiesta
    this.esclamativo = spriteTesto('!', '#ffd166');
    this.esclamativo.scale.setScalar(0.55);
    this.esclamativo.visible = false;
    this.scene.add(this.esclamativo);

    // pioggia e neve: particelle in una scatola intorno alla telecamera
    const n = 900;
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) pos.set([(Math.random() - 0.5) * 30, Math.random() * 14, (Math.random() - 0.5) * 30], i * 3);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.precipitazioni = new THREE.Points(g, new THREE.PointsMaterial({ color: '#cfe4ff', size: 0.07, transparent: true, opacity: 0.85, depthWrite: false, map: puntoTondo() }));
    this.precipitazioni.visible = false;
    this.precipitazioni.frustumCulled = false;
    this.scene.add(this.precipitazioni);
  }

  // ---------- meteo ----------

  /** Cambia il tempo che fa: lo chiama la schermata ogni volta che serve. */
  impostaMeteo(m: Meteo) {
    // entrando nel villaggio mentre nevica, la neve c'è già; poi si posa e si scioglie piano
    if (!this.meteoDato) this.neve = m === 'neve' ? 1 : 0;
    this.meteoDato = true;
    if (m === this.meteo) return;
    this.meteo = m;
    const p = this.precipitazioni.material as THREE.PointsMaterial;
    this.precipitazioni.visible = m === 'pioggia' || m === 'temporale' || m === 'neve';
    p.size = m === 'neve' ? 0.16 : 0.07;
    p.color.set(m === 'neve' ? '#ffffff' : '#b9d4f0');
    this.luceDelGiorno();
  }

  private aggiornaPrecipitazioni(dt: number, t: number) {
    if (!this.precipitazioni.visible) return;
    const pos = this.precipitazioni.geometry.getAttribute('position') as THREE.BufferAttribute;
    const neve = this.meteo === 'neve';
    const vel = neve ? 1.2 : this.meteo === 'temporale' ? 16 : 11;
    for (let i = 0; i < pos.count; i++) {
      let y = pos.getY(i) - vel * dt;
      let x = pos.getX(i);
      if (neve) x += Math.sin(t * 0.8 + i) * dt * 0.4;
      else x += dt * (this.meteo === 'temporale' ? 2.5 : 0.8); // pioggia un po' obliqua
      if (y < 0) {
        y += 14;
        x = (Math.random() - 0.5) * 30;
      }
      pos.setXYZ(i, x, y, pos.getZ(i));
    }
    pos.needsUpdate = true;
    this.precipitazioni.position.set(this.centro.x, 0, this.centro.z);
  }

  // ---------- castagne e richieste ----------

  private aggiornaCastagne(n: number) {
    while (this.castagne.children.length > n) this.castagne.remove(this.castagne.children[this.castagne.children.length - 1]);
    while (this.castagne.children.length < n) {
      const i = this.castagne.children.length;
      const c = creaCastagna();
      const a = i * 2.4, r = 0.9 + (i % 3) * 0.35;
      c.position.set(Math.cos(a) * r, c.position.y, Math.sin(a) * r);
      c.rotation.y = i;
      this.castagne.add(c);
    }
  }

  /** Le castagne volano via quando Giada le raccoglie. */
  raccolte() {
    for (const c of [...this.castagne.children]) {
      const p = c.getWorldPosition(new THREE.Vector3());
      this.castagne.remove(c);
      c.position.copy(p);
      this.scene.add(c);
      this.effimeri.push({ o: c, vita: 0.9, vel: new THREE.Vector3((Math.random() - 0.5) * 2, 4 + Math.random() * 2, (Math.random() - 0.5) * 2) });
    }
  }

  /** Ricostruisce il bosco intorno alla radura quando il villaggio si allarga. */
  private allarga(r: number) {
    const arrotondato = Math.round(r * 2) / 2;
    const occupati = this.occupati();
    const chiave = arrotondato + '|' + this.angoliSentieri.join(',') + '|' + JSON.stringify(this.arredo.tolti) + '|' + this.oggi + '|' + this.chiaveTerreno.length + '|' + occupati.map(([x, z, d]) => `${x.toFixed(1)},${z.toFixed(1)},${d}`).join(';');
    if (chiave === this.chiaveBosco) return;
    this.chiaveBosco = chiave;
    r = arrotondato;
    this.raggio = arrotondato;
    // le piante già prese a colpi (sotto l'accetta, o lasciate a metà) restano proprio loro: non si rifanno,
    // altrimenti sparirebbero da sotto l'accetta con i colpi già dati
    const tenute = this.bosco.children.filter((o) => o.userData.colpiDati || this.tagli.some((t) => t.aperto && t.bersaglio === o));
    this.bosco.clear();
    // dove Giada ha tolto qualcosa non ricresce niente
    // dove passano i sentieri verso i posti lontani il bosco si apre
    // (dove è stato abbattuto qualcosa resta libero a lungo: GIORNI_RICRESCITA giorni)
    const attivi = this.arredo.tolti.filter((t) => toltoAncora(t, this.oggi));
    const tolto = (x: number, z: number, d = 0.9) => attivi.some((t) => Math.hypot(x - t[0], z - t[1]) < spazioTolto(t, d)) || sulSentiero(this.angoliSentieri, x, z, r - 1.2, 1.5 + d * 0.6);
    // dove c'è già qualcosa (case con i loro attrezzi, costruzioni, il nido...) la natura si fa da parte
    const piazzate = this.improntePiazzate(true);
    const sopra = (x: number, z: number, r: number) => piazzate.some((i) => !!spintaFuori(x, z, r + 0.1, i));
    for (const o of this.selvatici.children) {
      const hy = this.altezza(o.position.x, o.position.z);
      o.userData.y0 ??= o.position.y;
      o.position.y = (o.userData.y0 as number) + hy;
      o.visible = !tolto(o.position.x, o.position.z, 1.2) && !sopra(o.position.x, o.position.z, 0.45) && hy > LIVELLO_ACQUA + 0.04;
    }
    for (const o of tenute) {
      const sotto = this.tagli.some((t) => t.bersaglio === o);
      if (sotto || (!tolto(o.position.x, o.position.z, 0.9) && !sopra(o.position.x, o.position.z, 0.45))) this.bosco.add(o);
    }
    const cePianta = (x: number, z: number, d: number) => this.bosco.children.some((o) => tenute.includes(o) && Math.hypot(o.position.x - x, o.position.z - z) < d);
    const varchi: [number, number, number, number][] = [];
    for (const [, b] of this.botteghe) {
      const d = Math.hypot(b.position.x, b.position.z);
      if (d > r - 1) varchi.push([b.position.x, b.position.z, (b.position.x / d) * (r - 1), (b.position.z / d) * (r - 1)]);
    }
    let k = 0;
    for (let anello = 0; anello < 3; anello++) {
      const ra = r + 1.5 + anello * 2.6;
      const n = Math.round(ra * 1.9);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + anello * 0.37;
        // varco per il viale d'ingresso
        if (anello === 0 && Math.abs(Math.atan2(Math.sin(a - Math.PI / 2), Math.cos(a - Math.PI / 2))) < 0.22) continue;
        const vicino = anello === 0;
        const pino = (i + anello) % 3 === 0;
        const albero = pino ? creaPino(0.95 + ((i * 7) % 5) * 0.12, vicino) : creaAlbero(0.9 + ((i * 5) % 4) * 0.12, k++, vicino);
        albero.userData.pino = pino;
        const jitter = ((i * 13) % 7) / 10 - 0.3;
        const x = Math.cos(a) * (ra + jitter), z = Math.sin(a) * (ra + jitter);
        if (tolto(x, z, 1.7)) continue; // lo spazio di un albero abbattuto resta libero davvero
        if (cePianta(x, z, 1) || this.tagli.some((tg) => Math.hypot(tg.bersaglio.position.x - x, tg.bersaglio.position.z - z) < 1)) continue; // quello che si sta tagliando
        if (this.altezza(x, z) < LIVELLO_ACQUA + 0.05) continue;
        // niente alberi sopra le case (e le loro postazioni) che stanno al limite del bosco
        if (occupati.some(([px, pz, d]) => d >= 3 && Math.hypot(x - px, z - pz) < d + 0.4)) continue;
        // né il tronco né la chioma dentro una casa, e intorno resta lo spazio per girarle attorno a testa alta
        const chioma = 1.25 * albero.scale.x;
        if (sopra(x, z, chioma + 1.2)) continue;
        // dalle case al limite del bosco si arriva alla radura senza passare tra i rami
        if (varchi.some(([ax, az, bx, bz]) => { const ux = bx - ax, uz = bz - az, t = THREE.MathUtils.clamp(((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz || 1), 0, 1); return Math.hypot(x - ax - ux * t, z - az - uz * t) < chioma + 1.5; })) continue;
        albero.position.set(x, 0, z);
        albero.rotation.y = i;
        albero.userData.cosa = 'albero';
        this.bosco.add(albero);
      }
    }
    // natura selvatica: fiori, ciuffi d'erba alta, cespugli con bacche, funghi, tronchi caduti, sassi
    // (lontano dal centro e dai posti delle costruzioni, sempre negli stessi punti)
    const libero = (x: number, z: number) =>
      Math.hypot(x, z) > 3.2 && !tolto(x, z, 0.7) && occupati.every(([px, pz, d]) => Math.hypot(x - px, z - pz) > d) && !this.suSentiero(x, z) && !sopra(x, z, 0.55);
    const colori = ['#ff8fb1', '#ffd166', '#ffffff', '#b39ddb', '#ff7b6b', '#8fd3ff'];
    const area = r * r;
    const grosse: [number, number, number][] = this.bosco.children.filter((c) => c.userData.cosa === 'albero').map((c) => [c.position.x, c.position.z, 0.45]);
    const metti = (n: number, f: (i: number) => THREE.Object3D, seme: number, min = 3.2) => {
      for (let i = 0; i < n; i++) {
        const a = (i + seme) * 2.39996, d = min + (((i * 37 + seme * 11) % 100) / 100) * (r - min - 0.5);
        const x = Math.cos(a) * d, z = Math.sin(a) * d;
        if (!libero(x, z) || cePianta(x, z, 0.3)) continue;
        // e le cose della natura non si mettono una dentro l'altra (un sasso dentro un cespuglio)
        const rr = seme === 3 ? 0.55 : seme === 5 ? 0.9 : seme === 6 ? 0.45 : 0;
        if (rr && grosse.some(([gx, gz, gr]) => Math.hypot(x - gx, z - gz) < rr + gr)) continue;
        if (rr) grosse.push([x, z, rr]);
        const hy = this.altezza(x, z);
        if (hy < LIVELLO_ACQUA + 0.04) continue; // nell'acqua niente fiori né sassi
        const o = f(i);
        o.userData.cosa = seme === 3 || seme === 5 ? 'cespuglio' : seme === 6 ? 'sasso' : 'piccolo';
        o.position.set(x, o.position.y + hy, z);
        o.rotation.y = i * 1.7;
        this.bosco.add(o);
      }
    };
    // (prima era tutto troppo fitto: meno fiori e ciuffi sparsi, così c'è spazio per arredare)
    metti(Math.round(area * 0.11), (i) => { const f = creaFiore(colori[i % colori.length]); f.scale.setScalar(1 + (i % 3) * 0.2); return f; }, 1);
    metti(Math.round(area * (MUSE.attivo || NUOVO.attivo ? 0.2 : 0.06)), (i) => creaCiuffo(0.9 + (i % 4) * 0.2), 2); // nella prova di Muse il prato è più folto
    metti(Math.round(area * 0.025), (i) => creaCespuglio(0.8 + (i % 3) * 0.25, i), 3, 5);
    metti(Math.round(area * 0.02), (i) => creaFungo(1 + (i % 3) * 0.4), 4, 4);
    metti(Math.round(area * 0.012), () => creaTronco(), 5, 6);
    metti(Math.round(area * 0.02), (i) => creaSasso(0.4 + (i % 4) * 0.15), 6, 4);
  }

  private creaLucciole(): THREE.Points {
    const n = 60;
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, r = 1 + Math.random() * 10;
      pos.set([Math.cos(a) * r, 0.4 + Math.random() * 2, Math.sin(a) * r], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return new THREE.Points(g, new THREE.PointsMaterial({ color: '#fff3a0', size: 0.16, transparent: true, opacity: 0, depthWrite: false, map: puntoTondo() }));
  }

  // ---------- stato del gioco → scena ----------

  /** Mette nella radura una costruzione comprata con le ghiande. */
  private metti(id: string, s: StatoGioco, nuova: boolean) {
    if (this.strutture.has(id)) return;
    let g: THREE.Object3D | null = null;
    const pos = POSTI_COSTRUZIONI[id];
    switch (id) {
      case 'sentiero':
        (this.matTerreno.userData.uniform as { uSentiero: { value: number } }).uSentiero.value = 1;
        g = new THREE.Group();
        break;
      case 'cartello': g = creaCartello(s.nomeVillaggio); break;
      case 'aiuola': g = creaAiuola(); break;
      case 'staccionata': g = creaStaccionata(1.55); break;
      case 'lanterne': {
        g = new THREE.Group();
        for (const [x, z] of [[-0.95, 3.4], [0.95, 3.4], [-2.6, -0.6], [2.6, -0.6], [-0.95, 6.5], [0.95, 6.5]]) {
          const l = creaLanterna();
          l.gruppo.position.set(x, 0, z);
          g.add(l.gruppo);
          this.lanterne.push(l.luce);
        }
        this.luceDelGiorno();
        break;
      }
      case 'panchina': g = creaPanchina(); break;
      case 'laghetto': g = creaLaghetto(); g.userData.bersaglio = { tipo: 'laghetto' }; break;
      case 'falo': { const f = creaFalo(); g = f.gruppo; this.fiamma = f.fiamma; break; }
      case 'ponticello': g = creaPonticello(); break;
      case 'pozzo': g = creaPozzo(); break;
      case 'torretta': g = creaTorretta(); break;
      case 'mulino': { const m = creaMulino(); g = m.gruppo; this.pale = m.pale; break; }
      case 'acquario': { this.acquario = new AcquarioInScena(); g = this.acquario.gruppo; g.userData.bersaglio = { tipo: 'acquario' }; break; }
      case 'museo': { this.museo = new MuseoInScena(); g = this.museo.gruppo; g.userData.bersaglio = { tipo: 'museo' }; break; }
      default: if (NUOVE.has(id)) g = creaCostruzioneNuova(id);
    }
    if (!g) return;
    if (pos) {
      g.position.set(pos[0], 0, pos[1]);
      g.rotation.y = pos[2];
    }
    if (!FISSE.has(id)) g.userData.chiave = 'c:' + id;
    this.strutture.set(id, g);
    this.scene.add(g);
    if (nuova && id !== 'sentiero') {
      g.scale.setScalar(0.01);
      g.userData.cresce = 0;
      this.coriandoli(g.position.clone().setY(1), ['#f2c94c', '#ffffff', '#8fd3ff']);
    }
  }

  aggiorna(s: StatoGioco) {
    this.arredo = s.arredo ?? arredoVuoto();
    this.oggi = s.ultimoAccesso;
    this.ghiande = s.ghiande;
    this.ultimoStato = s;
    this.aggiornaCastagne(s.castagneMature ?? 0);
    // le costellazioni disegnate con l'astronomo: nel cielo, davanti a dove guarda la telecamera all'inizio
    const stelle = s.botteghe?.stelle ?? [];
    const chiave = stelle.map((c) => c.forma + c.data).join();
    if (chiave !== this.chiaveStelle) {
      this.chiaveStelle = chiave;
      if (this.thetaStelle === null) {
        const f = this.camera.getWorldDirection(new THREE.Vector3());
        this.thetaStelle = Math.atan2(f.z, f.x);
      }
      this.cielo.costellazioni(stelle, this.thetaStelle);
    }
    this.conRichiesta = s.richiesta?.animale ?? null;
    const primaVolta = this.strutture.size === 0 && !this.giaAggiornata;
    for (const c of s.costruzioni) this.metti(c.id, s, !primaVolta);
    this.giaAggiornata = true;
    const visti = new Set<string>();
    s.animali.forEach((a, i) => {
      visti.add(a.id);
      if (a.fase === 'uovo' || this.trattenuti.has(a.id)) {
        this.togliAbitante(a.id);
        if (!this.uova.has(a.id)) {
          const u = creaUovo(COLORE_VIRTU[REGOLE.specieVirtu[a.specie]]);
          u.position.set(this.nido.position.x, 0.06, this.nido.position.z);
          u.userData.bersaglio = { tipo: 'uovo', id: a.id };
          this.uova.set(a.id, u);
          this.scene.add(u);
        }
        return;
      }
      const uovo = this.uova.get(a.id);
      if (uovo) {
        this.scene.remove(uovo);
        this.uova.delete(a.id);
        if (this.schiusaIn?.id !== a.id) this.coriandoli(uovo.position.clone().setY(0.6), ['#ffd166', '#ff8fb1', '#7ccf6a', '#8fd3ff']);
      }
      let ab = this.abitanti.get(a.id);
      if (!ab) {
        const m = creaAnimale(a, !!defMestiere(a.mestiere) && !a.addormentato && this.momento() === 'lavoro');
        const pos = uovo?.position ?? new THREE.Vector3(Math.cos(i * 2.1) * 2.5, 0, Math.sin(i * 2.1) * 2.5);
        m.gruppo.position.set(pos.x, 0, pos.z);
        m.gruppo.userData.bersaglio = { tipo: 'animale', id: a.id };
        this.scene.add(m.gruppo);
        ab = {
          m, dati: a, meta: this.puntoCasuale(), pausa: 1 + Math.random() * 2, passo: Math.random() * 6, salto: uovo ? 1 : 0,
          ammicca: Math.random() * 4, z: [], eretto: 0, amico: null, incontro: 0, prossimoBalloon: 0, balloon: null,
          attivita: null, canna: null, mezzo: null, sveglio: 0, fermo: 0, distPrima: 0, vel: 0,
        };
        this.abitanti.set(a.id, ab);
      }
      ab.dati = a;
      // crescendo cambia il modello (corna, unghie, orecchie) e arrivano i vestiti: lo rifacciamo
      this.rifaiSeServe(ab);
      aggiornaMestiere(ab.m, a.mestiere);
      this.aggiornaSonno(ab);

      // chi ha un mestiere si costruisce la sua casa ai margini della radura: forma della sua specie,
      // colori della sua emozione, e crescendo la abbellisce
      if (a.mestiere) {
        const emo = a.emozione ?? emozioneDellaPagina(null, a);
        const livello = a.livelloCasa ?? 1;
        // i vasi fatti al tornio con Giada restano fuori, sullo scaffale del vasaio
        const vasi = a.mestiere === 'vasaio' ? s.botteghe?.vasi?.[a.id] ?? [] : [];
        const firma = `${a.specie}|${emo}|${a.fase}|${a.mestiere}|${livello}|${(a.ampliamenti ?? []).join(',')}|${vasi.length}:${vasi.at(-1)?.data ?? ''}`;
        const vecchia = this.botteghe.get(a.id);
        if (!vecchia || vecchia.userData.firma !== firma) {
          const b = creaCasaAnimale(a.specie, emo, a.fase, a.mestiere, livello, a.ampliamenti ?? [], vasi.length ? (g, fronte) => g.add(creaVasiFuori(vasi, geometriaVaso, fronte)) : undefined);
          b.userData.livello = livello;
          // quanto spazio prende la casa (per non passarci attraverso): la sagoma, più la stanza in più
          b.userData.ingombroCasa = (SAGOMA_CASA[a.specie]?.mezza ?? 1.1) + 0.15 + (livello >= 3 ? 0.35 : 0);
          b.userData.bersaglio = { tipo: 'bottega', id: a.id };
          b.userData.firma = firma;
          if (vecchia) {
            b.position.copy(vecchia.position);
            b.rotation.copy(vecchia.rotation);
            this.scene.remove(vecchia);
            // casa migliorata da Giada: festa di coriandoli
            if (livello > ((vecchia.userData.livello as number) ?? 1)) this.coriandoli(b.position.clone().setY(2), ['#ffd166', '#ff8fb1', '#7ccf6a', '#ffffff']);
          } else if (this.giaAggiornata) this.coriandoli(new THREE.Vector3(0, 1, 0), ['#f2c94c', '#ffffff']);
          this.botteghe.set(a.id, b);
          this.scene.add(b);
        }
      }
    });
    for (const id of [...this.abitanti.keys()]) if (!visti.has(id)) this.togliAbitante(id);
    this.sistemaUova();

    // posti degli edifici e delle botteghe: ben distanziati, dietro e ai lati della radura (mai sul viale d'ingresso)
    const raggio = raggioVillaggio(s);
    const posti = [...s.edifici.map((e) => 'e:' + e.tipo), ...[...this.botteghe.keys()].map((id) => 'b:' + id)];
    // chi ha già un posto (scelto da Giada o fissato) resta lì; le case nuove cercano un posto libero,
    // lontano dalle altre, senza far spostare quelle che ci sono già
    const presi: [number, number][] = posti.filter((k) => this.arredo.posti[k]).map((k) => [this.arredo.posti[k].x, this.arredo.posti[k].z]);
    for (const [id, d] of Object.entries(POSTI_COSTRUZIONI)) if (this.strutture.has(id) && !GRANDI.has(id)) presi.push([this.arredo.posti['c:' + id]?.x ?? d[0], this.arredo.posti['c:' + id]?.z ?? d[1]]);
    // l'acquario e il museo sono grandi: finché Giada non sceglie, stanno in disparte al bordo della radura, come una casa
    const postiGrandi = new Map<string, Posto>();
    for (const id of GRANDI) {
      if (!this.strutture.has(id)) continue;
      const pa = this.arredo.posti['c:' + id];
      if (pa) presi.push([pa.x, pa.z]);
      else {
        const [x, z] = postiCase(posti.length + 40, raggio).find(([x, z]) => presi.every(([px, pz]) => Math.hypot(x - px, z - pz) > 9.5)) ?? [POSTI_COSTRUZIONI[id][0], POSTI_COSTRUZIONI[id][1]];
        postiGrandi.set(id, { x, z, r: Math.atan2(-x, -z) });
        presi.push([x, z]);
      }
    }
    const candidati = postiCase(posti.length + 30, raggio);
    const automatici = posti.map(() => [0, 0] as [number, number]);
    posti.forEach((k, i) => {
      if (this.arredo.posti[k]) return;
      const libero = candidati.find(([x, z]) => presi.every(([px, pz]) => Math.hypot(x - px, z - pz) > 7.8)) ?? candidati[i];
      automatici[i] = libero;
      presi.push(libero);
    });
    posti.forEach((k, i) => {
      let g: THREE.Group;
      if (k.startsWith('e:')) {
        const tipo = k.slice(2);
        let e3 = this.edifici.get(tipo);
        if (!e3) {
          e3 = tipo === 'chiosco' ? creaChiosco() : creaPiazzaMusica();
          e3.userData.bersaglio = { tipo: 'edificio', tipo_edificio: tipo };
          this.edifici.set(tipo, e3);
          this.scene.add(e3);
        }
        g = e3;
        const e = s.edifici.find((x) => x.tipo === tipo)!;
        g.userData.storto = e.stato === 'fermo' ? 0.04 : 0;
      } else g = this.botteghe.get(k.slice(2))!;
      g.userData.chiave = k;
      const [x, z] = automatici[i];
      this.posiziona(g, k, { x, z, r: Math.atan2(-x, -z) });
      g.rotation.z = (g.userData.storto as number) ?? 0;
    });

    // cose di Giada: il castagno, le costruzioni spostate, le aiuole, i quadretti, il sentiero
    this.castagno.userData.chiave = 'castagno';
    this.posiziona(this.castagno, 'castagno', { x: POSTO_CASTAGNO[0], z: POSTO_CASTAGNO[1], r: 0 });
    this.castagne.position.copy(this.castagno.position);
    for (const [id, g] of this.strutture) {
      if (FISSE.has(id)) continue;
      const d = POSTI_COSTRUZIONI[id] ?? this.postoAutomatico(id, raggio);
      // il ponticello segue il laghetto, se non l'ha spostato a parte
      const base = postiGrandi.get(id) ?? (id === 'ponticello' && this.arredo.posti['c:laghetto'] && !this.arredo.posti['c:ponticello']
        ? { ...this.arredo.posti['c:laghetto'], r: this.arredo.posti['c:laghetto'].r + Math.PI / 2 + 0.15 } : { x: d[0], z: d[1], r: d[2] });
      this.posiziona(g, 'c:' + id, base);
    }
    this.aggiornaAiuole();
    this.aggiornaQuadri();
    this.aggiornaOggetti();
    this.aggiornaSentiero(s);
    this.raggio = Math.max(this.raggio, Math.round(raggio * 2) / 2);
    this.aggiornaTerreno();
    this.risolviPosti();
    // sulle montagnole le cose stanno sopra, non dentro
    for (const [k, g] of this.cosePiazzate()) if (!k.startsWith('lanterna') && g.parent === this.scene) g.position.y = Math.max(0, this.altezza(g.position.x, g.position.z));
    // i sentieri verso i posti lontani scoperti dal castoro (dove non c'è una casa davanti)
    const scoperti = biomiScoperti(s);
    const angoli = this.angoliPerSentieri(scoperti);
    this.angoliSentieri = scoperti.map((b) => angoli.get(b.id)!);
    this.allarga(raggio);
    const nuovi = this.sentieri.aggiorna(scoperti, this.raggio, angoli);
    if (this.giaAggiornataSentieri) for (const b of nuovi) { const p = this.sentieri.portale(b.id); if (p) this.coriandoli(p.getWorldPosition(new THREE.Vector3()).setY(2.4), ['#f2c94c', '#ffffff', b.colore]); }
    this.giaAggiornataSentieri = true;
    this.acquario?.aggiornaPesci(s.acquario?.pesci ?? []);
    this.aggiornaScintilla(s);
    this.aggiornaFunghi(s);
    this.castoro.aggiorna(s.castoro, s.ultimoAccesso, this.bosco, this.raggio);
  }

  /**
   * Il primo posto di una costruzione nuova, finché Giada non sceglie: a metà tra il centro e le case,
   * in una direzione sua (sempre la stessa); se lì c'è già qualcosa, risolviPosti() la fa scivolare di lato.
   */
  private postoAutomatico(id: string, raggio: number): [number, number, number] {
    const a = ((hash(id) % 360) / 180) * Math.PI;
    const d = THREE.MathUtils.clamp(raggio * 0.55, 4.5, raggio - 3);
    const x = Math.round(Math.cos(a) * d * 2) / 2, z = Math.round(Math.sin(a) * d * 2) / 2;
    return [x, z, Math.atan2(-x, -z)];
  }

  /** Altezza del prato in (x, z): sopra zero le montagnole, sotto i laghetti scavati. */
  altezza(x: number, z: number): number {
    if (Math.abs(x) >= LATO_TERRENO / 2 || Math.abs(z) >= LATO_TERRENO / 2) return 0;
    return altezzaTerreno(this.arredo.terreno, x, z);
  }

  /** C'è acqua (un laghetto scavato da Giada) in (x, z)? */
  inAcqua(x: number, z: number): boolean {
    return conAcqua(this.arredo, x, z);
  }

  /** Dove si può usare la pala: dentro la radura, non sotto case, costruzioni, nido, castagno... */
  liberoPerPala(x: number, z: number): boolean {
    if (Math.hypot(x, z) > this.raggio - 0.5) return false;
    const piazzate = this.chiaveImpronte === this.chiaveTerreno + this.chiaveBosco ? this.improntePala : (this.improntePala = this.improntePiazzate(true), this.chiaveImpronte = this.chiaveTerreno + this.chiaveBosco, this.improntePala);
    return !piazzate.some((i) => !!spintaFuori(x, z, 0.45, i));
  }
  private improntePala: Impronta[] = [];
  private chiaveImpronte = '';

  /** Rifà le altezze del terreno vicino (e l'acqua dei laghetti scavati) quando Giada usa la pala. */
  private aggiornaTerreno() {
    const t = this.arredo.terreno ?? {};
    const acqua = this.arredo.acqua ?? {};
    const chiave = Object.keys(t).length + ':' + JSON.stringify(t) + '|' + Object.keys(acqua).length + ':' + Object.keys(acqua).join(';');
    if (chiave === this.chiaveTerreno) return;
    this.chiaveTerreno = chiave;
    this.chiaveImpronte = '';
    const geo = this.terreno.geometry as THREE.PlaneGeometry;
    const pos = geo.attributes.position;
    for (let v = 0; v < pos.count; v++) {
      // il piano è girato: la sua y è la -z del mondo, la sua z è l'altezza
      const i = Math.round(pos.getX(v) / PASSO_TERRENO), j = Math.round(-pos.getY(v) / PASSO_TERRENO);
      pos.setZ(v, (t[`${i},${j}`] ?? 0) / 100);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
    // l'acqua: un quadretto per ogni quadretto di terreno che tocca un vertice dove Giada l'ha versata
    // (sotto il prato non si vede: compare solo nelle buche)
    const celle = new Set<string>();
    for (const k of Object.keys(acqua)) {
      const [i, j] = k.split(',').map(Number);
      for (const [di, dj] of [[0, 0], [-1, 0], [0, -1], [-1, -1]]) celle.add(`${i + di},${j + dj}`);
    }
    const vert: number[] = [];
    const y = LIVELLO_ACQUA + 0.02, P = PASSO_TERRENO;
    for (const c of celle) {
      const [i, j] = c.split(',').map(Number);
      const x0 = i * P, z0 = j * P, x1 = x0 + P, z1 = z0 + P;
      vert.push(x0, y, z0, x0, y, z1, x1, y, z0, x1, y, z0, x0, y, z1, x1, y, z1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(vert, 3));
    g.computeVertexNormals();
    this.acquaScavata.geometry.dispose();
    this.acquaScavata.geometry = g;
    this.acquaScavata.rotation.x = 0;
    this.acquaScavata.position.y = 0;
    this.acquaScavata.visible = vert.length > 0;
    this.chiaveBosco = ''; // i fiori e i sassi seguono il terreno (e nell'acqua non ci sono)
    this.ostacoliTra = 0;
  }

  /**
   * Le uova nel nido una accanto all'altra, mai una dentro l'altra: una in mezzo, le altre in cerchio;
   * se sono tante si fanno un po' più piccole (il nido è uno solo).
   */
  private sistemaUova() {
    const uova = [...this.uova.values()].filter((u) => u !== this.schiusaIn?.uovo);
    const n = uova.length;
    if (!n) return;
    const largo = 0.62; // un uovo è largo 0,6 m
    const dentro = 0.62 * this.nido.scale.x; // il fondo del nido, fino al bordo di paglia
    // quante ne stanno sul giro intorno a quella in mezzo
    const giro = Math.floor((2 * Math.PI * dentro) / largo);
    const scala = n <= 1 + giro ? 1 : Math.max(0.55, Math.sqrt((1 + giro) / n));
    const sul = n === 1 ? 0 : n <= 4 ? n : n - 1;
    const r = n === 1 ? 0 : n === 2 ? (largo * scala) / 2 + 0.01 : Math.min(dentro, (largo * scala) / (2 * Math.sin(Math.PI / sul)) + 0.01);
    uova.forEach((u, i) => {
      const inMezzo = n > 4 && i === n - 1;
      const a = (i / sul) * Math.PI * 2 + 0.4;
      const rr = inMezzo ? 0 : r;
      u.position.set(this.nido.position.x + Math.cos(a) * rr, 0.06, this.nido.position.z + Math.sin(a) * rr);
      u.scale.setScalar(scala);
    });
  }

  /** Mette un oggetto dove l'ha voluto Giada, oppure al suo posto di sempre. */
  private posiziona(g: THREE.Object3D, chiave: string, base: Posto) {
    const p = this.arredo.posti[chiave] ?? base;
    if (this.spostando === chiave) return; // lo sta trascinando col dito
    g.position.set(p.x, 0, p.z);
    g.rotation.y = p.r;
  }

  private aggiornaAiuole() {
    const viste = new Set<string>();
    for (const a of this.arredo.aiuole) {
      viste.add(a.id);
      const firma = a.piante.map((p) => (p ? p.specie + fasePianta(p, this.oggi) : '-')).join(',');
      let g = this.aiuole.get(a.id);
      if (g && g.userData.firma !== firma) {
        this.scene.remove(g);
        g = undefined;
      }
      if (!g) {
        const nuova = this.aiuoleCaricate && !this.aiuole.has(a.id);
        g = creaCassetta();
        a.piante.forEach((p, i) => {
          if (!p) return;
          const def = PIANTE.find((d) => d.id === p.specie);
          const pi = creaPianta(p.specie, def?.colore ?? '#ffffff', fasePianta(p, this.oggi));
          pi.position.set(POSTI_CASSETTA[i], 0.24, 0);
          g!.add(pi);
        });
        g.userData = { firma, chiave: 'a:' + a.id, bersaglio: { tipo: 'aiuola', id: a.id } };
        this.aiuole.set(a.id, g);
        this.scene.add(g);
        if (nuova) this.coriandoli(new THREE.Vector3(a.x, 0.8, a.z), ['#7ccf6a', '#ffd166']);
      }
      if (this.spostando !== 'a:' + a.id) {
        g.position.set(a.x, 0, a.z);
        g.rotation.y = a.r;
      }
    }
    for (const [id, g] of this.aiuole) if (!viste.has(id)) { this.scene.remove(g); this.aiuole.delete(id); }
    this.aiuoleCaricate = true;
  }

  private aggiornaQuadri() {
    const visti = new Set<string>();
    for (const q of this.arredo.quadretti) {
      visti.add(q.id);
      let g = this.quadri.get(q.id);
      if (!g) {
        g = creaQuadretto(q.disegno, q.cornice);
        g.userData.chiave = 'q:' + q.id;
        g.userData.bersaglio = { tipo: 'quadretto', id: q.id };
        this.quadri.set(q.id, g);
        this.scene.add(g);
      }
      if (this.spostando !== 'q:' + q.id) {
        g.position.set(q.x, 0, q.z);
        g.rotation.y = q.r;
      }
    }
    for (const [id, g] of this.quadri) if (!visti.has(id)) { this.scene.remove(g); this.quadri.delete(id); }
  }

  private aggiornaOggetti() {
    const visti = new Set<string>();
    for (const o of this.arredo.oggetti ?? []) {
      visti.add(o.id);
      let g = this.oggetti.get(o.id);
      if (g && g.userData.testo !== (o.testo ?? '')) { this.scene.remove(g); g = undefined; }
      if (!g) {
        // ogni pezzo messo in fila è quello scelto (siepe, muretto, lampione...), non sempre la staccionata
        g = o.tipo === 'cartello' ? creaCartelloVia(o.testo ?? '') : creaPezzoFila(o.tipo);
        g.userData.chiave = 'o:' + o.id;
        g.userData.testo = o.testo ?? '';
        this.oggetti.set(o.id, g);
        this.scene.add(g);
      }
      if (this.spostando !== 'o:' + o.id) {
        g.position.set(o.x, 0, o.z);
        g.rotation.y = o.r;
      }
    }
    for (const [id, g] of this.oggetti) if (!visti.has(id)) { this.scene.remove(g); this.oggetti.delete(id); }
  }

  /** Il sentiero: quello di base (anello + viale) o quello disegnato da Giada. */
  private aggiornaSentiero(s: StatoGioco) {
    const u = this.matTerreno.userData.uniform as { uSentiero: { value: number }; tSentiero: { value: THREE.DataTexture } };
    const sent = this.arredo.sentiero;
    u.uSentiero.value = !sent && s.costruzioni.some((c) => c.id === 'sentiero') ? 1 : 0;
    const chiave = sent ? Object.keys(sent).length + ':' + JSON.stringify(sent).length + ':' + JSON.stringify(sent).slice(-60) : '';
    if (chiave === this.chiaveSentiero) return;
    this.chiaveSentiero = chiave;
    const tex = u.tSentiero.value;
    const dati = tex.image.data as Uint8Array;
    dati.fill(0);
    const h = LATO_SENTIERO / 2;
    for (const [k, m] of Object.entries(sent ?? {})) {
      const [i, j] = k.split(',').map(Number);
      const idx = ((j + h) * LATO_SENTIERO + (i + h)) * 4 + (m - 1);
      if (m >= 1 && m <= 4 && idx >= 0 && idx < dati.length) dati[idx] = 255;
    }
    tex.needsUpdate = true;
  }

  /** C'è il sentiero disegnato in questo punto? (lì non spuntano fiori e sassi) */
  private suSentiero(x: number, z: number): boolean {
    const sent = this.arredo.sentiero;
    if (!sent) return false;
    return !!sent[`${Math.floor(x / CELLA)},${Math.floor(z / CELLA)}`];
  }

  /** Tutte le cose che Giada può spostare, con la loro chiave. */
  private mobili(): Map<string, THREE.Object3D> {
    const m = new Map<string, THREE.Object3D>();
    m.set('castagno', this.castagno);
    for (const [id, g] of this.strutture) if (!FISSE.has(id)) m.set('c:' + id, g);
    for (const [tipo, g] of this.edifici) m.set('e:' + tipo, g);
    for (const [id, g] of this.botteghe) m.set('b:' + id, g);
    for (const [id, g] of this.aiuole) m.set('a:' + id, g);
    for (const [id, g] of this.quadri) m.set('q:' + id, g);
    for (const [id, g] of this.oggetti) m.set('o:' + id, g);
    return m;
  }

  /** Dove le cose occupano spazio: lì non crescono fiori e cespugli. [x, z, distanza] */
  private occupati(): [number, number, number][] {
    const out: [number, number, number][] = [];
    for (const [k, o] of this.mobili()) {
      const d = k.startsWith('o:') ? 0.8 : k.startsWith('q:') ? 0.9 : k.startsWith('a:') ? 1.3 : k === 'castagno' ? 2.6 : k.startsWith('b:') || k === 'c:acquario' || k === 'c:museo' ? 3.8 : k.startsWith('e:') || NUOVE_GRANDI.has(k.slice(2)) ? 3 : 2.2;
      out.push([o.position.x, o.position.z, d]);
    }
    return out;
  }

  /** Posto attuale di una cosa (per i pulsanti "ruota" della schermata). */
  postoDi(chiave: string): Posto | null {
    const o = this.mobili().get(chiave);
    return o ? { x: o.position.x, z: o.position.z, r: o.rotation.y } : null;
  }

  /** Case e edifici che non hanno ancora un posto deciso (sono nel posto automatico). */
  caseSenzaPosto(): string[] {
    return [...[...this.edifici.keys()].map((t) => 'e:' + t), ...[...this.botteghe.keys()].map((id) => 'b:' + id), ...(this.acquario ? ['c:acquario'] : []), ...(this.museo ? ['c:museo'] : []), ...[...this.strutture.keys()].filter((id) => NUOVE.has(id)).map((id) => 'c:' + id)].filter((k) => !this.arredo.posti[k]);
  }

  /** Sceglie (o toglie la scelta) di una cosa da spostare. */
  seleziona(chiave: string | null) {
    this.selezionato = chiave;
  }

  /** Un punto libero davanti alla telecamera, per mettere una cosa nuova. */
  puntoLibero(): { x: number; z: number } {
    const occ = this.occupati();
    for (let giro = 0; giro < 40; giro++) {
      const a = giro * 2.4, d = giro * 0.35;
      const x = Math.round((this.centro.x + Math.cos(a) * d) * 2) / 2, z = Math.round((this.centro.z + Math.sin(a) * d) * 2) / 2;
      if (Math.hypot(x, z) < 2.6 || Math.hypot(x, z) > this.raggio - 1.5) continue;
      if (occ.every(([px, pz, dd]) => Math.hypot(x - px, z - pz) > Math.min(dd, 1.8))) return { x, z };
    }
    return { x: 1.5, z: 2.5 };
  }

  private virtuMestiere(m: string): Virtu {
    return virtuMestiere(m) ?? 'saggezza';
  }

  /** Durante le ore di lavoro chi ha un mestiere si mette la divisa; la sera torna con i suoi vestiti. */
  private vuoleDivisa(ab: Abitante): boolean {
    return !!defMestiere(ab.dati.mestiere) && !ab.dati.addormentato && this.momento() === 'lavoro';
  }

  /** Rifà il modello dell'animale se è cresciuto, ha vestiti nuovi o deve cambiarsi (divisa da lavoro). */
  private rifaiSeServe(ab: Abitante) {
    if (this.pescata?.id === ab.dati.id) return; // mentre pesca tiene il modello che ha
    const a = ab.dati;
    const divisa = this.vuoleDivisa(ab);
    const chiave = `${a.fase}|${(a.vestiti ?? []).join(',')}|${a.mestiere ?? ''}|${divisa ? 'divisa' : ''}`;
    if (ab.m.gruppo.userData.chiave !== undefined && ab.m.gruppo.userData.chiave !== chiave) {
      const vecchio = ab.m.gruppo;
      const m = creaAnimale(a, divisa);
      m.gruppo.position.copy(vecchio.position);
      m.gruppo.rotation.copy(vecchio.rotation);
      m.gruppo.userData.bersaglio = vecchio.userData.bersaglio;
      if (ab.canna) { ab.canna.parent?.remove(ab.canna); ab.canna = null; }
      if (ab.mezzo) { ab.mezzo.parent?.remove(ab.mezzo); ab.mezzo = null; }
      for (const z of ab.z) z.parent?.remove(z);
      ab.z = [];
      this.scene.remove(vecchio);
      this.scene.add(m.gruppo);
      ab.m = m;
      if (ab.attivita?.id === 'lavoro' && ab.m.accessorio) ab.m.accessorio.visible = true;
    }
    ab.m.gruppo.userData.chiave = chiave;
    // i cuccioli hanno già testa grande e corpo corto (vedi creaAnimale); qui cresce solo un po' la grandezza
    // (erano un po' giganti accanto alle case: ora un quarto più piccoli)
    const scala = ({ cucciolo: 0.86, giovane: 0.92, adulto: 0.96, maestro: 1.0, uovo: 1 } as const)[a.fase];
    ab.m.gruppo.scale.setScalar(scala * ((ab.m.gruppo.userData.taglia as number) ?? 1));
    const proporzione = ({ cucciolo: 1.12, giovane: 1.0, adulto: 0.9, maestro: 0.9, uovo: 1 } as const)[a.fase];
    ab.m.testa.scale.setScalar(proporzione);
  }

  private togliAbitante(id: string) {
    const ab = this.abitanti.get(id);
    if (!ab) return;
    this.esceDiCasa(ab);
    this.scene.remove(ab.m.gruppo);
    this.abitanti.delete(id);
  }

  private aggiornaSonno(ab: Abitante) {
    const dorme = ab.dati.addormentato;
    if (dorme && !ab.z.length) {
      for (let i = 0; i < 3; i++) {
        const z = spriteTesto('z', '#ffffff');
        z.scale.setScalar(0.25 + i * 0.07);
        ab.m.gruppo.add(z);
        ab.z.push(z);
      }
    } else if (!dorme && ab.z.length) {
      ab.z.forEach((z) => ab.m.gruppo.remove(z));
      ab.z = [];
    }
  }

  private zeta(ab: Abitante, accese: boolean) {
    if (accese && !ab.z.length) {
      for (let i = 0; i < 3; i++) {
        const z = spriteTesto('z', '#ffffff');
        z.scale.setScalar(0.25 + i * 0.07);
        ab.m.gruppo.add(z);
        ab.z.push(z);
      }
    } else if (!accese && ab.z.length) {
      ab.z.forEach((z) => ab.m.gruppo.remove(z));
      ab.z = [];
    }
  }

  /**
   * Chi ha una casa dorme dentro (Avido: «devono dormire nelle case», non per terra davanti alla porta):
   * l'animale sparisce dal prato e sopra il tetto salgono le «z». Dice se è andata così.
   */
  private dormeInCasa(ab: Abitante, t: number): boolean {
    const b = this.botteghe.get(ab.dati.id);
    if (!b) return false;
    if (!ab.inCasa) {
      ab.inCasa = [0, 1, 2].map((i) => { const z = spriteTesto('z', '#ffffff'); z.scale.setScalar(0.4 + i * 0.12); this.scene.add(z); return z; });
      if (ab.attivita) this.fineAttivita(ab);
      if (ab.amico) { const c = this.abitanti.get(ab.amico); if (c) c.amico = null; ab.amico = null; }
      b.userData.tetto ??= new THREE.Box3().setFromObject(b).max.y - b.position.y;
    }
    ab.m.gruppo.visible = false;
    const alto = b.position.y + ((b.userData.tetto as number) || 3) * 0.8;
    ab.inCasa.forEach((z, i) => {
      const f = (t * 0.35 + i / 3) % 1;
      z.position.set(b.position.x + 0.3 + f * 0.5, alto + f * 1.4, b.position.z);
      z.material.opacity = Math.min(1, f * 6) * (1 - f);
    });
    return true;
  }

  private esceDiCasa(ab: Abitante) {
    if (!ab.inCasa) return;
    ab.inCasa.forEach((z) => this.scene.remove(z));
    ab.inCasa = undefined;
    ab.m.gruppo.visible = true;
  }

  private dormi(ab: Abitante, dt: number, t: number) {
    ab.m.corpo.rotation.z = THREE.MathUtils.lerp(ab.m.corpo.rotation.z, 1.25, dt * 2);
    ab.m.corpo.position.y = THREE.MathUtils.lerp(ab.m.corpo.position.y, -0.05, dt * 2);
    ab.m.corpo.scale.y = 1 + Math.sin(t * 1.5) * 0.03;
    ab.z.forEach((z, i) => {
      const f = (t * 0.5 + i / 3) % 1;
      z.position.set(0.3 + f * 0.3, 0.9 + f * 0.9, 0);
      z.material.opacity = 1 - f;
    });
  }

  /** Il castoro sta dormendo? (di notte sì) */
  get castoroDorme(): boolean {
    return this.castoro.addormentato;
  }

  /** Che momento della giornata è (ora vera, o quella finta delle prove). */
  momento(): 'mattina' | 'lavoro' | 'pranzo' | 'sera' | 'notte' {
    const ora = new Date();
    const h = this.oraFinta ?? ora.getHours() + ora.getMinutes() / 60;
    if (h >= 21.5 || h < 7) return 'notte';
    if (h < 9) return 'mattina';
    if (h >= 12.5 && h < 14) return 'pranzo';
    if (h >= 18) return 'sera';
    return 'lavoro';
  }

  /** Dove dorme: davanti alla sua casa se ce l'ha, altrimenti con i piccoli vicino al nido. */
  private casa(ab: Abitante): THREE.Vector3 {
    const b = this.botteghe.get(ab.dati.id);
    // davanti alla porta (le case sono grandi e Giada può averle girate)
    if (b) {
      // (il punto si ricalcola solo quando la casa si muove o cambiano le cose intorno)
      const porta = b.userData.porta as { x: number; z: number; r: number; v: number; p: THREE.Vector3 } | undefined;
      if (porta && porta.x === b.position.x && porta.z === b.position.z && porta.r === b.rotation.y && porta.v === this.ostacoliVer) return porta.p.clone();
      const dx = Math.sin(b.rotation.y), dz = Math.cos(b.rotation.y);
      let d = Math.max(2.2, ((b.userData.ingombroCasa as number) ?? 1.5) + 0.55);
      const p = new THREE.Vector3();
      // un passo più in là finché il posto è libero: la casa con il giardinetto e gli ampliamenti è più larga della porta,
      // e chi torna a dormire deve poterci arrivare davvero (se no resta a spingere contro il muro)
      for (let k = 0; k < 14; k++, d += 0.3) {
        p.set(b.position.x + dx * d, 0, b.position.z + dz * d);
        const mis = this.misuraAnimale(ab), alta = mis.alta, tutto = Math.max(0.45, mis.r + 0.05);
        const occupato = this.vicine(p.x, p.z).some((o0) => {
          const o = strato(o0, alta);
          if (!o) return false;
          const ro = raggioDi(o) + tutto;
          return Math.abs(o.x - p.x) < ro && Math.abs(o.z - p.z) < ro && !!spintaFuori(p.x, p.z, tutto, o);
        });
        if (!occupato) break;
      }
      b.userData.porta = { x: b.position.x, z: b.position.z, r: b.rotation.y, v: this.ostacoliVer, p: p.clone() };
      return p;
    }
    // senza casa: intorno al nido, fuori dal bordo di paglia (e dalla staccionata, se c'è), ognuno al suo posto
    const senza = [...this.abitanti.values()].filter((b) => !this.botteghe.has(b.dati.id)).map((b) => b.dati.id).sort();
    const i = Math.max(0, senza.indexOf(ab.dati.id));
    const r0 = (this.strutture.has('staccionata') ? 1.6 : 1.0 * this.nido.scale.x) + 0.55;
    const giro = Math.floor(i / 9), r = r0 + giro * 0.9;
    const ang = (i % 9) * ((Math.PI * 2) / 9) + giro * 0.35 + 2.2; // il primo dalla parte opposta al grande albero
    const p = new THREE.Vector3();
    // (un passo più in fuori finché il posto è libero davvero: il palo del corvo, il quaderno, il bordo del nido)
    for (let k = 0, rr = r; k < 10; k++, rr += 0.3) {
      p.set(this.nido.position.x + Math.cos(ang) * rr, 0, this.nido.position.z + Math.sin(ang) * rr);
      if (!this.vicine(p.x, p.z).some((o0) => { const mis = this.misuraAnimale(ab), tutto = Math.max(0.45, mis.r + 0.05); const o = strato(o0, mis.alta); if (!o) return false; const ro = raggioDi(o) + tutto; return Math.abs(o.x - p.x) < ro && Math.abs(o.z - p.z) < ro && !!spintaFuori(p.x, p.z, tutto, o); })) break;
    }
    return p;
  }

  private fineAttivita(ab: Abitante) {
    if (ab.m.accessorio?.userData.grembiule) ab.m.accessorio.visible = false;
    ab.attivita = null;
    ab.m.corpo.rotation.x = 0;
    if (ab.mezzo) {
      ab.mezzo.parent?.remove(ab.mezzo);
      ab.mezzo = null;
    }
    if (ab.canna) {
      ab.canna.parent?.remove(ab.canna);
      ab.canna = null;
    }
  }

  private puntoCasuale(): THREE.Vector3 {
    const a = Math.random() * Math.PI * 2, r = 0.8 + Math.random() * Math.max(2, this.raggio - 2.2);
    return new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r);
  }

  // ---------- le feste dell'anno ----------

  /**
   * Addobba il villaggio per le feste di oggi (o toglie gli addobbi quando sono passate).
   * Si rifà solo se cambia qualcosa: le feste, l'albero, le case.
   */
  impostaFeste(feste: IdFesta[], albero: AlberoScelto | null, cappello: Cappello) {
    this.cappelloFeste = cappello;
    const case_ = [...this.botteghe.values()].map((b) => `${b.position.x.toFixed(1)},${b.position.z.toFixed(1)},${b.rotation.y.toFixed(2)}`).join(';');
    const firma = `${feste.join(',')}|${case_}`;
    if (firma === this.firmaFeste && this.addobbi) { this.addobbi.impostaAlbero(albero); return; }
    this.firmaFeste = firma;
    this.addobbi?.distruggi();
    this.addobbi = null;
    if (feste.length) this.addobbi = new Addobbi(this.scene, feste, this.doveAddobbi(1.5), albero); // (la piazza è sempre la stessa, quella dell'albero)
    this.ostacoliTra = 0; // gli ostacoli vanno rifatti
  }

  /** L'albero di Natale cambia mentre Giada sceglie (palline, luci, puntale, cosa c'è sotto). */
  alberoDiNatale(albero: AlberoScelto | null) {
    this.addobbi?.impostaAlbero(albero);
    this.coriandoli(this.addobbi?.piazza.clone().setY(2.2) ?? new THREE.Vector3(0, 2, 0), ['#ffd166', '#ffffff', '#ff5c5c', '#6fe08a']);
  }

  /** Primo piano sull'albero di Natale (o su quello che c'è in piazza per la festa). */
  inquadraPiazza(vicino: boolean) {
    if (!this.addobbi) return;
    const p = this.addobbi.piazza.clone();
    for (const ab of this.abitanti.values()) if (ab.pausa > 100) ab.pausa = 0;
    this.cine = vicino ? { segui: () => p, dist: 8, alt: 2.3, guardaY: 1.35, angolo: 0 } : { segui: () => p, dist: 10, alt: 4.2, guardaY: 1.6, angolo: 0 };
  }

  /** Dove mettere gli addobbi: la piazza libera più vicina al centro (davanti), accanto alle porte, nel prato. */
  private doveAddobbi(rPiazza: number) {
    const imp = this.impronte().filter((i) => i.sopra === undefined);
    const libero = (x: number, z: number, r: number) => Math.hypot(x, z) < this.raggio + 6 && !imp.some((o) => Math.abs(o.x - x) < raggioDi(o) + r && Math.abs(o.z - z) < raggioDi(o) + r && !!spintaFuori(x, z, r, o));
    let piazza: THREE.Vector3 | null = null;
    cerca: for (const d of [3.6, 4.4, 5.2, 6, 6.8, 7.6, 8.4]) for (let k = 0; k < 16; k++) {
      // prima davanti (verso la telecamera), un po' di lato per non coprire il nido
      const a = Math.PI / 2 + 0.6 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (Math.PI / 8);
      const x = Math.cos(a) * d, z = Math.sin(a) * d;
      if (libero(x, z, rPiazza + 0.4)) { piazza = new THREE.Vector3(x, 0, z); break cerca; }
    }
    piazza ??= POSTO_TORTA.clone();
    const porte: { x: number; z: number; verso: number }[] = [];
    for (const b of this.botteghe.values()) {
      const dx = Math.sin(b.rotation.y), dz = Math.cos(b.rotation.y);
      const d = ((b.userData.ingombroCasa as number) ?? 1.5) + 0.25;
      for (const lato of [1, -1]) {
        const x = b.position.x + dx * d + dz * 0.8 * lato, z = b.position.z + dz * d - dx * 0.8 * lato;
        if (libero(x, z, 0.2)) { porte.push({ x, z, verso: b.rotation.y }); break; }
      }
    }
    const prato: { x: number; z: number }[] = [];
    let seme = 11;
    const r = () => ((seme = (seme * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 400 && prato.length < 60; i++) {
      const a = r() * Math.PI * 2, d = 1.8 + Math.sqrt(r()) * Math.max(3, this.raggio - 2);
      const x = Math.cos(a) * d, z = Math.sin(a) * d;
      if (libero(x, z, 0.25) && Math.hypot(x - piazza.x, z - piazza.z) > rPiazza + 0.6) prato.push({ x, z });
    }
    return { piazza, porte, prato, libero, altezza: (x: number, z: number) => Math.max(0, this.altezza(x, z)) };
  }

  // ---------- festa di compleanno ----------

  /** Addobba il villaggio per il compleanno di Giada (o toglie gli addobbi). */
  impostaFesta(on: boolean, candeleSpente = false) {
    if (on && !this.festa) {
      this.festa = new Festa(this.scene, this.raggio || 12);
      if (candeleSpente) this.festa.spegni();
    }
    if (!on && this.festa) {
      this.festa.distruggi();
      this.festa = null;
      for (const ab of this.abitanti.values()) {
        ab.m.testa.getObjectByName('cappellinoFesta')?.removeFromParent();
        ab.m.testa.userData.festa = false;
      }
    }
  }

  /** Tutti gli animali svegli vanno intorno alla tavola (o tornano alle loro cose). */
  radunaFesta(on: boolean) {
    if (!this.festa) return;
    this.festa.raduno = on;
    if (on) {
      const ids = [...this.abitanti.values()].filter((ab) => !ab.dati.addormentato).map((ab) => ab.dati.id);
      this.festa.sistemaInvitati(ids);
      for (const ab of this.abitanti.values()) {
        if (ab.attivita) this.fineAttivita(ab);
        if (ab.amico) { const b = this.abitanti.get(ab.amico); if (b) b.amico = null; ab.amico = null; }
        ab.pausa = Math.random() * 0.5;
      }
    } else for (const ab of this.abitanti.values()) ab.pausa = Math.random() * 2;
  }

  /** Giada soffia sulle candeline: si spengono, partono i fuochi, tutti saltano. */
  soffiaCandeline() {
    if (!this.festa) return;
    this.festa.soffia();
    this.coriandoli(POSTO_TORTA.clone().setY(1.6), ['#ff6b8a', '#ffd166', '#7ccf6a', '#8fd3ff', '#c39bff', '#ffffff']);
    this.coriandoli(POSTO_TORTA.clone().setY(1.2), ['#ff6b8a', '#ffd166', '#ffffff']);
    this.festeggia();
    this.vibra([30, 60, 30]);
  }

  /** Primo piano sulla tavola della festa: da lontano (tutto il villaggio in festa), da vicino (la torta) o verso il cielo (i fuochi). */
  inquadraFesta(vicino: boolean | 'cielo') {
    const p = POSTO_TORTA.clone();
    for (const ab of this.abitanti.values()) if (ab.pausa > 100) ab.pausa = 0; // chi era in primo piano torna al suo posto
    this.cine = vicino === 'cielo'
      ? { segui: () => p, dist: 9.5, alt: 1.8, guardaY: 4.2, angolo: 0 } // dal basso, per vedere i fuochi
      : vicino
      ? { segui: () => p, dist: 3.4, alt: 1.6, guardaY: 1.1, angolo: 0 }
      : { segui: () => p, dist: 8.5, alt: 3.6, guardaY: 1.2, angolo: 0 };
  }

  private mettiCappellino(ab: Abitante, tipo: 'compleanno' | Exclude<Cappello, null> = 'compleanno') {
    const testa = ab.m.testa;
    testa.getObjectByName('cappellinoFesta')?.removeFromParent();
    testa.userData.festa = tipo;
    if (ab.dati.fase === 'uovo') return;
    // in cima alla testa (sopra un eventuale cappello che ha già)
    testa.updateWorldMatrix(true, true);
    const box = new THREE.Box3().setFromObject(testa);
    const cima = new THREE.Vector3((box.min.x + box.max.x) / 2, box.max.y - (box.max.y - box.min.y) * 0.08, (box.min.z + box.max.z) / 2);
    testa.worldToLocal(cima);
    if (NUOVO.attivo) { // conta solo quello che sta in mezzo alla testa: corna e orecchie non alzano il cappellino
      const inv = testa.matrixWorld.clone().invert(), v = new THREE.Vector3(), m = new THREE.Matrix4(); let y = -Infinity, z0 = Infinity, z1 = -Infinity;
      const guarda = (min: number) => testa.traverse((o) => {
        const p = o instanceof THREE.Mesh && o.visible ? (o.geometry as THREE.BufferGeometry).attributes.position : null; if (!p) return;
        m.multiplyMatrices(inv, o.matrixWorld);
        for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p as THREE.BufferAttribute, i).applyMatrix4(m); if (Math.abs(v.x) > 0.07) continue; if (min === -Infinity) y = Math.max(y, v.y); else if (v.y > min) { z0 = Math.min(z0, v.z); z1 = Math.max(z1, v.z); } }
      });
      guarda(-Infinity);
      if (y > -Infinity) { guarda(y - 0.05); cima.set(0, y - 0.03, (z0 + z1) / 2); }
    }
    const c = tipo === 'compleanno' ? cappellinoDiFesta(hash(ab.dati.id)) : cappelloDiFesta(tipo, hash(ab.dati.id));
    c.position.copy(cima);
    c.raycast = () => {};
    c.traverse((o) => (o.raycast = () => {}));
    testa.add(c);
  }

  /** Alla festa: va al suo posto intorno alla tavola; arrivato guarda la torta e, dopo le candeline, balla. */
  private alPostoDiFesta(ab: Abitante, dt: number, t: number): boolean {
    const posto = this.festa?.postoDi(ab.dati.id);
    if (!posto) return false;
    const g = ab.m.gruppo;
    if (ab.amico) ab.amico = null;
    if (ab.attivita) this.fineAttivita(ab);
    if (g.position.distanceTo(posto) > 0.2) {
      if (ab.meta.distanceTo(posto) > 0.01) ab.meta.copy(posto);
      ab.pausa = Math.min(ab.pausa, 0);
      return false; // ci va con il passo di sempre
    }
    const verso = Math.atan2(POSTO_TORTA.x - g.position.x, POSTO_TORTA.z - g.position.z);
    const diff = Math.atan2(Math.sin(verso - g.rotation.y), Math.cos(verso - g.rotation.y));
    g.rotation.y += diff * Math.min(1, dt * 5);
    ab.m.zampe.forEach((z) => (z.rotation.x = THREE.MathUtils.lerp(z.rotation.x, 0, dt * 6)));
    if (this.festa!.balla) {
      // si balla: saltelli a ritmo, braccia in su, note musicali
      const k = t * 5 + hash(ab.dati.id);
      ab.m.corpo.position.y = Math.abs(Math.sin(k)) * 0.14;
      ab.m.corpo.rotation.z = Math.sin(k * 0.5) * 0.12;
      if (ab.eretto > 0.5) ab.m.zampe.slice(0, 2).forEach((z, i) => (z.rotation.x = -2.2 + Math.sin(k + i * Math.PI) * 0.5));
      ab.prossimoBalloon -= dt;
      if (ab.prossimoBalloon <= 0) {
        ab.prossimoBalloon = 1.4 + Math.random() * 2;
        this.fumetto(ab, ['♪', '♫', '♥', '♪'][Math.floor(Math.random() * 4)]);
      }
    } else {
      ab.m.corpo.position.y = Math.sin(t * 2.2 + g.position.x) * 0.012;
      ab.m.testa.rotation.x = Math.sin(t * 1.5 + g.position.z) * 0.06;
    }
    return true;
  }

  // ---------- effetti ----------

  festeggia() {
    for (const ab of this.abitanti.values()) {
      ab.salto = 1 + Math.random() * 0.3;
      const cuore = spriteTesto('♥', '#ff6b8a');
      cuore.scale.setScalar(0.45);
      cuore.position.copy(ab.m.gruppo.position).add(new THREE.Vector3(0, 1.6 * ab.m.gruppo.scale.x, 0));
      this.scene.add(cuore);
      this.effimeri.push({ o: cuore, vita: 1.6, vel: new THREE.Vector3(0, 0.7, 0) });
    }
  }

  /** Solo per le prove: fa passare il tempo degli animali senza disegnare (utile se la pagina è nascosta). */
  avanzaTempo(secondi: number, finche?: () => boolean) {
    const dt = 1 / 30;
    for (let k = 0; k < secondi * 30; k++) {
      this.tempoFinto += dt;
      for (const ab of this.abitanti.values()) { this.muovi(ab, dt, this.tempoFinto); this.viva(ab, dt, this.tempoFinto); }
      this.fisica(dt);
      if (finche?.()) return true;
    }
    return false;
  }
  private tempoFinto = 0;

  /** Solo per le prove: mette in fila un animale per specie davanti alla telecamera. */
  vetrina() {
    let i = 0;
    for (const ab of this.abitanti.values()) {
      ab.m.gruppo.position.set(-2.6 + (i % 3) * 2.6, 0, -1 + Math.floor(i / 3) * 2.6);
      ab.m.gruppo.rotation.y = 0;
      ab.pausa = 999;
      i++;
    }
    this.angolo = 0;
    this.velAngolo = 0;
    this.zoom = this.zoomVoluto = 0.55;
  }

  faiParlareCorvo(secondi = 2) {
    this.corvoParla = secondi;
  }

  private coriandoli(dove: THREE.Vector3, colori: string[]) {
    for (let i = 0; i < 22; i++) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.02), mat(colori[i % colori.length], { rim: 0 }));
      p.position.copy(dove);
      this.scene.add(p);
      this.effimeri.push({ o: p, vita: 1.4, vel: new THREE.Vector3((Math.random() - 0.5) * 3, 2.5 + Math.random() * 2, (Math.random() - 0.5) * 3) });
    }
  }

  // ---------- input: un dito sposta la vista, due dita zoom e rotazione ----------

  private collegaInput() {
    const c = this.canvas;
    // col mouse: il tasto destro (o quello in mezzo) gira la vista; niente menu del tasto destro sul villaggio
    c.addEventListener('contextmenu', (e) => e.preventDefault());
    c.addEventListener('pointerdown', (e) => {
      if (this.cine) return;
      this.velCentro.set(0, 0, 0);
      this.dita.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.dita.size === 1) {
        this.trascina = { x: e.clientX, y: e.clientY, mosso: 0, t: performance.now() };
        if (e.pointerType === 'mouse' && (e.button === 2 || e.button === 1)) this.trascina.ruota = true;
        else this.iniziaArredo(e.clientX, e.clientY);
      } else {
        this.distanzaPizzico = this.distanzaDita();
        this.angoloDita = this.angoloTraDita();
        this.mezzoDita = this.mezzo();
        if (this.trascina) { this.trascina.dipinge = false; this.trascina.fila = undefined; }
        this.mostraFantasmi([]);
        this.finisciSpostamento();
      }
      c.setPointerCapture(e.pointerId);
    });
    c.addEventListener('pointermove', (e) => {
      if (!this.dita.has(e.pointerId)) {
        // col mouse, senza premere: il pezzo fantasma segue la freccia (strumento "In fila")
        if (e.pointerType === 'mouse' && this.modo === 'fila') this.fantasmaSotto(e.clientX, e.clientY);
        return;
      }
      const prima = this.dita.get(e.pointerId)!;
      this.dita.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.dita.size >= 2 && this.aPiedi) {
        // a piedi: con due dita ci si guarda intorno (un dito può star disegnando il sentiero)
        const m = this.mezzo();
        if (this.mezzoDita) this.guardaIntorno(m.x - this.mezzoDita.x, m.y - this.mezzoDita.y);
        this.mezzoDita = m;
        if (this.trascina) this.trascina.mosso = 99;
        return;
      }
      if (this.dita.size >= 2) {
        const d = this.distanzaDita();
        if (this.distanzaPizzico) this.zoomVoluto = this.zoom = THREE.MathUtils.clamp(this.zoom * (this.distanzaPizzico / d), 0.5, 2.4);
        this.distanzaPizzico = d;
        const a = this.angoloTraDita();
        let da = a - this.angoloDita;
        da = Math.atan2(Math.sin(da), Math.cos(da));
        this.angolo -= da;
        this.angoloDita = a;
        if (this.trascina) this.trascina.mosso = 99;
        // con due dita si sposta anche la vista (serve quando un dito disegna il sentiero)
        const m = this.mezzo();
        if (this.mezzoDita) this.trascinaVista(this.mezzoDita.x, this.mezzoDita.y, m.x, m.y);
        this.mezzoDita = m;
        return;
      }
      if (!this.trascina) return;
      const dx = e.clientX - this.trascina.x, dy = e.clientY - this.trascina.y;
      this.trascina.mosso += Math.abs(dx) + Math.abs(dy);
      this.trascina.x = e.clientX;
      this.trascina.y = e.clientY;
      if (this.trascina.ruota && this.aPiedi) { this.guardaIntorno(dx, dy); return; }
      if (this.trascina.ruota) {
        // tasto destro: girare intorno al punto guardato (e un po' di zoom tirando su e giù)
        this.angolo -= dx * 0.008;
        this.zoomVoluto = THREE.MathUtils.clamp(this.zoomVoluto * (1 + dy * 0.003), 0.5, 2.4);
        return;
      }
      if (this.trascina.fila) {
        const p = this.puntoSuolo(e.clientX, e.clientY);
        if (p && this.trascina.mosso >= 8) this.mostraFantasmi(this.pezziDa(this.trascina.fila, p));
        return;
      }
      if (this.trascina.dipinge) {
        const p = this.puntoSuolo(e.clientX, e.clientY);
        if (p && (!this.trascina.ultimo || p.distanceTo(this.trascina.ultimo) > (this.modo === 'terreno' ? 0.45 : 0.2))) {
          this.trascina.ultimo = p;
          this.onArredo({ tipo: 'dipingi', x: p.x, z: p.z });
        }
        return;
      }
      if (this.spostando) {
        // la cosa trascinata segue il dito senza scatti; si aggancia alla griglia quando si lascia
        const p = this.puntoSuolo(e.clientX, e.clientY);
        const o = this.mobili().get(this.spostando);
        if (p && o) {
          this.limita(p);
          o.position.x += (p.x - o.position.x) * 0.6;
          o.position.z += (p.z - o.position.z) * 0.6;
          o.position.y = Math.max(0, this.altezza(o.position.x, o.position.z));
        }
        return;
      }
      if (this.aPiedi) this.guardaIntorno(e.clientX - prima.x, e.clientY - prima.y);
      else this.trascinaVista(prima.x, prima.y, e.clientX, e.clientY);
    });
    const fine = (e: PointerEvent) => {
      this.dita.delete(e.pointerId);
      const t = this.trascina;
      if (this.dita.size < 2) this.mezzoDita = null;
      if (this.dita.size === 0) {
        this.trascina = null;
        this.finisciSpostamento();
        // lasciata andare dopo un trascinamento veloce: la vista scivola ancora un poco
        if (performance.now() - this.ultimoTrascina > 90 || t?.dipinge || t?.fila || t?.ruota) this.velCentro.set(0, 0, 0); // fermo prima di lasciare: non scivola
        if (t?.fila && e.type === 'pointerup') { this.finisciFila(t, e.clientX, e.clientY); return; }
        if (t?.fila) this.mostraFantasmi([]);
        if (t && t.mosso < (this.modo === 'togli' ? 16 : 8) && e.type === 'pointerup' && !t.dipinge && !t.ruota) {
          if (this.modo) this.toccaArredo(e.clientX, e.clientY);
          else this.tocca(e.clientX, e.clientY);
        }
      }
    };
    c.addEventListener('pointerup', fine);
    c.addEventListener('pointercancel', fine);
    c.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && !this.dita.size) { this.sopraFila = null; this.aggiornaFantasmiFila(); } });
    c.addEventListener('wheel', (e) => {
      if (this.cine) return;
      e.preventDefault();
      if (this.aPiedi) return;
      // la rotella (o due dita sul trackpad) avvicina e allontana con dolcezza, in proporzione a quanto si gira
      const passo = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
      this.zoomVoluto = THREE.MathUtils.clamp(this.zoomVoluto * Math.exp(passo * 0.0012), 0.5, 2.4);
    }, { passive: false });
    // dalla tastiera (al computer): frecce o WASD per muoversi, Q/E per girare, + e - per lo zoom
    this.suTasto = (e: KeyboardEvent) => {
      const dove = e.target as HTMLElement | null;
      if (dove && (dove.tagName === 'INPUT' || dove.tagName === 'TEXTAREA' || dove.isContentEditable)) return;
      const k = e.key.toLowerCase();
      if (!['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd', 'q', 'e', '+', '-', '=', 'shift'].includes(k)) return;
      if (e.type === 'keydown') this.tasti.add(k); else this.tasti.delete(k);
      if (k.startsWith('arrow')) e.preventDefault();
    };
    window.addEventListener('keydown', this.suTasto);
    window.addEventListener('keyup', this.suTasto);
    window.addEventListener('blur', this.lasciaTasti);
  }
  private suTasto: (e: KeyboardEvent) => void = () => {};
  private lasciaTasti = () => this.tasti.clear();

  /**
   * Trascinare la vista: il punto del prato sotto il dito resta sotto il dito (come spostare un foglio sul tavolo),
   * subito, senza ritardo. Lasciando andare, la vista scivola ancora un poco e si ferma piano.
   */
  private trascinaVista(x0: number, y0: number, x1: number, y1: number) {
    const a = this.puntoSuolo(x0, y0), b = this.puntoSuolo(x1, y1);
    if (!a || !b) return;
    const d = a.sub(b).setY(0);
    // vicino all'orizzonte un pixel vale tanti metri: non si vola via
    if (d.length() > 3) d.setLength(3);
    this.spostaCentro(d);
    const ora = performance.now();
    const dt = Math.max(8, ora - (this.ultimoTrascina || ora - 16)) / 1000;
    this.ultimoTrascina = ora;
    this.velCentro.lerp(d.clone().divideScalar(dt), 0.5);
  }
  private ultimoTrascina = 0;

  /** Sposta subito il punto guardato (e la telecamera con lui), restando dentro la radura. */
  private spostaCentro(d: THREE.Vector3) {
    const lim = Math.max(3, this.raggio - 1);
    const prima = this.centro.clone();
    this.centro.add(d);
    if (this.centro.length() > lim) this.centro.setLength(lim);
    this.centroVoluto.copy(this.centro);
    const mosso = this.centro.clone().sub(prima);
    this.posCam.add(mosso);
    this.guardaCam.add(mosso);
  }

  // ---------- lo strumento "In fila": staccionate, siepi, muretti, lampioni ----------

  /** Le estremità dei pezzi già messi dello stesso tipo: una fila nuova ci si attacca. */
  private estremiFila(): Posto[] {
    const out: Posto[] = [];
    const passo = FILA[this.tipoFila].passo;
    for (const o of this.arredo.oggetti ?? []) {
      if (o.tipo !== this.tipoFila) continue;
      const ux = Math.cos(o.r), uz = -Math.sin(o.r);
      out.push({ x: o.x + ux * passo / 2, z: o.z + uz * passo / 2, r: o.r }, { x: o.x - ux * passo / 2, z: o.z - uz * passo / 2, r: o.r + Math.PI });
    }
    return out;
  }

  /** Il punto di partenza di una fila: attaccato a un'estremità vicina, se c'è; altrimenti sulla griglia. */
  private attacca(p: THREE.Vector3): THREE.Vector3 {
    let meglio: Posto | null = null, dm = 0.7;
    for (const e of this.estremiFila()) { const d = Math.hypot(e.x - p.x, e.z - p.z); if (d < dm) { dm = d; meglio = e; } }
    return meglio ? new THREE.Vector3(meglio.x, 0, meglio.z) : new THREE.Vector3(Math.round(p.x * 2) / 2, 0, Math.round(p.z * 2) / 2);
  }

  /** I pezzi da `da` fino al punto `a` del dito. */
  private pezziDa(da: THREE.Vector3, a: THREE.Vector3): Posto[] {
    this.limita(a);
    return pezziFila(this.tipoFila, da.x, da.z, a.x, a.z, this.prossimaFila?.r ?? this.angolo);
  }

  /** Il pezzo singolo che andrebbe sotto il dito (o il fantasma già pronto, se il dito è lì vicino). */
  private pezzoSotto(p: THREE.Vector3): Posto {
    const q = this.prossimaFila;
    if (q && Math.hypot(q.x - p.x, q.z - p.z) < 1.3) return q;
    // vicino alla fine di una fila: il pezzo nuovo continua quella fila
    const passo = FILA[this.tipoFila].passo;
    for (const e of this.estremiFila()) {
      if (Math.hypot(e.x - p.x, e.z - p.z) > 0.9) continue;
      const r = e.r;
      return { x: e.x + Math.cos(r) * passo / 2, z: e.z - Math.sin(r) * passo / 2, r };
    }
    this.limita(p);
    return { x: Math.round(p.x * 2) / 2, z: Math.round(p.z * 2) / 2, r: q?.r ?? this.angolo };
  }

  private finisciFila(t: NonNullable<Scena['trascina']>, x: number, y: number) {
    const p = this.puntoSuolo(x, y);
    if (!p || !t.fila) { this.mostraFantasmi([]); return; }
    const pezzi = t.mosso >= 8 ? this.pezziDa(t.fila, p) : [this.pezzoSotto(p)];
    this.onArredo({ tipo: 'fila', pezzi });
    // in fondo all'ultimo pezzo resta subito pronto il prossimo, fantasma, nella stessa direzione
    const u = pezzi[pezzi.length - 1], passo = FILA[this.tipoFila].passo;
    this.prossimaFila = { x: u.x + Math.cos(u.r) * passo, z: u.z - Math.sin(u.r) * passo, r: u.r };
    this.sopraFila = null;
    this.aggiornaFantasmiFila();
  }

  /** Col mouse: il pezzo fantasma sotto la freccia. */
  private fantasmaSotto(x: number, y: number) {
    const p = this.puntoSuolo(x, y);
    this.sopraFila = p ? this.pezzoSotto(p) : null;
    this.aggiornaFantasmiFila();
  }

  /** Mostra il fantasma pronto in fondo alla fila (e quello sotto la freccia del mouse). */
  aggiornaFantasmiFila() {
    if (this.modo !== 'fila') { this.mostraFantasmi([]); return; }
    const l: Posto[] = [];
    if (this.prossimaFila) l.push(this.prossimaFila);
    if (this.sopraFila && this.sopraFila !== this.prossimaFila) l.push(this.sopraFila);
    this.mostraFantasmi(l);
  }

  private mostraFantasmi(pezzi: Posto[]) {
    if (this.tipoFantasmi !== this.tipoFila) { this.fantasmi.clear(); this.tipoFantasmi = this.tipoFila; }
    while (this.fantasmi.children.length < pezzi.length) this.fantasmi.add(fantasma(creaPezzoFila(this.tipoFila), '#bfe6ff'));
    this.fantasmi.children.forEach((g, i) => {
      const p = pezzi[i];
      g.visible = !!p;
      if (!p) return;
      g.position.set(p.x, Math.max(0, this.altezza(p.x, p.z)), p.z);
      g.rotation.y = p.r;
    });
  }

  private mezzo() {
    const [a, b] = [...this.dita.values()];
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  }

  private limita(p: THREE.Vector3) {
    const lim = Math.max(3, this.raggio - 1);
    if (p.length() > lim) p.setLength(lim);
  }

  /**
   * Il punto del prato sotto il dito. Il mondo è curvato nello shader (si abbassa con la distanza
   * dalla telecamera): correggo con qualche iterazione, così il dito e il sentiero coincidono.
   */
  private puntoSuolo(x: number, y: number): THREE.Vector3 | null {
    const r = this.canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    const ray = new THREE.Raycaster();
    ray.layers.enable(STRATO_LOTTI);
    ray.setFromCamera(ndc, this.camera);
    const piano = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const p = new THREE.Vector3();
    if (!ray.ray.intersectPlane(piano, p)) return null;
    const vista = this.camera.matrixWorldInverse;
    const rot = new THREE.Matrix4().extractRotation(this.camera.matrixWorld);
    for (let i = 0; i < 4; i++) {
      const v = p.clone().applyMatrix4(vista);
      const giu = new THREE.Vector3(0, -v.z * v.z * CURVA.valore, 0).applyMatrix4(rot); // spostamento del disegno
      const r2 = new THREE.Ray(ray.ray.origin.clone().sub(giu), ray.ray.direction);
      if (!r2.intersectPlane(piano, p)) break;
    }
    return p;
  }

  /** Inizio di un tocco mentre si arreda: si disegna il sentiero o si trascina la cosa scelta. */
  private iniziaArredo(x: number, y: number) {
    if (!this.modo || !this.trascina) return;
    const p = this.puntoSuolo(x, y);
    if (!p) return;
    if (this.modo === 'sentiero' || this.modo === 'terreno') {
      this.trascina.dipinge = true;
      this.trascina.ultimo = p;
      this.onArredo({ tipo: 'tratto' });
      this.onArredo({ tipo: 'dipingi', x: p.x, z: p.z });
      return;
    }
    if (this.modo === 'fila') {
      // si parte dal fantasma pronto (se il dito è lì), dalla fine di una fila vicina, o dal punto toccato
      const q = this.prossimaFila, passo = FILA[this.tipoFila].passo;
      this.trascina.fila = q && Math.hypot(q.x - p.x, q.z - p.z) < 1.3
        ? new THREE.Vector3(q.x - Math.cos(q.r) * passo / 2, 0, q.z + Math.sin(q.r) * passo / 2)
        : this.attacca(p);
      return;
    }
    if (this.modo === 'sposta' && this.selezionato) {
      const o = this.mobili().get(this.selezionato);
      if (o && Math.hypot(o.position.x - p.x, o.position.z - p.z) < 1.6) {
        this.spostando = this.selezionato;
        this.trascina.mosso = 99;
      }
    }
  }

  private finisciSpostamento() {
    if (!this.spostando) return;
    const k = this.spostando;
    this.spostando = null;
    const o = this.mobili().get(k);
    if (!o) return;
    // lasciata sopra qualcos'altro: scivola nel posto libero più vicino
    const p = this.postoSenzaUrti(k, o, o.position.x, o.position.z) ?? { x: o.position.x, z: o.position.z };
    this.onArredo({ tipo: 'sposta', chiave: k, posto: { x: p.x, z: p.z, r: o.rotation.y } });
  }

  /** Quale cosa c'è sotto il dito (o vicinissima), tra quelle date. */
  private cosaSotto<T extends THREE.Object3D>(x: number, y: number, cose: Iterable<[string, T]>, vicino = 1.3): string | null {
    const r = this.canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    const ray = new THREE.Raycaster();
    ray.layers.enable(STRATO_LOTTI);
    ray.setFromCamera(ndc, this.camera);
    const lista = [...cose];
    const hit = ray.intersectObjects(lista.map(([, o]) => o), true)[0];
    if (hit) {
      let o: THREE.Object3D | null = hit.object;
      while (o) {
        const trovato = lista.find(([, c]) => c === o);
        if (trovato) return trovato[0];
        o = o.parent;
      }
    }
    const p = this.puntoSuolo(x, y);
    if (!p) return null;
    let meglio: string | null = null, dm = vicino;
    for (const [k, o] of lista) {
      const d = Math.hypot(o.position.x - p.x, o.position.z - p.z);
      if (d < dm) { dm = d; meglio = k; }
    }
    return meglio;
  }

  /** Dove si vede un punto sullo schermo (in pixel della pagina), tenendo conto della curva del mondo. */
  private aSchermo(p: THREE.Vector3): { x: number; y: number; davanti: boolean } {
    const r = this.canvas.getBoundingClientRect();
    const v = p.clone().applyMatrix4(this.camera.matrixWorldInverse);
    const davanti = v.z < 0;
    v.y -= v.z * v.z * CURVA.valore;
    v.applyMatrix4(this.camera.projectionMatrix);
    return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height, davanti };
  }

  /** L'albero, il cespuglio o il sasso che il dito sta toccando: il più vicino al dito tra quelli visibili. */
  private naturaSottoIlDito(x: number, y: number, cose: THREE.Object3D[]): THREE.Object3D | null {
    const destra = new THREE.Vector3().setFromMatrixColumn(this.camera.matrixWorld, 0);
    let meglio: THREE.Object3D | null = null, punteggio = 1;
    for (const o of cose) {
      if (!o.visible) continue;
      const { r, h } = this.ingombro(o);
      const base = this.aSchermo(o.position.clone().setY(0));
      const cima = this.aSchermo(o.position.clone().setY(Math.max(0.3, h * 0.8)));
      if (!base.davanti) continue;
      const lato = this.aSchermo(o.position.clone().setY(Math.max(0.3, h * 0.6)).addScaledVector(destra, Math.max(0.4, r)));
      const mezzo = this.aSchermo(o.position.clone().setY(Math.max(0.3, h * 0.6)));
      const larghezza = Math.hypot(lato.x - mezzo.x, lato.y - mezzo.y);
      // distanza dal dito al segmento tronco–chioma
      const sx = cima.x - base.x, sy = cima.y - base.y;
      const t = THREE.MathUtils.clamp(((x - base.x) * sx + (y - base.y) * sy) / (sx * sx + sy * sy || 1), 0, 1);
      const d = Math.hypot(x - (base.x + sx * t), y - (base.y + sy * t));
      let quanto = d / (larghezza + 18); // < 1: il dito è sopra
      // l'albero che si sta già tagliando vince sempre; fiori e funghi contano meno degli alberi e dei sassi
      if (this.tagli.some((tg) => tg.aperto && tg.bersaglio === o)) quanto = (d / (larghezza + 30)) * 0.6;
      else if (o.userData.cosa === 'piccolo') quanto *= 2.4;
      if (quanto < punteggio) { punteggio = quanto; meglio = o; }
    }
    return meglio;
  }

  /** Tocco mentre si arreda. */
  private toccaArredo(x: number, y: number) {
    const p = this.puntoSuolo(x, y);
    if (this.modo === 'acqua') {
      if (p) this.onArredo({ tipo: 'acqua', x: p.x, z: p.z });
      return;
    }
    if (this.modo === 'togli') {
      const natura: [string, THREE.Object3D][] = [
        ...this.bosco.children.map((o, i) => ['b' + i, o] as [string, THREE.Object3D]),
        ...this.selvatici.children.filter((o) => o.visible).map((o, i) => ['s' + i, o] as [string, THREE.Object3D]),
      ];
      // gli alberi si vedono "curvati" (lo shader abbassa le cose lontane): il tocco si confronta
      // con quello che si vede sullo schermo, tronco e chioma, non con la geometria vera
      let o = this.naturaSottoIlDito(x, y, natura.map(([, n]) => n));
      // tocchi in fila nello stesso punto: sono colpi per la stessa pianta, anche se intanto la vista si è avvicinata
      const u = this.ultimoColpo, ora = performance.now();
      const lontano = u ? Math.hypot(x - u.x, y - u.y) : Infinity, altroAlbero = !!o && o.userData.cosa !== 'piccolo';
      if (u && u.taglio.aperto && ora - u.t < 1600 && lontano < (altroAlbero ? 22 : 48)) o = u.taglio.bersaglio;
      if (!o) return;
      const cosa = (o.userData.cosa as string) ?? (o instanceof THREE.Mesh ? 'sasso' : 'albero');
      const costo = cosa === 'albero' ? PREZZI.albero : cosa === 'piccolo' ? PREZZI.piccolo : PREZZI.cespuglio;
      // già sotto l'accetta: un altro colpo
      const inCorso = this.tagli.find((t) => t.bersaglio === o);
      if (inCorso) {
        inCorso.colpo();
        this.ultimoColpo = { taglio: inCorso, x, y, t: ora };
        return;
      }
      if (this.ghiande < costo) return this.onArredo({ tipo: 'poche', costo, cosa });
      if (cosa === 'piccolo') {
        // fiori e ciuffi: si raccolgono con le mani, subito
        this.coriandoli(o.position.clone().setY(0.4), ['#7ccf6a', '#ffffff']);
        o.visible = false;
        this.onArredo({ tipo: 'togli', x: o.position.x, z: o.position.z, costo, cosa });
        return;
      }
      // alberi, cespugli, tronchi e sassi: l'accetta, un colpo per tocco
      const tipo: CosaTagliata = cosa === 'albero' ? 'albero' : cosa === 'sasso' ? 'sasso' : 'cespuglio';
      const imp = improntaDi(o, { tonda: true, quota: tipo === 'albero' ? 0.3 : 0.5 });
      const r = imp && imp.tipo === 'cerchio' ? imp.r : 0.3;
      const x0 = o.position.x, z0 = o.position.z;
      for (const altro of this.tagli) altro.lascia(); // l'accetta è una sola: va dove tocca Giada
      const t = new Taglio(this.scene, o, tipo, r, this.camera.position, () => {
        // cade: si paga, e il posto resta libero per sempre
        this.ghiande -= costo;
        this.onArredo({ tipo: 'togli', x: x0, z: z0, costo, cosa });
        this.ostacoliTra = 0;
      });
      this.tagli.push(t);
      t.colpo();
      this.ultimoColpo = { taglio: t, x, y, t: ora };
      // la vista si avvicina un po' all'albero, così il colpo si vede bene
      this.centroVoluto.lerp(new THREE.Vector3(x0, 0, z0), 0.35);
      return;
    }
    const k = this.cosaSotto(x, y, this.mobili());
    if (this.modo === 'orto' || this.modo === 'quadri') {
      if (k && (k.startsWith('a:') || k.startsWith('q:') || k.startsWith('o:'))) this.onArredo({ tipo: 'apri', chiave: k });
      else if (k) this.onArredo({ tipo: 'seleziona', chiave: k });
      return;
    }
    if (k && k !== this.selezionato) {
      this.onArredo({ tipo: 'seleziona', chiave: k });
    } else if (this.selezionato && p && k !== this.selezionato) {
      this.limita(p);
      const o = this.mobili().get(this.selezionato);
      const q = (o && this.postoSenzaUrti(this.selezionato, o, Math.round(p.x * 2) / 2, Math.round(p.z * 2) / 2)) ?? p;
      this.onArredo({ tipo: 'sposta', chiave: this.selezionato, posto: { x: q.x, z: q.z, r: o?.rotation.y ?? 0 } });
    } else if (k === this.selezionato) {
      this.onArredo({ tipo: 'seleziona', chiave: null });
    }
  }

  private angoloTraDita() {
    const [a, b] = [...this.dita.values()];
    return Math.atan2(b.y - a.y, b.x - a.x);
  }

  /** Porta la vista su un punto (es. l'animale toccato). */
  guarda(p: THREE.Vector3) {
    this.centroVoluto.set(p.x, 0, p.z);
  }

  guardaAnimale(id: string) {
    const ab = this.abitanti.get(id);
    if (ab) this.guarda(ab.m.gruppo.position);
  }

  /** Gira la telecamera di un quarto di giro (pulsante). */
  ruota(verso: number) {
    if (this.aPiedi) { this.imbardata += verso * 0.5; return; }
    this.velAngolo += verso * 0.06;
  }

  // ---------- a piedi ----------

  /** Si scende nel villaggio: Giada sta un po' indietro dal punto guardato, girata come la telecamera di adesso. */
  entraAPiedi() {
    if (this.aPiedi) return;
    const a = this.angolo;
    // un po' indietro e un po' di lato: davanti c'è tutto il villaggio, non il palo del corvo
    this.piedi.set(this.centro.x + Math.sin(a) * 7 + Math.cos(a) * 2.5, 0, this.centro.z + Math.cos(a) * 7 - Math.sin(a) * 2.5);
    this.tieniPiedi();
    this.imbardata = Math.atan2(this.piedi.x - this.centro.x, this.piedi.z - this.centro.z);
    this.beccheggio = -0.12;
    this.velCentro.set(0, 0, 0);
    this.aPiedi = true;
    this.morbido = 1.4;
  }

  /** Si torna alla vista dall'alto, che guarda proprio dove si guardava camminando. */
  esciAPiedi() {
    if (!this.aPiedi) return;
    this.aPiedi = false;
    this.levetta = { x: 0, y: 0 };
    const c = this.piedi.clone().add(new THREE.Vector3(-Math.sin(this.imbardata), 0, -Math.cos(this.imbardata)).multiplyScalar(4));
    this.limita(c);
    this.centro.copy(c);
    this.centroVoluto.copy(c);
    this.angolo = this.imbardata;
    this.velAngolo = 0;
    this.morbido = 1.4;
  }

  /** La levetta del telefono: x verso destra, y in avanti (da -1 a 1). */
  cammina(x: number, y: number) {
    this.levetta.x = x;
    this.levetta.y = y;
  }

  /** Girare la testa (trascinando il dito o il mouse): a destra si guarda a destra, in su si guarda in su. */
  private guardaIntorno(dx: number, dy: number) {
    const k = this.canvas.clientWidth < 700 ? 0.0065 : 0.0042;
    this.imbardata -= dx * k;
    this.beccheggio = THREE.MathUtils.clamp(this.beccheggio - dy * k, -1.25, 0.55);
  }

  /** Giada resta nella radura, fuori dalle case, dagli alberi, dagli animali e dall'acqua. */
  private static readonly CORPO_GIADA = 0.3; // quanto spazio occupa Giada tra gli animali, in metri
  private tieniPiedi(prima?: THREE.Vector3) {
    const p = this.piedi, r = 0.45;
    for (let giro = 0; giro < 3; giro++) {
      for (const o0 of this.vicine(p.x, p.z)) {
        const o = strato(o0, Scena.OCCHI + 0.15);
        if (!o) continue;
        const f = spintaFuori(p.x, p.z, r, o);
        if (f) { p.x += f.x * f.d; p.z += f.z * f.d; }
      }
      // (contro tutto il corpo dell'animale, non solo il suo centro: prima si passava attraverso la testa e la coda dei più lunghi)
      for (const ab of this.abitanti.values()) {
        if (!ab.m.gruppo.visible || this.gita?.id === ab.dati.id) continue;
        const c = this.capsula(ab);
        if (Math.abs(c.x - p.x) > 3 || Math.abs(c.z - p.z) > 3) continue;
        const [qx, qz] = piuVicinoCapsula(c, p.x, p.z);
        const d = Math.hypot(p.x - qx, p.z - qz), R = Scena.CORPO_GIADA + c.r;
        // chi sta fermo apposta non si sposta; gli altri si fanno un po' da parte (il resto lo fa fisica())
        const k = this.staFermo(ab) || this.trattenuti.has(ab.dati.id) ? 1 : 0.5;
        if (d < R && d > 1e-4) { p.x += ((p.x - qx) / d) * (R - d) * k; p.z += ((p.z - qz) / d) * (R - d) * k; }
      }
    }
    const lim = this.raggio + 1.5;
    if (p.length() > lim) p.setLength(lim);
    if (prima && this.inAcqua(p.x, p.z)) {
      // nell'acqua non si entra: si scivola lungo la riva
      if (!this.inAcqua(p.x, prima.z)) p.z = prima.z;
      else if (!this.inAcqua(prima.x, p.z)) p.x = prima.x;
      else p.copy(prima);
    }
  }

  /** Un passo: levetta, WASD o frecce. Il punto guardato dalla vista dall'alto segue Giada (così si arreda davanti a lei). */
  private passiAPiedi(dt: number) {
    const t = this.tasti;
    let avanti = this.levetta.y + (t.has('w') || t.has('arrowup') ? 1 : 0) - (t.has('s') || t.has('arrowdown') ? 1 : 0);
    let lato = this.levetta.x + (t.has('d') ? 1 : 0) - (t.has('a') ? 1 : 0);
    // frecce a destra e a sinistra, Q ed E: si gira
    if (t.has('arrowleft') || t.has('q')) this.imbardata += dt * 1.9;
    if (t.has('arrowright') || t.has('e')) this.imbardata -= dt * 1.9;
    const l = Math.hypot(avanti, lato);
    if (l > 1) { avanti /= l; lato /= l; }
    if (l > 0.02) {
      const v = (t.has('shift') ? 5.2 : 3) * dt;
      const sy = Math.sin(this.imbardata), cy = Math.cos(this.imbardata);
      const prima = this.piedi.clone();
      this.piedi.x += (-sy * avanti + cy * lato) * v;
      this.piedi.z += (-cy * avanti - sy * lato) * v;
      this.tieniPiedi(prima);
      this.passoTesta += this.piedi.distanceTo(prima) * 5.5;
    }
    const davanti = this.piedi.clone().add(new THREE.Vector3(-Math.sin(this.imbardata), 0, -Math.cos(this.imbardata)).multiplyScalar(3));
    this.limita(davanti);
    this.centro.copy(davanti);
    this.centroVoluto.copy(davanti);
  }

  /** Solo per le prove: mette Giada in un punto preciso, girata verso un altro. */
  mettiAPiedi(x: number, z: number, versoX: number, versoZ: number, giu = -0.12) {
    if (!this.aPiedi) this.entraAPiedi();
    this.piedi.set(x, 0, z);
    this.imbardata = Math.atan2(x - versoX, z - versoZ);
    this.beccheggio = giu;
    this.morbido = 0;
  }

  private distanzaDita() {
    const [a, b] = [...this.dita.values()];
    return Math.hypot(a.x - b.x, a.y - b.y) || 1;
  }

  private tocca(x: number, y: number) {
    const r = this.canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    // il mondo è curvato nello shader: per il tocco basta un raggio un po' più generoso
    const ray = new THREE.Raycaster();
    ray.layers.enable(STRATO_LOTTI);
    ray.setFromCamera(ndc, this.camera);
    const candidati: THREE.Object3D[] = [
      this.corvo.gruppo, this.quaderno, this.castagne, this.nido, ...(this.grande ? [this.grande] : []), ...this.uova.values(), ...this.edifici.values(), ...this.botteghe.values(),
      ...this.aiuole.values(), ...this.quadri.values(), ...['laghetto', 'acquario', 'museo'].filter((id) => this.strutture.has(id)).map((id) => this.strutture.get(id)!),
      ...[...this.abitanti.values()].filter((a) => a.m.gruppo.visible).map((a) => a.m.gruppo), this.castoro.gruppo, this.sentieri.gruppo, ...(this.scintilla ? [this.scintilla] : []),
    ];
    const hit = ray.intersectObjects(candidati, true)[0];
    if (this.sciolti?.colpo(ray.ray, hit?.distance ?? Infinity)) return; // un colpetto alla palla
    if (!hit) return;
    let o: THREE.Object3D | null = hit.object;
    while (o && !o.userData.bersaglio) o = o.parent;
    if (!o) return;
    const b = o.userData.bersaglio as Bersaglio;
    if (b.tipo === 'animale') {
      const ab = this.abitanti.get(b.id);
      if (ab && !ab.dati.addormentato) {
        if (this.momento() === 'notte') ab.sveglio = 30; // una carezza lo sveglia per un po'
        ab.salto = 0.5;
        ab.pausa = 4;
        // si gira verso di te
        const verso = Math.atan2(this.camera.position.x - ab.m.gruppo.position.x, this.camera.position.z - ab.m.gruppo.position.z);
        ab.m.gruppo.rotation.y = verso;
      }
      if (ab) this.guarda(ab.m.gruppo.position);
    }
    if (b.tipo === 'uovo') {
      const u = this.uova.get(b.id);
      if (u) u.userData.scossa = 1;
    }
    this.onTocco(b);
  }

  // ---------- ciclo ----------

  private contaFotogrammi = 0;
  private tmpV = new THREE.Vector3();
  /**
   * I contorni scuri delle cose lontane sono più sottili di un puntino: non si vedono, ma costano.
   * Quelli lontani si spengono (vanno su un altro "strato" che la telecamera non guarda) e si riaccendono avvicinandosi.
   */
  /** Quali cose ferme si disegnano insieme: il bosco e le cose piccole a spicchi, le case ognuna per sé. */
  private composizioneLotti() {
    const l = new Map<string, THREE.Object3D[]>();
    const metti = (k: string, o: THREE.Object3D) => { const v = l.get(k); if (v) v.push(o); else l.set(k, [o]); };
    const spicchio = (o: THREE.Object3D) => {
      const a = Math.atan2(o.position.z, o.position.x);
      return Math.floor(((a + Math.PI) / (Math.PI * 2)) * 12) % 12 + (Math.hypot(o.position.x, o.position.z) > this.raggio + 2.5 ? 12 : 0);
    };
    const fuori = new Set<THREE.Object3D>(this.tagli.map((t) => t.bersaglio));
    const r = this.castoro.alberoRosicchiato;
    if (r) fuori.add(r);
    for (const o of this.bosco.children) if (!fuori.has(o)) metti('b' + spicchio(o), o);
    for (const o of this.selvatici.children) if (!fuori.has(o)) metti('s' + spicchio(o), o);
    for (const [k, o] of this.oggetti) if (!fuori.has(o)) metti('o' + spicchio(o), o), void k;
    for (const [k, o] of this.botteghe) metti('c:' + k, o);
    for (const [k, o] of this.edifici) metti('e:' + k, o);
    for (const [k, o] of this.strutture) metti('t:' + k, o);
    for (const [k, o] of this.aiuole) metti('a' + spicchio(o), o), void k;
    metti('fissi', this.nido);
    if (this.grande) metti('fissi', this.grande);
    return l;
  }

  /** Gli animali (e il corvo, il castoro): i pezzi fermi di ogni parte del corpo si uniscono lì (vedi lotti.ts). */
  private lottiDentro() {
    const l = new Map<string, [THREE.Object3D, THREE.Object3D[]]>();
    for (const r of this.radiciDentro()) this.lotti.lottiDentro(r, l);
    return l;
  }

  /** Le cose del villaggio fanno ombra e la ricevono (i contorni scuri, le ombre tonde e le cose trasparenti no). */
  private segnaOmbre() {
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || m.userData.ombraFatta) return;
      m.updateWorldMatrix(true, false);
      if (m.matrixWorld.getMaxScaleOnAxis() < 0.05) return; // sta ancora spuntando: si guarda dopo
      m.userData.ombraFatta = true;
      const mat = m.material as THREE.Material;
      if (Array.isArray(mat)) return;
      if (m === this.prato || m === this.terreno) { m.receiveShadow = true; return; }
      if (!(mat as THREE.MeshToonMaterial).isMeshToonMaterial || mat.transparent) return;
      m.receiveShadow = true;
      // i pezzetti piccoli (occhi, fiorellini, sassolini) non fanno ombra: costerebbero tanto e non si vedrebbero
      if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
      m.castShadow = m.geometry.boundingSphere!.radius * m.matrixWorld.getMaxScaleOnAxis() >= 0.16;
    });
  }

  /** Il sole segue quello che si guarda: l'ombra è nitida dove serve, e non costa per il resto del mondo. */
  private seguiSole(cin: unknown) {
    const ombra = this.sole.shadow.camera;
    const meta = cin || this.aPiedi ? this.guardaCam : this.centro;
    // (a scalini di 4 metri: mentre si fa lo zoom le ombre non "friggono")
    const mezzo = THREE.MathUtils.clamp(Math.ceil((cin ? 10 : this.aPiedi ? 16 : 12 * this.zoom + 6) / 4) * 4, 12, 32);
    if (ombra.right !== mezzo) {
      ombra.left = ombra.bottom = -mezzo;
      ombra.right = ombra.top = mezzo;
      ombra.updateProjectionMatrix();
      // il bordo è morbido sempre uguale nel mondo (circa un palmo), da vicino come da lontano
      this.sole.shadow.radius = THREE.MathUtils.clamp(Scena.MORBIDO / ((mezzo * 2) / this.sole.shadow.mapSize.x), 1.5, 6);
    }
    // (spostato a passi grandi come un puntino dell'ombra: così i bordi non tremolano muovendo la vista)
    const passo = (mezzo * 2) / this.sole.shadow.mapSize.x;
    // il riquadro delle ombre sta un po' più in là del punto guardato: copre quello che si vede davanti
    const avanti = this.vAvanti.set(meta.x - this.camera.position.x, 0, meta.z - this.camera.position.z);
    if (avanti.lengthSq() > 0.01) avanti.normalize().multiplyScalar(mezzo * 0.5);
    else avanti.set(0, 0, 0);
    // i passi vanno contati come li vede il sole (destra e alto della sua "fotografia"), non sul prato
    const d = this.direzioneSole;
    const dx = this.vSoleX.set(d.z, 0, -d.x).normalize(), dy = this.vSoleY.crossVectors(d, dx);
    const c = this.vSoleC.set(meta.x + avanti.x, 0, meta.z + avanti.z);
    const a = Math.round(c.dot(dx) / passo) * passo, b = Math.round(c.dot(dy) / passo) * passo, p = c.dot(d);
    c.set(0, 0, 0).addScaledVector(dx, a).addScaledVector(dy, b).addScaledVector(d, p);
    this.sole.target.position.copy(c);
    this.sole.position.copy(c).addScaledVector(d, 40);
  }

  private radiciDentro() {
    return [...[...this.abitanti.values()].map((ab) => ab.m.gruppo), this.corvo.gruppo, this.castoro.gruppo];
  }

  private contorniLontani() {
    const h = this.canvas.clientHeight * this.renderer.getPixelRatio();
    const pxPerMetro = h / (2 * Math.tan(THREE.MathUtils.degToRad(this.camera.fov) / 2));
    const limite = (0.018 * pxPerMetro) / 1.2; // il contorno resta finché è largo almeno ~1,2 puntini
    const cam = this.camera.position;
    let j = 0;
    for (let i = 0; i < GUSCI.length; i++) {
      const g = GUSCI[i];
      let r: THREE.Object3D = g;
      while (r.parent) r = r.parent;
      if (r !== this.scene) {
        // non è (più) nel villaggio: torna normale e lo si lascia perdere
        if (r.type === 'Scene' || !g.parent) { g.layers.set(0); continue; }
        // pezzo non ancora messo nella scena (o tolto): lo si aspetta un po', poi lo si lascia perdere
        g.userData.attesa = (g.userData.attesa ?? 0) + 1;
        if (g.userData.attesa < 60) GUSCI[j++] = g;
        else g.layers.set(0);
        continue;
      }
      GUSCI[j++] = g;
      g.userData.attesa = 0;
      if (g.userData.inLotto) continue; // lo disegna il suo lotto (vedi lotti.ts)
      const lotto = g.userData.lotto as { centro: THREE.Vector3; raggio: number; spazio: THREE.Object3D | null } | undefined;
      if (lotto) {
        const c = lotto.spazio ? this.tmpV.copy(lotto.centro).applyMatrix4(lotto.spazio.matrixWorld) : lotto.centro;
        const sc = lotto.spazio ? Math.hypot(lotto.spazio.matrixWorld.elements[0], lotto.spazio.matrixWorld.elements[1], lotto.spazio.matrixWorld.elements[2]) : 1;
        g.layers.set(Math.max(0, c.distanceTo(cam) - lotto.raggio * sc) < limite * Math.max(0.3, sc) ? 0 : 1);
        continue;
      }
      const d = g.getWorldPosition(this.tmpV).distanceTo(cam);
      const sc = g.parent ? Math.abs(g.parent.matrixWorld.elements[0]) + Math.abs(g.parent.matrixWorld.elements[1]) + Math.abs(g.parent.matrixWorld.elements[2]) : 1;
      g.layers.set(d < limite * Math.max(0.3, sc) ? 0 : 1);
    }
    GUSCI.length = j;
  }

  private ridimensiona() {
    const w = this.canvas.clientWidth || 1, h = this.canvas.clientHeight || 1;
    this.renderer.setSize(w, h, false);
    this.composer?.setSize(w, h);
    this.finale?.misura(w, h);
    this.camera.aspect = w / h;
    this.camera.fov = w / h < 0.8 ? 50 : 38;
    this.camera.updateProjectionMatrix();
  }

  /** Solo per le prove: forza un'ora del giorno (null = ora vera). */
  oraFinta: number | null = null;

  private nebbiaMeteo = 1;

  /**
   * La nebbia sta solo al confine: comincia oltre il bosco dalla parte lontana del villaggio
   * (così case e animali si vedono tutti) e oltre il confine la telecamera non disegna niente.
   */
  private orizzonte() {
    const nebbia = this.scene.fog as THREE.Fog;
    const cam = this.posCam;
    const daCentro = Math.hypot(cam.x, cam.z);
    const bosco = this.raggio + 7; // l'ultimo anello di alberi
    const vicino = (daCentro + bosco) * this.nebbiaMeteo + 2;
    nebbia.near = vicino;
    nebbia.far = vicino + 16;
    const far = Math.round(nebbia.far + 4);
    if (this.camera.far !== far) {
      this.camera.far = far;
      this.camera.updateProjectionMatrix();
    }
  }

  private luceDelGiorno() {
    const ora = new Date();
    const h = this.oraFinta ?? ora.getHours() + ora.getMinutes() / 60;
    const giorno = Math.max(0, Math.min(1, Math.sin(((h - 6) / 14) * Math.PI) * 1.4));
    const tramonto = h > 16.5 && h < 20.5 ? 1 - Math.abs(h - 18.5) / 2 : h > 5.5 && h < 8 ? 1 - Math.abs(h - 6.7) / 1.3 : 0;
    this.luce.ora = h; this.luce.giorno = giorno; this.luce.tramonto = Math.max(0, tramonto);
    const cielo = new THREE.Color('#1f2a5c').lerp(new THREE.Color('#a9cfe4'), giorno).lerp(new THREE.Color('#ffc09a'), Math.max(0, tramonto) * 0.55);
    this.scene.background = cielo;
    (this.scene.fog as THREE.Fog).color = cielo;
    // il sole sorge a est, è alto a mezzogiorno e tramonta a ovest (di notte la luna, più alta e fioca)
    const arco = THREE.MathUtils.clamp((h - 6) / 14, 0, 1);
    const alto = giorno > 0.05 ? 0.3 + Math.sin(arco * Math.PI) * 0.6 : 1.1;
    this.direzioneSole.set(Math.cos(arco * Math.PI) * 1.1, alto, 0.25).normalize();
    this.sole.intensity = 0.45 + giorno * 2.05;
    this.sole.color.set(tramonto > 0.2 ? '#ffc08a' : '#fff1d6');
    this.ambiente.intensity = 0.68 + giorno * 0.37;
    this.ambiente.color.set(giorno > 0.3 ? '#bfe0ff' : '#7c88d8'); // notte: ombre blu-violette
    // il tempo che fa: cielo grigio, meno sole, nebbia più vicina
    const coperto = ({ sole: 0, nuvole: 0.45, pioggia: 0.65, temporale: 0.85, neve: 0.5, nebbia: 0.45, vento: 0.15 } as const)[this.meteo];
    this.luce.coperto = coperto;
    cielo.lerp(new THREE.Color('#8b96a2').multiplyScalar(0.3 + 0.7 * giorno), coperto * 0.8);
    this.scene.background = cielo;
    (this.scene.fog as THREE.Fog).color = cielo;
    // la nebbia non copre mai il villaggio: sta solo oltre il bosco, al confine (vedi orizzonte());
    // col tempo brutto arriva un po' più vicina, ma le case si vedono sempre
    this.cielo.aggiorna(h, cielo, giorno, Math.max(0, tramonto), coperto, this.meteo === 'pioggia' || this.meteo === 'temporale');
    this.nebbiaMeteo = this.meteo === 'nebbia' ? 0.8 : this.meteo === 'pioggia' || this.meteo === 'temporale' || this.meteo === 'neve' ? 0.92 : 1;
    this.sole.intensity *= 1 - coperto * 0.7;
    this.ambiente.intensity *= 1 - coperto * 0.15;
    // le ombre: blu-viola e decise col sole, quasi niente col cielo coperto; nel momento in cui il sole
    // lascia il posto alla luna (e l'ombra cambierebbe lato di colpo) spariscono piano e poi tornano
    const cambio = THREE.MathUtils.smoothstep(Math.abs(giorno - 0.05), 0, 0.09);
    const pieno = (1 - coperto) * cambio;
    this.sole.shadow.intensity = cambio * (giorno > 0.05 ? 1 : 0.8);
    const forza = pieno * (giorno > 0.05 ? 0.1 + 0.9 * giorno : 0.5);
    OMBRA_GIORNO.set(tramonto > 0.2 ? '#dccbe8' : '#d0d9ff').lerp(OMBRA_NOTTE, 1 - giorno);
    this.tintaOmbra.set(1, 1, 1).lerp(OMBRA_GIORNO, forza);
    this.ombraTonda = 1 - 0.5 * pieno * (giorno > 0.05 ? giorno : 0.3);
    const notte = 1 - giorno;
    this.buio = notte;
    for (const l of this.lanterne) (l.material as THREE.MeshToonMaterial).emissiveIntensity = 0.25 + notte * 2.2;
    if (NUOVO.attivo) luceNuova({ sole: this.sole, ambiente: this.ambiente, direzione: this.direzioneSole, cielo, giorno, tramonto: Math.max(0, tramonto), coperto, finale: this.finale });
    accendiFinestre(notte);
    (this.lucciole.material as THREE.PointsMaterial).opacity = Math.max(0, notte - 0.3);
  }

  private ciclo = () => {
    this.raf = requestAnimationFrame(this.ciclo);
    const dtVero = this.orologio.getDelta();
    this.qualita.passo(dtVero);
    const dt = Math.min(0.05, dtVero);
    const t = this.orologio.elapsedTime;
    this.cielo.passo(t);

    // telecamera da avventura: guarda un punto della radura che si sposta col dito, bassa (circa 35°)
    this.raggioMostrato += (this.raggio - this.raggioMostrato) * Math.min(1, dt * 1.5);
    const verticale = this.camera.aspect < 0.8;
    const r = 8.5;
    // arredando la telecamera si alza un po', per vedere meglio dove si mettono le cose
    this.vistaAlta += ((this.modo ? 1 : 0) - this.vistaAlta) * Math.min(1, dt * 3);
    const dist = ((verticale ? 1.6 : 1.3) - this.vistaAlta * 0.45) * r * this.zoom + 1.5;
    const alt = ((verticale ? 1.05 : 0.75) + this.vistaAlta * 0.5) * r * this.zoom + 1;
    CURVA.valore = 0.0022 / Math.max(0.6, this.zoom);

    if (!this.trascina) {
      this.velAngolo *= Math.pow(0.92, dt * 60);
      this.angolo += this.velAngolo * dt * 60;
    }
    // la tastiera: frecce/WASD spostano, Q/E girano, +/- avvicinano (morbido, come col dito)
    if (this.aPiedi && !this.cine) this.passiAPiedi(Math.min(0.1, dtVero));
    else if (this.tasti.size && !this.cine) {
      const avanti = (this.tasti.has('w') || this.tasti.has('arrowup') ? 1 : 0) - (this.tasti.has('s') || this.tasti.has('arrowdown') ? 1 : 0);
      const lato = (this.tasti.has('d') || this.tasti.has('arrowright') ? 1 : 0) - (this.tasti.has('a') || this.tasti.has('arrowleft') ? 1 : 0);
      if (avanti || lato) {
        const v = 7 * this.zoom * dt;
        this.spostaCentro(new THREE.Vector3(Math.cos(this.angolo) * lato - Math.sin(this.angolo) * avanti, 0, -Math.sin(this.angolo) * lato - Math.cos(this.angolo) * avanti).multiplyScalar(v));
      }
      if (this.tasti.has('q')) this.angolo += dt * 1.6;
      if (this.tasti.has('e')) this.angolo -= dt * 1.6;
      if (this.tasti.has('+') || this.tasti.has('=')) this.zoomVoluto = Math.max(0.5, this.zoomVoluto * (1 - dt * 1.2));
      if (this.tasti.has('-')) this.zoomVoluto = Math.min(2.4, this.zoomVoluto * (1 + dt * 1.2));
    }
    // dopo aver trascinato: la vista scivola ancora un poco e si ferma piano
    if (!this.trascina && this.velCentro.lengthSq() > 0.0004) {
      this.spostaCentro(this.velCentro.clone().multiplyScalar(dt));
      this.velCentro.multiplyScalar(Math.exp(-dt * 5));
    } else if (!this.trascina) this.velCentro.set(0, 0, 0);
    this.zoom += (this.zoomVoluto - this.zoom) * Math.min(1, dt * 8);
    this.centro.lerp(this.centroVoluto, Math.min(1, dt * 3));
    const oscilla = Math.sin(t * 0.15) * 0.04;
    const cin = this.cine;
    let voluta: THREE.Vector3, guarda: THREE.Vector3;
    if (cin) {
      // primo piano: vicina, quasi all'altezza degli occhi, con un giro lentissimo intorno
      const p = cin.segui();
      const ang = cin.angolo + Math.sin(t * 0.25) * 0.12;
      voluta = new THREE.Vector3(p.x + Math.sin(ang) * cin.dist, p.y + cin.alt, p.z + Math.cos(ang) * cin.dist);
      guarda = new THREE.Vector3(p.x, p.y + cin.guardaY, p.z);
      CURVA.valore = 0.0004;
    } else if (this.aPiedi) {
      // a piedi: gli occhi di Giada, che ondeggiano appena a ogni passo
      const y = Math.max(0, this.altezza(this.piedi.x, this.piedi.z)) + Scena.OCCHI + Math.sin(this.passoTesta) * 0.03;
      voluta = new THREE.Vector3(this.piedi.x, y, this.piedi.z);
      const cp = Math.cos(this.beccheggio);
      guarda = voluta.clone().add(new THREE.Vector3(-Math.sin(this.imbardata) * cp, Math.sin(this.beccheggio), -Math.cos(this.imbardata) * cp).multiplyScalar(8));
      CURVA.valore = 0.0006;
    } else {
      voluta = new THREE.Vector3(this.centro.x + Math.sin(this.angolo + oscilla) * dist, alt, this.centro.z + Math.cos(this.angolo + oscilla) * dist);
      guarda = new THREE.Vector3(this.centro.x, 0.6, this.centro.z);
    }
    this.morbido = Math.max(0, this.morbido - dt);
    // (col tempo vero, non coi fotogrammi: anche se il telefono va a scatti la telecamera arriva in tempo)
    const k = cin || this.morbido > 0 ? 1 - Math.exp(-Math.min(0.5, dtVero) * 2.4) : 1;
    // (se un conto è andato storto la telecamera non resta persa nel nulla: riparte da dove dovrebbe essere)
    if (!Number.isFinite(this.centro.x + this.centro.z) || !Number.isFinite(this.centroVoluto.x + this.centroVoluto.z)) { this.centro.set(0, 0, 0); this.centroVoluto.set(0, 0, 0); }
    if (!Number.isFinite(voluta.x + voluta.y + voluta.z) || !Number.isFinite(guarda.x + guarda.y + guarda.z)) {
      this.cine = null;
      guarda = new THREE.Vector3(this.centro.x, 0.6, this.centro.z);
      voluta = new THREE.Vector3(this.centro.x, 7, this.centro.z + 10);
    }
    if (!Number.isFinite(this.posCam.x + this.posCam.y + this.posCam.z)) this.posCam.copy(voluta);
    if (!Number.isFinite(this.guardaCam.x + this.guardaCam.y + this.guardaCam.z)) this.guardaCam.copy(guarda);
    this.posCam.lerp(voluta, k);
    this.guardaCam.lerp(guarda, k);
    this.camera.position.copy(this.posCam);
    this.camera.lookAt(this.guardaCam);
    this.orizzonte();
    this.cielo.inquadra(this.camera, CURVA.valore);
    if (cin) this.liberaVista(cin.oggetto);
    else if (this.nascostiCine.size) this.rimettiNascosti();

    if (Math.floor(t / 5) !== Math.floor((t - dt) / 5)) this.luceDelGiorno();

    for (const ab of this.abitanti.values()) { this.muovi(ab, dt, t); this.viva(ab, dt, t); }
    this.fisica(dt);
    if (this.sciolti) this.rotolano(dt);

    for (const u of this.uova.values()) {
      if (u === this.schiusaIn?.uovo) continue;
      const scossa = (u.userData.scossa as number) ?? 0;
      u.rotation.z = Math.sin(t * 3 + u.position.x * 5) * 0.07 * (Math.sin(t * 0.7) > 0.6 ? 1 : 0.15) + Math.sin(t * 30) * scossa * 0.2;
      u.userData.scossa = Math.max(0, scossa - dt * 1.5);
    }

    const parla = this.corvoParla > 0;
    this.corvoParla = Math.max(0, this.corvoParla - dt);
    this.corvo.testa.rotation.y = Math.sin(t * 0.6) * 0.5 + (parla ? Math.sin(t * 12) * 0.08 : 0);
    this.corvo.testa.rotation.x = parla ? Math.sin(t * 14) * 0.12 : 0;
    if (NUOVO.attivo) this.corvoAli += (gestoAli(parla, t) - this.corvoAli) * Math.min(1, dt * 9);
    const battito = NUOVO.attivo ? this.corvoAli : parla ? Math.sin(t * 16) * 0.6 : Math.sin(t * 9) * 0.5 * (Math.sin(t * 0.5) > 0.95 ? 1 : 0);
    this.corvo.ali[0].rotation.z = -Math.abs(battito);
    this.corvo.ali[1].rotation.z = Math.abs(battito);
    espressione(this.corvo.m, parla ? 'gioia' : 'neutro');
    rifinisci(this.corvo.m, dt, t);

    // costruzioni nuove che spuntano con un rimbalzo
    for (const g of this.strutture.values()) {
      const c = g.userData.cresce as number | undefined;
      if (c === undefined) continue;
      const k = Math.min(1, c + dt * 1.6);
      g.userData.cresce = k < 1 ? k : undefined;
      const rimbalzo = 1 + Math.sin(k * Math.PI) * 0.25 * (1 - k);
      g.scale.setScalar(Math.max(0.01, (1 - Math.pow(1 - k, 3)) * rimbalzo));
    }
    if (this.fiamma) {
      this.fiamma.scale.set(1 + Math.sin(t * 13) * 0.08, 1 + Math.sin(t * 9.3) * 0.15, 1 + Math.cos(t * 11) * 0.08);
      (this.fiamma.material as THREE.MeshToonMaterial).emissiveIntensity = 1.4 + Math.sin(t * 17) * 0.3;
    }
    if (this.festa) this.festa.aggiorna(dt, t, this.buio);
    this.addobbi?.aggiorna(dt, t, this.buio, this.neve);
    // i cappelli delle feste: il cappellino del compleanno, il berretto di Natale, quello da strega o da giullare
    const cappello = this.festa ? 'compleanno' : this.cappelloFeste;
    for (const ab of this.abitanti.values()) {
      const ha = ab.m.testa.userData.festa || null;
      if (ha === cappello) continue;
      if (cappello) this.mettiCappellino(ab, cappello);
      else { ab.m.testa.getObjectByName('cappellinoFesta')?.removeFromParent(); ab.m.testa.userData.festa = false; }
    }
    const lago = this.strutture.get('laghetto');
    if (lago) animaLaghetto(lago, t);
    // le costruzioni nuove: zampilli, lancette dell'orologio, api, giostra, faro...
    const oraVera = this.oraFinta ?? new Date().getHours() + new Date().getMinutes() / 60;
    for (const [id, g] of this.strutture) if (NUOVE.has(id)) animaCostruzioneNuova(id, g, t, this.buio, oraVera);
    // i lampioni messi in fila da Giada si accendono la sera; le girandole e le banderuole girano col vento
    for (const o of this.oggetti.values()) {
      const l = o.getObjectByName('luce') as THREE.Mesh | undefined;
      if (l) (l.material as THREE.MeshToonMaterial).emissiveIntensity = 0.2 + this.buio * 2.2;
    }
    const ventoGira = this.meteo === 'vento' || this.meteo === 'temporale' ? 5 : 1.4;
    for (const b of this.botteghe.values()) {
      // (cercati una volta sola per casa: girarli tutti a ogni fotogramma costerebbe troppo)
      const mobili = (b.userData.mobili ??= (() => { const l: THREE.Object3D[] = []; b.traverse((p) => { if (p.name === 'girandola' || p.name === 'banderuola' || p.name === 'panno') l.push(p); }); return l; })()) as THREE.Object3D[];
      for (const p of mobili) {
        if (p.name === 'girandola') p.rotation.z = t * ventoGira * 2;
        else if (p.name === 'banderuola') p.rotation.y = Math.sin(t * 0.3 + b.position.x) * 0.8 + (this.meteo === 'vento' ? Math.sin(t * 3) * 0.3 : 0);
        else p.rotation.x = Math.sin(t * ventoGira * 1.3 + p.position.x * 4) * 0.25;
      }
    }
    this.pescata?.aggiorna(dt, t);
    if (this.pale) this.pale.rotation.z += dt * (this.meteo === 'vento' || this.meteo === 'temporale' ? 2.2 : 0.6);
    // le case migliorate: il fumo del camino sale piano, la bandiera sventola
    for (const b of this.botteghe.values()) {
      if ((b.userData.livello ?? 1) < 3) continue;
      const fumo = b.getObjectByName('fumo');
      fumo?.children.forEach((p, i) => {
        const k = (t * 0.35 + i / 3) % 1;
        p.position.set(Math.sin(t + i) * 0.08, k * 0.9, 0);
        p.scale.setScalar(0.6 + k * 0.9);
      });
      const bandiera = b.getObjectByName('bandiera');
      if (bandiera) bandiera.rotation.y = Math.sin(t * 3 + b.position.x) * 0.25;
    }

    // meteo: pioggia/neve, lampi, alberi che ondeggiano col vento
    this.aggiornaPrecipitazioni(dt, t);
    if (this.meteo === 'temporale' && this.fulmine <= 0 && Math.random() < dt * 0.12) this.fulmine = 0.35;
    if (this.fulmine > 0) {
      this.fulmine -= dt;
      const lampo = this.fulmine > 0.25 || (this.fulmine > 0.1 && this.fulmine < 0.17) ? 1 : 0;
      this.ambiente.intensity = lampo ? 3 : this.ambiente.intensity;
      if (this.fulmine <= 0) this.luceDelGiorno();
    }
    // gli alberi ondeggiano quando c'è vento; con l'aria ferma stanno fermi (e si disegnano a lotti, molto più leggeri)
    const vento = this.meteo === 'vento' ? 1 : this.meteo === 'temporale' ? 0.6 : 0;
    const rosicchiato = this.castoro.alberoRosicchiato;
    for (let i = 0; i < this.bosco.children.length; i += 1) {
      const o = this.bosco.children[i];
      if (o === rosicchiato || this.tagli.some((x) => x.bersaglio === o)) continue; // (quello sotto l'accetta lo muove l'accetta)
      if (vento) o.rotation.z = Math.sin(t * 1.6 + i * 0.7) * 0.035 * vento;
      else if (o.rotation.z !== 0) o.rotation.z = 0;
    }

    // il "!" sopra chi ha una richiesta
    const conR = this.conRichiesta ? this.abitanti.get(this.conRichiesta) : undefined;
    this.esclamativo.visible = !!conR && !conR.dati.addormentato;
    if (conR) {
      this.esclamativo.position.copy(conR.m.gruppo.position);
      this.esclamativo.position.y = 2.1 * conR.m.gruppo.scale.x + Math.abs(Math.sin(t * 3)) * 0.2;
    }

    if (this.modo !== 'fila' && this.fantasmi.children.some((f) => f.visible)) { this.prossimaFila = null; this.sopraFila = null; this.mostraFantasmi([]); }
    const scelto = this.modo && this.selezionato ? this.mobili().get(this.selezionato) : undefined;
    this.anelloSel.visible = !!scelto;
    if (scelto) {
      const grande = this.selezionato!.startsWith('o:') ? 0.8 : this.selezionato!.startsWith('q:') ? 0.6 : this.selezionato!.startsWith('a:') ? 1 : this.selezionato === 'castagno' ? 1.8 : 1.6;
      this.anelloSel.position.set(scelto.position.x, 0.06, scelto.position.z);
      this.anelloSel.scale.setScalar(grande * (1 + Math.sin(t * 5) * 0.06));
    }
    this.aggiornaSchiusa(dt, t);
    this.animaNovita(t);
    this.castoro.anima(t, dt, this.momento() === 'notte');
    this.acquario?.anima(t, dt);
    this.museo?.anima(t);
    if (this.scintilla) animaScintilla(this.scintilla, t);
    this.gita?.aggiorna(dt, t);
    this.sentieri.anima(t);
    this.stelline = this.stelline.filter((st) => {
      st.vita -= dt;
      st.o.position.y += dt * 0.6;
      (st.o.material as THREE.SpriteMaterial).opacity = Math.min(1, st.vita * 1.5);
      if (st.vita > 0) return true;
      this.scene.remove(st.o);
      return false;
    });

    const brilla = this.quaderno.getObjectByName('brilla');
    if (brilla) brilla.position.y = 1.4 + Math.sin(t * 3) * 0.08;

    const pos = this.lucciole.geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) pos.setY(i, 0.6 + Math.sin(t * 0.8 + i) * 0.5 + (i % 3) * 0.4);
    pos.needsUpdate = true;

    // uscendo dall'accetta (o dall'arredo) l'accetta si mette via subito, non resta in aria
    if (this.modo !== 'togli') for (const tg of this.tagli) tg.metteVia();
    for (const tg of this.tagli) tg.passo(dt);
    if (this.tagli.some((tg) => tg.finito)) this.tagli = this.tagli.filter((tg) => !tg.finito);

    this.effimeri = this.effimeri.filter((e) => {
      e.vita -= dt;
      if (!(e.o instanceof THREE.Sprite)) e.vel.y -= 6 * dt;
      e.o.position.addScaledVector(e.vel, dt);
      e.o.rotation.x += dt * 5;
      if (e.vita <= 0) {
        this.scene.remove(e.o);
        return false;
      }
      return true;
    });

    if (++this.contaFotogrammi % 12 === 0) this.contorniLontani();
    if (this.contaFotogrammi % 60 === 2) this.segnaOmbre();
    if (this.istanze) this.natura(dt);
    this.seguiSole(cin);
    // le ombre si ridisegnano un fotogramma sì e uno no (uno su tre se il telefono fatica): non si nota e costa la metà
    this.renderer.shadowMap.needsUpdate = this.contaFotogrammi % (this.qualita.scala <= this.qualita.min ? 3 : 2) === 0;
    // a lotti solo con la vista di sempre: nei primi piani le cose davanti si tolgono di mezzo una per una
    this.lotti.attivo = !cin && !vento;
    if (this.contaFotogrammi % 30 === 1) this.lotti.imposta(this.composizioneLotti(), this.lottiDentro());
    for (const r of this.radiciDentro()) if (r.visible) this.lotti.osserva(r);
    this.lotti.passo();
    this.neve += ((this.meteo === 'neve' ? 1 : 0) - this.neve) * Math.min(1, dt * (this.meteo === 'neve' ? 0.05 : 0.02));
    NEVE.valore = this.neve < 0.01 ? 0 : this.neve;
    OMBRE.tinta.copy(this.tintaOmbra);
    OMBRE.tonda = this.ombraTonda;
    this.effetti(t, vento, cin);
    if (this.composer) {
      const pr = this.renderer.getPixelRatio();
      if ((this.composer as any)._pixelRatio !== pr) this.composer.setPixelRatio(pr);
      this.composer.render();
    } else this.renderer.render(this.scene, this.camera);
    NEVE.valore = 0;
    OMBRE.tinta.set(1, 1, 1);
    OMBRE.tonda = 1;
  };

  /** La canna da pesca nella mano. */
  private cannaInMano(ab: Abitante) {
    if (!ab.canna) return;
    ab.canna.position.set(0, 0.05, 0);
    ab.m.mani[0].add(ab.canna);
  }

  /**
   * Dopo averlo mosso: come si sente (si vede dal viso) e tutto quello che lo fa sembrare vivo
   * (gomiti e ginocchia, coda e orecchie che seguono, respiro, sguardo: vedi rifinisci in animali3d.ts).
   */
  private viva(ab: Abitante, dt: number, t: number) {
    const m = ab.m;
    if (!m.gruppo.visible || this.pescata?.id === ab.dati.id) return;
    let e: Espressione = 'neutro';
    const inFaccia = this.faccia === ab.dati.id;
    if (ab.dati.addormentato || ab.z.length) e = 'sonno';
    else if (inFaccia) e = ab.salto > 0 ? 'gioia' : 'fiducia';
    else if (this.festa?.raduno || ab.salto > 0) e = 'gioia';
    else if (ab.incontro > 0) e = Math.sin(t * 0.9 + ab.passo) > 0.75 ? 'sorpresa' : 'gioia';
    else if (ab.attivita?.id === 'lavoro') e = ab.attivita.giro ? 'fiducia' : 'impegno';
    else if (ab.attivita?.id === 'riposino') e = 'sonno';
    else if (ab.dati.umore < 30) e = 'tristezza';
    else if (ab.attivita || ab.dati.umore > 65) e = 'fiducia';
    this.saluta(ab, dt, t);
    if ((ab.saluto ?? 0) > 0 && e !== 'sonno') e = 'gioia';
    espressione(m, e);
    if (ab.incontro > 0 && Math.sin(t * 1.7 + ab.passo * 0.3) > 0) parla(m, 0.15);
    rifinisci(m, dt, t);
  }

  /**
   * Incrociandosi ci si saluta: chi passa accanto a un altro (sveglio e non indaffarato) gira la testa verso di lui
   * e alza la zampa; l'altro ricambia. Ognuno saluta ogni tanto, non a ogni passo.
   */
  private saluta(ab: Abitante, dt: number, t: number) {
    const g = ab.m.gruppo;
    ab.prossimoSaluto = Math.max(0, (ab.prossimoSaluto ?? 2 + Math.random() * 6) - dt);
    const libero = (x: Abitante) => !x.dati.addormentato && !x.z.length && !x.amico && x.salto <= 0 && x.m.gruppo.visible && !this.trattenuti.has(x.dati.id)
      && this.faccia !== x.dati.id && this.pescata?.id !== x.dati.id && !(x.attivita && x.meta.distanceTo(x.m.gruppo.position) < 0.3 && x.attivita.id !== 'guarda');
    if ((ab.saluto ?? 0) <= 0 && ab.prossimoSaluto <= 0 && this.momento() !== 'notte' && !this.festa?.raduno && libero(ab) && ab.meta.distanceTo(g.position) > 0.6) {
      for (const b of this.abitanti.values()) {
        if (b === ab || (b.saluto ?? 0) > 0 || !libero(b)) continue;
        const q = b.m.gruppo.position, d = Math.hypot(q.x - g.position.x, q.z - g.position.z);
        if (d > 1.9 || d < 0.5) continue;
        // solo chi ce l'ha più o meno davanti
        const verso = Math.atan2(q.x - g.position.x, q.z - g.position.z);
        if (Math.abs(Math.atan2(Math.sin(verso - g.rotation.y), Math.cos(verso - g.rotation.y))) > 1.5) continue;
        ab.saluto = 1.5; ab.salutoA = b.dati.id; ab.prossimoSaluto = 9 + Math.random() * 10;
        b.saluto = 1.7; b.salutoA = ab.dati.id; b.prossimoSaluto = Math.max(b.prossimoSaluto ?? 0, 7 + Math.random() * 8);
        if (Math.random() < 0.5) this.fumetto(ab, ['♥', '☺', '!', '♪'][Math.floor(Math.random() * 4)]);
        break;
      }
    }
    if ((ab.saluto ?? 0) <= 0) return;
    ab.saluto! -= dt;
    const b = this.abitanti.get(ab.salutoA ?? '');
    if (!b || !libero(ab) || ab.saluto! <= 0) { ab.saluto = 0; if (ab.m.bipede) ab.m.zampe.slice(0, 2).forEach((z) => (z.rotation.z = 0)); return; }
    const k = Math.min(1, ab.saluto! * 3, (1.7 - ab.saluto!) * 5);
    const q = b.m.gruppo.position;
    const verso = Math.atan2(q.x - g.position.x, q.z - g.position.z);
    const diff = Math.atan2(Math.sin(verso - g.rotation.y), Math.cos(verso - g.rotation.y));
    ab.m.testa.rotation.y = THREE.MathUtils.clamp(diff, -1.1, 1.1) * k;
    if (ab.m.bipede) {
      // la zampa dalla parte dell'altro, su e che fa ciao
      const quale = diff > 0 ? 1 : 0, z = ab.m.zampe[quale], lato = quale ? 1 : -1;
      ab.m.zampe[1 - quale].rotation.z = 0;
      z.rotation.x = THREE.MathUtils.lerp(z.rotation.x, -2.5, k);
      z.rotation.z = lato * (0.35 + Math.sin(t * 13) * 0.28) * k;
    } else {
      // i cuccioli: un saltello di contentezza e la coda che va
      ab.m.corpo.position.y += Math.abs(Math.sin(t * 9)) * 0.05 * k;
      if (ab.m.coda) ab.m.coda.rotation.y = Math.sin(t * 16) * 0.6 * k;
    }
  }
  /** L'animale con cui Giada sta parlando faccia a faccia (il suo viso si vede bene: sorride, parla). */
  private faccia: string | null = null;

  private muovi(ab: Abitante, dt: number, t: number) {
    const g = ab.m.gruppo;
    // occhi che sbattono ogni tanto
    ab.ammicca -= dt;
    const chiusi = ab.ammicca < 0.12 && ab.ammicca > 0;
    if (ab.ammicca <= 0) ab.ammicca = 2 + Math.random() * 4;
    for (const o of ab.m.occhi) o.scale.y = ab.dati.addormentato ? 0.12 : chiusi ? 0.15 : 1;
    if (ab.inCasa && (this.pescata?.id === ab.dati.id || this.gita?.id === ab.dati.id || this.aFunghi.has(ab.dati.id))) this.esceDiCasa(ab);
    if (this.pescata?.id === ab.dati.id) return; // pesca: lo muove pesca3d.ts
    if (this.gita?.id === ab.dati.id) { g.visible = false; return; } // è via in escursione (vedi gita3d.ts)
    if (this.aFunghi.has(ab.dati.id)) { this.vaNelBosco(ab, dt); return; } // è a cercare funghi

    if (ab.dati.addormentato) {
      if (!ab.inCasa && this.botteghe.has(ab.dati.id)) g.position.copy(this.casa(ab)); // quando si sveglierà uscirà dalla porta
      if (!this.dormeInCasa(ab, t)) this.dormi(ab, dt, t);
      return;
    }
    // ---- la divisa: si mette per le ore di lavoro, si toglie per pranzo e la sera ----
    if (!!ab.m.gruppo.userData.divisa !== this.vuoleDivisa(ab)) this.rifaiSeServe(ab);
    // ---- la giornata: di notte ognuno torna a casa a dormire (una carezza lo sveglia un po') ----
    ab.sveglio = Math.max(0, ab.sveglio - dt);
    if (this.festa?.raduno) ab.sveglio = Math.max(ab.sveglio, 2); // alla festa non si dorme
    if (this.momento() === 'notte' && ab.sveglio <= 0) {
      const casa = this.casa(ab);
      // (chi proprio non riesce ad arrivare alla porta si addormenta lì vicino, invece di spingere tutta la notte)
      if (ab.dormeQui && (ab.dormeQui.casa.distanceTo(casa) > 0.5 || ab.dormeQui.qui.distanceTo(g.position) > 0.6)) ab.dormeQui = undefined;
      if (g.position.distanceTo(casa) < 0.25 || ab.dormeQui) {
        if (this.dormeInCasa(ab, t)) return;
        if (!ab.z.length) this.zeta(ab, true);
        for (const o of ab.m.occhi) o.scale.y = 0.12;
        this.dormi(ab, dt, t);
        return;
      }
      this.esceDiCasa(ab);
      // (se Giada ha spostato la casa mentre dormiva: si sveglia e la raggiunge)
      if (ab.z.length) this.zeta(ab, false);
      if (ab.amico) { const b = this.abitanti.get(ab.amico); if (b) b.amico = null; ab.amico = null; }
      if (ab.attivita) this.fineAttivita(ab);
      ab.meta = casa;
      ab.pausa = 0;
    } else { this.esceDiCasa(ab); if (ab.z.length) this.zeta(ab, false); ab.dormeQui = undefined; ab.notteFermo = 0; }
    ab.m.corpo.rotation.z = THREE.MathUtils.lerp(ab.m.corpo.rotation.z, 0, dt * 4);
    if (!ab.attivita) ab.m.corpo.rotation.x = THREE.MathUtils.lerp(ab.m.corpo.rotation.x, 0, dt * 4);

    if (ab.salto > 0) {
      ab.salto = Math.max(0, ab.salto - dt * 1.6);
      const fase = ab.salto % 0.5;
      ab.m.corpo.position.y = Math.sin((fase / 0.5) * Math.PI) * 0.45;
      ab.m.corpo.scale.set(1 + Math.sin(fase * 12) * 0.05, 1 - Math.sin(fase * 12) * 0.05, 1);
      return;
    }
    ab.m.corpo.scale.set(1, 1, 1);

    if (ab.deviazione && (ab.deviazione.distanceTo(g.position) < 0.3 || ab.dati.addormentato)) ab.deviazione = null;
    // la strada pensata per girare intorno alle cose: una tappa alla volta (se la meta cambia, non vale più)
    if (ab.percorso) {
      if (!ab.percorsoPer || ab.percorsoPer.distanceTo(ab.meta) > 0.6 || ab.dati.addormentato) ab.percorso = undefined;
      else {
        while (ab.percorso.length > 1 && Math.hypot(ab.percorso[0].x - g.position.x, ab.percorso[0].z - g.position.z) < 0.35) ab.percorso.shift();
        // (l'ultimo pezzo, fino alla meta, si fa ancora seguendo la strada: prima lì si ricominciava a girare intorno alle cose a caso)
        if (ab.percorso.length <= 1 && ab.meta.distanceTo(g.position) < 0.4) ab.percorso = undefined;
      }
    }
    // una meta nuova: se è finita dentro una cosa o nell'acqua si sposta lì accanto (se no ci si spinge contro per niente)
    // (si ricorda sia la meta com'era stata scelta sia quella spostata: chi torna a casa la riscrive uguale a ogni passo)
    const stessa = (v?: THREE.Vector3) => !!v && v.x === ab.meta.x && v.z === ab.meta.z;
    if (!stessa(ab.metaVista) && !stessa(ab.metaLibera)) {
      (ab.metaVista ??= new THREE.Vector3()).copy(ab.meta);
      this.liberaMeta(ab);
      (ab.metaLibera ??= new THREE.Vector3()).copy(ab.meta);
      ab.tentativi = 0;
      ab.daPensare = true; // se la strada dritta è chiusa, ne pensa una che gira intorno (vedi fisica())
    }
    const tappa = ab.deviazione ?? (ab.percorso && ab.percorso.length > 1 ? ab.percorso[0] : null);
    const dir = (tappa ?? ab.meta).clone().sub(g.position).setY(0);
    const dist = tappa ? Math.max(0.2, dir.length()) : dir.length();
    const fase = ab.dati.fase;
    const cammina = ab.pausa <= 0 && dist >= 0.15;

    // postura: tutti a quattro zampe come gli animali veri; si alzano sulle zampe dietro solo alla loro
    // postazione di lavoro (con l'attrezzo in mano) e per andare in moto o in bici
    const alLavoro = ab.attivita?.id === 'lavoro' && fase !== 'cucciolo';
    const inSella = alLavoro && !!ab.attivita?.giro && !!defMestiere(ab.dati.mestiere)?.lavoro.mezzo;
    // (da grandi stanno sempre in piedi; i cuccioli a quattro zampe)
    const erettoVoluto = ab.m.bipede || inSella || (alLavoro && !cammina && this.allaPostazione(ab)) ? 1 : 0;
    ab.eretto = ab.m.bipede ? 1 : ab.eretto + (erettoVoluto - ab.eretto) * Math.min(1, dt * 3);
    posa(ab.m, ab.eretto);

    // ---- festa di compleanno: tutti intorno alla tavola (tranne chi è in primo piano) ----
    if (this.festa?.raduno && ab.pausa < 100 && this.alPostoDiFesta(ab, dt, t)) return;

    // ---- incontri tra abitanti ----
    if (ab.amico) {
      const b = this.abitanti.get(ab.amico);
      if (!b || b.dati.addormentato || b.amico !== ab.dati.id) {
        ab.amico = null;
        ab.incontro = 0;
      } else if (!cammina) {
        // arrivato: si gira verso l'amico
        const verso = Math.atan2(b.m.gruppo.position.x - g.position.x, b.m.gruppo.position.z - g.position.z);
        const diff = Math.atan2(Math.sin(verso - g.rotation.y), Math.cos(verso - g.rotation.y));
        g.rotation.y += diff * Math.min(1, dt * 5);
        const bArrivato = b.meta.distanceTo(b.m.gruppo.position) < 0.2;
        if (bArrivato && ab.incontro === 0) ab.incontro = fase === 'cucciolo' ? 1.2 : 6 + Math.random() * 4;
        if (ab.incontro > 0) {
          ab.incontro -= dt;
          const braccia = ab.m.zampe.slice(0, 2), modo = ab.modoIncontro ?? 0;
          // (a turno: uno parla e gesticola, l'altro ascolta e annuisce)
          const tocca = Math.sin(t * 0.9) > 0 === ab.dati.id < b.dati.id;
          ab.m.corpo.position.y = THREE.MathUtils.lerp(ab.m.corpo.position.y, 0, Math.min(1, dt * 8));
          if (modo === 2) {
            // ballano insieme: saltelli a tempo, braccia su, un giro ogni tanto
            const batt = t * 6.5;
            ab.m.corpo.position.y = Math.abs(Math.sin(batt)) * 0.12;
            ab.m.corpo.rotation.z = Math.sin(batt) * 0.1;
            if (ab.eretto > 0.5) braccia.forEach((z, i) => { z.rotation.x = -2.2 + Math.sin(batt + i * Math.PI) * 0.5; });
            ab.m.testa.rotation.z = Math.sin(batt) * 0.15;
          } else if (modo === 3 && ab.incontro > 1.2 && ab.incontro < 4.2) {
            // un abbraccio: un passetto avanti, braccia aperte e poi strette, testa di lato
            const k = Math.sin(((4.2 - ab.incontro) / 3) * Math.PI);
            ab.m.corpo.position.z = THREE.MathUtils.lerp(ab.m.corpo.position.z, 0.08 * k, Math.min(1, dt * 6));
            ab.m.corpo.rotation.x = 0.06 * k;
            if (ab.eretto > 0.5) braccia.forEach((z, i) => { z.rotation.x = -1.25 * k; z.rotation.z = (i ? -1 : 1) * 0.35 * k; });
            ab.m.testa.rotation.z = (ab.dati.id < b.dati.id ? 1 : -1) * 0.3 * k;
            ab.m.testa.rotation.x = 0;
          } else if (modo === 1) {
            // si raccontano una cosa buffa e ridono: il corpo sussulta, la testa va indietro
            ab.m.corpo.position.y = Math.max(0, Math.sin(t * 13)) * 0.03 * (tocca ? 0.4 : 1);
            ab.m.testa.rotation.x = tocca ? Math.sin(t * 6) * 0.1 : -0.22 + Math.sin(t * 13) * 0.05;
            if (ab.eretto > 0.5) braccia.forEach((z, i) => (z.rotation.x = tocca ? -0.9 - Math.abs(Math.sin(t * 5 + i * 1.5)) * 0.7 : -0.5));
          } else {
            // chiacchiera: chi parla gesticola, chi ascolta annuisce piano
            ab.m.testa.rotation.x = tocca ? Math.sin(t * 6 + g.position.x) * 0.1 : 0.06 + Math.max(0, Math.sin(t * 3.2)) * 0.16;
            ab.m.testa.rotation.z = Math.sin(t * 1.3 + (tocca ? 0 : 1.5)) * 0.1;
            if (ab.eretto > 0.5) braccia.forEach((z, i) => (z.rotation.x = tocca ? -0.7 - Math.abs(Math.sin(t * 4 + i * 1.5)) * 0.7 : THREE.MathUtils.lerp(z.rotation.x, -0.25, Math.min(1, dt * 5))));
          }
          if (modo !== 3) { ab.m.corpo.position.z = THREE.MathUtils.lerp(ab.m.corpo.position.z, 0, Math.min(1, dt * 6)); braccia.forEach((z) => (z.rotation.z = THREE.MathUtils.lerp(z.rotation.z, 0, Math.min(1, dt * 6)))); }
          ab.prossimoBalloon -= dt;
          if (ab.prossimoBalloon <= 0 && fase !== 'cucciolo') {
            ab.prossimoBalloon = 1.6 + Math.random() * 1.6;
            const simboli = modo === 2 ? ['♪', '♫', '♪', '☺'] : modo === 3 ? ['♥', '♥', '☺'] : modo === 1 ? ['☺', '!', '☺', '♪'] : ['♥', '♪', '!', '?', '☺', '…', '✿'];
            if (modo === 2 || modo === 3 || tocca || Math.random() < 0.35) this.fumetto(ab, simboli[Math.floor(Math.random() * simboli.length)]);
          }
          if (ab.incontro <= 0) {
            ab.amico = null;
            ab.incontro = 0;
            ab.m.corpo.position.z = 0;
            ab.m.corpo.rotation.x = 0;
            ab.m.corpo.rotation.z = 0;
            braccia.forEach((z) => (z.rotation.z = 0));
            ab.pausa = 1 + Math.random() * 2;
            if (fase === 'cucciolo') ab.salto = 1; // i cuccioli giocano: saltano insieme
          }
          return;
        }
        ab.m.corpo.position.y = THREE.MathUtils.lerp(ab.m.corpo.position.y, 0, Math.min(1, dt * 8));
        return;
      }
    }

    if (ab.attivita && !cammina) {
      this.faiAttivita(ab, dt, t);
      return;
    }

    if (ab.pausa > 0) {
      ab.vel = 0;
      ab.pausa -= dt;
      // respiro e testolina che si inclina (ci si arriva piano dalla camminata: niente scatti)
      const morbido = Math.min(1, dt * 5);
      ab.m.corpo.position.y = THREE.MathUtils.lerp(ab.m.corpo.position.y, Math.sin(t * 2.2 + g.position.x) * 0.012, morbido);
      ab.m.testa.rotation.x = THREE.MathUtils.lerp(ab.m.testa.rotation.x, 0, morbido);
      ab.m.testa.rotation.z = THREE.MathUtils.lerp(ab.m.testa.rotation.z, Math.sin(t * 0.8 + g.position.z) * 0.15, morbido);
      ab.m.testa.rotation.y = THREE.MathUtils.lerp(ab.m.testa.rotation.y, Math.sin(t * 0.6 + g.position.x) * 0.35, morbido);
      ab.m.zampe.forEach((z) => (z.rotation.x = THREE.MathUtils.lerp(z.rotation.x, 0, Math.min(1, dt * 6))));
      if (ab.m.coda) ab.m.coda.rotation.y = THREE.MathUtils.lerp(ab.m.coda.rotation.y, Math.sin(t * 3) * 0.3, morbido);
      if (ab.pausa <= 0) this.scegliCosaFare(ab);
      return;
    }
    if (dist < 0.15) {
      ab.vel = 0;
      if (!ab.attivita) ab.pausa = 1.5 + Math.random() * 4;
      return;
    }

    // in moto o in bici (chi lavora in giro): va più veloce, seduto, le mani sul manubrio
    const mezzo = ab.attivita?.id === 'lavoro' && ab.attivita.giro && fase !== 'cucciolo' ? defMestiere(ab.dati.mestiere)?.lavoro.mezzo : undefined;
    if (mezzo) {
      this.inSella(ab, mezzo);
      dir.normalize();
      this.sterza(ab, dir, dist, !!ab.percorso);
      g.position.addScaledVector(dir, Math.min(dist, (mezzo === 'moto' ? 2.6 : 1.7) * dt));
      const verso = Math.atan2(dir.x, dir.z);
      const diff = Math.atan2(Math.sin(verso - g.rotation.y), Math.cos(verso - g.rotation.y));
      g.rotation.y += diff * Math.min(1, dt * 5);
      ab.m.corpo.position.y = 0.32 + Math.sin(t * 20) * 0.006;
      ab.m.corpo.rotation.z = -diff * 0.3; // si piega in curva
      ab.m.zampe[0].rotation.x = ab.m.zampe[1].rotation.x = -1.35;
      ab.m.testa.rotation.x = 0;
      ab.passo += dt * 10;
      if (mezzo === 'bici') ab.m.zampe[2].rotation.x = -1.2 + Math.sin(ab.passo) * 0.4, ab.m.zampe[3].rotation.x = -1.2 - Math.sin(ab.passo) * 0.4;
      if (Math.random() < dt * 0.25) this.fumetto(ab, mezzo === 'moto' ? '💨' : '🔔');
      return;
    }

    // camminata: a quattro zampe (su due solo se si stava ancora rimettendo giù).
    // Come un animale vero: parte piano e accelera, curva girando il corpo (non scivola di lato),
    // rallenta nelle curve strette e quando arriva
    const gioca = ab.amico && fase === 'cucciolo';
    const vel = (fase === 'cucciolo' ? (gioca ? 1.5 : 0.7) : 0.95) * (ab.dati.umore > 50 ? 1 : 0.6);
    dir.normalize();
    this.sterza(ab, dir, dist, !!ab.percorso);
    const verso = Math.atan2(dir.x, dir.z);
    const diff = Math.atan2(Math.sin(verso - g.rotation.y), Math.cos(verso - g.rotation.y));
    g.rotation.y += diff * Math.min(1, dt * 5);
    const allineato = Math.max(0, Math.cos(diff));
    const voluta = vel * (0.2 + 0.8 * allineato) * Math.min(1, 0.35 + dist / 0.8);
    ab.vel += (voluta - ab.vel) * Math.min(1, dt * (voluta > ab.vel ? 3 : 6));
    // si va dove guarda il muso, con un po' della direzione voluta (così non gira in tondo intorno alla meta)
    const muso = new THREE.Vector3(Math.sin(g.rotation.y), 0, Math.cos(g.rotation.y)).multiplyScalar(0.75).addScaledVector(dir, 0.25).normalize();
    g.position.addScaledVector(muso, Math.min(dist, ab.vel * dt));
    // le zampe vanno a tempo con la velocità vera: niente passi sul posto, nemmeno spingendo contro qualcosa
    const ritmo = Math.min(1.2, Math.min(ab.vel, (ab.velVera ?? ab.vel) + 0.12) / Math.max(0.1, vel));
    const morbido = Math.min(1, dt * 8);
    ab.m.testa.rotation.x = THREE.MathUtils.lerp(ab.m.testa.rotation.x, 0, morbido);
    ab.m.testa.rotation.y = THREE.MathUtils.lerp(ab.m.testa.rotation.y, THREE.MathUtils.clamp(diff, -0.5, 0.5), Math.min(1, dt * 6)); // guarda dove sta per girare
    // il saltello del passo è una curva morbida (prima rimbalzava a punta a ogni appoggio)
    const saltello = (p: number) => 0.5 - 0.5 * Math.cos(p * 2);
    if (ab.eretto > 0.6) {
      ab.passo += dt * 8 * ritmo;
      ab.m.corpo.position.y = THREE.MathUtils.lerp(ab.m.corpo.position.y, saltello(ab.passo) * 0.05, morbido);
      ab.m.corpo.rotation.z = Math.sin(ab.passo) * 0.06; // ondeggia da un piede all'altro
      ab.m.zampe.forEach((z, i) => (z.rotation.x = Math.sin(ab.passo + (i % 2 === 0 ? 0 : Math.PI) + (i < 2 ? Math.PI : 0)) * (i < 2 ? 0.5 : 0.65)));
    } else {
      ab.passo += dt * (gioca ? 16 : 11) * (0.6 + 0.4 * ampiezzaPasso(ab.m)) * ritmo; // le zampe lunghe fanno passi più lenti
      ab.m.corpo.position.y = THREE.MathUtils.lerp(ab.m.corpo.position.y, saltello(ab.passo) * 0.09 * ritmo, morbido);
      ab.m.testa.rotation.z = THREE.MathUtils.lerp(ab.m.testa.rotation.z, Math.sin(ab.passo) * 0.06, morbido);
      ab.m.zampe.forEach((z, i) => (z.rotation.x = Math.sin(ab.passo + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.7 * ampiezzaPasso(ab.m)));
    }
    if (ab.m.coda) ab.m.coda.rotation.y = THREE.MathUtils.lerp(ab.m.coda.rotation.y, Math.sin(ab.passo) * 0.4, morbido);
  }

  // ---------- fisica: nessuno passa attraverso le case, gli attrezzi, il laghetto o gli altri ----------

  private ostacoli: Impronta[] = [];
  private tagli: Taglio[] = [];
  /** L'ultimo tocco con l'accetta: dove e su cosa. */
  private ultimoColpo: { taglio: Taglio; x: number; y: number; t: number } | null = null;
  private ostacoliTra = 0;

  /** Raggio d'ingombro di un animale: mezza larghezza del corpo (i piccoli sono più piccoli). */
  private spazioDi(ab: Abitante): number {
    return this.misuraAnimale(ab).r;
  }

  /** Quanto è largo e lungo l'animale visto dall'alto (misurato sul modello, una volta sola). */
  private misuraAnimale(ab: Abitante): { r: number; mezza: number; alta: number } {
    const g = ab.m.gruppo;
    let m = g.userData.misura as { r: number; mezza: number; alta: number; scala: number } | undefined;
    if (!m || Math.abs(m.scala - g.scale.x) > 0.01) {
      const rot = g.rotation.y;
      g.rotation.y = 0;
      const box = rettangoloAlSuolo(g, 99);
      g.rotation.y = rot;
      g.updateMatrixWorld(true);
      const largo = box ? (box[1] - box[0]) / 2 : 0.3, lungo = box ? (box[3] - box[2]) / 2 : 0.3;
      // il corpo (senza coda e muso che sporgono): un po' meno della scatola intera
      const r = THREE.MathUtils.clamp(largo * 0.9, 0.14, 0.56);
      // quanto è alto (fino alla punta delle orecchie): serve per sapere sotto che cosa passa
      const pelle = g.getObjectByName('pelle') as THREE.SkinnedMesh | undefined;
      const alta = pelle?.boundingBox ? pelle.boundingBox.max.y * g.scale.y + 0.04 : 1.2;
      m = { r, mezza: Math.max(0, lungo * 0.9 - r), alta, scala: g.scale.x }; // (fino al muso: due cavalli che si incrociano non si toccano con la testa)
      g.userData.misura = m;
    }
    return m;
  }

  /** L'animale visto dall'alto: una capsula lunga quanto il suo corpo, nella direzione in cui guarda. */
  private capsula(ab: Abitante): Capsula {
    const g = ab.m.gruppo, { r, mezza } = this.misuraAnimale(ab);
    return { x: g.position.x, z: g.position.z, dx: Math.sin(g.rotation.y), dz: Math.cos(g.rotation.y), mezza, r };
  }

  /** L'impronta di una cosa che Giada può spostare (una casa porta con sé i suoi attrezzi). */
  private improntaCosa(k: string, g: THREE.Object3D): Impronta[] {
    const out: Impronta[] = [];
    const metti = (i: Impronta | null, chi?: string) => { if (i) { if (chi) i.chi = chi; out.push(i); } };
    if (!g.visible) return out;
    if (k.startsWith('b:')) {
      const id = k.slice(2);
      metti(improntaDi(g, { nome: k, margine: 0.05, squadrata: true }));
      g.updateMatrixWorld(true);
      // la pedana dove l'animale sta a lavorare: lì non si mette niente e non cresce niente (ma ci si cammina)
      const sta = trovaPostazione(g);
      if (sta) {
        const w = postoNelMondo(g), c = Math.cos(w.rot), s = Math.sin(w.rot);
        const mondo = (x: number, z: number) => ({ x: w.x + (x * c + z * s) * w.scala, z: w.z + (-x * s + z * c) * w.scala });
        if (sta.pedana) out.push({ tipo: 'scatola', ...mondo(sta.pedana.x, sta.pedana.z), hx: (sta.pedana.hx + 0.3) * w.scala, hz: (sta.pedana.hz + 0.3) * w.scala, rot: w.rot + sta.pedana.rot, nome: k + ':pedana', soloPosto: true });
        else out.push({ tipo: 'cerchio', ...mondo(sta.x, sta.z), r: 0.6, nome: k + ':pedana', soloPosto: true });
      }
      const v = new THREE.Vector3();
      g.traverse((ch) => {
        const r = ch.userData.spazio as number | undefined;
        if (!r || ch === g) return;
        const i = improntaDi(ch, { nome: k + ':attrezzo', quota: 1.2 });
        if (i) metti(i, ch.userData.suaPostazione ? id : undefined);
        else { ch.getWorldPosition(v); metti({ tipo: 'cerchio', x: v.x, z: v.z, r, nome: k + ':attrezzo' }, ch.userData.suaPostazione ? id : undefined); }
      });
      return out;
    }
    if (k === 'c:staccionata') { const w = postoNelMondo(g); return [{ tipo: 'cerchio', x: w.x, z: w.z, r: 1.6, nome: k }]; }
    if (k === 'c:laghetto') {
      const w = postoNelMondo(g);
      // la sabbia intorno all'acqua (gli animali hanno la loro riva in fisica(): questa serve per non metterci sopra le cose)
      return [{ tipo: 'scatola', x: w.x, z: w.z, hx: 2.4 * 1.12, hz: 1.6 * 1.12, rot: w.rot, nome: k, soloPosto: true }];
    }
    if (k === 'c:sentiero' || k === 'c:lanterne') return out;
    if (k === 'castagno' || k === 'grande' || k === 'nido' || k === 'corvo') {
      metti(improntaDi(g, { nome: k, tonda: true, quota: k === 'corvo' ? 0.5 : 0.9 }));
      return out;
    }
    metti(improntaDi(g, { nome: k, tonda: k.startsWith('q:') }) ?? (k.startsWith('o:') ? { tipo: 'cerchio', x: g.position.x, z: g.position.z, r: 0.25, nome: k } : null));
    return out;
  }

  /** Le cose del villaggio che non sono natura, nell'ordine in cui si tengono il posto (le prime non si spostano mai). */
  private cosePiazzate(): [string, THREE.Object3D][] {
    const out: [string, THREE.Object3D][] = [['nido', this.nido], ['corvo', this.corvo.gruppo], ['quaderno', this.quaderno]];
    if (this.grande) out.push(['grande', this.grande]);
    for (const [id, g] of this.strutture) if (id === 'lanterne') g.children.forEach((l, i) => out.push(['lanterna' + i, l]));
    out.push(['castagno', this.castagno]);
    for (const [t, e] of this.edifici) out.push(['e:' + t, e]);
    for (const [id, b] of this.botteghe) out.push(['b:' + id, b]);
    for (const [id, g] of this.strutture) if (id !== 'sentiero' && id !== 'lanterne' && g.scale.x >= 0.5) out.push(['c:' + id, g]);
    for (const [id, g] of this.aiuole) out.push(['a:' + id, g]);
    for (const [id, g] of this.quadri) out.push(['q:' + id, g]);
    for (const [id, g] of this.oggetti) out.push(['o:' + id, g]);
    return out;
  }

  /** Due cose che stanno bene una sull'altra: il nido dentro la staccionata, il ponticello sul laghetto. */
  private amiche(a: string, b: string): boolean {
    const c = (x: string) => x.split(':').slice(0, 2).join(':');
    const [x, y] = [c(a), c(b)].sort();
    return x === y || (x === 'c:staccionata' && y === 'nido') || (x === 'c:laghetto' && y === 'c:ponticello');
  }

  /**
   * Nessuna cosa dentro un'altra: chi è stato messo sopra qualcosa (da Giada o in automatico)
   * scivola nel posto libero più vicino. Le prime della lista tengono il loro posto.
   */
  private risolviPosti() {
    const fatte: Impronta[] = [];
    for (const [k, g] of this.cosePiazzate()) {
      let mie = k.startsWith('lanterna') ? [improntaDi(g, { nome: k, tonda: true })].filter((x): x is Impronta => !!x) : this.improntaCosa(k, g);
      const urta = (l: Impronta[]) => l.some((i) => fatte.some((f) => !this.amiche(i.nome ?? '', f.nome ?? '') && sovrapposte(i, f, 0.12)));
      if (this.spostando !== k && mie.length && urta(mie) && !['nido', 'corvo', 'quaderno', 'grande'].includes(k) && !k.startsWith('lanterna')) {
        const p = this.postoSenzaUrti(k, g, g.position.x, g.position.z, fatte);
        if (p) { g.position.x = p.x; g.position.z = p.z; g.updateMatrixWorld(true); mie = this.improntaCosa(k, g); }
      }
      fatte.push(...mie);
    }
  }

  /** Il posto libero più vicino a (x, z) per la cosa k: a spirale, mezzo metro alla volta. */
  private postoSenzaUrti(k: string, g: THREE.Object3D, x: number, z: number, altre?: Impronta[]): { x: number; z: number } | null {
    const tutte = altre ?? this.cosePiazzate().filter(([kk]) => kk !== k).flatMap(([kk, o]) => kk.startsWith('lanterna') ? [improntaDi(o, { nome: kk, tonda: true })].filter((i): i is Impronta => !!i) : this.improntaCosa(kk, o));
    const x0 = g.position.x, z0 = g.position.z;
    const casa = k.startsWith('b:') || k.startsWith('e:') || k === 'c:acquario' || k === 'c:museo';
    const lim = casa ? this.raggio + 9 : Math.max(3, this.raggio - 1);
    let trovato: { x: number; z: number } | null = null;
    for (let giro = 0; giro <= 24 && !trovato; giro++) {
      const d = giro * 0.5, n = giro === 0 ? 1 : Math.max(8, Math.round(d * 6));
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const px = Math.round((x + Math.cos(a) * d) * 2) / 2, pz = Math.round((z + Math.sin(a) * d) * 2) / 2;
        if (Math.hypot(px, pz) > lim) continue;
        g.position.x = px; g.position.z = pz;
        g.updateMatrixWorld(true);
        const mie = this.improntaCosa(k, g);
        if (!mie.some((m) => tutte.some((f) => !this.amiche(m.nome ?? '', f.nome ?? '') && sovrapposte(m, f, 0.12)))) { trovato = { x: px, z: pz }; break; }
      }
    }
    g.position.x = x0; g.position.z = z0;
    g.updateMatrixWorld(true);
    return trovato;
  }

  /** Le cose ferme che non sono natura (case, attrezzi, edifici, costruzioni, castagno, nido...). */
  private improntePiazzate(perPosto = false): Impronta[] {
    const out: Impronta[] = [];
    for (const [k, g] of this.cosePiazzate()) {
      if (k.startsWith('lanterna')) { const i = improntaDi(g, { nome: 'lanterna', tonda: true }); if (i) out.push(i); continue; }
      out.push(...this.improntaCosa(k, g).filter((i) => perPosto || !i.soloPosto));
    }
    return out;
  }

  /**
   * Tutte le cose ferme del villaggio con la loro impronta per terra: case, attrezzi, edifici, costruzioni,
   * il castagno, il grande albero, il nido, il corvo, il quaderno, gli alberi del bosco, cespugli, sassi, tronchi...
   */
  impronte(): Impronta[] {
    const o = this.improntePiazzate();
    const metti = (i: Impronta | null) => { if (i) o.push(i); };
    for (const c of this.bosco.children) {
      if (!c.visible) continue;
      const cosa = c.userData.cosa as string;
      if (cosa === 'piccolo') continue; // fiori, ciuffi e funghi: ci si passa sopra
      if (cosa === 'albero') {
        const tronco = improntaDi(c, { nome: 'albero', tonda: true, quota: 0.3 });
        metti(tronco);
        // i rami bassi e la chioma: i piccoli ci passano sotto, i grandi ci girano intorno
        for (const i of impronteAlteDi(c, 0.3, Scena.TESTA, { nome: 'albero', tonda: true, bassa: tronco })) o.push(i);
      } else metti(improntaDi(c, { nome: cosa, quota: 0.5 }));
    }
    // le parti alte delle cose messe nel villaggio: la chioma del castagno e del grande albero, le grondaie
    // e i tettucci delle case, le tende e gli stendini (chi è più basso ci passa sotto)
    for (const [k, g] of this.cosePiazzate()) {
      if (!g.visible || k.startsWith('lanterna') || k === 'c:sentiero' || k === 'c:lanterne') continue;
      // (finché la cosa non si muove, le sue parti alte sono quelle di prima)
      const w = postoNelMondo(g);
      let fatte = g.userData.alteFatte as { x: number; z: number; rot: number; scala: number; n: number; out: Impronta[] } | undefined;
      if (!fatte || fatte.x !== w.x || fatte.z !== w.z || fatte.rot !== w.rot || fatte.scala !== w.scala || fatte.n !== g.children.length) {
        const out: Impronta[] = [];
        const albero = k === 'castagno' || k === 'grande';
        const bassa = this.improntaCosa(k, g).find((i) => i.nome === k && !i.soloPosto) ?? null;
        out.push(...impronteAlteDi(g, albero ? 0.5 : k === 'corvo' ? 0.5 : 0.9, Scena.TESTA, { nome: k, tonda: albero, bassa }));
        if (k.startsWith('b:')) g.traverse((ch) => {
          if (ch === g || !ch.userData.spazio) return;
          const sotto = improntaDi(ch, { quota: 1.2 });
          for (const i of impronteAlteDi(ch, 1.2, Scena.TESTA, { nome: k + ':attrezzo', bassa: sotto })) { if (ch.userData.suaPostazione) i.chi = k.slice(2); out.push(i); }
        });
        g.userData.alteFatte = fatte = { x: w.x, z: w.z, rot: w.rot, scala: w.scala, n: g.children.length, out };
      }
      for (const i of fatte.out) o.push(i);
    }
    for (const c of this.selvatici.children) if (c.visible) metti(improntaDi(c, { nome: 'sasso', quota: 0.5 }));
    for (const c of this.castoro.ostacoli()) o.push({ tipo: 'cerchio', ...c, nome: 'castoro' });
    for (const c of this.castoro.tronchi) metti(improntaDi(c, { nome: 'castoro', quota: 0.9 }));
    for (const c of this.sentieri.ostacoli()) o.push({ tipo: 'cerchio', ...c, nome: 'castoro' }); // (i pali dei portali: come il castoro, non contano tra le sovrapposizioni)
    const scatola = new THREE.Box3();
    // (solo quello che sta in piedi: le pietre del sentiero si calpestano)
    for (const ch of this.sentieri.lungoIlSentiero) if (ch.visible && (ch.userData.inPiedi ||= scatola.setFromObject(ch).max.y > 0.3)) metti(improntaDi(ch, { nome: 'castoro', quota: 0.9 }));
    for (const pt of this.sentieri.portali) {
      for (const ch of pt.children) if ((ch.userData.inPiedi ||= scatola.setFromObject(ch).max.y > 0.3)) metti(improntaDi(ch, { nome: 'castoro', quota: 0.9 }));
      for (const i of impronteAlteDi(pt, 0.9, Scena.TESTA, { nome: 'castoro' })) o.push(i); // la traversa e i cartelli: gli alti non ci sbattono la testa
    }
    for (const t of this.tagli) if (t.legna.visible) o.push({ tipo: 'cerchio', x: t.legna.position.x, z: t.legna.position.z, r: 0.5, nome: 'legna' });
    // gli addobbi delle feste: come il castoro, non contano tra le sovrapposizioni (vanno e vengono)
    if (this.addobbi) for (const c of this.addobbi.ostacoli()) o.push({ tipo: 'cerchio', ...c, nome: 'castoro' });
    return o;
  }

  /** Le cose ferme come ostacoli per chi cammina. */
  /** Fin dove si cammina: un po' oltre la casa più lontana (più in là c'è solo bosco, e i posti in fondo ai sentieri). */
  private fuoriDa = 40;

  private rifaiOstacoli() {
    const o = this.impronte();
    let lontana = this.raggio - 1;
    for (const b of this.botteghe.values()) lontana = Math.max(lontana, Math.hypot(b.position.x, b.position.z));
    this.fuoriDa = lontana + 3.5;
    // mentre qualcuno pesca, gli altri non si mettono sul pontile davanti a lui
    if (this.pescata) {
      const pp = this.pescata.piedi;
      o.push({ tipo: 'cerchio', x: pp.x, z: pp.z, r: 1.6 });
    }
    // l'erba sotto i piedi e il viale non servono: solo le cose fin dove si cammina
    // (le case al limite del bosco stanno fino a 9 metri fuori dalla radura, con i loro attrezzi e giardinetti)
    const lim = this.raggio + 12;
    const nuovi = o.filter((i) => Math.hypot(i.x, i.z) < lim + raggioDi(i));
    // (se non è cambiato niente restano quelli di prima, con la loro griglia: si rifà solo quando serve)
    let firma = nuovi.length;
    for (const i of nuovi) firma = (firma * 31 + Math.round(i.x * 50) * 7 + Math.round(i.z * 50) * 13 + Math.round(raggioDi(i) * 50) + (i.tipo === 'scatola' ? Math.round(i.rot * 50) * 3 : 0)) | 0;
    if (firma === this.firmaOstacoli && nuovi.length === this.ostacoli.length) return;
    this.firmaOstacoli = firma;
    this.ostacoli = nuovi;
    this.ostacoliVer++;
    // la griglia: ogni quadrato di 2 metri sa quali cose ha vicino, così chi cammina guarda solo quelle
    this.celle.clear();
    const L = Scena.LATO_CELLA, M = Scena.MARGINE_CELLA;
    for (const i of nuovi) {
      const R = raggioDi(i) + M;
      for (let cx = Math.floor((i.x - R) / L); cx <= Math.floor((i.x + R) / L); cx++) for (let cz = Math.floor((i.z - R) / L); cz <= Math.floor((i.z + R) / L); cz++) {
        const k = (cx + 512) * 1024 + cz + 512;
        const l = this.celle.get(k);
        if (l) l.push(i); else this.celle.set(k, [i]);
      }
    }
  }
  private ostacoliVer = 0;
  private firmaOstacoli = 0;
  private celle = new Map<number, Impronta[]>();
  private static readonly TESTA = 2.1; // più in alto di così non ci arriva nessuno
  private static readonly LATO_CELLA = 2;
  private static readonly MARGINE_CELLA = 1.9; // fin dove guarda chi cammina (il più grosso, con la sua sonda per sterzare)
  private static readonly NESSUNA: Impronta[] = [];

  /** Le cose ferme vicine a un punto (tutte quelle a meno di MARGINE_CELLA metri, e qualcuna in più). */
  private vicine(x: number, z: number): Impronta[] {
    return this.celle.get((Math.floor(x / Scena.LATO_CELLA) + 512) * 1024 + Math.floor(z / Scena.LATO_CELLA) + 512) ?? Scena.NESSUNA;
  }

  /** Solo per le prove: le cose ferme che si sovrappongono (dovrebbe essere vuoto). */
  sovrapposizioni(margine = 0): string[] {
    const tutte = [...this.impronte().filter((i) => i.nome !== 'castoro' && i.sopra === undefined), ...this.improntePiazzate(true).filter((i) => i.soloPosto)];
    const out: string[] = [];
    for (let i = 0; i < tutte.length; i++) {
      for (let j = i + 1; j < tutte.length; j++) {
        const a = tutte[i], b = tutte[j];
        if (Math.hypot(a.x - b.x, a.z - b.z) > raggioDi(a) + raggioDi(b) + margine) continue;
        if (this.amiche(a.nome ?? '', b.nome ?? '')) continue;
        if (sovrapposte(a, b, margine)) out.push(`${a.nome}@${a.x.toFixed(1)},${a.z.toFixed(1)} ↔ ${b.nome}@${b.x.toFixed(1)},${b.z.toFixed(1)}`);
      }
    }
    return out;
  }

  /**
   * La casa di chi sta andando (o è) al suo banco di lavoro: il banco è attaccato al muro,
   * quindi lì il muro di casa sua non lo spinge via. Per tutti gli altri restituisce null.
   */
  private casaMia(ab: Abitante): string | null {
    if (ab.attivita?.id !== 'lavoro' || ab.attivita.giro) return null;
    const p = this.postazione(ab);
    return p && p.punto.distanceTo(ab.m.gruppo.position) < 1.2 ? 'b:' + ab.dati.id : null;
  }

  /**
   * La meta scelta può essere capitata dentro una casa, un attrezzo, un sasso o nell'acqua: la sposta
   * nel punto libero lì accanto, così l'animale ci arriva davvero invece di spingere contro il muro.
   * (Il banco di lavoro e la porta di casa sono già al posto giusto: quelli non si toccano.)
   */
  private liberaMeta(ab: Abitante) {
    const m = ab.meta;
    if (!Number.isFinite(m.x + m.z)) return;
    if (ab.attivita?.id === 'lavoro' && !ab.attivita.giro) return;
    if (this.momento() === 'notte' && ab.sveglio <= 0) return; // la porta di casa: già scelta libera in casa()
    if (this.festa?.raduno || this.pescata?.id === ab.dati.id) return;
    const r = this.spazioDi(ab) + 0.06, alta = this.misuraAnimale(ab).alta;
    const x0 = m.x, z0 = m.z;
    for (let giro = 0; giro < 4; giro++) {
      let mosso = false;
      for (const o0 of this.vicine(m.x, m.z)) {
        const o = strato(o0, alta);
        if (!o || o.chi === ab.dati.id) continue;
        const ro = raggioDi(o) + r;
        if (Math.abs(o.x - m.x) > ro || Math.abs(o.z - m.z) > ro) continue;
        const f = spintaFuori(m.x, m.z, r, o);
        if (!f) continue;
        m.x += f.x * (f.d + 0.02); m.z += f.z * (f.d + 0.02);
        mosso = true;
      }
      const lg = this.strutture.get('laghetto');
      if (lg) {
        const cr = Math.cos(lg.rotation.y), sr = Math.sin(lg.rotation.y);
        const X = m.x - lg.position.x, Z = m.z - lg.position.z;
        const fuori = fuoriDalLago(X * cr - Z * sr, X * sr + Z * cr, 1.04 + r * 0.3);
        if (fuori) { m.x = lg.position.x + fuori[0] * cr + fuori[1] * sr; m.z = lg.position.z - fuori[0] * sr + fuori[1] * cr; mosso = true; }
      }
      if (!mosso) break;
    }
    if (this.arredo.terreno) this.fuoriDallAcqua(m, r);
    // stretta tra due cose (spinta fuori da una finiva nell'altra): il punto libero più vicino, a cerchi sempre più larghi
    const dentro = (x: number, z: number) => this.vicine(x, z).some((o0) => { const o = strato(o0, alta); return !!o && o.chi !== ab.dati.id && !!spintaFuori(x, z, r, o); });
    if (dentro(m.x, m.z) || Math.hypot(m.x - x0, m.z - z0) > 2.5) {
      m.x = x0; m.z = z0;
      const libero = this.liberoPer(ab);
      cerca: for (let d = 0.3; d <= 3; d += 0.3) {
        const n = Math.max(8, Math.round(d * 8));
        for (let k = 0; k < n; k++) {
          const a = (k / n) * Math.PI * 2, x = x0 + Math.cos(a) * d, z = z0 + Math.sin(a) * d;
          if (libero(x, z)) { m.x = x; m.z = z; break cerca; }
        }
      }
    }
  }

  /** Camminando, gira intorno a quello che ha davanti invece di andarci contro. */
  private sterza(ab: Abitante, dir: THREE.Vector3, dist: number, soloAnimali = false) {
    const p = ab.m.gruppo.position, ra = this.spazioDi(ab) + this.misuraAnimale(ab).mezza * 0.5;
    let sx = 0, sz = 0;
    const R = ra + 0.15, sonda = R + 0.9;
    const mia = this.casaMia(ab);
    const alta = this.misuraAnimale(ab).alta;
    for (const o0 of soloAnimali ? Scena.NESSUNA : this.vicine(p.x, p.z)) {
      const o = strato(o0, alta);
      if (!o || o.chi === ab.dati.id || (mia && o.nome === mia)) continue;
      if (Math.abs(o.x - p.x) > sonda + raggioDi(o) || Math.abs(o.z - p.z) > sonda + raggioDi(o)) continue;
      const f = spintaFuori(p.x, p.z, sonda, o);
      if (!f) continue;
      const verso = sonda - f.d; // quanto manca al bordo della cosa
      if (dist < verso) continue; // la meta è prima dell'ostacolo
      const ux = -f.x, uz = -f.z;
      const avanti = ux * dir.x + uz * dir.z;
      if (avanti <= 0.05) continue;
      // di lato: sceglie una parte e la tiene finché non ha girato intorno (se no tentenna a destra e sinistra)
      const lato = ab.latoSterza ??= Math.sign(dir.x * uz - dir.z * ux) || (hash(ab.dati.id) % 2 ? 1 : -1);
      const forza = avanti * (1 - Math.max(0, verso - R) / 0.9) * 2;
      sx += -uz * lato * forza - ux * forza * 0.3;
      sz += ux * lato * forza - uz * forza * 0.3;
    }
    // e intorno ai laghetti scavati: guarda un passo avanti, se c'è acqua gira
    if (this.arredo.terreno && !soloAnimali) {
      for (const avanti of [0.6, 1.2]) {
        const ax = p.x + dir.x * avanti, az = p.z + dir.z * avanti;
        if (!this.inAcqua(ax, az) || dist < avanti) continue;
        const lato = ab.latoSterza ??= hash(ab.dati.id) % 2 ? 1 : -1;
        sx += -dir.z * lato * 1.6 / avanti;
        sz += dir.x * lato * 1.6 / avanti;
        break;
      }
    }
    // e intorno agli altri animali che stanno fermi (seduti, al lavoro, a dormire)
    for (const b of this.abitanti.values()) {
      if (b === ab || this.trattenuti.has(b.dati.id)) continue;
      const q = b.m.gruppo.position;
      const dx = q.x - p.x, dz = q.z - p.z;
      if (Math.abs(dx) > 2 || Math.abs(dz) > 2) continue;
      const d = Math.hypot(dx, dz), R = this.spazioDi(b) + ra + 0.1;
      if (d > R + 0.8 || d < 1e-4 || dist < d) continue;
      const ux = dx / d, uz = dz / d, avanti = ux * dir.x + uz * dir.z;
      if (avanti <= 0.1) continue;
      const lato = ab.latoSterza ??= Math.sign(dir.x * uz - dir.z * ux) || (hash(ab.dati.id) % 2 ? 1 : -1);
      const fermo = b.pausa > 0 || b.dati.addormentato || b.meta.distanceTo(q) < 0.15;
      const forza = avanti * (1 - Math.max(0, d - R) / 0.8) * (fermo ? 2 : 0.8);
      sx += -uz * lato * forza;
      sz += ux * lato * forza;
    }
    // e intorno a Giada, quando cammina nel villaggio
    if (this.aPiedi && !this.cine) {
      const dx = this.piedi.x - p.x, dz = this.piedi.z - p.z, d = Math.hypot(dx, dz), R = Scena.CORPO_GIADA + ra + 0.15;
      if (d < R + 0.9 && d > 1e-4 && dist >= d) {
        const ux = dx / d, uz = dz / d, avanti = ux * dir.x + uz * dir.z;
        if (avanti > 0.1) {
          const lato = ab.latoSterza ??= Math.sign(dir.x * uz - dir.z * ux) || (hash(ab.dati.id) % 2 ? 1 : -1);
          const forza = avanti * (1 - Math.max(0, d - R) / 0.9) * 2;
          sx += -uz * lato * forza;
          sz += ux * lato * forza;
        }
      }
    }
    if (sx || sz) {
      dir.x += sx;
      dir.z += sz;
      dir.normalize();
    } else ab.latoSterza = undefined;
  }

  /** Sta fermo apposta? (dorme, lavora al banco, fa la sua attività, chiacchiera) */
  private staFermo(ab: Abitante): boolean {
    return ab.dati.addormentato || (ab.pausa <= 0 && ab.meta.distanceTo(ab.m.gruppo.position) < 0.15 && !!ab.attivita) || this.allaPostazione(ab) || (!!ab.amico && ab.incontro > 0);
  }

  /** Dopo che tutti si sono mossi: nessuno resta dentro le cose o addosso agli altri, e chi si incastra si ferma. */
  private rotolano(dt: number) {
    const s = this.sciolti!, passanti = [...this.abitanti.values()].filter((a) => a.m.gruppo.visible && !a.inCasa).map((a) => { const p = a.m.gruppo.position, m = this.misuraAnimale(a); return s.passante(a.dati.id, p.x, p.z, m.r, p.y + m.alta, dt); });
    if (this.aPiedi) passanti.push(s.passante('giada', this.camera.position.x, this.camera.position.z, 0.3, 1.5, dt));
    const lg = this.strutture.get('laghetto'), cr = lg ? Math.cos(lg.rotation.y) : 1, sr = lg ? Math.sin(lg.rotation.y) : 0, terreno = this.arredo.terreno;
    s.passo(dt, passanti, {
      terra: (x, z) => altezzaTerreno(terreno, x, z), cose: (x, z) => this.vicine(x, z), confine: this.fuoriDa,
      lago: (x, z) => {
        if (lg) {
          const X = x - lg.position.x, Z = z - lg.position.z, a = X * cr - Z * sr, b = X * sr + Z * cr, f = fuoriDalLago(a, b, 1);
          if (f) { const dx = f[0] - a, dz = f[1] - b, l = Math.hypot(dx, dz) || 1; return { x: (dx * cr + dz * sr) / l, z: (-dx * sr + dz * cr) / l, y: 0.03 }; }
        }
        return terreno && altezzaTerreno(terreno, x, z) < LIVELLO_ACQUA ? { x: 0, z: 0, y: LIVELLO_ACQUA } : null;
      },
    });
  }

  private fisica(dt: number) {
    this.ostacoliTra -= dt;
    if (this.ostacoliTra <= 0) {
      this.ostacoliTra = 0.5;
      this.rifaiOstacoli();
    }
    const lg = this.strutture.get('laghetto');
    const tutti = [...this.abitanti.values()].filter((ab) => !this.trattenuti.has(ab.dati.id) && ab.dati.id !== this.pescata?.id && ab.m.gruppo.visible);
    // chi sta fermo apposta (dorme, lavora alla postazione, chiacchiera) si sposta meno degli altri
    const fermo = (ab: Abitante) => this.staFermo(ab);
    // (nessuno si perde nel nulla: se un conto è andato storto torna a casa)
    for (const ab of tutti) { const q = ab.m.gruppo.position; if (!Number.isFinite(q.x + q.y + q.z)) { q.copy(this.casa(ab)); ab.meta.copy(q); } }
    const caps = new Map<Abitante, Capsula>();
    const dovCast = this.castoro.ostacoli()[0];
    const cast: Impronta | null = dovCast ? { tipo: 'cerchio', x: dovCast.x, z: dovCast.z, r: 0.5 } : null;
    for (let giro = 0; giro < 3; giro++) {
      // tra animali: ognuno il suo spazio (corpo contro corpo, per tutta la lunghezza)
      for (const ab of tutti) caps.set(ab, this.capsula(ab));
      for (let i = 0; i < tutti.length; i++) {
        const a = tutti[i], ca = caps.get(a)!;
        for (let j = i + 1; j < tutti.length; j++) {
          const b = tutti[j], cb = caps.get(b)!;
          const R = ca.r + cb.r;
          const lim = R + ca.mezza + cb.mezza;
          if (Math.abs(ca.x - cb.x) > lim || Math.abs(ca.z - cb.z) > lim) continue;
          const [ax, az, bx, bz] = piuViciniCapsule(ca, cb);
          let dx = bx - ax, dz = bz - az, d = Math.hypot(dx, dz);
          if (d >= R) continue;
          if (d < 1e-4) { dx = cb.x - ca.x || 1; dz = cb.z - ca.z; d = 0; }
          const l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l;
          const spinta = R - d;
          const fa = fermo(a), fb = fermo(b);
          // (chi dorme o lavora al banco non si sposta: è chi passa che gli gira intorno; chi è seduto o chiacchiera si scosta appena)
          const duro = (x: Abitante) => x.dati.addormentato || !!x.dormeQui || this.allaPostazione(x); // questi non si spostano proprio
          const ka = fa === fb ? 0.5 : fa ? (duro(a) ? 0 : 0.12) : (duro(b) ? 1 : 0.88), kb = 1 - ka;
          const pa = a.m.gruppo.position, pb = b.m.gruppo.position;
          pa.x -= ux * spinta * ka; pa.z -= uz * spinta * ka;
          pb.x += ux * spinta * kb; pb.z += uz * spinta * kb;
          ca.x = pa.x; ca.z = pa.z; cb.x = pb.x; cb.z = pb.z;
        }
      }
      // Giada che cammina nel villaggio: gli animali le lasciano il passo (chi sta fermo apposta resta dov'è)
      if (this.aPiedi && !this.cine) {
        for (const ab of tutti) {
          if (fermo(ab)) continue;
          const c = caps.get(ab)!;
          const lim = c.r + c.mezza + Scena.CORPO_GIADA;
          if (Math.abs(c.x - this.piedi.x) > lim || Math.abs(c.z - this.piedi.z) > lim) continue;
          const [qx, qz] = piuVicinoCapsula(c, this.piedi.x, this.piedi.z);
          const dx = qx - this.piedi.x, dz = qz - this.piedi.z, d = Math.hypot(dx, dz), R = c.r + Scena.CORPO_GIADA;
          if (d >= R || d < 1e-4) continue;
          const p = ab.m.gruppo.position;
          p.x += (dx / d) * (R - d); p.z += (dz / d) * (R - d);
        }
      }
      // le cose del villaggio: nessuna parte del corpo ci entra dentro (queste vincono sugli altri animali)
      for (const ab of tutti) {
        const p = ab.m.gruppo.position;
        const c = this.capsula(ab);
        const lim = c.r + c.mezza;
        const mia = this.casaMia(ab);
        const alta = this.misuraAnimale(ab).alta;
        for (const o0 of this.vicine(p.x, p.z)) {
          const o = strato(o0, alta);
          if (!o || (mia && o.nome === mia)) continue;
          const ro = raggioDi(o) + lim;
          if (Math.abs(o.x - p.x) > ro || Math.abs(o.z - p.z) > ro) continue;
          if (o.chi === ab.dati.id && ab.attivita?.id === 'lavoro' && !ab.attivita.giro) {
            // il suo banco, mentre ci lavora: ci sta attaccato (fin dove è stato misurato), ma non ci passa attraverso
            const rb = this.raggioAlBanco(ab, o);
            const f = rb > 0.03 ? spintaFuori(p.x, p.z, rb, o) : null;
            if (f) { p.x += f.x * (f.d + 0.002); p.z += f.z * (f.d + 0.002); }
            continue;
          }
          for (let k = 0; k < 2; k++) {
            let peggio: { x: number; z: number; d: number } | null = null;
            for (const [qx, qz] of puntiCapsula({ ...c, x: p.x, z: p.z })) {
              const f = spintaFuori(qx, qz, c.r, o);
              if (f && (!peggio || f.d > peggio.d)) peggio = f;
            }
            if (!peggio) break;
            p.x += peggio.x * (peggio.d + 0.002);
            p.z += peggio.z * (peggio.d + 0.002);
          }
        }
        // il castoro al lavoro va avanti e indietro per conto suo: gli si lascia il passo, dov'è adesso
        if (cast) for (const [qx, qz] of puntiCapsula({ ...c, x: p.x, z: p.z })) {
          const f = spintaFuori(qx, qz, c.r, cast);
          if (f) { p.x += f.x * f.d; p.z += f.z * f.d; }
        }
        // il laghetto (si sta sulla riva, non nell'acqua)
        if (lg) {
          const cr = Math.cos(lg.rotation.y), sr = Math.sin(lg.rotation.y);
          for (const [qx, qz] of puntiCapsula({ ...c, x: p.x, z: p.z })) {
            const X = qx - lg.position.x, Z = qz - lg.position.z;
            const fuori = fuoriDalLago(X * cr - Z * sr, X * sr + Z * cr, 1.02 + c.r * 0.3);
            if (!fuori) continue;
            const [x, z] = fuori;
            p.x += lg.position.x + x * cr + z * sr - qx;
            p.z += lg.position.z - x * sr + z * cr - qz;
          }
        }
        // i laghetti scavati da Giada: si sta sulla riva, dalla parte più alta
        if (this.arredo.terreno) this.fuoriDallAcqua(p, c.r);
      }
    }
    // stretto tra due cose (spinto fuori da una finisce nell'altra): piuttosto che entrare in una delle due
    // resta dov'era un attimo prima, che era un posto libero (poi cambia strada da solo)
    for (const ab of tutti) {
      const p = ab.m.gruppo.position, e = ab.dovEra;
      if (!e || (e.x === p.x && e.z === p.z) || !this.urta(ab, p.x, p.z) || this.urta(ab, e.x, e.z)) continue;
      p.x = e.x; p.z = e.z;
    }
    // sulle montagnole si sale, nelle buche si scende
    // (piano, e con il corpo che segue la pendenza: prima si saliva a scatti restando dritti come su un tavolo)
    if (this.arredo.terreno) for (const ab of tutti) {
      const g = ab.m.gruppo, p = g.position;
      const y = Math.max(LIVELLO_ACQUA, this.altezza(p.x, p.z));
      p.y = Math.abs(y - p.y) > 0.6 ? y : p.y + (y - p.y) * Math.min(1, dt * 12);
      if (g.rotation.order !== 'YXZ') g.rotation.order = 'YXZ'; // prima ci si gira, poi ci si inclina in avanti
      const c = caps.get(ab) ?? this.capsula(ab), l = c.mezza + c.r;
      const davanti = Math.max(LIVELLO_ACQUA, this.altezza(p.x + c.dx * l, p.z + c.dz * l));
      const dietro = Math.max(LIVELLO_ACQUA, this.altezza(p.x - c.dx * l, p.z - c.dz * l));
      // (chi sta in piedi su due zampe si inclina meno di chi è a quattro zampe)
      const pendenza = ab.dati.addormentato ? 0 : THREE.MathUtils.clamp(Math.atan2(dietro - davanti, l * 2), -0.4, 0.4) * (ab.eretto > 0.5 ? 0.35 : 1);
      g.rotation.x += (pendenza - g.rotation.x) * Math.min(1, dt * 6);
    } else for (const ab of tutti) {
      const g = ab.m.gruppo;
      if (g.rotation.x) g.rotation.x = Math.abs(g.rotation.x) < 0.005 ? 0 : g.rotation.x * (1 - Math.min(1, dt * 6));
    }
    // la velocità vera di ognuno, dopo gli urti: le zampe vanno a tempo con quella (niente passi sul posto contro un muro)
    if (dt > 0) for (const ab of tutti) {
      const p = ab.m.gruppo.position;
      if (ab.dovEra) {
        const v = Math.min(4, Math.hypot(p.x - ab.dovEra.x, p.z - ab.dovEra.z) / dt);
        ab.velVera = (ab.velVera ?? v) + (v - (ab.velVera ?? v)) * Math.min(1, dt * 8);
      }
      (ab.dovEra ??= new THREE.Vector3()).copy(p);
    }
    // chi ha una meta nuova guarda se ci arriva andando dritto; se no pensa subito la strada che gira intorno
    // (uno solo per volta, così anche quando tutti cambiano idea insieme il gioco resta fluido)
    for (const ab of tutti) {
      if (!ab.daPensare) continue;
      ab.daPensare = false;
      if (ab.dati.addormentato || this.festa?.raduno || this.aFunghi.has(ab.dati.id) || ab.meta.distanceTo(ab.m.gruppo.position) < 1.2) continue;
      if (this.stradaDritta(ab)) { if (ab.percorso && ab.percorsoPer && ab.percorsoPer.distanceTo(ab.meta) > 0.6) ab.percorso = undefined; continue; }
      const strada = this.strada(ab);
      ab.percorsoPer = ab.meta.clone();
      ab.percorso = strada && strada.length > 1 ? strada : undefined;
      ab.deviazione = null;
      ab.fermo = 0; ab.distPrima = Infinity;
      break;
    }
    // chi cammina ma non si avvicina più alla meta per un po' (qualcosa in mezzo): si ferma lì e cambia idea
    for (const ab of tutti) {
      ab.prossimaStrada = Math.max(0, (ab.prossimaStrada ?? 0) - dt);
      if (ab.dati.addormentato || ab.dormeQui || ab.pausa > 0 || ab.salto > 0) { ab.fermo = 0; continue; }
      const distMeta = ab.meta.distanceTo(ab.m.gruppo.position);
      if (distMeta < 0.15) { ab.fermo = 0; ab.distPrima = distMeta; continue; }
      // (chi segue una strada a tappe si misura sulla prossima tappa: girando intorno a una casa ci si allontana dalla meta)
      const dist = ab.percorso?.[0] ? ab.percorso[0].distanceTo(ab.m.gruppo.position) : distMeta;
      if (dist < ab.distPrima - 0.01 || dist > ab.distPrima + 0.6) { ab.distPrima = dist; ab.fermo = 0; continue; }
      // (chi intanto cammina davvero, girando intorno a qualcosa, non è incastrato: per lui il tempo conta molto meno)
      ab.fermo += (ab.velVera ?? 0) > 0.3 ? dt * 0.25 : dt;
      // quasi arrivato ma c'è qualcosa in mezzo (un sasso, un altro animale): va bene lì, senza spingere per niente
      const alBanco = ab.attivita?.id === 'lavoro' && !ab.attivita.giro;
      if (ab.fermo > 0.6 && distMeta < 0.7 && !alBanco) {
        // (di notte: si addormenta lì, a un passo dalla porta)
        if (this.momento() === 'notte' && ab.sveglio <= 0) { ab.dormeQui = { qui: ab.m.gruppo.position.clone(), casa: ab.meta.clone() }; ab.percorso = undefined; ab.fermo = 0; continue; }
        ab.meta.copy(ab.m.gruppo.position).setY(0);
        ab.percorso = undefined; ab.deviazione = null;
        ab.fermo = 0; ab.distPrima = Infinity;
        continue;
      }
      // bloccato da un secondo: invece di spingere contro il muro, pensa una strada che gira intorno
      // (anche chi una strada l'aveva già: nel frattempo qualcuno si è seduto in mezzo)
      if (ab.fermo > 1 && !ab.deviazione && (ab.prossimaStrada ?? 0) <= 0 && distMeta > 0.8) {
        const strada = this.strada(ab);
        ab.percorsoPer = ab.meta.clone();
        ab.percorso = undefined;
        ab.prossimaStrada = 3; // (se non c'è strada non si riprova a ogni passo)
        if (strada && strada.length > 1) {
          ab.percorso = strada;
          ab.fermo = 0;
          ab.distPrima = Infinity;
          continue;
        }
      }
      if (ab.fermo > 2.5) {
        ab.fermo = 0;
        ab.distPrima = Infinity;
        if (this.momento() === 'notte' && ab.sveglio <= 0 && !ab.attivita) {
          ab.notteFermo = (ab.notteFermo ?? 0) + 1;
          if (ab.notteFermo >= (distMeta < 5 ? 3 : 6)) { ab.dormeQui = { qui: ab.m.gruppo.position.clone(), casa: ab.meta.clone() }; ab.percorso = undefined; continue; }
        }
        // dopo tre volte che non ci riesce lascia perdere e fa altro (prima c'era chi riprovava all'infinito)
        ab.tentativi = (ab.tentativi ?? 0) + 1;
        if (ab.tentativi >= 3 && !(this.momento() === 'notte' && ab.sveglio <= 0)) {
          ab.percorso = undefined; ab.deviazione = null;
          ab.meta.copy(ab.m.gruppo.position).setY(0);
          if (ab.attivita) this.fineAttivita(ab);
          ab.pausa = 1 + Math.random() * 2;
          continue;
        }
        if (ab.percorso) { ab.percorso = undefined; continue; }
        if (ab.deviazione) { ab.deviazione = null; continue; }
        if (ab.attivita?.id === 'lavoro' && !ab.attivita.giro && dist < 1.5) {
          // quasi alla sua postazione ma qualcosa lo blocca: ci scivola dentro
          ab.m.gruppo.position.lerp(ab.meta, 0.6);
        } else if (ab.attivita?.id === 'lavoro' && !ab.attivita.giro) {
          // bloccato per strada: fa un passo di lato e poi riprova
          const g = ab.m.gruppo.position, lato = Math.random() < 0.5 ? 1 : -1;
          const vx = ab.meta.x - g.x, vz = ab.meta.z - g.z, l = Math.hypot(vx, vz) || 1;
          ab.deviazione = new THREE.Vector3(g.x - (vz / l) * 1.6 * lato - (vx / l) * 0.6, 0, g.z + (vx / l) * 1.6 * lato - (vz / l) * 0.6);
        } else {
          ab.meta.copy(ab.m.gruppo.position);
          if (ab.attivita && ab.attivita.id !== 'lavoro') this.fineAttivita(ab);
        }
      }
    }
  }

  /** La strada da dove si trova alla sua meta, girando intorno a case, staccionate e acqua (null se non c'è). */
  private strada(ab: Abitante): THREE.Vector3[] | null {
    const p = ab.m.gruppo.position;
    const libero = this.liberoPer(ab);
    const lungo = (t: [number, number][]) => { let l = 0; for (let i = 1; i < t.length; i++) l += Math.hypot(t[i][0] - t[i - 1][0], t[i][1] - t[i - 1][1]); return l; };
    // a quadretti di mezzo metro; se così non si passa, o si farebbe il giro del mondo (i più grossi, tra due case
    // vicine), si guarda meglio a quadretti di un quarto di metro: spesso il passaggio c'è, solo che è stretto
    const cerca = (da: [number, number], a: [number, number], svelta = false): [number, number][] | null => {
      const lim = this.raggio + 11;
      const dritto = Math.hypot(a[0] - da[0], a[1] - da[1]);
      const arriva = (t: [number, number][] | null) => !!t && t.length > 0 && t[t.length - 1] === a;
      const buona = (t: [number, number][] | null) => arriva(t) && lungo(t!) < dritto * 1.7 + 6;
      // (se proprio non ci si arriva, la strada porta fin dove si può, lì vicino)
      // (svelta: una prova sola e breve, per i passaggi di fianco al banco; se non va si passa oltre)
      if (svelta) { const t = trovaStrada(da, a, libero, lim, 0.5, 6000); return buona(t) ? t : null; }
      let t = trovaStrada(da, a, libero, lim, 0.5, 30000, true);
      if (buona(t)) return t;
      // gli stessi quadretti spostati di mezzo passo: un passaggio stretto capita spesso a cavallo di due quadretti
      // (guardare meglio costa: se poco fa non è servito, per un po' non si riprova)
      const adesso = performance.now();
      if ((ab.stradaFineNo ?? 0) > adesso) return t;
      const t2 = trovaStrada(da, a, libero, lim + 0.25, 0.5, 6000);
      if (t2 && (!arriva(t) || lungo(t2) < lungo(t!))) t = t2;
      if (buona(t)) return t;
      const fine = trovaStrada(da, a, libero, lim, 0.25, 6000);
      if (fine && (!arriva(t) || lungo(fine) < lungo(t!) * 0.8)) return fine;
      ab.stradaFineNo = adesso + 120000;
      return t;
    };
    // al suo banco si entra di fianco (dietro c'è il muro, davanti il banco): la strada porta lì accanto, poi un passo
    const po = ab.attivita?.id === 'lavoro' && !ab.attivita.giro ? this.postazione(ab) : null;
    const b = po ? this.botteghe.get(ab.dati.id) : null;
    // e di fianco si esce: girandosi lì dietro la coda passerebbe sopra il banco
    const mio = this.postazione(ab), casaSua = mio ? this.botteghe.get(ab.dati.id) : null;
    if (mio && casaSua && mio.punto.distanceTo(p) < 0.6 && mio.punto.distanceTo(ab.meta) > 1.6) {
      const lx = Math.cos(casaSua.rotation.y), lz = -Math.sin(casaSua.rotation.y);
      const fianchi = [-1.05, 1.05].map((k) => [mio.punto.x + lx * k, mio.punto.z + lz * k] as [number, number]).filter(([x, z]) => libero(x, z));
      fianchi.sort((u, v) => Math.hypot(u[0] - ab.meta.x, u[1] - ab.meta.z) - Math.hypot(v[0] - ab.meta.x, v[1] - ab.meta.z));
      for (const f of fianchi) {
        const tappe = cerca(f, [ab.meta.x, ab.meta.z], true);
        if (tappe) return [new THREE.Vector3(f[0], 0, f[1]), ...tappe.map(([x, z]) => new THREE.Vector3(x, 0, z))];
      }
    }
    if (po && b && po.punto.distanceTo(ab.meta) < 0.1 && po.punto.distanceTo(p) > 1.6) {
      const lx = Math.cos(b.rotation.y), lz = -Math.sin(b.rotation.y);
      const fianchi = [-1.05, 1.05, -1.5, 1.5].map((k) => [po.punto.x + lx * k, po.punto.z + lz * k] as [number, number]).filter(([x, z]) => libero(x, z));
      fianchi.sort((u, v) => Math.hypot(u[0] - p.x, u[1] - p.z) - Math.hypot(v[0] - p.x, v[1] - p.z));
      for (const f of fianchi.slice(0, 2)) {
        const tappe = cerca([p.x, p.z], f, true);
        if (tappe) return [...tappe.map(([x, z]) => new THREE.Vector3(x, 0, z)), po.punto.clone()];
      }
    }
    const tappe = cerca([p.x, p.z], [ab.meta.x, ab.meta.z]); // (le case al limite del bosco stanno fino a 9 metri fuori dalla radura)
    return tappe ? tappe.map(([x, z]) => new THREE.Vector3(x, 0, z)) : null;
  }

  /** Si vede la meta andando dritti? (senza case, attrezzi, acqua o animali fermi in mezzo) */
  private stradaDritta(ab: Abitante): boolean {
    const p = ab.m.gruppo.position, m = ab.meta;
    const dx = m.x - p.x, dz = m.z - p.z, l = Math.hypot(dx, dz);
    if (l < 1.2) return true;
    const libero = this.liberoPer(ab);
    // (il primo passo e l'ultimo non contano: si parte e si arriva spesso accanto a qualcosa)
    for (let d = 0.5; d < l - 0.6; d += 0.3) if (!libero(p.x + (dx / l) * d, p.z + (dz / l) * d)) return false;
    return true;
  }

  /** Dove può passare questo animale, con tutto il corpo. */
  private liberoPer(ab: Abitante): (x: number, z: number) => boolean {
    const mis = this.misuraAnimale(ab);
    const r = mis.r + mis.mezza * 0.6 + 0.14;
    const lg = this.strutture.get('laghetto');
    // gli altri che stanno fermi (dormono, lavorano, sono arrivati): si gira intorno anche a loro
    const fermi: [number, number, number][] = [];
    for (const b of this.abitanti.values()) {
      if (b === ab || !b.m.gruppo.visible || this.trattenuti.has(b.dati.id)) continue;
      const q = b.m.gruppo.position;
      if (b.z.length || b.dati.addormentato || b.meta.distanceTo(q) < 0.2) fermi.push([q.x, q.z, this.spazioDi(b) + r]);
    }
    // chi va al suo banco: l'angolino tra il banco e il muro di casa sua è suo
    const po = ab.attivita?.id === 'lavoro' && !ab.attivita.giro ? this.postazione(ab) : null;
    const mia = 'b:' + ab.dati.id;
    const fuori = this.fuoriDa * this.fuoriDa;
    const libero = (x: number, z: number) => {
      if (x * x + z * z > fuori) return false; // oltre le ultime case c'è solo bosco: non si fa il giro da fuori
      for (const [fx, fz, fr] of fermi) if (Math.abs(fx - x) < fr && Math.abs(fz - z) < fr && Math.hypot(fx - x, fz - z) < fr) return false;
      for (const o0 of this.vicine(x, z)) {
        const o = strato(o0, mis.alta);
        if (!o) continue;
        const angolino = !!po && Math.hypot(x - po.punto.x, z - po.punto.z) < 1.1;
        if (angolino && o.nome === mia) continue;
        const ro = raggioDi(o) + r;
        if (Math.abs(o.x - x) > ro || Math.abs(o.z - z) > ro) continue;
        if (po && o.chi === ab.dati.id) { const rb = angolino ? 0.1 : this.raggioAlBanco(ab, o); if (rb > 0.03 && spintaFuori(x, z, rb, o)) return false; continue; }
        if (spintaFuori(x, z, r, o)) return false;
      }
      if (lg) {
        const cr = Math.cos(lg.rotation.y), sr = Math.sin(lg.rotation.y), X = x - lg.position.x, Z = z - lg.position.z;
        if (fuoriDalLago(X * cr - Z * sr, X * sr + Z * cr, 1.05)) return false;
      }
      return !(this.arredo.terreno && this.inAcqua(x, z));
    };
    return libero;
  }

  /** Se (p) o il suo corpo è nell'acqua di un laghetto scavato, lo porta sulla riva più vicina (salendo). */
  private fuoriDallAcqua(p: THREE.Vector3, r: number) {
    if (!this.inAcqua(p.x, p.z) && !this.inAcqua(p.x + r, p.z) && !this.inAcqua(p.x - r, p.z) && !this.inAcqua(p.x, p.z + r) && !this.inAcqua(p.x, p.z - r)) return;
    // cerca a cerchi sempre più larghi il punto asciutto più vicino (con il corpo intero all'asciutto)
    for (let d = 0.15; d <= 6; d += 0.15) {
      const n = Math.max(8, Math.round(d * 10));
      let meglio: [number, number] | null = null, hm = -Infinity;
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2, x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d;
        if (this.inAcqua(x, z) || this.inAcqua(x + r, z) || this.inAcqua(x - r, z) || this.inAcqua(x, z + r) || this.inAcqua(x, z - r)) continue;
        const h = this.altezza(x, z);
        if (h > hm) { hm = h; meglio = [x, z]; }
      }
      if (meglio) { p.x = meglio[0]; p.z = meglio[1]; return; }
    }
  }

  /** Quanti altri sono già lì vicino (in cammino o arrivati). */
  private affollato(p: THREE.Vector3, io: Abitante, r = 1.2): number {
    let n = 0;
    for (const b of this.abitanti.values()) {
      if (b === io || b.dati.addormentato) continue;
      if (b.meta.distanceTo(p) < r || b.m.gruppo.position.distanceTo(p) < r) n++;
    }
    return n;
  }

  /** Un punto vicino a quello voluto ma non addosso agli altri: ognuno il suo spazio. */
  private postoLibero(io: Abitante, voluto: () => THREE.Vector3, quanti = 0): THREE.Vector3 {
    let meglio = voluto(), folla = this.affollato(meglio, io);
    for (let i = 0; i < 8 && folla > quanti; i++) {
      const p = voluto(), f = this.affollato(p, io);
      if (f < folla) { meglio = p; folla = f; }
    }
    return meglio;
  }

  /** Il posticino del cuore di ciascuno (dipende da chi è): il laghetto, il castagno, le aiuole... */
  private postoPreferito(ab: Abitante): THREE.Vector3 {
    const intorno = (x: number, z: number, r: number) => {
      const a = Math.random() * Math.PI * 2, rr = r * (0.8 + Math.random() * 0.4);
      return new THREE.Vector3(x + Math.cos(a) * rr, 0, z + Math.sin(a) * rr);
    };
    const c = POSTI_COSTRUZIONI;
    const posti: (() => THREE.Vector3)[] = [
      () => intorno(POSTO_CASTAGNO[0], POSTO_CASTAGNO[1], 1.8),
      () => { const k = this.casa(ab); return intorno(k.x, k.z, 0.9); },
    ];
    if (this.strutture.has('laghetto')) posti.push(() => this.rivaDelLago());
    if (this.strutture.has('aiuola')) posti.push(() => intorno(c.aiuola[0], c.aiuola[1], 1.1));
    if (this.strutture.has('pozzo')) posti.push(() => intorno(c.pozzo[0], c.pozzo[1], 1.3));
    if (this.strutture.has('torretta')) posti.push(() => intorno(c.torretta[0], c.torretta[1], 1.5));
    if (this.strutture.has('mulino')) posti.push(() => intorno(c.mulino[0], c.mulino[1], 1.6));
    // un angolino tutto suo, sempre lo stesso, lungo il bordo del villaggio
    const ang = ((hash(ab.dati.id + 'angolo') % 360) * Math.PI) / 180, r = Math.max(3.5, this.raggio - 2.5);
    posti.push(() => intorno(Math.cos(ang) * r, Math.sin(ang) * r, 0.8));
    return this.postoLibero(ab, posti[hash(ab.dati.id + 'cuore') % posti.length]);
  }

  /** Finita una pausa: ognuno fa la sua cosa, sparsi per il villaggio; ogni tanto due si incontrano. */
  private scegliCosaFare(ab: Abitante) {
    const momento = this.momento();
    const def = defMestiere(ab.dati.mestiere);
    const tutti = [...this.abitanti.values()].filter((b) => !b.dati.addormentato);
    const r = Math.random();
    if (momento === 'lavoro' && def && r < 0.7 && ab.dati.fase !== 'cucciolo') {
      // ognuno lavora alla sua postazione, fuori dalla porta di casa; chi lavora in giro (postino, dottore,
      // motociclista...) ogni tanto fa il suo giro di consegne, e il pescatore va a pescare al laghetto
      const giro = def.lavoro.dove !== 'casa' && def.lavoro.dove !== 'piazza' && def.lavoro.dove !== 'bosco' && this.botteghe.has(ab.dati.id) ? Math.random() < 0.4 : !this.botteghe.has(ab.dati.id);
      ab.attivita = { id: 'lavoro', tempo: giro ? 14 + Math.random() * 10 : 35 + Math.random() * 35, prossimo: 1, tappa: 5 + Math.random() * 3, giro };
      ab.meta = giro ? this.postoLavoro(ab, def) : this.postazione(ab)!.punto.clone();
      return;
    }
    // incontri: solo qualcuno, mai tutti insieme (al massimo un terzo del villaggio in chiacchiere)
    const inChiacchiera = tutti.filter((b) => b.amico).length;
    const voglia = (ab.dati.fase === 'cucciolo' ? 0.42 : 0.36) * (momento === 'pranzo' || momento === 'sera' ? 1.4 : 1);
    const liberi = tutti.filter((b) => b !== ab && !b.amico && b.salto <= 0 && !b.attivita);
    if (liberi.length && inChiacchiera + 2 <= Math.max(2, Math.ceil(tutti.length / 2)) && Math.random() < voglia) {
      // preferisce chi è vicino
      liberi.sort((x, y) => x.m.gruppo.position.distanceTo(ab.m.gruppo.position) - y.m.gruppo.position.distanceTo(ab.m.gruppo.position));
      const b = liberi[Math.floor(Math.random() * Math.min(2, liberi.length))];
      // come passano il tempo: quasi sempre due chiacchiere, ogni tanto una risata, un ballo, un abbraccio
      const sorte = Math.random();
      this.incontra(ab, b, sorte < 0.45 ? 0 : sorte < 0.65 ? 1 : sorte < 0.82 ? 2 : 3);
      b.pausa = 0;
      return;
    }
    // chi ha imparato qualcosa, spesso va a farlo (ma non dove sono già in tanti)
    const sa = ab.dati.abilita ?? [];
    if (sa.length && Math.random() < 0.4) {
      const id = sa[Math.floor(Math.random() * sa.length)];
      const luogo = this.luogoAttivita(id);
      if (!luogo || this.affollato(luogo, ab, 1.6) < 2) {
        ab.attivita = { id, tempo: 9 + Math.random() * 8, prossimo: 0.5 };
        ab.meta = luogo ? this.postoLibero(ab, () => this.luogoAttivita(id)!) : this.postoLibero(ab, () => this.puntoCasuale());
        return;
      }
    }
    // le costruzioni che Giada ha comprato si usano: si va a guardare la fontana, a mangiare al tavolo da picnic,
    // i cuccioli vanno sull'altalena e sulla giostra (ognuno solo dove c'è posto)
    const usabili = [...this.strutture.entries()].filter(([id, g]) => NUOVE.has(id) && g.scale.x >= 0.5 && !!USO_COSTRUZIONE[id]
      && (!USO_COSTRUZIONE[id].chi || (USO_COSTRUZIONE[id].chi === 'cuccioli') === (ab.dati.fase === 'cucciolo')));
    if (usabili.length && Math.random() < 0.3) {
      const [id, g] = usabili[Math.floor(Math.random() * usabili.length)];
      const uso = USO_COSTRUZIONE[id];
      const [lx, lz] = uso.posti[Math.floor(Math.random() * uso.posti.length)];
      const c = Math.cos(g.rotation.y), sn = Math.sin(g.rotation.y);
      const p = new THREE.Vector3(g.position.x + lx * c + lz * sn, 0, g.position.z - lx * sn + lz * c);
      if (this.affollato(p, ab, 0.6) < 1) {
        const cosa = uso.cosa === 'dondola' || uso.cosa === 'balla' ? 'saltella' : uso.cosa;
        ab.attivita = { id: cosa, tempo: 10 + Math.random() * 10, prossimo: 1 + Math.random() * 2 };
        ab.meta = p;
        ab.usa = g;
        return;
      }
    }
    // a pranzo e la sera ci si riposa, ma ognuno nel suo posticino; la panchina tiene due amici
    const riposo = momento === 'pranzo' ? 0.55 : momento === 'sera' ? 0.5 : momento === 'mattina' ? 0.15 : 0.2;
    if (Math.random() < riposo) {
      const panca = POSTI_COSTRUZIONI.panchina;
      if (this.strutture.has('panchina') && Math.random() < 0.3 && this.affollato(new THREE.Vector3(panca[0], 0, panca[1] + 0.45), ab, 0.9) < 2) {
        const lato = this.affollato(new THREE.Vector3(panca[0] - 0.35, 0, panca[1] + 0.45), ab, 0.3) ? 0.35 : -0.35;
        ab.meta = new THREE.Vector3(panca[0] + Math.cos(panca[2]) * lato, 0, panca[1] - Math.sin(panca[2]) * lato + 0.45);
      } else ab.meta = this.postoPreferito(ab);
      const cose = momento === 'sera' ? ['seduto', 'seduto', 'guarda', 'riposino'] : ['seduto', 'riposino', 'guarda', 'merenda'];
      ab.attivita = { id: cose[Math.floor(Math.random() * cose.length)], tempo: 14 + Math.random() * 14, prossimo: 2 + Math.random() * 3 };
      return;
    }
    // le piccole cose di tutti i giorni: annusare i fiori, stiracchiarsi, guardarsi intorno
    if (Math.random() < 0.45) {
      const cose = ['annusa', 'stiracchia', 'guarda', 'annusa', 'saltella'];
      const id = cose[Math.floor(Math.random() * cose.length)];
      ab.attivita = { id, tempo: 5 + Math.random() * 6, prossimo: 1 + Math.random() * 2 };
      ab.meta = Math.random() < 0.5 ? this.postoPreferito(ab) : this.postoLibero(ab, () => this.puntoCasuale());
      return;
    }
    ab.meta = this.postoLibero(ab, () => this.puntoCasuale());
  }

  /** Il lavoro di ognuno: il gesto del suo mestiere, con l'attrezzo in mano e i fumetti giusti. */
  private lavora(ab: Abitante, dt: number, t: number, guardaVerso: (x: number, z: number) => void) {
    const att = ab.attivita!;
    const def = defMestiere(ab.dati.mestiere);
    if (ab.m.accessorio?.userData.grembiule) ab.m.accessorio.visible = true; // l'attrezzo in mano
    const [d0, d1] = ab.m.zampe;
    const g = ab.m.gruppo;
    if (!def) return;
    const lav = def.lavoro;
    if (att.giro) {
      // in giro: niente gesti del mestiere (quelli si fanno solo alla postazione), solo la sua strada
      if (ab.m.accessorio?.userData.grembiule) ab.m.accessorio.visible = false;
      if (lav.mezzo) this.inSella(ab, lav.mezzo);
      if (lav.dove === 'acqua') {
        // il pescatore pesca seduto sulla riva, con la canna
        const lg = this.strutture.get('laghetto');
        if (lg) guardaVerso(lg.position.x, lg.position.z);
        if (!ab.canna) { ab.canna = creaCanna(); this.cannaInMano(ab); }
        this.siede(ab, dt);
        d0.rotation.x = -0.9 + Math.sin(t * 1.5) * 0.08;
      } else {
        // alla porta di qualcuno: si ferma un attimo, si guarda intorno, poi va alla prossima
        ab.m.testa.rotation.y = Math.sin(t * 0.8) * 0.3;
        att.tappa = (att.tappa ?? 6) - dt;
        if (att.tappa <= 0) {
          att.tappa = 3 + Math.random() * 3;
          ab.meta = this.postoLavoro(ab, def);
        }
      }
      if (att.prossimo <= 0) {
        att.prossimo = 2.5 + Math.random() * 2;
        this.fumetto(ab, lav.fumetti[Math.floor(Math.random() * lav.fumetti.length)]);
      }
      return;
    }
    const post = this.postazione(ab);
    if (!post || !this.allaPostazione(ab)) {
      // non è (ancora) alla sua postazione: ci va, a quattro zampe e senza gesti
      if (ab.m.accessorio?.userData.grembiule) ab.m.accessorio.visible = false;
      if (post && ab.meta.distanceTo(post.punto) > 0.05) ab.meta = post.punto.clone();
      return;
    }
    // alla postazione: in piedi dietro al banco, rivolto verso il villaggio
    const dv = Math.atan2(Math.sin(post.verso - g.rotation.y), Math.cos(post.verso - g.rotation.y));
    g.rotation.y += dv * Math.min(1, dt * 5);
    this.gesto(ab, lav.gesto, t, dt);
    this.trucioli(ab, def, lav.gesto, t);
    ab.m.corpo.position.y = ab.mezzo ? 0.32 : Math.abs(Math.sin(t * 7)) * 0.015;
    if (att.prossimo <= 0) {
      att.prossimo = 1.8 + Math.random() * 1.6;
      this.fumetto(ab, lav.fumetti[Math.floor(Math.random() * lav.fumetti.length)]);
    }
  }

  /** In sella alla moto o alla bici: il mezzo sotto, seduto, le mani sul manubrio. */
  private inSella(ab: Abitante, tipo: 'moto' | 'bici') {
    if (ab.dati.fase === 'cucciolo') return;
    if (!ab.mezzo) {
      const colore = defMestiere(ab.dati.mestiere)?.colore;
      ab.mezzo = tipo === 'moto' ? creaMoto(colore) : creaBici(colore);
      ab.mezzo.scale.setScalar(1 / Math.max(0.5, ab.m.gruppo.scale.x));
      ab.mezzo.position.set(0, 0, -0.05);
      ab.m.gruppo.add(ab.mezzo);
    }
    ab.m.corpo.position.y = 0.32;
    ab.m.zampe[2].rotation.x = ab.m.zampe[3].rotation.x = -1.2;
  }

  /** Dove va chi lavora in giro: alla porta di un altro (postino, dottore...), sulla riva del laghetto, alle aiuole. */
  private postoLavoro(ab: Abitante, def: DefMestiere): THREE.Vector3 {
    switch (def.lavoro.dove) {
      case 'acqua': {
        // il pescatore ha il suo angolo di riva, sempre lo stesso
        const lg = this.strutture.get('laghetto');
        if (!lg) return this.casa(ab);
        const [x, z] = puntoLago(((hash(ab.dati.id + 'riva') % 360) * Math.PI) / 180, 1.25);
        const c = Math.cos(lg.rotation.y), sn = Math.sin(lg.rotation.y);
        return new THREE.Vector3(lg.position.x + x * c + z * sn, 0, lg.position.z - x * sn + z * c);
      }
      case 'orto': return this.luogoAttivita('fiori') ?? this.casa(ab);
      default: {
        // alla porta di qualcun altro (o in un punto qualsiasi del villaggio, se non ci sono altre case)
        const altre = [...this.botteghe.entries()].filter(([id]) => id !== ab.dati.id).map(([, b]) => b);
        if (altre.length) {
          const b = altre[Math.floor(Math.random() * altre.length)];
          const p = new THREE.Vector3(Math.sin(b.rotation.y), 0, Math.cos(b.rotation.y)).multiplyScalar(2.6).add(b.position).setY(0);
          return p.add(new THREE.Vector3(Math.random() - 0.5, 0, Math.random() - 0.5));
        }
        return this.postoLibero(ab, () => this.puntoCasuale());
      }
    }
  }

  /**
   * La postazione di lavoro di chi ha una casa con un mestiere: dove sta (dietro al banco), verso dove guarda
   * e dov'è il banco. È nella casa (creaAttrezziMestiere), quindi segue la casa se Giada la sposta o la gira.
   */
  private postazione(ab: Abitante): { punto: THREE.Vector3; verso: number; banco: THREE.Vector3 } | null {
    const b = this.botteghe.get(ab.dati.id);
    const p = b ? trovaPostazione(b) : null;
    if (!b || !p) return null;
    const c = Math.cos(b.rotation.y), s = Math.sin(b.rotation.y);
    const mondo = (x: number, z: number) => new THREE.Vector3(b.position.x + x * c + z * s, 0, b.position.z - x * s + z * c);
    // (si chiede molte volte a ogni passo: finché la casa non si muove, la risposta è quella di prima)
    const gia = ab.banco;
    if (gia?.ris && gia.casa === b && gia.x === b.position.x && gia.z === b.position.z && gia.rot === b.rotation.y && gia.mestiere === (ab.dati.mestiere ?? undefined) && Math.abs(gia.scala - ab.m.gruppo.scale.x) < 0.005) return gia.ris;
    const punto = mondo(p.x, p.z), banco = mondo(p.banco.x, p.banco.z), verso = b.rotation.y + p.verso;
    // alla distanza giusta per la sua taglia e il suo gesto (misurata sulle forme vere)
    const mis = this.misuraBanco(ab, b, punto, verso, banco);
    if (mis.d > 0) { const l = Math.hypot(punto.x - banco.x, punto.z - banco.z) || 1; punto.x += ((punto.x - banco.x) / l) * mis.d; punto.z += ((punto.z - banco.z) / l) * mis.d; }
    mis.x = b.position.x; mis.z = b.position.z; mis.rot = b.rotation.y;
    return (mis.ris = { punto, verso, banco });
  }

  /** È arrivato alla sua postazione? (solo lì si alza e fa i gesti del mestiere) */
  private allaPostazione(ab: Abitante): boolean {
    if (ab.attivita?.id !== 'lavoro' || ab.attivita.giro) return false;
    const p = this.postazione(ab);
    return !!p && p.punto.distanceTo(ab.m.gruppo.position) < 0.35;
  }

  /** Si siede sulle zampe dietro (come un cane), restando con le zampe davanti a terra o libere. */
  private siede(ab: Abitante, dt: number) {
    const sd = seduta(ab.m);
    ab.m.corpo.position.y = THREE.MathUtils.lerp(ab.m.corpo.position.y, sd.giu, dt * 4);
    ab.m.zampe.slice(2).forEach((z) => (z.rotation.x = THREE.MathUtils.lerp(z.rotation.x, sd.gambe, dt * 4)));
  }

  /** Il gesto del mestiere in un certo momento `t`: zampe davanti, testa e schiena. */
  private gesto(ab: Abitante, gesto: string, t: number, dt: number) {
    const [d0, d1] = ab.m.zampe;
    const g = ab.m.gruppo;
    const sn = Math.sin;
    ab.m.testa.rotation.x = 0.15;
    switch (gesto) {
      case 'martella': d0.rotation.x = -1.7 + Math.abs(sn(t * 6)) * 1.1; d1.rotation.x = -0.8; ab.m.testa.rotation.x = 0.3; break;
      case 'mescola': d0.rotation.x = -1.1 + sn(t * 4) * 0.2; d0.rotation.z += Math.cos(t * 4) * 0.3; d1.rotation.x = -0.7; ab.m.testa.rotation.x = 0.3; break;
      case 'impasta': d0.rotation.x = -0.9 + sn(t * 5) * 0.3; d1.rotation.x = -0.9 - sn(t * 5) * 0.3; ab.m.corpo.rotation.x = 0.2; break;
      case 'cuce': d0.rotation.x = -1.0 + sn(t * 9) * 0.15; d0.rotation.z += sn(t * 4.5) * 0.25; d1.rotation.x = -0.9; ab.m.testa.rotation.x = 0.4; break;
      case 'pesca': d0.rotation.x = -1.2 + sn(t * 1.5) * 0.08; d1.rotation.x = -0.5; ab.m.testa.rotation.x = 0.1; break;
      case 'dipinge': d0.rotation.x = -1.4 + sn(t * 3) * 0.25; d0.rotation.z += sn(t * 2.2) * 0.35; d1.rotation.x = -0.6; break;
      case 'suona': d0.rotation.x = -2.0; d1.rotation.x = -1.3 + sn(t * 6) * 0.25; ab.m.testa.rotation.z = 0.25 + sn(t * 2) * 0.08; ab.m.testa.rotation.x = 0; break;
      case 'legge': d0.rotation.x = -1.2; d1.rotation.x = -1.2; ab.m.testa.rotation.x = 0.4; ab.m.testa.rotation.y = sn(t * 0.7) * 0.15; break;
      case 'scrive': d0.rotation.x = -1.8 + sn(t * 5) * 0.12; d0.rotation.z += sn(t * 7) * 0.2; d1.rotation.x = -0.5; ab.m.testa.rotation.x = -0.1; break;
      case 'pianta': ab.m.corpo.rotation.x = 0.45; d0.rotation.x = -0.6 + sn(t * 4) * 0.5; d1.rotation.x = -0.6 - sn(t * 4) * 0.5; break;
      case 'vende': {
        // offre la merce e ogni tanto saluta chi passa
        d0.rotation.x = -1.2 + sn(t * 2) * 0.1;
        const saluta = sn(t * 0.8) > 0.6;
        d1.rotation.x = saluta ? -2.6 + sn(t * 9) * 0.3 : -0.6;
        ab.m.testa.rotation.x = 0;
        break;
      }
      case 'avvita': d0.rotation.x = -1.1; d0.rotation.z += sn(t * 8) * 0.4; d1.rotation.x = -0.9; ab.m.corpo.rotation.x = 0.15; break;
      case 'taglia': d0.rotation.x = -2.7 + Math.max(0, sn(t * 3)) * 2.2; d1.rotation.x = d0.rotation.x * 0.8; break;
      case 'annaffia': d0.rotation.x = -1.1; d0.rotation.z += sn(t * 1.5) * 0.25; d1.rotation.x = -0.5; ab.m.corpo.rotation.x = 0.12; break;
      case 'guarda': d0.rotation.x = -2.1; d1.rotation.x = -1.6; ab.m.testa.rotation.x = -0.35; g.rotation.y += sn(t * 0.5) * dt * 0.4; break;
      case 'consegna': case 'saluta': d0.rotation.x = -1.0; d1.rotation.x = -2.6 + sn(t * 8) * 0.3; ab.m.testa.rotation.x = 0; break;
      case 'foto': d0.rotation.x = -1.8; d1.rotation.x = -1.8; ab.m.testa.rotation.x = 0; break;
      case 'racconta': d0.rotation.x = -0.5 - Math.abs(sn(t * 2.5)) * 1.0; d1.rotation.x = -0.5 - Math.abs(sn(t * 2.5 + 1.3)) * 1.0; ab.m.testa.rotation.x = sn(t * 4) * 0.1; break;
      case 'cura': d0.rotation.x = -1.2 + sn(t * 2) * 0.2; d1.rotation.x = -0.8; ab.m.testa.rotation.x = 0.2 + sn(t * 3) * 0.1; break;
      // la sega avanti e indietro sull'asse, l'altra zampa tiene fermo il legno
      case 'sega': d0.rotation.x = -1.25 + sn(t * 7) * 0.4; d1.rotation.x = -1.0; ab.m.corpo.rotation.x = 0.12 + sn(t * 7) * 0.04; ab.m.testa.rotation.x = 0.35; break;
      // la zangola: tutte e due le zampe sul bastone, su e giù
      case 'zangola': d0.rotation.x = d1.rotation.x = -1.4 + sn(t * 4.5) * 0.35; ab.m.corpo.position.y = Math.abs(sn(t * 4.5)) * 0.03; ab.m.testa.rotation.x = 0.2; break;
      // timbra e mette in ordine: una zampa batte il timbro, l'altra sposta i fogli
      case 'timbra': d0.rotation.x = -1.3 + Math.max(0, sn(t * 4)) * 0.6; d1.rotation.x = -0.9 + sn(t * 1.3) * 0.25; d1.rotation.z += sn(t * 1.3) * 0.2; ab.m.testa.rotation.x = 0.35; break;
    }
  }

  /**
   * Quanto deve stare indietro dal banco questo animale per non entrarci con la pancia, il petto o il muso
   * mentre fa il suo gesto. Si misura una volta sola sulle forme vere (il banco triangolo per triangolo,
   * la pelle dell'animale punto per punto, in otto momenti del gesto): un riccio e un cavallo non hanno
   * la stessa pancia, e chi si china sul lavoro ha bisogno di più posto.
   */
  private misuraBanco(ab: Abitante, b: THREE.Object3D, punto: THREE.Vector3, verso: number, banco: THREE.Vector3): NonNullable<Abitante['banco']> {
    const m = ab.m, g = m.gruppo;
    const def = defMestiere(ab.dati.mestiere);
    // (si chiede a ogni passo: il confronto dev'essere leggero)
    const gia = ab.banco;
    if (gia && gia.casa === b && gia.mestiere === (ab.dati.mestiere ?? undefined) && Math.abs(gia.scala - g.scale.x) < 0.005) return gia;
    const pelle = g.getObjectByName('pelle') as THREE.SkinnedMesh | undefined;
    let post: THREE.Object3D | null = null;
    b.traverse((c) => { if (c.userData.suaPostazione) post = c; });
    const mis: NonNullable<Abitante['banco']> = { casa: b, mestiere: ab.dati.mestiere ?? undefined, scala: g.scale.x, d: 0, r: -1 };
    ab.banco = mis;
    if (!pelle || !post || !def) return mis;
    const solidi = solidiDi(post);
    // com'è adesso, per rimetterlo uguale dopo la misura
    const ossa = [m.corpo, m.testa, ...m.zampe, ...m.mani];
    const prima = ossa.map((o) => [o.position.clone(), o.rotation.clone()] as const);
    const pg = g.position.clone(), rg = g.rotation.clone(), er = ab.eretto;
    const dx = punto.x - banco.x, dz = punto.z - banco.z, l = Math.hypot(dx, dz) || 1;
    const ux = dx / l, uz = dz / l;
    g.position.set(punto.x, this.altezza(punto.x, punto.z), punto.z);
    g.rotation.set(0, verso, 0);
    const punti: number[] = [];
    const animale = { id: ab.dati.id, specie: ab.dati.specie, gruppo: g, pelle, braccia: [...m.zampe.slice(0, 2), ...m.mani], testa: m.testa, coda: m.coda };
    for (let k = 0; k < 8; k++) {
      posa(m, 1);
      m.testa.rotation.set(0, 0, 0);
      m.corpo.rotation.x = 0;
      this.gesto(ab, def.lavoro.gesto, k * 0.53, 0);
      // (la testa si muove anche per conto suo: guarda chi passa, annuisce)
      const tx = m.testa.rotation.x, ty = m.testa.rotation.y;
      for (const [ax, ay] of k === 0 ? [[0, 0], [0.2, 0.35]] : k === 4 ? [[0, 0], [0.2, -0.35]] : [[0, 0]]) {
        m.testa.rotation.x = tx + ax; m.testa.rotation.y = ty + ay;
        const p = puntiPelle(animale, 5, true);
        for (let i = 0; i < p.parte.length; i++) if (p.parte[i] !== 'braccia' && (ax === 0 || p.parte[i] === 'testa')) punti.push(p.pos[i * 3], p.pos[i * 3 + 1], p.pos[i * 3 + 2]);
      }
    }
    ossa.forEach((o, i) => { o.position.copy(prima[i][0]); o.rotation.copy(prima[i][1]); });
    g.position.copy(pg); g.rotation.copy(rg); ab.eretto = er;
    g.updateMatrixWorld(true);
    // solo i punti che, tirandosi indietro di un metro, possono passare per il banco
    const lo = new THREE.Vector3(Infinity, Infinity, Infinity), hi = new THREE.Vector3(-Infinity, -Infinity, -Infinity);
    for (const s of solidi) { lo.min(s.min); hi.max(s.max); }
    lo.subScalar(0.08); hi.addScalar(0.08);
    const vicini: number[] = [];
    for (let i = 0; i < punti.length; i += 3) {
      const x = punti[i], y = punti[i + 1], z = punti[i + 2];
      if (y < lo.y || y > hi.y) continue;
      // (il tratto da dove sta a un metro più indietro incrocia la scatola del banco?)
      let t0 = 0, t1 = 1;
      for (const [p0, u, a, b] of [[x, ux, lo.x, hi.x], [z, uz, lo.z, hi.z]]) {
        if (Math.abs(u) < 1e-6) { if (p0 < a || p0 > b) t0 = 2; continue; }
        const ta = (a - p0) / u, tb = (b - p0) / u;
        t0 = Math.max(t0, Math.min(ta, tb)); t1 = Math.min(t1, Math.max(ta, tb));
      }
      if (t0 <= t1) vicini.push(x, y, z);
    }
    const tocca = (d: number) => {
      for (let i = 0; i < vicini.length; i += 3) {
        const x = vicini[i] + ux * d, y = vicini[i + 1], z = vicini[i + 2] + uz * d;
        // (un dito più avanti e un dito più in basso: non a filo, staccato)
        for (const s of solidi) if (dentro(s, x, y, z) || dentro(s, x - ux * 0.08, y - 0.03, z - uz * 0.08)) return true;
      }
      return false;
    };
    let d = 0;
    while (d < 1 && tocca(d)) d += 0.03;
    mis.d = d;
    return mis;
  }

  /** In questo punto l'animale entrerebbe in qualcosa del villaggio? (stesse regole di fisica()) */
  private urta(ab: Abitante, x: number, z: number): boolean {
    const c = this.capsula(ab);
    const lim = c.r + c.mezza;
    const mia = this.casaMia(ab);
    const alta = this.misuraAnimale(ab).alta;
    const punti = puntiCapsula({ ...c, x, z });
    for (const o0 of this.vicine(x, z)) {
      const o = strato(o0, alta);
      if (!o || (mia && o.nome === mia)) continue;
      const ro = raggioDi(o) + lim;
      if (Math.abs(o.x - x) > ro || Math.abs(o.z - z) > ro) continue;
      if (o.chi === ab.dati.id && ab.attivita?.id === 'lavoro' && !ab.attivita.giro) {
        const rb = this.raggioAlBanco(ab, o);
        const f = rb > 0.03 ? spintaFuori(x, z, rb, o) : null;
        if (f && f.d > 0.02) return true;
        continue;
      }
      for (const [qx, qz] of punti) { const f = spintaFuori(qx, qz, c.r, o); if (f && f.d > 0.02) return true; }
    }
    return false;
  }

  /**
   * Due amici si vanno incontro e si fermano uno davanti all'altro. Ognuno resta lontano dal punto di mezzo
   * quanto è lungo lui (fino al muso) più un palmo: una lepre e un cavallo non stanno alla stessa distanza,
   * e i musi non si toccano nemmeno quando annuiscono o si abbracciano.
   */
  private incontra(ab: Abitante, b: Abitante, modo: number) {
    const pa = ab.m.gruppo.position, pb = b.m.gruppo.position;
    const mezzo = pa.clone().add(pb).multiplyScalar(0.5);
    const asse = pb.clone().sub(pa).setY(0);
    if (asse.lengthSq() < 0.01) asse.set(1, 0, 0);
    asse.normalize();
    const ma = this.misuraAnimale(ab), mb = this.misuraAnimale(b);
    ab.amico = b.dati.id;
    b.amico = ab.dati.id;
    ab.incontro = b.incontro = 0;
    ab.modoIncontro = b.modoIncontro = modo;
    ab.meta = mezzo.clone().addScaledVector(asse, -(ma.r + ma.mezza + 0.14));
    b.meta = mezzo.clone().addScaledVector(asse, mb.r + mb.mezza + 0.14);
  }

  /** Con che raggio l'animale tocca il SUO banco: quello che gli lascia giusto il posto dove lavora. */
  private raggioAlBanco(ab: Abitante, o: Impronta): number {
    const po = this.postazione(ab);
    if (!po || !ab.banco) return 0;
    if (ab.banco.r < 0) {
      const f = spintaFuori(po.punto.x, po.punto.z, 5, o);
      ab.banco.r = Math.max(0, Math.min(this.spazioDi(ab), (f ? 5 - f.d : 5) - 0.01));
    }
    return ab.banco.r;
  }

  /** Scintille, trucioli, farina: quello che vola via dal banco mentre si lavora. */
  private trucioli(ab: Abitante, def: DefMestiere, gesto: string, t: number) {
    const colpo: Record<string, [number, string[]]> = {
      martella: [6, def.id === 'fabbro' ? ['#ffb347', '#ffe08a', '#ff7a2a'] : ['#c8a06a', '#a8a49c']],
      sega: [7, ['#e8c890', '#f4dcae']], taglia: [3, ['#e8c890', '#a06a40']], impasta: [5, ['#ffffff', '#f4ead8']],
      pianta: [4, ['#7a5232', '#8a6a42']], timbra: [4, ['#d8443a']],
    };
    const c = colpo[gesto];
    if (!c) return;
    // un colpo ogni mezzo giro del gesto
    const fase = Math.floor((t * c[0]) / Math.PI);
    if (fase === ab.ultimoColpo) return;
    ab.ultimoColpo = fase;
    if (fase % 2) return;
    const p = this.postazione(ab);
    if (!p) return;
    const dove = p.banco.clone().setY(def.id === 'fabbro' ? 0.65 : gesto === 'pianta' ? 0.1 : 0.78);
    for (let i = 0; i < 4; i++) {
      const col = c[1][i % c[1].length];
      if (!this.matBriciole.has(col)) this.matBriciole.set(col, new THREE.MeshBasicMaterial({ color: col }));
      const o = new THREE.Mesh(this.geoBriciola, this.matBriciole.get(col)!);
      o.position.copy(dove).add(new THREE.Vector3((Math.random() - 0.5) * 0.3, 0, (Math.random() - 0.5) * 0.3));
      this.scene.add(o);
      this.effimeri.push({ o, vita: 0.5 + Math.random() * 0.3, vel: new THREE.Vector3((Math.random() - 0.5) * 1.6, 1.4 + Math.random() * 1.2, (Math.random() - 0.5) * 1.6) });
    }
  }
  private geoBriciola = new THREE.BoxGeometry(0.035, 0.035, 0.035);
  private matBriciole = new Map<string, THREE.MeshBasicMaterial>();

  /** Un punto a caso sulla riva del laghetto (il lago è ovale e si può girare con l'arredo). */
  private rivaDelLago(): THREE.Vector3 {
    const lg = this.strutture.get('laghetto');
    const [lx, lz, lr] = lg ? [lg.position.x, lg.position.z, lg.rotation.y] : POSTI_COSTRUZIONI.laghetto;
    const [x, z] = puntoLago(Math.random() * Math.PI * 2, 1.2);
    const c = Math.cos(lr), s = Math.sin(lr);
    return new THREE.Vector3(lx + x * c + z * s, 0, lz - x * s + z * c);
  }

  /** Dove si va a fare un'attività: vicino al castagno, sul bordo del laghetto, attorno al falò... */
  private luogoAttivita(id: string): THREE.Vector3 | null {
    const intorno = (x: number, z: number, r: number) => {
      const a = Math.random() * Math.PI * 2;
      return new THREE.Vector3(x + Math.cos(a) * r, 0, z + Math.sin(a) * r);
    };
    const posto = (k: string): [number, number] => {
      const g = this.strutture.get(k);
      return g ? [g.position.x, g.position.z] : [POSTI_COSTRUZIONI[k][0], POSTI_COSTRUZIONI[k][1]];
    };
    switch (id) {
      case 'raccogliere': return intorno(this.castagno.position.x, this.castagno.position.z, 1.6);
      case 'pescare': return this.rivaDelLago();
      case 'fiori': {
        // cura l'aiuola dei fiori o una delle aiuole di Giada
        const tutte = [posto('aiuola'), ...this.arredo.aiuole.map((a) => [a.x, a.z] as [number, number])];
        const p = tutte[Math.floor(Math.random() * tutte.length)];
        return intorno(p[0], p[1], 1.0);
      }
      case 'storie': { const p = posto('falo'); return intorno(p[0], p[1], 1.3); }
      case 'stelle': { const p = posto('torretta'); return intorno(p[0], p[1], 1.4); }
      default: return null;
    }
  }

  /** L'animale fa una cosa che ha imparato. */
  private faiAttivita(ab: Abitante, dt: number, t: number) {
    // arrivato alla costruzione che voleva usare: si gira verso di lei, e l'altalena o la giostra partono
    if (ab.usa) {
      const u = ab.usa;
      ab.usa = null;
      ab.m.gruppo.rotation.y = Math.atan2(u.position.x - ab.m.gruppo.position.x, u.position.z - ab.m.gruppo.position.z);
      const d = u.getObjectByName('dondolo') ?? u.getObjectByName('giostra');
      if (d) d.userData.spinta = d.name === 'dondolo' ? 0.55 : 1;
    }
    const att = ab.attivita!;
    const g = ab.m.gruppo;
    const def = REGOLE.abilita.find((d) => d.id === att.id);
    att.tempo -= dt;
    att.prossimo -= dt;
    if (att.prossimo <= 0 && def) {
      att.prossimo = 1.4 + Math.random() * 1.2;
      this.fumetto(ab, def.simbolo);
    }
    const guardaVerso = (x: number, z: number) => {
      const verso = Math.atan2(x - g.position.x, z - g.position.z);
      const d = Math.atan2(Math.sin(verso - g.rotation.y), Math.cos(verso - g.rotation.y));
      g.rotation.y += d * Math.min(1, dt * 4);
    };
    ab.m.testa.rotation.x = 0;
    switch (att.id) {
      // (fuori dalla postazione nessuno alza le zampe davanti: si fa tutto da animali veri, a quattro zampe o seduti)
      case 'cantare':
        this.siede(ab, dt);
        ab.m.testa.rotation.z = Math.sin(t * 3) * 0.2;
        ab.m.testa.rotation.x = -0.35;
        break;
      case 'ballare':
        g.rotation.y += dt * 4;
        ab.m.corpo.position.y = Math.abs(Math.sin(t * 8)) * 0.15;
        ab.m.zampe.forEach((z, i) => (z.rotation.x = Math.sin(t * 8 + i) * 0.4));
        break;
      case 'pescare': {
        const lg = this.strutture.get('laghetto');
        const p = lg ? [lg.position.x, lg.position.z] : POSTI_COSTRUZIONI.laghetto;
        guardaVerso(p[0], p[1]);
        if (!ab.canna) {
          ab.canna = creaCanna();
          this.cannaInMano(ab);
        }
        this.siede(ab, dt);
        ab.m.zampe[0].rotation.x = -0.9 + Math.sin(t * 1.5) * 0.08;
        break;
      }
      case 'raccogliere':
      case 'fiori':
        // muso a terra e una zampa che raspa un po' (come fanno i cani)
        ab.m.corpo.rotation.x = 0.3 + Math.sin(t * 2.5) * 0.06;
        ab.m.testa.rotation.x = 0.35;
        ab.m.zampe[0].rotation.x = -0.25 + Math.sin(t * 7) * 0.25;
        ab.m.zampe[1].rotation.x = 0;
        if (att.id === 'raccogliere') guardaVerso(this.castagno.position.x, this.castagno.position.z);
        break;
      case 'intagliare':
        // sdraiato, rosicchia e liscia un pezzetto di legno tra le zampe
        ab.m.corpo.position.y = THREE.MathUtils.lerp(ab.m.corpo.position.y, -0.08, dt * 4);
        ab.m.testa.rotation.x = 0.4 + Math.abs(Math.sin(t * 9)) * 0.06;
        break;
      case 'storie': {
        const fl = this.strutture.get('falo');
        const p = fl ? [fl.position.x, fl.position.z] : POSTI_COSTRUZIONI.falo;
        guardaVerso(p[0], p[1]);
        this.siede(ab, dt);
        ab.m.testa.rotation.x = Math.sin(t * 4) * 0.12;
        ab.m.testa.rotation.z = Math.sin(t * 1.7) * 0.12;
        break;
      }
      case 'stelle':
        ab.m.testa.rotation.x = -0.55;
        break;
      case 'lavoro': {
        this.lavora(ab, dt, t, guardaVerso);
        break;
      }
      case 'seduto': {
        // seduto nel suo posticino: dondola la testa, ogni tanto un sorriso
        ab.m.corpo.position.y = THREE.MathUtils.lerp(ab.m.corpo.position.y, seduta(ab.m).giu, dt * 4);
        ab.m.zampe.slice(2).forEach((z) => (z.rotation.x = THREE.MathUtils.lerp(z.rotation.x, seduta(ab.m).gambe, dt * 4)));
        ab.m.zampe.slice(0, 2).forEach((z) => (z.rotation.x = THREE.MathUtils.lerp(z.rotation.x, -0.3, dt * 4)));
        ab.m.testa.rotation.z = Math.sin(t * 0.9 + g.position.x) * 0.12;
        if (ab.m.coda) ab.m.coda.rotation.y = Math.sin(t * 1.5) * 0.25;
        if (att.prossimo <= 0) {
          att.prossimo = 3 + Math.random() * 4;
          this.fumetto(ab, ['☺', '♪', '♥', '…', '✿'][Math.floor(Math.random() * 5)]);
        }
        break;
      }
      case 'riposino': {
        // seduto a sonnecchiare: occhi socchiusi, testa che ciondola
        ab.m.corpo.position.y = THREE.MathUtils.lerp(ab.m.corpo.position.y, seduta(ab.m).giu, dt * 4);
        ab.m.zampe.slice(2).forEach((z) => (z.rotation.x = THREE.MathUtils.lerp(z.rotation.x, seduta(ab.m).gambe, dt * 4)));
        ab.m.testa.rotation.x = 0.2 + Math.sin(t * 0.7) * 0.08;
        for (const o of ab.m.occhi) o.scale.y = 0.25;
        if (att.prossimo <= 0) { att.prossimo = 4 + Math.random() * 3; this.fumetto(ab, '…'); }
        break;
      }
      case 'merenda': {
        // sgranocchia qualcosa: zampine alla bocca
        ab.m.corpo.position.y = THREE.MathUtils.lerp(ab.m.corpo.position.y, seduta(ab.m).giu, dt * 4);
        ab.m.zampe.slice(2).forEach((z) => (z.rotation.x = THREE.MathUtils.lerp(z.rotation.x, seduta(ab.m).gambe, dt * 4)));
        // sgranocchia qualcosa che tiene tra le zampe, col muso giù
        ab.m.testa.rotation.x = 0.45 + Math.abs(Math.sin(t * 8)) * 0.06;
        if (att.prossimo <= 0) { att.prossimo = 3 + Math.random() * 3; this.fumetto(ab, ['🌰', '🍓', '☺'][Math.floor(Math.random() * 3)]); }
        break;
      }
      case 'guarda':
        // si guarda intorno, col naso all'insù quando è sera
        ab.m.testa.rotation.y = Math.sin(t * 0.5 + g.position.x) * 0.6;
        ab.m.testa.rotation.x = this.momento() === 'sera' ? -0.4 : -0.1;
        if (att.prossimo <= 0) { att.prossimo = 4 + Math.random() * 4; this.fumetto(ab, this.momento() === 'sera' ? '☆' : '♪'); }
        break;
      case 'annusa':
        // naso a terra tra l'erba e i fiori
        ab.m.corpo.rotation.x = 0.3 + Math.sin(t * 3) * 0.05;
        ab.m.testa.rotation.x = 0.35 + Math.sin(t * 12) * 0.05;
        ab.m.testa.rotation.y = Math.sin(t * 1.4) * 0.4;
        if (att.prossimo <= 0) { att.prossimo = 3 + Math.random() * 3; this.fumetto(ab, '✿'); }
        break;
      case 'stiracchia': {
        // si stiracchia come un gatto: zampe davanti allungate in avanti, sedere all'insù
        const s = Math.max(0, Math.min(1, Math.sin(Math.min(Math.PI, (att.tempo % 4) * 0.8)) * 1.3));
        ab.m.zampe.slice(0, 2).forEach((z) => (z.rotation.x = -0.7 * s));
        ab.m.corpo.rotation.x = 0.22 * s;
        ab.m.testa.rotation.x = -0.25 * s;
        ab.m.corpo.scale.set(1, 1, 1 + 0.05 * s);
        break;
      }
      case 'saltella':
        ab.m.corpo.position.y = Math.abs(Math.sin(t * 6)) * 0.18;
        g.rotation.y += dt * 1.2;
        if (att.prossimo <= 0) { att.prossimo = 2.5 + Math.random() * 2; this.fumetto(ab, '♪'); }
        break;
    }
    if (att.tempo <= 0) {
      this.fineAttivita(ab);
      ab.m.corpo.position.y = 0;
      ab.pausa = 1.5 + Math.random() * 2;
    }
  }

  private fumetto(ab: Abitante, simbolo: string) {
    const colore = simbolo === '♥' ? '#ff6b8a' : simbolo === '♪' ? '#8fd3ff' : simbolo === '✿' ? '#ffd166' : '#ffffff';
    const f = spriteTesto(simbolo, colore);
    f.scale.setScalar(0.42);
    f.position.copy(ab.m.gruppo.position).add(new THREE.Vector3(0, 1.75 * ab.m.gruppo.scale.x, 0));
    this.scene.add(f);
    this.effimeri.push({ o: f, vita: 1.1, vel: new THREE.Vector3(0, 0.35, 0) });
  }

  // ---------- primo piano: schiusa e sorprese ----------

  /** Questi animali sono già nati, ma restano uova finché Giada non vede la schiusa. */
  trattieni(ids: string[]) {
    for (const id of ids) this.trattenuti.add(id);
  }

  /** Si salta il riepilogo: chi era nato esce subito dall'uovo, senza spettacolo. */
  lasciaTutti() {
    this.trattenuti.clear();
    if (this.ultimoStato) this.aggiorna(this.ultimoStato);
  }

  private vibra(p: number | number[]) {
    try {
      navigator.vibrate?.(p);
    } catch {
      /* niente vibrazione */
    }
  }

  /** Telecamera davanti alle colonne del museo. */
  inquadraMuseo(): boolean {
    const g = this.museo?.gruppo;
    if (!g) return false;
    const p = new THREE.Vector3();
    this.cine = { segui: () => g.localToWorld(p.copy(PORTA_MUSEO)).setY(0), dist: 13, alt: 4.2, guardaY: 0.8, angolo: g.rotation.y, oggetto: g };
    return true;
  }

  // ---------- la cosa che brilla per terra (il ritrovamento del giorno) ----------

  private firmaScintilla = '';

  private aggiornaScintilla(s: StatoGioco) {
    const r = ritrovamentoDelGiorno(s, s.ultimoAccesso);
    const firma = r ? `${s.ultimoAccesso}|${r.id}|${Math.round(this.raggio)}` : '';
    if (firma === this.firmaScintilla) return;
    this.firmaScintilla = firma;
    if (!r) {
      if (this.scintilla) {
        // vola via con i coriandoli: Giada l'ha presa
        this.coriandoli(this.scintilla.position.clone().setY(0.6), ['#fff4b0', '#ffd860', '#ffffff']);
        this.scene.remove(this.scintilla);
        this.scintilla = null;
      }
      return;
    }
    if (!this.scintilla) {
      this.scintilla = creaScintilla();
      this.scene.add(this.scintilla);
    }
    // un posto libero nella radura: si parte dal punto del giorno e si gira finché non c'è niente sopra
    const occ = this.occupati();
    const lim = Math.max(3, this.raggio - 2);
    for (let k = 0; k < 24; k++) {
      const a = r.angolo + k * 0.9, d = 2 + ((r.distanza + k * 0.17) % 1) * (lim - 2);
      const x = Math.cos(a) * d, z = Math.sin(a) * d;
      if (k === 23 || occ.every(([ox, oz, od]) => Math.hypot(x - ox, z - oz) > od + 0.6)) {
        this.scintilla.position.set(x, 0, z);
        break;
      }
    }
  }

  /** Dove sta la cosa che brilla (per le prove e la telecamera). */
  get postoScintilla(): THREE.Vector3 | null {
    return this.scintilla?.position.clone() ?? null;
  }

  // ---------- a cercare funghi: chi parte va verso il bosco e sparisce tra gli alberi, chi torna ricompare lì ----------

  private aggiornaFunghi(s: StatoGioco) {
    const fuori = new Set((s.funghi?.fuori ?? []).map((c) => c.animale));
    for (const id of fuori) {
      if (this.aFunghi.has(id)) continue;
      this.aFunghi.add(id);
      const ab = this.abitanti.get(id);
      if (!ab) continue;
      if (ab.attivita) this.fineAttivita(ab);
      if (ab.amico) { const b = this.abitanti.get(ab.amico); if (b) b.amico = null; ab.amico = null; }
      const p = ab.m.gruppo.position;
      const a = Math.hypot(p.x, p.z) > 0.5 ? Math.atan2(p.z, p.x) : Math.random() * Math.PI * 2;
      if (this.giaAggiornataFunghi && ab.m.gruppo.visible) {
        // si incammina con il cestino verso il bosco
        this.versoIlBosco.set(id, new THREE.Vector3(Math.cos(a) * (this.raggio + 3), 0, Math.sin(a) * (this.raggio + 3)));
        this.fumetto(ab, '🍄');
      } else ab.m.gruppo.visible = false;
    }
    for (const id of [...this.aFunghi]) {
      if (fuori.has(id)) continue;
      this.aFunghi.delete(id);
      this.versoIlBosco.delete(id);
      const ab = this.abitanti.get(id);
      if (!ab) continue;
      // ricompare al bordo del bosco, contento, con i coriandoli
      const a = Math.random() * Math.PI * 2;
      ab.m.gruppo.position.set(Math.cos(a) * (this.raggio - 1.5), 0, Math.sin(a) * (this.raggio - 1.5));
      ab.m.gruppo.visible = true;
      ab.meta.copy(this.puntoCasuale());
      ab.salto = 1;
      this.coriandoli(ab.m.gruppo.position.clone().setY(1), ['#d84a3a', '#f4ecd8', '#f0b030']);
      this.fumetto(ab, '🍄');
    }
    this.giaAggiornataFunghi = true;
  }
  private giaAggiornataFunghi = false;

  private vaNelBosco(ab: Abitante, dt: number) {
    const g = ab.m.gruppo;
    const meta = this.versoIlBosco.get(ab.dati.id);
    if (!g.visible || !meta) { g.visible = false; return; }
    const dir = meta.clone().sub(g.position).setY(0);
    const dist = dir.length();
    if (dist < 0.3 || Math.hypot(g.position.x, g.position.z) > this.raggio + 1.5) {
      g.visible = false;
      this.versoIlBosco.delete(ab.dati.id);
      return;
    }
    dir.normalize();
    g.position.addScaledVector(dir, Math.min(dist, 1.6 * dt));
    const verso = Math.atan2(dir.x, dir.z);
    g.rotation.y += Math.atan2(Math.sin(verso - g.rotation.y), Math.cos(verso - g.rotation.y)) * Math.min(1, dt * 6);
    ab.eretto = ab.m.bipede ? 1 : 0;
    posa(ab.m, ab.eretto);
    ab.passo += dt * 13 * (0.6 + 0.4 * ampiezzaPasso(ab.m));
    ab.m.corpo.position.y = (0.5 - 0.5 * Math.cos(ab.passo * 2)) * 0.07;
    if (ab.m.bipede) ab.m.zampe.forEach((z, i) => (z.rotation.x = Math.sin(ab.passo + (i % 2 === 0 ? 0 : Math.PI) + (i < 2 ? Math.PI : 0)) * (i < 2 ? 0.7 : 0.8)));
    else ab.m.zampe.forEach((z, i) => (z.rotation.x = Math.sin(ab.passo + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.7 * ampiezzaPasso(ab.m)));
    if (ab.m.coda) ab.m.coda.rotation.y = Math.sin(ab.passo) * 0.4;
  }

  /** Chi è nel bosco a cercare funghi e non si vede (per le prove). */
  get nelBosco(): string[] {
    return [...this.aFunghi].filter((id) => !this.abitanti.get(id)?.m.gruppo.visible);
  }

  /** Telecamera davanti alla vetrata dell'acquario, per guardare i pesci. */
  inquadraAcquario(): boolean {
    const g = this.acquario?.gruppo;
    if (!g) return false;
    const p = new THREE.Vector3();
    this.cine = { segui: () => g.localToWorld(p.copy(CENTRO_VASCA)).setY(0), dist: 9.5, alt: 2.3, guardaY: -0.5, angolo: g.rotation.y, oggetto: g };
    return true;
  }

  /** Telecamera all'inizio di un sentiero, che guarda lontano verso il posto scoperto. */
  inquadraSentiero(id: string): boolean {
    const b = BIOMA[id];
    if (!b || !this.sentieri.portale(id)) return false;
    const a = ((this.sentieri.angoloDi(id) ?? b.angolo) * Math.PI) / 180;
    const meta = new THREE.Vector3(Math.cos(a) * (this.raggio + 5), 0, Math.sin(a) * (this.raggio + 5));
    this.cine = { segui: () => meta.clone(), dist: 10.5, alt: 4.6, guardaY: -0.6, torna: true, angolo: Math.atan2(-Math.cos(a), -Math.sin(a)), oggetto: this.sentieri.portale(id)! };
    return true;
  }

  /**
   * Da che parte partono i sentieri: vicino alla direzione del posto lontano, ma girando un po'
   * finché davanti non c'è una casa, una costruzione grande o un altro sentiero (e mai sul viale).
   */
  private angoliPerSentieri(biomi: DefBioma[]): Map<string, number> {
    const out = new Map<string, number>();
    const r = this.raggio;
    const ingombri = this.occupati().filter(([, , d]) => d >= 2);
    for (const b of biomi) {
      let scelto = b.angolo;
      for (let k = 0; k <= 30; k++) {
        const g = b.angolo + Math.ceil(k / 2) * 4 * (k % 2 ? 1 : -1);
        const a = (g * Math.PI) / 180, c = Math.cos(a), sn = Math.sin(a);
        if (Math.abs(((g - 90 + 540) % 360) - 180) < 40) continue;
        if ([...out.values()].some((x) => Math.abs(((g - x + 540) % 360) - 180) < 24)) continue;
        const urta = ingombri.some(([x, z, d]) => x * c + z * sn > r - 7 && Math.abs(-x * sn + z * c) < d * 0.8 + 1.6);
        if (!urta) { scelto = g; break; }
      }
      out.set(b.id, ((scelto % 360) + 360) % 360);
    }
    return out;
  }

  /**
   * Parte l'escursione: l'animale va giù per il sentiero del posto lontano (la telecamera lo segue da dietro);
   * in fondo lo aspetta qualcuno del posto e la telecamera si mette di lato per vederli chiacchierare.
   */
  iniziaGita(id: string, luogo: string, quandoArriva: () => void): boolean {
    const ab = this.abitanti.get(id);
    const gradi = this.sentieri.angoloDi(luogo);
    const locale = ABITANTI[luogo];
    if (!ab || gradi === undefined || !locale) return false;
    this.fineGita();
    const gita = new Gita(ab.dati, ab.m.gruppo.scale.x, gradi, this.raggio, locale, ab.m.gruppo.position);
    this.gita = gita;
    this.scene.add(gita.gruppo);
    ab.m.gruppo.visible = false;
    if (ab.attivita) this.fineAttivita(ab);
    const sc = ab.m.gruppo.scale.x;
    this.cine = { segui: () => gita.fuoco(), dist: 4.8 + sc, alt: 2.6, guardaY: 0.5, angolo: gita.angoloDietro(), torna: true, oggetto: gita.gruppo };
    gita.quandoArriva = () => {
      this.cine = { segui: () => gita.mezzo(), dist: 5.4, alt: 2.0, guardaY: 0.3, angolo: gita.angoloTreQuarti(), torna: true, oggetto: gita.gruppo };
      quandoArriva();
    };
    return true;
  }

  /** Si torna a casa: l'animale risale il sentiero, poi riappare nel villaggio. */
  tornaDallaGita(quandoTorna: () => void) {
    const gita = this.gita;
    if (!gita) return quandoTorna();
    gita.quandoTorna = () => { this.fineGita(); quandoTorna(); };
    gita.torna();
    this.cine = { segui: () => gita.fuoco(), dist: 6, alt: 2.8, guardaY: 0.5, angolo: gita.angoloDietro(), torna: true, oggetto: gita.gruppo };
  }

  /** Fine dell'escursione (anche a metà): l'animale vero ricompare. */
  fineGita() {
    const g = this.gita;
    if (!g) return;
    this.gita = null;
    this.scene.remove(g.gruppo);
    const ab = this.abitanti.get(g.id);
    if (ab) {
      ab.m.gruppo.visible = true;
      // riappare all'imbocco del sentiero, come se tornasse proprio da lì
      const p = g.fuoco();
      ab.m.gruppo.position.set(p.x, 0, p.z);
      ab.meta.copy(this.puntoCasuale());
    }
    this.fineCinema();
  }

  /** Quanti pesci nuotano nell'acquario (per le prove). */
  get pesciInVasca(): number {
    return this.acquario?.quanti ?? 0;
  }

  /** Telecamera ravvicinata su un animale, un uovo, il corvo o un edificio. */
  inquadra(cosa: { tipo: 'animale' | 'uovo' | 'edificio' | 'casa'; id: string } | { tipo: 'corvo' }): boolean {
    let o: THREE.Object3D | undefined;
    let dist = 2.6, alt = 0.9, guardaY = 0.55;
    if (cosa.tipo === 'animale') {
      const ab = this.abitanti.get(cosa.id);
      if (!ab) return false;
      o = ab.m.gruppo;
      const sc = o.scale.x;
      dist = 3.1 * sc + 0.6;
      alt = 1.1 * sc;
      guardaY = 0.6 * sc;
      // si ferma e si gira verso di noi
      ab.pausa = 999;
      if (ab.attivita) this.fineAttivita(ab);
      ab.salto = 0.8;
      this.cine = null;
      o.rotation.y = this.angolo;
      for (let i = 0; i < 6; i++) this.stellina(o.position.clone().add(new THREE.Vector3((Math.random() - 0.5) * 1.4, 0.4 + Math.random() * 1.2 * sc, (Math.random() - 0.5) * 1.4)));
    } else if (cosa.tipo === 'uovo') {
      o = this.uova.get(cosa.id);
      dist = 2.5; alt = 1.85; guardaY = 0.35; // un po' dall'alto: il bordo del nido non copre l'uovo
      if (o) o.userData.scossa = 1;
    } else if (cosa.tipo === 'edificio') {
      o = this.edifici.get(cosa.id);
      dist = 6; alt = 2.4; guardaY = 1.4;
    } else if (cosa.tipo === 'casa') {
      // la casa vista da davanti e un po' di lato, così si vede anche quello che ha costruito intorno
      o = this.botteghe.get(cosa.id);
      if (!o) return false;
      const c = o;
      const pos = new THREE.Vector3();
      this.cine = { segui: () => c.getWorldPosition(pos).setY(0), dist: 7, alt: 3.2, guardaY: 1.1, angolo: c.rotation.y + 0.45, oggetto: c };
      return true;
    } else {
      o = this.corvo.gruppo;
      dist = 3; alt = 1.2; guardaY = 1.6;
      this.corvoParla = 2;
    }
    if (!o) return false;
    const bersaglio = o;
    const pos = new THREE.Vector3();
    // angolo: dalla parte della telecamera di adesso, così il volo è breve
    const ang = Math.atan2(this.posCam.x - o.position.x, this.posCam.z - o.position.z);
    this.cine = { segui: () => bersaglio.getWorldPosition(pos).setY(0), dist, alt, guardaY, angolo: ang, animale: cosa.tipo === 'animale' ? cosa.id : undefined, oggetto: bersaglio };
    if (cosa.tipo === 'animale') (bersaglio as THREE.Group).rotation.y = ang;
    return true;
  }

  // ---------- le novità del giorno: una stella che brilla sopra ognuna, finché Giada non va a vederla ----------
  private novita = new Map<string, { dove: DoveNovita; stella: THREE.Sprite; fase: number }>();

  private oggettoNovita(d: DoveNovita): THREE.Object3D | null {
    if (d.tipo === 'corvo') return this.corvo.gruppo;
    if (d.tipo === 'castoro') return this.castoro.gruppo.visible ? this.castoro.animale : null;
    if (d.tipo === 'animale') { const ab = this.abitanti.get(d.id); return ab && ab.m.gruppo.visible && !this.trattenuti.has(d.id) ? ab.m.gruppo : (this.uova.get(d.id) ?? null); }
    if (d.tipo === 'uovo') return this.uova.get(d.id) ?? this.abitanti.get(d.id)?.m.gruppo ?? null;
    if (d.tipo === 'casa') return this.botteghe.get(d.id) ?? null;
    if (d.tipo === 'edificio') return this.edifici.get(d.id) ?? null;
    return this.sentieri.portale((d as { id: string }).id) ?? null;
  }

  /** Le novità da far notare: ognuna ha la sua stellina che sale e scende sopra la cosa nuova. */
  mostraNovita(lista: { chiave: string; dove: DoveNovita }[]) {
    const tenute = new Set(lista.map((n) => n.chiave));
    for (const [k, n] of this.novita) if (!tenute.has(k)) { this.scene.remove(n.stella); n.stella.material.map?.dispose(); n.stella.material.dispose(); this.novita.delete(k); }
    lista.forEach((n, i) => {
      if (this.novita.has(n.chiave)) return;
      const stella = spriteTesto('★', '#ffe066', 96);
      stella.scale.setScalar(0.8);
      stella.renderOrder = 5;
      this.scene.add(stella);
      this.novita.set(n.chiave, { dove: n.dove, stella, fase: i * 1.3 });
    });
  }

  private animaNovita(t: number) {
    for (const n of this.novita.values()) {
      const o = this.oggettoNovita(n.dove);
      n.stella.visible = !!o && !this.cine && !this.aPiedi;
      if (!o || !n.stella.visible) continue;
      o.getWorldPosition(n.stella.position);
      // sopra la testa (o il tetto): l'altezza vera della cosa, misurata una volta ogni tanto
      if (!o.userData.altezzaNovita || Math.floor(t) % 3 === 0) {
        const b = new THREE.Box3().setFromObject(o);
        o.userData.altezzaNovita = Math.max(0.5, b.max.y - n.stella.position.y);
      }
      n.stella.position.y += (o.userData.altezzaNovita as number) + 0.45 + Math.abs(Math.sin(t * 2.2 + n.fase)) * 0.35;
      const p = 1 + Math.sin(t * 4 + n.fase) * 0.12;
      n.stella.scale.setScalar(0.8 * p);
      n.stella.material.rotation = Math.sin(t * 1.5 + n.fase) * 0.25;
      if (Math.random() < 0.04) this.stellina(n.stella.position.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.6, -0.2, (Math.random() - 0.5) * 0.6)));
    }
  }

  /** La telecamera va a guardare la novità. */
  vaiANovita(d: DoveNovita): boolean {
    if (d.tipo === 'corvo') return this.inquadraCorvo();
    if (d.tipo === 'castoro') return this.inquadraCastoro();
    if (d.tipo === 'sentiero') return this.inquadraSentiero(d.id);
    if (d.tipo === 'animale') return this.abitanti.has(d.id) && !this.trattenuti.has(d.id) ? this.inquadra({ tipo: 'animale', id: d.id }) : this.inquadra({ tipo: 'uovo', id: d.id });
    if (d.tipo === 'uovo') return this.uova.has(d.id) ? this.inquadra({ tipo: 'uovo', id: d.id }) : this.inquadra({ tipo: 'animale', id: d.id });
    return this.inquadra({ tipo: d.tipo as 'casa' | 'edificio', id: (d as { id: string }).id });
  }

  /** Il castoro in primo piano, quando parla. */
  inquadraCastoro(): boolean {
    if (!this.castoro.gruppo.visible || this.pescata || this.gita) return false;
    const o = this.castoro.animale;
    const pos = new THREE.Vector3();
    const p = o.getWorldPosition(new THREE.Vector3());
    // un po' di lato, dalla parte della radura: si vede lui e l'albero che rosicchia
    const ang = Math.atan2(-p.x, -p.z) + 0.75;
    this.cine = { segui: () => o.getWorldPosition(pos).setY(0), dist: 3.3, alt: 1.5, guardaY: 0.3, angolo: ang, oggetto: o };
    return true;
  }

  /** Il corvo in primo piano quando parla: tutto intero, cappello compreso, sopra il fumetto. */
  inquadraCorvo(): boolean {
    if (!this.inquadra({ tipo: 'corvo' })) return false;
    const c = this.cine!;
    c.dist = 4.6; c.alt = 2.1; c.guardaY = 1.25;
    return true;
  }

  /**
   * Faccia a faccia con un animale, per chiacchierare: la telecamera scende all'altezza dei suoi occhi,
   * vicina, e lui si gira a guardarti. Finisce con fineCinema().
   */
  parlaCon(id: string): boolean {
    const ab = this.abitanti.get(id);
    if (!ab || !ab.m.gruppo.visible || this.pescata || this.gita) return false;
    if (!this.inquadra({ tipo: 'animale', id })) return false;
    const c = this.cine!;
    // inquadratura dalla misura vera dell'animale: occupa circa due quinti dello schermo in altezza
    // e sta nella metà alta, sopra il fumetto
    const box = new THREE.Box3().setFromObject(ab.m.gruppo);
    const base = ab.m.gruppo.position.y;
    const h = Math.max(0.3, box.max.y - base);
    const testa = new THREE.Box3().setFromObject(ab.m.testa).getCenter(new THREE.Vector3());
    const occhi = THREE.MathUtils.clamp(testa.y - base, 0.2, h);
    const tanMezzo = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    const lungo = Math.max(box.max.x - box.min.x, box.max.z - box.min.z);
    // (il muso sporge verso di noi: si conta anche mezza lunghezza del corpo)
    c.dist = THREE.MathUtils.clamp(Math.max(h, lungo * 0.75) / (0.38 * 2 * tanMezzo) + lungo / 2, 1.7, 6);
    c.alt = occhi + 0.1;
    c.guardaY = Math.max(0.05, h * 0.5 - h * 0.55);
    c.angolo += 0.35; // un po' di tre quarti: si vede il muso e anche i vestiti
    ab.m.gruppo.rotation.y = c.angolo;
    ab.salto = 0.5;
    this.faccia = id;
    parla(ab.m, 1.4);
    return true;
  }

  /** Mentre parla: un saltello o un cenno, così si capisce che risponde. */
  annuisci(id: string) {
    const ab = this.abitanti.get(id);
    if (!ab) return;
    ab.salto = Math.max(ab.salto, 0.3);
    ab.pausa = 999;
    parla(ab.m, 1.8);
  }

  /** Ingombro di un oggetto visto dall'alto (raggio) e quanto è alto: calcolato una volta sola. */
  private ingombro(o: THREE.Object3D): { r: number; h: number } {
    let m = o.userData.ingombro as { r: number; h: number } | undefined;
    if (!m) {
      const box = new THREE.Box3().setFromObject(o);
      const dim = box.getSize(new THREE.Vector3());
      m = box.isEmpty() ? { r: 0, h: 0 } : { r: Math.min(2.5, Math.max(dim.x, dim.z) / 2), h: box.max.y };
      o.userData.ingombro = m;
    }
    return m;
  }

  /**
   * Durante il primo piano (schiusa, "mentre eri via") niente deve stare tra la telecamera
   * e quello che si guarda: alberi, case e animali di passaggio si tolgono di mezzo finché dura.
   */
  private trovaLampade(): Sorgente[] {
    const v = new THREE.Vector3(), out: Sorgente[] = [];
    const metti = (o: THREE.Object3D, forza: number, colore: string) => { v.applyMatrix4(o.matrixWorld); out.push({ x: v.x, y: v.y, z: v.z, forza, colore }); };
    for (const l of this.lanterne) { v.set(0, 0, 0); metti(l, 5, '#ffb35c'); }
    for (const b of this.botteghe.values()) if (b.visible) { v.set(0, 1.25, 2.2); metti(b, 6, '#ffb868'); }
    for (const o of this.oggetti.values()) { const l = o.getObjectByName('luce'); if (l) { v.set(0, 0, 0); metti(l, 5, '#ffb35c'); } }
    const falo = this.strutture.get('falo'); if (falo) { v.set(0, 0.7, 0); metti(falo, 10, '#ff8a3c'); }
    return out;
  }

  /** I pavimenti davanti alle case (ghiaia, pedane di assi): lì sotto non cresce l'erba. */
  private pavimenti(): Impronta[] {
    const out: Impronta[] = [];
    for (const b of this.botteghe.values()) b.traverse((o) => {
      const p = o.userData.pavimento as [number, number] | undefined; if (!p) return;
      // (il fondo del giardinetto è sdraiato: il giro che conta è quello della casa)
      const w = postoNelMondo(o), rot = o instanceof THREE.Mesh ? postoNelMondo(o.parent!).rot : w.rot;
      out.push({ tipo: 'scatola', x: w.x, z: w.z, hx: p[0] * w.scala, hz: p[1] * w.scala, rot, nome: 'pavimento', soloPosto: true });
    });
    return out;
  }

  /** La natura nuova: piante disegnate a gruppi, erba che segue la vista e si piega sotto chi cammina. */
  private natura(dt: number) {
    if (this.contaFotogrammi % 20 === 1) {
      this.istanze!.raccogli(this.scene);
      const alberi = [...this.bosco.children.filter((c) => c.visible && c.userData.cosa !== 'piccolo').map((c) => ({ x: c.position.x, z: c.position.z, r: c.userData.cosa === 'albero' ? 0.95 * c.scale.x : 0.7 })),
        { x: this.grande!.position.x, z: this.grande!.position.z, r: 1.3 }, { x: this.castagno.position.x, z: this.castagno.position.z, r: 1.5 }];
      const lago = this.strutture.get('laghetto');
      const w = lago ? { x: lago.position.x, z: lago.position.z, c: Math.cos(lago.rotation.y), s: Math.sin(lago.rotation.y) } : null;
      this.erba!.aggiorna(this.arredo, this.chiaveTerreno, [...this.improntePiazzate(true).filter((i) => i.nome !== 'c:laghetto'), ...this.pavimenti(), ...this.sentieri.perTerra()], alberi,
        w ? (x, z) => { const dx = x - w.x, dz = z - w.z; return fuoriDalLago(dx * w.c - dz * w.s, dx * w.s + dz * w.c, 1.13) ? -1 : 1; } : null);
    }
    this.istanze!.passo(this.scene, this.camera);
    // la sera le lampade più vicine fanno luce davvero: lampioni, porte di casa, falò
    if (this.buio > 0.2 && (this.contaFotogrammi % 40 === 1 || !this.sorgenti.length)) this.sorgenti = this.trovaLampade();
    this.luciSera!.passo(this.sorgenti, this.buio, this.guardaCam.x, this.guardaCam.z, dt);
    for (const ab of this.abitanti.values()) if (ab.m.vivo.nuovo) peloLontano(ab.m.vivo.nuovo, ab.m.gruppo.position.distanceTo(this.camera.position));
    const c = this.guardaCam, p = this.camera.position, k = this.aPiedi ? 0.4 : 0.2;
    this.erba!.passo(c.x + (p.x - c.x) * k, c.z + (p.z - c.z) * k, [...this.abitanti.values()].filter((a) => a.m.gruppo.visible).map((a) => ({ x: a.m.gruppo.position.x, z: a.m.gruppo.position.z, r: 0.42 })).concat(this.sciolti!.passaggi()));
  }

  private liberaVista(bersaglio?: THREE.Object3D) {
    if (!bersaglio) return;
    const cam = this.posCam;
    const meta = this.guardaCam;
    const dx = meta.x - cam.x, dz = meta.z - cam.z;
    const lung2 = dx * dx + dz * dz || 1;
    const ora = new Set<THREE.Object3D>();
    const prova = (o: THREE.Object3D) => {
      if (o === bersaglio || o === this.bosco || o === this.selvatici || o === this.prato || o === this.lotti.gruppo) return;
      if (this.pescata && (o === this.strutture.get('laghetto') || o === this.strutture.get('ponticello'))) return;
      if (o instanceof THREE.Light || o instanceof THREE.Points || o instanceof THREE.Sprite) return;
      if (!o.visible && !this.nascostiCine.has(o)) return;
      const p = o.position;
      const t = ((p.x - cam.x) * dx + (p.z - cam.z) * dz) / lung2;
      if (t <= 0 || t >= 1) return;
      const { r, h } = this.ingombro(o);
      if (r <= 0) return;
      const vicino = Math.hypot(p.x - meta.x, p.z - meta.z);
      if (vicino < 0.7) return; // il nido sotto l'uovo, la panchina dove sta seduto: restano
      const lontano = Math.hypot(p.x - (cam.x + dx * t), p.z - (cam.z + dz * t));
      const quotaRaggio = cam.y + (meta.y - cam.y) * t;
      if (lontano < r + 0.35 && h > quotaRaggio - 0.2) ora.add(o);
    };
    for (const o of this.scene.children) prova(o);
    for (const o of this.bosco.children) prova(o);
    for (const o of this.selvatici.children) prova(o);
    for (const o of ora) {
      if (!this.nascostiCine.has(o)) this.nascostiCine.set(o, o.visible);
      o.visible = false;
    }
    for (const [o, prima] of this.nascostiCine) {
      if (ora.has(o)) continue;
      o.visible = prima;
      this.nascostiCine.delete(o);
    }
  }

  private rimettiNascosti() {
    for (const [o, prima] of this.nascostiCine) o.visible = prima;
    this.nascostiCine.clear();
  }

  /** Finito il primo piano: si torna alla vista di sempre, centrata su quello che si è visto. */
  fineCinema() {
    const c = this.cine;
    if (!c) return;
    const p = c.segui();
    this.centroVoluto.set(p.x, 0, p.z);
    this.centro.copy(this.centroVoluto);
    this.angolo = c.angolo;
    // dal sentiero (fuori dal bosco) si torna piano piano in mezzo al villaggio
    if (c.torna) this.centroVoluto.set(0, 0, 0);
    this.cine = null;
    this.faccia = null;
    this.morbido = 1.8;
    for (const ab of this.abitanti.values()) if (ab.pausa > 100) ab.pausa = 1 + Math.random();
  }

  private stellina(p: THREE.Vector3, colore = '#ffe680') {
    const st = spriteTesto('✦', colore);
    st.scale.setScalar(0.12 + Math.random() * 0.1);
    st.position.copy(p);
    (st.material as THREE.SpriteMaterial).transparent = true;
    this.scene.add(st);
    this.stelline.push({ o: st, vita: 1 + Math.random() * 0.8 });
  }

  /**
   * La schiusa come spettacolo: l'uovo trema tre volte, si crepa, si illumina,
   * scoppia e ne esce il cucciolo che sbadiglia e saluta. Si risolve quando è finita (circa 9 secondi).
   */
  schiusa(id: string, onFase?: (f: 'trema' | 'crepa' | 'luce' | 'nato') => void): Promise<void> {
    return new Promise((fatto) => {
      const uovo = this.uova.get(id);
      if (!uovo || !this.trattenuti.has(id)) {
        this.trattenuti.delete(id);
        if (this.ultimoStato) this.aggiorna(this.ultimoStato);
        fatto();
        return;
      }
      this.inquadra({ tipo: 'uovo', id });
      // materiale tutto suo: quello di serie è condiviso con le altre uova
      const gu = uovo.getObjectByName('guscio') as THREE.Mesh | undefined;
      if (gu) gu.material = materiale({ color: '#fff7e6', rim: 0.5 });
      const alone = new THREE.Sprite(new THREE.SpriteMaterial({ map: puntoTondo(), color: '#fff1a8', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
      alone.position.copy(uovo.position).setY(0.42);
      alone.scale.setScalar(0.01);
      const raggi = new THREE.Sprite(new THREE.SpriteMaterial({ map: texRaggi(), color: '#fff6c4', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
      raggi.position.copy(alone.position);
      raggi.scale.setScalar(0.01);
      const luce = new THREE.PointLight('#ffe7a0', 0, 4);
      luce.position.copy(uovo.position).setY(0.6);
      this.scene.add(alone, raggi, luce);
      this.schiusaIn = { id, t: 0, uovo, crepe: 0, alone, raggi, luce, nato: false, gusci: [], base: 1, fatto, onFase };
      onFase?.('trema');
    });
  }

  private aggiornaSchiusa(dt: number, t: number) {
    const sc = this.schiusaIn;
    if (!sc) return;
    const prima = sc.t;
    sc.t += dt * this.velocita;
    const T = sc.t;
    const passa = (x: number) => prima < x && T >= x;
    const u = sc.uovo;

    if (!sc.nato) {
      // tre scossoni sempre più forti, ognuno lascia una crepa
      let ampiezza = Math.sin(t * 2.4) * 0.03;
      const scossoni = [1.5, 2.6, 3.6];
      scossoni.forEach((x, i) => {
        if (passa(x)) {
          this.crepa(u, i);
          this.vibra(40 + i * 40);
          if (i === 0) sc.onFase?.('crepa');
          for (let k = 0; k < 3 + i * 2; k++) this.stellina(u.position.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.7, 0.3 + Math.random() * 0.6, (Math.random() - 0.5) * 0.7)), '#ffffff');
        }
        const d = T - x;
        if (d > 0 && d < 0.5) ampiezza += Math.sin(d * 40) * (0.12 + i * 0.07) * (1 - d / 0.5);
      });
      // luce che filtra dalle crepe, poi esplode
      const luce = THREE.MathUtils.clamp((T - 4.3) / 1.1, 0, 1);
      if (passa(4.3)) {
        sc.onFase?.('luce');
        this.vibra([30, 40, 30, 40, 30, 40, 60]);
      }
      if (luce > 0) ampiezza += Math.sin(T * 55) * 0.06 * luce;
      u.rotation.z = ampiezza;
      u.position.y = luce > 0 ? Math.abs(Math.sin(T * 30)) * 0.03 * luce : 0;
      const gu = u.getObjectByName('guscio') as THREE.Mesh | undefined;
      if (gu) {
        const m = gu.material as THREE.MeshToonMaterial;
        m.emissive?.set('#ffe08a');
        if (m.emissive) m.emissiveIntensity = luce * 0.9;
      }
      sc.alone.scale.setScalar(0.3 + luce * 1.6);
      (sc.alone.material as THREE.SpriteMaterial).opacity = luce * 0.9;
      sc.raggi.scale.setScalar(0.5 + luce * 2.6);
      (sc.raggi.material as THREE.SpriteMaterial).opacity = luce * 0.75;
      (sc.raggi.material as THREE.SpriteMaterial).rotation = T * 0.8;
      sc.luce.intensity = luce * 6;

      if (T >= 5.4) {
        // scoppia: gusci che volano, lampo, e il cucciolo
        sc.nato = true;
        this.vibra([90, 50, 140]);
        const pos = u.position.clone();
        sc.gusci = creaGusci();
        sc.gusci.forEach((g, i) => {
          g.position.copy(pos);
          if (i === 0) g.position.y += 0.4;
          g.userData.vel = i === 0 ? new THREE.Vector3(0.6, 2.6, 0.4) : new THREE.Vector3(0, 0, 0);
          this.scene.add(g);
        });
        this.coriandoli(pos.clone().setY(0.6), ['#ffd166', '#ff8fb1', '#7ccf6a', '#8fd3ff', '#ffffff']);
        for (let k = 0; k < 12; k++) this.stellina(pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 1.6, 0.3 + Math.random() * 1.4, (Math.random() - 0.5) * 1.6)));
        this.trattenuti.delete(sc.id);
        if (this.ultimoStato) this.aggiorna(this.ultimoStato);
        const ab = this.abitanti.get(sc.id);
        if (ab) {
          ab.pausa = 999;
          ab.salto = 0;
          sc.base = ab.m.gruppo.scale.x;
          ab.m.gruppo.scale.setScalar(0.01);
          ab.m.gruppo.position.copy(pos).setY(0);
          ab.m.gruppo.rotation.y = this.cine?.angolo ?? 0;
          // da qui la telecamera segue il cucciolo, un po' più indietro
          const g = ab.m.gruppo;
          const p = new THREE.Vector3();
          if (this.cine) this.cine = { ...this.cine, segui: () => g.getWorldPosition(p).setY(0), dist: 3.1 * sc.base + 0.6, alt: 1.1 * sc.base, guardaY: 0.6 * sc.base, animale: sc.id };
        }
        sc.onFase?.('nato');
      }
      return;
    }

    // dopo la nascita
    const D = T - 5.4;
    const lampo = Math.max(0, 1 - D / 0.6);
    sc.alone.scale.setScalar(1.9 + D * 3);
    (sc.alone.material as THREE.SpriteMaterial).opacity = lampo;
    (sc.raggi.material as THREE.SpriteMaterial).opacity = lampo * 0.75;
    sc.luce.intensity = lampo * 6;
    for (const g of sc.gusci) {
      const v = g.userData.vel as THREE.Vector3;
      if (v.lengthSq() > 0) {
        v.y -= 6 * dt;
        g.position.addScaledVector(v, dt);
        g.rotation.x += dt * 6;
        g.rotation.z += dt * 3;
        if (g.position.y < 0.05) { g.position.y = 0.05; v.set(0, 0, 0); }
      }
    }
    const ab = this.abitanti.get(sc.id);
    if (ab) {
      // spunta con un rimbalzo
      const k = Math.min(1, D / 0.55);
      const rimbalzo = k < 1 ? (1 - Math.pow(1 - k, 3)) * (1 + Math.sin(k * Math.PI) * 0.3) : 1;
      ab.m.gruppo.scale.setScalar(Math.max(0.01, sc.base * rimbalzo));
      ab.pausa = 999;
      // sbadiglio: testa all'indietro, occhi chiusi, si stiracchia
      const sb = THREE.MathUtils.clamp((D - 1.1) / 1.6, 0, 1);
      const curva = Math.sin(sb * Math.PI);
      if (sb > 0 && sb < 1) {
        ab.m.testa.rotation.x = -0.45 * curva;
        ab.m.testa.rotation.z = 0.1 * curva;
        for (const o of ab.m.occhi) o.scale.y = 0.15;
        ab.m.corpo.scale.y = 1 + 0.1 * curva;
      } else if (sb >= 1) {
        ab.m.corpo.scale.y = 1;
      }
      if (passa(5.4 + 1.3)) this.vibra(20);
      if (passa(5.4 + 3.0)) {
        ab.salto = 0.7;
        const cuore = spriteTesto('♥', '#ff6b8a');
        cuore.scale.setScalar(0.4);
        cuore.position.copy(ab.m.gruppo.position).add(new THREE.Vector3(0, 1.5 * sc.base, 0));
        this.scene.add(cuore);
        this.effimeri.push({ o: cuore, vita: 1.6, vel: new THREE.Vector3(0, 0.6, 0) });
      }
    }
    if (D > 3.6) {
      this.scene.remove(sc.alone, sc.raggi, sc.luce);
      // il guscio di sotto resta un po' nel nido, poi sparisce
      const gusci = sc.gusci;
      setTimeout(() => gusci.forEach((g) => this.scene.remove(g)), 6000);
      const fatto = sc.fatto;
      this.schiusaIn = null;
      fatto();
    }
  }

  /** Una crepa a zig-zag sul lato dell'uovo che guarda la telecamera. */
  private crepa(u: THREE.Group, n: number) {
    const verso = Math.atan2(this.posCam.x - u.position.x, this.posCam.z - u.position.z);
    const m = new THREE.MeshBasicMaterial({ color: '#3a2a1a' });
    const punti: THREE.Vector3[] = [];
    const da = n === 0 ? -0.45 : n === 1 ? 0.35 : -1.2;
    const a = n === 0 ? 0.45 : n === 1 ? 1.25 : -0.35;
    const passi = 6;
    for (let i = 0; i <= passi; i++) {
      const phi = verso + da + ((a - da) * i) / passi;
      const y = 0.46 + (i % 2 ? 0.035 : -0.028) * (0.7 + Math.random() * 0.6) + n * 0.03;
      const dy = (y - 0.38) / 0.39;
      const r = 0.3 * Math.sqrt(Math.max(0, 1 - dy * dy)) * 1.03;
      punti.push(new THREE.Vector3(Math.sin(phi) * r, y, Math.cos(phi) * r));
    }
    if (n === 2) punti.push(new THREE.Vector3(punti[3].x * 0.98, 0.62, punti[3].z * 0.98));
    const g = new THREE.Group();
    for (let i = 1; i < punti.length; i++) {
      const p1 = n === 2 && i === punti.length - 1 ? punti[3] : punti[i - 1], p2 = punti[i];
      const len = p1.distanceTo(p2);
      const seg = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.014, len), m);
      seg.position.copy(p1).add(p2).multiplyScalar(0.5);
      seg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), p2.clone().sub(p1).normalize());
      g.add(seg);
    }
    u.add(g);
  }

  // ---------- la pesca: Giada manda un animale in fondo al pontile ----------

  /** L'animale va a pescare: si mette in fondo al pontile e la telecamera lo guarda da dietro le spalle. */
  iniziaPesca(id: string): Pescata | null {
    const lago = this.strutture.get('laghetto');
    const ab = this.abitanti.get(id);
    if (!lago || !ab || this.trattenuti.has(id)) return null;
    if (this.pescata) this.finePesca();
    if (ab.attivita) this.fineAttivita(ab);
    if (ab.amico) { const b = this.abitanti.get(ab.amico); if (b) b.amico = null; ab.amico = null; }
    if (ab.canna) { ab.canna.parent?.remove(ab.canna); ab.canna = null; }
    if (ab.mezzo) { ab.mezzo.parent?.remove(ab.mezzo); ab.mezzo = null; }
    for (const z of ab.z) z.parent?.remove(z);
    ab.z = [];
    if (ab.balloon) ab.balloon.visible = false;
    ab.pausa = 999;
    ab.salto = 0;
    const da = ab.m.gruppo.position.clone();
    for (let i = 0; i < 6; i++) this.stellina(da.clone().add(new THREE.Vector3((Math.random() - 0.5) * 1.2, 0.3 + Math.random(), (Math.random() - 0.5) * 1.2)));
    const p = new Pescata(this.scene, ab.m, lago, id);
    this.pescata = p;
    this.ostacoliTra = 0;
    for (let i = 0; i < 6; i++) this.stellina(p.piedi.clone().add(new THREE.Vector3((Math.random() - 0.5) * 1.2, 0.3 + Math.random(), (Math.random() - 0.5) * 1.2)));
    const sc = ab.m.gruppo.scale.x;
    // da dietro, un po' di lato: si vedono l'animale, la canna e il galleggiante sull'acqua
    this.cine = { segui: () => p.fuoco(), dist: 4.2 + sc * 0.6, alt: 2.5 + sc * 0.3, guardaY: 0.2, angolo: p.verso + Math.PI + 0.7, oggetto: ab.m.gruppo };
    return p;
  }

  /** Il pesce è preso: la telecamera gira davanti all'animale che lo fa vedere. */
  inquadraPescato() {
    const p = this.pescata;
    if (!p || !this.cine) return;
    const sc = p.m.gruppo.scale.x;
    // (dallo stesso lato di prima, così la telecamera gira intorno e non gli passa attraverso)
    this.cine = { ...this.cine, segui: () => p.piedi.clone().setY(0), dist: 3.2 + sc * 0.6, alt: 1.2 + sc * 0.4, guardaY: 0.7 * sc + 0.3, angolo: p.verso - 1.15 };
  }

  /** Torna alla vista da dietro (per un altro lancio). */
  inquadraLancio() {
    const p = this.pescata;
    if (!p || !this.cine) return;
    const sc = p.m.gruppo.scale.x;
    this.cine = { ...this.cine, segui: () => p.fuoco(), dist: 4.2 + sc * 0.6, alt: 2.5 + sc * 0.3, guardaY: 0.2, angolo: p.verso + Math.PI + 0.7 };
  }

  /** Basta pescare: l'animale scende dal pontile e la telecamera torna quella di sempre. */
  finePesca() {
    const p = this.pescata;
    if (!p) return;
    p.distruggi();
    this.pescata = null;
    const ab = this.abitanti.get(p.id);
    if (ab) {
      ab.pausa = 1.5;
      ab.meta.copy(ab.m.gruppo.position);
      ab.salto = 0.5;
    }
    this.fineCinema();
  }

  /** Vento, luce nelle foglie e nell'acqua, raggi di sole, lucine e nebbiolina, alone e miniatura. */
  private effetti(t: number, vento: number, cin: unknown) {
    const { giorno, tramonto, coperto, ora } = this.luce;
    const sereno = 1 - coperto;
    EFFETTI.tempo = t;
    U.uT.value = t;
    EFFETTI.vento = 1 + vento * 1.6;
    EFFETTI.luceFoglie = GRAFICA.piena ? 0.32 * giorno * sereno : 0;
    EFFETTI.luceAcqua = 0.35 + 0.65 * giorno * sereno;
    EFFETTI.soleVista.copy(this.direzioneSole).transformDirection(this.camera.matrixWorldInverse);
    const centro = this.guardaCam;
    if (GRAFICA.piena) {
      // raggi all'alba e al tramonto, col sole (non da vicino né a piedi: lì sembrerebbero muri di luce)
      const forza = this.aPiedi || cin ? 0 : Math.min(1, tramonto * 1.6) * sereno * (giorno > 0.05 ? 1 : 0);
      this.raggi.passo(forza, centro, this.direzioneSole, this.camera, this.sole.color);
      const oggi = new Date();
      const sera = THREE.MathUtils.smoothstep(ora, 19, 20.5) * (1 - THREE.MathUtils.smoothstep(ora, 23.5, 24));
      const alba = THREE.MathUtils.smoothstep(ora, 5.5, 6.5) * (1 - THREE.MathUtils.smoothstep(ora, 8.5, 10));
      const lucine = seraDiLucine(oggi) && this.meteo === 'sole' ? sera : 0;
      const nebbia = albaConNebbiolina(oggi) && this.meteo !== 'temporale' ? alba : 0;
      this.atmosfera.passo(t, centro, lucine, nebbia);
    }
    if (this.bagliore) this.bagliore.strength = 0.9 * THREE.MathUtils.smoothstep(this.buio, 0.25, 0.7);
    if (this.bagliore) this.bagliore.enabled = this.bagliore.strength > 0.01;
    // effetto miniatura: fondo e primo piano un po' sfocati, come un plastico (non a piedi: lì si guarda lontano)
    const sfoca = this.aPiedi ? 0 : 1.8;
    const [h, v] = this.miniatura;
    if (h && v) {
      const w = this.canvas.clientWidth || 1, a = this.canvas.clientHeight || 1;
      h.enabled = v.enabled = sfoca > 0;
      h.uniforms.h.value = sfoca / w;
      v.uniforms.v.value = sfoca / a;
    }
  }

  /** Ferma (o fa ripartire) il disegno del bosco, ad esempio mentre si guarda dentro una casa. */
  sospendi(si: boolean) {
    cancelAnimationFrame(this.raf);
    if (!si) {
      this.orologio.getDelta();
      this.ciclo();
    }
  }

  distruggi() {
    cancelAnimationFrame(this.raf);
    window.removeEventListener('keydown', this.suTasto);
    window.removeEventListener('keyup', this.suTasto);
    window.removeEventListener('blur', this.lasciaTasti);
    for (const t of this.tagli) t.smonta();
    this.lotti.distruggi();
    this.composer?.dispose();
    this.festa?.distruggi();
    this.addobbi?.distruggi();
    this.resizeObs.disconnect();
    this.renderer.dispose();
    this.renderer.forceContextLoss(); // libera subito il disegno 3D: il telefono ne tiene pochi aperti insieme
  }
}
