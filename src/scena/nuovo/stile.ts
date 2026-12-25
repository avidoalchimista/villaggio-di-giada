// L'aspetto nuovo del villaggio (dicembre 2026): luce morbida, prato vero, chiome di foglie, animali tondi col pelo.
// Le meccaniche del gioco restano le stesse. Si spegne con ?nuovo=no (torna tutto com'era).
import { U } from './luce';

export const NUOVO = {
  attivo: (() => { try { return new URLSearchParams(location.search).get('nuovo') !== 'no'; } catch { return false; } })(),
};
/** Che stagione è fuori, per foglie e prato ('' = primavera o estate). */
export const STAGIONE = { valore: '' as '' | 'autunno' | 'inverno' };
export function impostaStagione(s: '' | 'autunno' | 'inverno') {
  STAGIONE.valore = s;
  U.uStagione.value = s === 'autunno' ? 1 : s === 'inverno' ? 2 : 0;
}
/** Come si rinnovano le cose fatte di forme semplici (vedi rinnova.ts); lo chiama contorno() in ps1.ts. */
export const RINNOVO: { fai: (<T extends import('three').Object3D>(g: T) => T) | null } = { fai: null };
