// Il cantiere: le costruzioni nuove si montano pezzo per pezzo (assi, sassi, coppi, vetri...) e alla fine
// diventano una forma sola con un materiale solo, così una casa ricca costa al telefono come una scatola.
// Ogni pezzo porta con sé le sue misure (aGrana.xyz) e di che cosa è fatto (aGrana.w).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { condiviso } from './luce';

export const DI = { intonaco: 0, legno: 1, pietra: 2, coppo: 3, liscio: 4, vetro: 5, paglia: 6, mattoni: 7, erba: 8, lume: 9, assi: 10, stoffa: 11, fuoco: 12, brace: 13, quadri: 14 } as const;
export type Fatto = keyof typeof DI;
type P3 = [number, number, number];

/** Scatola con gli spigoli smussati (indicizzata, con le uv di una scatola normale). */
export function smusso(w: number, h: number, d: number, r = Math.min(0.03, Math.min(w, h, d) * 0.3)) {
  const g = new THREE.BoxGeometry(w, h, d, 3, 3, 3), p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, q = new THREE.Vector3();
  const lati = [w, h, d], v = [0, 0, 0], e = [0, 0, 0];
  for (let i = 0; i < p.count; i++) {
    v[0] = p.getX(i); v[1] = p.getY(i); v[2] = p.getZ(i);
    const k = [n.getX(i), n.getY(i), n.getZ(i)];
    // i punti sul bordo di ogni faccia stanno sullo spigolo tondo, quelli in mezzo segnano dove comincia
    for (let a = 0; a < 3; a++) { const m = lati[a] / 2 - r, s = Math.sign(v[a]); const bordo = Math.abs(Math.abs(v[a]) - lati[a] / 2) < 1e-6; e[a] = k[a] ? k[a] : bordo ? s * 0.8 : 0; v[a] = s * m; }
    q.set(e[0], e[1], e[2]).normalize();
    p.setXYZ(i, v[0] + q.x * r, v[1] + q.y * r, v[2] + q.z * r); n.setXYZ(i, q.x, q.y, q.z);
    // le scritte e i disegni restano grandi quanto la faccia
    const X = p.getX(i) / w, Y = p.getY(i) / h, Z = p.getZ(i) / d; uv.setXY(i, (k[0] ? -k[0] * Z : k[2] ? k[2] * X : X) + 0.5, (k[1] ? -k[1] * Z : Y) + 0.5);
  }
  return g;
}

/** Bastone, ramo, trave storta: un tubo lungo dei punti, più o meno grosso. */
export function bastone(punti: P3[], raggi: number[], lati = 7, passi = 8) {
  const c = new THREE.CatmullRomCurve3(punti.map((p) => new THREE.Vector3(...p))), g = new THREE.TubeGeometry(c, passi, 1, lati), p = g.attributes.position, q = new THREE.Vector3();
  for (let i = 0; i <= passi; i++) {
    const t = i / passi, k = t * (raggi.length - 1), a = Math.min(Math.floor(k), raggi.length - 2), r = raggi.length > 1 ? THREE.MathUtils.lerp(raggi[a], raggi[a + 1], k - a) : raggi[0];
    c.getPointAt(t, q);
    for (let j = 0; j <= lati; j++) { const n = i * (lati + 1) + j; p.setXYZ(n, q.x + (p.getX(n) - q.x) * r, q.y + (p.getY(n) - q.y) * r, q.z + (p.getZ(n) - q.z) * r); }
  }
  g.computeVertexNormals();
  const N = g.attributes.normal;
  for (let i = 0; i <= passi; i++) { const a = i * (lati + 1), b = a + lati; q.set(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, q.x, q.y, q.z); N.setXYZ(b, q.x, q.y, q.z); }
  return g;
}

/** Un coppo largo 1 e lungo 1 (da scalare): bombato, tondo in fondo, col suo spessore. */
const COPPO = (() => {
  const g = new THREE.BufferGeometry(), v: number[] = [], ix: number[] = [], n = 5;
  const riga = (y: (u: number) => number, z: number) => { for (let i = 0; i < n; i++) { const u = (i / (n - 1)) * 2 - 1; v.push(u * 0.5, y(u), z + 0.16 * (1 - u * u)); } };
  const fondo = (u: number) => -(0.7 + 0.3 * Math.sqrt(Math.max(0, 1 - u * u * 0.96)));
  riga(() => 0, 0); riga((u) => fondo(u) * 0.55, 0.02); riga(fondo, 0.03); riga((u) => fondo(u) - 0.015, -0.09);
  for (let r = 0; r < 3; r++) for (let i = 0; i + 1 < n; i++) { const a = r * n + i, b = a + n; ix.push(a, b, a + 1, a + 1, b, b + 1); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); g.computeVertexNormals();
  return g;
})();

