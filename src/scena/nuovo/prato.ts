// Il prato nuovo: il terreno (erba, sentieri di Giada, buche e montagnole) e l'erba vera, a fili,
// che segue la vista: è sempre fitta dove si guarda e non costa niente altrove.
import * as THREE from 'three';
import { altezzaTerreno, LATO_TERRENO, LIVELLO_ACQUA, N_TERRENO, PASSO_TERRENO, type Arredo } from '../../lib/arredo';
import { mascheraSentiero } from '../ps1';
import type { Impronta } from '../spazio';
import { COLORE_PRATO, materiale, PASSI, U } from './luce';

/** La maschera di cosa c'è per terra: 96 m di lato (ci stanno anche i sentieri lontani), R = qui niente erba, G = ombra d'appoggio delle cose. */
const LATO = 96, N = 768;
const dati = new Uint8Array(N * N * 4);
const texMaschera = new THREE.DataTexture(dati, N, N);
texMaschera.magFilter = texMaschera.minFilter = THREE.LinearFilter;
texMaschera.needsUpdate = true;

/** L'altezza del terreno, per piantarci l'erba. */
const NA = N_TERRENO + 1;
const alti = new Uint16Array(NA * NA * 4);
const texAlti = new THREE.DataTexture(alti, NA, NA, THREE.RGBAFormat, THREE.HalfFloatType);
texAlti.magFilter = texAlti.minFilter = THREE.LinearFilter;
texAlti.needsUpdate = true;

const uniform = {
  uSentiero: { value: 0 }, // 1 quando c'è il sentiero di base (anello + viale)
  tSentiero: { value: mascheraSentiero() }, // il sentiero di Giada: un canale per materiale
  tMacchia: { value: texMaschera },
  tAlti: { value: texAlti },
  uCentroErba: { value: new THREE.Vector2() },
  uLatoErba: { value: 34 },
};

const VIA = /* glsl */ `
uniform sampler2D tSentiero; uniform sampler2D tMacchia; uniform float uSentiero;
vec4 viaGiada(vec2 p, float r) { return smoothstep(.3, .62, texture2D(tSentiero, p / 64. + .5) + (r - .5) * .34); }
float viaBase(vec2 p, float r) {
  float d = length(p) + (r - .5) * .35;
  float anello = 1. - smoothstep(.32, .5, abs(d - 1.95));
  float viale = (1. - smoothstep(.38, .56, abs(p.x + (r - .5) * .3))) * step(1.9, p.y) * (1. - smoothstep(9., 11., p.y));
  return max(uSentiero * max(anello, viale), (1. - smoothstep(.7, 1.9, d)) * .55);
}
// chi sta in piedi sull'erba le fa ombra sotto, vicino ai piedi
float sottoPiedi(vec2 p) { float b = 0.; for (int i = 0; i < ${PASSI}; i++) if (uPassi[i].w > 0.) { float d = max(0., 1. - distance(p, uPassi[i].xy) / (uPassi[i].z * 1.15)); b = max(b, d * d); } return b; }
vec2 cosaSopra(vec2 p) { vec4 m = texture2D(tMacchia, p / 96. + .5); return m.rg; }`;

