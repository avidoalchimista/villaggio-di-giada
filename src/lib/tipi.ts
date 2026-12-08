// Modello dati del Villaggio di Giada (vedi specifica, sezione 6).
import type { Acquario } from './acquario';
import type { Arredo } from './arredo';
import type { Castoro } from './castoro';
import type { Escursione } from './escursioni';
import type { Funghi } from './funghi';
import type { Museo } from './museo';
import type { Botteghe } from './minigiochi';

export const VIRTU = ['coraggio', 'umanita', 'saggezza', 'giustizia', 'temperanza', 'trascendenza'] as const;
export type Virtu = (typeof VIRTU)[number];

export const EMOZIONI = ['gioia', 'fiducia', 'paura', 'sorpresa', 'tristezza', 'disgusto', 'rabbia', 'attesa'] as const;
export type Emozione = (typeof EMOZIONI)[number];

// 24 punti di forza VIA, raggruppati per virtù
export const FORZE_PER_VIRTU = {
  coraggio: ['coraggio', 'perseveranza', 'onesta', 'vitalita'],
  umanita: ['amore', 'gentilezza', 'intelligenza_sociale'],
  saggezza: ['creativita', 'curiosita', 'apertura_mentale', 'amore_apprendimento', 'prospettiva'],
  giustizia: ['lavoro_squadra', 'equita', 'leadership'],
  temperanza: ['perdono', 'umilta', 'prudenza', 'autocontrollo'],
  trascendenza: ['bellezza', 'gratitudine', 'speranza', 'umorismo', 'spiritualita'],
} as const;
export type Forza = (typeof FORZE_PER_VIRTU)[Virtu][number];
export const FORZE: Forza[] = Object.values(FORZE_PER_VIRTU).flat() as Forza[];

export function virtuDi(f: Forza): Virtu {
  for (const v of VIRTU) if ((FORZE_PER_VIRTU[v] as readonly string[]).includes(f)) return v;
  throw new Error('forza sconosciuta: ' + f);
}

export const SPECIE = [
  'volpe', 'daino', 'tasso', 'riccio', 'scoiattolo', 'lepre',
  // la fattoria e gli uccelli (2026-11-23)
  'cavallo', 'asino', 'mucca', 'maiale', 'uccellino', 'papera',
] as const;
export type Specie = (typeof SPECIE)[number];

export const FASI = ['uovo', 'cucciolo', 'giovane', 'adulto', 'maestro'] as const;
export type Fase = (typeof FASI)[number];

export type Punteggi<K extends string> = Partial<Record<K, number>>;

export interface Analisi {
  forze: Punteggi<Forza>;
  emozioni: Punteggi<Emozione>;
  segnaliSeri: boolean;
}

export interface VoceDiario {
  id: string;
  data: string; // AAAA-MM-GG
  creata: number; // timestamp
  testo: string; // testo originale, mai modificato
  forze: Punteggi<Forza>; // confermati da Giada
  emozioni: Punteggi<Emozione>;
  giornataDifficile: boolean;
  riassunto: string;
}

export interface Ricordo {
  data: string;
  frase: string;
}

export interface Animale {
  id: string;
  nome: string;
  specie: Specie;
  sesso: 'f' | 'm';
  fase: Fase;
  xp: number;
  nutrimento: Record<Virtu, number>;
  umore: number; // 0..100
  addormentato: boolean;
  mestiere: string | null;
  vociPerSchiudersi: number; // solo per le uova
  nato: string; // data in cui è comparso l'uovo
  ricordi: Ricordo[];
  genitori: string[];
  abilita: string[]; // cose che ha imparato (pescare, cantare...)
  aspetto: Aspetto; // com'è fatto: unico nel villaggio
  studio: { id: string; inizio: string; fine: string } | null; // cosa sta imparando ora
  emozione?: Emozione; // l'emozione della pagina che l'ha fatto nascere: si vede nella sua casa
  pagina?: string; // id della pagina di diario che l'ha fatto nascere (quella della schiusa)
  vestiti?: string[]; // capi che si è fatto da solo crescendo (vedi vestiti.ts)
  carattere?: string; // sognatore, allegro, ordinato... (vedi carattere.ts): diverso per ognuno
  livelloCasa?: number; // 1..4: quanto Giada ha migliorato la sua casa-bottega (vedi migliorie.ts)
  cassa?: number; // castagne che la sua bottega ha messo da parte per Giada
  ampliamenti?: string[]; // pezzi che si è costruito da solo, col tempo (patio, stendino... vedi ampliamenti.ts)
  giorniCantiere?: number; // giorni di villaggio sveglio dall'ultimo pezzo costruito
}

