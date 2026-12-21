// Copia di sicurezza: un file JSON con tutto, diario incluso.
import { normalizzaStato, SCHEMA } from './gioco';
import type { StatoGioco, VoceDiario } from './tipi';

export interface FileCopia {
  app: 'villaggio-di-giada';
  versioneSchema: number;
  esportato: string;
  stato: StatoGioco;
  voci: VoceDiario[];
}

export function creaCopia(stato: StatoGioco, voci: VoceDiario[]): FileCopia {
  return { app: 'villaggio-di-giada', versioneSchema: SCHEMA, esportato: new Date().toISOString(), stato, voci };
}

/** Porta un file vecchio alla versione attuale dello schema. */
export function migra(f: FileCopia): FileCopia {
  if (f.app !== 'villaggio-di-giada' || !f.stato || !Array.isArray(f.voci)) {
    throw new Error('Questo file non sembra una copia del villaggio.');
  }
  if (f.versioneSchema > SCHEMA) {
    throw new Error("Questa copia viene da una versione più nuova dell'app: aggiorna prima l'app.");
  }
  return { ...f, versioneSchema: SCHEMA, stato: normalizzaStato({ ...f.stato }) };
}

export function scaricaFile(nome: string, contenuto: string) {
  // nell'app Android il browser interno non scarica i file: lo salva l'app, chiedendo dove
  const app = (window as unknown as { VillaggioApp?: { salva(n: string, t: string): void } }).VillaggioApp;
  if (app) {
    app.salva(nome, contenuto);
    return;
  }
  const blob = new Blob([contenuto], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nome;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