export function materialeTerrenoNuovo() {
  const m = materiale({
    morbido: 0.25, terra: false, forzaRilievo: 0.02, uniformi: uniform, testaF: COLORE_PRATO + VIA + /* glsl */ `
      // sassi irregolari uno accanto all'altro: x = distanza dal bordo, y = quale sasso
      vec2 sassi(vec2 p) { vec2 i = floor(p), f = fract(p); float a = 8., b = 8., q = 0.;
        for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y); vec2 o = vec2(h21(i + g), h21(i + g + 17.)) * .75 + .12; float d = length(g + o - f); if (d < a) { b = a; a = d; q = h21(i + g + 5.); } else if (d < b) b = d; }
        return vec2(b - a, q); }`,
    grana: /* glsl */ `
      vec2 p = vMondo.xz; float r = rum2(p * 2.3) * .7 + rum2(p * 6.) * .3;
      float fine_ = rum2(p * 26.) * .6 + rum2(p * 60.) * .4;
      vec4 via = viaGiada(p, r); vec2 cosa = cosaSopra(p);
      c = colorePrato(p) * (.62 + .34 * fine_); rilievo = fine_ * .5;
      float gelo = clamp(uStagione - 1., 0., 1.) * smoothstep(.62, .8, fbm2(p * .55 + 9.)) * .4;
      c = mix(c, vec3(.62, .70, .72), gelo * (.5 + .5 * fine_));
      vec3 terra = mix(vec3(.36, .245, .14), vec3(.55, .41, .26), fbm2(p * 2.2)) * (.8 + .35 * fine_);
      vec2 cel = floor(p * 11.), ce = fract(p * 11.) - .5 - (vec2(h21(cel), h21(cel + 9.)) - .5) * .5;
      float sasso = smoothstep(.26, .16, length(ce)) * step(.72, h21(cel + 4.));
      terra = mix(terra, vec3(.62, .56, .47) * (.8 + .3 * h21(cel)), sasso);
      float t = max(viaBase(p, r), via.r); c = mix(c, terra, smoothstep(.35, .65, t)); rilievo += sasso * t;
      if (via.g > .01) { vec2 s = sassi(p * 3.1); float su = smoothstep(.03, .2, s.x); vec3 k = mix(vec3(.40, .38, .35), vec3(.62, .57, .49), s.y) * (.8 + .3 * fine_);
        k = mix(vec3(.17, .19, .08) * (.7 + .5 * fine_), k, su); c = mix(c, k, via.g); rilievo = mix(rilievo, su * 2.2 + fine_ * .3, via.g); }
      if (via.b > .01) { vec2 q = p * vec2(2.7, 5.4); float fila = floor(q.y); q.x += mod(fila, 2.) * .5; vec2 i = vec2(floor(q.x), fila), f = fract(q); float quale = h21(i);
        float su = smoothstep(.03, .09, min(f.x, 1. - f.x) * .5) * smoothstep(.05, .16, min(f.y, 1. - f.y)); vec3 k = mix(vec3(.56, .15, .08), vec3(.76, .32, .17), quale) * (.78 + .36 * fine_);
        k = mix(vec3(.40, .35, .27) * (.8 + .3 * fine_), k, su); c = mix(c, k, via.b); rilievo = mix(rilievo, su * 1.6 + fine_ * .4, via.b); }
      if (via.a > .01) { vec2 s = sassi(p * 11.); vec3 k = mix(vec3(.50, .46, .39), vec3(.78, .73, .64), s.y) * mix(.55, 1.05, smoothstep(.0, .25, s.x)); c = mix(c, k, via.a); rilievo = mix(rilievo, smoothstep(0., .3, s.x), via.a); }
      // la pala di Giada: nelle buche terra bagnata e sabbia
      float buca = smoothstep(-.02, -.12, vMondo.y);
      vec3 fango = mix(vec3(.50, .40, .24), vec3(.66, .55, .36), fbm2(p * 3.)) * (.85 + .25 * fine_) * mix(vec3(1.), vec3(.5, .52, .5), smoothstep(-.1, -.4, vMondo.y));
      c = mix(c, fango, buca);
      if (uNeve > .001) { float cop = smoothstep(0., .25, uNeve * 1.25 - (1. - fbm2(p * .7)) * .8) * (1. - buca * .6); c = mix(c, vec3(.80, .86, .95) * (.93 + .1 * fine_), cop * (1. - max(t, max(via.g, via.b)) * .35)); }
      c *= mix(vec3(1.), vec3(.36, .39, .50), max(cosa.g, sottoPiedi(p) * .9));`,
  });
  m.userData.uniform = uniform;
  return m;
}

/** Il ciuffo: cinque fili che si aprono. */
function ciuffo() {
  const pos: number[] = [], nor: number[] = [], idx: number[] = [];
  const caso = (x: number) => { const s = Math.sin(x * 127.1) * 43758.5453; return s - Math.floor(s); };
  for (let b = 0; b < 5; b++) {
    const a = b * 2.4, r = b ? 0.04 + 0.055 * Math.sqrt(b / 5) : 0, g = a + 0.8, cx = Math.cos(a) * r, cz = Math.sin(a) * r;
    const h = 0.6 + 0.4 * caso(b + 3), piega = 0.25 + 0.35 * caso(b + 7), w = 0.016, dx = Math.cos(g) * w, dz = Math.sin(g) * w;
    const ox = Math.cos(a) * piega * 0.16, oz = Math.sin(a) * piega * 0.16, base = pos.length / 3;
    for (const [t, l] of [[0, 1], [0.5, 0.85], [1, 0]]) for (const s of l ? [-1, 1] : [0]) {
      pos.push(cx + ox * t * t + dx * l * s, h * t * (1 - 0.12 * t), cz + oz * t * t + dz * l * s);
      nor.push(Math.cos(a) * 0.3 * t + dx * s * 14, t, Math.sin(a) * 0.3 * t + dz * s * 14);
    }
    idx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2, base + 2, base + 3, base + 4);
  }
  return { pos, nor, idx };
}

