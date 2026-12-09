// Pagina di PROVA (non fa parte del gioco): un pezzetto di villaggio disegnato due volte,
// ?v=prima com'è oggi e ?v=dopo con le indicazioni grafiche di Muse (palette, texture, icone, fumetti).
// Il gioco vero non cambia: qui si sostituiscono colori e texture solo su questi pochi modelli.
import '@fontsource-variable/nunito/wght.css';
import * as THREE from 'three';
import { mount } from 'svelte';
import Icona from './src/componenti/Icona.svelte';
import { creaAnimale, creaCasaAnimale, creaAlbero, creaCespuglio, creaFiore, creaFungo, creaPino, creaPozzo, creaSasso, posa, rifinisci } from './src/scena/modelli';
import { creaCasaMuse } from './anteprima-muse-casa';
import { FORME, MANTI, PROPORZIONI, type Mantello } from './src/scena/animali3d';
import { CURVA, matContorno, materiale, materialeTerreno } from './src/scena/ps1';
import type { Emozione, Specie } from './src/lib/tipi';

// mondo curvo come nel gioco (così si vede il cielo dietro il prato)
void CURVA;
const q = new URLSearchParams(location.search);
// v=prima (com'è oggi), v=dopo (palette e texture di Muse), v=forte (in più: animali rifatti come le schede, contorni e luce più decisi)
const forte = q.get('v') === 'forte';
const dopo = q.get('v') === 'dopo' || forte;
document.getElementById(forte ? 'aForte' : dopo ? 'aDopo' : 'aPrima')!.classList.add('attivo');
if (q.has('foto')) document.getElementById('scelta')!.style.display = 'none';

const palette = await (await fetch('./muse/palette.json')).json();
const paletteUi = (await (await fetch('./muse/palette-ui.json')).json()).ui;

// ---------- texture di Muse ----------
const caricatore = new THREE.TextureLoader();
async function tex(nome: string, ripeti = 1, fitta = 1) {
  let t: THREE.Texture = await caricatore.loadAsync('./muse/texture/' + nome + '.png');
  if (fitta > 1) {
    // il prato di Muse ha i fiorellini grandi per la scala del gioco: lo ripeto più fitto nella stessa immagine
    const img = t.image as HTMLImageElement, cv = document.createElement('canvas');
    cv.width = cv.height = img.width;
    const x = cv.getContext('2d')!, l = img.width / fitta;
    for (let i = 0; i < fitta; i++) for (let j = 0; j < fitta; j++) x.drawImage(img, i * l, j * l, l, l);
    t = new THREE.CanvasTexture(cv);
  }
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.repeat.set(ripeti, ripeti);
  return t;
}

// ---------- 1. animali: i mantelli presi dalla palette a zone di Muse ----------
const SPECIE_PROVA: Specie[] = ['volpe', 'maiale', 'riccio'];
if (dopo) {
  const zone: (keyof Mantello)[] = ['corpo', 'pancia', 'muso', 'zampe', 'extra', 'occhi'];
  for (const s of SPECIE_PROVA) {
    palette.animali[s].forEach((m: Record<string, string>, i: number) => {
      if (!MANTI[s][i]) return;
      for (const z of zone) if (m[z]) MANTI[s][i][z] = m[z].toLowerCase();
    });
    // "cartonato-realistica, meno gonfia": testa un po' più piccola, muso più lungo, zampe più lunghe, corpo meno largo
    const F = FORME[s];
    F.testa *= 0.86; F.P.testa *= 0.9; if (s === 'volpe') { F.muso.l *= 1.22; F.P.muso *= 1.1; } F.guance *= 0.7;
    F.gamba *= 1.18; F.P.gamba *= 1.1; F.W *= 0.86; F.H *= 0.94; F.L *= 1.06;
    F.P.torso = [F.P.torso[0] * 0.9, F.P.torso[1] * 1.04, F.P.torso[2] * 0.9];
    if (forte) {
      // come nelle schede di Muse: corpo lungo, zampe vere, testa piccola rispetto al corpo
      F.gamba *= 1.2; F.L *= 1.12; F.W *= 0.9; F.testa *= 0.9; if (s === 'volpe') F.muso.l *= 1.1;
      F.P.gamba *= 1.25; F.P.testa *= 0.92; F.P.braccio *= 1.1;
    }
  }
}
if (forte) {
  // cuccioli meno "testoni" e occhi meno enormi (le schede di Muse hanno occhi da persona, non da peluche)
  Object.assign(PROPORZIONI, { anatomia: true, testaCucciolo: 1.0, musoCucciolo: 0.95, occhiCucciolo: 1.05, corpoCucciolo: 1.0, occhiAdulto: 1.05 });
  // il LEGGIMI di Muse dice che oggi il contorno è "pesante": più sottile, sempre marrone #3B2616
  const prima = matContorno.onBeforeCompile;
  matContorno.color.set(palette.contorno);
  matContorno.onBeforeCompile = (sh, rr) => { prima.call(matContorno, sh, rr); sh.vertexShader = sh.vertexShader.replace('normal * 0.018', 'normal * 0.012'); };
  matContorno.customProgramCacheKey = () => 'contorno-forte';
}

