// La casetta: muri storti di intonaco, travi, tetto curvo a coppi veri uno per uno, porta ad arco, rampicante.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { GRANA, U, materiale } from '../src/scena/nuovo/luce';
import { caso, tra, CASA, APPOGGI, altezza } from './terreno';
import { ciuffo, FOGLIA, palla, ramo } from './verde';

const B = (w: number, h: number, d: number, r = 0.03, seg = 1) => new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2.01, h / 2.01, d / 2.01));

export function creaCasa() {
  const casa = new THREE.Group(); casa.position.set(CASA.x, 0, CASA.z); casa.rotation.y = CASA.giro; casa.updateMatrixWorld();
  const mondo = (x: number, y: number, z: number) => casa.localToWorld(new THREE.Vector3(x, y, z)), verso = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).applyEuler(casa.rotation).normalize();
  const metti = (g: THREE.BufferGeometry | THREE.BufferGeometry[], m: THREE.Material, om = true) => { const o = new THREE.Mesh(Array.isArray(g) ? mergeGeometries(g.map((q) => { const n = q.index ? q.toNonIndexed() : q; n.deleteAttribute('uv'); return n; }))! : g, m); o.castShadow = om; o.receiveShadow = true; casa.add(o); return o; };
  // sotto le gronde c'è ombra
  const gronda = 'float sotto = smoothstep(1.05, 1.62, vLocale.y) * (1. - smoothstep(1.62, 1.72, vLocale.y)); c *= 1. - .22 * sotto;';
  const muro = materiale({ colore: '#f2e3c4', grana: GRANA.intonaco + gronda, forzaRilievo: 0.02 });
  const trave = materiale({ colore: '#7d573a', grana: GRANA.legno, forzaRilievo: 0.025 }), traveX = materiale({ colore: '#7d573a', grana: GRANA.legnoX, forzaRilievo: 0.025 });
  const pietra = materiale({ grana: GRANA.pietra, forzaRilievo: 0.03 });

  // muri: sagoma a capanna un poco panciuta
  const sg = new THREE.Shape(); sg.moveTo(-1.28, 0); sg.lineTo(1.28, 0); sg.quadraticCurveTo(1.34, 0.8, 1.27, 1.62); sg.lineTo(0, 3.06); sg.lineTo(-1.27, 1.62); sg.quadraticCurveTo(-1.34, 0.8, -1.28, 0);
  metti(new THREE.ExtrudeGeometry(sg, { depth: 2.2, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 8 }).translate(0, 0, -1.1), muro);
  const sl = new THREE.Shape(); sl.moveTo(1.2, 0); sl.lineTo(2.72, 0); sl.lineTo(2.73, 1.14); sl.quadraticCurveTo(1.9, 1.5, 1.2, 1.93); sl.lineTo(1.2, 0);
  metti(new THREE.ExtrudeGeometry(sl, { depth: 1.64, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.03, bevelSegments: 2 }).translate(0, 0, -1.02), muro);

  // zoccolo di pietre
  const sassi: [THREE.Matrix4, THREE.Color][] = [], o = new THREE.Object3D(), gri = ['#b3a792', '#9c9485', '#c4b69c', '#a79a86', '#8e8a82'];
  const sasso = (x: number, y: number, z: number, sx: number, sy: number, sz: number, ry = 0, rz = 0) => { o.position.set(x, y, z); o.rotation.set(0, ry, rz); o.scale.set(sx, sy, sz); o.updateMatrix(); sassi.push([o.matrix.clone(), new THREE.Color(gri[Math.floor(caso() * 5)])]); };
  const fila = (x0: number, z0: number, x1: number, z1: number, y: number, h: number) => { const l = Math.hypot(x1 - x0, z1 - z0), ry = -Math.atan2(z1 - z0, x1 - x0); let t = 0; while (t < l - 0.05) { const w = Math.min(tra(0.17, 0.32), l - t), k = (t + w / 2) / l; sasso(x0 + (x1 - x0) * k, y + tra(-0.01, 0.01), z0 + (z1 - z0) * k, w * 0.96, h * tra(0.92, 1.04), tra(0.15, 0.2), ry); t += w; } };
  for (const [y, h] of [[0.08, 0.19], [0.25, 0.15]]) { fila(-1.3, 1.14, -0.82, 1.14, y, h); fila(0.08, 1.14, 1.3, 1.14, y, h); fila(1.34, 0.66, 2.74, 0.66, y, h); fila(-1.32, -1.1, -1.32, 1.1, y, h); fila(2.74, -1, 2.74, 0.6, y, h); }
  // arco di pietre della porta
  const px = -0.37, pr = 0.4, ph = 0.78;
  for (let i = 0; i <= 8; i++) { const a = Math.PI * (i / 8); sasso(px + Math.cos(a) * (pr + 0.07), ph + Math.sin(a) * (pr + 0.07), 1.14, 0.15, 0.165, 0.17, 0, a); }
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) sasso(px + s * (pr + 0.075), 0.36 + i * 0.19 , 1.14, tra(0.15, 0.2), 0.18, 0.17);
  // comignolo
  for (let j = 0; j < 7; j++) for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + (j % 2) * 0.1; sasso(0.72 + Math.cos(a) * 0.13, 2.25 + j * 0.17, -0.45 + Math.sin(a) * 0.13, 0.24, 0.165, 0.24, a); }
  for (const [w, y] of [[0.52, 3.42], [0.4, 3.52]]) sasso(0.72, y, -0.45, w, 0.09, w);
  sasso(px, 0.0, 1.42, 0.95, 0.12, 0.44); sasso(px + 0.03, 0.05, 1.28, 0.8, 0.12, 0.3);
  const gs = B(1, 1, 1, 0.24, 2); const ms = new THREE.InstancedMesh(gs, pietra, sassi.length); sassi.forEach(([m, c], i) => { ms.setMatrixAt(i, m); ms.setColorAt(i, c); }); ms.castShadow = ms.receiveShadow = true; casa.add(ms);

  // travi in vista
  const tv: THREE.BufferGeometry[] = [], tx: THREE.BufferGeometry[] = [];
  const trv = (x0: number, y0: number, x1: number, y1: number, z = 1.15, w = 0.11) => { const l = Math.hypot(x1 - x0, y1 - y0); tv.push(B(w, l, 0.09).rotateZ(-Math.atan2(x1 - x0, y1 - y0)).translate((x0 + x1) / 2, (y0 + y1) / 2, z)); };
  trv(-1.25, 0.3, -1.24, 1.62); trv(1.25, 0.3, 1.24, 1.62); trv(0.3, 1.66, 0.62, 2.1); trv(-0.3, 1.66, -0.62, 2.1); trv(-0.78, 1.66, -0.78, 2.05); trv(0.78, 1.66, 0.78, 2.05); trv(0, 2.62, 0, 2.95);
  trv(2.68, 0.3, 2.68, 1.2, 0.67, 0.1);
  tx.push(B(2.66, 0.13, 0.1).translate(0, 1.64, 1.155), B(1.02, 0.09, 0.09).translate(0, 2.6, 1.15), B(1.4, 0.1, 0.09).translate(2.02, 1.18, 0.67));
  for (const x of [-1.05, -0.35, 0.35, 1.05]) tx.push(B(0.1, 0.1, 0.16).translate(x, 1.56, 1.22));
  metti(tv, trave); metti(tx, traveX);

  // TETTO: una curva che si allarga alla gronda, colmo che cede un poco in mezzo
  const prof = (t: number) => [t * 1.82, 3.24 - 2.35 * t + 0.52 * t * t], conca = (z: number) => -0.11 * (1 - (z / 1.42) ** 2);
  const sottotetto: THREE.BufferGeometry[] = [];
  const falda = (P: (t: number, z: number) => [number, number, number], z0: number, z1: number) => { const g = new THREE.PlaneGeometry(1, 1, 10, 8), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, ...P(p.getX(i) + 0.5, z0 + (z1 - z0) * (p.getY(i) + 0.5))); g.computeVertexNormals(); sottotetto.push(g); };
  const P1 = (s: number) => (t: number, z: number): [number, number, number] => { const [x, y] = prof(t); return [x * s, y - 0.05 + conca(z), z]; };
  const P2 = (t: number, z: number): [number, number, number] => [1.2 + t * 1.78, 2.02 - 0.98 * t + 0.16 * t * t, z];
  falda(P1(1), -1.42, 1.42); falda(P1(-1), -1.42, 1.42); falda(P2, -1.2, 0.95);
  metti(sottotetto, materiale({ colore: '#5d4030', lati: THREE.DoubleSide }));
  const sc = new THREE.Shape(); const w = 0.098; sc.moveTo(-w, 0); sc.lineTo(-w, -0.2); sc.quadraticCurveTo(-w, -0.285, 0, -0.29); sc.quadraticCurveTo(w, -0.285, w, -0.2); sc.lineTo(w, 0); sc.closePath();
  const coppo = new THREE.ExtrudeGeometry(sc, { depth: 0.022, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.01, bevelSegments: 1, curveSegments: 3 }), pc = coppo.attributes.position;
  for (let i = 0; i < pc.count; i++) pc.setZ(i, pc.getZ(i) + 0.03 * (1 - (pc.getX(i) / w) ** 2)); coppo.computeVertexNormals();
  const tegole: [THREE.Matrix4, THREE.Color][] = [], rossi = ['#c8603a', '#b9522f', '#d47446', '#a84a2f', '#cf8a55', '#bf5b3f'];
  const mx = new THREE.Matrix4(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3();
  const copri = (P: (t: number, z: number) => [number, number, number], z0: number, z1: number, file: number, col: number, specchio: number) => {
    for (let r = 0; r < file; r++) for (let i = 0; i < col + (r % 2); i++) {
      const t = (r + 0.05) / file, z = z0 + (z1 - z0) * ((i + (r % 2 ? 0 : 0.5)) / col), a = P(t, z), b = P(Math.min(1.02, t + 0.06), z);
      Y.set(a[0] - b[0], a[1] - b[1], a[2] - b[2]).normalize(); X.set(0, 0, -specchio); Z.crossVectors(X, Y).normalize();
      mx.makeBasis(X, Y, Z); const q = new THREE.Quaternion().setFromRotationMatrix(mx).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(tra(-0.03, 0.05) - 0.07, tra(-0.03, 0.03), tra(-0.05, 0.05))));
      mx.compose(new THREE.Vector3(...a).addScaledVector(Z, 0.05), q, new THREE.Vector3(((z1 - z0) / col) / 0.2, tra(0.95, 1.06), 1)); const c = new THREE.Color(rossi[Math.floor(caso() * 6)]); if (caso() < 0.06) c.lerp(new THREE.Color('#7f8f4a'), 0.5); tegole.push([mx.clone(), c]);
    }
  };
  copri(P1(1), -1.42, 1.42, 13, 15, 1); copri(P1(-1), -1.42, 1.42, 13, 15, -1); copri(P2, -1.2, 0.95, 9, 11, 1);
  const mt = new THREE.InstancedMesh(coppo, materiale({ morbido: 0.2, forzaRilievo: 0.012, terra: false, grana: 'float v = rum3(vMondo * 14.); rilievo = v; c *= .8 + .38 * v; c *= mix(1.08, .72, smoothstep(-.2, 0., vLocale.y));' }), tegole.length);
  tegole.forEach(([m, c], i) => { mt.setMatrixAt(i, m); mt.setColorAt(i, c); }); mt.castShadow = mt.receiveShadow = true; casa.add(mt);
  const colmo: THREE.BufferGeometry[] = []; for (let i = 0; i < 12; i++) { const z = -1.33 + i * 0.242; colmo.push(new THREE.CylinderGeometry(0.1, 0.115, 0.27, 10, 1).rotateX(Math.PI / 2 + tra(-0.05, 0.03)).translate(tra(-0.01, 0.01), 3.2 + conca(z), z)); }
  metti(colmo, materiale({ colore: '#c4673f', terra: false, grana: 'c *= .8 + .35 * rum3(vMondo * 10.);' }));
  // cornici di legno del tetto
  for (const z of [1.46, -1.46]) for (const s of [-1, 1]) metti(ramo([0, 0.25, 0.5, 0.75, 1.02].map((t) => { const [x, y] = prof(t); return [x * s, y - 0.09, z]; }), [0.075, 0.07, 0.07, 0.075], 8, 14), trave);

  // PORTA
  const arco = (r: number, h: number) => { const s = new THREE.Shape(); s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, h); s.absarc(0, h, r, 0, Math.PI, false); s.lineTo(-r, 0); return s; };
  metti(new THREE.ExtrudeGeometry(arco(pr, ph - 0.1), { depth: 0.05, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.015, bevelSegments: 2, curveSegments: 16 }).translate(px, 0.1, 1.12), materiale({ colore: '#4c8f8a', forzaRilievo: 0.05, terra: false, grana: `float a = fract((vLocale.x + 2.) * 7.); float g_ = smoothstep(0., .07, a) * smoothstep(1., .93, a); float v = rum3(vec3(vLocale.x * 30., vLocale.y * 3., 1.)); c *= (.8 + .3 * v) * mix(.5, 1., g_); rilievo = g_ + v * .3;` }));
  const ferro = materiale({ colore: '#4a4348', terra: false }), ottone = materiale({ colore: '#e0b050', terra: false });
  for (const y of [0.4, 0.85]) metti(B(0.5, 0.045, 0.03, 0.012).translate(px - 0.12, y, 1.19), ferro);
  metti(new THREE.SphereGeometry(0.035, 12, 10).translate(px + 0.28, 0.6, 1.225), ottone);

  // FINESTRE
  const vetro = new THREE.ShaderMaterial({ uniforms: { uNotte: U.uNotte, uT: U.uT }, vertexShader: 'varying vec2 vU; varying vec3 vP; void main() { vU = uv; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float uNotte, uT; varying vec2 vU; varying vec3 vP; void main() { float r = vU.y + vU.x * .4; vec3 g = mix(vec3(.10, .17, .22), vec3(.42, .60, .70), smoothstep(.2, 1.3, r)); g += .16 * smoothstep(.03, .0, abs(fract(r * 1.1) - .55) - .07);
      float f = .94 + .06 * sin(uT * 3. + sin(uT * 7.)); vec3 s = mix(vec3(1.5, .62, .17), vec3(2.3, 1.45, .62), smoothstep(.95, .1, length(vU - vec2(.5, .4)) * 1.25)) * f; 
      float tenda = smoothstep(.27, .2, abs(abs(vU.x - .5) - .5) + .05 * sin(vU.y * 9.) - .02); vec3 ten = vec3(.95, .82, .68); g = mix(g, ten * .62, tenda * .85); s = mix(s, ten * vec3(1.35, .68, .26), tenda * .75); gl_FragColor = vec4(mix(g, s, uNotte), 1.); }` });
  const scuro = materiale({ colore: '#5b9790', grana: GRANA.legno + 'float d_ = fract(vLocale.y * 11.); c *= mix(.66, 1., smoothstep(0., .25, d_));' }), cassetta = materiale({ colore: '#a06a42', grana: GRANA.legnoX, forzaRilievo: 0.03 }), bianco = materiale({ colore: '#f6ead2', terra: false });
  const finestra = (x: number, y: number, z: number, fw: number, fh: number, sportelli: boolean, fiori: string) => {
    const v = new THREE.Mesh(new THREE.PlaneGeometry(fw, fh), vetro); v.position.set(x, y, z + 0.035); casa.add(v);
    metti([B(fw + 0.14, 0.07, 0.1).translate(x, y + fh / 2 + 0.02, z + 0.04), B(fw + 0.2, 0.075, 0.15).translate(x, y - fh / 2 - 0.02, z + 0.06), B(0.07, fh + 0.05, 0.1).translate(x - fw / 2 - 0.02, y, z + 0.04), B(0.07, fh + 0.05, 0.1).translate(x + fw / 2 + 0.02, y, z + 0.04)], trave);
    metti([B(0.028, fh, 0.03, 0.01).translate(x, y, z + 0.055), B(fw, 0.028, 0.03, 0.01).translate(x, y + fh * 0.08, z + 0.055)], bianco);
    if (sportelli) for (const s of [-1, 1]) metti(B(fw * 0.48, fh + 0.04, 0.035, 0.012).rotateY(-s * 0.16).translate(x + s * (fw * 0.76 + 0.03), y, z + 0.07), scuro);
    metti(B(fw + 0.12, 0.13, 0.15, 0.025).translate(x, y - fh / 2 - 0.12, z + 0.12), cassetta);
    const vs = verso(0, 0.8, 0.6); for (let i = 0; i < 26; i++) { const q = mondo(x + tra(-0.5, 0.5) * (fw + 0.08), y - fh / 2 - 0.05 + tra(-0.07, 0.09), z + tra(0.1, 0.23)); ciuffo(q, vs, new THREE.Color(i % 2 ? '#4f8038' : '#7da548'), 0.13, FOGLIA.piccola, 0.3); if (i % 2) { q.addScaledVector(vs, 0.05); ciuffo(q, vs, new THREE.Color(i % 4 === 1 ? fiori : '#fbe9da'), 0.13, FOGLIA.fiori, 0.3); } }
  };
  finestra(0.66, 1.02, 1.12, 0.46, 0.52, true, '#e2553f'); finestra(2.02, 0.76, 0.65, 0.5, 0.42, true, '#e98aa6');
  const tondo = new THREE.Mesh(new THREE.CircleGeometry(0.2, 24), vetro); tondo.position.set(0, 2.2, 1.155); casa.add(tondo);
  metti(new THREE.TorusGeometry(0.215, 0.042, 8, 26).translate(0, 2.2, 1.16), trave); metti([B(0.4, 0.028, 0.03, 0.01).translate(0, 2.2, 1.17), B(0.028, 0.4, 0.03, 0.01).translate(0, 2.2, 1.17)], bianco);

  // rampicante sull'angolo e sopra la porta
  for (let i = 0; i < 150; i++) { const t = caso(), s = Math.pow(caso(), 1.6); const x = -1.28 + s * 0.42 * (1.2 - t) + Math.max(0, t - 0.72) * 2.3 * caso(), y = 0.1 + t * 1.72; const q = mondo(x, y, 1.19 + tra(0, 0.09)); ciuffo(q, verso(-0.25 + tra(-0.3, 0.3), 0.35, 1), new THREE.Color('#3f6d2f').lerp(new THREE.Color('#93b352'), caso()), tra(0.17, 0.25), FOGLIA.larga, 0.4); if (i % 5 === 0) ciuffo(mondo(x, y, 1.31), verso(0, 0.4, 1), new THREE.Color('#f3a9bb'), 0.15, FOGLIA.fiori, 0.4); }
  for (let i = 0; i < 70; i++) { const t = caso(); ciuffo(mondo(-1.34 - tra(0, 0.08), 0.1 + t * 1.5, 1.1 - Math.pow(caso(), 1.5) * 0.9), verso(-1, 0.35, 0.2), new THREE.Color('#3f6d2f').lerp(new THREE.Color('#93b352'), caso()), 0.22, FOGLIA.larga, 0.4); }

  // panchina, vasi, legna
  metti([B(0.86, 0.05, 0.13).translate(0.72, 0.33, 1.36), B(0.86, 0.05, 0.13).translate(0.72, 0.33, 1.51)], traveX); metti([B(0.07, 0.32, 0.26).translate(0.4, 0.15, 1.43), B(0.07, 0.32, 0.26).translate(1.04, 0.15, 1.43)], trave);
  const coccio = materiale({ colore: '#c9764a', grana: 'c *= .82 + .3 * rum3(vMondo * 12.);' }), vaso = (x: number, z: number, s: number, f: string) => {
    metti(new THREE.LatheGeometry([[0, 0], [0.1, 0], [0.14, 0.2], [0.165, 0.2], [0.165, 0.25], [0.13, 0.25], [0.12, 0.21], [0, 0.21]].map(([a, b]) => new THREE.Vector2(a * s, b * s)), 18).translate(x, 0, z), coccio);
    const p = mondo(x, 0.34 * s, z); palla(p.x, p.y, p.z, 0.17 * s, 0.15 * s, 0.17 * s, 26, 0.17 * s, '#3f6d2f', '#8db04c', FOGLIA.piccola, 0.4); palla(p.x, p.y + 0.03, p.z, 0.18 * s, 0.16 * s, 0.18 * s, 16, 0.15 * s, f, f, FOGLIA.fiori, 0.4);
  };
  vaso(-1.0, 1.42, 1.05, '#f0b84a'); vaso(0.2, 1.45, 0.8, '#d9577a'); vaso(2.62, 0.95, 1.1, '#fbf0e0');
  const leg: THREE.BufferGeometry[] = []; for (let j = 0; j < 4; j++) for (let i = 0; i < 6 - j; i++) leg.push(new THREE.CylinderGeometry(0.066, 0.066, 0.38, 9).rotateX(Math.PI / 2).translate(1.52 + i * 0.137 + j * 0.068, 0.065 + j * 0.118, 0.94 + tra(-0.03, 0.03)));
  metti(leg, materiale({ colore: '#93684a', grana: 'if (abs(normalize(cross(dFdx(vLocale), dFdy(vLocale))).z) > .8) c = vec3(.68, .47, .26) * (.85 + .25 * rum3(vLocale * 40.)); else c *= .7 + .6 * rum3(vLocale * vec3(30., 30., 5.));' }));

  // lanterna accanto alla porta
  const lam = creaLampada(); lam.position.set(px + 0.72, 1.32, 1.28); lam.scale.setScalar(0.85); casa.add(lam);
  metti(B(0.03, 0.03, 0.2, 0.01).translate(px + 0.72, 1.46, 1.22), ferro);

  for (const [x, z, r] of [[0, 0, 2.1], [2.0, -0.2, 1.5], [-0.9, 1.0, 0.8], [0.9, 1.1, 0.8], [2.4, 0.6, 0.7], [0.72, 1.45, 0.6]]) { const p = mondo(x, 0, z); APPOGGI.push([p.x, p.z, r, 0.45]); }
  const fumo = creaFumo(); fumo.position.set(0.72, 3.6, -0.45); casa.add(fumo);
  casa.userData.lanterna = lam.getWorldPosition(new THREE.Vector3());
  return casa;
}

const luceVetro = new THREE.ShaderMaterial({ uniforms: { uNotte: U.uNotte, uT: U.uT }, vertexShader: 'varying vec3 vN; void main() { vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform float uNotte, uT; varying vec3 vN; void main() { float f = .93 + .07 * sin(uT * 4. + sin(uT * 9.)); gl_FragColor = vec4(mix(vec3(.78, .74, .58) * (.6 + .4 * vN.z), vec3(3.6, 2.0, .72) * f * (.55 + .45 * vN.z), uNotte), 1.); }' });
export function creaLampada() {
  const g = new THREE.Group(), f = materiale({ colore: '#453d42', terra: false });
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.13, 8), luceVetro));
  const parti = [new THREE.ConeGeometry(0.095, 0.08, 8).translate(0, 0.105, 0), new THREE.CylinderGeometry(0.06, 0.068, 0.022, 8).translate(0, -0.075, 0), new THREE.TorusGeometry(0.02, 0.006, 5, 10).translate(0, 0.16, 0)]; for (let i = 0; i < 4; i++) parti.push(new THREE.CylinderGeometry(0.006, 0.006, 0.14, 4).translate(Math.cos(i * 1.571) * 0.055, 0, Math.sin(i * 1.571) * 0.055));
  const m = new THREE.Mesh(mergeGeometries(parti)!, f); m.castShadow = true; g.add(m); return g;
}
/** Lampione di legno sul sentiero */
export function creaLampione(x: number, z: number) {
  const g = new THREE.Group(), l = materiale({ colore: '#7d573a', grana: GRANA.legno, forzaRilievo: 0.025 });
  const m = new THREE.Mesh(mergeGeometries([ramo([[0, -0.1, 0], [0.02, 0.6, 0], [-0.01, 1.35, 0]], [0.055, 0.045, 0.04], 8, 10), ramo([[0, 1.24, 0], [0.13, 1.3, 0], [0.27, 1.26, 0]], [0.032, 0.026, 0.02], 7, 8)])!, l); m.castShadow = m.receiveShadow = true; g.add(m);
  const lam = creaLampada(); lam.position.set(0.25, 1.08, 0); lam.scale.setScalar(1.05); g.add(lam); g.position.set(x, altezza(x, z), z); g.updateMatrixWorld(); g.userData.luce = lam.getWorldPosition(new THREE.Vector3()); APPOGGI.push([x, z, 0.3, 0.5]);
  return g;
}
/** le staccionate: ogni punto è un palo */
export const PALI: [number, number][][] = [[[-6.1, 1.5], [-5.1, 1.95], [-4.1, 2.25], [-3.1, 2.65], [-2.2, 3.3]], [[4.9, -1.75], [5.85, -1.3], [6.7, -0.6], [7.3, 0.35]]];
export function creaStaccionata(punti: [number, number][]) {
  const parti: THREE.BufferGeometry[] = [], alti: THREE.Vector3[] = [];
  for (const [x, z] of punti) { const y = altezza(x, z); alti.push(new THREE.Vector3(x, y, z)); parti.push(ramo([[x, y - 0.1, z], [x + tra(-0.02, 0.02), y + 0.3, z], [x + tra(-0.04, 0.04), y + 0.62, z]], [0.05, 0.046, 0.042], 8, 6), new THREE.SphereGeometry(0.044, 8, 6).translate(x, y + 0.62, z) as THREE.BufferGeometry); APPOGGI.push([x, z, 0.25, 0.5]); }
  for (let i = 0; i + 1 < alti.length; i++) for (const h of [0.24, 0.47]) { const a = alti[i], b = alti[i + 1], d = tra(-0.03, 0.03); parti.push(ramo([[a.x, a.y + h + d, a.z], [(a.x + b.x) / 2, (a.y + b.y) / 2 + h - 0.015, (a.z + b.z) / 2], [b.x, b.y + h - d, b.z]], [0.033, 0.03, 0.033], 7, 6)); }
  const m = new THREE.Mesh(mergeGeometries(parti)!, materiale({ colore: '#a98660', terra: false, forzaRilievo: 0.03, grana: 'float v = rum3(vMondo * vec3(20., 12., 20.)); rilievo = v; c *= .72 + .5 * v;' })); m.castShadow = m.receiveShadow = true; return m;
}

function creaFumo() {
  const n = 9, g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); g.setAttribute('iK', new THREE.InstancedBufferAttribute(new Float32Array([...Array(n).keys()].map((i) => i / n)), 1)); g.instanceCount = n;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: U.uT, uNotte: U.uNotte }, vertexShader: 'attribute float iK; uniform float uT; varying vec2 vU; varying float vK; void main() { vU = uv - .5; float k = fract(iK + uT * .045); vK = k; vec3 p = vec3(sin(k * 5. + iK * 9.) * .12 * k + k * k * .7, k * 1.7, -k * .3); vec4 mv = modelViewMatrix * vec4(p, 1.); mv.xy += position.xy * (.18 + k * .62); gl_Position = projectionMatrix * mv; }', fragmentShader: 'uniform float uNotte; varying vec2 vU; varying float vK; void main() { float a = smoothstep(.5, .05, length(vU)) * smoothstep(0., .12, vK) * smoothstep(1., .35, vK) * .4; gl_FragColor = vec4(mix(vec3(.93, .93, .92) - vU.y * -.1, vec3(.42, .44, .62), uNotte), a); }' }));
  m.frustumCulled = false; m.renderOrder = 3; return m;
}