export class Erba {
  mesh: THREE.Mesh;
  private chiave = '';
  constructor(piena: boolean) {
    const n = piena ? 34000 : 11000, k = ciuffo();
    uniform.uLatoErba.value = piena ? 34 : 26;
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(k.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(k.nor, 3)); // la y è quanto si è in alto sul filo
    g.setIndex(k.idx);
    const p = new Float32Array(n * 4), lato = Math.ceil(Math.sqrt(n));
    for (let i = 0; i < n; i++) p.set([((i % lato) + Math.random()) / lato, (Math.floor(i / lato) + Math.random()) / lato, Math.random(), Math.random() * 6.283], i * 4);
    g.setAttribute('iP', new THREE.InstancedBufferAttribute(p, 4));
    g.instanceCount = n;
    this.mesh = new THREE.Mesh(g, materiale({
      lati: THREE.DoubleSide, morbido: 0.35, passa: 0.25, normaleFissa: true, terra: false, uniformi: uniform,
      testaV: COLORE_PRATO + VIA + /* glsl */ `attribute vec4 iP; uniform sampler2D tAlti; uniform vec2 uCentroErba; uniform float uLatoErba; varying float vAlt; varying vec3 vColP; varying float vAO;`,
      dopo: /* glsl */ `
        vec2 base_ = uCentroErba + (fract(iP.xy - uCentroErba / uLatoErba) - .5) * uLatoErba;
        vAlt = normal.y; vec2 cosa_ = cosaSopra(base_); vAO = max(cosa_.y, sottoPiedi(base_) * .9);
        float r_ = rum2(base_ * 2.3) * .7 + rum2(base_ * 6.) * .3; vec4 via_ = viaGiada(base_, r_);
        float no_ = max(max(max(via_.r, via_.g), max(via_.b, via_.a)), smoothstep(.2, .7, viaBase(base_, r_)));
        float y_ = max(abs(base_.x), abs(base_.y)) < ${(LATO_TERRENO / 2 - 0.2).toFixed(1)} ? texture2D(tAlti, base_ / ${(LATO_TERRENO + PASSO_TERRENO).toFixed(1)} + .5).r : 0.;
        float lon_ = distance(base_, uCentroErba) / (uLatoErba * .5);
        float alto_ = (.6 + .75 * rum2(base_ * .6 + 3.) + (iP.z > .965 ? .5 : 0.)) * smoothstep(1., .72, lon_) * (1. - no_) * smoothstep(-.03, .0, y_) * (1. - .3 * clamp(uStagione - 1., 0., 1.)) * (1. - .55 * uNeve);
        if (cosa_.x > .5 || alto_ < .12) { mondo.xyz = vec3(base_.x, -9., base_.y); }
        else {
          float c_ = cos(iP.w), s_ = sin(iP.w); vec2 q_ = mat2(c_, s_, -s_, c_) * position.xz * (1.25 + .5 * lon_);
          mondo.xyz = vec3(base_.x + q_.x, y_ - .01 + position.y * alto_ * .2, base_.y + q_.y);
          mondo.xyz += vento(vec3(base_.x, y_, base_.y), .055 * vAlt * vAlt);
          for (int i = 0; i < ${PASSI}; i++) { if (uPassi[i].w > 0.) { vec2 v_ = mondo.xz - uPassi[i].xy; float sp = smoothstep(uPassi[i].z, 0., length(v_)) * uPassi[i].w * vAlt; mondo.xz += normalize(v_ + .001) * sp * .14; mondo.y -= sp * .08; } }
          vec2 n_ = mat2(c_, s_, -s_, c_) * normal.xz; vNormal = normalize(mat3(viewMatrix) * vec3(n_.x, 1., n_.y));
        }
        vColP = colorePrato(base_) * (.86 + .3 * iP.z);`,
      testaF: 'varying float vAlt; varying vec3 vColP; varying float vAO;',
      grana: `c = vColP * mix(.6, 1.42, vAlt) + vec3(.03, .04, .01) * vAlt * vAlt; c = mix(c, vec3(.8, .86, .95), uNeve * smoothstep(.2, .9, vAlt) * .85); c *= mix(vec3(1.), vec3(.36, .39, .50), vAO);`,
    }));
    this.mesh.name = 'erba';
    this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
    this.mesh.raycast = () => {};
    this.mesh.userData.ombraFatta = true;
  }

