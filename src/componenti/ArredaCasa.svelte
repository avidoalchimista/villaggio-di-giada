<script lang="ts">
  // Il pannello «Arreda la casa»: mobili da spostare e dipingere, pareti, pavimento, temi già pronti.
  import { COLORI_LEGNO, COLORI_PARETE, COLORI_STOFFA, conColore, conTema, MOTIVI, stanzaDipinta, TEMI, type ColoriMobile, type InternoArredato, type StanzaDipinta } from '../lib/interni';
  import type { PezzoScelto } from '../scena/arreda-stanza';
  import { PER_LA_FESTA, type FestaInCasa } from '../scena/nuovo/addobbi-dentro';

  let { dati, scelto, elenco, festa, cambia, gira, alSuoPosto, scegli }: {
    dati: InternoArredato;
    scelto: PezzoScelto | null;
    elenco: { chiave: string; nome: string }[];
    festa?: FestaInCasa;
    cambia: (d: InternoArredato) => void;
    gira: () => void;
    alSuoPosto: () => void;
    scegli: (chiave: string | null) => void;
  } = $props();

  const SCHEDE = [['mobili', 'Mobili'], ['pareti', 'Pareti'], ['pavimento', 'Pavimento'], ['temi', 'Temi']] as const;
  let scheda = $state<(typeof SCHEDE)[number][0]>('mobili');
  // toccando un mobile nella stanza si torna alla sua scheda
  $effect(() => { if (scelto) scheda = 'mobili'; });
  const ora = $derived(stanzaDipinta(dati));

  function apri(s: typeof scheda) { if (s !== 'mobili') scegli(null); scheda = s; }
  const dipingi = (cosa: Partial<StanzaDipinta>) => cambia({ ...dati, ...cosa });
  const mobile = (parte: keyof ColoriMobile, colore: string | null) => { if (scelto) cambia(conColore(dati, scelto.chiave, parte, colore)); };
</script>

