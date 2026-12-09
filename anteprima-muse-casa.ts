// Pagina di PROVA (anteprima-muse): la casa della volpe rifatta come nei disegni di Muse.
// Forma nuova (non la scatola di prima): casetta col tetto a due falde di tegole che sporge,
// zoccolo di pietra, porta ad arco, finestre con cornice e luce calda. 4 livelli ben diversi:
// 1 casetta, 2 portico coi fiori, 3 camino col fumo + abbaino + balconcino, 4 bottega famosa (tenda, insegna, bandiera).
import * as THREE from 'three';
import { contorno, materiale, ombra as ombraMorbida } from './src/scena/ps1';

export interface TextureCasa { muro: THREE.Texture; tetto: THREE.Texture; porta: THREE.Texture; legno: THREE.Texture; pietra: THREE.Texture; tenda: THREE.Texture; insegna: THREE.Texture }
export interface ColoriCasa { muro: string; tetto: string; porta: string }

const box = (w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0) => {
  const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  o.position.set(x, y, z);
  return o;
};
const cil = (r1: number, r2: number, h: number, m: THREE.Material, x = 0, y = 0, z = 0, s = 12) => {
  const o = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, s), m);
  o.position.set(x, y, z);
  return o;
};
/** Ripete la texture in proporzione alla grandezza del pezzo (così le assi e le tegole hanno sempre la stessa misura). */
function ripeti(t: THREE.Texture, rx: number, ry: number) {
  const c = t.clone();
  c.wrapS = c.wrapT = THREE.RepeatWrapping;
  c.repeat.set(rx, ry);
  c.needsUpdate = true;
  return c;
}

/** Tetto a due falde (due lastre inclinate) che sporge sui lati, più i due triangoli dei timpani. */
function tetto(g: THREE.Group, larg: number, prof: number, y0: number, alto: number, mTetto: (rx: number, ry: number) => THREE.Material, mMuro: THREE.Material, z0 = 0) {
  const sporgenza = 0.28;
  const mezza = prof / 2 + sporgenza;
  const falda = Math.hypot(mezza, alto);
  const ang = Math.atan2(alto, mezza);
  for (const s of [-1, 1]) {
    const f = box(larg + sporgenza * 2, 0.1, falda, mTetto((larg + 0.6) / 0.55, falda / 0.55));
    f.position.set(0, y0 + alto / 2 + 0.04, z0 + s * mezza / 2);
    f.rotation.x = s * ang;
    g.add(f);
  }
  // colmo
  const colmo = cil(0.08, 0.08, larg + sporgenza * 2 + 0.04, mTetto(4, 0.3), 0, y0 + alto + 0.06, z0, 8);
  colmo.rotation.z = Math.PI / 2;
  g.add(colmo);
  // timpani (triangoli di muro)
  const forma = new THREE.Shape([new THREE.Vector2(-prof / 2, 0), new THREE.Vector2(prof / 2, 0), new THREE.Vector2(0, alto * (prof / 2) / mezza)]);
  const tri = new THREE.ExtrudeGeometry(forma, { depth: larg - 0.02, bevelEnabled: false });
  tri.translate(0, 0, -(larg - 0.02) / 2);
  const t = new THREE.Mesh(tri, mMuro);
  t.rotation.y = Math.PI / 2;
  t.position.set(0, y0, z0);
  g.add(t);
}

function finestra(g: THREE.Group, x: number, y: number, z: number, legno: THREE.Material, vetro: THREE.Material, w = 0.42, h = 0.46) {
  g.add(box(w + 0.1, h + 0.1, 0.06, legno, x, y, z));
  g.add(box(w, h, 0.07, vetro, x, y, z + 0.01));
  g.add(box(0.04, h, 0.08, legno, x, y, z + 0.02));
  g.add(box(w, 0.04, 0.08, legno, x, y, z + 0.02));
  g.add(box(w + 0.22, 0.06, 0.14, legno, x, y - h / 2 - 0.06, z + 0.05)); // davanzale
}

function vasoFiori(g: THREE.Group, x: number, y: number, z: number, colori: string[]) {
  g.add(cil(0.12, 0.09, 0.18, materiale({ color: '#c8603a' }), x, y + 0.09, z, 10));
  colori.forEach((c, i) => {
    const a = i * 2.1;
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), materiale({ color: c, rim: 0.2 }));
    f.position.set(x + Math.cos(a) * 0.07, y + 0.24 + (i % 2) * 0.04, z + Math.sin(a) * 0.07);
    g.add(f);
  });
  const foglie = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), materiale({ color: '#4e8a3a' }));
  foglie.position.set(x, y + 0.2, z);
  foglie.scale.y = 0.6;
  g.add(foglie);
}

