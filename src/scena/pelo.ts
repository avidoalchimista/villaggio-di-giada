// Pelo, piume e manto degli animali (provati in anteprima-pelo.html, approvati da Avido il 2026-12-24).
// - pelo: copie della pelle spinte in fuori a strati (shell fur), ogni strato con meno peli; si piega col vento;
// - piume: strati di piume a goccia sovrapposte come tegole, più un disegno a scaglie;
// - manto vellutato (maiale, mucca, cavallo): luce morbida sui bordi.
// Occhi, sopracciglia, naso, bocca e la pelle sotto i vestiti restano puliti. Con "Grafica leggera" non c'è niente.
import * as THREE from 'three';
import { EFFETTI, GRAFICA } from './effetti';
import { GUSCI } from './ps1';

type Tipo = 'pelo' | 'piume' | 'aculei' | 'corto';
const TIPO: Record<string, Tipo> = {
  volpe: 'pelo', tasso: 'pelo', lepre: 'pelo', scoiattolo: 'pelo', daino: 'pelo', asino: 'pelo',
  riccio: 'pelo', uccellino: 'piume', papera: 'piume', corvo: 'piume',
  maiale: 'corto', mucca: 'corto', cavallo: 'corto',
};


/** Copia del materiale della pelle con un pezzo di shader in più (il materiale vero resta com'è). */
const giaFatti = new Map<string, THREE.Material>();
function ritocca(base: THREE.Material, chiave: string, f: (sh: any) => void) {
  const id = base.uuid + chiave;
  const c = giaFatti.get(id);
  if (c) return c;
  const m = (base as THREE.MeshToonMaterial).clone();
  const prima = (base as any).onBeforeCompile, vecchia = (base as any).customProgramCacheKey?.bind(base);
  m.onBeforeCompile = (sh: any, rr: any) => {
    prima?.call(m, sh, rr);
    sh.uniforms.uT = { get value() { return EFFETTI.tempo; } };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPP; varying vec3 vPN; uniform float uT;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPP = position; vPN = normal;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPP; varying vec3 vPN; uniform float uT; const vec3 uSoleV = vec3(-0.46, 0.76, 0.46);\n' + RUMORE);
    f(sh);
  };
  m.customProgramCacheKey = () => (vecchia ? vecchia() : '') + '-' + chiave;
  giaFatti.set(id, m);
  return m;
}

const RUMORE = `
float h31(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
`;

/** PELO A STRATI (shell fur): copie del corpo spinte in fuori, ogni strato con meno peli; radice scura, punta chiara. */
function strato(base: THREE.Material, i: number, n: number, lunghezza: number, densita: number, aculei: boolean, testa: number) {
  const k = (i + 1) / n;
  return ritocca(base, `strato-${i}-${n}-${lunghezza}-${densita}-${aculei}-${testa}`, (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vTesta; varying float vViso; attribute float aTesta; attribute float aViso; attribute float aVestito;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      // sulla testa pelo più corto; attorno a occhi, sopracciglia, naso e bocca, e sotto i vestiti, niente pelo
      vTesta = aTesta; vViso = max(aViso, aVestito);
      float corto = (1.0 - vTesta * 0.55) * (1.0 - vViso);
      // il pelo si piega col vento e verso il basso (peso), di più in punta
      float kk = ${k.toFixed(3)};
      vec3 piega = vec3(sin(uT * 2.0 + position.y * 6.0 + position.x * 4.0) * 0.6, -0.8, cos(uT * 1.6 + position.z * 5.0) * 0.4);
      transformed += (normalize(normal) * ${lunghezza.toFixed(4)} * kk + piega * ${lunghezza.toFixed(4)} * kk * kk * 0.45) * corto;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vTesta; varying float vViso;')
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      {
        float kk = ${k.toFixed(3)};
        if (vViso > 0.3) discard;
        vec3 cella = floor(vPP * ${densita.toFixed(1)});
        float pelo = h31(cella);
        // ogni pelo si assottiglia salendo: al centro della cella c'è ancora, ai bordi no
        vec3 f = fract(vPP * ${densita.toFixed(1)}) - 0.5;
        float raggio = ${aculei ? '0.42 * (1.0 - kk)' : '0.55 * (1.0 - kk * 0.6)'};
        ${aculei ? 'if (vPN.y < -0.15 || vPP.z > 0.25) discard;' : ''}
        if (kk > 0.15 && (pelo < kk * ${aculei ? '0.55' : '0.8'} || length(f) > raggio + 0.2)) discard;
      }`)
      .replace('#include <fog_fragment>', `
      { float kk = ${k.toFixed(3)};
        // ombra dentro il pelo: alla radice più scuro, in punta più chiaro
        // più profondo = più buio; e il lato lontano dal sole resta in ombra dentro il pelo
        float lato = 0.5 + 0.5 * dot(normalize(vPN), normalize(vec3(-3.0, 5.0, 4.0)));
        gl_FragColor.rgb *= mix(0.55, 1.1, kk) * mix(0.82, 1.04, lato * (0.4 + 0.6 * kk));
        ${aculei ? 'gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.93, 0.88, 0.78), kk * kk * 0.7);' : ''} }
      #include <fog_fragment>`);
  });
}

