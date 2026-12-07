import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { improntaDi, impronteAlteDi, piuVicinoCapsula, piuViciniCapsule, rettangoloAlSuolo, sovrapposte, spintaFuori, strato, trovaStrada, type Impronta } from '../scena/spazio';
import { dentro, solidoDi } from '../scena/controllo';

describe('spazio del villaggio', () => {
  it('un cerchio dentro un rettangolo girato viene spinto fuori dal lato più vicino', () => {
    const box: Impronta = { tipo: 'scatola', x: 0, z: 0, hx: 2, hz: 1, rot: Math.PI / 2 };
    // girato di 90°: il lato lungo sta lungo z
    const f = spintaFuori(0, 1.8, 0.3, box)!;
    expect(f).not.toBeNull();
    expect(Math.abs(f.z)).toBeGreaterThan(0.99);
    expect(spintaFuori(1.5, 0, 0.3, box)).toBeNull();
  });

  it('due rettangoli si toccano solo se si sovrappongono davvero', () => {
    const a: Impronta = { tipo: 'scatola', x: 0, z: 0, hx: 1, hz: 1, rot: 0 };
    expect(sovrapposte(a, { tipo: 'scatola', x: 1.9, z: 0, hx: 1, hz: 1, rot: 0 })).toBe(true);
    expect(sovrapposte(a, { tipo: 'scatola', x: 2.1, z: 0, hx: 1, hz: 1, rot: 0 })).toBe(false);
    // girato di 45°: l'angolo arriva a 1,41
    expect(sovrapposte(a, { tipo: 'scatola', x: 2.3, z: 0, hx: 1, hz: 1, rot: Math.PI / 4 })).toBe(true);
    expect(sovrapposte(a, { tipo: 'scatola', x: 2.5, z: 0, hx: 1, hz: 1, rot: Math.PI / 4 })).toBe(false);
  });

  it("l'impronta guarda solo le parti a terra (la chioma non conta)", () => {
    const g = new THREE.Group();
    const tronco = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 1.2), new THREE.MeshBasicMaterial());
    tronco.position.y = 0.6;
    const chioma = new THREE.Mesh(new THREE.SphereGeometry(1), new THREE.MeshBasicMaterial());
    chioma.position.y = 2;
    g.add(tronco, chioma);
    g.position.set(3, 0, -1);
    const i = improntaDi(g, { tonda: true })!;
    expect(i.tipo).toBe('cerchio');
    if (i.tipo === 'cerchio') {
      expect(i.r).toBeCloseTo(0.2, 2);
      expect(i.x).toBeCloseTo(3);
      expect(i.z).toBeCloseTo(-1);
    }
  });

  it('due animali uno accanto all altro: i punti più vicini sono sui loro corpi', () => {
    const [ax, , bx] = piuViciniCapsule({ x: 0, z: 0, dx: 0, dz: 1, mezza: 0.5, r: 0.2 }, { x: 1, z: 0, dx: 0, dz: 1, mezza: 0.5, r: 0.2 });
    expect(bx - ax).toBeCloseTo(1);
  });
});