// ---------- scena ----------
const W = innerWidth, H = innerHeight;
const r = new THREE.WebGLRenderer({ canvas: document.getElementById('c') as HTMLCanvasElement, antialias: true, alpha: true, preserveDrawingBuffer: true });
r.setPixelRatio(Math.min(devicePixelRatio, 2));
r.setSize(W, H);
r.outputColorSpace = THREE.SRGBColorSpace;
r.setClearColor(0x000000, 0);
const sc = new THREE.Scene();
const luce = dopo ? palette.luce : { ambienteGiorno: '#bfe0ff', soleGiorno: '#fff1d6' };
// più spinto: sole più caldo e forte, luce d'ambiente più bassa (ombre toon più nette)
sc.add(new THREE.HemisphereLight(luce.ambienteGiorno, '#c9a27a', forte ? 0.95 : 1.25));
const sole = new THREE.DirectionalLight(forte ? '#ffe4b8' : luce.soleGiorno, forte ? 2.8 : 2.2);
sole.position.set(4, 6, 5);
sc.add(sole);

// cielo: azzurro in alto, chiaro all'orizzonte
const cielo = dopo ? palette.cielo.mezzogiorno : { alto: '#4a98d6', orizzonte: '#a9cfe4' };
sc.fog = new THREE.Fog(cielo.orizzonte, 12, 30);

// prato
const terreno = materialeTerreno();
const u = terreno.userData.uniform;
u.uSentiero.value = forte ? 0 : 1;
if (forte) {
  // villaggio rifatto: piazza tonda di terra battuta al centro e 4 sentieri, ognuno di un materiale (terra, sassi, mattoni, ghiaia)
  u.uConsumato.value = 0.01;
  const mask = u.tSentiero.value as THREE.DataTexture;
  const d = mask.image.data as Uint8Array, N = 128;
  const metti = (x: number, z: number, canale: number) => {
    const i = Math.round(x * 2 + 64), j = Math.round(z * 2 + 64);
    if (i < 0 || j < 0 || i >= N || j >= N) return;
    d[(j * N + i) * 4 + canale] = 255;
  };
  const CENTRO = [0, 0.6], RP = 3.3;
  for (let x = -6; x <= 6; x += 0.25) for (let z = -6; z <= 6; z += 0.25) {
    const r = Math.hypot(x - CENTRO[0], z - CENTRO[1]);
    if (r < RP + Math.sin(Math.atan2(z, x) * 5) * 0.18) metti(x, z, 0);
  }
  // sentieri: verso la casa (sassi), verso destra (mattoni), verso sinistra (ghiaia), verso chi guarda (terra)
  const sentiero = (dx: number, dz: number, canale: number, larg = 0.75, da = RP - 0.3, a = 22) => {
    for (let t = da; t < a; t += 0.2) {
      const curva = Math.sin(t * 0.45) * 0.6;
      const cx = CENTRO[0] + dx * t - dz * curva, cz = CENTRO[1] + dz * t + dx * curva;
      for (let w = -larg; w <= larg; w += 0.25) metti(cx - dz * w, cz + dx * w, canale);
    }
  };
  sentiero(0, -1, 1, 0.6, RP - 0.3, 4.6); sentiero(1, 0, 2); sentiero(-1, 0, 3); sentiero(0, 1, 0);
  mask.needsUpdate = true;
}
if (dopo) {
  u.tErba.value = forte ? await tex('terreno/erba-lontana') : await tex('terreno/erba-prato', 1, 2);
  u.tTerra.value = await tex('terreno/terra-battuta');
  u.tSassi.value = await tex('terreno/sentiero-sassi');
  u.tMattoni.value = await tex('terreno/sentiero-mattoni');
}
const prato = new THREE.Mesh(new THREE.PlaneGeometry(160, 160, 160, 160), terreno);
prato.rotation.x = -Math.PI / 2;
sc.add(prato);

