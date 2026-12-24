// Effetti grafici "da cartone vivo" (dicembre 2026, idea del reel sui prompt per il realismo):
// - vento: piante, erba e canne ondeggiano (nel vertex shader, quindi funziona anche sui lotti uniti)
// - luce nelle foglie: controsole le chiome si illuminano da dietro
// - laghetto vivo: schiuma che respira lungo la riva, cerchi nell'acqua, riflessi tremolanti (caustiche)
// - rilievi: i disegni di muri, legno, tegole e cortecce diventano anche un leggero rilievo
// - alone delle luci la sera (bloom) ed effetto miniatura (tilt-shift): passaggi a tutto schermo
// - raggi di sole all'alba e al tramonto; in certe serate lucine nell'aria, in certe albe nebbiolina
// Con "Grafica leggera" (Altro) restano solo vento e laghetto, che non costano quasi niente.
import * as THREE from 'three';

const CHIAVE = 'villaggio-grafica';
/** 'piena' (di solito) o 'leggera' (per telefoni che faticano). Si legge una volta all'avvio. */
export const GRAFICA = {
  piena: (() => { try { return localStorage.getItem(CHIAVE) !== 'leggera'; } catch { return true; } })(),
};
export function impostaGraficaLeggera(leggera: boolean) {
  try { localStorage.setItem(CHIAVE, leggera ? 'leggera' : 'piena'); } catch { /* pazienza */ }
}

/** Valori comuni a tutti i materiali: la scena li aggiorna a ogni fotogramma. */
export const EFFETTI = {
  tempo: 0,
  /** forza del vento (1 = brezza, 2-3 = giornata di vento o temporale) */
  vento: 1,
  /** quanto si illuminano le foglie controsole (0 di notte o col cielo coperto) */
  luceFoglie: 0,
  /** riflessi tremolanti nel laghetto (più forti col sole) */
  luceAcqua: 1,
  /** direzione del sole vista dalla telecamera */
  soleVista: new THREE.Vector3(0, 1, 0),
};

/** Le uniform da aggiungere a uno shader (stesso oggetto per tutti: un solo aggiornamento). */
export function uniformEffetti(shader: THREE.WebGLProgramParametersWithUniforms, vento: number) {
  shader.uniforms.uEffT = { get value() { return EFFETTI.tempo; } } as THREE.IUniform;
  shader.uniforms.uEffVento = { get value() { return EFFETTI.vento; } } as THREE.IUniform;
  shader.uniforms.uEffFoglie = { get value() { return EFFETTI.luceFoglie; } } as THREE.IUniform;
  shader.uniforms.uEffAcqua = { get value() { return EFFETTI.luceAcqua; } } as THREE.IUniform;
  shader.uniforms.uEffSole = { get value() { return EFFETTI.soleVista; } } as THREE.IUniform;
  shader.uniforms.uPianta = { value: vento };
}

export const EFFETTI_PARS = `
uniform float uEffT; uniform float uEffVento; uniform float uEffFoglie; uniform float uEffAcqua; uniform vec3 uEffSole; uniform float uPianta;
`;

/**
 * Vento: sposta i vertici nel mondo, di più in alto (la base resta ferma), con due onde
 * che dipendono dal punto: così ogni pianta si muove per conto suo e non tutte insieme.
 */
export const VENTO_GLSL = `
if (uPianta > 0.0) {
  vec4 wv = modelMatrix * vec4(transformed, 1.0);
  float hh = clamp(wv.y, 0.0, 4.0);
  float fase = uEffT * (1.2 + 0.4 * uEffVento) + wv.x * 0.7 + wv.z * 0.5;
  vec3 spinta = vec3(sin(fase) * 0.7 + sin(fase * 2.3 + 1.0) * 0.3, 0.0, cos(fase * 0.8) * 0.45) * hh * 0.045 * uEffVento * uPianta;
  float s2 = max(dot(modelMatrix[0].xyz, modelMatrix[0].xyz), 1e-4);
  transformed += (transpose(mat3(modelMatrix)) * spinta) / s2;
}
`;

/** Luce che passa attraverso le foglie quando si guarda verso il sole. */
export const FOGLIE_GLSL = `
if (uPianta > 0.0 && uEffFoglie > 0.0) {
  float contro = pow(max(dot(normalize(-vViewPosition), uEffSole), 0.0), 3.0);
  gl_FragColor.rgb += vec3(0.5, 0.62, 0.18) * contro * uEffFoglie;
}
`;

