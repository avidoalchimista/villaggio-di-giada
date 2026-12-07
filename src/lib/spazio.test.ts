import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { improntaDi, piuVicinoCapsula, piuViciniCapsule, rettangoloAlSuolo, sovrapposte, spintaFuori, type Impronta } from '../scena/spazio';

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
});