const materialeCantiere = () => condiviso({
  coloriVertice: true, lati: THREE.DoubleSide, forzaRilievo: 0.022, neve: 1, morbido: 0.25,
  testaV: 'attribute vec4 aGrana; varying vec4 vGrana;', prima: 'vGrana = aGrana;',
  testaF: 'varying vec4 vGrana;',
  grana: /* glsl */ `
    int T = int(vGrana.w + .5); vec3 q = vGrana.xyz;
    if (T == 1 || T == 10) {
      float v = rum3(vec3(q.x * 26., q.y * 2.4, q.z * 26.) + 3.) * .6 + rum3(vec3(q.x * 60., q.y * 5., q.z * 60.)) * .4;
      rilievo = v; c *= .8 + .5 * v; c = mix(c, c * vec3(1.12, 1., .82), rum3(vLocale * 2.));
      if (T == 10) { float a = q.x * 8.5, f = fract(a); float giunta = smoothstep(.0, .09, f) * smoothstep(1., .91, f); c *= mix(.42, 1., giunta) * (.84 + .3 * h11(floor(a) + 7.)); rilievo += giunta * 1.6; }
    } else if (T == 2) {
      float v = rum3(vLocale * 9.) * .6 + rum3(vLocale * 24.) * .4; c *= .72 + .52 * v; rilievo = v;
      c = mix(c, vec3(.17, .24, .07), smoothstep(.55, .85, rum3(vLocale * 3.4 + 9.)) * .4);
    } else if (T == 3) {
      float v = rum3(vLocale * 14.); rilievo = v; c *= .9 + .34 * v; c *= mix(.62, 1.1, smoothstep(-.35, -.85, q.y));
    } else if (T == 6) {
      float v = rum3(vec3(q.x * 90., q.y * 6., 1.)) * .7 + rum3(vLocale * 30.) * .3; rilievo = v * 1.5; c *= .6 + .72 * v; c *= mix(.6, 1.08, smoothstep(-.25, -.8, q.y));
    } else if (T == 7) {
      float r = floor(q.y * 11.); vec2 b = vec2(q.x * 5.2 + mod(r, 2.) * .5, q.y * 11.), f = fract(b); float m = smoothstep(0., .07, f.x) * smoothstep(1., .93, f.x) * smoothstep(0., .14, f.y) * smoothstep(1., .86, f.y);
      float v = rum3(vLocale * 20.), quale = h21(vec2(floor(b.x), r)), altro = h21(vec2(r, floor(b.x) + 31.));
      c *= (.84 + .36 * quale) * (.9 + .22 * v); c *= mix(vec3(1.), altro > .5 ? vec3(1.1, 1.34, 1.1) : vec3(1.02, .72, .82), smoothstep(.55, .95, abs(altro - .5) * 2.)); // chi più arancio, chi più ciliegia
      c = mix(vec3(.80, .72, .60) * (.82 + .3 * v), c, m); rilievo = m * 1.6 + v * .5;
    } else if (T == 8) {
      float v = rum3(vLocale * 5.) * .5 + rum3(vLocale * 40.) * .5; c *= .7 + .6 * v; c = mix(c, c * vec3(1.5, 1.15, .7), smoothstep(.5, .9, rum3(vLocale * 2.3))); rilievo = v * 2.;
    } else if (T == 14) { // tovaglia a quadretti: due fili incrociati, dove si sovrappongono il colore è pieno
      vec2 a = step(.5, fract(q.xz * 4.)); c = mix(vec3(.93, .88, .78), c, (a.x + a.y) * .5); float v = rum3(vLocale * 60.); c *= .92 + .14 * v; rilievo = v * .3;
    } else if (T == 11) {
      float v = rum3(vLocale * 60.); c *= .92 + .14 * v; rilievo = v * .3;
    } else if (T == 0) {
      float v = rum3(vLocale * vec3(3., 4.5, 3.)) * .6 + rum3(vLocale * 13.) * .4; c *= .92 + .2 * v; rilievo = v;
      c = mix(c, c * vec3(.97, .87, .72), smoothstep(.45, .8, rum3(vLocale * 1.4 + 5.)) * .4);
    } else if (T == 4) c *= .92 + .14 * rum3(vLocale * 30.);`,
  fine: /* glsl */ `
    int F = int(vGrana.w + .5);
    if (F == 5) { // vetro: di giorno riflette il cielo, la sera dentro c'è la luce accesa e si vedono le tendine
      vec2 u = vGrana.xy; float r = u.y + u.x * .4; vec3 g = mix(vec3(.10, .17, .22), vec3(.42, .60, .70), smoothstep(.2, 1.3, r));
      g += .16 * smoothstep(.03, 0., abs(fract(r * 1.1) - .55) - .05); float f = .94 + .06 * sin(uT * 3. + vLocale.x * 9. + sin(uT * 7.));
      vec3 s = mix(vec3(1.35, .56, .15), vec3(2., 1.28, .54), smoothstep(.95, .1, length(u - vec2(.5, .4)) * 1.25)) * f;
      float tenda = smoothstep(.27, .2, abs(abs(u.x - .5) - .5) + .05 * sin(u.y * 9.) - .02); vec3 ten = vec3(.95, .82, .68);
      g = mix(g, ten * .62, tenda * .85); s = mix(s, ten * vec3(1.25, .64, .25), tenda * .75);
      gl_FragColor.rgb = mix(g, s, smoothstep(.25, .75, uNotte));
    } else if (F == 12) { // fiamma: gialla nel cuore, arancio sui bordi, che lecca verso l'alto
      float bordo = 1. - abs(dot(normalize(vNormal), normalize(vViewPosition))), y = vGrana.y + .3; float l = bordo + y * .75 + .18 * sin(uT * 9. + vMondo.y * 14.) * y;
      gl_FragColor.rgb = mix(mix(vec3(1.5, 1.12, .42), vec3(1.45, .55, .06), smoothstep(.25, .75, l)), vec3(1.1, .2, .02), smoothstep(.75, 1.25, l));
    } else if (F == 13) gl_FragColor.rgb = diffuseColor.rgb * (1.15 + .3 * sin(uT * 2.3 + vLocale.x * 31. + vLocale.z * 17.));
    else if (F == 9) gl_FragColor.rgb = mix(diffuseColor.rgb * 1.05, diffuseColor.rgb * vec3(2.2, 1.7, 1.05), smoothstep(.2, .7, uNotte));`,
});

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();

