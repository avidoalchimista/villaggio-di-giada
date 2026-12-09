// PROVA (spenta di suo): i modelli 3D ricavati dai disegni di Muse al posto di quelli disegnati dal gioco.
// Si accende solo con ?muse nell'indirizzo. Dove un modello non c'è ancora, resta quello di sempre.
// I file stanno in public/muse/modelli/ con un indice (indice.json): per aggiungerne uno basta il file e una riga.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { materiale } from './ps1';

interface Voce { file: string; altezza: number; giro: number }
interface Indice { animali: Record<string, Voce>; case: Record<string, Voce>; natura?: Record<string, Voce>; postazioni?: Record<string, Voce> }

const texture = new Map<string, THREE.Texture>();

export const MUSE = { attivo: false, pronto: false };
const pronti = new Map<string, THREE.Object3D>();

/** Carica tutti i modelli dell'indice (una volta sola, all'avvio, solo se la prova è accesa). */
export async function caricaModelliMuse(base = './muse/modelli/'): Promise<void> {
  if (!MUSE.attivo || MUSE.pronto) return;
  const gltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  let indice: Indice;
  try { indice = await (await fetch(base + 'indice.json')).json(); } catch { return; }
  const carica = async (chiave: string, v: Voce) => {
    try {
      const g = (await gltf.loadAsync(base + v.file)).scene;
      g.traverse((o) => {
        const me = o as THREE.Mesh;
        if (!me.isMesh) return;
        if (!me.geometry.attributes.normal) me.geometry.computeVertexNormals();
        const map = (me.material as THREE.MeshStandardMaterial).map ?? null;
        if (map) map.colorSpace = THREE.SRGBColorSpace;
        me.material = materiale({ color: '#ffffff', map, rim: 0.25 }); // la stessa luce a bande del gioco
        me.castShadow = true;
      });
      // a terra, centrato, alto quanto dice l'indice, girato in avanti
      const b = new THREE.Box3().setFromObject(g);
      g.scale.setScalar(v.altezza / (b.max.y - b.min.y));
      const dentro = new THREE.Group(); dentro.add(g); dentro.rotation.y = v.giro;
      const b2 = new THREE.Box3().setFromObject(dentro), c = b2.getCenter(new THREE.Vector3());
      dentro.position.set(-c.x, -b2.min.y, -c.z);
      const fuori = new THREE.Group(); fuori.add(dentro);
      pronti.set(chiave, fuori);
    } catch { /* manca il file: resta il modello di sempre */ }
  };
  const tex = async (nome: string) => {
    try {
      const t = await new THREE.TextureLoader().loadAsync(base + '../texture/terreno/' + nome + '.png');
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
      texture.set(nome, t);
    } catch { /* resta il terreno di sempre */ }
  };
  await Promise.all([
    ...['erba-lontana', 'terra-battuta', 'sentiero-sassi', 'sentiero-mattoni'].map(tex),
    ...Object.entries(indice.natura ?? {}).map(([k, v]) => carica('natura:' + k, v)),
    ...Object.entries(indice.postazioni ?? {}).map(([k, v]) => carica('postazione:' + k, v)),
    ...Object.entries(indice.animali ?? {}).map(([k, v]) => carica('animale:' + k, v)),
    ...Object.entries(indice.case ?? {}).map(([k, v]) => carica('casa:' + k, v)),
  ]);
  MUSE.pronto = true;
}

/**
 * Il modello di Muse per questo animale (una copia), o null se non c'è. Il giovane usa il suo modello, e se manca
 * quello dell'adulto; il maestro quello dell'adulto. Con la divisa da lavoro, se c'è, quello già vestito.
 */
export function animaleMuse(specie: string, fase: string, divisa = false): THREE.Object3D | null {
  if (!MUSE.attivo) return null;
  const f = fase === 'maestro' ? 'adulto' : fase;
  const o = (divisa && f === 'adulto' ? pronti.get(`animale:${specie}_adulto_vestito`) : undefined)
    ?? pronti.get(`animale:${specie}_${f}`) ?? (f === 'giovane' ? pronti.get(`animale:${specie}_adulto`) : undefined);
  return o ? o.clone() : null;
}

/** La postazione di lavoro (madia, pentolone, banco...) ricavata dal disegno di Muse, o null. */
export function postazioneMuse(id: string): THREE.Object3D | null {
  if (!MUSE.attivo) return null;
  const o = pronti.get('postazione:' + id);
  return o ? o.clone() : null;
}

export function casaMuse(specie: string): THREE.Object3D | null {
  if (!MUSE.attivo) return null;
  const o = pronti.get('casa:' + specie);
  return o ? o.clone() : null;
}

/**
 * I modelli di Muse non hanno ancora le ossa: si muovono tutti interi. Qui il passo: un saltello e un
 * dondolio mentre camminano, un respiro quando stanno fermi. Si chiama a ogni fotogramma.
 */
export function muoviMuse(gruppo: THREE.Object3D, dt: number, t: number) {
  const o = gruppo.userData.muse as THREE.Object3D | undefined;
  if (!o) return;
  const s = gruppo.userData.museStato ?? (gruppo.userData.museStato = { x: gruppo.position.x, z: gruppo.position.z, vel: 0, fase: 0 });
  const d = Math.hypot(gruppo.position.x - s.x, gruppo.position.z - s.z);
  s.x = gruppo.position.x; s.z = gruppo.position.z;
  const vel = dt > 0 ? Math.min(3, d / dt) : 0;
  s.vel += (vel - s.vel) * Math.min(1, dt * 8);
  const cammina = Math.min(1, s.vel / 0.6);
  s.fase += dt * (4 + s.vel * 5);
  o.position.y = Math.abs(Math.sin(s.fase)) * 0.06 * cammina;
  o.rotation.z = Math.sin(s.fase) * 0.07 * cammina;
  o.rotation.x = 0.06 * cammina;
  const respiro = 1 + Math.sin(t * 1.8 + s.x) * 0.012 * (1 - cammina);
  o.scale.set(1 / Math.sqrt(respiro), respiro, 1 / Math.sqrt(respiro));
}

/** Alberi, pini, cespugli, funghi, sassi, pozzo: il modello di Muse (una copia, già in scala), o null se non c'è ancora. */
export function naturaMuse(nome: string, scala = 1): THREE.Group | null {
  if (!MUSE.attivo) return null;
  const o = pronti.get('natura:' + nome);
  if (!o) return null;
  const g = new THREE.Group();
  const c = o.clone(); c.scale.setScalar(scala); g.add(c);
  return g;
}

/** Il prato e i sentieri dipinti da Muse sul terreno del gioco. */
export function terrenoMuse(mat: THREE.Material) {
  if (!MUSE.attivo) return;
  const u = mat.userData.uniform as Record<string, { value: unknown }> | undefined;
  if (!u) return;
  const metti = (uniforme: string, nome: string) => { const t = texture.get(nome); if (t && u[uniforme]) u[uniforme].value = t; };
  metti('tErba', 'erba-lontana'); metti('tTerra', 'terra-battuta'); metti('tSassi', 'sentiero-sassi'); metti('tMattoni', 'sentiero-mattoni');
}
