// L'ultimo ritocco dell'immagine nella grafica nuova: si disegna con luci vere (anche più forti del bianco),
// poi alone delle luci, sfocatura leggera in alto e in basso, curva morbida che non cambia i colori.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { GIORNO, SERA, U } from './luce';

export class Finale {
  composer: EffectComposer;
  alone: UnrealBloomPass | null = null;
  ultimo: ShaderPass;
  constructor(r: THREE.WebGLRenderer, scena: THREE.Scene, cam: THREE.Camera, piena: boolean) {
    this.composer = new EffectComposer(r, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: piena ? 4 : 2 }));
    this.composer.addPass(new RenderPass(scena, cam));
    if (piena) this.composer.addPass((this.alone = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.1, 0.55, 1)));
    this.ultimo = new ShaderPass({
      uniforms: { tDiffuse: { value: null }, uPx: { value: new THREE.Vector2() }, uSfoca: { value: piena ? 4 : 0 }, uNotte: U.uNotte },
      vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: /* glsl */ `uniform sampler2D tDiffuse; uniform vec2 uPx; uniform float uSfoca, uNotte; varying vec2 vU;
        vec3 curva(vec3 c) { float x = min(c.r, min(c.g, c.b)); float o = x < .08 ? x - 6.25 * x * x : .04; c -= o; float p = max(c.r, max(c.g, c.b)); float s = .8 - .04; if (p < s) return c; float d = 1. - s; float np = 1. - d * d / (p + d - s); c *= np / p; float g = 1. - 1. / (.15 * (p - np) + 1.); return mix(c, vec3(np), g); }
        void main() {
          float sf = pow(smoothstep(.24, .62, abs(vU.y - .48)), 1.4) * uSfoca; vec3 c = texture2D(tDiffuse, vU).rgb;
          if (sf > .3) { float g = 6.283 * fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584)))); for (int i = 0; i < 10; i++) { float ra = sqrt((float(i) + .5) / 10.), a = float(i) * 2.4 + g * .35; c += texture2D(tDiffuse, vU + vec2(cos(a), sin(a)) * ra * sf * uPx).rgb; } c /= 11.; }
          c = curva(max(c, 0.) * 1.04); float l = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(l), c, 1.04);
          vec2 v = vU - .5; c *= 1. - dot(v, v) * mix(.16, .42, uNotte);
          c = mix(c * 12.92, 1.055 * pow(max(c, 0.), vec3(1. / 2.4)) - .055, step(.0031308, c)); c += (fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584)))) - .5) / 255.;
          gl_FragColor = vec4(c, 1.); }`,
    });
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
  o.direzione.z = Math.max(o.direzione.z, 0.42); o.direzione.normalize();
  U.uSoleDir.value.copy(o.direzione); U.uNebbia.value.copy(o.cielo); U.uNebbiaSole.value.copy(o.cielo);
  if (o.finale?.alone) o.finale.alone.strength = THREE.MathUtils.lerp(g.alone, s.alone, notte);
}