// ---------- 2. la casa della volpe ----------
const EMOZIONE: Emozione = (q.get('e') as Emozione) ?? 'gioia';
const LIVELLO = +(q.get('livello') ?? (forte ? 3 : 2));
const T_CASA = forte ? {
  muro: await tex('case/muro-intonaco'), tetto: await tex('case/tetto-tegole'), porta: await tex('case/porta-legno'), legno: await tex('case/legno-tronco'),
  pietra: await tex('case/muro-pietra'), tenda: await tex('case/tenda-strisce'), insegna: await caricatore.loadAsync('./muse/decorazioni/insegna-fornaio-512x128.png'),
} : null;
if (T_CASA) T_CASA.insegna.colorSpace = THREE.SRGBColorSpace;
// la casa rifatta (forma nuova) usa i colori del tetto di Muse: tegole rosse come nei disegni, muri chiari, porta di legno
const COLORI_MUSE = { muro: '#fff1dc', tetto: '#c8563a', porta: '#a8784c' };
const casa = forte ? creaCasaMuse(LIVELLO, COLORI_MUSE, T_CASA!) : creaCasaAnimale('volpe', EMOZIONE, 'adulto', null, LIVELLO);
casa.position.set(0, 0, forte ? -4.3 : -3.6);
sc.add(casa);
if (dopo && !forte) await vestiCasa(casa, palette.case[EMOZIONE]);
if (forte && q.has('livelli')) {
  // i 4 livelli uno accanto all'altro (si vede solo con ?livelli)
  sc.remove(casa);
  [1, 2, 3, 4].forEach((l, k) => { const c = creaCasaMuse(l, COLORI_MUSE, T_CASA!); c.position.set((k - 1.5) * 4.4, 0, -1.5); c.userData.livello = true; sc.add(c); });
}

/** Rimette alla casa i materiali di Muse: muro di assi, tetto di tegole, porta di legno (colori dell'emozione). */
async function vestiCasa(g: THREE.Object3D, c: { muro: string; tetto: string; porta: string }) {
  const T = {
    muro: await tex('case/muro-legno-assi', 2), tetto: await tex('case/tetto-tegole', 3),
    porta: await tex('case/porta-legno'), legno: await tex('case/legno-tronco', 2), pietra: await tex('case/muro-pietra', 2),
  };
  const vicino = (a: THREE.Color, b: string, tol = 0.06) => { const x = new THREE.Color(b); return Math.abs(a.r - x.r) + Math.abs(a.g - x.g) + Math.abs(a.b - x.b) < tol * 3; };
  const colorePittura = (m: THREE.MeshToonMaterial) => {
    const img = m.map?.image as HTMLCanvasElement | undefined;
    if (!img?.getContext) return null;
    // il colore medio della pittura (non un punto solo: le tegole hanno le righe)
    const d = img.getContext('2d')!.getImageData(0, 0, img.width, img.height).data;
    let r = 0, g = 0, b = 0;
    for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; }
    const n = (d.length / 4) * 255;
    return new THREE.Color().setRGB(r / n, g / n, b / n, THREE.SRGBColorSpace);
  };
  // le texture di Muse sono già chiare e "colorate di base": il colore dell'emozione le tinge, schiarito un po'
  const tinta = (col: string, k: number) => new THREE.Color(col).lerp(new THREE.Color('#ffffff'), k).multiplyScalar(1.12);
  const nuovi = new Map<THREE.Material, THREE.Material>();
  g.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || !(o.material instanceof THREE.MeshToonMaterial)) return;
    const m = o.material;
    if (nuovi.has(m)) { o.material = nuovi.get(m)!; return; }
    const dip = colorePittura(m);
    let n: THREE.Material | null = null;
    if ((!m.map && vicino(m.color, c.tetto, 0.02)) || (dip && vicino(dip, c.tetto, 0.12))) n = materiale({ color: new THREE.Color(c.tetto).multiplyScalar(1.3), map: T.tetto, rim: 0.4 });
    else if (!m.map && vicino(m.color, c.porta, 0.02)) n = materiale({ color: tinta(c.porta, 0.15), map: T.porta });
    else if ((dip && vicino(dip, c.muro, 0.08)) || (!m.map && vicino(m.color, c.muro, 0.02))) n = materiale({ color: tinta(c.muro, 0.55), map: T.muro, rim: 0.2 });
    else if (dip && vicino(dip, '#c48c58', 0.12)) n = materiale({ color: '#ffffff', map: T.legno });
    else if (dip && vicino(dip, '#9c968c', 0.12)) n = materiale({ color: '#ffffff', map: T.pietra });
    if (n) { nuovi.set(m, n); o.material = n; }
  });
}

