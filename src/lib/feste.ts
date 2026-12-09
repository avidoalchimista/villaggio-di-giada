// Le feste dell'anno nel villaggio: per qualche giorno spuntano gli addobbi (e poi spariscono),
// e il giorno giusto gli animali fanno gli auguri a Giada, a volte con un regalo.
// Natale dura di più: dal 1° dicembre alla Befana (6 gennaio), con l'albero da fare insieme agli animali,
// che chiedono consiglio a Giada. Il compleanno di Giada (24 luglio) ha la sua festa a parte: vedi festa.ts.
import { aggiungiGiorni, giorniTra } from './date';
import { accorda } from './gioco';
import type { Animale, Evento, StatoGioco } from './tipi';

export type IdFesta =
  | 'natale' | 'capodanno' | 'befana' | 'carnevale' | 'sanvalentino' | 'donna'
  | 'pasqua' | 'repubblica' | 'ferragosto' | 'halloween' | 'sanmartino';

export interface DefFesta {
  id: IdFesta;
  nome: string;
  icona: string;
  /** Il villaggio è addobbato quel giorno? */
  addobbi: (data: string) => boolean;
  /** Quel giorno gli animali fanno gli auguri (la prima volta che Giada entra). */
  auguri: (data: string) => boolean;
  /** Di che anno è la festa (Natale e Capodanno passano a cavallo dell'anno). */
  anno: (data: string) => number;
  /** Castagne regalate con gli auguri (0 = niente regalo). */
  regalo: number;
}

const md = (data: string) => data.slice(5);
const annoDi = (data: string) => Number(data.slice(0, 4));
const fra = (data: string, da: string, a: string) => md(data) >= da && md(data) <= a;

/** La domenica di Pasqua di un anno (calcolo gregoriano di Meeus). */
export function pasqua(anno: number): string {
  const a = anno % 19, b = Math.floor(anno / 100), c = anno % 100;
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mese = Math.floor((h + l - 7 * m + 114) / 31), giorno = ((h + l - 7 * m + 114) % 31) + 1;
  return `${anno}-${String(mese).padStart(2, '0')}-${String(giorno).padStart(2, '0')}`;
}
/** Quanti giorni mancano a Pasqua (negativo dopo). */
const daPasqua = (data: string) => giorniTra(pasqua(annoDi(data)), data);

/** Il Natale di quell'anno: a gennaio è ancora quello di dicembre prima. */
export function annoDiNatale(data: string): number {
  return md(data) <= '01-31' ? annoDi(data) - 1 : annoDi(data);
}

