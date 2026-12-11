import { mount } from 'svelte';
import { registerSW } from 'virtual:pwa-register';
import App from './App.svelte';
import { preparaInstallazione } from './lib/telefono';
import '@fontsource-variable/nunito';
import './stile.css';

registerSW({ immediate: true });
preparaInstallazione();

// solo in sviluppo: accesso alle funzioni dalla console per le prove
if (import.meta.env.DEV) import('./lib/app.svelte').then((m) => ((window as unknown as Record<string, unknown>).villaggio = m));

// Il mondo dai disegni di Muse (alberi, cespugli, sassi, case, prato): approvato da Avido l'11 dicembre 2026.
// Gli animali restano quelli di sempre. Con ?muse=no si rivede il mondo di prima; ?muse=animali è la vecchia prova degli animali nuovi.
async function parti() {
  const q = new URLSearchParams(location.search);
  if (q.get('muse') !== 'no') {
    try {
      const { MUSE, caricaModelliMuse } = await import('./scena/modelliMuse');
      MUSE.attivo = true;
      { const st = q.get('stagione'), m = new Date().getMonth(); MUSE.stagione = st === 'autunno' || st === 'inverno' ? st : st ? '' : m >= 8 && m <= 10 ? 'autunno' : m === 11 || m <= 1 ? 'inverno' : ''; }
      MUSE.animali = q.get('muse') === 'animali';
      await caricaModelliMuse();
    } catch { /* senza rete e senza copia in memoria: resta il mondo di prima */ }
  }
  document.getElementById('attesa')?.remove();
  mount(App, { target: document.getElementById('app')! });
}
void parti();
