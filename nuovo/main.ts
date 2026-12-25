import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { GIORNO, RUMORE, SERA, U, ombreMorbide } from './luce';
import { altezza, creaErba, creaFiori, creaMaschera, creaSassi, creaTerreno, LAGO, rumore } from './terreno';
import { betulla, cespuglio, creaLegni, creaVerde, pino, quercia } from './verde';
import { CERCHI, creaLago, creaPontile, LUCI } from './lago';
import { creaCasa, creaLampione, creaStaccionata } from './casa';
import { creaAnimali } from './animali';

const q = new URLSearchParams(location.search);
const fermo = q.get('t');
ombreMorbide();
const tela = document.getElementById('c') as HTMLCanvasElement;
const r = new THREE.WebGLRenderer({ canvas: tela, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!fermo });
r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.NoToneMapping; r.info.autoReset = false; r.shadowMap.autoUpdate = false;
const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(34, 1, 0.3, 220);

// luci
const sole = new THREE.DirectionalLight(); sole.castShadow = true; sole.shadow.mapSize.set(2048, 2048);
Object.assign(sole.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 60 }); sole.shadow.radius = 5.5; sole.shadow.bias = -0.0014; sole.shadow.normalBias = 0.05;
const cieloL = new THREE.HemisphereLight(); sc.add(sole, sole.target, cieloL);
const l1 = new THREE.PointLight('#ff9d45', 0, 6.5, 1.7), l2 = new THREE.PointLight('#ff9d45', 0, 6, 1.7), l3 = new THREE.PointLight('#ff8f3a', 0, 3.6, 1.6); sc.add(l1, l2, l3);

// cielo
const cu = { ...U, uAlto: { value: new THREE.Color() }, uMezzo: { value: new THREE.Color() }, uBasso: { value: new THREE.Color() } };
const cielo = new THREE.Mesh(new THREE.SphereGeometry(180, 32, 20), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, uniforms: cu, vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `uniform float uT, uNotte; uniform vec3 uAlto, uMezzo, uBasso, uNebbia, uSoleDir; varying vec3 vD; ${RUMORE}
  void main() { vec3 d = normalize(vD); float h = max(d.y, 0.); vec3 c = mix(uBasso, uMezzo, smoothstep(0., .16, h)); c = mix(c, uAlto, smoothstep(.12, .6, h)); c = mix(uNebbia, c, smoothstep(-.02, .09, d.y));
    vec2 p = d.xz / (d.y + .16) * 1.15 + vec2(uT * .004, 0.); float n = fbm2(p) * .62 + fbm2(p * 2.7 + 4.) * .38, n2 = fbm2(p + vec2(.10, -.13)) * .62 + fbm2((p + vec2(.10, -.13)) * 2.7 + 4.) * .38;
    float nu = smoothstep(.5, .66, n) * smoothstep(.02, .14, d.y); vec3 lum = mix(vec3(.74, .82, .92), vec3(1.02, 1., .96), clamp(.55 + (n - n2) * 7., 0., 1.)); lum = mix(lum, mix(vec3(.17, .18, .36), vec3(.52, .37, .47), clamp(.45 + (n - n2) * 6., 0., 1.)), uNotte); c = mix(c, lum, nu * .85);
    vec2 g = d.xz / (d.y + .3) * 42.; vec2 ce = floor(g); float st = step(.955, h21(ce)) * smoothstep(.17, .02, length(fract(g) - .5)) * (.6 + .4 * sin(uT * 2. + h21(ce + 3.) * 40.)); c += st * uNotte * (1. - nu) * smoothstep(.08, .3, d.y) * 1.1;
    vec3 lu = normalize(vec3(.34, .33, -.88)); float a = dot(d, lu); c = mix(c, vec3(1.35, 1.27, 1.08) * (.9 + .1 * rum3(d * 70.)), smoothstep(.99885, .99905, a) * uNotte); c += vec3(.5, .5, .75) * pow(max(a, 0.), 260.) * .4 * uNotte;
    gl_FragColor = vec4(c, 1.); }` }));
cielo.frustumCulled = false; sc.add(cielo);