/** PIUME A SCAGLIE + riflesso colorato sulle piume scure (iridescenza). */
function piume(base: THREE.Material, testa: number) {
  return ritocca(base, 'piume-' + testa, (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vTesta; attribute float aTesta;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvTesta = aTesta;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vTesta;').replace('#include <fog_fragment>', `
      {
        // scaglie sovrapposte, in file come tegole, più grandi in basso (ali e fianchi)
        float ang = atan(vPP.x, vPP.z);
        vec2 u = vec2(ang * 5.0, vPP.y * 11.0);
        u.x += floor(u.y) * 0.5;
        vec2 f = fract(u) - vec2(0.5, 0.0);
        float d = length(f * vec2(1.0, 1.25));
        float bordo = smoothstep(0.42, 0.5, d) * (1.0 - smoothstep(0.5, 0.6, d));
        float corpo = 1.0 - smoothstep(0.3, 0.7, vTesta);
        gl_FragColor.rgb *= 1.0 - bordo * 0.14 * corpo;
        gl_FragColor.rgb *= 1.0 + (0.08 * smoothstep(0.5, 0.0, d) - 0.04) * corpo;
        // iridescenza: sulle piume scure un riflesso che cambia colore con l'angolo
        float scuro = 1.0 - smoothstep(0.15, 0.45, dot(gl_FragColor.rgb, vec3(0.333)));
        float fr = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 2.0);
        vec3 iri = 0.5 + 0.5 * cos(6.2831 * (fr * 1.3 + vec3(0.0, 0.33, 0.67)));
        gl_FragColor.rgb += iri * scuro * fr * 0.22;
      }
      #include <fog_fragment>`);
  });
}

/** PIUME A STRATI: ogni piuma è una lingua arrotondata che si alza dal corpo e punta in giù, sovrapposta a quella sotto. */
function piumaStrato(base: THREE.Material, i: number, n: number) {
  const k = (i + 1) / n;
  return ritocca(base, `piuma-${i}-${n}`, (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vTesta; varying float vViso; varying float vGamba; attribute float aTesta; attribute float aViso; attribute float aGamba; attribute float aVestito;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vTesta = aTesta; vViso = max(aViso, aVestito); vGamba = aGamba;
      transformed += (normalize(normal) * 0.016 * ${k.toFixed(3)} + vec3(0.0, -0.012, 0.0) * ${(k * k).toFixed(3)}) * (1.0 - vTesta * 0.6) * (1.0 - vViso);`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vTesta; varying float vViso; varying float vGamba;')
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      {
        if (vViso > 0.3) discard;
        float kk = ${k.toFixed(3)};
        float ang = atan(vPP.x, vPP.z);
        float sc = mix(1.0, 1.8, vTesta);            // in testa piume più piccole
        vec2 u = vec2(ang * 3.6 * sc, vPP.y * 17.0 * sc);
        u.x += floor(u.y) * 0.5;
        vec2 f = fract(u) - vec2(0.5, 0.0);
        float j = h31(vec3(floor(u), 3.0));
        if (vGamba > 0.5) discard;
        f.x += (j - 0.5) * 0.25; f.y += (h31(vec3(floor(u), 7.0)) - 0.5) * 0.2;
        // la piuma è una goccia: larga in basso (punta libera), stretta in alto (sotto la piuma vicina)
        float largo = (0.42 + 0.12 * j) * (1.0 - kk * 0.35) * mix(0.45, 1.0, 1.0 - f.y);
        if (abs(f.x) > largo || f.y > 0.9 - kk * 0.3) discard;
      }`)
      .replace('#include <fog_fragment>', `
      {
        float kk = ${k.toFixed(3)};
        float ang = atan(vPP.x, vPP.z);
        float sc = mix(1.0, 1.8, vTesta);
        vec2 u = vec2(ang * 3.6 * sc, vPP.y * 17.0 * sc);
        u.x += floor(u.y) * 0.5;
        vec2 f = fract(u) - vec2(0.5, 0.0);
        float j = h31(vec3(floor(u), 3.0));
        f.x += (j - 0.5) * 0.25;
        // rachide (la linea al centro), barbe striate, bordo più chiaro, ogni piuma un filo diversa
        float rachide = 1.0 - smoothstep(0.0, 0.035, abs(f.x));
        float barbe = 0.5 + 0.5 * sin((f.y * 40.0 - abs(f.x) * 30.0));
        gl_FragColor.rgb *= mix(0.72, 1.05, kk) * (0.93 + 0.12 * j) * (1.0 - rachide * 0.18) * (0.95 + 0.05 * barbe);
        gl_FragColor.rgb *= 1.0 + smoothstep(0.3, 0.46, abs(f.x)) * 0.1;
      }
      #include <fog_fragment>`);
  });
}

