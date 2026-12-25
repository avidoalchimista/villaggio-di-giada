// Pagina di controllo: animali in fila. ?s=nomi separati da virgola  ?g=giro  ?v=1 cammina  ?t=istante  ?ora=sera
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { GIORNO, U, ombreMorbide } from '../src/scena/nuovo/luce';
import { creaVolpe } from './animali';
import { giuPasso, muoviBipede } from '../src/scena/nuovo/corpo';
import { creaSpecie, NOMI } from '../src/scena/nuovo/specie';
U.uAria.value = 1;
const q = new URLSearchParams(location.search), t = +(q.get('t') ?? 3), cam_ = q.get('v') === '1' ? 1 : 0, chi = (q.get('s') ?? ['volpe', ...NOMI].join()).split(',');
ombreMorbide(); const r = new THREE.WebGLRenderer({ canvas: document.getElementById('c') as HTMLCanvasElement, antialias: true, preserveDrawingBuffer: true }); r.setPixelRatio(devicePixelRatio); r.setSize(innerWidth, innerHeight); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.NeutralToneMapping;
const sc = new THREE.Scene(); sc.background = new THREE.Color('#cfe0c4'); U.uNebbia.value.set('#cfe0c4'); U.uNebbiaSole.value.set('#cfe0c4'); const d = new THREE.Vector3(...GIORNO.dir); U.uSoleDir.value.copy(d); U.uT.value = t;
const so = new THREE.DirectionalLight(GIORNO.sole, GIORNO.forza); so.position.copy(d).multiplyScalar(12); so.castShadow = true; so.shadow.mapSize.set(2048, 2048); Object.assign(so.shadow.camera, { left: -5, right: 5, top: 4, bottom: -4 }); so.shadow.radius = 5; so.shadow.bias = -0.0014; so.shadow.normalBias = 0.03; sc.add(so, new THREE.HemisphereLight(GIORNO.cielo, GIORNO.terra, GIORNO.diffusa));
const te = new THREE.Mesh(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#9dbb84' })); te.receiveShadow = true; sc.add(te);
const col = Math.min(+(q.get('col') ?? 4), chi.length), righe = Math.ceil(chi.length / col), W = 1.25, H = 1.62;
const cam = new THREE.OrthographicCamera(); const lar = Math.max(col * W, (righe * H + 0.1) * innerWidth / innerHeight), alt = lar * innerHeight / innerWidth; Object.assign(cam, { left: -lar / 2, right: lar / 2, top: alt / 2, bottom: -alt / 2, near: 0.1, far: 60 }); cam.position.set(0, 4, 20); cam.updateProjectionMatrix();
chi.forEach((n, i) => { const b = n === 'volpe' ? creaVolpe() : creaSpecie(n), fase = t * 5; muoviBipede(b, t, fase, cam_, 0, 0, i); b.gr.rotation.y = +(q.get('g') ?? 0.45); b.gr.position.set((i % col - (col - 1) / 2) * W, 0, Math.floor(i / col) * 3.2 - (righe - 1) * 1.6); b.gr.position.y -= giuPasso(fase, cam_); sc.add(b.gr); });
const al = righe > 1 ? Math.asin(Math.min(1, H / 3.2)) : 0.12; cam.position.set(0, Math.sin(al) * 20 + 0.6, Math.cos(al) * 20); cam.lookAt(0, 0.6, 0); const co = new EffectComposer(r, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 })); co.setPixelRatio(devicePixelRatio); co.setSize(innerWidth, innerHeight); co.addPass(new RenderPass(sc, cam)); co.addPass(new OutputPass()); co.render(); document.body.dataset.pronto = '1';
