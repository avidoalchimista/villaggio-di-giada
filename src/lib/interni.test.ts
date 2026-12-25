import { describe, expect, it } from 'vitest';
import { coloriDi, conColore, conTema, internoDi, salvaInterno, stanzaDipinta, type InternoArredato } from './interni';
import type { StatoGioco } from './tipi';

describe('arredare le case', () => {
  it('il tema dà i colori, quelli scelti a mano vincono, i mobili restano dove sono', () => {
    let d: InternoArredato = { mobili: { letto: { x: 1, z: 1, r: 0 } }, parete: '#112233' };
    d = conTema(d, 'mare');
    expect(d.parete).toBeUndefined();
    expect(d.mobili?.letto.x).toBe(1);
    expect(stanzaDipinta(d).motivo).toBe('onde');
    expect(stanzaDipinta({ ...d, motivo: 'liscia' }).motivo).toBe('liscia');
    const stoffa = coloriDi(d, 'letto').stoffa;
    d = conColore(d, 'letto', 'stoffa', '#ff0000');
    expect(coloriDi(d, 'letto').stoffa).toBe('#ff0000');
    expect(coloriDi(d, 'tavolo').stoffa).toBe(stoffa);
    d = conColore(d, 'letto', 'stoffa', null);
    expect(coloriDi(d, 'letto').stoffa).toBe(stoffa);
    expect(d.colori).toEqual({});
  });
  it('salva una casa alla volta e dimentica quelle tornate com\'erano', () => {
    const s = {} as StatoGioco;
    salvaInterno(s, 'a', { tema: 'bosco' });
    salvaInterno(s, 'tana', { parete: '#fff' });
    expect(internoDi(s, 'a').tema).toBe('bosco');
    salvaInterno(s, 'a', conTema(internoDi(s, 'a'), null));
    expect(s.arredo?.interni?.a).toBeUndefined();
    expect(internoDi(s, 'tana').parete).toBe('#fff');
    expect(internoDi(null, 'x')).toEqual({});
  });
});