// ---------- 3. alberi, cespugli, fiori ----------
const albero = creaAlbero(1.25, 0);
albero.position.set(3.7, 0, -3.2);
sc.add(albero);
const albero2 = creaAlbero(1.05, 2);
albero2.position.set(-4.3, 0, -5.2);
sc.add(albero2);
const cesp = creaCespuglio(1.1, 0);
cesp.position.set(-2.9, 0, -2.4);
sc.add(cesp);
const fiori = dopo ? ['#f2a8c0', '#f2c84a', '#fff3e0', '#a58be0'] : ['#ff8fb1', '#ffd34d', '#ffffff', '#b48cff'];
[[-2.3, 0.2], [-2.6, 0.7], [2.4, 0.5], [2.9, -0.2], [2.2, 1.2], [-1.9, 1.4], [3.3, 0.9], [-3.1, -0.2]].forEach(([x, z], i) => {
  const f = creaFiore(fiori[i % fiori.length]);
  f.position.set(x, 0, z);
  sc.add(f);
});
if (dopo) {
  // chiome e tronchi coi verdi e i marroni di Muse (tavola "storybook trees")
  const { verdeChiaro, verdeMedio } = palette.stagioni.estate.chiome;
  const verdi = [palette.terreno.erbaMedio, verdeMedio, verdeChiaro, palette.terreno.erbaScuro];
  const foglie = (i: number) => {
    // più spinto: tinta piena toon, niente "texture lucida a macchie" (LEGGIMI di Muse)
    if (forte) return materiale({ color: verdi[i % 4], rim: 0.25 });
    const cv = document.createElement('canvas'); cv.width = cv.height = 128;
    const x = cv.getContext('2d')!;
    x.fillStyle = verdi[i % 4]; x.fillRect(0, 0, 128, 128);
    // ciuffi di foglie più chiari in alto e più scuri in basso, a macchie tonde come nella tavola
    for (let k = 0; k < 60; k++) {
      const px = (k * 47) % 128, py = (k * 29 + i * 13) % 128, rr = 6 + (k % 5) * 2;
      x.fillStyle = k % 3 === 0 ? palette.terreno.erbaChiaro : k % 3 === 1 ? verdi[(i + 1) % 4] : palette.terreno.erbaScuro;
      x.globalAlpha = 0.55; x.beginPath(); x.arc(px, py, rr, 0, Math.PI * 2); x.fill();
    }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return materiale({ color: '#ffffff', map: t, rim: 0.3 });
  };
  const corteccia = materiale({ color: '#c08a60', map: await tex('case/corteccia') });
  [[albero, 0], [albero2, 2], [cesp, 1]].forEach(([g, i]) => {
    const chiome = new Map<THREE.Material, THREE.Material>();
    (g as THREE.Object3D).traverse((o) => {
      if (!(o instanceof THREE.Mesh) || !(o.material instanceof THREE.MeshToonMaterial)) return;
      const tronco = o.geometry.type === 'CylinderGeometry' || (o.geometry.boundingBox ?? (o.geometry.computeBoundingBox(), o.geometry.boundingBox!)).max.y < 1.25 && (g as THREE.Object3D) !== cesp;
      if (!chiome.has(o.material)) chiome.set(o.material, tronco ? corteccia : foglie(i as number));
      o.material = chiome.get(o.material)!;
    });
  });
}

