# App Android del villaggio

Una finestra a tutto schermo che apre il gioco pubblicato
(https://avidoalchimista.github.io/villaggio-di-giada/). Il gioco si aggiorna da solo dal sito:
l'apk va rifatta solo se cambia questa cartella (nome, icona, permessi, come salva i file).

- Il gioco la riconosce dal segno `VillaggioDiGiadaApp` nel browser interno (`src/lib/telefono.ts`):
  niente guida "installa l'icona".
- La copia di sicurezza passa da `window.VillaggioApp.salva` (`src/lib/copia.ts`), la vibrazione da
  `window.VillaggioApp.vibra` (`src/main.ts`).
- I dati stanno dentro l'app: sono separati da quelli di Chrome. Per spostarli si usa la copia di sicurezza.

## Come si rifà

1. Cambia `versionCode` (e `versionName`) in `app/build.gradle` e fai push: la GitHub Action "App Android"
   costruisce `villaggio-non-firmata.apk`, la prova su un telefono finto e la mette nella release `app-android`.
2. Firmala con la chiave del progetto (non è nel repo: sta nei file del progetto, `app-android/chiave/`).
   Senza la stessa chiave l'aggiornamento non si installa sopra l'app vecchia.
3. Metti l'apk firmata in `public/villaggio-di-giada.apk`: il sito la offre a
   https://avidoalchimista.github.io/villaggio-di-giada/villaggio-di-giada.apk