/** Laghetto: coordinate della forma del lago (uv della ShapeGeometry: restano anche nei lotti). */
export const ACQUA_VERT = `vLago = uv;`;
export const ACQUA_FRAG = `
{
  vec2 p = vLago;
  vec2 q = vec2(p.x / 2.4, p.y / 1.6);
  float th = atan(-q.y, q.x);
  float riva = 1.0 + sin(th * 3.0 + 0.6) * 0.07 + cos(th * 5.0) * 0.04;
  float rr = length(q) / riva; // 0 al centro, 1 sulla riva
  float t = uEffT;
  // schiuma: una riga bianca che respira lungo il bordo, a pezzetti
  float onda = 0.5 + 0.5 * sin(t * 1.4 + th * 9.0) * sin(t * 0.8 - th * 5.0);
  float pezzi = 0.6 + 0.4 * step(0.35, fract(sin(floor(th * 38.0) * 12.9898) * 43758.5453));
  float schiuma = smoothstep(0.9 - 0.06 * onda, 0.985, rr) * pezzi;
  // riflessi tremolanti (caustiche): linee chiare che si intrecciano e scorrono piano
  vec2 c1 = p * 3.2 + vec2(t * 0.22, t * 0.15);
  float v = sin(c1.x + sin(c1.y * 1.3 + t * 0.9)) + sin(c1.y * 1.1 + sin(c1.x * 0.9 - t * 0.7));
  float cau = pow(max(1.0 - abs(v) * 0.5, 0.0), 7.0);
  // cerchi nell'acqua: tre anelli che nascono in punti diversi, si allargano e spariscono
  float cerchi = 0.0;
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float per = 3.2 + fi * 1.1;
    float tt = (t + fi * 1.9) / per;
    float n = floor(tt), f = fract(tt);
    vec2 cc = vec2(fract(sin(n * 12.9 + fi * 7.1) * 43758.5) - 0.5, fract(sin(n * 78.2 + fi * 3.3) * 43758.5) - 0.5) * vec2(2.6, 1.6);
    float d = length(p - cc);
    cerchi += smoothstep(0.028, 0.0, abs(d - f * 0.65)) * (1.0 - f) * step(rr, 0.85);
  }
  float dentro = 1.0 - schiuma;
  gl_FragColor.rgb += vec3(0.55, 0.8, 1.0) * cau * 0.16 * uEffAcqua * dentro;
  gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.93, 0.97, 1.0), cerchi * 0.45 * dentro);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.97, 0.98, 1.0), schiuma * 0.8);
}
`;

// ---------- passaggi a tutto schermo e cose che fluttuano ----------

