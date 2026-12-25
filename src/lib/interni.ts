// Arredare le case da dentro: per ogni casa (e per la tana dei piccoli) Giada può spostare i mobili,
// ridipingere pareti, pavimento e mobili, o scegliere un tema già pronto. Tutto salvato in `stato.arredo.interni`.
import { arredoDi } from './arredo';
import type { StatoGioco } from './tipi';

export type Motivo = 'liscia' | 'pois' | 'righe' | 'fiori' | 'foglie' | 'stelle' | 'onde' | 'quadri' | 'cuori';
export type IdTema = 'bosco' | 'mare' | 'stelle' | 'giardino' | 'baita' | 'dolci' | 'castello';
/** Dove sta un mobile adesso. `r` è di quanto è stato girato; `y` serve solo alle cose appese. */
export interface PostoMobile { x: number; z: number; r: number; y?: number }
/** I due colori di un mobile: il legno (o i mattoni) e la stoffa. */
export interface ColoriMobile { legno?: string; stoffa?: string }
export interface StanzaDipinta {
  parete?: string;
  motivo?: Motivo;
  /** le assicelle in basso */
  perlina?: string;
  pavimento?: string;
  /** true = piastrelle, false = assi, niente = com'era */
  piastrelle?: boolean;
  /** travi e battiscopa */
  legno?: string;
}
export interface InternoArredato extends StanzaDipinta {
  tema?: IdTema;
  mobili?: Record<string, PostoMobile>;
  colori?: Record<string, ColoriMobile>;
}

export interface DefTema extends Required<Omit<StanzaDipinta, 'piastrelle'>> {
  id: IdTema;
  nome: string;
  piastrelle?: boolean;
  mobili: Required<ColoriMobile>;
}
export const TEMI: DefTema[] = [
  { id: 'bosco', nome: 'Bosco', parete: '#b9cf9a', motivo: 'foglie', perlina: '#e8dfc2', pavimento: '#a8794c', legno: '#6f4d33', mobili: { legno: '#9a7048', stoffa: '#7a9a52' } },
  { id: 'mare', nome: 'Mare', parete: '#a9d6e2', motivo: 'onde', perlina: '#fbf7ec', pavimento: '#dcc49a', legno: '#e9e2d2', mobili: { legno: '#e6dcc6', stoffa: '#3f86ab' } },
  { id: 'stelle', nome: 'Cielo stellato', parete: '#46548e', motivo: 'stelle', perlina: '#8b90c4', pavimento: '#7a5f56', legno: '#4a3c52', mobili: { legno: '#75626e', stoffa: '#e6b84e' } },
  { id: 'giardino', nome: 'Giardino fiorito', parete: '#f6d3da', motivo: 'fiori', perlina: '#fdf8ee', pavimento: '#d9b482', legno: '#f1e6d4', mobili: { legno: '#f3eadb', stoffa: '#dd7f98' } },
  { id: 'baita', nome: 'Baita di montagna', parete: '#d9b98a', motivo: 'quadri', perlina: '#b07c4c', pavimento: '#8a5c3a', legno: '#5f3f2a', mobili: { legno: '#8a5a38', stoffa: '#b93f38' } },
  { id: 'dolci', nome: 'Pasticceria', parete: '#fbe3c6', motivo: 'pois', perlina: '#f8c9d0', pavimento: '#f0c4ca', piastrelle: true, legno: '#b98a6a', mobili: { legno: '#fbf2e4', stoffa: '#86c9bd' } },
  { id: 'castello', nome: 'Castello', parete: '#b8a4cf', motivo: 'righe', perlina: '#efe4cf', pavimento: '#8f86a6', piastrelle: true, legno: '#6b4a3a', mobili: { legno: '#7a4a36', stoffa: '#8a3f7a' } },
];
export const tema = (id?: IdTema): DefTema | undefined => TEMI.find((t) => t.id === id);