export function creaCasaMuse(livello: number, c: ColoriCasa, T: TextureCasa): THREE.Group {
  const g = new THREE.Group();
  const tinta = (col: string, k: number) => new THREE.Color(col).lerp(new THREE.Color('#ffffff'), k);
  const L = 2.3, P = 1.9, H = 1.45; // casetta bassa e larga: il tetto grande la copre come un cappello
  const muro = materiale({ color: tinta(c.muro, 0.35), map: ripeti(T.muro, L / 0.9, H / 0.9), rim: 0.15 });
  const muroLato = materiale({ color: tinta(c.muro, 0.35), map: ripeti(T.muro, P / 0.9, H / 0.9), rim: 0.15 });
  const mTetto = (rx: number, ry: number) => materiale({ color: new THREE.Color(c.tetto).multiplyScalar(1.25), map: ripeti(T.tetto, rx, ry), rim: 0.35 });
  const pietra = materiale({ color: '#e8e0d0', map: ripeti(T.pietra, 3, 0.5) });
  const legno = materiale({ color: '#b88a5a', map: ripeti(T.legno, 1, 1) });
  const legnoScuro = materiale({ color: '#8a5a36' });
  const vetro = materiale({ color: '#ffd27a', emissive: '#ffb84a', emissiveIntensity: 0.35, rim: 0 });
  const portaM = materiale({ color: tinta(c.porta, 0.1), map: ripeti(T.porta, 1, 1) });

  // zoccolo di pietra e muri
  g.add(box(L + 0.12, 0.28, P + 0.12, pietra, 0, 0.14, 0));
  const corpo = new THREE.Group();
  corpo.add(box(L, H, 0.02, muro, 0, 0.28 + H / 2, P / 2 - 0.01));
  corpo.add(box(L, H, 0.02, muro, 0, 0.28 + H / 2, -P / 2 + 0.01));
  corpo.add(box(0.02, H, P, muroLato, -L / 2 + 0.01, 0.28 + H / 2, 0));
  corpo.add(box(0.02, H, P, muroLato, L / 2 - 0.01, 0.28 + H / 2, 0));
  corpo.add(box(L - 0.04, H, P - 0.04, materiale({ color: tinta(c.muro, 0.3) }), 0, 0.28 + H / 2, 0));
  g.add(corpo);
  // travi d'angolo in legno (stile cottage)
  for (const x of [-L / 2, L / 2]) for (const z of [-P / 2, P / 2]) g.add(box(0.09, H, 0.09, legnoScuro, x, 0.28 + H / 2, z));
  g.add(box(L + 0.1, 0.08, 0.08, legnoScuro, 0, 0.28 + H, P / 2));

  // tetto a due falde, grande e sporgente (girato: le falde verso davanti e dietro)
  const t = new THREE.Group();
  tetto(t, L, P, 0, 1.15, mTetto, muroLato);
  t.position.y = 0.28 + H;
  g.add(t);

  // porta ad arco
  const zF = P / 2 + 0.02;
  g.add(box(0.62, 0.86, 0.06, portaM, 0, 0.28 + 0.43, zF));
  const arco = cil(0.31, 0.31, 0.06, portaM, 0, 0.28 + 0.86, zF, 16);
  arco.rotation.x = Math.PI / 2;
  g.add(arco);
  g.add(box(0.74, 0.07, 0.1, legnoScuro, 0, 0.28 + 0.02, zF + 0.02));
  const pomo = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), materiale({ color: '#e0b040', rim: 0.6 }));
  pomo.position.set(0.2, 0.28 + 0.48, zF + 0.05);
  g.add(pomo);
  finestra(g, -0.72, 0.28 + 0.82, zF, legnoScuro, vetro);
  finestra(g, 0.72, 0.28 + 0.82, zF, legnoScuro, vetro);
  // gradino di pietra
  g.add(box(0.9, 0.12, 0.4, pietra, 0, 0.06, zF + 0.22));

  if (livello >= 2) {
    // 2: il portico di legno coi fiori
    const zp = zF + 0.55;
    g.add(box(L + 0.2, 0.12, 1.0, legno, 0, 0.12, zF + 0.4));
    for (const x of [-L / 2, -0.5, 0.5, L / 2]) g.add(box(0.1, H - 0.1, 0.1, legnoScuro, x, 0.18 + (H - 0.1) / 2, zp + 0.3));
    g.add(box(L + 0.3, 0.1, 0.12, legnoScuro, 0, 0.2 + H - 0.08, zp + 0.3));
    // tettuccio del portico (nella bottega famosa al suo posto c'è la tenda a strisce)
    if (livello < 4) {
    const tp = box(L + 0.5, 0.08, 1.15, mTetto(5, 2), 0, 0.28 + H - 0.05, zF + 0.5);
    tp.rotation.x = 0.22;
    g.add(tp);
    }
    // ringhiera ai lati
    for (const s of [-1, 1]) {
      g.add(box(0.6, 0.06, 0.06, legnoScuro, s * (L / 2 - 0.25), 0.6, zp + 0.3));
      for (let k = 0; k < 4; k++) g.add(box(0.04, 0.4, 0.04, legno, s * (L / 2 - 0.05 - k * 0.15), 0.4, zp + 0.3));
    }
    vasoFiori(g, -0.75, 0.18, zp + 0.05, ['#f2a8c0', '#fff3e0', '#f2a8c0']);
    vasoFiori(g, 0.75, 0.18, zp + 0.05, ['#f2c84a', '#e8584a', '#f2c84a']);
  }
  if (livello >= 3) {
    // 3: il camino di pietra col fumo e l'abbaino sul tetto
    const cam = box(0.42, 1.3, 0.42, materiale({ color: '#d8d0c0', map: ripeti(T.pietra, 1, 2) }), L / 2 - 0.45, 0.28 + H + 0.9, -0.35);
    g.add(cam);
    g.add(box(0.5, 0.1, 0.5, materiale({ color: '#8a8478' }), L / 2 - 0.45, 0.28 + H + 1.58, -0.35));
    const fumo = materiale({ color: '#e8e8ee', rim: 0.1, transparent: true, opacity: 0.6 });
    [[0, 1.74, 0.1], [0.1, 1.95, 0.13], [0.02, 2.2, 0.15], [0.16, 2.48, 0.17]].forEach(([dx, y, r]) => {
      const p = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), fumo);
      p.position.set(L / 2 - 0.45 + dx, 0.28 + H + y, -0.35);
      p.userData.senzaContorno = true;
      g.add(p);
    });
    // abbaino: casettina sul tetto con la finestrella
    const ab = new THREE.Group();
    ab.add(box(0.6, 0.5, 0.5, muro, 0, 0.25, 0));
    tetto(ab, 0.6, 0.5, 0.5, 0.32, mTetto, muroLato);
    finestra(ab, 0, 0.27, 0.26, legnoScuro, vetro, 0.28, 0.3);
    ab.rotation.y = Math.PI / 2;
    const abb = new THREE.Group();
    abb.add(ab);
    abb.rotation.y = -Math.PI / 2;
    abb.position.set(-0.35, 0.28 + H + 0.18, 0.55);
    g.add(abb);
  }
  if (livello >= 4) {
    // 4: bottega famosa: tenda a strisce, insegna, bandiera e stella in cima
    const tenda = new THREE.Mesh(new THREE.BoxGeometry(L + 0.2, 0.05, 0.7), materiale({ color: '#ffffff', map: ripeti(T.tenda, 3, 1) }));
    tenda.position.set(0, 0.28 + H - 0.02, zF + 0.55);
    tenda.rotation.x = 0.42;
    g.add(tenda);
    for (let k = 0; k < 9; k++) {
      const fr = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.14, 3), materiale({ color: k % 2 ? '#e8584a' : '#fff6e3' }));
      fr.position.set(-L / 2 + 0.1 + k * ((L) / 8), 0.28 + H - 0.2, zF + 0.88);
      fr.rotation.x = Math.PI;
      g.add(fr);
    }
    const ins = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.3), new THREE.MeshBasicMaterial({ map: T.insegna, transparent: true }));
    ins.position.set(0, 0.28 + H + 0.3, zF + 0.32);
    ins.userData.senzaContorno = true;
    g.add(ins);
    const asta = cil(0.03, 0.03, 1.6, legnoScuro, -L / 2 - 0.1, 0.28 + H + 1.2, P / 2 - 0.1, 6);
    asta.rotation.z = 0.12;
    g.add(asta);
    const forma = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0.7, 0.12), new THREE.Vector2(0.5, 0.22), new THREE.Vector2(0.72, 0.36), new THREE.Vector2(0, 0.34)]);
    const band = new THREE.Mesh(new THREE.ExtrudeGeometry(forma, { depth: 0.02, bevelEnabled: false }), materiale({ color: '#e8584a', side: THREE.DoubleSide }));
    band.position.set(-L / 2 - 0.2, 0.28 + H + 1.55, P / 2 - 0.1);
    g.add(band);
    const stella = new THREE.Shape();
    for (let k = 0; k < 10; k++) { const r = k % 2 ? 0.07 : 0.17, a = (k / 10) * Math.PI * 2 + Math.PI / 2; k ? stella.lineTo(Math.cos(a) * r, Math.sin(a) * r) : stella.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    const st = new THREE.Mesh(new THREE.ExtrudeGeometry(stella, { depth: 0.05, bevelEnabled: false }), materiale({ color: '#f2c84a', emissive: '#f2b43c', emissiveIntensity: 0.3 }));
    st.position.set(0, 0.28 + H + 1.4, P / 2 + 0.2);
    g.add(st);
    vasoFiori(g, -1.2, 0.18, zF + 0.95, ['#f2a8c0', '#f2c84a', '#fff3e0']);
    vasoFiori(g, 1.2, 0.18, zF + 0.95, ['#e8584a', '#f2a8c0', '#f2c84a']);
  }
  // ombra morbida sotto la casa
  const c2 = contorno(g);
  c2.add(ombraMorbida(2.0));
  return c2;
}
