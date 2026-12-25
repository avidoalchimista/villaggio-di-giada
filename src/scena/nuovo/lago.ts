// Il laghetto nuovo: riva che scende nell'acqua, luce che balla sul fondo, ninfee, canne e pontile.
// Tutto sta in un disco piatto appoggiato sul prato: la profondità la dipinge il disegno, non il terreno.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { condiviso, GRANA, materiale, U } from './luce';
import { insieme } from './corpo';
import { sassoNuovo } from './verde';

const RIVA = /* glsl */ `
float bordoLago(vec2 q) { float th = atan(q.y, q.x); return 1. + sin(th * 3. + .6) * .07 + cos(th * 5.) * .04; }
/** metri dalla riva: più di zero dentro l'acqua */
float dentroLago(vec2 p) { vec2 q = p / vec2(2.4, 1.6); return (bordoLago(q) - length(q)) * 1.75; }
float onde(vec2 p) { return rum2(p * 2.6 + vec2(uT * .16, uT * .09)) * .6 + rum2(p * 6. - vec2(uT * .2, -uT * .13)) * .4; }`;

type Punto = (th: number, k?: number) => [number, number];
const segno = (i: number, k = 1) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };

export function laghettoNuovo(puntoLago: Punto, pesciolino: (c: string) => THREE.Group): THREE.Group {
  const g = new THREE.Group();
  // ---------- acqua e riva ----------
  const forma = (k: number, n = 72) => { const p: number[] = [0, 0, 0], i: number[] = []; for (let a = 0; a <= n; a++) { const [x, z] = puntoLago((a / n) * Math.PI * 2, k); p.push(x, 0, z); if (a) i.push(0, a + 1, a); } const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); f.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, j) => (j % 3 === 1 ? 1 : 0)), 3)); f.setIndex(i); return f; };
  const m = materiale({ morbido: 0.35, terra: false, copertura: true, testaF: RIVA,
    grana: `{ vec2 p = vLocale.xz; float d = dentroLago(p) + (rum2(p * 5.) - .5) * .09, o = onde(p);
      float bordo = d + .3 + (rum2(p * 9. + 4.) - .5) * .22; diffuseColor.a = smoothstep(-.02, .05, bordo);
      vec3 sabbia = mix(vec3(.62, .49, .29), vec3(.74, .62, .40), rum2(p * 14.)) * (.9 + .16 * rum2(p * 60.)); sabbia = mix(sabbia, sabbia * vec3(.55, .52, .5), smoothstep(-.09, .02, d));
      vec3 erba = vec3(.17, .29, .07); sabbia = mix(erba, sabbia, smoothstep(.0, .16, bordo));
      if (uNeve > .001) sabbia = mix(sabbia, vec3(.82, .87, .95), uNeve * .85 * smoothstep(.0, -.12, d));
      float prof = smoothstep(.0, .95, d + (o - .5) * .14); vec3 acqua = mix(vec3(.27, .56, .47), vec3(.035, .20, .30), prof);
      acqua = mix(sabbia * vec3(.62, .82, .72), acqua, smoothstep(.0, .30, d));
      float ca = pow(1. - abs(rum2(p * 5. + o * 1.6 + uT * .22) * 2. - 1.), 5.) * (1. - prof) * smoothstep(0., .1, d); acqua += vec3(.8, .9, .6) * ca * .26;
      c = mix(sabbia, acqua, smoothstep(-.01, .02, d)); }`,
    fine: `{ vec2 p = vLocale.xz; float d = dentroLago(p) + (rum2(p * 5.) - .5) * .09, w = smoothstep(.0, .03, d); if (w > 0.) { float o = onde(p);
      vec3 N = normalize(vec3((onde(p + vec2(.05, 0.)) - o) * 2.2, 1., (onde(p + vec2(0., .05)) - o) * 2.2)), V = normalize(cameraPosition - vMondo);
      float fr = (.07 + .55 * pow(1. - max(dot(N, V), 0.), 3.)) * w; vec3 alto = mix(vec3(.16, .38, .72), vec3(.035, .05, .16), uNotte), basso = mix(vec3(.62, .80, .88), vec3(.26, .22, .34), uNotte);
      gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(basso, alto, smoothstep(.0, .55, reflect(-V, N).y + (o - .5) * .5)), fr);
      float br = smoothstep(.66, .74, rum2(p * vec2(1.6, 6.) + vec2(uT * .1, o * 1.4))) * smoothstep(.1, .35, d); gl_FragColor.rgb += mix(vec3(.20, .24, .24), vec3(.035, .045, .09), uNotte) * br * .5;
      float s1 = d - .05 - .03 * sin(uT * .8 + o * 7.); float sch = smoothstep(.022, 0., abs(s1)) * smoothstep(.4, .65, rum2(p * 9. + uT * .1)) + smoothstep(.03, .0, d) * .55;
      gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(.86, .93, .92) * mix(1., .16, uNotte), clamp(sch, 0., 1.) * .6); } }` });
  Object.assign(m, { polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 });
  const acqua = new THREE.Mesh(forma(1.26), m); acqua.position.y = 0.03; acqua.name = 'acqua'; acqua.receiveShadow = true; g.add(acqua);

  // ---------- sassi, a gruppetti (non davanti al pontile) ----------
  for (let i = 0; i < 17; i++) { const th = i * 0.37 + segno(i) * 0.25 + 0.15; if (Math.abs((th % (Math.PI * 2)) - Math.PI * 0.5) < 0.42 || segno(i, 5) < 0.18) continue; const s = sassoNuovo(0.2 + segno(i, 2) * 0.34); const [x, z] = puntoLago(th, 1.07 + segno(i, 3) * 0.07); s.position.x = x; s.position.z = z; s.rotation.y = i; g.add(s); }

  // ---------- canne con le pannocchie ----------
  const st: [THREE.BufferGeometry, string][] = [];
  for (const [th, n] of [[2.6, 9], [3.3, 7], [5.6, 10], [0.2, 6]] as const) { const [cx, cz] = puntoLago(th, 0.96); for (let i = 0; i < n; i++) {
    const q = i + th * 10, x = cx + (segno(q) - 0.5) * 0.5, z = cz + (segno(q, 2) - 0.5) * 0.4, h = 0.55 + segno(q, 3) * 0.5, l = (segno(q, 4) - 0.5) * 0.24;
    st.push([new THREE.CylinderGeometry(0.008, 0.013, h, 5, 3).translate(0, h / 2, 0).rotateZ(l).translate(x, 0, z), '#8aa24e']); if (i % 2) st.push([new THREE.CapsuleGeometry(0.03, 0.12, 4, 8).translate(0, h - 0.02, 0).rotateZ(l).translate(x, 0, z), '#7a4a2a']);
    for (let k = 0; k < 3; k++) { const hl = h * (0.6 + 0.4 * segno(q, 5 + k)), f = new THREE.PlaneGeometry(0.038, hl, 1, 5).translate(0, hl / 2, 0), pp = f.attributes.position; for (let j = 0; j < pp.count; j++) { const t = pp.getY(j) / hl; pp.setXYZ(j, pp.getX(j) * (1 - t * t), pp.getY(j) * (1 - 0.1 * t), 0.3 * hl * t * t * t); } f.computeVertexNormals(); st.push([f.rotateY(segno(q, 9 + k) * 6.28).translate(x, 0, z), k ? '#5e8a3c' : '#87a84c']); } } }
  const canne = new THREE.Mesh(insieme(st).geometry, condiviso({ coloriVertice: true, lati: THREE.DoubleSide, morbido: 0.5, passa: 0.3, terra: false, neve: 0.4, dopo: 'mondo.xyz += vento(mondo.xyz, .07 * max(mondo.y, 0.));' })); canne.castShadow = canne.receiveShadow = true; g.add(canne);

  // ---------- ninfee ----------
  const foglia = new THREE.CircleGeometry(1, 20, 0.25, 5.8).rotateX(-Math.PI / 2), pf = foglia.attributes.position; for (let i = 0; i < pf.count; i++) pf.setY(i, 0.09 * Math.pow(Math.hypot(pf.getX(i), pf.getZ(i)), 4)); foglia.deleteAttribute('uv');
  const foglie: THREE.BufferGeometry[] = [], petali: [THREE.BufferGeometry, string][] = [], galla = 'mondo.y += sin(uT * 1.1 + vLocale.x * 3.) * .006;';
  for (const [x, z, r, fiore] of [[0.9, -0.4, 0.22, '#f3b9cd'], [1.16, -0.52, 0.14, ''], [-0.9, -0.2, 0.18, ''], [-0.4, 0.75, 0.2, '#fff3ea'], [-0.66, 0.62, 0.13, ''], [1.5, 0.4, 0.17, ''], [-1.5, -0.55, 0.2, '#f3b9cd'], [-1.3, -0.72, 0.12, ''], [0.2, -0.9, 0.16, '']] as const) {
    foglie.push(foglia.clone().scale(r, r, r).rotateY(x * 3).translate(x, 0.048, z));
    if (fiore) for (const [k, np, al] of [[0, 8, 0.35], [1, 7, 0.75], [2, 5, 1.15]]) for (let i = 0; i < np; i++) petali.push([new THREE.SphereGeometry(1, 7, 5).scale(0.026, 0.008, 0.06).translate(0, 0, 0.052).rotateX(-al).rotateY((i / np) * 6.283 + k).translate(x + 0.04, 0.07, z + 0.02), k === 2 ? '#fff6e8' : fiore]);
    if (fiore) petali.push([new THREE.SphereGeometry(0.02, 8, 6).translate(x + 0.04, 0.095, z + 0.02), '#f0c040']);
  }
  const mf = new THREE.Mesh(mergeGeometries(foglie)!, condiviso({ colore: '#5f9a4c', lati: THREE.DoubleSide, morbido: 0.4, terra: false, neve: 0.5, grana: 'c *= .86 + .28 * rum3(vLocale * 16.);', dopo: galla })); mf.receiveShadow = true; g.add(mf);
  const fi = new THREE.Mesh(insieme(petali).geometry, condiviso({ coloriVertice: true, lati: THREE.DoubleSide, morbido: 0.7, passa: 0.3, terra: false, dopo: galla })); fi.castShadow = true; g.add(fi);

  // ---------- il pontile, dove si pesca ----------
  const pontile = new THREE.Group(), assi: THREE.BufferGeometry[] = [], pali: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 9; i++) assi.push(new THREE.BoxGeometry(0.64 + segno(i) * 0.07, 0.05, 0.132, 5, 1, 1).rotateZ((segno(i, 2) - 0.5) * 0.03).rotateY((segno(i, 3) - 0.5) * 0.06).translate((segno(i, 4) - 0.5) * 0.03, 0.205 + (segno(i, 5) - 0.5) * 0.008, 0.05 - i * 0.146));
  for (const x of [-0.25, 0.25]) assi.push(new THREE.BoxGeometry(0.06, 0.05, 1.28).translate(x, 0.155, -0.53));
  for (const [x, z, h] of [[-0.35, 0.02, 0.3], [0.35, 0.02, 0.24], [-0.35, -1.1, 0.42], [0.35, -1.1, 0.27]]) pali.push(new THREE.CapsuleGeometry(0.045, h - 0.04, 5, 10).translate(x, h / 2, z));
  const a = new THREE.Mesh(mergeGeometries(assi)!, condiviso({ colore: '#a9825a', grana: GRANA.legnoX, forzaRilievo: 0.03, terra: false, neve: 0.8 })), pa = new THREE.Mesh(mergeGeometries(pali)!, condiviso({ colore: '#7b5a40', grana: GRANA.legno, forzaRilievo: 0.03, terra: false, neve: 0.8 }));
  for (const o of [a, pa]) { o.castShadow = o.receiveShadow = true; pontile.add(o); } const [px, pz] = puntoLago(Math.PI * 0.5, 1.05); pontile.position.set(px + 0.2, 0, pz); pontile.name = 'pontile'; g.add(pontile);

  // ---------- i pesci che saltano e i cerchi nell'acqua ----------
  const salto = pesciolino('#f08a3a'); salto.name = 'salto'; salto.visible = false; g.add(salto);
  const mc = new THREE.MeshBasicMaterial({ color: '#cfe8ea', transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -9, polygonOffsetUnits: -9 });
  mc.onBeforeCompile = (s) => { s.uniforms.uCurva = U.uCurva; s.uniforms.uNotte = U.uNotte; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uCurva; varying float vR;').replace('#include <project_vertex>', 'vR = length(position.xy);\n#include <project_vertex>\nmvPosition.y -= mvPosition.z * mvPosition.z * uCurva; gl_Position = projectionMatrix * mvPosition;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vR; uniform float uNotte;').replace('#include <opaque_fragment>', 'diffuseColor.a *= (smoothstep(.022, 0., abs(vR - .19)) + .6 * smoothstep(.016, 0., abs(vR - .12))) * mix(.75, .3, uNotte); outgoingLight *= mix(1., .5, uNotte);\n#include <opaque_fragment>'); };
  const cerchio = new THREE.Mesh(new THREE.RingGeometry(0.09, 0.22, 40, 4), mc); cerchio.rotation.x = -Math.PI / 2; cerchio.position.y = 0.05; cerchio.name = 'cerchio'; cerchio.visible = false; cerchio.renderOrder = 2; g.add(cerchio);
  return g;
}
