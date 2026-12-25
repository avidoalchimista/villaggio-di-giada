<script lang="ts" module>
  /** Le case già viste addobbate da quando il gioco è aperto (il messaggio si legge una volta sola). */
  const giaViste = new Set<string>();
</script>

<script lang="ts">
  // Sbirciare dentro casa: la stanza in 3D, chi ci abita, cosa sta facendo adesso e il suo carattere.
  import { onDestroy, onMount } from 'svelte';
  import { carattereDi, descrizioneCarattere, fraseCarattere, nomeCarattere, type Momento } from '../lib/carattere';
  import { nomeAnimale } from '../lib/gioco';
  import { app, dataDiOggi, miglioraCasa, ritiraIncasso, salvaInternoQui } from '../lib/app.svelte';
  import { eCompleanno } from '../lib/festa';
  import { festeDelGiorno } from '../lib/feste';
  import { internoDi, type InternoArredato } from '../lib/interni';
  import { defLivello, LIVELLO_MASSIMO, livelloCasa, motivoMiglioria, prossimoLivello } from '../lib/migliorie';
  import type { Animale } from '../lib/tipi';
  import type { PezzoScelto } from '../scena/arreda-stanza';
  import { Interno, type StatoOspite } from '../scena/interno';
  import { PER_LA_FESTA, type FestaInCasa } from '../scena/nuovo/addobbi-dentro';
  import { NUOVO } from '../scena/nuovo/stile';
  import ArredaCasa from './ArredaCasa.svelte';
  import Icona from './Icona.svelte';

  let { abitanti, proprietario = null, momento, onchiudi, onaiuta }: {
    abitanti: Animale[];
    proprietario?: Animale | null;
    momento: () => Momento;
    onchiudi: () => void;
    onaiuta?: () => void; // «Dai una mano»: il minigioco della bottega
  } = $props();

  let canvas: HTMLCanvasElement;
  let interno: Interno | null = null;
  let stato = $state<StatoOspite[]>([]);
  let parla = $state<{ id: string; testo: string } | null>(null);
  let scheda = $state<Animale | null>(null);
  let errore = $state(false);
  let k = Math.floor(Math.random() * 100);
  // migliorare la casa con le castagne
  let migliorie = $state(false);
  let livello = $state(1);
  let incasso = $state(0);
  let festa = $state('');
  const vero = $derived(proprietario ? app.stato?.animali.find((x) => x.id === proprietario!.id) ?? null : null);
  const prossimo = $derived.by(() => { void livello; return vero ? prossimoLivello(vero) : null; });
  const motivo = $derived.by(() => { void livello; void app.stato?.ghiande; return vero && app.stato ? motivoMiglioria(app.stato, vero) : ''; });

  const nomeDi = (a: Animale) => { const n = a.nome || nomeAnimale(a); return n.charAt(0).toUpperCase() + n.slice(1); };
  const di = (a: Animale) => (a.nome ? `di ${a.nome}` : nomeAnimale(a).replace(/^il /, 'del ').replace(/^lo /, 'dello ').replace(/^la /, 'della '));
  const titolo = $derived(proprietario ? `La casa ${di(proprietario)}` : 'La tana del grande albero');
  const ORA: Record<Momento, string> = { mattina: '🌅 Mattina', lavoro: '☀️ Giorno', pranzo: '🍲 Ora di pranzo', sera: '🌇 Sera', notte: '🌙 Notte' };
  let quando = $state<Momento>('lavoro');

  // arredare la stanza: mobili, colori, temi (vedi lib/interni.ts)
  const chi = $derived(proprietario ? proprietario.id : 'tana');
  let arreda = $state(false);
  let dati = $state.raw<InternoArredato>({});
  let prima = $state.raw<InternoArredato[]>([]); // per «Annulla»
  let scelto = $state.raw<PezzoScelto | null>(null);
  let avviso = $state('');
  let quandoAvviso = 0;
  function festaDiOggi(): FestaInCasa | undefined {
    const oggi = dataDiOggi();
    if (eCompleanno(oggi)) return 'compleanno';
    // (a Capodanno e alla Befana è ancora Natale: vince la festa più breve)
    const f = festeDelGiorno(oggi);
    return f.find((x) => x !== 'natale') ?? f[0];
  }
  const festaOra = festaDiOggi();
  function avvisa(testo: string) {
    avviso = testo;
    clearTimeout(quandoAvviso);
    quandoAvviso = window.setTimeout(() => (avviso = ''), 3500);
  }
  function mostra(d: InternoArredato) {
    dati = d;
    avviso = '';
    interno?.applica(d);
    if (scelto) scelto = interno?.scheda(scelto.chiave) ?? null;
    salvaInternoQui(chi, d);
  }
  function cambia(d: InternoArredato) {
    prima = [...prima.slice(-40), dati];
    mostra(d);
  }
  function annulla() {
    const d = prima.at(-1);
    if (!d) return;
    prima = prima.slice(0, -1);
    mostra(d);
  }
  function modoArredo(si: boolean) {
    arreda = si;
    parla = null; scheda = null; migliorie = false; avviso = ''; scelto = null; prima = []; addobbata = '';
    interno?.modoArredo(si);
  }
  function gira() {
    const d = scelto && interno?.gira(scelto.chiave);
    if (d) cambia(d); else avvisa('Qui non c\'è posto per girarlo: prova a spostarlo un po\'.');
  }
  function alSuoPosto() {
    const d = scelto && interno?.alSuoPosto(scelto.chiave);
    if (d) cambia(d); else avvisa('Al suo posto adesso c\'è qualcos\'altro.');
  }
  let addobbata = $state('');

  function costruisciStanza() {
    try {
      interno?.distruggi();
      const b = app.stato?.botteghe;
      const ricordi = proprietario ? { vasi: b?.vasi[proprietario.id], torta: b?.torte[proprietario.id] } : {};
      interno = new Interno(canvas, proprietario ? 'casa' : 'tana', abitanti, momento, proprietario ?? undefined, ricordi, { dati, festa: festaOra });
      interno.onScelto = (p) => (scelto = p);
      interno.onArredo = (d, perche) => { if (d) cambia(d); if (perche) avvisa(perche); };
      interno.onTocco = tocca;
      interno.onCambio = () => { stato = interno!.stato(); quando = momento(); };
      stato = interno.stato();
      (window as unknown as { interno: Interno }).interno = interno;
    } catch (e) {
      console.error(e);
      errore = true;
    }
  }

  onMount(() => {
    quando = momento();
    if (proprietario) livello = livelloCasa(proprietario);
    dati = $state.snapshot(internoDi(app.stato, chi)) as InternoArredato;
    costruisciStanza();
    if (NUOVO.attivo && festaOra && abitanti.length && !giaViste.has(chi + festaOra)) {
      giaViste.add(chi + festaOra);
      addobbata = `${proprietario ? `${nomeDi(proprietario)} ha` : 'I piccoli hanno'} addobbato la ${proprietario ? 'casa' : 'tana'} per ${PER_LA_FESTA[festaOra]}!`;
    }
    // la bottega ha messo da parte qualche castagna per Giada
    if (proprietario) ritiraIncasso(proprietario.id).then((n) => (incasso = n));
  });

  async function miglioriamo() {
    if (!proprietario) return;
    const ev = await miglioraCasa(proprietario.id);
    if (!ev) return;
    livello = livelloCasa(vero ?? proprietario);
    for (const a of abitanti) if (a.id === proprietario.id) a.livelloCasa = livello;
    migliorie = false;
    festa = `Evviva! Ora è ${defLivello(livello).nome.charAt(0).toLowerCase() + defLivello(livello).nome.slice(1)}. Esci a vederla da fuori!`;
    costruisciStanza();
  }
  onDestroy(() => { clearTimeout(quandoAvviso); interno?.distruggi(); });

  function tocca(id: string) {
    const a = abitanti.find((x) => x.id === id);
    if (!a) return;
    interno?.saluta(id);
    k += 1;
    parla = { id, testo: fraseCarattere(a, a.addormentato ? 'notte' : momento(), k) };
  }

  /** La casa si apre sopra a tutto, anche sopra la barra in basso. */
  function sopraATutto(nodo: HTMLElement) {
    document.body.appendChild(nodo);
    return { destroy: () => nodo.remove() };
  }

  const cosaFa = (a: Animale) => stato.find((x) => x.id === a.id)?.testo ?? '';
