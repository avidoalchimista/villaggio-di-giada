// Gli animali nuovi dentro il gioco di sempre: corpo, pelo e viso nuovi, ma con gli stessi "comandi" di prima
// (zampe, testa, coda, mani, occhi), così camminate, mestieri, feste e pesca li muovono come hanno sempre fatto.
import * as THREE from 'three';
import type { Animale, Specie } from '../../lib/tipi';
import type { Capo, Motivo } from '../../lib/vestiti';
import type { Attacchi } from '../sartoria';
import { fiocco, fiore, geo, mat, mesh, unisciTutto } from '../modelli';
import { ombra } from '../ps1';
import { GRAFICA } from '../effetti';
import { alaCorvo, muoviAla, type AlaCorvo } from './ala-corvo';
import { bottoni, materialePelle, mettiPenne, pelleVestita, progetta, reteAculei, reteSciarpa, reteVeste, visoDi, type Progetto, type Taglio } from './specie';
import { C, lega, mix, N, occhi, OSSA, pelo, scheletro, sm, type Scheletro, type V, type Viso } from './corpo';
import { campo, pesi, type Pezzo } from './forma';
import { condiviso, materiale } from './luce';

/** Quello che serve per muoverlo (sta in ModelloAnimale.vivo.nuovo). */
export interface CorpoNuovo { sk: Scheletro; v: Viso; giu: number; alto: number; bracci: THREE.Object3D[]; pelo: THREE.SkinnedMesh | null; y0: number; bocca: number; /** solo il corvo */ aliVere?: AlaCorvo[]; /** solo gli uccelli: come stanno gli avambracci a riposo e il loro asse, per girare l'ala quando si alza */ ali?: { o: THREE.Object3D; q: THREE.Quaternion; asse: THREE.Vector3; s: number }[] }

const NOME: Record<Specie, string> = { volpe: 'volpe', daino: 'daino', tasso: 'tasso', riccio: 'riccio', scoiattolo: 'scoiattolo', lepre: 'lepre', cavallo: 'cavallo', asino: 'asino', mucca: 'mucca', maiale: 'maiale', uccellino: 'pettirosso', papera: 'papera' };
export const tagliaNuova = (s: Specie) => progetta(NOME[s]).S.scala;

// ---------- colori ----------
type Manto = { corpo: string; pancia: string; muso: string; zampe: string; extra: string; occhi: string };
const dist = (a: V, b: V) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/** Porta i colori della specie (quelli del primo manto) verso il manto di questo animale, tenendo le sfumature. */
function versoManto(da: Manto, a: Manto) {
  const nodi: { da: V; a: V }[] = [];
  for (const k of ['corpo', 'extra', 'pancia', 'zampe', 'muso'] as const) { const d = C(da[k]); if (!nodi.some((n) => dist(n.da, d) < 0.06)) nodi.push({ da: d, a: C(a[k]) }); }
  return (c: V): V => {
    let s = 0; const out: V = [0, 0, 0];
    for (const n of nodi) { const w = Math.exp(-((dist(c, n.da) / 0.14) ** 2)) + 1e-6; s += w; for (let i = 0; i < 3; i++) out[i] += w * n.a[i] * THREE.MathUtils.clamp((c[i] + 0.06) / (n.da[i] + 0.06), 0.72, 1.18); }
    return out.map((q) => Math.min(1, q / s + 0.008)) as V;
  };
}

// ---------- geometrie già fatte ----------
const GEO = new Map<string, THREE.BufferGeometry>();
const una = (k: string, f: () => THREE.BufferGeometry) => { let g = GEO.get(k); if (!g) GEO.set(k, (g = f())); return g; };