{#snippet tavolozza(nome: string, colori: string[], adesso: string | undefined, usa: (c: string | null) => void)}
  <div class="gruppo">
    <div class="etichetta">{nome}</div>
    <div class="colori">
      <button class="colore com-era" class:attivo={!adesso} onclick={() => usa(null)} aria-label="{nome}: com'era" title="Com'era">↺</button>
      {#each colori as c, i (c)}
        <button class="colore" class:attivo={adesso === c} style:background={c} onclick={() => usa(c)} aria-label="{nome}: colore {i + 1}"></button>
      {/each}
    </div>
  </div>
{/snippet}

<div class="arreda-casa">
  <div class="schede" role="tablist">
    {#each SCHEDE as [id, nome] (id)}<button role="tab" aria-selected={scheda === id} class:attiva={scheda === id} onclick={() => apri(id)}>{nome}</button>{/each}
  </div>
  <div class="dentro">
    {#if scheda === 'mobili'}
      {#if scelto}
        <div class="scelto">
          <strong>{scelto.nome}</strong>
          <span class="tasti">
            {#if scelto.gira}<button class="tasto" onclick={gira}>Gira</button>{/if}
            {#if scelto.spostato}<button class="tasto" onclick={alSuoPosto}>Al suo posto</button>{/if}
          </span>
        </div>
        {#if scelto.sposta}<p class="aiuto">Trascina col dito per spostare.</p>{/if}
        {#if scelto.parti.legno}{@render tavolozza(scelto.parti.legno, COLORI_LEGNO, dati.colori?.[scelto.chiave]?.legno, (c) => mobile('legno', c))}{/if}
        {#if scelto.parti.stoffa}{@render tavolozza(scelto.parti.stoffa, COLORI_STOFFA, dati.colori?.[scelto.chiave]?.stoffa, (c) => mobile('stoffa', c))}{/if}
        {#if !scelto.parti.legno && !scelto.parti.stoffa}<p class="aiuto">Questo si sposta soltanto, non si dipinge.</p>{/if}
      {:else}
        <p class="aiuto">Tocca un mobile nella stanza, o sceglilo qui.</p>
        <div class="nomi">
          {#each elenco as m (m.chiave)}<button class="tasto" onclick={() => scegli(m.chiave)}>{m.nome}</button>{/each}
        </div>
      {/if}
    {:else if scheda === 'pareti'}
      {@render tavolozza('Colore', COLORI_PARETE, dati.parete, (c) => dipingi({ parete: c ?? undefined }))}
      <div class="gruppo">
        <div class="etichetta">Disegno</div>
        <div class="nomi">
          {#each MOTIVI as m (m.id)}<button class="tasto" class:attivo={ora.motivo === m.id} onclick={() => dipingi({ motivo: dati.motivo === m.id ? undefined : m.id })}>{m.nome}</button>{/each}
        </div>
      </div>
      {@render tavolozza('Assicelle in basso', COLORI_PARETE, dati.perlina, (c) => dipingi({ perlina: c ?? undefined }))}
    {:else if scheda === 'pavimento'}
      <div class="nomi">
        <button class="tasto" class:attivo={ora.piastrelle === undefined} onclick={() => dipingi({ piastrelle: undefined })}>Com'era</button>
        <button class="tasto" class:attivo={ora.piastrelle === false} onclick={() => dipingi({ piastrelle: false })}>Assi di legno</button>
        <button class="tasto" class:attivo={ora.piastrelle === true} onclick={() => dipingi({ piastrelle: true })}>Piastrelle</button>
      </div>
      {@render tavolozza('Colore', ora.piastrelle ? COLORI_PARETE : COLORI_LEGNO, dati.pavimento, (c) => dipingi({ pavimento: c ?? undefined }))}
      {@render tavolozza('Travi', COLORI_LEGNO, dati.legno, (c) => dipingi({ legno: c ?? undefined }))}
    {:else}
      <p class="aiuto">{#if festa}La casa è addobbata per {PER_LA_FESTA[festa]}: gli addobbi del tema arrivano quando la festa finisce.{:else}Un tema cambia tutti i colori insieme. I mobili restano dove sono.{/if}</p>
      <div class="temi">
        <button class="tema" class:attivo={!dati.tema} onclick={() => cambia(conTema(dati, null))}><span class="stanzina com-era">↺</span>Com'era</button>
        {#each TEMI as t (t.id)}
          <button class="tema" class:attivo={dati.tema === t.id} onclick={() => cambia(conTema(dati, t.id))}>
            <span class="stanzina" style:background="linear-gradient({t.parete} 0 48%, {t.perlina} 48% 66%, {t.pavimento} 66%)"><i style:background={t.mobili.stoffa} style:border-color={t.mobili.legno}></i></span>
            {t.nome}
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>

<style>
  .arreda-casa { background: var(--panna); color: var(--inchiostro); border: 3px solid var(--legno); border-radius: 18px; box-shadow: 0 5px 0 var(--legno-scuro); overflow: hidden; }
  button { box-shadow: none; text-shadow: none; font-weight: 800; }
  .schede { display: flex; border-bottom: 2px solid var(--legno); }
  .schede button { flex: 1; min-width: 0; min-height: 44px; padding: 8px 2px; border: none; border-radius: 0; background: var(--panna-2); color: var(--testo-tenue); font-size: 0.9rem; }
  .schede button.attiva { background: var(--panna); color: var(--inchiostro); box-shadow: inset 0 -4px 0 var(--oro); }
  .dentro { height: 31dvh; min-height: 190px; overflow-y: auto; padding: 10px 12px; }
  .aiuto { margin: 0 0 8px; color: var(--testo-tenue); font-weight: 700; font-size: 0.88rem; line-height: 1.35; }
  .scelto { display: flex; flex-wrap: wrap; gap: 6px 10px; align-items: center; justify-content: space-between; margin-bottom: 4px; }
  .scelto strong { font-size: 1.05rem; }
  .tasti, .nomi { display: flex; flex-wrap: wrap; gap: 6px; }
  .tasto { background: var(--panna-2); color: var(--inchiostro); border: 2px solid var(--legno); border-radius: 999px; padding: 7px 12px; min-height: 38px; font-size: 0.85rem; }
  .tasto.attivo { background: var(--foglia); color: #fff; }
  .gruppo { margin-top: 8px; }
  .etichetta { font-weight: 800; font-size: 0.85rem; margin-bottom: 4px; }
  .colori { display: grid; grid-template-columns: repeat(auto-fill, minmax(36px, 1fr)); gap: 6px; }
  .colore { width: 100%; aspect-ratio: 1; max-height: 44px; padding: 0; border: 2px solid color-mix(in srgb, var(--inchiostro) 30%, transparent); border-radius: 12px; }
  .colore.attivo { outline: 3px solid var(--oro); outline-offset: 1px; border-color: var(--inchiostro); }
  .com-era { background: var(--panna-2); color: var(--inchiostro); font-size: 1.1rem; }
  .temi { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
  .tema { background: none; border: 2px solid transparent; border-radius: 14px; padding: 4px 2px; color: var(--inchiostro); font-size: 0.78rem; line-height: 1.15; }
  .tema.attivo { border-color: var(--oro); background: var(--panna-2); }
  .stanzina { display: grid; place-items: end center; height: 52px; border-radius: 10px; border: 2px solid var(--legno); margin-bottom: 3px; }
  .stanzina.com-era { place-items: center; }
  .stanzina i { width: 22px; height: 15px; border: 3px solid; border-radius: 5px 5px 2px 2px; margin-bottom: 6px; }
</style>