export const FESTE: DefFesta[] = [
  {
    id: 'natale', nome: 'Natale', icona: '🎄', regalo: 25,
    addobbi: (d) => md(d) >= '12-01' || md(d) <= '01-06',
    auguri: (d) => fra(d, '12-24', '12-26'),
    anno: annoDiNatale,
  },
  {
    id: 'capodanno', nome: 'Capodanno', icona: '🎆', regalo: 12,
    addobbi: (d) => md(d) === '12-31' || md(d) === '01-01',
    auguri: (d) => md(d) === '12-31' || md(d) === '01-01',
    anno: (d) => (md(d) === '12-31' ? annoDi(d) + 1 : annoDi(d)),
  },
  {
    id: 'befana', nome: 'Befana', icona: '🧦', regalo: 15,
    addobbi: (d) => md(d) === '01-05' || md(d) === '01-06',
    auguri: (d) => md(d) === '01-06',
    anno: annoDi,
  },
  {
    // dal giovedì grasso al martedì grasso
    id: 'carnevale', nome: 'Carnevale', icona: '🎭', regalo: 8,
    addobbi: (d) => daPasqua(d) >= -52 && daPasqua(d) <= -47,
    auguri: (d) => daPasqua(d) >= -52 && daPasqua(d) <= -47,
    anno: annoDi,
  },
  {
    id: 'sanvalentino', nome: 'San Valentino', icona: '💝', regalo: 0,
    addobbi: (d) => fra(d, '02-12', '02-14'),
    auguri: (d) => md(d) === '02-14',
    anno: annoDi,
  },
  {
    id: 'donna', nome: 'Festa della donna', icona: '🌼', regalo: 0,
    addobbi: (d) => md(d) === '03-08',
    auguri: (d) => md(d) === '03-08',
    anno: annoDi,
  },
  {
    // dal giovedì santo a Pasquetta
    id: 'pasqua', nome: 'Pasqua', icona: '🐣', regalo: 15,
    addobbi: (d) => daPasqua(d) >= -3 && daPasqua(d) <= 1,
    auguri: (d) => daPasqua(d) >= 0 && daPasqua(d) <= 1,
    anno: annoDi,
  },
  {
    id: 'repubblica', nome: 'Festa della Repubblica', icona: '🇮🇹', regalo: 0,
    addobbi: (d) => fra(d, '06-01', '06-02'),
    auguri: (d) => md(d) === '06-02',
    anno: annoDi,
  },
  {
    id: 'ferragosto', nome: 'Ferragosto', icona: '🏮', regalo: 0,
    addobbi: (d) => fra(d, '08-14', '08-16'),
    auguri: (d) => md(d) === '08-15',
    anno: annoDi,
  },
  {
    // le zucche spuntano una settimana prima; il 1° novembre è ancora festa
    id: 'halloween', nome: 'Halloween', icona: '🎃', regalo: 10,
    addobbi: (d) => fra(d, '10-25', '11-01'),
    auguri: (d) => fra(d, '10-31', '11-01'),
    anno: annoDi,
  },
  {
    // la castagnata: le castagne sono la moneta del villaggio!
    id: 'sanmartino', nome: 'San Martino', icona: '🌰', regalo: 11,
    addobbi: (d) => fra(d, '11-10', '11-11'),
    auguri: (d) => md(d) === '11-11',
    anno: annoDi,
  },
];
const PER_ID = new Map(FESTE.map((f) => [f.id, f]));
export const festa = (id: IdFesta): DefFesta => PER_ID.get(id)!;

/** Le feste con gli addobbi in quel giorno (a Capodanno anche Natale, alla Befana anche Natale). */
export function festeDelGiorno(data: string): IdFesta[] {
  return FESTE.filter((f) => f.addobbi(data)).map((f) => f.id);
}

// ---------- auguri e regali: una volta per festa ----------

function feste(s: StatoGioco) {
  return (s.feste ??= { auguri: [] });
}
const chiave = (f: DefFesta, data: string) => `${f.id}-${f.anno(data)}`;

/** Gli auguri di quella festa sono già stati fatti quest'anno? */
export function auguriFatti(s: StatoGioco, id: IdFesta, data: string): boolean {
  return (s.feste?.auguri ?? []).includes(chiave(festa(id), data));
}

/** La festa di cui fare gli auguri oggi (se ce n'è una e non sono già stati fatti). Capodanno prima di Natale. */
export function auguriDaFare(s: StatoGioco, data: string): IdFesta | null {
  const ordine: IdFesta[] = ['capodanno', 'befana', ...FESTE.map((f) => f.id).filter((id) => id !== 'capodanno' && id !== 'befana')];
  return ordine.find((id) => festa(id).auguri(data) && !auguriFatti(s, id, data)) ?? null;
}

/**
 * Gli auguri sono stati fatti: castagne in regalo (se la festa ne ha) e un ricordo per tutti.
 * Restituisce l'evento da mettere nel diario del villaggio.
 */
export function segnaAuguri(s: StatoGioco, id: IdFesta, data: string): Evento {
  const f = festa(id);
  const st = feste(s);
  const k = chiave(f, data);
  if (!st.auguri.includes(k)) {
    st.auguri.push(k);
    s.ghiande += f.regalo;
    for (const a of s.animali) {
      if (a.fase === 'uovo') continue;
      a.ricordi.push({ data, frase: RICORDO[id] });
      a.umore = Math.min(100, a.umore + 10);
    }
  }
  const e: Evento = { data, tipo: 'festa', testo: `${f.icona} ${f.nome} nel villaggio${f.regalo ? `: ${f.regalo} castagne in regalo` : ''}` };
  s.eventi.push(e);
  return e;
}

