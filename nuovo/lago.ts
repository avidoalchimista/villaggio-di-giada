// Il laghetto: acqua dipinta (fondo che si vede a riva, blu al centro), schiuma, cerchi, ninfee, canne e pontile.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { GRANA, RUMORE, U, materiale } from '../src/scena/nuovo/luce';
import { altezza, caso, LAGO, riva, tra } from './terreno';

export const CERCHI = { value: [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()] };
export const LUCI = { value: [new THREE.Vector4(), new THREE.Vector4()] };

export function creaLago() {
  const gr = new THREE.Group();
  const n = 44, pos: number[] = [], fondo: number[] = [], idx: number[] = [], L = 5.6;
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = LAGO.x + (i / n - 0.5) * L, z = LAGO.z + (j / n - 0.5) * L; pos.push(x, LAGO.acqua, z); fondo.push(LAGO.acqua - altezza(x, z)); }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, q = [a, a + n + 1, a + 1, a + n + 2]; if (q.every((k) => fondo[k] < -0.06 || riva(pos[k * 3], pos[k * 3 + 2]) > 0.35)) continue; idx.push(q[0], q[1], q[2], q[2], q[1], q[3]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aFondo', new THREE.Float32BufferAttribute(fondo, 1)); g.setIndex(idx);
  const su = { ...U, uCerchi: CERCHI, uLuci: LUCI, uSole: { value: new THREE.Color() }, uCieloA: { value: new THREE.Color() }, uCieloB: { value: new THREE.Color() } };
  const acqua = new THREE.Mesh(g, new THREE.ShaderMaterial({
    transparent: true, uniforms: su,
    vertexShader: 'attribute float aFondo; varying float vF; varying vec3 vM; void main() { vF = aFondo; vM = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
    fragmentShader: /* glsl */ `
      uniform float uT, uNotte; uniform vec4 uCerchi[3]; uniform vec4 uLuci[2]; uniform vec3 uCieloA, uCieloB, uSole, uSoleDir; varying float vF; varying vec3 vM; ${RUMORE}
      float onde(vec2 p) { return rum2(p * 2.6 + vec2(uT * .16, uT * .09)) * .6 + rum2(p * 6. - vec2(uT * .2, -uT * .13)) * .4; }
      void main() {
        vec2 p = vM.xz; float o = onde(p); float cer = 0.;
        for (int i = 0; i < 3; i++) { float d = length(p - uCerchi[i].xy); float w = sin(d * 24. - uT * 5.) * smoothstep(uCerchi[i].z, .1, d) * uCerchi[i].w; cer += w; }
        vec3 N = normalize(vec3((onde(p + vec2(.05, 0.)) - o) * 2.2 + cer * .1, 1., (onde(p + vec2(0., .05)) - o) * 2.2 + cer * .06));
        vec3 V = normalize(cameraPosition - vM);
        float prof = smoothstep(0., .62, vF + (o - .5) * .08);
        vec3 basso = vec3(.30, .60, .50), fondo = vec3(.045, .22, .30);
        vec3 c = mix(basso, fondo, prof);
        float luce = mix(1., .3, uNotte);
        // luce che balla sul fondo vicino a riva
        float ca = pow(1. - abs(rum2(p * 5. + o * 1.6 + uT * .22) * 2. - 1.), 5.) * (1. - prof) * smoothstep(0., .1, vF);
        c += vec3(.8, .9, .6) * ca * .32 * (1. - uNotte);
        c *= luce * mix(vec3(1.), vec3(.65, .8, 1.35), uNotte);
        // il colore del cielo, sfumato e mosso (niente specchio)
        float fr = .06 + .6 * pow(1. - max(dot(N, V), 0.), 3.);
        c = mix(c, mix(uCieloB, uCieloA, smoothstep(.0, .5, reflect(-V, N).y + (o - .5) * .5)), fr);
        // pennellate chiare che scorrono
        float br = smoothstep(.66, .74, rum2(p * vec2(1.6, 6.) + vec2(uT * .1, o * 1.4))) * smoothstep(.1, .35, vF);
        c += mix(vec3(.20, .24, .24), vec3(.05, .06, .12), uNotte) * br * .55;
        c += vec3(.35) * max(cer, 0.) * .3 * luce;
        // luce calda delle lampade sull'acqua, a strisce
        for (int i = 0; i < 2; i++) { vec2 vl = uLuci[i].xy - p, vc = normalize(cameraPosition.xz - uLuci[i].xy); float lungo = dot(-vl, vc), lato = abs(dot(vl, vec2(-vc.y, vc.x))); c += vec3(1., .55, .2) * uLuci[i].w * uNotte * smoothstep(.34, 0., lato + (o - .5) * .5) * smoothstep(3.6, .2, lungo) * step(0., lungo) * (.35 + .9 * smoothstep(.45, .7, o)); }
        // schiuma a riva
        float s1 = vF - .035 - .03 * sin(uT * .8 + o * 7.); float schiuma = smoothstep(.022, 0., abs(s1)) * smoothstep(.35, .6, rum2(p * 9. + uT * .1)) + smoothstep(.03, .0, vF) * .8;
        c = mix(c, vec3(.92, .97, .95) * mix(1., .38, uNotte), clamp(schiuma, 0., 1.) * .75);
        gl_FragColor = vec4(c, smoothstep(-.012, .015, vF) * mix(.55, .96, smoothstep(0., .35, vF)));
      }`,
  }));
  acqua.renderOrder = 2; acqua.name = 'acqua'; gr.add(acqua);
  gr.userData.cielo = su;

  // ninfee
  const foglia = new THREE.CircleGeometry(1, 20, 0.25, 5.8).rotateX(-Math.PI / 2), pf = foglia.attributes.position;
  for (let i = 0; i < pf.count; i++) pf.setY(i, 0.09 * Math.pow(Math.hypot(pf.getX(i), pf.getZ(i)), 4));
  const lf: THREE.Matrix4[] = [], o = new THREE.Object3D();
  for (const [x, z, s] of [[1.0, 1.0, 0.2], [1.32, 0.85, 0.15], [0.75, 0.72, 0.13], [-1.15, 0.95, 0.17], [-0.9, 1.2, 0.12], [1.25, 1.25, 0.11], [0.35, -1.15, 0.15], [0.62, -1.02, 0.11]]) { o.position.set(LAGO.x + x, LAGO.acqua + 0.012, LAGO.z + z); o.rotation.y = caso() * 6; o.scale.setScalar(s); o.updateMatrix(); lf.push(o.matrix.clone()); }
  const mf = new THREE.InstancedMesh(foglia, materiale({ colore: '#5f9a4c', lati: THREE.DoubleSide, morbido: 0.4, terra: false, grana: 'float a = atan(vLocale.x, vLocale.z), r = length(vLocale.xz); c *= .82 + .3 * r + .12 * smoothstep(.7, 1., cos(a * 9.));', dopo: 'mondo.y += sin(uT * 1.1 + instanceMatrix[3].x * 5.) * .006;' }), lf.length);
  lf.forEach((m, i) => mf.setMatrixAt(i, m)); mf.receiveShadow = true; mf.frustumCulled = false; gr.add(mf);
  const petali: THREE.BufferGeometry[] = [];
  for (const [k, np, al, col] of [[0, 8, 0.35, '#f3b9cd'], [1, 7, 0.75, '#f9d9e2'], [2, 5, 1.15, '#fff0ea']] as const) for (let i = 0; i < np; i++) { const b = new THREE.SphereGeometry(1, 7, 5).scale(0.022, 0.007, 0.05).translate(0, 0, 0.045).rotateX(-al).rotateY((i / np) * 6.283 + k); const c = new THREE.Color(col), v: number[] = []; for (let q = 0; q < b.attributes.position.count; q++) v.push(c.r, c.g, c.b); b.setAttribute('color', new THREE.Float32BufferAttribute(v, 3)); petali.push(b); }
  const gf = mergeGeometries(petali)!, mp = materiale({ coloriVertice: true, morbido: 0.7, passa: 0.3, terra: false, dopo: 'mondo.y += sin(uT * 1.1 + modelMatrix[3].x * 5.) * .006;' });
  for (const [x, z, s] of [[1.02, 1.0, 1.25], [-1.13, 0.96, 1.1], [0.36, -1.14, 1]]) { const f = new THREE.Mesh(gf, mp); f.position.set(LAGO.x + x, LAGO.acqua + 0.03, LAGO.z + z); f.scale.setScalar(s); f.castShadow = true; gr.add(f); }

  // canne con le pannocchie
  const st: THREE.BufferGeometry[] = [], col = (b: THREE.BufferGeometry, a: string) => { const c = new THREE.Color(a), v: number[] = []; for (let q = 0; q < b.attributes.position.count; q++) v.push(c.r, c.g, c.b); b.setAttribute('color', new THREE.Float32BufferAttribute(v, 3)); b.deleteAttribute('uv'); st.push(b); };
  for (const [cx, cz, m] of [[1.55, -0.95, 15], [1.95, 0.35, 9], [-0.75, -1.62, 9]]) for (let i = 0; i < m; i++) {
    const x = LAGO.x + cx + tra(-0.32, 0.32), z = LAGO.z + cz + tra(-0.28, 0.28), y = Math.max(altezza(x, z), -0.4), h = tra(0.55, 1.05), l = tra(-0.12, 0.12); if (riva(x, z) > 0.25) continue;
    col(new THREE.CylinderGeometry(0.007, 0.011, h, 5, 3).translate(0, h / 2, 0).rotateZ(l).translate(x, y, z), '#8aa24e');
    if (i % 2) { col(new THREE.CapsuleGeometry(0.026, 0.11, 4, 8).translate(0, h - 0.02, 0).rotateZ(l).translate(x, y, z), '#7a4a2a'); }
    for (let k = 0; k < 3; k++) { const hl = h * tra(0.6, 1), a = caso() * 6.28, f = new THREE.PlaneGeometry(0.034, hl, 1, 5).translate(0, hl / 2, 0), pp = f.attributes.position; for (let q = 0; q < pp.count; q++) { const t = pp.getY(q) / hl; pp.setXYZ(q, pp.getX(q) * (1 - t * t), pp.getY(q) * (1 - 0.1 * t), 0.3 * hl * t * t * t); } f.computeVertexNormals(); col(f.rotateY(a).translate(x, y, z), k ? '#5e8a3c' : '#87a84c'); }
  }
  const canne = new THREE.Mesh(mergeGeometries(st.map((s) => s.index ? s.toNonIndexed() : s))!, materiale({ coloriVertice: true, lati: THREE.DoubleSide, morbido: 0.5, passa: 0.3, terra: false, dopo: 'mondo.xyz += vento(mondo.xyz, .07 * max(mondo.y + .1, 0.));' }));
  canne.castShadow = canne.receiveShadow = true; gr.add(canne);
  return gr;
}