if (forte) {
  // macchie di fiori: piccoli gruppi fitti invece di fiori sparsi
  const gruppi = [[-4.2, 1.8], [4.4, 2.2], [-3.6, 4.2], [3.2, 4.6], [5.4, -0.8], [-5.6, -1.2]];
  gruppi.forEach(([gx, gz], gi) => {
    for (let k = 0; k < 9; k++) {
      const f = creaFiore(fiori[(gi + k) % fiori.length]);
      const a = k * 2.4, rr = 0.15 + (k % 3) * 0.22;
      f.position.set(gx + Math.cos(a) * rr, 0, gz + Math.sin(a) * rr);
      f.scale.setScalar(0.9 + (k % 2) * 0.25);
      sc.add(f);
    }
  });
}

if (forte) {
  // punti di riferimento e profondità: pozzo in piazza, pini dietro, funghi e sassi intorno agli alberi
  albero.position.set(4.6, 0, -2.6); albero2.position.set(-4.8, 0, -3.6); cesp.position.set(-2.6, 0, -3.2);
  const pozzo = creaPozzo(); pozzo.position.set(-2.1, 0, 0.0); sc.add(pozzo);
  [[-7, -8, 1.3], [-5.2, -9.5, 1.1], [6.4, -8.6, 1.4], [8.2, -6.4, 1.1], [2.8, -10, 1.2], [-9, -5, 1.2]].forEach(([x, z, k]) => { const p = creaPino(k); p.position.set(x, 0, z); sc.add(p); });
  [[4.0, -1.6], [4.6, -1.4], [-4.3, -2.7], [5.2, -2.0]].forEach(([x, z], i) => { const f = creaFungo(1 + (i % 2) * 0.4); f.position.set(x, 0, z); sc.add(f); });
  [[3.6, 1.6, 0.5], [-3.9, 2.2, 0.6], [2.6, -2.8, 0.45], [-1.4, -2.6, 0.4], [5.8, 1.2, 0.7]].forEach(([x, z, k]) => { const ss = creaSasso(k); ss.position.set(x, 0, z); sc.add(ss); });
  [[-3.0, -2.0, 0.9, 2], [3.2, -3.4, 1.0, 1], [6.0, -0.4, 1.2, 0]].forEach(([x, z, k, t]) => { const c = creaCespuglio(k, t); c.position.set(x, 0, z); sc.add(c); });
}

// ---------- 4. gli animali sul sentiero ----------
const animali: { specie: Specie; fase: 'cucciolo' | 'adulto'; x: number; z: number; rot: number }[] = [
  { specie: 'volpe', fase: 'adulto', x: -1.15, z: 1.0, rot: 0.55 },
  { specie: 'maiale', fase: 'cucciolo', x: 0.3, z: 1.35, rot: -0.25 },
  { specie: 'riccio', fase: 'cucciolo', x: 1.5, z: 1.15, rot: -0.7 },
];
if (!q.has('livelli')) animali.forEach((d, i) => {
  const a: any = { vestiti: [], xp: 0, id: 'muse' + i, nome: '', specie: d.specie, sesso: i % 2 ? 'm' : 'f', fase: d.fase, mestiere: null,
    aspetto: { manto: 0, tratto: '-', forma: forte ? 0.5 : 0, occhi: 0.5, orecchie: forte ? 0.9 : 0.5, taglia: 1, lato: 1 } };
  const m = creaAnimale(a);
  for (let k = 0; k < 40; k++) rifinisci(m, 0.05, 1 + k * 0.05);
  posa(m, 0);
  m.gruppo.position.set(d.x, 0, d.z);
  m.gruppo.rotation.y = q.has('vicino') ? [0.85, -0.95, -1.15][i] : d.rot; // da vicino: di tre quarti, come le schede
  sc.add(m.gruppo);
});

// ---------- telecamera ----------
const cam = new THREE.PerspectiveCamera(W < H ? 52 : 34, W / H, 0.1, 100);
if (q.has('livelli')) {
  for (const o of [...sc.children]) if (!(o instanceof THREE.Light) && o !== prato && !o.userData.livello) o.visible = false;
  cam.position.set(0, 4.6, 16.5); cam.lookAt(0, 1.4, -1.5);
}
else if (q.has('vicino')) { cam.position.set(0.2, 1.7, 4.6); cam.lookAt(0.2, 0.45, 1.1); }
else { cam.position.set(0, 4.4, 9.0); cam.lookAt(0, 0.7, -0.6); }
cam.updateMatrixWorld();
// il cielo sfuma fino al colore dell'orizzonte proprio dove finisce il prato
const orizz = W < H ? 30 : 40;
document.getElementById('cielo')!.style.background = `linear-gradient(${cielo.alto} 0%, ${cielo.orizzonte} ${orizz.toFixed(1)}%)`;
r.render(sc, cam);