/** Il rosso dei mattoni del villaggio. */
export const MATTONE = '#d2583a';

export class Cantiere {
  private pezzi: THREE.BufferGeometry[] = [];
  private seme: number;
  /** dove si sta lavorando (per una stanzetta, un'ala della casa...) */
  qui = new THREE.Matrix4();
  constructor(seme = 1) { this.seme = seme; }
  caso() { let t = (this.seme = (this.seme + 0x6d2b79f5) | 0); t = Math.imul(t ^ (t >>> 15), 1 | t); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  tra(a: number, b: number) { return a + (b - a) * this.caso(); }
  uno<T>(l: readonly T[]) { return l[Math.floor(this.caso() * l.length)]; }

  /** Aggiunge un pezzo con la sua matrice. `luce(x, y, z)` schiarisce o scurisce punto per punto (coordinate della costruzione). */
  metti(g: THREE.BufferGeometry, colore: THREE.ColorRepresentation, di: Fatto, m: THREE.Matrix4 | null = null, luce?: (x: number, y: number, z: number) => number, mio = true) {
    const n = g.attributes.position.count, gr = new Float32Array(n * 4), co = new Float32Array(n * 3), p = g.attributes.position, uv = g.attributes.uv, d = DI[di];
    const o = mio ? g : g.clone();
    // la vena del legno corre lungo il lato più lungo del pezzo
    let asse = 1;
    if (di === 'legno') { o.computeBoundingBox(); o.boundingBox!.getSize(_s); asse = _s.x > _s.y && _s.x > _s.z ? 0 : _s.z > _s.y ? 2 : 1; }
    const sposta = di === 'legno' || di === 'assi' ? this.caso() * 9 : 0;
    for (let i = 0; i < n; i++) {
      let a = p.getX(i), b = p.getY(i), c = p.getZ(i);
      if (di === 'vetro') { a = uv.getX(i); b = uv.getY(i); c = 0; }
      if (asse === 0) [a, b] = [b, a]; else if (asse === 2) [c, b] = [b, c];
      gr[i * 4] = a; gr[i * 4 + 1] = b + sposta; gr[i * 4 + 2] = c; gr[i * 4 + 3] = d;
    }
    if (m) o.applyMatrix4(m);
    o.applyMatrix4(this.qui);
    _c.set(colore);
    for (let i = 0; i < n; i++) { const k = luce ? luce(p === o.attributes.position ? p.getX(i) : o.attributes.position.getX(i), o.attributes.position.getY(i), o.attributes.position.getZ(i)) : 1; co[i * 3] = _c.r * k; co[i * 3 + 1] = _c.g * k; co[i * 3 + 2] = _c.b * k; }
    for (const k of Object.keys(o.attributes)) if (k !== 'position' && k !== 'normal') o.deleteAttribute(k);
    o.setAttribute('color', new THREE.BufferAttribute(co, 3)); o.setAttribute('aGrana', new THREE.BufferAttribute(gr, 4));
    if (!o.index) o.setIndex([...Array(n).keys()]);
    this.pezzi.push(o);
    return this;
  }
  /** Lo stesso, con posizione, giri e scala. */
  a(g: THREE.BufferGeometry, colore: THREE.ColorRepresentation, di: Fatto, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
    return this.metti(g, colore, di, _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)).clone());
  }
  asse(w: number, h: number, d: number, colore: string, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) { return this.a(smusso(w, h, d), this.varia(colore, 0.06), 'legno', x, y, z, rx, ry, rz); }
  varia(colore: THREE.ColorRepresentation, quanto: number) { const c = new THREE.Color(colore); return c.offsetHSL(this.tra(-0.25, 0.25) * quanto, this.tra(-1, 1) * quanto, this.tra(-1, 1) * quanto); }

  /** Un sasso squadrato a mano. */
  sasso(x: number, y: number, z: number, w: number, h: number, d: number, ry = 0, rz = 0, colore?: string) {
    return this.a(smusso(1, 1, 1, 0.3), this.varia(colore ?? this.uno(SASSI), 0.03), 'pietra', x, y, z, this.tra(-0.05, 0.05), ry, rz + this.tra(-0.05, 0.05), w, h, d);
  }
  /** Una fila di sassi da un punto a un altro. */
  fila(x0: number, z0: number, x1: number, z1: number, y: number, h: number, spesso = 0.12, largo = 0.24) {
    const l = Math.hypot(x1 - x0, z1 - z0), ry = -Math.atan2(z1 - z0, x1 - x0); let t = 0;
    while (t < l - 0.04) { const w = Math.min(this.tra(largo * 0.75, largo * 1.3), l - t), k = (t + w / 2) / l; this.sasso(x0 + (x1 - x0) * k, y + this.tra(-0.01, 0.01), z0 + (z1 - z0) * k, w * 1.02, h * this.tra(0.92, 1.12), spesso * this.tra(0.9, 1.2), ry); t += w; }
  }
  /** Un anello di sassi. */
  giro(x: number, y: number, z: number, r: number, h: number, spesso = 0.14, largo = 0.26, da = 0, a = Math.PI * 2) {
    const n = Math.max(3, Math.round((r * (a - da)) / largo)); const f = this.caso();
    for (let i = 0; i < n; i++) { const t = da + ((i + (a - da > 6 ? f : 0.5)) / n) * (a - da); this.sasso(x + Math.cos(t) * r, y, z + Math.sin(t) * r, ((r * (a - da)) / n) * this.tra(0.95, 1.08), h * this.tra(0.9, 1.1), spesso, -t + Math.PI / 2); }
  }

  /** Muri: una scatola un poco panciuta, con l'ombra sotto la gronda. `tipo` dice di che cosa è fatta. */
  muro(w: number, h: number, d: number, y: number, colore: string, di: Fatto = 'intonaco', o: { x?: number; z?: number; pancia?: number; gronda?: number } = {}) {
    const g = new THREE.BoxGeometry(w, h, d, 6, 6, 6), p = g.attributes.position, k = o.pancia ?? 0.035;
    if (di === 'assi' || di === 'mattoni') { // le assi e i mattoni si contano lungo la parete, davanti e di lato
      const N = g.attributes.normal, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, Math.abs(N.getX(i)) > 0.5 ? p.getZ(i) : p.getX(i), 0);
    }
    const lungo = Array.from({ length: p.count }, (_, i) => g.attributes.uv.getX(i));
    for (let i = 0; i < p.count; i++) { const v = p.getY(i) / h + 0.5, b = 1 + k * Math.sin(Math.PI * Math.min(1, v * 1.1)); p.setXYZ(i, p.getX(i) * b, p.getY(i), p.getZ(i) * b); }
    g.computeVertexNormals();
    const alto = y + h, gr = o.gronda ?? 0.42; this.metti(g, colore, di, new THREE.Matrix4().makeTranslation(o.x ?? 0, y + h / 2, o.z ?? 0), (_x, yy) => 1 - 0.3 * THREE.MathUtils.smoothstep(yy, alto - gr, alto));
    if (di === 'assi' || di === 'mattoni') { const a = this.pezzi[this.pezzi.length - 1].attributes.aGrana; for (let i = 0; i < a.count; i++) a.setX(i, lungo[i]); }
  }
  /** Muro tondo. */
  torre(r: number, h: number, y: number, colore: string, di: Fatto = 'intonaco', o: { alto?: number; x?: number; z?: number } = {}) {
    const g = new THREE.CylinderGeometry(o.alto ?? r * 0.97, r, h, 28, 6), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const v = p.getY(i) / h + 0.5, b = 1 + 0.04 * Math.sin(Math.PI * v); p.setXYZ(i, p.getX(i) * b, p.getY(i), p.getZ(i) * b); }
    g.computeVertexNormals(); this.metti(g, colore, di, new THREE.Matrix4().makeTranslation(o.x ?? 0, y + h / 2, o.z ?? 0), (_x, yy) => 1 - 0.32 * THREE.MathUtils.smoothstep(yy, y + h * 0.6, y + h));
  }

  private tegola(a: THREE.Vector3, X: THREE.Vector3, Y: THREE.Vector3, largo: number, lungo: number, colore: THREE.Color, di: Fatto) {
    const Z = new THREE.Vector3().crossVectors(X, Y).normalize(), m = new THREE.Matrix4().makeBasis(X, Y, Z);
    _q.setFromRotationMatrix(m).multiply(new THREE.Quaternion().setFromEuler(_e.set(this.tra(-0.03, 0.05) - 0.09, this.tra(-0.03, 0.03), this.tra(-0.05, 0.05))));
    this.metti(COPPO.clone(), colore, di, new THREE.Matrix4().compose(a.clone().addScaledVector(Z, 0.035), _q, new THREE.Vector3(largo, lungo * this.tra(0.95, 1.08), 0.2)));
  }
  private colori(base: string, di: Fatto) {
    const c = new THREE.Color(base), h = { h: 0, s: 0, l: 0 }; c.getHSL(h); // un tetto vero è un poco più cotto del colore puro
    const f = (dh: number, ds: number, dl: number) => new THREE.Color().setHSL(h.h + dh, THREE.MathUtils.clamp(h.s * 1.02 + ds, 0, 1), THREE.MathUtils.clamp(h.l * 0.95 + dl, 0, 1));
    const l = [f(0, 0, 0), f(0.012, 0, 0.05), f(-0.012, 0, -0.05), f(0.02, -0.08, 0.02), f(-0.008, 0.05, -0.02), f(0, -0.1, 0.07)], muschio = new THREE.Color('#7f8f4a');
    return () => { const q = this.uno(l).clone(); return di === 'coppo' && this.caso() < 0.05 ? q.lerp(muschio, 0.45) : q; };
  }
  /** Tetto a due falde con i coppi uno per uno: colmo lungo z, gronda a x = ±l/2 e altezza y, un poco curvo. */
  falde(l: number, h: number, p: number, y: number, colore: string, o: { x?: number; z?: number; grande?: number; di?: Fatto; muro?: string; muroL?: number; muroP?: number; diMuro?: Fatto; legno?: string } = {}) {
    const f = (t: number) => h * (1 - 1.24 * t + 0.24 * t * t), conca = (z: number) => -0.045 * Math.min(1, h) * (1 - ((z / p) * 2) ** 2), x0 = o.x ?? 0, z0 = o.z ?? 0, di = o.di ?? 'coppo', legno = o.legno ?? '#6f4c32';
    const P = (s: number, t: number, z: number) => new THREE.Vector3(x0 + (s * t * l) / 2, y + f(t) + conca(z), z0 + z), tinta = this.colori(colore, di);
    const passo = o.grande ?? 0.185, col = Math.max(4, Math.round(p / passo)), lungo = Math.hypot(l / 2, h), file = Math.max(3, Math.round(lungo / (passo * 0.98)));
    for (const s of [-1, 1]) {
      const g = new THREE.PlaneGeometry(1, 1, 6, 3), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const v = P(s, q.getX(i) + 0.5, q.getY(i) * p * 0.98); q.setXYZ(i, v.x, v.y - 0.035, v.z); } g.computeVertexNormals(); this.metti(g, '#5a3d2b', 'liscio');
      const X = new THREE.Vector3(0, 0, -s);
      for (let r = 0; r < file; r++) for (let i = 0; i < col + (r % 2); i++) {
        const t = r / file, z = -p / 2 + p * ((i + (r % 2 ? 0 : 0.5)) / col), a = P(s, t, z), Y = a.clone().sub(P(s, t + 0.06, z)).normalize();
        this.tegola(a, X, Y, (p / col) * 1.03, (lungo / file) * 1.55, tinta(), di);
      }
      for (const zz of [-p / 2 - 0.02, p / 2 + 0.02]) this.metti(bastone([0, 0.25, 0.5, 0.75, 1.03].map((t) => { const v = P(s, t, zz); return [v.x, v.y - 0.045, v.z] as P3; }), [0.045, 0.042, 0.045], 6, 8), legno, 'legno');
    }
    const n = Math.max(3, Math.round(p / 0.21)); for (let i = 0; i < n; i++) { const z = -p / 2 + (p * (i + 0.5)) / n; this.a(new THREE.CylinderGeometry(0.062, 0.075, (p / n) * 1.18, 9, 1, true), tinta(), 'liscio', x0 + this.tra(-0.006, 0.006), y + h + conca(z) - 0.005, z0 + z, Math.PI / 2 + this.tra(-0.05, 0.03)); }
    if (o.muro) { // il triangolo di muro sotto il tetto
      const w = (o.muroL ?? l - 0.3) / 2, sg = new THREE.Shape(), k = 8; sg.moveTo(-w, -0.06); for (let i = 0; i <= k; i++) { const x = -w + (w * i) / k; sg.lineTo(x, f(Math.abs(x) / (l / 2)) - 0.07); } for (let i = 1; i <= k; i++) { const x = (w * i) / k; sg.lineTo(x, f(x / (l / 2)) - 0.07); } sg.lineTo(w, -0.06); sg.closePath();
      const d = o.muroP ?? p - 0.3; this.metti(new THREE.ExtrudeGeometry(sg, { depth: d, bevelEnabled: false }), o.muro, o.diMuro ?? 'intonaco', new THREE.Matrix4().makeTranslation(x0, y, z0 - d / 2), (x, yy) => 1 - 0.32 * THREE.MathUtils.smoothstep(yy, y + f(Math.abs(x - x0) / (l / 2)) - 0.42, y + f(Math.abs(x - x0) / (l / 2))));
    }
  }
  /** Una falda sola che scende verso il davanti (portici, tettoie): larga l lungo x, profonda p, cala di `cala` radianti. */
  spiovente(l: number, p: number, y: number, z: number, cala: number, colore: string, grande = 0.17, x0 = 0) {
    const tinta = this.colori(colore, 'coppo'), col = Math.max(3, Math.round(l / grande)), file = Math.max(2, Math.round(p / (grande * 0.98))), Y = new THREE.Vector3(0, Math.sin(cala), -Math.cos(cala)), X = new THREE.Vector3(1, 0, 0);
    this.a(smusso(l * 0.98, 0.03, p), '#5a3d2b', 'liscio', x0, y - 0.02 - (Math.sin(cala) * p) / 2, z + p / 2, cala, 0, 0);
    for (let r = 0; r < file; r++) for (let i = 0; i < col + (r % 2); i++) { const t = (r / file) * p, x = x0 - l / 2 + l * ((i + (r % 2 ? 0 : 0.5)) / col); this.tegola(new THREE.Vector3(x, y - Math.sin(cala) * t, z + Math.cos(cala) * t), X, Y, (l / col) * 1.03, (p / file) * 1.55, tinta(), 'coppo'); }
  }
  /** Tetto a quattro falde (il vecchio cono a quattro lati, con la sua matrice). */
  padiglione(r: number, h: number, m: THREE.Matrix4, colore: string) {
    const prima = this.qui; this.qui = prima.clone().multiply(m); const l = r * Math.SQRT2, tinta = this.colori(colore, 'coppo'), passo = THREE.MathUtils.clamp(l * 0.09, 0.09, 0.18), lungo = Math.hypot(l / 2, h), file = Math.max(3, Math.round(lungo / (passo * 0.98)));
    this.metti(new THREE.ConeGeometry(r * 0.98, h, 4), '#5a3d2b', 'liscio', new THREE.Matrix4().makeTranslation(0, -0.03, 0));
    for (let f = 0; f < 4; f++) { const a = (f * Math.PI) / 2 + Math.PI / 4, cx = Math.sin(a), cz = Math.cos(a), X = new THREE.Vector3(cz, 0, -cx), Y = new THREE.Vector3(-cx * l / 2, h, -cz * l / 2).normalize();
      for (let q = 0; q < file; q++) { const t = q / file, tr = (q + 1) / file, n = Math.max(1, Math.round((tr * l) / passo)); for (let i = 0; i < n; i++) { const u = ((i + 0.5) / n - 0.5) * tr * l; this.tegola(new THREE.Vector3((cx * t * l) / 2 + X.x * u, h / 2 - t * h, (cz * t * l) / 2 + X.z * u), X, Y, ((tr * l) / n) * 1.05, (lungo / file) * 1.5, tinta(), 'coppo'); } }
      const b = a + Math.PI / 4; this.metti(bastone([[0, h / 2 + 0.015, 0], [(Math.sin(b) * r) / 2, 0.015, (Math.cos(b) * r) / 2], [Math.sin(b) * r, -h / 2 + 0.01, Math.cos(b) * r]], [passo * 0.22, passo * 0.26], 6, 5), tinta(), 'liscio'); }
    this.a(new THREE.SphereGeometry(passo * 0.42, 10, 8), tinta(), 'liscio', 0, h / 2 + passo * 0.2, 0); this.qui = prima;
  }
  /** Tetto tondo a punta, a giri di coppi, scandole o ciuffi di paglia. */
  punta(r: number, h: number, y: number, colore: string, di: Fatto = 'coppo', grande = 0.2, o: { x?: number; z?: number; pieghe?: number } = {}) {
    const f = (t: number) => y + h * (1 - 1.28 * t + 0.28 * t * t), x0 = o.x ?? 0, z0 = o.z ?? 0, tinta = this.colori(colore, di), lungo = Math.hypot(r, h), file = Math.max(3, Math.round(lungo / (grande * 0.95))), X = new THREE.Vector3(), Y = new THREE.Vector3();
    const g = new THREE.LatheGeometry([0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => new THREE.Vector2(Math.max(0.001, t * r * 0.98), f(t) - 0.04)), 24); this.metti(g, di === 'paglia' ? '#8a6a34' : '#5a3d2b', 'liscio', new THREE.Matrix4().makeTranslation(x0, 0, z0));
    for (let k = 0; k < file; k++) {
      const t = k / file, tr = (k + 1) / file, n = Math.max(5, Math.round((2 * Math.PI * tr * r) / grande)), da = this.caso() * 6;
      for (let i = 0; i < n; i++) { const a = da + (i / n) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), q = new THREE.Vector3(x0 + c * t * r, f(t), z0 + s * t * r); X.set(s, 0, -c); Y.set(-c * r, f(t) - f(t + 0.05), -s * r); Y.set(-c * r * 0.05, f(t) - f(t + 0.05), -s * r * 0.05).normalize(); this.tegola(q, X, Y, ((2 * Math.PI * tr * r) / n) * 1.06, (lungo / file) * (di === 'paglia' ? 1.8 : 1.5), tinta(), di); }
    }
  }

  /** Porta ad arco di assi (o dritta), coi suoi sassi intorno, ferri e maniglia d'ottone. z = il muro. */
  porta(x: number, y: number, z: number, w: number, h: number, colore: string, o: { dritta?: boolean; sassi?: boolean; gradino?: boolean; cornice?: string } = {}) {
    const r = w / 2, hh = o.dritta ? h : h - r, s = new THREE.Shape(); s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, hh); if (o.dritta) s.lineTo(-r, hh); else s.absarc(0, hh, r, 0, Math.PI, false); s.lineTo(-r, 0);
    this.metti(new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.012, bevelSegments: 1, curveSegments: 10 }), colore, 'assi', new THREE.Matrix4().makeTranslation(x, y, z - 0.02));
    if (o.sassi !== false && !o.dritta) {
      for (let i = 0; i <= 6; i++) { const a = Math.PI * (i / 6); this.sasso(x + Math.cos(a) * (r + 0.065), y + hh + Math.sin(a) * (r + 0.065), z, 0.14, r * 0.56, 0.16, 0, a); }
      for (const k of [-1, 1]) for (let i = 0, n = Math.max(1, Math.round(hh / 0.19)); i < n; i++) this.sasso(x + k * (r + 0.07), y + ((i + 0.5) * hh) / n, z, this.tra(0.13, 0.18), (hh / n) * 1.02, 0.16);
    } else {
      const c = o.cornice ?? '#6f4c32'; for (const k of [-1, 1]) this.asse(0.08, h + 0.02, 0.1, c, x + k * (r + 0.035), y + h / 2, z); this.asse(w + 0.24, 0.09, 0.12, c, x, y + h + 0.04, z + 0.005);
    }
    for (const q of [0.24, 0.7]) this.a(smusso(w * 0.68, 0.035, 0.02, 0.008), '#4a4348', 'liscio', x - w * 0.12, y + hh * q + 0.03, z + 0.05);
    this.a(new THREE.SphereGeometry(0.03, 10, 8), '#e0b050', 'liscio', x + r * 0.62, y + h * 0.47, z + 0.075);
    if (o.gradino !== false) { this.sasso(x, y + 0.015, z + 0.2, w + 0.32, 0.09, 0.34); this.sasso(x, y + 0.05, z + 0.12, w + 0.16, 0.09, 0.2); }
  }
  /** Finestra con cornice, crocetta, davanzale e sportelli aperti. Torna il punto della cassetta dei fiori. */
  finestra(x: number, y: number, z: number, w: number, h: number, o: { sportelli?: string; cassetta?: boolean; legno?: string } = {}) {
    const c = o.legno ?? '#7d573a'; this.a(new THREE.PlaneGeometry(w, h), '#ffffff', 'vetro', x, y, z + 0.015);
    this.asse(w + 0.13, 0.06, 0.08, c, x, y + h / 2 + 0.02, z + 0.02); this.asse(w + 0.18, 0.06, 0.13, c, x, y - h / 2 - 0.02, z + 0.04);
    for (const s of [-1, 1]) this.asse(0.06, h + 0.04, 0.08, c, x + s * (w / 2 + 0.02), y, z + 0.02);
    this.a(smusso(0.024, h, 0.025, 0.006), '#f3e9d4', 'liscio', x, y, z + 0.03); this.a(smusso(w, 0.024, 0.025, 0.006), '#f3e9d4', 'liscio', x, y + h * 0.08, z + 0.03);
    if (o.sportelli) for (const s of [-1, 1]) {
      const m = new THREE.Matrix4().makeRotationY(-s * 0.18).setPosition(x + s * (w * 0.78 + 0.02), y, z + 0.045); this.metti(smusso(w * 0.46, h + 0.03, 0.03, 0.01), this.varia(o.sportelli, 0.02), 'assi', m);
      for (const k of [-0.28, 0.28]) this.metti(smusso(w * 0.42, 0.03, 0.015, 0.005), new THREE.Color(o.sportelli).multiplyScalar(0.72), 'liscio', new THREE.Matrix4().makeTranslation(0, k * h, 0.02).premultiply(m));
    }
    if (o.cassetta) this.asse(w + 0.1, 0.11, 0.13, '#a06a42', x, y - h / 2 - 0.105, z + 0.09);
    return new THREE.Vector3(x, y - h / 2 - 0.04, z + 0.1);
  }
  tonda(x: number, y: number, z: number, r: number, o: { legno?: string; rx?: number; ry?: number } = {}) {
    const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(o.rx ?? 0, o.ry ?? 0, 0)).setPosition(x, y, z), in_ = (g: THREE.BufferGeometry, col: string, di: Fatto) => this.metti(g, col, di, m);
    in_(new THREE.CircleGeometry(r, 18).translate(0, 0, 0.012), '#ffffff', 'vetro'); in_(new THREE.TorusGeometry(r + 0.015, 0.035, 6, 20).translate(0, 0, 0.012), o.legno ?? '#7d573a', 'liscio');
    in_(smusso(r * 2, 0.022, 0.025, 0.006).translate(0, 0, 0.022), '#f3e9d4', 'liscio'); in_(smusso(0.022, r * 2, 0.025, 0.006).translate(0, 0, 0.022), '#f3e9d4', 'liscio');
  }
  camino(x: number, y0: number, y1: number, z: number, largo = 0.24) {
    this.muro(largo * 1.12, y1 - y0, largo * 1.12, y0, MATTONE, 'mattoni', { pancia: 0, gronda: 0.06, x, z });
    this.sasso(x, y1 + 0.03, z, largo * 1.4, 0.08, largo * 1.4); this.sasso(x, y1 + 0.1, z, largo * 1.05, 0.07, largo * 1.05);
  }
  catasta(x: number, z: number, file = 3, sotto = 5) {
    for (let j = 0; j < file; j++) for (let i = 0; i < sotto - j; i++) { const g = new THREE.CylinderGeometry(0.062, 0.062, 0.36, 8); this.a(g, this.varia('#8a6244', 0.05), 'legno', x + i * 0.13 + j * 0.065, 0.062 + j * 0.112, z + this.tra(-0.03, 0.03), Math.PI / 2, 0, 0); this.a(new THREE.CircleGeometry(0.055, 8), this.varia('#d2a26a', 0.04), 'liscio', x + i * 0.13 + j * 0.065, 0.062 + j * 0.112, z + 0.213); }
  }
  coccio(x: number, z: number, s: number, y = 0, colore = '#c9764a') {
    this.a(new THREE.LatheGeometry([[0, 0], [0.1, 0], [0.14, 0.2], [0.165, 0.2], [0.165, 0.25], [0.13, 0.25], [0.12, 0.21], [0, 0.21]].map(([a, b]) => new THREE.Vector2(a * s, b * s)), 14), colore, 'liscio', x, y, z);
    return new THREE.Vector3(x, y + 0.24 * s, z);
  }

  /** Chiude il cantiere: le parti basse e quelle in alto restano separate (il gioco guarda quelle basse per sapere dove non si passa). */
  chiudi(quota = 0.9): THREE.Mesh[] {
    const bassi: THREE.BufferGeometry[] = [], alti: THREE.BufferGeometry[] = [];
    for (const g of this.pezzi) { g.computeBoundingBox(); (g.boundingBox!.min.y > quota ? alti : bassi).push(g); }
    this.pezzi = [];
    return [bassi, alti].filter((l) => l.length).map((l) => {
      const g = mergeGeometries(l)!; l.forEach((q) => q.dispose());
      return meshCantiere(g);
    });
  }
}
export function meshCantiere(g: THREE.BufferGeometry) {
  const o = new THREE.Mesh(g, materialeCantiere()); o.castShadow = o.receiveShadow = true;
  o.userData.nonLotto = true; o.userData.ombraFatta = true; o.userData.senzaContorno = true; return o;
}
export const SASSI = ['#b3a792', '#9c9485', '#c4b69c', '#a79a86', '#8e8a82'] as const;

const GIA = new Map<string, THREE.BufferGeometry[]>();
/** Le cose uguali che si ripetono (staccionate, lampioni...) si costruiscono una volta sola. */
export function copia(chiave: string, fai: (k: Cantiere) => void): THREE.Group {
  let l = GIA.get(chiave);
  if (!l) { const k = new Cantiere(chiave.length * 7 + 3); fai(k); GIA.set(chiave, (l = k.chiudi().map((m) => m.geometry))); }
  const g = new THREE.Group(); for (const q of l) g.add(meshCantiere(q)); return g;
}
