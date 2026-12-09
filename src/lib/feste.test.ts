import { describe, expect, it } from 'vitest';
import { alberoDaFare, alberoDiQuestAnno, alberoFatto, auguriDaFare, auguriDiFesta, CASTAGNE_ALBERO, festa, festeDelGiorno, pasqua, segnaAuguri, TESTI } from './feste';
import { meteo } from './meteo';
import { nuovoStato, simulaGiorniConDiario } from './gioco';
import { zeriForze, type StatoGioco } from './tipi';

function villaggio(): StatoGioco {
  const s = nuovoStato('2026-10-01', zeriForze(), 'Prova', 1234);
  simulaGiorniConDiario(s, '2026-10-01', 40, 1);
  return s;
}

describe('le feste dell\'anno', () => {
  it('Pasqua cade nel giorno giusto', () => {
    expect(pasqua(2026)).toBe('2026-04-05');
    expect(pasqua(2027)).toBe('2027-03-28');
    expect(pasqua(2028)).toBe('2028-04-16');
  });

  it('gli addobbi di Natale vanno dal 1° dicembre alla Befana, poi spariscono', () => {
    expect(festeDelGiorno('2026-11-30')).not.toContain('natale');
    expect(festeDelGiorno('2026-12-01')).toContain('natale');
    expect(festeDelGiorno('2026-12-31')).toEqual(expect.arrayContaining(['natale', 'capodanno']));
    expect(festeDelGiorno('2027-01-06')).toEqual(expect.arrayContaining(['natale', 'befana']));
    expect(festeDelGiorno('2027-01-07')).toEqual([]);
  });

  it('ogni festa ha i suoi giorni', () => {
    expect(festeDelGiorno('2027-02-09')).toContain('carnevale'); // martedì grasso 2027
    expect(festeDelGiorno('2027-02-14')).toContain('sanvalentino');
    expect(festeDelGiorno('2027-03-08')).toContain('donna');
    expect(festeDelGiorno('2027-03-28')).toContain('pasqua');
    expect(festeDelGiorno('2027-06-02')).toContain('repubblica');
    expect(festeDelGiorno('2027-08-15')).toContain('ferragosto');
    expect(festeDelGiorno('2027-10-31')).toContain('halloween');
    expect(festeDelGiorno('2027-11-11')).toContain('sanmartino');
    expect(festeDelGiorno('2027-07-24')).toEqual([]); // il compleanno ha la sua festa a parte (festa.ts)
    expect(festeDelGiorno('2027-09-15')).toEqual([]);
  });

  it('gli auguri si fanno una volta sola per festa, con il regalo', () => {
    const s = villaggio();
    expect(auguriDaFare(s, '2026-12-20')).toBeNull();
    expect(auguriDaFare(s, '2026-12-25')).toBe('natale');
    const prima = s.ghiande;
    segnaAuguri(s, 'natale', '2026-12-25');
    expect(s.ghiande).toBe(prima + festa('natale').regalo);
    expect(auguriDaFare(s, '2026-12-26')).toBeNull();
    // a Capodanno tocca al Capodanno, e l'anno dopo Natale torna
    expect(auguriDaFare(s, '2026-12-31')).toBe('capodanno');
    segnaAuguri(s, 'capodanno', '2026-12-31');
    expect(auguriDaFare(s, '2027-01-01')).toBeNull();
    expect(auguriDaFare(s, '2027-01-06')).toBe('befana');
    expect(auguriDaFare(s, '2027-12-25')).toBe('natale');
  });

  it('l\'albero si fa una volta per Natale e resta fino alla Befana', () => {
    const s = villaggio();
    expect(alberoDaFare(s, '2026-11-20')).toBe(false);
    expect(alberoDaFare(s, '2026-12-03')).toBe(true);
    const prima = s.ghiande;
    alberoFatto(s, '2026-12-03', { palline: 'rosso', luci: 'calde', puntale: 'stella', sotto: 'regali' });
    expect(s.ghiande).toBe(prima + CASTAGNE_ALBERO);
    expect(alberoDiQuestAnno(s, '2027-01-06')?.puntale).toBe('stella');
    expect(alberoDiQuestAnno(s, '2027-01-07')).toBeNull();
    expect(alberoDaFare(s, '2027-12-01')).toBe(true);
  });

  it('ogni festa ha i suoi auguri, anche per i cuccioli', () => {
    const s = villaggio();
    const a = s.animali.find((x) => x.fase !== 'uovo')!;
    for (const id of Object.keys(TESTI) as (keyof typeof TESTI)[]) {
      expect(auguriDiFesta(id, a, 3).length).toBeGreaterThan(10);
      expect(auguriDiFesta(id, a, 3)).not.toMatch(/[{}]/);
    }
  });

  it('sotto Natale nevica più spesso', () => {
    const neve = (mese: string) => {
      let n = 0;
      for (let g = 1; g <= 28; g++) for (let seme = 0; seme < 20; seme++) if (meteo(`2026-${mese}-${String(g).padStart(2, '0')}`, 10, seme) === 'neve') n++;
      return n;
    };
    expect(neve('12')).toBeGreaterThan(neve('02') * 1.3);
  });
});

describe('l\'albero col villaggio ancora vuoto', () => {
  it('Giada appena arrivata a Natale: niente animali, l\'albero si fa lo stesso', async () => {
    const { villaggioVuoto } = await import('./feste');
    const s = nuovoStato('2026-12-25', zeriForze(), 'Prova', 99);
    expect(villaggioVuoto(s)).toBe(true);
    expect(alberoDaFare(s, '2026-12-25')).toBe(true);
    alberoFatto(s, '2026-12-25', { palline: 'blu', luci: 'calde', puntale: 'fiocco', sotto: 'pupazzo' });
    expect(alberoDiQuestAnno(s, '2026-12-28')?.puntale).toBe('fiocco');
    // chi è ancora nell'uovo se lo ricorderà da grande
    for (const a of s.animali) expect(a.ricordi.at(-1)?.frase).toMatch(/c'era già l'albero/);
  });
});
