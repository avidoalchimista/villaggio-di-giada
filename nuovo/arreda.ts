// Pagina di controllo: la schermata «dentro casa» con il pannello per arredare. ?s=volpe&mestiere=cuoco&ora=lavoro&tipo=casa|tana&tema=lanterna
import { mount } from 'svelte';
import '@fontsource-variable/nunito';
import '@fontsource-variable/grandstander';
import '@fontsource-variable/fredoka';
import '@fontsource-variable/baloo-2';
import '../src/stile.css';
import '../src/temi.css';
import Casa from '../src/componenti/Casa.svelte';
import { app } from '../src/lib/app.svelte';
import type { Momento } from '../src/lib/carattere';
import type { Animale, Specie, StatoGioco } from '../src/lib/tipi';
import { aggiornaGuardaroba } from '../src/lib/vestiti';
const q = new URLSearchParams(location.search), g = (k: string, d = '') => q.get(k) ?? d, casa = g('tipo', 'casa') === 'casa';
if (g('tema')) document.documentElement.dataset.tema = g('tema');
const chi = g('s', 'volpe').split(',').map((s, i) => { const a = { id: s + i + g('seme'), nome: s, specie: s as Specie, sesso: 'm', fase: casa ? 'adulto' : 'cucciolo', xp: 200, mestiere: casa ? g('mestiere') || null : null, livelloCasa: +g('livello', '3'), carattere: g('carattere') || undefined, emozioni: {}, vestiti: [], aspetto: { manto: i, tratto: '-', forma: 0, occhi: 0.5, orecchie: 0.5, taglia: 1, lato: 1 } } as unknown as Animale; aggiornaGuardaroba(a); return a; });
app.stato = { animali: chi, ghiande: 100, costruzioni: [] } as unknown as StatoGioco;
mount(Casa, { target: document.getElementById('app')!, props: { abitanti: chi, proprietario: casa ? chi[0] : null, momento: () => g('ora', 'lavoro') as Momento, onchiudi: () => {}, onaiuta: () => {} } });
document.body.dataset.pronto = '1';