  /** Dove si guarda, e chi cammina nell'erba (i più vicini la piegano). */
  passo(x: number, z: number, passanti: { x: number; z: number; r: number }[]) {
    uniform.uCentroErba.value.set(x, z);
    const vicini = passanti.map((p) => ({ p, d: Math.hypot(p.x - x, p.z - z) })).sort((a, b) => a.d - b.d);
    U.uPassi.value.forEach((v, i) => { const p = vicini[i]?.p; if (p) v.set(p.x, p.z, p.r, 1); else v.set(0, 0, 1, 0); });
  }

  /** Il terreno e le cose per terra sono cambiati: l'erba li segue. */
  aggiorna(arredo: Arredo, chiaveTerreno: string, cose: Impronta[], alberi: { x: number; z: number; r: number }[], lago: ((x: number, z: number) => number) | null) {
    const chiave = chiaveTerreno + '|' + cose.map((i) => `${i.x.toFixed(2)},${i.z.toFixed(2)},${(i.tipo === 'cerchio' ? i.r : i.hx + i.rot).toFixed(2)}`).join(';') + '|' + alberi.map((a) => `${a.x.toFixed(1)},${a.z.toFixed(1)}`).join(';') + (lago ? 'L' + lago(0, 0).toFixed(2) + lago(9, 3).toFixed(2) : '');
    if (chiave === this.chiave) return;
    this.chiave = chiave;
    for (let j = 0; j < NA; j++) for (let i = 0; i < NA; i++) alti[(j * NA + i) * 4] = THREE.DataUtils.toHalfFloat(altezzaTerreno(arredo.terreno, (i - N_TERRENO / 2) * PASSO_TERRENO, (j - N_TERRENO / 2) * PASSO_TERRENO));
    texAlti.needsUpdate = true;
    dati.fill(0);
    const macchia = (x0: number, z0: number, raggio: number, f: (x: number, z: number) => [boolean, number]) => {
      const a = (v: number) => THREE.MathUtils.clamp(Math.floor((v / LATO + 0.5) * N), 0, N - 1);
      for (let j = a(z0 - raggio); j <= a(z0 + raggio); j++) for (let i = a(x0 - raggio); i <= a(x0 + raggio); i++) {
        const k = (j * N + i) * 4, [no, buio] = f(((i + 0.5) / N - 0.5) * LATO, ((j + 0.5) / N - 0.5) * LATO);
        if (no) dati[k] = 255;
        dati[k + 1] = Math.max(dati[k + 1], buio * 255);
      }
    };
    const sfuma = (d: number, largo: number) => { const t = THREE.MathUtils.clamp(1 - d / largo, 0, 1); return t * t; };
    for (const i of cose) {
      const piatta = i.soloPosto;
      if (i.tipo === 'cerchio') macchia(i.x, i.z, i.r + 0.6, (x, z) => { const d = Math.hypot(x - i.x, z - i.z) - i.r; return [i.nome === 'pavimento' ? d < 0.25 * Math.sin(Math.atan2(z - i.z, x - i.x) * 5) : !piatta && d < -0.05, piatta ? 0 : 0.62 * sfuma(Math.max(0, d), 0.5)]; });
      else {
        const c = Math.cos(i.rot), s = Math.sin(i.rot);
        macchia(i.x, i.z, Math.hypot(i.hx, i.hz) + 0.7, (x, z) => {
          const dx = x - i.x, dz = z - i.z, lx = Math.abs(dx * c - dz * s) - i.hx, lz = Math.abs(dx * s + dz * c) - i.hz, d = Math.hypot(Math.max(lx, 0), Math.max(lz, 0)) + Math.min(Math.max(lx, lz), 0);
          return [d < (i.nome === 'pavimento' ? 0.04 : piatta ? -0.3 : -0.05), piatta ? 0 : 0.62 * sfuma(Math.max(0, d), 0.6)];
        });
      }
    }
    for (const a of alberi) macchia(a.x, a.z, a.r, (x, z) => { const d = Math.hypot(x - a.x, z - a.z); return [d < a.r * 0.12, 0.6 * sfuma(d, a.r)]; });
    if (lago) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (lago(((i + 0.5) / N - 0.5) * LATO, ((j + 0.5) / N - 0.5) * LATO) < 0) dati[(j * N + i) * 4] = 255;
    texMaschera.needsUpdate = true;
  }
}
export { LIVELLO_ACQUA };
