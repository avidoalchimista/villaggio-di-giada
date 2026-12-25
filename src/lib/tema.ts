// Il vestito dell'interfaccia (temi.css): tema, colore dei tasti e carattere dei titoli. Si scelgono in Altro e restano sul telefono.
import { NUOVO } from '../scena/nuovo/stile';
import { scelta } from '../scena/nuovo/scelte';

export const TEMI = [
  { id: 'lanterna', nome: 'Lanterna', colori: ['#47528a', '#fdf3e2', '#f5b445'] },
  { id: 'prato', nome: 'Prato in fiore', colori: ['#bcd3a0', '#fffdf7', '#e8697a'] },
  { id: 'bottega', nome: 'Bottega di legno', colori: ['#a86f42', '#fff5e0', '#e0703f'] },
  { id: 'quaderno', nome: 'Quaderno', colori: ['#6f6257', '#fffcf3', '#d9695a'] },
];
export const TASTI = [
  { id: 'tema', nome: 'Del tema', colore: '', testo: '' },
  { id: 'oro', nome: 'Oro', colore: '#f5b445', testo: '#3a2a4d' },
  { id: 'corallo', nome: 'Corallo', colore: '#e0673f', testo: '#fff' },
  { id: 'rosa', nome: 'Rosa', colore: '#d95c7c', testo: '#fff' },
  { id: 'salvia', nome: 'Salvia', colore: '#4f8f62', testo: '#fff' },
  { id: 'azzurro', nome: 'Azzurro', colore: '#4a80b8', testo: '#fff' },
  { id: 'viola', nome: 'Viola', colore: '#8063b8', testo: '#fff' },
];
export const CARATTERI = [
  { id: 'tema', nome: 'Del tema', famiglia: '', peso: 0 },
  { id: 'baloo', nome: 'Morbido', famiglia: "'Baloo 2 Variable'", peso: 700 },
  { id: 'fredoka', nome: 'Tondo', famiglia: "'Fredoka Variable'", peso: 600 },
  { id: 'grandstander', nome: 'Allegro', famiglia: "'Grandstander Variable'", peso: 800 },
  { id: 'mali', nome: 'A mano', famiglia: "'Mali'", peso: 700 },
];
export interface Vestito { tema: string; tasti: string; carattere: string }
const CHIAVE = 'villaggio-tema', BASE: Vestito = { tema: 'lanterna', tasti: 'tema', carattere: 'tema' };

export function vestito(): Vestito {
  let v = BASE;
  try { v = { ...BASE, ...JSON.parse(localStorage.getItem(CHIAVE) ?? '{}') }; } catch { /* niente memoria: si parte da Lanterna */ }
  return { ...v, tema: scelta('tema') ?? v.tema };
}
function indossa(v: Vestito) {
  const h = document.documentElement, t = TASTI.find((x) => x.id === v.tasti), c = CARATTERI.find((x) => x.id === v.carattere);
  h.dataset.tema = TEMI.some((x) => x.id === v.tema) ? v.tema : BASE.tema;
  const metti = (k: string, valore?: string) => (valore ? h.style.setProperty(k, valore) : h.style.removeProperty(k));
  metti('--brace', t?.colore); metti('--su-brace', t?.testo);
  metti('--font-titoli', c?.famiglia && `'Icone Villaggio', ${c.famiglia}, var(--font)`); metti('--peso-titoli', c?.peso ? String(c.peso) : '');
}
export function cambiaVestito(v: Vestito) {
  try { localStorage.setItem(CHIAVE, JSON.stringify(v)); } catch { /* vale solo per questa volta */ }
  indossa(v);
}
/** All'avvio: solo con l'aspetto nuovo, il gioco di prima resta com'era. */
export function preparaVestito() { if (NUOVO.attivo) indossa(vestito()); }
