// Copia di prova da aprire col telefono (npx vite build --mode anteprima): un villaggio già cresciuto e un
// tastino per cambiare ora, stagione e tempo. Nel gioco vero non c'è.
import { app, avantiConDiario, dataDiOggi, iniziaPartita, vai } from './lib/app.svelte';
import { db, scriviMeta } from './lib/db';
import { scegli, scelta } from './scena/nuovo/scelte';
import { STAGIONE } from './scena/nuovo/stile';
import type { Scena } from './scena/scena';

const GIORNI = 150;

/** Dove la pagina non può salvare (certi riquadri): si tiene tutto a memoria, solo per questa volta. */
function aMemoria() {
  const finta = (chiave: string) => {
    const m = new Map<unknown, Record<string, unknown>>();
    const elenco = () => [...m.values()].sort((a, b) => (String(a.data) < String(b.data) ? 1 : -1));
    return {
      get: async (k: unknown) => m.get(k), put: async (r: Record<string, unknown>) => void m.set(r[chiave], r),
      bulkPut: async (l: Record<string, unknown>[]) => l.forEach((r) => m.set(r[chiave], r)), delete: async (k: unknown) => void m.delete(k), clear: async () => m.clear(),
      toArray: async () => elenco(), orderBy: () => ({ reverse: () => ({ toArray: async () => elenco() }), toArray: async () => elenco().reverse() }),
    };
  };
  Object.assign(db, { stato: finta('id'), voci: finta('id'), meta: finta('k') });
}

/** Prima di aprire il gioco: se non c'è ancora un villaggio, se ne prepara uno di cinque mesi. */
export async function preparaVillaggio() {
  try { await Promise.race([db.open(), new Promise((_, no) => setTimeout(() => no(new Error('niente memoria')), 3000))]); } catch { aMemoria(); }
  if (await db.stato.get('unico')) return;
  await scriviMeta('guidaIcona', true);
  app.offsetGiorni = -GIORNI;
  await iniziaPartita({} as Parameters<typeof iniziaPartita>[0], 'Villaggio di prova');
  await avantiConDiario(GIORNI);
  const s = app.stato!;
  s.ghiande = Math.max(s.ghiande, 400);
  if (!s.costruzioni.some((c) => c.id === 'laghetto')) s.costruzioni.push({ id: 'laghetto', data: dataDiOggi() });
  await db.stato.put({ id: 'unico', dati: JSON.parse(JSON.stringify(s)) });
  app.mentreEriVia = []; app.codaDialoghi = [];
  vai('villaggio');
}

/** Il tastino «Prova» col suo pannello. */
export function tastinoProva() {
  document.documentElement.dataset.tema = scelta('tema') ?? 'prato';
  const stile = document.createElement('style');
  stile.textContent = `
.prova{position:fixed;left:8px;top:42%;z-index:9999;font:600 14px Nunito Variable,system-ui,sans-serif;color:#2b3468}
.prova button{font:inherit;color:inherit;border:0;border-radius:12px;background:#fff;min-height:40px;padding:0 12px}
.prova>button{box-shadow:0 2px 8px #0004;opacity:.9}
.prova div{display:none;margin-top:6px;width:226px;background:#f4f1ea;border-radius:16px;padding:10px 12px 12px;box-shadow:0 4px 18px #0005}
.prova.aperto div{display:block}
.prova p{margin:8px 0 5px;font-size:13px}
.prova span{display:flex;flex-wrap:wrap;gap:6px}
.prova button.si{background:#2b3468;color:#fff}`;
  const box = document.createElement('section'), apri = document.createElement('button'), pan = document.createElement('div');
  box.className = 'prova'; apri.textContent = 'Prova'; apri.onclick = () => box.classList.toggle('aperto');
  box.append(apri, pan); document.head.append(stile); document.body.append(box);
  const scena = () => (window as unknown as { scena?: Scena }).scena;
  const riga = (nome: string, chiave: string, voci: [string, string][], base: string, fai: ((v: string) => void) | null) => {
    const p = document.createElement('p'), r = document.createElement('span'); p.textContent = nome;
    const segna = () => { for (const b of r.children as unknown as HTMLButtonElement[]) b.className = b.dataset.v === (scelta(chiave) ?? base) ? 'si' : ''; };
    for (const [t, v] of voci) { const b = document.createElement('button'); b.textContent = t; b.dataset.v = v; b.onclick = () => { scegli(chiave, v); segna(); if (fai) fai(v); else location.reload(); }; r.append(b); }
    segna(); pan.append(p, r);
  };
  const applica = () => {
    const s = scena(); if (!s) return;
    const ora = scelta('ora') ?? 'vera', t = scelta('tempo') ?? 'vero';
    const h = ora === 'vera' ? null : Number(ora);
    if (s.oraFinta !== h) { s.oraFinta = h; (s as unknown as { luceDelGiorno(): void }).luceDelGiorno(); }
    if (t !== 'vero') s.impostaMeteo(t as Parameters<Scena['impostaMeteo']>[0]);
  };
  riga('Che ora è', 'ora', [['Adesso', 'vera'], ['Giorno', '12'], ['Tramonto', '19'], ['Sera', '21.5']], 'vera', applica);
  riga('Che tempo fa', 'tempo', [['Sole', 'sole'], ['Neve', 'neve'], ['Pioggia', 'pioggia']], 'vero', applica);
  riga('Interfaccia', 'tema', [['Prato', 'prato'], ['Bottega', 'bottega'], ['Lanterna', 'lanterna'], ['Quaderno', 'quaderno']], 'prato', (t) => { document.documentElement.dataset.tema = t; });
  riga('Stagione (ricarica)', 'stagione', [['Estate', 'estate'], ['Autunno', 'autunno'], ['Inverno', 'inverno']], STAGIONE.valore || 'estate', null);
  setInterval(applica, 1000);
}