const RICORDO: Record<IdFesta, string> = {
  natale: 'Abbiamo passato il Natale insieme a Giada.',
  capodanno: 'Abbiamo festeggiato l\'anno nuovo con Giada, con i fuochi d\'artificio.',
  befana: 'È passata la Befana e ha lasciato le calze piene.',
  carnevale: 'A Carnevale ci siamo mascherati e abbiamo tirato i coriandoli.',
  sanvalentino: 'A San Valentino abbiamo riempito il villaggio di cuori per Giada.',
  donna: 'L\'8 marzo abbiamo regalato la mimosa a Giada.',
  pasqua: 'A Pasqua abbiamo nascosto le uova colorate nel prato.',
  repubblica: 'Il 2 giugno il villaggio era pieno di bandierine verdi, bianche e rosse.',
  ferragosto: 'A Ferragosto abbiamo acceso le lanterne di carta.',
  halloween: 'A Halloween abbiamo intagliato le zucche e fatto dolcetto o scherzetto.',
  sanmartino: 'A San Martino abbiamo fatto la castagnata tutti insieme.',
};

// ---------- cosa dicono ----------

export interface TestiFesta {
  titolo: string;
  corvo: string;
  animali: string[];
  cuccioli: string[];
  /** Cosa dice il corvo del regalo (o per salutare, se non c'è regalo). */
  fine: string;
}