// ---------- 5. interfaccia: fumetto del corvo e barra in basso ----------
const ui = document.getElementById('ui')!;
if (q.has('vicino') || q.has('livelli')) ui.style.display = 'none';
const P = dopo
  ? { carta: paletteUi.fumetti.sfondo, bordo: paletteUi.fumetti.bordo, bordoL: '4px', raggio: '26px', targa: paletteUi.fumetti.targhettaNome, testo: paletteUi.testo,
      legno: paletteUi.barraBassa.legno, legnoS: paletteUi.barraBassa.legnoScuro, attivo: paletteUi.barraBassa.attivo, attivoT: paletteUi.barraBassa.attivoTesto, inattivoT: paletteUi.barraBassa.inattivo, cta: paletteUi.pulsanti.primario }
  : { carta: '#fff8e7', bordo: '#8a5a36', bordoL: '4px', raggio: '26px', targa: '#3b4a8a', testo: '#4a3424',
      legno: '#8a5a36', legnoS: '#5e3b22', attivo: '#fff8e7', attivoT: '#5e3b22', inattivoT: '#f6e3c4', cta: '#f07a4a' };
const largo = Math.min(W - 24, 540);
ui.innerHTML = `
  <div style="position:absolute;left:${W < H ? 12 : 24}px;top:${W < H ? Math.round(H * 0.04) : 34}px;width:${W < H ? W - 24 : Math.min(400, W * 0.32)}px;box-sizing:border-box;
    background:${P.carta};border:${P.bordoL} solid ${P.bordo};border-radius:${P.raggio};padding:22px 18px 16px;box-shadow:0 6px 0 ${P.legnoS},0 10px 24px rgba(0,0,0,.25)">
    <span style="position:absolute;top:-18px;left:18px;background:${P.targa};color:#fff;font-weight:800;padding:4px 16px;border-radius:999px;border:3px solid ${P.bordo};transform:rotate(-3deg);font-size:15px">Il corvo</span>
    <p style="margin:0;font-size:17px;line-height:1.45;font-weight:600;color:${P.testo}">Guarda chi è passato a trovarti stamattina: la volpe, il maialino e il riccio!</p>
  </div>
  <div style="position:absolute;left:50%;bottom:${Math.round(H * 0.12)}px;transform:translateX(-50%);display:${W < H ? 'block' : 'none'};background:${P.cta};color:#fff;font-weight:800;font-size:18px;white-space:nowrap;
    padding:12px 30px;border-radius:999px;border:3px solid ${dopo ? P.bordo : '#c0562c'};box-shadow:0 5px 0 ${dopo ? paletteUi.pulsanti.primarioScuro : '#c0562c'}">Scrivi nel diario</div>
  <nav id="barra" style="position:absolute;left:50%;bottom:8px;transform:translateX(-50%);width:${largo}px;box-sizing:border-box;display:flex;background:${P.legno};
    border:3px solid ${P.legnoS};border-radius:26px;box-shadow:0 5px 0 ${P.legnoS},0 10px 20px rgba(0,0,0,.25);padding:6px"></nav>`;