// ---------- stoffe ----------
const STOFFE = new Map<string, THREE.Material>();
/** La stoffa di un capo cucito sul corpo: maglia fine o tessuto liscio, col suo motivo. */
function stoffaCapo(colore: string, motivo: Motivo, colore2: string, tessuto: 'maglia' | 'tela' | 'lucida', doppia = false) {
  const k = [colore, motivo, colore2, tessuto, doppia].join('|'), gia = STOFFE.get(k); if (gia) return gia;
  const cerchio = (r: string) => `length(q - .5) - ${r}`;
  const disegni: Record<Motivo, string> = {
    tinta: '', righe: 'm = abs(fract(vLocale.y * 12.) - .5) - .25;', bande: 'm = min(abs(vLocale.y - .55), abs(vLocale.y - .43)) * 12. - .26;',
    quadri: '{ vec2 g = abs(fract(p * 13.) - .5); m = min(g.x, g.y) - .12; piena = .6; }', pois: `{ vec2 g = p * 15.; g.x += mod(floor(g.y), 2.) * .5; vec2 q = fract(g); m = ${cerchio('.24')}; }`,
    cuori: '{ vec2 g = p * 10.; g.x += mod(floor(g.y), 2.) * .5; vec2 q = (fract(g) - vec2(.5, .42)) * 2.6; q.x = abs(q.x); q.y -= q.x * .75; m = length(q * vec2(1., 1.05)) - .62; }',
    stelle: '{ vec2 g = p * 10.; g.x += mod(floor(g.y), 2.) * .5; vec2 q = fract(g) - .5; float a = atan(q.x, q.y), r = length(q); m = r - .19 - .1 * cos(a * 5.); }',
    macchie: '{ vec3 b = floor(vLocale * 20.); float dm = 9.; vec3 id = vec3(0.); for (int i = 0; i < 27; i++) { vec3 e = b + vec3(float(i % 3), float((i / 3) % 3), float(i / 9)) - 1.; vec3 h = h33(e); float d = length(vLocale * 20. - e - h); if (d < dm) { dm = d; id = h; } } m = dm - .42; tinta2 = .5 + .45 * cos(6.283 * (id.x + vec3(0., .33, .67))); }',
  };
  const trama = tessuto === 'maglia' ? '{ vec2 w = vec2(p.x * 170., vLocale.y * 95.); w.y += abs(fract(w.x) - .5) * 1.2; float mg = abs(fract(w.y) - .5) * 2. * (.5 + abs(fract(w.x) - .5)); c *= .84 + .24 * mg; rilievo = mg; }'
    : tessuto === 'tela' ? '{ float tr = sin(p.x * 700.) * sin(vLocale.y * 700.) * .5 + rum3(vLocale * 30.); c *= .93 + .09 * tr; rilievo = rum3(vLocale * vec3(9., 22., 9.)); }' : '{ rilievo = rum3(vLocale * vec3(8., 16., 8.)); c *= .95 + .1 * rilievo; }';
  const m = materiale({ colore, morbido: 0.45, terra: false, lati: doppia ? THREE.DoubleSide : THREE.FrontSide, forzaRilievo: tessuto === 'maglia' ? 0.005 : 0.012, uniformi: { uSecondo: { value: new THREE.Color(colore2) } }, testaF: 'uniform vec3 uSecondo;',
    grana: `{ vec2 p = vec2(mix(atan(vLocale.x, vLocale.z) * .14, vLocale.x, step(.18, abs(vLocale.x))), vLocale.y); float m = 9., piena = 1.; vec3 tinta2 = uSecondo; ${disegni[motivo]} float af = fwidth(m) + .01; c = mix(c, tinta2, piena * smoothstep(af, -af, m)); ${trama} }`,
    fine: tessuto === 'lucida' ? '{ vec3 vd = normalize(cameraPosition - vMondo); gl_FragColor.rgb += vec3(.16) * pow(max(0., 1. - abs(dot(vd, inverseTransformDirection(normalize(vNormal), viewMatrix)))), 2.5); }' : '' });
  STOFFE.set(k, m); return m;
}

type Voce = { taglio: Taglio; largo: number; tessuto: 'maglia' | 'tela' | 'lucida' };
/** Come si cuce ogni capo del corpo. */
const CAPI: Record<string, Voce> = {
  maglione: { taglio: 'maglia', largo: 0, tessuto: 'maglia' }, felpa: { taglio: 'maglia', largo: 0.004, tessuto: 'tela' }, camicia: { taglio: 'maglia', largo: -0.004, tessuto: 'tela' }, giacca: { taglio: 'maglia', largo: 0.005, tessuto: 'tela' }, giubbotto: { taglio: 'maglia', largo: 0.008, tessuto: 'lucida' }, cerata: { taglio: 'maglia', largo: 0.008, tessuto: 'lucida' }, camice: { taglio: 'maglia', largo: 0.004, tessuto: 'tela' }, giaccone: { taglio: 'maglia', largo: 0.012, tessuto: 'tela' }, tuta: { taglio: 'maglia', largo: 0, tessuto: 'tela' },
  canottiera: { taglio: 'corta', largo: -0.002, tessuto: 'tela' }, vestitino: { taglio: 'corta', largo: -0.002, tessuto: 'tela' }, gilet: { taglio: 'gilet', largo: 0, tessuto: 'maglia' }, salopette: { taglio: 'corta', largo: -0.006, tessuto: 'tela' }, grembiule: { taglio: 'corta', largo: -0.006, tessuto: 'tela' },
};

export interface Richiesta {
  a: Animale; aspetto: { manto: number; tratto: string; forma: number; taglia: number; lato: number; occhi: number };
  manti: Manto[]; corvo: boolean; capi: Capo[]; occhiali: boolean;
  /** cuce un capo (sartoria.ts) */
  metti: (k: Capo, at: Attacchi) => void; mettiOcchiali: (testa: THREE.Object3D) => void;
}

