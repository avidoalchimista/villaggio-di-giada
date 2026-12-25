// Pagina di controllo: gli animali del gioco (creaAnimale) in fila. ?s=volpe,tasso ?fase=adulto ?manto=0 ?tratto= ?mestiere= (con divisa) ?capi=id,id ?posa=fermo|passo|siede|lavora|saluta ?umore= ?g=giro ?zoom=testa ?t=
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { GIORNO, U } from '../src/scena/nuovo/luce';
import type { Animale, Specie } from '../src/lib/tipi';
import { FORME, aggiornaGuardaroba } from '../src/lib/vestiti';
import { CURVA } from '../src/scena/ps1';
import { creaAnimale, espressione, MANTI, rifinisci, seduta, type Espressione } from '../src/scena/animali3d';
const q = new URLSearchParams(location.search), g = (k: string, d = '') => q.get(k) ?? d, t = +g('t', '3'), fase = g('fase', 'adulto') as Animale['fase'], posa = g('posa', 'fermo');
const chi = g('s', Object.keys(MANTI).join()).split(',') as Specie[], serie = (k: string, i: number, d: string) => { const l = g(k, d).split(';'); return l[i % l.length]; };
const r = new THREE.WebGLRenderer({ canvas: document.getElementById('c') as HTMLCanvasElement, antialias: true, preserveDrawingBuffer: true }); r.setPixelRatio(devicePixelRatio); r.setSize(innerWidth, innerHeight); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.NeutralToneMapping;
CURVA.valore = 0;
const sc = new THREE.Scene(); sc.background = new THREE.Color('#cfe0c4'); const d = new THREE.Vector3(...GIORNO.dir); U.uSoleDir.value.copy(d); U.uT.value = t;
const so = new THREE.DirectionalLight(GIORNO.sole, GIORNO.forza); so.position.copy(d).multiplyScalar(12); so.castShadow = true; so.shadow.mapSize.set(2048, 2048); Object.assign(so.shadow.camera, { left: -6, right: 6, top: 5, bottom: -5 }); so.shadow.radius = 5; so.shadow.bias = -0.0014; so.shadow.normalBias = 0.03; sc.add(so, new THREE.HemisphereLight(GIORNO.cielo, GIORNO.terra, GIORNO.diffusa));
const te = new THREE.Mesh(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#9dbb84' })); te.receiveShadow = true; sc.add(te);
const col = Math.min(+g('col', '6'), chi.length), righe = Math.ceil(chi.length / col), testa = g('zoom') === 'testa', W = testa ? 0.8 : +g('w', '1.15'), H = testa ? 0.8 : +g('h', '1.55'); let T0 = performance.now(); const tempi: string[] = [];
chi.forEach((s, i) => {
  const capi = serie('capi', i, ''), a = { id: s + i + g('seme'), nome: s, specie: s === ('corvo' as Specie) ? 'uccellino' : s, sesso: serie('sesso', i, 'm'), fase, xp: +g('xp', '0'), mestiere: serie('mestiere', i, '') || null, aspetto: { manto: +serie('manto', i, '0'), tratto: serie('tratto', i, '-'), forma: +g('forma', '0'), occhi: 0.5, orecchie: 0.5, taglia: 1, lato: 1 } } as unknown as Animale;
  if (capi) a.vestiti = capi.split(',').map((c) => (c.includes(':') ? c : `${c}:rosso:tinta:panna`)); else if (g('xp')) aggiornaGuardaroba(a); else a.vestiti = [];
  const m = creaAnimale(a, !!a.mestiere, s === ('corvo' as Specie)); tempi.push(`${s} ${(performance.now() - T0).toFixed(0)}`); T0 = performance.now();
  m.gruppo.scale.setScalar(({ cucciolo: 0.86, giovane: 0.92, adulto: 0.96, maestro: 1, uovo: 1 } as const)[a.fase] * m.gruppo.userData.taglia); m.testa.scale.setScalar(({ cucciolo: 1.12, giovane: 1, adulto: 0.9, maestro: 0.9, uovo: 1 } as const)[a.fase]);
  const p = t * 5; if (posa === 'passo') m.zampe.forEach((z, k) => (z.rotation.x = Math.sin(p + (k % 2 === 0 ? 0 : Math.PI) + (k < 2 ? Math.PI : 0)) * (k < 2 ? 0.5 : 0.65)));
  if (posa === 'siede') { const e = seduta(m); m.corpo.position.y = e.giu; m.zampe[2].rotation.x = m.zampe[3].rotation.x = e.gambe; } if (posa === 'lavora') { m.zampe[0].rotation.x = -1.3; m.zampe[1].rotation.x = -0.9; m.testa.rotation.x = 0.3; } if (posa === 'saluta') { m.zampe[1].rotation.set(-0.3, 0, 2.2); m.testa.rotation.z = 0.15; } if (posa === 'dorme') { m.corpo.rotation.z = 1.25; m.corpo.position.y = -0.05; m.occhi.forEach((o) => (o.scale.y = 0.12)); }
  if (m.accessorio) m.accessorio.visible = true; espressione(m, serie('umore', i, 'neutro') as Espressione); for (let k = 0; k < 40; k++) rifinisci(m, 0.05, t + k * 0.05); m.gruppo.traverse((o) => { if ((o as THREE.Mesh).isMesh && !o.userData.ombraFatta) o.castShadow = o.receiveShadow = true; });
  m.gruppo.rotation.y = +g('g', '0.4'); m.gruppo.position.set((i % col - (col - 1) / 2) * W, testa ? -m.testa.getWorldPosition(new THREE.Vector3()).y + 0.65 : 0, Math.floor(i / col) * 3.2 - (righe - 1) * 1.6); sc.add(m.gruppo); });
console.log('TEMPI ' + tempi.join(', '), 'forme', FORME.length); if (testa) te.position.y = -1;
const cam = new THREE.OrthographicCamera(), lar = Math.max(col * W, (righe * H + 0.1) * innerWidth / innerHeight), alt = lar * innerHeight / innerWidth; Object.assign(cam, { left: -lar / 2, right: lar / 2, top: alt / 2, bottom: -alt / 2, near: 0.1, far: 60 }); cam.updateProjectionMatrix();
const al = righe > 1 ? Math.asin(Math.min(1, H / 3.2)) : 0.12; cam.position.set(0, Math.sin(al) * 20 + 0.6, Math.cos(al) * 20); cam.lookAt(0, 0.6, 0); const co = new EffectComposer(r, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 })); co.setPixelRatio(devicePixelRatio); co.setSize(innerWidth, innerHeight); co.addPass(new RenderPass(sc, cam)); co.addPass(new OutputPass()); co.render(); console.log('DISEGNI', r.info.render.calls); document.body.dataset.pronto = '1';