/** MANTO VELLUTATO (velvet sheen) per pelo corto e pelle: luce morbida e opaca sui bordi verso il sole, orecchie rosate controluce. */
function velluto(base: THREE.Material) {
  return ritocca(base, 'velluto', (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <fog_fragment>', `
      {
        vec3 V = normalize(vViewPosition);
        float bordo = pow(1.0 - abs(dot(V, normal)), 3.0);
        float luce = 0.4 + 0.6 * max(dot(normal, uSoleV), 0.0);
        gl_FragColor.rgb += gl_FragColor.rgb * bordo * luce * 0.55;
        // pelle sottile (orecchie, muso): controluce diventa rosata
        float contro = pow(max(dot(-V, uSoleV), 0.0), 2.0);
        gl_FragColor.rgb += vec3(0.9, 0.35, 0.3) * contro * bordo * 0.35;
        // grana finissima del pelo corto
        gl_FragColor.rgb *= 0.97 + 0.06 * h31(floor(vPP * 220.0));
      }
      #include <fog_fragment>`);
  });
}

/** BORDO MORBIDO (fuzzy silhouette): il contorno scuro diventa sfilacciato come un peluche. */
let _bordo: THREE.Material | null = null;
function bordoMorbido(guscio: THREE.SkinnedMesh) {
  const base = guscio.material as THREE.Material;
  if (!_bordo) {
    const m = base.clone();
    const prima = (base as any).onBeforeCompile;
    m.onBeforeCompile = (sh: any, rr: any) => {
      prima?.call(m, sh, rr);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPP = position;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPP;\n' + RUMORE)
        .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (h31(floor(vPP * 70.0)) < 0.45) discard;');
    };
    m.customProgramCacheKey = () => 'contorno-morbido';
    _bordo = m;
  }
  guscio.material = _bordo;
}

/** Quanto ogni punto è occhio, sopracciglio, naso o bocca, o ci sta vicino (lì niente pelo). */
function segnaViso(g: THREE.BufferGeometry) {
  const pos = g.attributes.position, pz = g.attributes.pezzo, te = g.attributes.aTesta;
  const n = pos.count, at = new Float32Array(n);
  const punti: number[] = [];
  for (let i = 0; i < n; i++) {
    const r = pz ? pz.getX(i) : 0;
    if (r > 0 && r < 0.12 && te.getX(i) > 0.5) { at[i] = 1; punti.push(pos.getX(i), pos.getY(i), pos.getZ(i)); }
  }
  const vicino = griglia(punti, 0.045);
  for (let i = 0; i < n; i++) {
    if (at[i] || (pz && pz.getX(i) > 0)) continue;
    at[i] = 1 - THREE.MathUtils.smoothstep(vicino(pos.getX(i), pos.getY(i), pos.getZ(i)), 0.015, 0.045);
  }
  g.setAttribute('aViso', new THREE.BufferAttribute(at, 1));
}

/** Dove la pelle sta sotto un vestito: lì niente pelo (altrimenti buca la stoffa). */
function segnaVestiti(g: THREE.BufferGeometry, vestiti: THREE.BufferGeometry[]) {
  const punti: number[] = [];
  for (const v of vestiti) { const p = v.attributes.position; for (let i = 0; i < p.count; i++) punti.push(p.getX(i), p.getY(i), p.getZ(i)); }
  const pos = g.attributes.position, at = new Float32Array(pos.count);
  if (punti.length) {
    const vicino = griglia(punti, 0.06);
    for (let i = 0; i < pos.count; i++) at[i] = vicino(pos.getX(i), pos.getY(i), pos.getZ(i)) < 0.06 ? 1 : 0;
  }
  g.setAttribute('aVestito', new THREE.BufferAttribute(at, 1));
}

