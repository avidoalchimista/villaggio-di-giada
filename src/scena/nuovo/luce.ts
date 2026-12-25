// La luce della scena nuova: un solo modo di illuminare e colorare, uguale per tutto (prato, foglie, casa, animali).
import * as THREE from 'three';

/** Quanti animali alla volta piegano l'erba dove camminano. */
export const PASSI = 8;

export const U = {
  uT: { value: 0 },
  uNotte: { value: 0 },
  uNebbia: { value: new THREE.Color() },
  uNebbiaSole: { value: new THREE.Color() },
  uSoleDir: { value: new THREE.Vector3(0, 1, 0) },
  /** quanto si incurva il mondo e quanta neve c'è: li decide il gioco (vedi ps1.ts) */
  uCurva: { value: 0 },
  uNeve: { value: 0 },
  /** 1 = aria che schiarisce in lontananza anche senza nebbia (solo l'angolo di prova) */
  uAria: { value: 0 },
  uMaschera: { value: null as THREE.Texture | null },
  /** chi cammina nell'erba: x, z, raggio, forza */
  uPassi: { value: Array.from({ length: PASSI }, () => new THREE.Vector4(0, 0, 1, 0)) },
  /** forza del vento (1 = brezza) */
  uForza: { value: 1 },
  /** il colore di quello che sta in ombra: fresco di giorno (la luce che resta è quella del cielo) */
  uOmbra: { value: new THREE.Color(1, 1, 1) },
  /** 0 = primavera e estate, 1 = autunno, 2 = inverno */
  uStagione: { value: 0 },
};

type Ora = {
  sole: string; forza: number; dir: [number, number, number]; cielo: string; terra: string; diffusa: number;
  alto: string; mezzo: string; basso: string; nebbia: string; nebbiaSole: string; alone: number; soglia: number; lampade: number;
};
export const GIORNO: Ora = {
  sole: '#ffe6bd', forza: 4.1, dir: [-0.5, 0.66, 0.62], cielo: '#a9cdf2', terra: '#b9a878', diffusa: 1.65,
  alto: '#5f9fdc', mezzo: '#9fcbea', basso: '#e6f0e6', nebbia: '#c3dbe2', nebbiaSole: '#f2ead0', alone: 0.1, soglia: 1, lampade: 0,
};
export const SERA: Ora = {
  sole: '#b4c0f4', forza: 2.3, dir: [0.5, 0.75, 0.36], cielo: '#97a6e6', terra: '#7a6c88', diffusa: 1.95,
  alto: '#1e2a5e', mezzo: '#4c5a9c', basso: '#c79aa6', nebbia: '#5c679f', nebbiaSole: '#8d7fa6', alone: 0.24, soglia: 1.0, lampade: 1,
};

/** Ombre morbide: assaggi a spirale girati per ogni puntino, al posto della griglia di three. */
export function ombreMorbide() {
  const c = THREE.ShaderChunk as Record<string, string>;
  const da = c.shadowmap_pars_fragment.indexOf('#if defined( SHADOWMAP_TYPE_PCF )');
  const a = c.shadowmap_pars_fragment.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )');
  if (da < 0 || a < 0) throw new Error('three ha cambiato il pezzo delle ombre');
  c.shadowmap_pars_fragment = c.shadowmap_pars_fragment.slice(0, da) + `#if defined( SHADOWMAP_TYPE_PCF )
    float giro = 6.2831 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    shadow = 0.0;
    for (int i = 0; i < 12; i++) {
      float ra = sqrt((float(i) + 0.5) / 12.0), an = float(i) * 2.39996 + giro;
      shadow += texture2DCompare(shadowMap, shadowCoord.xy + vec2(cos(an), sin(an)) * ra * shadowRadius / shadowMapSize, shadowCoord.z);
    }
    shadow /= 12.0;
    vec2 bo = smoothstep(vec2(0.5), vec2(0.42), abs(shadowCoord.xy - 0.5));
    shadow = mix(1.0, shadow, bo.x * bo.y);
  ` + c.shadowmap_pars_fragment.slice(a);
}