// la scena
const casa = creaCasa(); sc.add(casa);
const lampione = creaLampione(0.62, 2.72); sc.add(lampione);
sc.add(creaStaccionata([[-6.1, 1.5], [-5.1, 1.95], [-4.1, 2.25], [-3.1, 2.65], [-2.2, 3.3]]));
sc.add(creaStaccionata([[4.9, -1.75], [5.85, -1.3], [6.7, -0.6], [7.3, 0.35]]));
quercia(-5.4, -3.3, 1.35, 0.5);
quercia(2.9, -4.6, 1.2, 2.2, '#35612a', '#9db652');
quercia(8.4, -4.2, 1.25, 4.1, '#2c5628', '#8db149'); quercia(-9.6, -0.4, 1.3, 1.1, '#33602a', '#9ab74a');
betulla(5.35, -0.55, 1.0, 0.35); betulla(5.95, -1.5, 0.85, -0.3);
pino(0.5, -6.8, 1.25); pino(5.9, -6.4, 1.4); pino(-2.9, -7.8, 1.35); pino(-8.2, -6.4, 1.45);
cespuglio(1.15, -1.75, 0.85, '#f7c9d4'); cespuglio(-4.15, -0.75, 0.95, '#cfc3f4'); cespuglio(4.3, -2.7, 1.0); cespuglio(-6.4, 2.4, 0.9, '#fdf0d8'); cespuglio(6.6, 2.4, 1.0, '#f7c9d4');
// bosco lontano
for (let i = 0; i < 64; i++) { const a = Math.PI * (1.0 + (i / 63)) + (rumore(i * 1.7, 2) - 0.5) * 0.16, d = 13 + rumore(i * 3.1, 5) * 15, x = Math.cos(a) * d * 1.15, z = Math.sin(a) * d + 1.5; if (rumore(i * 5.3, 9) < 0.56) pino(x, z, 1.15 + rumore(i, 3) * 0.75, true); else quercia(x, z, 1.0 + rumore(i, 8) * 0.5, i, i % 3 ? '#35652f' : '#4c7430', i % 3 ? '#93b04a' : '#bcc258', 0.3); }
const pontile = creaPontile(); sc.add(pontile);
const lago = creaLago(); sc.add(lago);
creaMaschera();
sc.add(creaTerreno(), creaErba(q.has('leggera') ? 14000 : 26000), creaFiori(), creaSassi(), creaLegni(), creaVerde());
const animali = creaAnimali(pontile); sc.add(animali.gruppo);
sc.traverse((o) => { if (!(o as THREE.InstancedMesh).isInstancedMesh && o !== animali.gruppo && !o.userData.vivo) { o.updateMatrix(); } });

const pl: THREE.Vector3 = casa.userData.lanterna, pp: THREE.Vector3 = lampione.userData.luce;
l1.position.copy(pl).add(new THREE.Vector3(0.05, 0, 0.18)); l2.position.copy(pp); l3.position.copy(casa.localToWorld(new THREE.Vector3(1.0, 1.0, 1.75)));
LUCI.value[0].set(pp.x, pp.z, 0, 0.8); LUCI.value[1].set(casa.position.x + 0.9, casa.position.z + 1.2, 0, 0.32);

