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

// PROVA della grafica di Muse (spenta di suo): con ?muse nell'indirizzo il gioco usa i modelli 3D ricavati dai suoi disegni
async function parti() {
  if (new URLSearchParams(location.search).has('muse')) {
    const { MUSE, caricaModelliMuse } = await import('./scena/modelliMuse');
    MUSE.attivo = true;
    { const q = new URLSearchParams(location.search).get('stagione'), m = new Date().getMonth(); MUSE.stagione = q === 'autunno' || q === 'inverno' ? q : q ? '' : m >= 8 && m <= 10 ? 'autunno' : m === 11 || m <= 1 ? 'inverno' : ''; }
    MUSE.animali = new URLSearchParams(location.search).get('muse') === 'animali'; // gli animali nuovi solo con ?muse=animali
    await caricaModelliMuse();
  }
  mount(App, { target: document.getElementById('app')! });
}
void parti();