/** Il pontile: assi storte su quattro pali. Torna anche il posto dove sedersi. */
export function creaPontile() {
  const gr = new THREE.Group(), legno = materiale({ colore: '#a9825a', grana: GRANA.legnoX, forzaRilievo: 0.03, terra: false }), pali = materiale({ colore: '#7b5a40', grana: GRANA.legno, forzaRilievo: 0.03, terra: false });
  const assi: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 9; i++) assi.push(new THREE.BoxGeometry(tra(0.72, 0.8), 0.045, 0.135, 6, 1, 1).rotateZ(tra(-0.015, 0.015)).rotateY(tra(-0.03, 0.03)).translate(tra(-0.015, 0.015), tra(-0.004, 0.004), i * 0.148));
  const a = new THREE.Mesh(mergeGeometries(assi)!, legno); a.castShadow = a.receiveShadow = true; gr.add(a);
  for (const [x, z, h] of [[-0.36, 0.1, 0.14], [0.36, 0.1, 0.14], [-0.36, 1.12, 0.3], [0.36, 1.12, 0.12]]) { const p = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.8, 5, 10), pali); p.position.set(x, h - 0.45, z); p.castShadow = true; gr.add(p); }
  gr.position.set(1.0, 0.07, 1.78); gr.rotation.y = Math.PI / 2 - 0.12;
  return gr;
}
