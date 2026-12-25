// L'ultimo ritocco dell'immagine nella grafica nuova: si disegna con luci vere (anche più forti del bianco),
// poi alone delle luci, sfocatura leggera in alto e in basso, curva morbida che non cambia i colori.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { FullScreenQuad, Pass } from 'three/examples/jsm/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { GIORNO, SERA, U } from './luce';

/**
 * L'ombra degli angoli: dove due cose si toccano (piedi e terra, tetto e muro, cappello e testa) arriva meno luce.
 * Si legge dalla profondità dell'immagine, a metà misura: costa poco e fa "appoggiare" tutto.
 */
class Angoli extends Pass {
  foglio = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false });
  private liscio = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false });
  private quadro: FullScreenQuad;
  private sfuma: FullScreenQuad;
  constructor(private cam: THREE.PerspectiveCamera) {
    super(); this.needsSwap = false;
    const vertexShader = 'varying vec2 vU; void main() { vU = uv; gl_Position = vec4(position.xy, 0., 1.); }';
    this.quadro = new FullScreenQuad(new THREE.ShaderMaterial({
      uniforms: { tProf: { value: null }, uVista: { value: new THREE.Vector4() }, uPasso: { value: new THREE.Vector2() } }, vertexShader, depthTest: false, depthWrite: false,
      fragmentShader: /* glsl */ `uniform sampler2D tProf; uniform vec4 uVista; uniform vec2 uPasso; varying vec2 vU;
        float zeta(vec2 u) { float d = texture2D(tProf, u).r; return uVista.x * uVista.y / (uVista.y - d * (uVista.y - uVista.x)); }
        vec3 punto(vec2 u, float z) { return vec3((u * 2. - 1.) * uVista.zw * z, -z); }
        void main() {
          float z = zeta(vU); if (z > 45.) { gl_FragColor = vec4(1., 1., 1., 1.); return; }
          vec3 p = punto(vU, z);
          vec3 dx1 = punto(vU + vec2(uPasso.x, 0.), zeta(vU + vec2(uPasso.x, 0.))) - p, dx2 = p - punto(vU - vec2(uPasso.x, 0.), zeta(vU - vec2(uPasso.x, 0.)));
          vec3 dy1 = punto(vU + vec2(0., uPasso.y), zeta(vU + vec2(0., uPasso.y))) - p, dy2 = p - punto(vU - vec2(0., uPasso.y), zeta(vU - vec2(0., uPasso.y)));
          vec3 n = normalize(cross(abs(dx1.z) < abs(dx2.z) ? dx1 : dx2, abs(dy1.z) < abs(dy2.z) ? dy1 : dy2));
          float giro = 6.2831853 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
          vec2 raggio = min(vec2(.42) / (uVista.zw * 2. * z), vec2(.14)); float s = 0.;
          for (int i = 0; i < 9; i++) { float r = (float(i) + .6) / 9., a = float(i) * 2.39996 + giro; vec2 u = vU + vec2(cos(a), sin(a)) * r * raggio;
            vec3 v = punto(u, zeta(u)) - p; float d = dot(v, v); s += max(0., dot(v, n) - .012 - .0025 * z) / (d + .015) * smoothstep(.36, .05, d); }
          gl_FragColor = vec4(clamp(1. - s * .085, 0., 1.), min(z / 45., 1.), 0., 1.); }`,
    }));
    this.sfuma = new FullScreenQuad(new THREE.ShaderMaterial({
      uniforms: { tA: { value: this.foglio.texture }, uPasso: { value: new THREE.Vector2() } }, vertexShader, depthTest: false, depthWrite: false,
      fragmentShader: /* glsl */ `uniform sampler2D tA; uniform vec2 uPasso; varying vec2 vU;
        void main() { vec2 q = texture2D(tA, vU).rg; float s = 0., p = 0.;
          for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { vec2 b = texture2D(tA, vU + vec2(x, y) * uPasso).rg; float w = step(abs(b.y - q.y), .012 + q.y * .06) + .001; s += b.x * w; p += w; }
          gl_FragColor = vec4(mix(s / p, 1., smoothstep(.55, 1., q.y)), 0., 0., 1.); }`,
    }));
  }
  get disegno() { return this.liscio.texture; }
  setSize(w: number, h: number) { const a = Math.max(2, Math.ceil(w / 2)), b = Math.max(2, Math.ceil(h / 2)); this.foglio.setSize(a, b); this.liscio.setSize(a, b); }
  render(r: THREE.WebGLRenderer, _scrivi: THREE.WebGLRenderTarget, leggi: THREE.WebGLRenderTarget) {
    const q = this.quadro.material as THREE.ShaderMaterial, t = Math.tan(THREE.MathUtils.degToRad(this.cam.fov) / 2) / this.cam.zoom, prima = r.autoClear;
    q.uniforms.tProf.value = leggi.depthTexture; q.uniforms.uVista.value.set(this.cam.near, this.cam.far, t * this.cam.aspect, t);
    q.uniforms.uPasso.value.set(1 / this.foglio.width, 1 / this.foglio.height); (this.sfuma.material as THREE.ShaderMaterial).uniforms.uPasso.value.copy(q.uniforms.uPasso.value);
    r.autoClear = false; r.setRenderTarget(this.foglio); this.quadro.render(r); r.setRenderTarget(this.liscio); this.sfuma.render(r); r.autoClear = prima;
  }
  dispose() { this.foglio.dispose(); this.liscio.dispose(); this.quadro.dispose(); this.sfuma.dispose(); }
}

