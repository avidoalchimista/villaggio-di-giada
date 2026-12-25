// Pagina di controllo: dentro le case e nei minigiochi. ?tipo=casa|tana|legna|torta|tornio|foto|stelle|moto ?s=volpe,tasso ?mestiere= ?ora=mattina|lavoro|pranzo|sera|notte ?seme= ?livello= ?passi=
import type { Momento } from '../src/lib/carattere';
import type { Animale, Specie } from '../src/lib/tipi';
import { aggiornaGuardaroba } from '../src/lib/vestiti';
const q = new URLSearchParams(location.search), g = (k: string, d = '') => q.get(k) ?? d;
const canvas = document.getElementById('c') as HTMLCanvasElement, tipo = g('tipo', 'casa'), specie = g('s', 'volpe').split(',') as Specie[], casa = tipo === 'casa' || tipo === 'tana';
const chi = specie.map((s, i) => { const a = { id: s + i + g('seme'), nome: s, specie: s, sesso: i % 2 ? 'f' : 'm', fase: g('fase', tipo === 'tana' ? 'cucciolo' : 'adulto'), xp: 200, mestiere: tipo === 'tana' ? null : g('mestiere', 'fornaio'), livelloCasa: +g('livello', '3'), carattere: g('carattere') || undefined, emozioni: {}, vestiti: [], aspetto: { manto: i, tratto: '-', forma: 0, occhi: 0.5, orecchie: 0.5, taglia: 1, lato: 1 } } as unknown as Animale; aggiornaGuardaroba(a); return a; });
// (il tempo lo diamo noi: qui il disegno al computer è lento)
const vero = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = () => 0;
const passi = +g('passi', '60'); let gioco: { passo?(dt: number, t: number): void; ciclo?(): void };
if (casa) { const { Interno } = await import('../src/scena/interno'); gioco = new Interno(canvas, tipo as 'casa', chi, () => g('ora', 'lavoro') as Momento, tipo === 'casa' ? chi[0] : undefined, {}, { dati: JSON.parse(g('dati', '{}')), festa: (g('festa') || undefined) as never }) as never; if (g('arreda')) { const i = gioco as never as { modoArredo(s: boolean): void; scegli(k: string): void }; i.modoArredo(true); if (g('arreda') !== '1') i.scegli(g('arreda')); } }
else {
  const m = { legna: () => import('../src/scena/minigiochi/legna').then((x) => new x.Legna(canvas, chi[0], 2)), torta: () => import('../src/scena/minigiochi/torta').then((x) => new x.Torta(canvas, chi[0], 2)), tornio: () => import('../src/scena/minigiochi/tornio').then((x) => new x.Tornio(canvas, chi[0], 2)), foto: () => import('../src/scena/minigiochi/foto').then((x) => new x.Foto(canvas, chi[0], 2, chi)), stelle: () => import('../src/scena/minigiochi/stelle').then((x) => new x.Stelle(canvas, chi[0], 2, [])), moto: () => import('../src/scena/minigiochi/moto').then((x) => new x.Moto(canvas, chi[0], 2)) } as Record<string, () => Promise<unknown>>;
  gioco = (await m[tipo]()) as never;
}
const r = (gioco as never as { renderer: { render(...a: unknown[]): void; getContext(): WebGL2RenderingContext } }).renderer, disegna = r.render.bind(r); r.render = () => {};
await new Promise((f) => setTimeout(f, 200));
for (let i = 0; i < passi; i++) { if (i === passi - 1) r.render = disegna; if (gioco.passo) gioco.passo(0.05, i * 0.05); else gioco.ciclo?.(); }
if (g('zoom')) { const c = (gioco as never as { camera: import('three').PerspectiveCamera; scene: never }), [x, y, z, d] = g('zoom').split(',').map(Number); c.camera.clearViewOffset(); c.camera.position.set(x + d * 0.5, y + d * 0.45, z + d); c.camera.lookAt(x, y, z); disegna(c.scene, c.camera); }
document.body.dataset.pronto = '1'; void vero;