export const RUMORE = /* glsl */ `
float h11(float p) { p = fract(p * .1031); p *= p + 33.33; return fract(p * (p + p)); }
float h21(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float n31(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
vec3 h33(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
float rum2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
float rum3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(n31(i), n31(i + vec3(1,0,0)), f.x), mix(n31(i + vec3(0,1,0)), n31(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(n31(i + vec3(0,0,1)), n31(i + vec3(1,0,1)), f.x), mix(n31(i + vec3(0,1,1)), n31(i + vec3(1,1,1)), f.x), f.y), f.z); }
float fbm2(vec2 p) { return rum2(p) * .55 + rum2(p * 2.1 + 7.) * .3 + rum2(p * 4.3 + 3.) * .15; }
`;

/** Il colore del prato in un punto: lo usano sia il terreno sia i fili d'erba, così si fondono. */
export const COLORE_PRATO = /* glsl */ `
vec3 colorePrato(vec2 p) {
  float a = fbm2(p * .32), b = rum2(p * 1.3 + 20.);
  float au = 1. - abs(clamp(uStagione, 0., 2.) - 1.), inv = clamp(uStagione - 1., 0., 1.);
  vec3 scuro = mix(vec3(.105, .235, .045), vec3(.15, .20, .05), au), chiaro = mix(vec3(.20, .365, .085), vec3(.33, .34, .09), au), secco = mix(vec3(.38, .42, .12), vec3(.52, .40, .13), au);
  scuro = mix(scuro, vec3(.115, .195, .075), inv); chiaro = mix(chiaro, vec3(.235, .31, .125), inv); secco = mix(secco, vec3(.43, .42, .22), inv);
  vec3 c = mix(scuro, chiaro, smoothstep(.25, .75, a));
  c = mix(c, secco, smoothstep(.55, .95, b) * .38);
  return mix(c, mix(vec3(.09, .24, .085), vec3(.10, .18, .10), max(au, inv)), smoothstep(.6, .2, a) * .4);
}`;
export const PRATO = /* glsl */ `
uniform sampler2D uMaschera;
vec4 maschera(vec2 p) { return texture2D(uMaschera, p / 40.0 + 0.5); }
` + COLORE_PRATO;

/** L'aria del villaggio: un velo appena accennato sul bosco, poi la nebbia vera solo al confine. */
export const ARIA = /* glsl */ `
#ifdef USE_FOG
float ARIA(float d) { return max(smoothstep(fogNear, fogFar, d), .24 * smoothstep(12., fogNear + 6., d)); }
#endif
`;

const VENTO = /* glsl */ `
vec3 vento(vec3 p, float quanto) {
  float raffica = .55 + .45 * sin(uT * .35 + p.x * .12 + p.z * .08);
  float f = uT * 1.5 + p.x * .75 + p.z * .5;
  return vec3(sin(f) * .7 + sin(f * 2.4 + p.y) * .3, -abs(sin(f)) * .12, cos(f * .8) * .45) * quanto * raffica * uForza;
}
// chi passa scosta foglie e fiori: p = il punto, alto = quanto sta sopra la radice (chi è basso si muove meno), quanto = quanto cede
vec3 scosta(vec3 p, float alto, float quanto) {
  vec3 s = vec3(0.); float su = clamp(alto * 2.6, 0., 1.) * smoothstep(1.7, 1.1, alto);
  for (int i = 0; i < ${PASSI}; i++) if (uPassi[i].w > 0.) { vec2 v = p.xz - uPassi[i].xy; float d = length(v), k = smoothstep(uPassi[i].z * 1.7, uPassi[i].z * .3, d) * su * quanto; s.xz += v / (d + .02) * k; s.y -= k * .45; }
  return s;
}`;

export type Opzioni = {
  colore?: THREE.ColorRepresentation; coloriVertice?: boolean; lati?: THREE.Side; mappa?: THREE.Texture;
  /** quanto la luce gira attorno alla forma (1 = morbidissima) */
  morbido?: number;
  /** quanta luce passa attraverso (foglie, petali, orecchie) */
  passa?: number;
  /** disegno della superficie, in glsl: può cambiare `c` (colore) e `rilievo` (altezza) usando vMondo e vLocale */
  grana?: string;
  /** glsl in cima e nel vertice: cambia `transformed`, può usare `mondo` in `dopo` */
  testaV?: string; prima?: string; dopo?: string; normale?: string; progetta?: string;
  testaF?: string;
  /** glsl appena prima della nebbia: cambia gl_FragColor.rgb */
  fine?: string;
  forzaRilievo?: number;
  /** quanta neve si posa sopra (0 = niente) */
  neve?: number;
  normaleFissa?: boolean; copertura?: boolean; terra?: boolean;
  uniformi?: Record<string, { value: unknown }>;
};
const PROGRAMMI = new Map<string, string>();