export const TESTI: Record<IdFesta, TestiFesta> = {
  natale: {
    titolo: '🎄 Buon Natale, Giada!',
    corvo: 'Cra! Buon Natale, Giada! Il villaggio è tutto addobbato e c\'è un profumo di biscotti che arriva fino al nido.',
    animali: [
      'Buon Natale, Giada! Ho messo una candela alla finestra, così la mia casa ti saluta anche di notte.',
      'Buon Natale! Ho appeso una ghirlanda alla porta. Era storta, ma l\'ho raddrizzata tre volte.',
      'Buon Natale, Giada! Stanotte ho guardato il cielo: c\'era una stella più luminosa delle altre. Secondo me era per te.',
      'Buon Natale! Ho fatto i biscotti a forma di stella. Uno l\'ho già assaggiato… per controllare.',
      'Buon Natale, Giada. Il regalo più bello è che sei passata a trovarci oggi.',
      'Buon Natale! Ti abbiamo cantato una canzone sotto la finestra, ma eri via. Te la ricanteremo!',
    ],
    cuccioli: ['Buon Natale! Buon Natale! Buon Nataaale!', 'Buon Natale, Giada! Ho fatto un pupazzo di neve. È piccolo come me!', 'Auguri! Posso scuotere i pacchetti sotto l\'albero? Uno solo!'],
    fine: 'Sotto l\'albero c\'è un pacchetto con il tuo nome: dentro ci sono 25 castagne! Buon Natale, cra!',
  },
  capodanno: {
    titolo: '🎆 Buon anno, Giada!',
    corvo: 'Cra cra! Buon anno, Giada! Un anno nuovo, tutto da scrivere, una pagina alla volta.',
    animali: [
      'Buon anno! Quest\'anno voglio imparare una cosa nuova. E tu?',
      'Buon anno, Giada! Ho preparato un elenco di desideri. Il primo è: che tu stia bene.',
      'Buon anno! Stanotte ci sono i fuochi d\'artificio: guarda il cielo quando fa buio!',
      'Auguri, Giada! L\'anno scorso è stato bello perché c\'eri tu. Quest\'anno sarà ancora meglio.',
      'Buon anno! Ho deciso: quest\'anno mi alzo presto. Beh… proviamo.',
    ],
    cuccioli: ['Buon anno! Quanto dura un anno? Tantissimo?', 'Auguri! Ho fatto il conto alla rovescia: tre, due, uno… BUON ANNO!'],
    fine: 'Il villaggio ti regala 12 castagne, una per ogni mese dell\'anno nuovo. E stasera, fuochi d\'artificio!',
  },
  befana: {
    titolo: '🧦 È arrivata la Befana!',
    corvo: 'Cra! Stanotte è passata la Befana con la sua scopa: l\'ho vista volare sopra il bosco! Ha lasciato le calze appese all\'albero.',
    animali: [
      'Nella mia calza c\'erano un mandarino e tre noci! E nella tua?',
      'La Befana è passata davvero! Ho sentito la scopa che faceva frush frush sul tetto.',
      'Io ho trovato un pezzo di carbone… ma è di zucchero! Allora sono stat{o} buon{o}, no?',
      'La Befana tutte le feste si porta via. Domani si tolgono gli addobbi… un po\' mi dispiace.',
    ],
    cuccioli: ['C\'erano le caramelle nella mia calza! Le caramelle!', 'La Befana vien di notte, con le scarpe tutte rotte! Hihi!'],
    fine: 'Nella calza col tuo nome ci sono 15 castagne! Da domani gli addobbi di Natale tornano in soffitta, fino a dicembre.',
  },
  carnevale: {
    titolo: '🎭 Buon Carnevale!',
    corvo: 'Cra! A Carnevale ogni scherzo vale! Gli animali si sono messi le maschere: li riconosci?',
    animali: [
      'Indovina chi sono? No, non sono io! Sono… una maschera misteriosa!',
      'Ho tirato i coriandoli a tutti. Adesso ne ho uno nell\'orecchio.',
      'Buon Carnevale, Giada! Ti ho tenuto da parte le chiacchiere più croccanti.',
      'Ho fatto una stella filante lunghissima: va da casa mia fino al nido!',
    ],
    cuccioli: ['Bu! Ti ho spaventata? Sono mascherat{o}!', 'Coriandoli! Coriandoli dappertutto!'],
    fine: 'Ti abbiamo nascosto 8 castagne tra i coriandoli. Buon Carnevale!',
  },
  sanvalentino: {
    titolo: '💝 San Valentino',
    corvo: 'Cra… Oggi è San Valentino, la festa di chi si vuole bene. E noi qui ti vogliamo bene tutti, Giada.',
    animali: [
      'Ti ho fatto un cuore di carta. È un po\' storto, ma è pieno di bene.',
      'Oggi è la festa del volersi bene. Allora è anche la tua, perché ti vogliamo bene in tanti.',
      'Ho appeso i cuori tra le case. Così il villaggio ti abbraccia tutto insieme.',
      'Buon San Valentino, Giada! Lo sai che sei speciale, vero?',
    ],
    cuccioli: ['Ti voglio bene! Tanto così! No, di più!', 'Ho disegnato un cuore per te. Sembra una patata, ma è un cuore.'],
    fine: 'Il villaggio è pieno di cuori, per te. Cra!',
  },
  donna: {
    titolo: '🌼 Festa della donna',
    corvo: 'Cra! Oggi è l\'8 marzo, la festa delle donne. Gli animali sono andati a raccogliere la mimosa per te.',
    animali: [
      'Ecco un rametto di mimosa per te, Giada. Profuma di primavera.',
      'Auguri, Giada! La mimosa è piccola ma fortissima, come te.',
      'Ho messo la mimosa davanti a tutte le case. Il villaggio oggi è giallo!',
    ],
    cuccioli: ['Ho preso un fiorellino giallo per te! Uno solo, ma il più bello.'],
    fine: 'Auguri, Giada! Cra!',
  },
  pasqua: {
    titolo: '🐣 Buona Pasqua!',
    corvo: 'Cra! Buona Pasqua, Giada! Gli animali hanno nascosto le uova colorate in tutto il prato.',
    animali: [
      'Buona Pasqua! Ho dipinto un uovo a righe. Le righe sono un po\' storte, ma i colori sono belli.',
      'Buona Pasqua, Giada! Ho fatto la colomba. Non vola, però è buonissima.',
      'Hai visto l\'uovo grande di cioccolato in mezzo al villaggio? Dentro c\'è una sorpresa!',
      'Buona Pasqua! È arrivata la primavera: anche gli alberi si sono messi il vestito nuovo.',
    ],
    cuccioli: ['Ho trovato un uovo blu! E uno giallo! E… questo è un sasso.', 'Buona Pasqua! Posso rompere io l\'uovo di cioccolato?'],
    fine: 'Nell\'uovo di cioccolato c\'era la sorpresa: 15 castagne per te! Buona Pasqua!',
  },
  repubblica: {
    titolo: '🇮🇹 Festa della Repubblica',
    corvo: 'Cra! Oggi è il 2 giugno, la Festa della Repubblica. Il villaggio si è riempito di bandierine verdi, bianche e rosse.',
    animali: [
      'Ho appeso le bandierine: verde come il prato, bianco come le nuvole, rosso come le fragole.',
      'Buona festa, Giada! Oggi si fa un pic-nic tutti insieme.',
      'Lo sapevi? Oggi è il compleanno dell\'Italia. Tanti auguri, Italia!',
    ],
    cuccioli: ['Ho fatto una bandierina! Ho finito il rosso, allora l\'ho fatta arancione.'],
    fine: 'Buona festa, Giada! Cra!',
  },
  ferragosto: {
    titolo: '🏮 Buon Ferragosto!',
    corvo: 'Cra! Buon Ferragosto, Giada! Fa caldo, si sta all\'ombra e stasera si accendono le lanterne di carta.',
    animali: [
      'Buon Ferragosto! Ho messo i piedi nel laghetto. Che fresco!',
      'Stasera ci sono le lanterne: guarda come brillano quando viene buio.',
      'Buon Ferragosto, Giada! Ho tagliato un\'anguria enorme. Ne vuoi una fetta?',
    ],
    cuccioli: ['Fa caldissimo! Posso fare il bagno nel laghetto?'],
    fine: 'Buon Ferragosto! Stasera guarda le lanterne, cra!',
  },
  halloween: {
    titolo: '🎃 Dolcetto o scherzetto!',
    corvo: 'Cra cra! Dolcetto o scherzetto? È Halloween! Gli animali hanno intagliato le zucche, e la sera si accendono.',
    animali: [
      'Bu! Ti ho fatto paura? No? Allora devo allenarmi.',
      'Ho intagliato una zucca con un sorriso. Non fa paura, fa simpatia.',
      'Dolcetto o scherzetto, Giada? Dolcetto, dai: gli scherzetti mi fanno ridere troppo.',
      'Stasera le zucche si accendono tutte. È il momento più bello della festa.',
    ],
    cuccioli: ['Dolcetto o scherzetto! Dolcetto! Dolcetto!', 'Mi sono vestit{o} da fantasma. Il lenzuolo era della mamma. Shhh!'],
    fine: 'Tieni: un sacchetto di dolcetti con 10 castagne! Cra cra!',
  },
  sanmartino: {
    titolo: '🌰 La castagnata di San Martino',
    corvo: 'Cra! Oggi è San Martino: si fa la castagnata! E sai bene quanto ci piacciono le castagne, qui nel villaggio.',
    animali: [
      'Le caldarroste sono pronte! Attenta, scottano.',
      'A San Martino ogni mosto diventa vino… e ogni castagna diventa una festa!',
      'Ho trovato le castagne più grandi del bosco. Le abbiamo messe tutte sul fuoco.',
    ],
    cuccioli: ['Ahi! Scotta! Ma è buonissima!'],
    fine: 'Il villaggio ti regala 11 castagne, come l\'11 novembre. Buona castagnata!',
  },
};