/** Le zampe degli uccelli (il quinto più basso del corpo) restano senza piume. */
function segnaZampe(g: THREE.BufferGeometry) {
  g.computeBoundingBox();
  const b = g.boundingBox!, soglia = b.min.y + (b.max.y - b.min.y) * 0.2;
  const pos = g.attributes.position, ag = new Float32Array(pos.count);
  for (let v = 0; v < pos.count; v++) ag[v] = pos.getY(v) < soglia ? 1 : 0;
  g.setAttribute('aGamba', new THREE.BufferAttribute(ag, 1));
}

/** Distanza dal punto più vicino di una nuvola di punti (fino a `raggio`; oltre dice `raggio`). */
function griglia(punti: number[], raggio: number) {
  const celle = new Map<string, number[]>();
  const k = (x: number, y: number, z: number) => `${Math.floor(x / raggio)},${Math.floor(y / raggio)},${Math.floor(z / raggio)}`;
  for (let i = 0; i < punti.length; i += 3) {
    const c = k(punti[i], punti[i + 1], punti[i + 2]);
    let l = celle.get(c); if (!l) celle.set(c, (l = [])); l.push(i);
  }
  return (x: number, y: number, z: number) => {
    let d = raggio * raggio;
    const cx = Math.floor(x / raggio), cy = Math.floor(y / raggio), cz = Math.floor(z / raggio);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) {
      const l = celle.get(`${cx + a},${cy + b},${cz + c}`); if (!l) continue;
      for (const i of l) { const dx = punti[i] - x, dy = punti[i + 1] - y, dz = punti[i + 2] - z, q = dx * dx + dy * dy + dz * dz; if (q < d) d = q; }
    }
    return Math.sqrt(d);
  };
}

function segnaTesta(g: THREE.BufferGeometry, diTesta: Set<number>) {
  const gi = g.attributes.skinIndex, gw = g.attributes.skinWeight;
  const at = new Float32Array(gi.count);
  for (let v = 0; v < gi.count; v++) for (let c = 0; c < 4; c++) if (diTesta.has(gi.getComponent(v, c))) at[v] += gw.getComponent(v, c);
  g.setAttribute('aTesta', new THREE.BufferAttribute(at, 1));
}


/** Veste di pelo, piume o manto la pelle di un animale appena fatto. `vestiti`: i capi cuciti sulla pelle. */
export function vestiPelo(pelle: THREE.SkinnedMesh, guscio: THREE.SkinnedMesh | null, testa: THREE.Object3D | null, specie: string, vestiti: THREE.BufferGeometry[]) {
  if (!GRAFICA.piena) return;
  const tipo = TIPO[specie] ?? 'pelo';
  const g = pelle.geometry;
  const orig = pelle.material as THREE.Material;
  if (tipo === 'corto') { pelle.material = velluto(orig); return; }
  let o: THREE.Object3D | null = testa;
  while (o && !pelle.skeleton.bones.includes(o as THREE.Bone)) o = o.parent;
  const iTesta = o ? pelle.skeleton.bones.indexOf(o as THREE.Bone) : -1;
  // quanto ogni punto della pelle appartiene alla testa (testa, palpebre, orecchie, muso: tutte le ossa sotto la testa)
  const diTesta = new Set<number>();
  if (o) o.traverse((x) => { const k = pelle.skeleton.bones.indexOf(x as THREE.Bone); if (k >= 0) diTesta.add(k); });
  segnaTesta(g, diTesta);
  segnaViso(g);
  segnaVestiti(g, vestiti);
  const strati: THREE.Material[] = [];
  if (tipo === 'piume') {
    segnaZampe(g);
    pelle.material = piume(orig, iTesta);
    for (let k = 0; k < 5; k++) strati.push(piumaStrato(orig, k, 5));
  } else {
    for (let k = 0; k < 10; k++) strati.push(strato(orig, k, 10, 0.028, 150, false, iTesta));
    if (guscio) bordoMorbido(guscio);
  }
  for (const mt of strati) {
    const st = new THREE.SkinnedMesh(g, mt);
    st.name = 'pelo';
    st.userData.senzaContorno = true;
    // niente ombra propria (la fa già il corpo), ma riceve quella degli altri
    st.userData.ombraFatta = true;
    st.receiveShadow = true;
    st.raycast = () => {};
    if (pelle.boundingBox) st.boundingBox = pelle.boundingBox.clone();
    if (pelle.boundingSphere) st.boundingSphere = pelle.boundingSphere.clone();
    pelle.parent!.add(st);
    st.bind(pelle.skeleton, pelle.bindMatrix);
    // da lontano il pelo non si vede: si spegne come i contorni
    GUSCI.push(st);
  }
}