const voci: [string, string, string][] = [['villaggio', 'Villaggio', 'villaggio'], ['diario', 'Diario', 'diario'], ['storia', 'Storia', 'storia'], ['percorso', 'Percorso', 'percorso'], ['altro', 'Altro', 'impostazioni']];
const barra = document.getElementById('barra')!;
voci.forEach(([icona, nome, iconaMuse], i) => {
  const b = document.createElement('div');
  b.style.cssText = `flex:1;display:flex;flex-direction:column;align-items:center;gap:2px;padding:6px 2px;border-radius:18px;font-size:12px;font-weight:700;color:${i === 0 ? P.attivoT : P.inattivoT};${i === 0 ? 'background:' + P.attivo : ''}`;
  if (dopo) {
    const img = document.createElement('img');
    img.src = './muse/icone/' + iconaMuse + '.svg'; img.width = img.height = 28;
    b.appendChild(img);
  } else {
    const s = document.createElement('span');
    mount(Icona, { target: s, props: { nome: icona as any, taglia: 28 } });
    b.appendChild(s);
  }
  b.appendChild(document.createTextNode(nome));
  barra.appendChild(b);
});
if (forte && !q.has('vicino') && !q.has('livelli')) {
  // ---------- interfaccia RIFATTA (dalla descrizione dei mockup di Muse): un solo bordo, un solo raggio, una sola palette ----------
  const U = paletteUi, B = `4px solid ${U.contorno}`, tel = W < H, larg = tel ? W - 24 : Math.min(560, W * 0.44);
  const crema = U.pulsanti.crema, testo = U.testo;
  const oggi = new Date(2026, 11, 9).toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' });
  ui.innerHTML = `
  <div style="position:absolute;left:50%;top:12px;transform:translateX(-50%);width:${larg}px;box-sizing:border-box;display:flex;align-items:center;gap:10px;
    background:${crema};border:${B};border-radius:999px;padding:6px 8px 6px 18px;font-weight:800;color:${testo};box-shadow:0 4px 0 ${U.contorno}">
    <span style="font-size:17px;flex:1">Il villaggio di Giada</span>
    ${tel ? '' : `<span style="font-size:13px;font-weight:700;color:${U.testoSecondario}">${oggi}</span>`}
    <span style="display:flex;align-items:center;gap:4px;background:${U.sfondo.cremaScuro};border:3px solid ${U.contorno};border-radius:999px;padding:2px 10px 2px 4px;font-size:15px">
      <img src="./muse/icone/castagne.svg" width="24" height="24">42</span>
    <span style="width:30px;height:30px;border-radius:50%;background:${U.accenti.verde};border:3px solid ${U.contorno};color:#fff;display:grid;place-items:center;font-size:16px">?</span>
  </div>
  <div style="position:absolute;${tel ? `left:50%;transform:translateX(-50%);width:${larg}px` : 'left:24px;width:400px'};top:${tel ? 92 : 96}px;box-sizing:border-box;background:${U.fumetti.sfondo};
    border:${B};border-radius:28px;padding:22px 18px 14px;box-shadow:0 5px 0 ${U.contorno}">
    <span style="position:absolute;top:-17px;left:22px;background:${U.fumetti.targhettaNome};color:#fff;font-weight:800;padding:3px 16px;border-radius:999px;border:3px solid ${U.contorno};font-size:15px">Il corvo</span>
    <p style="margin:0;font-size:16px;line-height:1.45;font-weight:600;color:${testo}">Guarda chi è passato in piazza stamattina: la volpe, il maialino e il riccio!</p>
  </div>
  <div id="rapide" style="position:absolute;${tel ? `left:50%;bottom:170px;transform:translateX(-50%);width:${larg}px;justify-content:space-around` : 'right:24px;top:110px;flex-direction:column;gap:12px'};display:flex"></div>
  <div style="position:absolute;left:50%;bottom:${tel ? 100 : 96}px;transform:translateX(-50%);width:${larg}px;box-sizing:border-box;text-align:center;background:${U.pulsanti.primario};
    color:#fff;font-weight:800;font-size:20px;padding:13px 0;border-radius:999px;border:${B};box-shadow:0 5px 0 ${U.contorno}">✎ Scrivi nel diario</div>
  <nav id="barra2" style="position:absolute;left:50%;bottom:10px;transform:translateX(-50%);width:${larg}px;box-sizing:border-box;display:flex;background:${U.barraBassa.legno};
    border:${B};border-radius:32px;box-shadow:0 5px 0 ${U.contorno};padding:5px"></nav>`;
  const rapide = document.getElementById('rapide')!;
  for (const [ic, nome] of [['costruisci', 'Costruisci'], ['arreda', 'Arreda'], ['funghi', 'Funghi'], ['gita', 'Gita']]) {
    const d = document.createElement('div');
    d.style.cssText = `display:flex;flex-direction:column;align-items:center;gap:3px;font-weight:800;font-size:13px;color:${testo};text-shadow:0 0 6px #fff,0 0 3px #fff`;
    const tondo = document.createElement('div');
    tondo.style.cssText = `width:54px;height:54px;border-radius:50%;background:${crema};border:${B};display:grid;place-items:center;box-shadow:0 4px 0 ${U.contorno}`;
    mount(Icona, { target: tondo, props: { nome: ic as any, taglia: 32 } });
    d.append(tondo, nome);
    rapide.appendChild(d);
  }
  const barra2 = document.getElementById('barra2')!;
  voci.forEach(([, nome, iconaMuse], i) => {
    const b = document.createElement('div');
    b.style.cssText = `flex:1;display:flex;flex-direction:column;align-items:center;gap:1px;padding:5px 2px;border-radius:26px;font-size:12px;font-weight:800;
      color:${i === 0 ? U.barraBassa.attivoTesto : U.barraBassa.inattivo};${i === 0 ? `background:${U.barraBassa.attivo};border:3px solid ${U.contorno}` : 'border:3px solid transparent'}`;
    const ic = document.createElement('span');
    ic.style.cssText = `width:34px;height:34px;border-radius:50%;display:grid;place-items:center;background:${i === 0 ? 'transparent' : U.barraBassa.inattivo}`;
    const img = document.createElement('img'); img.src = './muse/icone/' + iconaMuse + '.svg'; img.width = img.height = 28;
    ic.appendChild(img); b.append(ic, nome); barra2.appendChild(b);
  });
  if (q.get('schermo') === 'diario') {
    // il DIARIO rifatto: foglio bianco a righe, chip dei punti di forza, emozione e castagne, logo volpe, bottone "Salva la pagina"
    ui.innerHTML = `<div style="position:absolute;inset:0;background:${U.sfondo.carta}"></div>
    <div style="position:absolute;left:50%;top:14px;transform:translateX(-50%);width:${larg}px;box-sizing:border-box;display:flex;align-items:center;gap:10px;
      background:${crema};border:${B};border-radius:999px;padding:6px 18px;font-weight:800;color:${testo};box-shadow:0 4px 0 ${U.contorno}">
      <img src="./icona.svg" width="34" height="34" style="border-radius:50%"><span style="font-size:18px;flex:1">Il mio diario</span>
      <span style="font-size:13px;color:${U.testoSecondario}">${oggi}</span></div>
    <div style="position:absolute;left:50%;top:84px;bottom:${tel ? 200 : 180}px;transform:translateX(-50%);width:${larg}px;box-sizing:border-box;background:${U.sfondo.foglioDiario};
      border:${B};border-radius:28px;padding:18px 22px;box-shadow:0 5px 0 ${U.contorno};
      background-image:repeating-linear-gradient(transparent 0 33px, ${U.sfondo.rigaDiario} 33px 35px);background-position:0 52px;font-size:17px;line-height:35px;color:${testo};font-weight:600">
      <div style="font-weight:800;color:${U.testoSecondario};font-size:14px;line-height:22px;margin-bottom:12px">Caro diario,</div>
      oggi ho aiutato la nonna a portare la spesa su per le scale e poi ho fatto una passeggiata al parco. Avevo un po' paura del cane del vicino ma l'ho salutato lo stesso.
      Sono contenta per la giornata.</div>
    <div style="position:absolute;left:50%;bottom:${tel ? 112 : 108}px;transform:translateX(-50%);width:${larg}px;display:flex;flex-direction:column;gap:10px">
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
        ${['gentilezza', 'coraggio', 'gratitudine'].map((x) => `<span style="background:${U.sfondo.cremaScuro};border:3px solid ${U.contorno};border-radius:999px;padding:3px 12px;font-weight:800;font-size:14px;color:${testo}">✦ ${x}</span>`).join('')}
        <span style="background:${U.accenti.giallo};border:3px solid ${U.contorno};border-radius:999px;padding:3px 12px;font-weight:800;font-size:14px;color:${testo}">☺ gioia</span>
        <span style="display:flex;align-items:center;gap:3px;background:${crema};border:3px solid ${U.contorno};border-radius:999px;padding:1px 10px 1px 3px;font-weight:800;font-size:14px;color:${testo}"><img src="./muse/icone/castagne.svg" width="22">+7</span>
      </div>
    </div>
    <div style="position:absolute;left:50%;bottom:${tel ? 30 : 30}px;transform:translateX(-50%);width:${larg}px;box-sizing:border-box;text-align:center;background:${U.pulsanti.primario};
      color:#fff;font-weight:800;font-size:20px;padding:11px 0;border-radius:999px;border:${B};box-shadow:0 5px 0 ${U.contorno}">Salva la pagina</div>`;
  }
}
await Promise.all([...document.images].map((im) => (im.complete ? null : new Promise((ok) => (im.onload = im.onerror = ok)))));
await document.fonts.ready;
(window as any).pronto = true;