export function creaCorpoNuovo(r: Richiesta) {
  const { a, aspetto, corvo } = r, nome = corvo ? 'corvo' : NOME[a.specie], pr = progetta(nome), { S, dl, T, w, u } = pr, segno = aspetto.tratto, lato = aspetto.lato || 1;
  const cucciolo = a.fase === 'cucciolo', giovane = a.fase === 'giovane', k = cucciolo ? 0.64 : giovane ? 0.9 : 1;
  const gruppo = new THREE.Group(), corpo = new THREE.Group(), dentro = new THREE.Group(); gruppo.add(corpo); corpo.add(dentro);
  // corporatura: rotondetto, normale o slanciato
  const q = THREE.MathUtils.clamp(aspetto.forma, -0.8, 0.8); dentro.scale.set(k * (1 - q * 0.05), k * (1 + q * 0.025), k * (1 - q * 0.05));

  // ---------- ossa: le stesse del disegno, con in mezzo gli snodi che muove il gioco ----------
  const sk = scheletro(pr.dove), b = sk.b; dentro.add(sk.radice);
  const nodo = (gen: THREE.Object3D, p: THREE.Vector3 | V) => { const o = new THREE.Object3D(); Array.isArray(p) ? o.position.set(...p) : o.position.copy(p); gen.add(o); return o; };
  const bracci: THREE.Object3D[] = [], gomiti: THREE.Object3D[] = [], mani: THREE.Object3D[] = [], SPALLA = u ? 0.62 : 0.72, GOMITO = 0.2;
  for (const s of [-1, 1]) {
    const br = s > 0 ? b.brS : b.brD, av = s > 0 ? b.avS : b.avD, spalla = nodo(b.busto, br.position); br.position.set(0, 0, 0); br.rotation.z = -s * SPALLA; spalla.add(br);
    // il gomito si piega in avanti: il suo snodo sta dritto, anche se il braccio pende
    const dritto = nodo(br, av.position); dritto.rotation.z = s * SPALLA; const gomito = nodo(dritto, [0, 0, 0]); av.position.set(0, 0, 0); av.rotation.z = -s * (SPALLA + GOMITO); gomito.add(av);
    const m0 = u ? new THREE.Vector3(s * 0.125, -0.115, -0.02) : new THREE.Vector3(s * 0.127, -0.098, 0.025); const mano = nodo(gomito, m0.applyEuler(av.rotation)); bracci.push(spalla); gomiti.push(gomito); mani.push(mano);
  }
  const gambe: THREE.Object3D[] = [b.coD, b.coS]; gambe.forEach((g) => (g.userData.lunghezza = 0.36 + dl));
  // la testa del gioco: l'origine sta al centro della testa e una misura vale mezza testa, come nei cappelli di sempre
  const Q = (S.cranio[0] * 0.55 + S.cranio[1] * 0.45) / 0.44, cy = 0.14, extra = cucciolo ? 1.27 : giovane ? 1.03 : 1.11;
  const perno = nodo(b.collo, b.testa.position); perno.scale.setScalar(Q * extra); perno.userData.base = 0;
  const testa = nodo(perno, [0, cy / Q, 0.01 / Q]), torna = nodo(testa, [0, -cy / Q, -0.01 / Q]); torna.scale.setScalar(1 / Q); b.testa.position.set(0, 0, 0); torna.add(b.testa);
  // il busto dei vestiti: una palla che non si vede, grande come il busto vero
  const vuota = () => { const m = new THREE.Mesh(new THREE.BufferGeometry(), mat('#ffffff')); m.raycast = () => {}; return m; };
  const busto = vuota(), pancia = vuota(); busto.add(pancia); b.busto.add(busto); busto.position.set(0, 0.012, 0); const largoB = 0.14 * (0.4 + w * 0.6), fondoB = 0.122 * (0.4 + w * 0.6); busto.scale.set((largoB + 0.02) / 0.34, 0.22 / 0.34, (fondoB + 0.02) / 0.34);
  dentro.updateMatrixWorld(true);

  // ---------- vestiti: che cosa copre il corpo ----------
  const capi = r.capi.slice(), delCorpo = capi.find((c) => c.parte === 'corpo' && CAPI[c.forma]), voce = delCorpo ? CAPI[delCorpo.forma] : S.veste ? { taglio: S.veste.tipo as Taglio, largo: 0, tessuto: 'maglia' as const } : null;
  const veste = voce ? pr.veste(voce.taglio, voce.largo) : null, kv = voce ? `${voce.taglio}${voce.largo}` : 'nudo';

  // ---------- pelle e pelo ----------
  const im = corvo ? 0 : aspetto.manto % r.manti.length, daManto = im ? versoManto(r.manti[0], r.manti[im]) : null, pos = pr.rete.attributes.position, chiaro = C('#f8f1e4');
  const tratti = ['calzini bianchi', 'una zampa bianca', 'striscia sul dorso', 'punta della coda scura', 'macchia sull\'occhio', 'pancia a pois'], dipinto = tratti.includes(segno) ? segno : '', fascia = nome === 'maiale' && im === 1, macchie = nome === 'maiale' && im === 3;
  const scura = mix(C(r.manti[im]?.corpo ?? '#444'), C('#1c1412'), 0.62), kc = `${nome}|${im}|${dipinto}|${dipinto ? lato : 0}`;
  const tinta = daManto || dipinto ? (c0: V, i: number, tipo: string): V => {
    let c = daManto ? daManto(c0) : c0; const x = pos.getX(i), y = pos.getY(i) - dl, z = pos.getZ(i), h = pos.getY(i) - T, coda = /^c[1-4]$/.test(tipo) || (tipo === 'criniera' && z < -0.1 && y < 0.5);
    if (fascia && !coda && h < 0) c = mix(c, C('#4a3a3a'), sm(y, 0.45, 0.47) * (1 - sm(y, 0.62, 0.65))); if (macchie && Math.sin(x * 13 + 2) + Math.sin(y * 11) + Math.sin(z * 12 + 1) > 1.5) c = C('#efe6de');
    if (tipo !== 'zoccolo') { if (dipinto === 'calzini bianchi') c = mix(c, chiaro, Math.max(1 - sm(y, 0.13, 0.17), h < 0 ? sm(Math.abs(x), 0.28, 0.3) : 0)); if (dipinto === 'una zampa bianca' && x * lato > 0.02) c = mix(c, chiaro, 1 - sm(y, 0.17, 0.22)); }
    if (dipinto === 'striscia sul dorso' && !coda && z < 0.02) c = mix(c, scura, 1 - sm(Math.abs(x), 0.022, 0.045)); if (dipinto === 'punta della coda scura' && coda) c = mix(c, scura, sm(-z + Math.abs(y - 0.4) * 0.5, 0.3, 0.4));
    if (dipinto === 'macchia sull\'occhio' && h > 0) c = mix(c, scura, 1 - sm(Math.hypot(x - lato * S.occhi[0], h - S.occhi[1], (z - 0.15) * 0.5), S.occhi[2] * 1.7, S.occhi[2] * 2.1)); if (dipinto === 'pancia a pois' && h < 0 && z > 0.05) { const g: V = [x * 14, y * 14 + (Math.floor(x * 14) & 1) * 0.5, 0]; if (Math.hypot(g[0] - Math.floor(g[0]) - 0.5, g[1] - Math.floor(g[1]) - 0.5) < 0.3) c = mix(c, scura, 0.5); }
    return c; } : undefined;
  const gp = una(`pelle|${kc}|${kv}`, () => pelleVestita(pr, veste, tinta));
  const scatola = new THREE.Box3(new THREE.Vector3(-0.2 * w - 0.06, 0, -0.17 * w), new THREE.Vector3(0.2 * w + 0.06, T + S.cranio[1] * 2 + 0.06, u ? 0.24 : Math.max(0.2, S.muso[1][2] * 0.9))), palla = new THREE.Sphere(new THREE.Vector3(0, 0.6, 0), 1);
  const cuci = (g: THREE.BufferGeometry, m: THREE.Material, fa = true) => { g.boundingBox = scatola; g.boundingSphere = palla; const o = lega(g, m, sk, fa); o.boundingBox = scatola.clone(); o.boundingSphere = palla.clone(); o.frustumCulled = true; o.userData.senzaContorno = true; o.userData.ombraFatta = true; o.raycast = () => {}; dentro.add(o); return o; };
  const pelle = cuci(gp, materialePelle()); pelle.name = 'pelle';
  let ilPelo: THREE.SkinnedMesh | null = null;
  if (GRAFICA.piena) { const strati = 7, p = pelo(gp, 1, 0.027, 118), g = una(`pelo|${kc}|${kv}`, () => pelo(gp, strati, 0.027, 118).g); ilPelo = cuci(g, p.m, false); ilPelo.name = 'pelo'; ilPelo.userData.fitto = g; const rado = una(`rado|${kc}|${kv}`, () => pelo(gp, 3, 0.024, 118).g); rado.boundingBox = scatola; rado.boundingSphere = palla; ilPelo.userData.rado = rado; }
  if (S.aculei) { const base = im ? C(r.manti[im].extra) : C('#6a4630'), punta = im ? C(r.manti[im].muso) : C('#f4e3c0'); cuci(una(`aculei|${nome}|${im}`, () => reteAculei(pr, base, punta)), condiviso({ coloriVertice: true, lati: THREE.DoubleSide, normaleFissa: true, morbido: 0.4, terra: false })); }
  // toccarlo: basta la sua sagoma tonda (testa e corpo)
  const centro = new THREE.Vector3(), vicino = new THREE.Vector3();
  pelle.raycast = (ray, colpi) => { const sc = pelle.matrixWorld.getMaxScaleOnAxis(); for (const [o, rr] of [[testa, 0.24], [b.busto, 0.22]] as [THREE.Object3D, number][]) { o.getWorldPosition(centro); ray.ray.closestPointToPoint(centro, vicino); if (vicino.distanceTo(centro) > rr * sc) continue; const distance = ray.ray.origin.distanceTo(vicino); if (distance < ray.near || distance > ray.far) continue; colpi.push({ distance, point: vicino.clone(), object: pelle }); } };

  // ---------- viso ----------
  const tono = (h: string) => { if (!daManto) return h; const c = daManto(C(h)); return '#' + new THREE.Color(c[0], c[1], c[2]).getHexString(); };
  const v = visoDi(pr, b.testa, { palpebra: tono(S.palpebra), ciglio: tono(S.ciglio), folte: segno === 'sopracciglia folte', cuore: segno === 'nasino a cuore', diverso: segno === 'occhi di due colori' ? [lato, '#4f9ac0', '#1d3f5c'] : undefined });
  const aliVere = S.alaVera ? [-1, 1].map((s) => { const { gruppo: g, ala } = alaCorvo(s, pr.torso); g.position.set(0, -pr.dove.busto[1], 0); b.busto.add(g); return ala; }) : undefined;
  mettiPenne(pr, sk, tono, voce?.taglio === 'maglia');
  if (S.sopra) {
    const te = new THREE.Group(), co = new THREE.Group(); b.testa.add(te); (nome === 'mucca' ? b.busto : b.bacino).add(co); S.sopra(te, co, tono);
    // le corna solo da grandi (il cervo) e non da cuccioli
    if ((nome === 'daino' && (a.sesso !== 'm' || cucciolo)) || (nome === 'mucca' && cucciolo)) te.visible = false; if (nome === 'mucca' && capi.some((c) => c.parte === 'collo')) co.visible = false;
  }

  // ---------- vestiti cuciti sul corpo ----------
  if (veste && voce) {
    const g = una(`veste|${nome}|${kv}`, () => reteVeste(pr, veste)), sotto = delCorpo && (delCorpo.forma === 'salopette' || delCorpo.forma === 'grembiule');
    cuci(g, sotto ? stoffaCapo('#f4ecd8', 'tinta', '#f4ecd8', 'tela') : delCorpo ? stoffaCapo(delCorpo.colore, delCorpo.motivo, delCorpo.colore2, voce.tessuto) : stoffaCapo(S.veste!.a, 'righe', S.veste!.b, 'maglia'));
    if (voce.taglio === 'gilet') b.busto.add(bottoni(pr, veste));
  }
  const delCollo = capi.find((c) => c.parte === 'collo');
  if (delCollo?.forma === 'sciarpa' || (!delCollo && S.sciarpa && !r.corvo && !cucciolo && segno !== 'bandana blu') || corvo || segno === 'sciarpa a righe') {
    const [c1, c2, mo] = segno === 'sciarpa a righe' ? ['#f2c230', '#e05a4a', 'righe' as Motivo] : delCollo ? [delCollo.colore, delCollo.colore2, delCollo.motivo] : [S.sciarpa![0], S.sciarpa![1], 'righe' as Motivo];
    cuci(una(`sciarpa|${nome}`, () => reteSciarpa(pr)), stoffaCapo(c1, mo, c2, 'maglia'));
  }
  // toppe (pettorine, grembiuli, calzoni): ogni punto della palla di una volta si appoggia sulla forma vera del busto
  busto.updateWorldMatrix(true, false); const inv = dentro.matrixWorld.clone().invert(), MB = inv.multiply(busto.matrixWorld), MBi = MB.clone().invert(), centroB = new THREE.Vector3().setFromMatrixPosition(MB), soloBusto: Pezzo[] = pr.P.filter((p) => ['bacino', 'busto', 'collo'].includes(OSSA[p.osso])), torso = campo(soloBusto.map((p) => ({ ...p, k: 0.032 })));
  const appoggio = (dir: THREE.Vector3, di: number) => { const p = dir.clone().normalize().multiplyScalar(1.6).applyMatrix4(MB), d = centroB.clone().sub(p), lung = d.length(); d.normalize(); let l = 0; for (let i = 0; i < 48 && l < lung; i++) { const e = torso(p.x, p.y, p.z) - di; if (e < 0.0006) break; p.addScaledVector(d, e * 0.85); l += e * 0.85; } return p; };
  const di0 = 0.018 + (voce?.largo ?? 0);
  const guscio = (g: THREE.SphereGeometry, m: THREE.Material) => {
    const z = g.parameters; if (z.phiLength >= 6.28 && z.thetaLength >= 3.14) return; // le maglie intere sono già cucite sopra
    if (delCorpo?.forma === 'gilet') return;
    const kg = [nome, kv, z.radius, z.phiStart, z.phiLength, z.thetaStart, z.thetaLength].join('|');
    const gg = una(kg, () => { const gn = new THREE.SphereGeometry(z.radius, 26, 18, z.phiStart, z.phiLength, z.thetaStart, z.thetaLength), p = gn.attributes.position, io = new Uint16Array(p.count * 4), pe = new Float32Array(p.count * 4), d = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { const t = appoggio(d.fromBufferAttribute(p, i), di0 + 0.006 + (z.radius - 0.36) * 0.25 + (z.thetaStart > 1.5 ? 0.013 : 0)); p.setXYZ(i, t.x, t.y, t.z); const l = pesi(soloBusto, t.x, t.y, t.z); io.set(l.o, i * 4); pe.set(l.w, i * 4); } gn.computeVertexNormals(); gn.setAttribute('skinIndex', new THREE.BufferAttribute(io, 4)); gn.setAttribute('skinWeight', new THREE.BufferAttribute(pe, 4)); return gn; });
    cuci(gg, delCorpo ? stoffaCapo(delCorpo.colore, delCorpo.motivo, delCorpo.colore2, 'tela', true) : m);
  };
  const sp = nome === 'riccio' ? 0.05 : 0.022, cappelli = nodo(testa, [0, 0.03, nome === 'riccio' ? -0.05 : -0.02]); cappelli.scale.set((S.cranio[0] + sp) / Q / 0.5, (S.cranio[1] + sp) / Q / 0.43, (S.cranio[2] + sp) / Q / 0.47);
  const collo = (o: THREE.Object3D) => { o.position.y -= 0.36; o.scale.multiplyScalar(u ? 1.36 : 1.14); testa.add(o); };
  const appoggia = (o: THREE.Object3D) => { const gm = (o as THREE.Mesh).geometry as THREE.BufferGeometry | undefined; if (gm?.type === 'ConeGeometry') { o.removeFromParent(); return; } if (!gm || gm.type === 'TorusGeometry' || gm.type === 'CylinderGeometry') return; gm.computeBoundingBox(); const mis = gm.boundingBox!; if (mis.max.z - mis.min.z > 0.075 && gm.type === 'BoxGeometry') return; const d = o.position.clone(), rr = d.length(); if (rr < 0.28 || rr > 0.45 || Math.hypot(d.x, d.z) < 0.1) return; o.position.copy(appoggio(d, di0 + (rr - 0.36) * 0.25 + (gm.type === 'BoxGeometry' ? 0.012 : 0)).applyMatrix4(MBi)); };
  for (const c of capi) {
    if (c.forma === 'sciarpa') continue; if (c.parte === 'corpo' && c.forma === 'gilet') continue;
    const prima = new Set(busto.children), primaT = new Set(testa.children); r.metti(c, { testa: c.parte === 'testa' ? cappelli : testa, testaVera: testa, busto, pancia, corpo: dentro as unknown as THREE.Group, collo, fiore, fiocco, guscio }); for (const o of [...busto.children]) if (!prima.has(o)) appoggia(o);
    if (c.forma === 'cravatta' || c.forma === 'stetoscopio' || c.forma === 'metro') for (const o of testa.children) if (!primaT.has(o)) { o.position.z += 0.07; if (o.position.y < -0.55) o.rotation.x += 0.12; }
  }
  if (r.occhiali || segno === 'occhiali tondi') r.mettiOcchiali(testa);

  // ---------- il segno particolare ----------
  const metti = (o: THREE.Object3D, x: number, y: number, z: number, gen: THREE.Object3D = testa) => { o.position.set(x, y, z); gen.add(o); return o; }, sulViso = (o: THREE.Object3D, x: number, h: number, su = 0) => { o.position.set(x, h + 0, v.su(x, T + h) - 0 + su); b.testa.add(o); return o; };
  const orecchie = [b.orD, b.orS] as THREE.Object3D[]; orecchie[0].userData.lato = -1; orecchie[1].userData.lato = 1; const orecchio = lato > 0 ? b.orS : b.orD;
  switch (segno) {
    case 'orecchio piegato': orecchio.userData.piega = 0.95; break;
    case 'ciuffo ribelle': for (let i = 0; i < 5; i++) metti(mesh(geo.cono(0.05, 0.24, 7), mat(tono(S.palpebra))), (i - 2) * 0.045, 0.44 - Math.abs(i - 2) * 0.02, 0.06).rotation.set(-0.35, 0, (2 - i) * 0.35); break;
    case 'macchia a cuore': { const g = new THREE.Group(), m = mat('#e0607a'); for (const x of [-0.016, 0.016]) metti(mesh(geo.palla(0.022, 12), m), x, 0.012, 0, g); metti(mesh(geo.cono(0.034, 0.045, 14), m), 0, -0.016, 0, g).rotation.z = Math.PI; g.scale.z = 0.35; sulViso(g, lato * S.cranio[0] * 0.62, 0.075, 0.004).rotation.y = lato * 0.6; break; }
    case 'lentiggini': for (const s of [-1, 1]) for (let i = 0; i < 4; i++) sulViso(mesh(geo.palla(0.0065, 6), mat('#7a4a30')), s * (S.occhi[0] + (i - 1.2) * 0.02), S.occhi[1] - S.occhi[2] * 1.65 + (i % 2) * 0.014, 0.006); break;
    case 'stellina in fronte': { const p = new THREE.Shape(); for (let i = 0; i < 10; i++) { const an = (i / 10) * Math.PI * 2, rr = i % 2 ? 0.016 : 0.036; p[i ? 'lineTo' : 'moveTo'](Math.sin(an) * rr, Math.cos(an) * rr); } sulViso(mesh(new THREE.ExtrudeGeometry(p, { depth: 0.006, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 2 }), mat('#fff3cf')), 0, S.cranio[1] * 1.42 + 0.02, 0.012).rotation.x = -0.45; break; }
    case 'fiocco rosso': metti(fiocco('#e03a4a'), lato * 0.26, 0.36, 0.14).rotation.z = lato * 0.4; break;
    case 'bandana blu': { const t = mesh(new THREE.TorusGeometry(0.25, 0.055, 10, 26), mat('#3a6ac8'), 0, 0, 0.02); t.rotation.x = Math.PI / 2; collo(t); const c = metti(mesh(geo.cono(0.13, 0.2, 3), mat('#3a6ac8')), 0, -0.47, 0.27); c.rotation.set(0.3, 0, Math.PI); break; }
    case 'collana di bacche': for (let i = 0; i < 13; i++) { const an = (i / 13) * Math.PI * 2; collo(mesh(geo.palla(0.036, 10), mat(i % 2 ? '#d8344a' : '#7a3aa8'), Math.sin(an) * 0.29, 0, Math.cos(an) * 0.29 + 0.02)); } break;
    case 'cappellino di foglia': { const f = metti(mesh(geo.palla(0.2, 14), mat('#6aa84a')), 0, 0.43, -0.02); f.scale.set(1.1, 0.18, 0.8); f.rotation.z = lato * 0.25; metti(mesh(geo.cil(0.012, 0.012, 0.12, 6), mat('#5a3a20')), 0, 0.5, -0.02); break; }
    case 'campanellino': { const t = mesh(new THREE.TorusGeometry(0.25, 0.028, 8, 24), mat('#d8344a'), 0, 0, 0.02); t.rotation.x = Math.PI / 2; collo(t); metti(mesh(geo.palla(0.06, 12), mat('#f2c230')), 0, -0.42, 0.33); break; }
    case 'fiore all\'orecchio': metti(fiore('#ffffff', '#f2c230'), lato * 0.3, 0.3, 0.18).rotation.set(-0.3, lato * 0.5, 0); break;
    case 'corona di margherite': for (let i = 0; i < 9; i++) { const an = -1.5 + (i / 8) * 3; metti(fiore(i % 2 ? '#ffffff' : '#ffd6e4', '#f2c230'), Math.sin(an) * 0.34, 0.33 + Math.cos(an) * 0.05, Math.cos(an) * 0.24 - 0.02).rotation.set(-1.0, an * 0.7, 0); } break;
    case 'baffi lunghi': if (!u) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const c = mesh(geo.capsula(0.0022, 0.1), mat('#f3e9da')); sulViso(c, s * (S.bocca[0] * 0.9 + 0.012), S.bocca[1] + 0.026 + (i - 1) * 0.011, 0.002); c.position.x += s * 0.052; c.rotation.z = s * (Math.PI / 2 + (i - 1) * 0.2); } break;
    case 'dentino sporgente': if (!u) { const d = mesh(new THREE.CapsuleGeometry(0.0085, 0.01, 4, 8), mat('#ffffff')); sulViso(d, lato * 0.014, S.bocca[1] - 0.014, 0.004); } break;
    case 'neo sulla guancia': sulViso(mesh(geo.palla(0.0095, 8), mat('#4a2c20')), lato * S.cranio[0] * 0.68, 0.075, 0.006); break;
    case 'zainetto': { const z = new THREE.Group(), s = mesh(geo.capsula(0.075, 0.05), mat('#5a8a3a')); s.scale.z = 0.6; z.add(s, mesh(geo.scatola(0.09, 0.05, 0.03), mat('#477030'), 0, -0.02, -0.045)); for (const x of [-0.075, 0.075]) { const c = mesh(new THREE.TorusGeometry(0.13, 0.009, 6, 20, Math.PI), mat('#7a5232'), x, 0.02, 0.125); c.rotation.set(0, Math.PI / 2, -Math.PI / 2 + Math.PI); z.add(c); } metti(z, 0, 0.06, -fondoB - 0.045, b.busto); break; }
    case 'nastro sulla coda': case 'nastro sulla codaM': { const f = fiocco('#4a8ad8'); f.scale.setScalar(0.5); if (nome === 'riccio' || nome === 'maiale' || nome === 'daino') metti(f, lato * 0.24, 0.38, 0.12).scale.setScalar(1); else metti(f, 0, 0.09, 0, b.c2); break; }
    case 'orecchino d\'oro': { const o = mesh(new THREE.TorusGeometry(0.02, 0.0052, 8, 18), mat('#f2c230')); const p = pr.dove[lato > 0 ? 'orS' : 'orD'], q2 = u ? [lato * 0.16, T + 0.1, 0] : p; o.position.set(q2[0] + lato * 0.045 - p[0], q2[1] + 0.0 - p[1], 0.03); orecchio.add(o); break; }
    case 'ghianda al collo': { const f = mesh(new THREE.TorusGeometry(0.25, 0.011, 6, 24), mat('#7a5232'), 0, 0, 0.02); f.rotation.x = Math.PI / 2; collo(f); const g = new THREE.Group(), n = mesh(geo.palla(0.055, 12), mat('#c8893e'), 0, -0.02, 0); n.scale.y = 1.25; const c = mesh(geo.palla(0.06, 12), mat('#6a4428'), 0, 0.035, 0); c.scale.y = 0.6; g.add(n, c); metti(g, 0, -0.46, 0.34); break; }
    case 'cappellino a fungo': { const g = new THREE.Group(), c = mesh(geo.palla(0.2, 20), mat('#d8344a'), 0, 0.06, 0); c.scale.set(1, 0.6, 1); g.add(c); for (const [x, z] of [[0.08, 0.1], [-0.1, 0.05], [0.02, -0.12], [0.13, -0.06], [-0.05, 0.15]]) { const p = mesh(geo.palla(0.03, 8), mat('#ffffff'), x, 0.15, z); p.scale.y = 0.5; g.add(p); } metti(g, lato * 0.12, 0.38, 0.02).rotation.z = -lato * 0.3; break; }
    case 'coda extra folta': case 'codaM extra folta': b.c2.scale.setScalar(1.22); break;
  }
  if (cucciolo) for (const o of [b.coD, b.coS]) o.scale.y = 0.94;

  // i pezzetti dei vestiti dello stesso colore diventano uno solo
  const suoi = new Set<THREE.Object3D>([busto, pancia]); dentro.traverse((o) => { if ((o as THREE.SkinnedMesh).isSkinnedMesh || o.userData.vivo) suoi.add(o); }); unisciTutto(testa as unknown as THREE.Group, suoi); unisciTutto(busto as unknown as THREE.Group, suoi);
  dentro.traverse((o) => { o.userData.nonLotto = true; o.userData.senzaContorno = true; });
  gruppo.add(ombra(0.3 * k * (0.5 + w * 0.5)));
  gruppo.userData.taglia = aspetto.taglia * S.scala;
  // come sta il gioco quando si siede: le cosce toccano terra
  const siede = (0.34 + dl - 0.07 * w) * k;
  const codaOssa = [b.c1, b.c2, b.c3, b.c4];
  const palpebre = [new THREE.Object3D(), new THREE.Object3D()];
  const nuovo: CorpoNuovo = { sk, v, giu: 0, alto: 0.34 + dl, bracci, pelo: ilPelo, y0: b.bacino.position.y, bocca: 1 };
  if (aliVere) nuovo.aliVere = aliVere; else if (u) nuovo.ali = [-1, 1].map((s) => { const o = s > 0 ? b.avS : b.avD, p = pr.P.find((z) => z.tipo === (s > 0 ? 'avS' : 'avD'))!; return { o, q: o.quaternion.clone(), asse: new THREE.Vector3(p.b![0] - p.a[0], p.b![1] - p.a[1], 0).normalize(), s }; });
  return { gruppo, corpo, busto, pancia, testa, zampe: [bracci[0], bracci[1], gambe[0], gambe[1]], coda: b.c1 as THREE.Object3D, occhi: palpebre, ossa: { tronco: b.bacino as THREE.Object3D, spalle: bracci, perno, alza: 0 }, mani,
    vivo: { gomiti, ginocchia: [b.stD, b.stS] as THREE.Object3D[], codaOssa: codaOssa as THREE.Object3D[], orecchie, petto: b.busto as THREE.Object3D, bacino: new THREE.Object3D() as THREE.Object3D, siede, floscio: /lepre|asino|maiale/.test(nome) ? 0.5 : 0.22, nuovo } };
}