export function materiale(o: Opzioni) {
  const m = new THREE.MeshLambertMaterial({ color: o.colore ?? '#ffffff', vertexColors: !!o.coloriVertice, side: o.lati ?? THREE.FrontSide, map: o.mappa ?? null });
  if (o.copertura) { m.alphaToCoverage = true; m.alphaTest = 0.02; }
  // due materiali con gli stessi pezzi di glsl usano lo stesso programma: compilarne uno a testa costa moltissimo
  const pezzi = JSON.stringify([o.morbido, o.passa, o.grana, o.testaV, o.prima, o.dopo, o.normale, o.progetta, o.testaF, o.fine, o.forzaRilievo, o.neve, o.normaleFissa, o.copertura, o.terra]);
  let chiave = PROGRAMMI.get(pezzi); if (!chiave) PROGRAMMI.set(pezzi, (chiave = 'nuovo-' + PROGRAMMI.size));
  m.customProgramCacheKey = () => chiave;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U, o.uniformi);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
        uniform float uT; uniform float uCurva; uniform vec4 uPassi[${PASSI}]; uniform float uForza; uniform float uStagione; uniform float uNeve; varying vec3 vMondo; varying vec3 vLocale;
        ${RUMORE}${VENTO}${o.testaV ?? ''}`)
      .replace('#include <beginnormal_vertex>', o.normale ?? '#include <beginnormal_vertex>')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvLocale = position;\n${o.prima ?? ''}`)
      .replace('#include <project_vertex>', `
        vec4 mondo = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          mondo = instanceMatrix * mondo;
        #endif
        mondo = modelMatrix * mondo;
        ${o.dopo ?? ''}
        vMondo = mondo.xyz;
        vec4 mvPosition = viewMatrix * mondo;
        ${o.progetta ?? ''}
        mvPosition.y -= mvPosition.z * mvPosition.z * uCurva;
        gl_Position = projectionMatrix * mvPosition;
        vViewPosition = -mvPosition.xyz;`)
      .replace('#include <worldpos_vertex>', 'vec4 worldPosition = mondo;');
    const luce = (THREE.ShaderChunk as Record<string, string>).lights_lambert_pars_fragment.replace(
      'float dotNL = saturate( dot( geometryNormal, directLight.direction ) );\n\tvec3 irradiance = dotNL * directLight.color;', `
      float nl = dot(geometryNormal, directLight.direction);
      float dotNL = saturate((nl + ${(o.morbido ?? 0.3).toFixed(2)}) / ${(1 + (o.morbido ?? 0.3)).toFixed(2)});
      float contro = pow(saturate(dot(geometryViewDir, -directLight.direction) * .5 + .5), 3.0);
      // dove la luce finisce il colore si scalda un poco, come sulla pelle e sulle foglie
      vec3 irradiance = directLight.color * (dotNL * mix(vec3(1., .86, .76), vec3(1.), smoothstep(0., .5, dotNL)) + ${(o.passa ?? 0).toFixed(2)} * contro * vec3(1., 1.05, .6));`);
    if (!luce.includes('contro')) throw new Error('three ha cambiato la luce lambert');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform float uT; uniform float uNotte; uniform float uNeve; uniform float uAria; uniform float uStagione; uniform vec3 uOmbra; uniform vec4 uPassi[${PASSI}]; uniform vec3 uNebbia; uniform vec3 uNebbiaSole; uniform vec3 uSoleDir; varying vec3 vMondo; varying vec3 vLocale;
        ${RUMORE}${o.testaF ?? ''}`)
      .replace('#include <fog_pars_fragment>', '#include <fog_pars_fragment>\n' + ARIA)
      .replace('#include <lights_lambert_pars_fragment>', luce)
      .replace('#include <alphatest_fragment>', `
        float rilievo = 0.0;
        { vec3 c = diffuseColor.rgb;
          ${o.grana ?? ''}
          ${o.neve ? `if (uNeve > .001) { vec3 nm = inverseTransformDirection(normalize(vNormal), viewMatrix); c = mix(c, vec3(.82, .87, .95), uNeve * smoothstep(.1, .75, nm.y) * ${o.neve.toFixed(2)}); }` : ''}
          ${o.terra === false ? '' : 'c *= mix(.62, 1., smoothstep(-.05, .4, vMondo.y));'}
          diffuseColor.rgb = c; }
        #include <alphatest_fragment>`)
      .replace('#include <normal_fragment_begin>', (o.normaleFissa ? 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;' : '#include <normal_fragment_begin>')
        + (o.forzaRilievo ? `
        { vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition); vec3 r1 = cross(py, normal), r2 = cross(normal, px);
          float det = dot(px, r1); float s = det < 0. ? -1. : 1.;
          vec3 gr = s * (dFdx(rilievo) * r1 + dFdy(rilievo) * r2) * ${o.forzaRilievo.toFixed(4)};
          float quanto = 1. / (1. + 60. * length(fwidth(vMondo)));
          normal = normalize(max(abs(det), 1e-9) * normal - gr * quanto * faceDirection); }` : ''))
      .replace('#include <fog_fragment>', `
        ${o.fine ?? ''}
        #ifdef USE_SHADOWMAP
          gl_FragColor.rgb *= mix(uOmbra, vec3(1.), ombraSole);
        #endif
        #ifdef USE_FOG
          gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, ARIA(vFogDepth));
        #else
        if (uAria > .5) { // bordo di luce del cielo, appena accennato, e aria che schiarisce in lontananza
          vec3 vd = normalize(cameraPosition - vMondo);
          float lontano = length(vMondo.xz - vec2(0., 0.));
          float neb = 1. - exp(-pow(max(lontano - 9., 0.) * .031, 1.35));
          float versoSole = pow(max(dot(-vd, normalize(uSoleDir * vec3(1., .35, 1.))), 0.), 3.);
          gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(uNebbia, uNebbiaSole, versoSole * .7), clamp(neb, 0., .96)); }
        #endif`);
  };
  return m;
}