export class Finale {
  composer: EffectComposer;
  alone: UnrealBloomPass | null = null;
  ultimo: ShaderPass;
  constructor(r: THREE.WebGLRenderer, scena: THREE.Scene, cam: THREE.Camera, piena: boolean) {
    this.composer = new EffectComposer(r, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: piena ? 4 : 2, depthTexture: piena ? new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) : undefined }));
    this.composer.addPass(new RenderPass(scena, cam));
    const angoli = piena ? new Angoli(cam as THREE.PerspectiveCamera) : null; if (angoli) this.composer.addPass(angoli);
    if (piena) this.composer.addPass((this.alone = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.1, 0.55, 1)));
    this.ultimo = new ShaderPass({
      uniforms: { tDiffuse: { value: null }, uPx: { value: new THREE.Vector2() }, uSfoca: { value: piena ? 4 : 0 }, uNotte: U.uNotte, tAngoli: { value: null } }, defines: angoli ? { ANGOLI: 1 } : {},
      vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: /* glsl */ `uniform sampler2D tDiffuse, tAngoli; uniform vec2 uPx; uniform float uSfoca, uNotte; varying vec2 vU;
        vec3 curva(vec3 c) { float x = min(c.r, min(c.g, c.b)); float o = x < .08 ? x - 6.25 * x * x : .04; c -= o; float p = max(c.r, max(c.g, c.b)); float s = .8 - .04; if (p < s) return c; float d = 1. - s; float np = 1. - d * d / (p + d - s); c *= np / p; float g = 1. - 1. / (.15 * (p - np) + 1.); return mix(c, vec3(np), g); }
        void main() {
          float sf = pow(smoothstep(.24, .62, abs(vU.y - .48)), 1.4) * uSfoca; vec3 c = texture2D(tDiffuse, vU).rgb;
          if (sf > .3) { float g = 6.283 * fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584)))); for (int i = 0; i < 10; i++) { float ra = sqrt((float(i) + .5) / 10.), a = float(i) * 2.4 + g * .35; c += texture2D(tDiffuse, vU + vec2(cos(a), sin(a)) * ra * sf * uPx).rgb; } c /= 11.; }
          #ifdef ANGOLI
            c *= mix(vec3(.16, .17, .34), vec3(1.), texture2D(tAngoli, vU).r);
          #endif
          c = curva(max(c, 0.) * 1.04); float l = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(l), c, 1.04);
          vec2 v = vU - .5; c *= 1. - dot(v, v) * mix(.16, .42, uNotte);
          c = mix(c * 12.92, 1.055 * pow(max(c, 0.), vec3(1. / 2.4)) - .055, step(.0031308, c)); c += (fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584)))) - .5) / 255.;
          gl_FragColor = vec4(c, 1.); }`,
    });
    if (angoli) this.ultimo.uniforms.tAngoli.value = angoli.disegno; // (dopo: ShaderPass copia le uniform, e questa non si può copiare)
    this.composer.addPass(this.ultimo);
  }
  misura(w: number, h: number) { (this.ultimo.uniforms.uPx.value as THREE.Vector2).set(1 / w, 1 / h).multiplyScalar(h / 900); }
}

const A = new THREE.Color(), B = new THREE.Color();
const mescola = (out: THREE.Color, a: string, b: string, k: number) => out.copy(A.set(a)).lerp(B.set(b), k);
/** Sole, cielo e ombre della grafica nuova, dall'ora e dal tempo che fa. */
export function luceNuova(o: { sole: THREE.DirectionalLight; ambiente: THREE.HemisphereLight; direzione: THREE.Vector3; cielo: THREE.Color; giorno: number; tramonto: number; coperto: number; finale: Finale | null }) {
  const notte = 1 - o.giorno, g = GIORNO, s = SERA;
  U.uNotte.value = notte;
  mescola(o.sole.color, g.sole, s.sole, notte); o.sole.color.lerp(A.set('#ffa766'), o.tramonto * 0.6);
  o.sole.intensity = THREE.MathUtils.lerp(g.forza, s.forza, notte) * (1 - o.coperto * 0.72);
  mescola(o.ambiente.color, g.cielo, s.cielo, notte); o.ambiente.color.lerp(A.set('#d9a9c4'), o.tramonto * 0.3);
  mescola(o.ambiente.groundColor, g.terra, s.terra, notte);
  o.ambiente.intensity = THREE.MathUtils.lerp(g.diffusa, s.diffusa, notte) * (1 + o.coperto * 0.35 * o.giorno);
  // il sole sta un po' più davanti: le facciate e i musi prendono luce, le ombre vanno di lato e dietro
  // e non passa mai dritto sopra la testa: così le ombre si allungano per terra e si vedono sempre
  const d = o.direzione, lato = d.x / (Math.abs(d.x) + 0.12);
  d.set(lato * Math.max(Math.abs(d.x), 0.62), d.y * 0.74, Math.max(d.z, 0.4)).normalize();
  U.uOmbra.value.setRGB(1, 1, 1).lerp(A.setRGB(1, 1.04, 1.24), o.giorno * (1 - o.coperto)).lerp(A.setRGB(1.1, 0.95, 1.3), o.tramonto * 0.5);
  U.uSoleDir.value.copy(o.direzione); U.uNebbia.value.copy(o.cielo); U.uNebbiaSole.value.copy(o.cielo);
  if (o.finale?.alone) o.finale.alone.strength = THREE.MathUtils.lerp(g.alone, s.alone, notte);
}