describe('il corpo intero di un animale e le case squadrate', () => {
  it('il punto più vicino della capsula segue tutta la lunghezza del corpo', () => {
    const c = { x: 0, z: 0, dx: 0, dz: 1, mezza: 0.5, r: 0.2 };
    expect(piuVicinoCapsula(c, 1, 0.2)).toEqual([0, 0.2]); // di fianco
    expect(piuVicinoCapsula(c, 0.3, 2)).toEqual([0, 0.5]); // oltre il muso: la punta
    expect(piuVicinoCapsula(c, 0, -3)).toEqual([0, -0.5]); // dietro la coda
  });

  it('una casa quasi quadrata tiene i suoi spigoli (prima diventava un cerchio e ci si passava attraverso)', () => {
    const casa = new THREE.Mesh(new THREE.BoxGeometry(2, 1.4, 1.7));
    casa.position.y = 0.7;
    const g = new THREE.Group();
    g.add(casa);
    const tonda = improntaDi(g)!;
    const squadrata = improntaDi(g, { squadrata: true })!;
    expect(tonda.tipo).toBe('cerchio');
    expect(squadrata.tipo).toBe('scatola');
    // un animale appoggiato allo spigolo: il cerchio lo lasciava entrare, il rettangolo no
    expect(spintaFuori(0.9, 0.78, 0.1, tonda)).toBeNull();
    expect(spintaFuori(0.9, 0.78, 0.1, squadrata)).not.toBeNull();
  });

  it('una pedana segnata come calpestabile non allarga la casa', () => {
    const g = new THREE.Group();
    const muro = new THREE.Mesh(new THREE.BoxGeometry(2, 1.4, 1.7));
    muro.position.y = 0.7;
    g.add(muro);
    const pedana = new THREE.Group();
    const assi = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.05, 1.55));
    assi.position.set(2.3, 0.025, 1.6);
    pedana.add(assi);
    pedana.userData.nonIngombra = true;
    g.add(pedana);
    const r = rettangoloAlSuolo(g)!;
    expect(r[1]).toBeCloseTo(1, 5);
    expect(r[3]).toBeCloseTo(0.85, 5);
  });

  it('sotto la chioma passa chi è basso; chi è alto le gira intorno, tanto più largo quanto più è alto', () => {
    const g = new THREE.Group();
    const tronco = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 1.2, 8));
    tronco.position.y = 0.6;
    const chioma = new THREE.Mesh(new THREE.SphereGeometry(1.2, 16, 12));
    chioma.position.y = 2.2; // comincia a un metro da terra
    g.add(tronco, chioma);
    const bassa = improntaDi(g, { tonda: true, quota: 0.3 });
    const [alta] = impronteAlteDi(g, 0.3, 2.1, { tonda: true, bassa });
    expect(alta.sopra).toBeGreaterThan(0.7);
    expect(strato(alta, 0.8)).toBeNull(); // una lepre ci passa sotto
    const perIlMaiale = strato(alta, 1.4)!, perIlCavallo = strato(alta, 2.1)!;
    expect(perIlMaiale.tipo === 'cerchio' && perIlCavallo.tipo === 'cerchio' && perIlMaiale.r < perIlCavallo.r).toBe(true);
    // accanto al tronco: la lepre sì, il cavallo no
    expect(spintaFuori(0.7, 0, 0.3, perIlCavallo)).not.toBeNull();
    // una cosa senza parti alte resta com'è per tutti
    expect(strato(bassa!, 0.5)).toBe(bassa);
  });

  it('di una casa contano i pezzi in alto che sporgono (una tenda), non quelli sopra i muri', () => {
    const g = new THREE.Group();
    const muri = new THREE.Mesh(new THREE.BoxGeometry(2, 1.6, 2));
    muri.position.y = 0.8;
    const finestra = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.1));
    finestra.position.set(0, 1.3, 0.96);
    const tenda = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.1, 0.8));
    tenda.position.set(0, 1.5, 1.4);
    g.add(muri, finestra, tenda);
    const bassa = improntaDi(g, { squadrata: true });
    const alte = impronteAlteDi(g, 0.9, 2.1, { bassa });
    expect(alte.length).toBe(1);
    expect(alte[0].sopra).toBeCloseTo(1.45, 5);
    expect(strato(alte[0], 1.2)).toBeNull();
    expect(strato(alte[0], 1.9)).toBe(alte[0]);
  });

  it('se alla meta non si arriva, la strada porta fin dove si può (solo se richiesto)', () => {
    // un recinto chiuso intorno alla meta
    const libero = (x: number, z: number) => !(Math.abs(x - 6) < 1.6 && Math.abs(z) < 1.6 && (Math.abs(x - 6) > 0.9 || Math.abs(z) > 0.9));
    expect(trovaStrada([0, 0], [6, 0], libero, 12)).toBeNull();
    const vicino = trovaStrada([0, 0], [6, 0], libero, 12, 0.5, 30000, true)!;
    expect(vicino).not.toBeNull();
    const [x, z] = vicino[vicino.length - 1];
    expect(Math.hypot(x - 6, z)).toBeLessThan(2.6);
    expect(libero(x, z)).toBe(true);
  });
});

describe('le forme vere (controllo.ts)', () => {
  it('un punto è dentro un tavolo solo se sta nel piano o in una gamba, non sotto il piano', () => {
    const piano = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.08, 0.6));
    piano.position.set(3, 0.7, 2);
    piano.rotation.y = 0.4;
    piano.updateMatrixWorld(true);
    const s = solidoDi(piano, 'piano')!;
    expect(dentro(s, 3, 0.7, 2)).toBe(true);
    expect(dentro(s, 3, 0.4, 2)).toBe(false); // sotto il piano c'è aria
    expect(dentro(s, 3, 0.9, 2)).toBe(false);
    expect(dentro(s, 4.2, 0.7, 2)).toBe(false);
  });

  it('funziona anche con una forma tonda e con una rovesciata allo specchio', () => {
    const palla = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 12));
    palla.position.set(-1, 1, 0);
    palla.scale.x = -1;
    palla.updateMatrixWorld(true);
    const s = solidoDi(palla, 'palla')!;
    expect(dentro(s, -1.03, 1, 0.07)).toBe(true);
    expect(dentro(s, -1.2, 1.2, 0.1)).toBe(true);
    expect(dentro(s, -1.03, 1.6, 0.07)).toBe(false);
    expect(dentro(s, -1.45, 1.45, 0.02)).toBe(false);
  });
});
