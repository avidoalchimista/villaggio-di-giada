<script lang="ts">
  // Finestra "Costruisci": come nei giochi di ruolo per console, con le castagne come moneta
  // (nel codice il campo si chiama ancora "ghiande" per non rompere i salvataggi).
  import { app, costruisciQui } from '../lib/app.svelte';
  import { REGOLE, statoCostruzione, type DefCostruzione } from '../lib/gioco';
  import { foto } from './Icona.svelte';
  import type { Evento } from '../lib/tipi';

  let { onchiudi, oncostruito }: { onchiudi: () => void; oncostruito: (e: Evento) => void } = $props();
  let s = $derived(app.stato!);
  let scelta = $state<DefCostruzione | null>(null);
  const mini = (id: string) => foto('c-' + id);
  let vediFatte = $state(false);
  // prima quelle che si possono fare, poi quelle quasi pronte; le altre da scoprire e quelle già fatte stanno piegate
  let gruppi = $derived.by(() => {
    const pronte: DefCostruzione[] = [], quasi: DefCostruzione[] = [], chiuse: DefCostruzione[] = [], fatte: DefCostruzione[] = [];
    for (const c of REGOLE.costruzioni) {
      const st = statoCostruzione(s, c);
      (st === 'pronta' ? pronte : st === 'fatta' ? fatte : st === 'bloccata' ? chiuse : quasi).push(c);
    }
    return { pronte, quasi, chiuse, fatte };
  });

  const nomeDi = (id?: string) => REGOLE.costruzioni.find((c) => c.id === id)?.nome ?? '';

  function motivo(c: DefCostruzione): string {
    if (c.richiede && !s.costruzioni.some((x) => x.id === c.richiede)) return `Prima serve ${nomeDi(c.richiede).toLowerCase()}`;
    if (c.pagine && s.numeroVoci < c.pagine) return `Dopo ${c.pagine} pagine di diario (ora ${s.numeroVoci})`;
    if (s.ghiande < c.costo) return `Mancano ${c.costo - s.ghiande} castagne`;
    return '';
  }

  async function conferma() {
    if (!scelta) return;
    const ev = await costruisciQui(scelta.id);
    if (ev) oncostruito(ev);
  }
</script>