const GIA = new Map<string, THREE.MeshLambertMaterial>();
/** Come materiale(), ma chi chiede le stesse cose riceve lo stesso materiale (per pezzi che non lo cambiano mai). */
export function condiviso(o: Omit<Opzioni, 'mappa' | 'uniformi'>) {
  const k = JSON.stringify(o); let m = GIA.get(k); if (!m) GIA.set(k, (m = materiale(o))); return m;
}

/** Grane ripetute su più cose. */
export const GRANA = {
  legno: /* glsl */ `
    { vec3 q = vLocale; float v = rum3(vec3(q.x * 26., q.y * 2.2, q.z * 26.) + 3.) * .6 + rum3(vec3(q.x * 60., q.y * 5., q.z * 60.)) * .4;
      c *= .78 + .42 * v; c = mix(c, c * vec3(1.12, 1.0, .82), rum3(vMondo * 2.)); rilievo = v; }`,
  legnoX: /* glsl */ `
    { vec3 q = vLocale; float v = rum3(vec3(q.x * 2.2, q.y * 26., q.z * 26.) + 3.) * .6 + rum3(vec3(q.x * 5., q.y * 60., q.z * 60.)) * .4;
      c *= .78 + .42 * v; rilievo = v; }`,
  pietra: /* glsl */ `
    { float v = rum3(vMondo * 9.) * .6 + rum3(vMondo * 24.) * .4; c *= .74 + .5 * v; rilievo = v;
      c = mix(c, vec3(.16, .24, .06), smoothstep(.52, .8, rum3(vMondo * 3.4) + normalize(cross(dFdx(vMondo), dFdy(vMondo))).y * .25) * .3); }`,
  intonaco: /* glsl */ `
    { float v = rum3(vMondo * vec3(3., 4.5, 3.)) * .6 + rum3(vMondo * 13.) * .4; c *= .86 + .24 * v; rilievo = v;
      c = mix(c, c * vec3(.93, .82, .66), smoothstep(.45, .8, rum3(vMondo * 1.4 + 5.)) * .55); }`,
};
