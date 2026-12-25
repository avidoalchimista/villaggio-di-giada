// Le luci vere della sera: poche lampadine che si spostano, piano, sulle lanterne e sulle porte più vicine a chi guarda.
import * as THREE from 'three';
export interface Sorgente { x: number; y: number; z: number; forza: number; colore: string }
export class LuciSera {
  luci: THREE.PointLight[] = [];
  private dove: (Sorgente | null)[] = [];
  constructor(scena: THREE.Scene, quante: number) {
    for (let i = 0; i < quante; i++) { const l = new THREE.PointLight('#ffb464', 0, 6.5, 1.5); l.castShadow = false; this.luci.push(l); this.dove.push(null); scena.add(l); }
  }
  passo(sorgenti: Sorgente[], notte: number, cx: number, cz: number, dt: number) {
    const buio = THREE.MathUtils.smoothstep(notte, 0.25, 0.75), d = (s: Sorgente) => Math.hypot(s.x - cx, s.z - cz);
    const scelte = buio > 0 ? sorgenti.filter((s) => d(s) < 17).sort((a, b) => d(a) - d(b)).slice(0, this.luci.length) : [], stessa = (a: Sorgente | null, b: Sorgente) => !!a && Math.hypot(a.x - b.x, a.z - b.z) < 0.3;
    const libere = scelte.filter((s) => !this.dove.some((q) => stessa(q, s)));
    this.luci.forEach((l, i) => {
      const s = this.dove[i], resta = s && scelte.some((q) => stessa(s, q)), voluta = resta ? s!.forza * buio : 0; l.intensity += (voluta - l.intensity) * Math.min(1, dt * 3);
      if (!resta && l.intensity < 0.06) { const n = libere.shift() ?? null; this.dove[i] = n; if (n) { l.position.set(n.x, n.y, n.z); l.color.set(n.colore); } }
    });
  }
}