/** Da lontano bastano pochi strati di pelo, da molto lontano nessuno. */
export function peloLontano(n: CorpoNuovo, d: number) {
  const p = n.pelo; if (!p) return; p.visible = d < 27; const g = d > 12 ? p.userData.rado : p.userData.fitto; if (p.geometry !== g) p.geometry = g;
}

const giro = new THREE.Quaternion();
/** Dopo i movimenti comandati dal gioco: il peso del corpo, i piedi a terra, il dondolio (come nell'angolo di prova). */
export function muoviNuovo(n: CorpoNuovo, m: { zampe: THREE.Object3D[]; corpo: THREE.Object3D; testa: THREE.Object3D }, t: number, seme: number, vGiro: number) {
  const b = n.sk.b, gD = m.zampe[2].rotation.x, gS = m.zampe[3].rotation.x, passo = (gD - gS) * 0.5, insieme_ = (gD + gS) * 0.5, forza = Math.min(1, Math.abs(passo) * 1.6);
  b.bacino.rotation.set(0, passo * 0.13, passo * 0.055 + (1 - forza) * Math.sin(t * 0.55 + seme) * 0.022);
  b.busto.rotation.x = 0.05 * forza + Math.sin(t * 2.1 + seme) * 0.012; b.busto.rotation.z = -b.bacino.rotation.z * 0.8 - THREE.MathUtils.clamp(vGiro * 0.02, -0.06, 0.06);
  b.collo.rotation.set(m.testa.rotation.x * 0.25, m.testa.rotation.y * 0.25, m.testa.rotation.z * 0.2);
  // l'ala alzata si gira di piatto: si vede il ventaglio delle penne, non il taglio
  n.aliVere?.forEach((a, i) => muoviAla(a, Math.abs(m.zampe[i].rotation.z)));
  n.ali?.forEach((a, i) => { const k = THREE.MathUtils.smoothstep(Math.abs(m.zampe[i].rotation.z), 0.7, 1.7); a.o.quaternion.copy(a.q); if (k) a.o.quaternion.multiply(giro.setFromAxisAngle(a.asse, -a.s * k * 1.35)); });
  // le gambe aperte accorciano la statura: si abbassa di quel tanto, così i piedi restano a terra
  b.bacino.position.y = n.y0 - (Math.abs(insieme_) < 0.6 ? (1 - Math.cos(passo)) * n.alto * 0.9 : 0);
}
export interface Faccia { sopY: number; sopR: number; lidS: number; lidI: number; bocca: number }
export function visoNuovo(n: CorpoNuovo, e: Faccia, chiuso: number, gx: number, gy: number, apre: number) {
  const v = n.v; occhi(v, Math.min(1, Math.max(chiuso, e.lidS * 0.9)), gx * 1.1, gy, e.sopY * 1.6); if (e.lidI > 0.02 && chiuso < 0.9) for (const o of v.occhi) o.giu.rotation.x = THREE.MathUtils.lerp(1.0, 0.42, e.lidI);
  v.ciglia.forEach((c, i) => { c.rotation.z = (i ? 1 : -1) * e.sopR * 0.8; });
  if (v.bocca) v.bocca.scale.y = 0.35 + e.bocca * 0.95; if (v.aperta) { v.aperta.visible = apre > 0.05; v.aperta.scale.set(0.7 + apre * 0.35, 0.25 + apre * 0.85, 1); }
}
void N;