/** Gli auguri di un animale per quella festa (i cuccioli dicono cose da piccoli). */
export function auguriDiFesta(id: IdFesta, a: Animale, k: number): string {
  const t = TESTI[id];
  const l = a.fase === 'cucciolo' ? t.cuccioli : t.animali;
  return accorda(l[Math.abs(k) % l.length], a);
}

/** Cosa dice un animale toccandolo nei giorni di festa (una volta su due). */
export function fraseDelleFeste(id: IdFesta, a: Animale, k: number): string {
  if (id === 'natale') {
    const l = [
      'Hai visto l\'albero? Ogni sera, quando si accendono le luci, vado a guardarlo.',
      'Che freddo! Ma con gli addobbi il villaggio sembra più caldo.',
      'Mancano pochi giorni a Natale… o sono già passati? Con tutte queste lucine perdo il conto!',
      'Ho scritto una letterina. Non ti dico cosa c\'è scritto, ma c\'entri anche tu.',
      'Quando nevica il villaggio fa silenzio. Mi piace tanto.',
      'L\'albero in piazza l\'hai addobbato tu? È la prima cosa che guardo la mattina.',
    ];
    return accorda(l[Math.abs(k) % l.length], a);
  }
  return auguriDiFesta(id, a, k + 1);
}

// ---------- l'albero di Natale, fatto con i consigli di Giada ----------