<div class="finestra">
  <div class="testata">
    <span>COSTRUISCI</span>
    <span class="borsa">🌰 {s.ghiande}</span>
  </div>
  {#if scelta}
    <div class="dettaglio">
      {#if mini(scelta.id)}<img class="ritratto" src={mini(scelta.id)} alt="" />{/if}
      <h3>{scelta.nome}</h3>
      <p>{scelta.descrizione}</p>
      <p class="costo">Costa 🌰 {scelta.costo}</p>
      <div class="riga">
        <button class="tondo grigio" onclick={() => (scelta = null)}>Indietro</button>
        <button class="tondo" onclick={conferma}>Costruiamo!</button>
      </div>
    </div>
  {:else}
    <ul>
      {#each gruppi.pronte as c (c.id)}
        <li><button class="voce pronta" class:figura={mini(c.id)} onclick={() => (scelta = c)}>{#if mini(c.id)}<img class="mini" src={mini(c.id)} alt="" loading="lazy" />{/if}<span class="nome">{c.nome}</span><span class="prezzo">🌰 {c.costo}</span></button></li>
      {:else}
        <li class="niente">Per ora non c'è niente di nuovo da costruire.</li>
      {/each}
      {#each gruppi.quasi as c (c.id)}
        <li><button class="voce" class:figura={mini(c.id)} disabled>{#if mini(c.id)}<img class="mini" src={mini(c.id)} alt="" loading="lazy" />{/if}<span class="nome">{c.nome}</span><span class="prezzo">🌰 {c.costo}</span><span class="motivo">{motivo(c)}</span></button></li>
      {/each}
      {#if gruppi.chiuse.length}
        {@const c = gruppi.chiuse[0]}
        <li><button class="voce bloccata" disabled><span class="nome">🔒 ???</span><span class="prezzo">🌰 {c.costo}</span><span class="motivo">{motivo(c)}{gruppi.chiuse.length > 1 ? ` · e altre ${gruppi.chiuse.length - 1} da scoprire` : ''}</span></button></li>
      {/if}
      {#if gruppi.fatte.length}
        <li><button class="voce piega" onclick={() => (vediFatte = !vediFatte)}><span class="nome">✔ Già costruite ({gruppi.fatte.length})</span><span class="prezzo">{vediFatte ? '▲' : '▼'}</span></button></li>
        {#if vediFatte}
          {#each gruppi.fatte as c (c.id)}
            <li><div class="voce fatta" class:figura={mini(c.id)}>{#if mini(c.id)}<img class="mini" src={mini(c.id)} alt="" loading="lazy" />{/if}<span class="nome">{c.nome}</span><span class="prezzo">✔</span></div></li>
          {/each}
        {/if}
      {/if}
    </ul>
    <p class="aiuto">Le castagne arrivano scrivendo nel diario, esaudendo le richieste degli animali e raccogliendo quelle cadute sotto il castagno.</p>
    <button class="tondo grigio chiudi" onclick={onchiudi}>Chiudi</button>
  {/if}
</div>

<style>
  .finestra {
    background: var(--finestra);
    border: 3px solid var(--finestra-bordo);
    outline: 3px solid var(--finestra-fuori);
    border-radius: 14px;
    color: var(--finestra-testo);
    padding: 12px 12px 14px;
    box-shadow: 0 10px 30px rgba(0, 0, 0, 0.45), inset 0 0 0 2px rgba(255, 255, 255, 0.08);
    animation: apri 0.25s ease-out both;
    max-height: 62dvh;
    display: flex;
    flex-direction: column;
  }
  @keyframes apri { from { transform: scaleY(0.1); opacity: 0; } to { transform: none; opacity: 1; } }
  .testata { display: flex; justify-content: space-between; font-weight: 900; letter-spacing: 0.12em; border-bottom: 2px solid var(--finestra-riga); padding-bottom: 8px; margin-bottom: 8px; }
  .borsa { letter-spacing: 0; color: var(--finestra-oro); }
  ul { list-style: none; padding: 0; margin: 0; overflow-y: auto; }
  .voce {
    width: 100%; display: grid; grid-template-columns: 1fr auto; gap: 2px 8px; text-align: left;
    background: var(--finestra-voce); border: 2px solid transparent; box-shadow: none; border-radius: 8px;
    color: var(--finestra-testo); padding: 8px 10px; margin-bottom: 4px; font-weight: 800; text-shadow: none;
  }
  .voce.figura { grid-template-columns: 58px 1fr auto; align-items: center; column-gap: 12px; }
  .mini { width: 58px; height: 58px; grid-row: 1 / span 2; object-fit: contain; filter: drop-shadow(0 2px 2px rgba(20, 16, 40, 0.35)); }
  .pronta .mini, .fatta .mini { grid-row: 1; }
  .fatta .mini { width: 38px; height: 38px; justify-self: center; }
  .voce.figura:disabled:not(.fatta) .mini { filter: grayscale(0.55) opacity(0.75); }
  .voce.figura .motivo { grid-column: 2 / -1; }
  .ritratto { display: block; width: 132px; height: 132px; margin: 0 auto 8px; filter: drop-shadow(0 4px 5px rgba(20, 16, 40, 0.4)); }
  .voce:not(:disabled):hover, .voce:not(:disabled):focus { border-color: var(--finestra-oro); background: color-mix(in srgb, var(--finestra-oro) 12%, transparent); }
  .voce:not(:disabled)::before { content: '▶'; color: var(--finestra-oro); position: absolute; margin-left: -2px; opacity: 0; }
  .voce:disabled { opacity: 1; }
  .voce.bloccata { color: var(--finestra-tenue); }
  .voce.fatta { color: var(--finestra-si); font-size: 0.9rem; padding: 5px 10px; }
  .voce.pronta { background: var(--finestra-pronta); border-color: color-mix(in srgb, var(--finestra-oro) 45%, transparent); }
  .voce.piega { color: var(--finestra-si); background: transparent; }
  .niente { font-size: 0.88rem; color: var(--finestra-tenue); padding: 6px 4px; }
  .prezzo { color: var(--finestra-oro); }
  .fatta .prezzo { color: var(--finestra-si); }
  .motivo { grid-column: 1 / -1; font-size: 0.78rem; font-weight: 700; color: var(--finestra-tenue); }
  .aiuto { font-size: 0.8rem; color: var(--finestra-tenue); margin: 10px 2px; }
  .chiudi { align-self: center; }
  .dettaglio h3 { color: var(--finestra-oro); margin-bottom: 6px; }
  .dettaglio p { color: var(--finestra-testo); }
  .costo { font-weight: 900; color: var(--finestra-oro) !important; }
</style>
