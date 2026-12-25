import { mount } from 'svelte';
import { registerSW } from 'virtual:pwa-register';
import App from './App.svelte';
import { preparaInstallazione } from './lib/telefono';
import '@fontsource-variable/nunito';
import '@fontsource-variable/fredoka';
import '@fontsource-variable/grandstander';
import '@fontsource-variable/baloo-2';
import '@fontsource/mali/700.css';
import '@fontsource/delius';
import './stile.css';
import './temi.css';
import { scelta } from './scena/nuovo/scelte';
import { preparaVestito } from './lib/tema';
import { impostaStagione, NUOVO } from './scena/nuovo/stile';

// L'app installata sul telefono resta aperta in sottofondo per giorni: così non si accorgeva delle versioni nuove.
// Ogni volta che Giada torna sul gioco si controlla se ce n'è una, e appena è scaricata la pagina si ricarica da sola.
const ANTEPRIMA = import.meta.env.MODE === 'anteprima'; // la copia di prova (vedi anteprima.ts)
if (!ANTEPRIMA) registerSW({
  immediate: true,
  onRegisteredSW(_url, r) {
    if (!r) return;
    const controlla = () => { if (navigator.onLine) void r.update().catch(() => {}); };
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') controlla(); });
    window.addEventListener('online', controlla);
    controlla(); // anche all'apertura: aprendolo da chiuso il browser da solo non controlla
  },
});
preparaInstallazione();
preparaVestito();

// App Android: il browser interno non fa vibrare il telefono, lo fa l'app
{
  const app = (window as unknown as { VillaggioApp?: { vibra(p: string): void } }).VillaggioApp;
  if (app) navigator.vibrate = ((p: number | number[]) => (app.vibra(JSON.stringify(p)), true)) as Navigator["vibrate"];
}

// solo in sviluppo: accesso alle funzioni dalla console per le prove
if (import.meta.env.DEV) import('./lib/app.svelte').then((m) => ((window as unknown as Record<string, unknown>).villaggio = m));

// Il mondo dai disegni di Muse (alberi, cespugli, sassi, case, prato): approvato da Avido l'11 dicembre 2026.
// Gli animali restano quelli di sempre. Con ?muse=no si rivede il mondo di prima; ?muse=animali è la vecchia prova degli animali nuovi.
async function parti() {
  const q = new URLSearchParams(location.search);
  { const st = scelta('stagione'), m = new Date().getMonth(); impostaStagione(st === 'autunno' || st === 'inverno' ? st : st ? '' : m >= 8 && m <= 10 ? 'autunno' : m === 11 || m <= 1 ? 'inverno' : ''); }
  if (q.get('muse') !== 'no' && !NUOVO.attivo) {
    try {
      const { MUSE, caricaModelliMuse } = await import('./scena/modelliMuse');
      MUSE.attivo = true;
      { const st = scelta('stagione'), m = new Date().getMonth(); MUSE.stagione = st === 'autunno' || st === 'inverno' ? st : st ? '' : m >= 8 && m <= 10 ? 'autunno' : m === 11 || m <= 1 ? 'inverno' : ''; }
      MUSE.animali = q.get('muse') === 'animali';
      await caricaModelliMuse();
    } catch { /* senza rete e senza copia in memoria: resta il mondo di prima */ }
  }
  const prova = ANTEPRIMA ? await import('./anteprima') : null;
  await prova?.preparaVillaggio();
  document.getElementById('attesa')?.remove();
  mount(App, { target: document.getElementById('app')! });
  prova?.tastinoProva();
}
void parti();