export interface SceltaAlbero { id: string; nome: string; icona: string }
export interface DomandaAlbero {
  id: 'puntale' | 'palline' | 'luci' | 'sotto';
  domande: string[];
  /** Come lo chiede il corvo quando nel villaggio non c'è ancora nessuno (Giada addobba da sola, lui l'aiuta). */
  daSola: string;
  scelte: SceltaAlbero[];
}

export const DOMANDE_ALBERO: DomandaAlbero[] = [
  {
    id: 'palline',
    domande: [
      'Giada, aiutaci tu! Di che colore mettiamo le palline?',
      'Abbiamo una scatola piena di palline… ma di che colore le vuoi?',
    ],
    daSola: 'Ho aperto lo scatolone degli addobbi: è pieno di palline! Di che colore le mettiamo?',
    scelte: [
      { id: 'rosso', nome: 'Rosse e oro', icona: '🔴' },
      { id: 'blu', nome: 'Blu e argento', icona: '🔵' },
      { id: 'tutti', nome: 'Di tutti i colori', icona: '🌈' },
    ],
  },
  {
    id: 'luci',
    domande: [
      'E le lucine? Io non so decidermi!',
      'Adesso le luci! Che luci mettiamo?',
    ],
    daSola: 'Io tengo il filo col becco e tu lo giri intorno ai rami. Che luci scegli?',
    scelte: [
      { id: 'calde', nome: 'Gialle e calde', icona: '✨' },
      { id: 'colorate', nome: 'Colorate', icona: '🎨' },
      { id: 'lampeggianti', nome: 'Che lampeggiano', icona: '💫' },
    ],
  },
  {
    id: 'puntale',
    domande: [
      'Manca la cosa più importante: cosa mettiamo in cima?',
      'In cima all\'albero ci arrivo solo io, salendo sulla scala. Cosa ci metto?',
    ],
    daSola: 'In cima ci volo io, tranquilla. Cosa ci porto?',
    scelte: [
      { id: 'stella', nome: 'Una stella', icona: '⭐' },
      { id: 'cometa', nome: 'La cometa', icona: '☄️' },
      { id: 'fiocco', nome: 'Un fiocco di neve', icona: '❄️' },
    ],
  },
  {
    id: 'sotto',
    domande: [
      'Ultima cosa: cosa mettiamo sotto l\'albero?',
      'E sotto l\'albero? Non può restare vuoto!',
    ],
    daSola: 'Ultima cosa: sotto l\'albero cosa mettiamo, per quando arriveranno gli animali?',
    scelte: [
      { id: 'regali', nome: 'I pacchetti dei regali', icona: '🎁' },
      { id: 'trenino', nome: 'Un trenino', icona: '🚂' },
      { id: 'pupazzo', nome: 'Un pupazzo di neve', icona: '⛄' },
    ],
  },
];

