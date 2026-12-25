import { describe, expect, it } from 'vitest';
import { spintaFuori, type Impronta } from '../spazio';
import { passoCorpi, type Corpo, type Mondo, type Passante } from './sciolti';

const palla = (x: number, z: number, y = 0.17): Corpo => ({ x, y, z, vx: 0, vy: 0, vz: 0, r: 0.17, peso: 0.35, rimbalzo: 0.62, attrito: 0.75, fermo: false, acqua: false });
const mondo = (cose: Impronta[] = [], altro: Partial<Mondo> = {}): Mondo => ({ terra: () => 0, cose: () => cose, lago: () => null, confine: 40, ...altro });
const vai = (c: Corpo[], m: Mondo, s: number, p: Passante[] = [], ogni?: () => void) => { for (let i = 0; i < s * 90; i++) { for (const q of p) { q.x += q.vx / 90; q.z += q.vz / 90; } passoCorpi(c, p, m, 1 / 90); ogni?.(); } };

describe('cose sciolte', () => {
  it('una palla che cade rimbalza e poi si ferma per terra', () => {
    const c = palla(0, 0, 2); let su = 0, giu = false;
    vai([c], mondo(), 8, [], () => { if (c.vy > 0.5) giu = true; if (giu) su = Math.max(su, c.y); });
    expect(su).toBeGreaterThan(0.4); expect(su).toBeLessThan(1.6); expect(c.fermo).toBe(true); expect(c.y).toBeCloseTo(0.17, 2);
  });
  it('non entra mai in una casa e torna indietro', () => {
    const casa: Impronta = { tipo: 'scatola', x: 3, z: 0, hx: 1, hz: 1, rot: 0.3 }, c = palla(0, 0); c.vx = 6;
    vai([c], mondo([casa]), 4, [], () => { const f = spintaFuori(c.x, c.z, c.r - 0.01, casa); expect(f).toBeNull(); });
    expect(c.x).toBeLessThan(1.9);
  });
  it('chi cammina la spinge avanti', () => {
    const c = palla(1, 0.02); vai([c], mondo(), 2, [{ x: 0, z: 0, r: 0.25, alto: 0.8, vx: 1, vz: 0 }]);
    expect(c.x).toBeGreaterThan(1.8);
  });
  it('due palle si urtano e non si compenetrano', () => {
    const a = palla(0, 0), b = palla(1, 0.05); a.vx = 4; vai([a, b], mondo(), 3);
    expect(b.x).toBeGreaterThan(1.2); expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(0.33);
  });
  it('rotola giù dalla montagnola e dal lago torna a riva', () => {
    const c = palla(0.3, 0, 1); vai([c], mondo([], { terra: (x) => Math.max(0, 1 - x * 0.5) }), 6); expect(c.x).toBeGreaterThan(1.5);
    const d = palla(0, 0, 0.3); vai([d], mondo([], { lago: (x) => (Math.abs(x) < 1 ? { x: 1, z: 0, y: 0.03 } : null) }), 20); expect(d.x).toBeGreaterThanOrEqual(1);
  });
});