export interface Aspetto {
  manto: number; // quale mantello della specie (0-3): diverso da quello degli altri della stessa specie
  tratto: string; // segno particolare: mai uguale a quello di un altro abitante
  forma: number; // -1 rotondetto … 1 slanciato
  occhi: number; // 0 piccoli … 1 grandissimi
  orecchie: number; // 0 piccole … 1 grandi
  taglia: number; // fattore di grandezza
  lato: number; // -1 o 1: da che parte sta il segno particolare
}

export interface Richiesta {
  animale: string;
  tipo: 'racconta' | 'costruisci' | 'nome' | 'insegna' | 'trova';
  virtu?: Virtu;
  costruzione?: string;
  data: string;
  scade: string;
}

export type StatoEdificio = 'attivo' | 'lento' | 'fermo';

export interface Edificio {
  tipo: string;
  gestore: string; // id animale
  stato: StatoEdificio;
  virtu: Virtu;
  costruito: string;
}

export interface Evento {
  data: string;
  tipo: 'uovo' | 'schiusa' | 'crescita' | 'mestiere' | 'edificio' | 'edificio_stato' | 'sonno' | 'risveglio' | 'storia' | 'ghiande' | 'costruzione' | 'richiesta' | 'abilita' | 'castagne' | 'compleanno' | 'castoro' | 'sentiero' | 'casa' | 'festa';
  testo: string;
  luogo?: string; // per 'sentiero': il posto lontano scoperto (vedi biomi.ts)
  animale?: string; // di chi parla (per inquadrarlo)
}

export interface StatoGioco {
  versioneSchema: number;
  inizio: string;
  ultimoAccesso: string; // ultima data simulata
  nomeVillaggio: string;
  profilo: Record<Forza, number>; // punti dal questionario
  totaleVirtu: Record<Virtu, number>; // nutrimento cumulato
  ultimoNutrimento: Record<Virtu, string | null>; // data dell'ultima voce che ha nutrito la virtù
  animali: Animale[];
  edifici: Edificio[];
  eventi: Evento[];
  capitoli: string[]; // id dei capitoli di storia sbloccati
  numeroVoci: number;
  ghiande: number; // la "moneta" del villaggio: si guadagna scrivendo, si spende per costruire
  costruzioni: { id: string; data: string }[];
  castagneMature: number; // castagne cadute sotto il castagno, da raccogliere toccandole
  richiesta: Richiesta | null; // al massimo una richiesta alla volta
  ultimaVoce: string | null; // data dell'ultima pagina di diario
  seme: number; // per la casualità deterministica
  contatore: number; // per gli id
  ultimoBackupRicordato: string | null;
  arredo?: Arredo; // come Giada ha sistemato il villaggio (vedi arredo.ts)
  sorprese: Evento[]; // eventi importanti non ancora mostrati in primo piano
  feste?: { auguri: string[]; albero?: { anno: number; data: string; palline: string; luci: string; puntale: string; sotto: string } }; // le feste dell'anno: auguri già fatti e l'albero di Natale (vedi feste.ts)
  compleanni?: string[]; // giorni in cui il villaggio ha festeggiato il compleanno di Giada (vedi festa.ts)
  pesca?: Pescato; // i pesci presi da Giada al laghetto (vedi pesca.ts)
  castoro?: Castoro; // il castoro che rosicchia gli alberi del bosco (vedi castoro.ts)
  acquario?: Acquario; // i pesci nell'acquario (vedi acquario.ts)
  escursioni?: Escursione[]; // le gite nei posti lontani (vedi escursioni.ts)
  compagno?: string; // l'animale del cuore di Giada, quello che parte con lei in escursione
  funghi?: Funghi; // chi è a funghi e il cestino di Giada (vedi funghi.ts)
  museo?: Museo; // le cose trovate in giro e i funghi esposti (vedi museo.ts)
  botteghe?: Botteghe; // i minigiochi delle botteghe: partite, vasi, torte, costellazioni (vedi minigiochi.ts)
}

export interface Pescato {
  presi: Record<string, { n: number; record: number }>; // per ogni pesce: quanti e il più grande (cm)
  giorno: string; // ultimo giorno in cui ha pescato
  oggi: number; // pesci presi quel giorno (le ghiande arrivano solo per i primi)
}

export function zeriVirtu(): Record<Virtu, number> {
  return Object.fromEntries(VIRTU.map((v) => [v, 0])) as Record<Virtu, number>;
}
export function zeriForze(): Record<Forza, number> {
  return Object.fromEntries(FORZE.map((f) => [f, 0])) as Record<Forza, number>;
}