/** Cosa risponde chi ha chiesto, a modo suo. */
const RISPOSTE: Record<string, string[]> = {
  sognatore: ['Oh… sarà bellissimo. Lo stavo già sognando così.', 'Sì! Così sembra un albero delle fiabe.'],
  allegro: ['Evviva! Lo sapevo che avevi buon gusto!', 'Sììì! Corro a prenderle!'],
  ordinato: ['Ottima scelta. Le metto tutte alla stessa distanza, promesso.', 'Perfetto. Lo scrivo nella mia lista.'],
  dormiglione: ['Bello… lo faccio subito. Cioè, dopo un pisolino.', 'Va bene… ci penso io. Sbadiglio e arrivo.'],
  sportivo: ['Ricevuto! Salgo in un attimo, hop!', 'Grande! Lo faccio di corsa!'],
  brontolone: ['Uff… va bene. Però è una bella idea, lo ammetto.', 'Hmpf. Avrei scelto lo stesso. Non dirlo a nessuno.'],
  curioso: ['Ooh! E perché proprio questo? Non importa, mi piace!', 'Interessante! Chissà come verrà!'],
  premuroso: ['Che bella idea, Giada. Lo facciamo con cura, per te.', 'Sì, così ogni sera ti ricorda di noi.'],
};
/** Cosa dice il corvo a ogni scelta, quando Giada addobba da sola. */
export const RISPOSTE_CORVO = [
  'Cra! Bellissime. Le appendo una per ramo, con il becco.',
  'Ecco fatto! Si vede già da lontano, anche dal nido.',
  'Ci sono! Che vista da quassù, Giada!',
  'Perfetto. Quando arriveranno gli animali, la prima cosa che vedranno sarà questo albero.',
];

export function rispostaAlbero(a: Animale, k: number): string {
  const l = a.fase === 'cucciolo' ? ['Sìì! Posso aiutare anch\'io?', 'Bello bello bello!'] : (RISPOSTE[a.carattere ?? ''] ?? RISPOSTE.allegro);
  return accorda(l[Math.abs(k) % l.length], a);
}

export type Albero = NonNullable<NonNullable<StatoGioco['feste']>['albero']>;

/** Che albero c'è quest'anno (null se non è ancora stato fatto, o se non è periodo di Natale). */
export function alberoDiQuestAnno(s: StatoGioco, data: string): Albero | null {
  const a = s.feste?.albero;
  return a && a.anno === annoDiNatale(data) && festa('natale').addobbi(data) ? a : null;
}

/** L'albero si può fare: è dicembre (o fino alla Befana) e quest'anno non è ancora fatto. */
export function alberoDaFare(s: StatoGioco, data: string): boolean {
  return festa('natale').addobbi(data) && !alberoDiQuestAnno(s, data);
}

/** Nel villaggio non è ancora nato nessuno: l'albero lo fa Giada, con il corvo. */
export function villaggioVuoto(s: StatoGioco): boolean {
  return !s.animali.some((a) => a.fase !== 'uovo');
}

/** Castagne di grazie per aver aiutato a fare l'albero. */
export const CASTAGNE_ALBERO = 10;

/** L'albero è fatto: si salva com'è, e chi c'era se lo ricorda. */
export function alberoFatto(s: StatoGioco, data: string, scelte: Record<DomandaAlbero['id'], string>): Evento {
  const nuovo = !alberoDiQuestAnno(s, data);
  feste(s).albero = { anno: annoDiNatale(data), data, ...scelte };
  if (nuovo) {
    s.ghiande += CASTAGNE_ALBERO;
    for (const a of s.animali) if (a.fase !== 'uovo') a.ricordi.push({ data, frase: 'Abbiamo fatto l\'albero di Natale con i consigli di Giada.' });
    // chi è ancora nell'uovo, quando nasce, troverà l'albero che ha fatto Giada
    for (const a of s.animali) if (a.fase === 'uovo') a.ricordi.push({ data, frase: accorda('Quando sono nat{o} c\'era già l\'albero di Natale che aveva fatto Giada.', a) });
  }
  const e: Evento = { data, tipo: 'festa', testo: `🎄 L'albero di Natale è fatto${nuovo ? `: ${CASTAGNE_ALBERO} castagne di grazie` : ''}` };
  s.eventi.push(e);
  return e;
}

/** Il giorno dopo l'ultimo giorno di una festa (per i test e per dire «fino a…»). */
export function fineDi(id: IdFesta, data: string): string {
  let d = data;
  for (let i = 0; i < 60 && festa(id).addobbi(d); i++) d = aggiungiGiorni(d, 1);
  return d;
}