</script>

<div class="casa" use:sopraATutto>
  <canvas bind:this={canvas} class="stanza"></canvas>
  {#if errore}<div class="errore">Questo telefono non riesce a disegnare la casa in 3D.</div>{/if}

  <header class="testata">
    {#if arreda}
      <button class="esci" onclick={annulla} disabled={!prima.length}>Annulla</button>
      <div class="titolo"><div class="nome">{proprietario ? 'Arreda la casa' : 'Arreda la tana'}</div></div>
      <button class="esci fatto" onclick={() => modoArredo(false)}>Fatto</button>
    {:else}
    <button class="esci" onclick={onchiudi} aria-label="Esci">🚪 Esci</button>
    <div class="titolo">
      <div class="nome">{titolo}</div>
      <div class="ora">{ORA[quando]}{#if proprietario && proprietario.mestiere}&nbsp;· {'★'.repeat(livello)}{'☆'.repeat(LIVELLO_MASSIMO - livello)}{/if}</div>
    </div>
    {#if proprietario && proprietario.mestiere}
      <button class="migliora" onclick={() => (migliorie = !migliorie)} aria-label="Migliora la casa">🔨</button>
    {/if}
    {/if}
  </header>

  {#if arreda}
    {#if avviso}<button class="fumetto" onclick={() => (avviso = '')}>{avviso}</button>{/if}
  {:else if incasso || festa}
    <button class="fumetto incasso" onclick={() => { incasso = 0; festa = ''; }}>
      {#if festa}🎉 {festa}{:else}🌰 La bottega ha venduto bene: {proprietario ? nomeDi(proprietario) : ''} ti dà {incasso} castagne!{/if}
    </button>
  {:else if addobbata && !parla}
    <button class="fumetto incasso" onclick={() => (addobbata = '')}>✨ {addobbata}</button>
  {:else if parla}
    {@const a = abitanti.find((x) => x.id === parla!.id)}
    {#if a}
      <button class="fumetto" onclick={() => (parla = null)}>
        <span class="chi">{nomeDi(a)} {carattereDi(a).emoji}</span>
        «{parla.testo}»
      </button>
    {/if}
  {/if}

  <div class="sotto">
    {#if arreda}
      <ArredaCasa {dati} {scelto} elenco={interno?.elenco() ?? []} festa={festaOra} {cambia} {gira} {alSuoPosto} scegli={(k) => interno?.scegli(k)} />
    {:else if migliorie && vero}
      <div class="carta-carattere">
        <div class="carattere-titolo">🔨 Migliora la casa</div>
        <p>Ora è <strong class="giallo">{defLivello(livello).nome.toLowerCase()}</strong>{#if defLivello(livello).incasso}: la bottega mette da parte {defLivello(livello).incasso} {defLivello(livello).incasso === 1 ? 'castagna' : 'castagne'} al giorno per te{/if}.</p>
        {#if prossimo}
          <p><strong class="giallo">{prossimo.nome}</strong> · 🌰 {prossimo.costo}<br />{prossimo.descrizione}</p>
          {#if motivo}<p class="motivo">{motivo}</p>{/if}
          <div class="bottoni">
            <button class="tondo grigio" onclick={() => (migliorie = false)}>Chiudi</button>
            <button class="tondo" disabled={!!motivo} onclick={miglioriamo}>Miglioriamo! 🌰 {prossimo.costo}</button>
          </div>
        {:else}
          <p>È già la casa più bella del villaggio!</p>
          <button class="tondo grigio" onclick={() => (migliorie = false)}>Chiudi</button>
        {/if}
        <p class="borsa">Hai 🌰 {app.stato?.ghiande ?? 0}</p>
      </div>
    {:else if scheda}
      {@const c = carattereDi(scheda)}
      <div class="carta-carattere">
        <div class="carattere-titolo">{c.emoji} {nomeDi(scheda)} è {scheda.sesso === 'f' ? 'una' : 'un'} <strong>{nomeCarattere(scheda)}</strong></div>
        <p>{descrizioneCarattere(scheda, nomeDi(scheda))}</p>
        <ul>
          <li><span>Ama</span> {c.ama}</li>
          <li><span>Non sopporta</span> {c.nonSopporta}</li>
          <li><span>Dice sempre</span> «{c.intercalare}»</li>
        </ul>
        <button class="tondo grigio" onclick={() => (scheda = null)}>Chiudi</button>
      </div>
    {:else}
      <div class="chi-abita">
        {#each abitanti as a (a.id)}
          <div class="riga-abitante">
            <button class="abitante" onclick={() => tocca(a.id)}>
              <span class="emoji">{carattereDi(a).emoji}</span>
              <span class="testo"><strong>{nomeDi(a)}</strong> {cosaFa(a)}</span>
            </button>
            <button class="info" onclick={() => (scheda = a)} aria-label="Il carattere di {nomeDi(a)}">{nomeCarattere(a)}</button>
          </div>
        {:else}
          <p class="vuota">La tana è vuota: qui dormono i cuccioli appena nati, finché non diventano grandi e si costruiscono una casa loro.</p>
        {/each}
      </div>
      <div class="azioni">
        {#if NUOVO.attivo}<button class="tondo aiuta" onclick={() => modoArredo(true)}><Icona nome="arreda" /> Arreda</button>{/if}
        {#if onaiuta}<button class="tondo aiuta" onclick={onaiuta}>🤝 Dai una mano</button>{/if}
      </div>
      {#if abitanti.length}<p class="suggerimento">Tocca chi vuoi per sentire cosa dice · trascina per girare</p>{/if}
    {/if}
  </div>
</div>

<style>
  .azioni { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; margin-top: 8px; }
  .aiuta { display: inline-flex; align-items: center; gap: 6px; }
  .esci:disabled { opacity: 0.5; }
  .fatto { background: var(--foglia); color: #fff; }
  .casa { position: fixed; inset: 0; max-width: 560px; margin: 0 auto; z-index: 50; background: #f3e6cf; overflow: hidden; animation: entra 0.35s ease-out both; }
  @keyframes entra { from { opacity: 0; transform: scale(1.08); } }
  .stanza { position: absolute; inset: 0; width: 100%; height: 100%; display: block; touch-action: none; }
  .errore { position: absolute; top: 40%; left: 16px; right: 16px; text-align: center; background: var(--panna); padding: 16px; border-radius: 18px; }
  .testata {
    position: absolute; top: calc(10px + env(safe-area-inset-top)); left: 12px; right: 12px;
    display: flex; gap: 10px; align-items: flex-start;
  }
  .esci {
    flex: none; background: var(--panna); color: var(--inchiostro); border: 3px solid var(--legno); border-radius: 999px;
    padding: 6px 14px; font-weight: 900; box-shadow: 0 4px 0 var(--legno-scuro); text-shadow: none;
  }
  .titolo {
    flex: 1; min-width: 0; background: var(--panna); border: 3px solid var(--legno); border-radius: 16px; padding: 6px 12px;
    box-shadow: 0 4px 0 var(--legno-scuro); text-align: center;
  }
  .nome { font-weight: 900; font-size: 1.1rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .ora { font-size: 0.85rem; color: var(--testo-tenue); font-weight: 800; }
  .fumetto {
    position: absolute; top: calc(84px + env(safe-area-inset-top)); left: 16px; right: 16px; z-index: 2;
    background: #fffdf6; color: var(--inchiostro); border: 3px solid var(--inchiostro); border-radius: 18px;
    padding: 10px 14px; font-weight: 800; font-size: 1.05rem; line-height: 1.35; text-align: left; text-shadow: none;
    box-shadow: 0 6px 0 rgba(74, 52, 36, 0.35); animation: pop 0.3s cubic-bezier(0.2, 1.5, 0.4, 1) both;
  }
  .chi { display: block; font-size: 0.85rem; color: var(--legno); margin-bottom: 2px; }
  @keyframes pop { from { transform: scale(0.6); opacity: 0; } }
  .sotto { position: absolute; left: 12px; right: 12px; bottom: calc(14px + env(safe-area-inset-bottom)); }
  .chi-abita {
    background: rgba(255, 248, 231, 0.94); border: 3px solid var(--legno); border-radius: 18px; padding: 8px;
    box-shadow: 0 5px 0 var(--legno-scuro); max-height: 27dvh; overflow-y: auto;
  }
  .riga-abitante { display: flex; gap: 6px; align-items: stretch; }
  .riga-abitante + .riga-abitante { border-top: 2px dashed rgba(138, 90, 54, 0.25); }
  .abitante {
    flex: 1; min-width: 0; display: flex; gap: 8px; align-items: center; background: none; border: none; box-shadow: none;
    color: var(--inchiostro); text-align: left; padding: 6px 4px; text-shadow: none; font-weight: 600; font-size: 0.9rem; line-height: 1.25;
  }
  .emoji { font-size: 1.4rem; flex: none; }
  .info {
    flex: none; align-self: center; background: var(--notte-blu); color: #fff; border: 2px solid var(--legno); border-radius: 999px;
    padding: 4px 10px; font-size: 0.8rem; font-weight: 800; box-shadow: none;
  }
  .vuota { margin: 6px; color: var(--testo-tenue); font-weight: 700; }
  .suggerimento { width: fit-content; margin: 8px auto 0; padding: 3px 10px; border-radius: 999px; background: rgba(40, 26, 16, 0.55); text-align: center; color: #fff; font-weight: 700; font-size: 0.78rem; }
  .carta-carattere {
    background: var(--finestra); color: var(--finestra-testo);
    border: 3px solid var(--finestra-bordo); outline: 3px solid var(--finestra-fuori); border-radius: 14px; padding: 12px 14px;
    animation: pop 0.25s ease-out both;
  }
  .carattere-titolo { font-size: 1.1rem; font-weight: 800; }
  .carattere-titolo strong { color: var(--finestra-oro); }
  .carta-carattere p { margin: 8px 0; line-height: 1.4; }
  .carta-carattere ul { list-style: none; padding: 0; margin: 0 0 10px; }
  .carta-carattere li { margin: 4px 0; }
  .migliora {
    flex: none; background: var(--panna); border: 3px solid var(--legno); border-radius: 999px; padding: 6px 12px;
    font-size: 1.2rem; box-shadow: 0 4px 0 var(--legno-scuro);
  }
  .incasso { border-color: #b9862f; background: #fff6d8; }
  .giallo { color: var(--finestra-oro); }
  .motivo { color: var(--finestra-oro); font-weight: 800; }
  .borsa { margin: 8px 0 0; font-size: 0.85rem; opacity: 0.85; text-align: right; }
  .bottoni { display: flex; gap: 8px; justify-content: space-between; flex-wrap: wrap; }
  .carta-carattere li span { display: inline-block; min-width: 96px; color: var(--finestra-oro); font-weight: 800; }
</style>
