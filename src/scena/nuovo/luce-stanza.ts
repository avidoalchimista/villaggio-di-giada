// La luce delle scene a parte (dentro casa, ritratti, minigiochi): le stesse ombre morbide e la stessa curva dei colori del villaggio.
import * as THREE from 'three';
import { COLORE_PRATO, materiale, U } from './luce';

/** Prepara il disegno. La curva morbida tiene i colori come nel villaggio anche con luci forti. */
export function preparaDisegno(r: THREE.WebGLRenderer) { r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.02; }
/** Fa fare ombra a una luce, in un riquadro largo `r` attorno al centro. */
export function conOmbra(l: THREE.DirectionalLight, r: number, misura = 1024) { l.castShadow = true; l.shadow.mapSize.set(misura, misura); Object.assign(l.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 0.1, far: 40 }); l.shadow.radius = 0.11 / ((2 * r) / misura); l.shadow.bias = -0.0012; l.shadow.normalBias = 0.03; }
/** Tutto quello che c'è fa e riceve ombra (tranne scritte, vetri e cose che brillano). */
export function ombreATutti(o: THREE.Object3D) {
  o.traverse((c) => { const m = c as THREE.Mesh; if (!m.isMesh || m.userData.ombraFatta || m.userData.ombraPronta) return; m.userData.ombraPronta = true; const t = m.material as THREE.Material & { isMeshBasicMaterial?: boolean }; if (t.isMeshBasicMaterial || t.transparent) return; m.castShadow = m.receiveShadow = true; });
}
/** Disegna con l'ora giusta di questa scena, senza cambiare quella del villaggio. */
export function disegnaA(notte: number, fai: () => void) { const p = U.uNotte.value; U.uNotte.value = notte; fai(); U.uNotte.value = p; }

/** Un prato vero per le scene piccole: terreno sfumato e fili d'erba, più radi al centro dove si gioca. */
export function pratino(raggio: number, vuoto = 0.9, fili = raggio > 20 ? 0 : 16000) {
  const g = new THREE.Group(), grana = 'c = colorePrato(vMondo.xz) * 1.15;';
  const t = new THREE.Mesh(new THREE.PlaneGeometry(raggio * 6, raggio * 6, 48, 48).rotateX(-Math.PI / 2), materiale({ testaF: COLORE_PRATO, grana, terra: false, neve: 1 }));
  t.receiveShadow = true; t.userData.ombraFatta = true; g.add(t);
  if (!fili) return g; // (nel giro in moto il terreno sta fermo: i fili d'erba non scorrerebbero)
  // un ciuffo di cinque fili, ripetuto
  const v: number[] = [], n: number[] = [], h: number[] = []; for (let i = 0; i < 5; i++) { const a = i * 1.26, x = Math.cos(a) * 0.05, z = Math.sin(a) * 0.05, dx = Math.cos(a + 1.5) * 0.012, dz = Math.sin(a + 1.5) * 0.012, al = 0.13 + (i % 3) * 0.035; v.push(x - dx, 0, z - dz, x + dx, 0, z + dz, x + Math.cos(a) * 0.05, al, z + Math.sin(a) * 0.05); for (let j = 0; j < 3; j++) n.push(Math.cos(a) * 0.2, 1, Math.sin(a) * 0.2); h.push(0, 0, 1); }
  const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); b.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); b.setAttribute('aAlto', new THREE.Float32BufferAttribute(h, 1));
  const quanti = Math.round(fili / 5), e = new THREE.InstancedMesh(b, materiale({ lati: THREE.DoubleSide, normaleFissa: true, passa: 0.35, morbido: 0.6, terra: false, neve: 0.6, testaV: 'attribute float aAlto; varying float vAlto;', prima: 'vAlto = aAlto;', dopo: 'mondo.xyz += vento(mondo.xyz, .035 * aAlto);', testaF: COLORE_PRATO + 'varying float vAlto;', grana: 'c = colorePrato(vMondo.xz) * mix(.95, 1.65, vAlto);' }), quanti), m = new THREE.Matrix4(), q = new THREE.Quaternion(), su = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < quanti; i++) { const r = vuoto + (raggio - vuoto) * Math.pow(Math.random(), 0.75), a = Math.random() * 6.283, s = 0.7 + Math.random() * 0.8; m.compose(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r), q.setFromAxisAngle(su, Math.random() * 6), new THREE.Vector3(s, s, s)); e.setMatrixAt(i, m); }
  e.frustumCulled = false; e.receiveShadow = true; e.raycast = () => {}; e.userData.ombraFatta = true; g.add(e);
  return g;
}

/** Cielo sfumato: all'orizzonte del colore della nebbia, in alto più pieno. */
export function cieloSfumato(basso: string, notte: boolean) {
  const c = document.createElement('canvas'); c.width = 4; c.height = 256; const x = c.getContext('2d')!, g = x.createLinearGradient(0, 256, 0, 0), b = new THREE.Color(basso), alto = b.clone().lerp(new THREE.Color(notte ? '#060a24' : '#5f9fdc'), notte ? 0.75 : 0.7);
  g.addColorStop(0, basso); g.addColorStop(0.45, basso); g.addColorStop(1, '#' + alto.getHexString()); x.fillStyle = g; x.fillRect(0, 0, 4, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
