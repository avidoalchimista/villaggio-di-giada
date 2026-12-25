# Prova: un angolo del villaggio rifatto da zero

Scena a parte, non collegata al gioco: non usa niente di `src/` e il gioco non usa niente di qui.
- Vederla: `npx vite` e aprire `/nuovo/index.html` (`?ora=sera`, `?t=12` = istante fermo).
- Un solo file da aprire ovunque: `node nuovo/impacchetta.mjs <file.html>`.


# L'aspetto nuovo nel gioco intero

- Codice in `src/scena/nuovo/`; interruttore `NUOVO.attivo` (`?nuovo=no` = tutto com'era). Le meccaniche non cambiano.
- Pagine di controllo (con `npx vite`): `nuovo/animali.html`, `nuovo/abitanti.html`, `nuovo/cose.html?f=...`, `nuovo/stanze.html?tipo=casa|tana|legna|torta|tornio|foto|stelle|moto`.
- Copia da aprire col telefono, con un villaggio di cinque mesi già pronto e il tastino «Prova»: `npx vite build --mode anteprima --outDir <cartella>` (vedi `src/anteprima.ts`). La build normale non la contiene.

## Ombre e cose sciolte (25 dicembre, mattina)

- `src/scena/ombre.ts`, `VERA`: ombra netta vicino a chi la fa e sfumata lontano. Con «Grafica leggera» resta quella di prima.
- `src/scena/nuovo/finale.ts`, `Angoli`: ombra negli angoli, letta dalla profondità dell'immagine a metà misura (solo grafica piena).
- `src/scena/nuovo/sciolti.ts`: palla, gomitolo e pigne con peso, rimbalzo e galleggiamento. `passoCorpi` non tocca la grafica e ha i suoi test.
- `scosta()` in `luce.ts`: foglie e fiori si scostano da chi passa.

## Arredare le case da dentro (25 dicembre)

- Dati in `src/lib/interni.ts` (`stato.arredo.interni`, per id dell'animale o 'tana'); mobili da spostare e dipingere in `src/scena/arreda-stanza.ts`; temi e addobbi delle feste in `src/scena/nuovo/addobbi-dentro.ts`; pannello in `src/componenti/ArredaCasa.svelte`.
- In `interno.ts` ogni mobile nuovo va messo dentro `this.pezzo(chiave, nome, ...)`, se no non si può spostare. La chiave non si cambia più: è quella salvata.
- Controllo: `nuovo/arreda.html?s=volpe&mestiere=cuoco`, `nuovo/stanze.html?tipo=casa&festa=natale&dati={"tema":"mare"}`.