export const MOTIVI: { id: Motivo; nome: string }[] = [
  { id: 'liscia', nome: 'Liscia' }, { id: 'pois', nome: 'Pois' }, { id: 'righe', nome: 'Righe' }, { id: 'quadri', nome: 'Quadretti' }, { id: 'fiori', nome: 'Fiori' },
  { id: 'foglie', nome: 'Foglie' }, { id: 'cuori', nome: 'Cuori' }, { id: 'stelle', nome: 'Stelle' }, { id: 'onde', nome: 'Onde' },
];
export const COLORI_PARETE = ['#fbf3e0', '#fbe3c6', '#f6e29a', '#f4c39a', '#f0b0a0', '#f6d3da', '#d9c2ea', '#a9bfe8', '#a9d6e2', '#a8d8c4', '#b9cf9a', '#d9b98a', '#c96f5a', '#5a7f6a', '#46548e', '#6b5a7a'];
export const COLORI_LEGNO = ['#c89e6c', '#a8794c', '#8a5a38', '#5f3f2a', '#f3eadb', '#c9c4bc', '#e6b84e', '#dd8a4a', '#c8574a', '#dd8ba0', '#8f78b4', '#5a86b8', '#5fa8a0', '#7a9a52', '#46605a', '#4a4654'];
export const COLORI_STOFFA = ['#fbf3e0', '#e6b84e', '#e58a4a', '#c8483c', '#8a2f3a', '#dd7f98', '#f0b6c4', '#a77bc4', '#6a5aa8', '#3f6aa8', '#7fb0cf', '#86c9bd', '#5a9a6a', '#a9bf62', '#8a6a4a', '#4a4654'];

const VUOTO: InternoArredato = {};
/** Come ha arredato quella casa (`chi` = id dell'animale, oppure 'tana'). */
export function internoDi(s: StatoGioco | null | undefined, chi: string): InternoArredato {
  return s?.arredo?.interni?.[chi] ?? VUOTO;
}
export function salvaInterno(s: StatoGioco, chi: string, d: InternoArredato): void {
  const a = arredoDi(s);
  a.interni ??= {};
  if (Object.values(d).some((v) => v !== undefined && !(typeof v === 'object' && !Object.keys(v).length))) a.interni[chi] = d;
  else delete a.interni[chi];
}

/** Il tema cambia tutti i colori (anche quelli scelti a mano), ma lascia i mobili dove sono. */
export function conTema(d: InternoArredato, id: IdTema | null): InternoArredato {
  return { ...(d.mobili ? { mobili: d.mobili } : {}), ...(id ? { tema: id } : {}) };
}
/** Come si vede la stanza: quello che ha scelto Giada, se no il tema (se no resta com'era). */
export function stanzaDipinta(d: InternoArredato): StanzaDipinta {
  const t = tema(d.tema);
  return {
    parete: d.parete ?? t?.parete, motivo: d.motivo ?? t?.motivo, perlina: d.perlina ?? t?.perlina,
    pavimento: d.pavimento ?? t?.pavimento, piastrelle: d.piastrelle ?? t?.piastrelle, legno: d.legno ?? t?.legno,
  };
}
export function coloriDi(d: InternoArredato, chiave: string): ColoriMobile {
  const t = tema(d.tema)?.mobili, c = d.colori?.[chiave];
  return { legno: c?.legno ?? t?.legno, stoffa: c?.stoffa ?? t?.stoffa };
}
/** Dipinge una parte di un mobile (null = il colore di prima). */
export function conColore(d: InternoArredato, chiave: string, parte: keyof ColoriMobile, colore: string | null): InternoArredato {
  const c: ColoriMobile = { ...d.colori?.[chiave] };
  if (colore) c[parte] = colore; else delete c[parte];
  const colori = { ...d.colori };
  if (Object.keys(c).length) colori[chiave] = c; else delete colori[chiave];
  return { ...d, colori };
}