/** Un numero "a caso" ma sempre uguale per lo stesso giorno (così la serata speciale non sparisce riaprendo). */
function casoDelGiorno(data: Date, sale: number) {
  const n = data.getFullYear() * 400 + data.getMonth() * 32 + data.getDate() + sale * 977;
  const x = Math.sin(n * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

/** Certe sere d'estate (maggio-settembre, una ogni 5 giorni circa) l'aria si riempie di lucine calde. */
export function seraDiLucine(data: Date) {
  const m = data.getMonth();
  return m >= 4 && m <= 8 && casoDelGiorno(data, 1) < 0.2;
}
/** Certe albe d'autunno e d'inverno (ottobre-febbraio, una ogni 5 giorni circa) c'è la nebbiolina sul prato. */
export function albaConNebbiolina(data: Date) {
  const m = data.getMonth();
  return (m >= 9 || m <= 1) && casoDelGiorno(data, 2) < 0.2;
}

function texCanvas(l: number, a: number, disegna: (c: CanvasRenderingContext2D) => void) {
  const cv = document.createElement('canvas');
  cv.width = l; cv.height = a;
  disegna(cv.getContext('2d')!);
  return new THREE.CanvasTexture(cv);
}

/** Raggi di sole: fasci leggeri che scendono dal sole verso il prato, all'alba e al tramonto. */
export class Raggi {
  gruppo = new THREE.Group();
  private fasci: THREE.Mesh[] = [];
  private mat: THREE.MeshBasicMaterial;
  private static POSTI = [[-3.5, -4.0, 1.2], [-1.2, -5.0, 0.8], [1.8, -4.6, 1.0], [4.2, -3.6, 0.7], [-5.6, -2.0, 0.9], [6.0, -1.4, 1.1]];
  constructor() {
    const tx = texCanvas(64, 256, (c) => {
      const gv = c.createLinearGradient(0, 0, 0, 256);
      gv.addColorStop(0, 'rgba(255,255,255,0)'); gv.addColorStop(0.25, 'rgba(255,255,255,0.9)'); gv.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = gv; c.fillRect(0, 0, 64, 256);
      const gh = c.createLinearGradient(0, 0, 64, 0);
      gh.addColorStop(0, 'rgba(0,0,0,1)'); gh.addColorStop(0.5, 'rgba(0,0,0,0)'); gh.addColorStop(1, 'rgba(0,0,0,1)');
      c.globalCompositeOperation = 'destination-out'; c.fillStyle = gh; c.fillRect(0, 0, 64, 256);
    });
    this.mat = new THREE.MeshBasicMaterial({ color: '#ffe2b0', map: tx, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
    for (const [, , w] of Raggi.POSTI) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 12), this.mat);
      m.raycast = () => {};
      m.renderOrder = 5;
      this.fasci.push(m);
      this.gruppo.add(m);
    }
    this.gruppo.visible = false;
  }
  /** forza 0-1 (0 = spenti); centro = il punto che si guarda; dir = direzione del sole. */
  passo(forza: number, centro: THREE.Vector3, dir: THREE.Vector3, cam: THREE.Camera, colore: THREE.Color) {
    this.gruppo.visible = forza > 0.01;
    if (!this.gruppo.visible) return;
    this.mat.opacity = forza * 0.2;
    this.mat.color.copy(colore);
    const versoCam = new THREE.Vector3(), x = new THREE.Vector3(), base = new THREE.Matrix4();
    this.fasci.forEach((m, i) => {
      const [px, pz] = Raggi.POSTI[i];
      m.position.set(centro.x + px, 0, centro.z + pz).addScaledVector(dir, 6);
      // il fascio va nella direzione del sole e gira la faccia verso chi guarda
      versoCam.copy(cam.position).sub(m.position);
      versoCam.addScaledVector(dir, -versoCam.dot(dir)).normalize();
      x.crossVectors(dir, versoCam);
      m.quaternion.setFromRotationMatrix(base.makeBasis(x, dir, versoCam));
    });
  }
}

/** Lucine calde nell'aria (certe sere d'estate) e nebbiolina bassa (certe albe): solo intorno a dove si guarda. */
export class Atmosfera {
  gruppo = new THREE.Group();
  private punti: THREE.Points;
  private base: Float32Array;
  private veli: THREE.Mesh[] = [];
  constructor() {
    const n = 140;
    this.base = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) this.base.set([(Math.random() - 0.5) * 16, 0.3 + Math.random() * 2.4, (Math.random() - 0.5) * 12], i * 3);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const tx = texCanvas(32, 32, (c) => {
      const gr = c.createRadialGradient(16, 16, 0, 16, 16, 16);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = gr; c.fillRect(0, 0, 32, 32);
    });
    this.punti = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.12, map: tx, color: '#ffe08a', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.punti.frustumCulled = false;
    this.punti.raycast = () => {};
    this.gruppo.add(this.punti);
    const nebbia = texCanvas(256, 256, (c) => {
      c.fillStyle = '#000'; c.fillRect(0, 0, 256, 256);
      let s = 3; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
      for (let i = 0; i < 30; i++) {
        const x = r() * 256, y = r() * 256, rr = 25 + r() * 45;
        const g2 = c.createRadialGradient(x, y, 0, x, y, rr);
        g2.addColorStop(0, 'rgba(255,255,255,0.5)'); g2.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = g2; c.fillRect(0, 0, 256, 256);
      }
      const bordo = c.createRadialGradient(128, 128, 60, 128, 128, 128);
      bordo.addColorStop(0, 'rgba(0,0,0,0)'); bordo.addColorStop(1, 'rgba(0,0,0,1)');
      c.fillStyle = bordo; c.fillRect(0, 0, 256, 256);
    });
    for (let i = 0; i < 3; i++) {
      const v = new THREE.Mesh(new THREE.PlaneGeometry(26, 20), new THREE.MeshBasicMaterial({ color: '#f4f6fb', alphaMap: nebbia, transparent: true, opacity: 0, depthWrite: false, fog: false }));
      v.rotation.x = -Math.PI / 2;
      v.raycast = () => {};
      v.renderOrder = 4 + i;
      this.veli.push(v);
      this.gruppo.add(v);
    }
  }
  /** lucine e nebbia: 0-1 ciascuna. */
  passo(t: number, centro: THREE.Vector3, lucine: number, nebbia: number) {
    this.punti.visible = lucine > 0.01;
    if (this.punti.visible) {
      (this.punti.material as THREE.PointsMaterial).opacity = lucine;
      const a = this.punti.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < a.count; i++) {
        const b = i * 3;
        a.setXYZ(i, centro.x + this.base[b] + Math.sin(t * 0.4 + i) * 0.35, this.base[b + 1] + Math.sin(t * 0.7 + i * 1.7) * 0.18, centro.z + this.base[b + 2] + Math.cos(t * 0.35 + i) * 0.35);
      }
      a.needsUpdate = true;
    }
    this.veli.forEach((v, i) => {
      v.visible = nebbia > 0.01;
      if (!v.visible) return;
      (v.material as THREE.MeshBasicMaterial).opacity = nebbia * (0.12 - i * 0.025);
      v.position.set(centro.x + Math.sin(t * 0.05 + i) * 1.5, 0.08 + i * 0.12, centro.z + Math.cos(t * 0.04 + i * 2) * 1.2);
    });
  }
}