// passaggi finali: alone delle luci, sfocatura leggera in alto e in basso, curva morbida che non cambia i colori
const comp = new EffectComposer(r, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }));
const alone = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.2, 0.55, 1);
const fine = new ShaderPass({ uniforms: { tDiffuse: { value: null }, uPx: { value: new THREE.Vector2() }, uFuoco: { value: 0.46 }, uNotte: U.uNotte },
  vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = vec4(position.xy, 0., 1.); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 uPx; uniform float uFuoco, uNotte; varying vec2 vU;
  vec3 curva(vec3 c) { float x = min(c.r, min(c.g, c.b)); float o = x < .08 ? x - 6.25 * x * x : .04; c -= o; float p = max(c.r, max(c.g, c.b)); float s = .8 - .04; if (p < s) return c; float d = 1. - s; float np = 1. - d * d / (p + d - s); c *= np / p; float g = 1. - 1. / (.15 * (p - np) + 1.); return mix(c, vec3(np), g); }
  void main() { float sf = pow(smoothstep(.2, .62, abs(vU.y - uFuoco)), 1.4) * 5.; vec3 c = texture2D(tDiffuse, vU).rgb;
    if (sf > .3) { float g = 6.283 * fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584)))); for (int i = 0; i < 10; i++) { float ra = sqrt((float(i) + .5) / 10.), a = float(i) * 2.4 + g * .35; c += texture2D(tDiffuse, vU + vec2(cos(a), sin(a)) * ra * sf * uPx).rgb; } c /= 11.; }
    c = curva(c * 1.04); float l = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(l), c, 1.04);
    vec2 v = vU - .5; c *= 1. - dot(v, v) * mix(.16, .42, uNotte);
    c = mix(c * 12.92, 1.055 * pow(max(c, 0.), vec3(1. / 2.4)) - .055, step(.0031308, c)); c += (fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584)))) - .5) / 255.; gl_FragColor = vec4(c, 1.); }` });
comp.addPass(new RenderPass(sc, cam)); comp.addPass(alone); comp.addPass(fine);

// ora del giorno, sfumata da una all'altra
const A = new THREE.Color(), B = new THREE.Color();
const mc = (out: THREE.Color, a: string, b: string, k: number) => out.copy(A.set(a)).lerp(B.set(b), k);
function ora(k: number) {
  const g = GIORNO, s = SERA; U.uNotte.value = k;
  mc(sole.color, g.sole, s.sole, k); sole.intensity = THREE.MathUtils.lerp(g.forza, s.forza, k);
  const d = new THREE.Vector3(...g.dir).lerp(new THREE.Vector3(...s.dir), k).normalize(); U.uSoleDir.value.copy(d); sole.target.position.set(0, 0, 0.3); sole.position.copy(d).multiplyScalar(30).add(sole.target.position);
  mc(cieloL.color, g.cielo, s.cielo, k); mc(cieloL.groundColor, g.terra, s.terra, k); cieloL.intensity = THREE.MathUtils.lerp(g.diffusa, s.diffusa, k);
  mc(cu.uAlto.value, g.alto, s.alto, k); mc(cu.uMezzo.value, g.mezzo, s.mezzo, k); mc(cu.uBasso.value, g.basso, s.basso, k);
  mc(U.uNebbia.value, g.nebbia, s.nebbia, k); mc(U.uNebbiaSole.value, g.nebbiaSole, s.nebbiaSole, k);
  const lu = lago.userData.cielo; mc(lu.uCieloA.value, g.mezzo, s.mezzo, k); mc(lu.uCieloB.value, g.basso, s.basso, k);
  alone.strength = THREE.MathUtils.lerp(g.alone, s.alone, k); alone.threshold = THREE.MathUtils.lerp(g.soglia, s.soglia, k);
  l1.intensity = 1.7 * k; l2.intensity = 5 * k; l3.intensity = 2.4 * k;
}

const ctl = new OrbitControls(cam, tela); ctl.enableDamping = true; ctl.enablePan = false; ctl.minPolarAngle = 0.75; ctl.maxPolarAngle = 1.46; ctl.minAzimuthAngle = -0.75; ctl.maxAzimuthAngle = 0.95; ctl.rotateSpeed = 0.5;
let scala = Math.min(devicePixelRatio, 2);
function misura() {
  const w = innerWidth, h = innerHeight, alto = h > w; r.setPixelRatio(scala); r.setSize(w, h); comp.setPixelRatio(scala); comp.setSize(w, h);
  (fine.uniforms.uPx.value as THREE.Vector2).set(1 / w, 1 / h).multiplyScalar(h / 900); cam.aspect = w / h; cam.fov = alto ? 47 : 33; cam.updateProjectionMatrix();
}
function inquadra() {
  const alto = innerHeight > innerWidth; if (alto) { cam.position.set(2.0, 4.6, 13.2); ctl.target.set(0.42, 1.25, 0.1); } else { cam.position.set(1.7, 3.7, 12.6); ctl.target.set(0.2, 0.95, -0.2); }
  ctl.minDistance = 2.6; ctl.maxDistance = alto ? 16 : 14.5;
  const v = q.get('cam')?.split(',').map(Number); if (v) { cam.position.set(v[0], v[1], v[2]); ctl.target.set(v[3], v[4], v[5]); }
  ctl.update();
}
addEventListener('resize', misura); misura(); inquadra();

let notte = q.get('ora') === 'sera' ? 1 : 0, meta = notte; ora(notte);
const tasto = document.getElementById('ora') as HTMLButtonElement, scritta = document.getElementById('fps')!;
const dici = () => { tasto.textContent = meta ? '☀️ Torna giorno' : '🌙 Fai sera'; }; dici();
tasto.onclick = () => { meta = meta ? 0 : 1; dici(); };

let giri = 0;
function passo(t: number, dt: number) {
  r.shadowMap.needsUpdate = !dt || giri++ % 2 === 0; // le ombre si ridisegnano un fotogramma sì e uno no
  U.uT.value = t; animali.muovi(t, dt); animali.passi(U.uPassi.value, CERCHI.value);
  ctl.target.y = Math.max(ctl.target.y, 0.3); if (!q.get('cam')) cam.position.y = Math.max(cam.position.y, altezza(cam.position.x, cam.position.z) + 0.5);
  r.info.reset(); comp.render(dt);
}
/** per le prove: disegna un istante preciso e torna i conti */
(window as unknown as Record<string, unknown>).disegna = (t: number, k = notte) => { ora(k); for (let i = 30; i >= 0; i--) animali.muovi(t - i / 30, 1 / 30); passo(t, 0); return { ...r.info.render }; };
document.getElementById('attesa')?.remove();
if (fermo) { (window as unknown as { disegna: (t: number) => unknown }).disegna(+fermo); document.body.classList.add('fermo'); document.body.dataset.pronto = '1'; }
else {
  let prima = performance.now(), t = 0, media = 16, conta = 0, calma = 0;
  r.setAnimationLoop((ms) => {
    const vero = ms - prima, dt = Math.min(vero, 80) / 1000; prima = ms; t += dt;
    if (notte !== meta) { notte = Math.abs(meta - notte) < 0.01 ? meta : notte + Math.sign(meta - notte) * Math.min(dt * 0.45, Math.abs(meta - notte)); ora(notte * notte * (3 - 2 * notte)); }
    ctl.update(); passo(t, dt);
    // se il telefono fatica, un po' meno puntini
    if (vero < 400) media += (vero - media) * 0.05; if (++conta % 45 === 0) { scritta.textContent = Math.round(1000 / media) + ' fps'; if (conta > 120 && media > 24 && scala > 0.9 && ++calma >= 2) { calma = 0; scala *= 0.84; misura(); } }
  });
}
(window as unknown as Record<string, unknown>).scenaNuova = sc;
void LAGO;
