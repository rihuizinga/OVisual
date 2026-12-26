import * as THREE from 'three';
import { ruimOp } from '../omgeving/ruimOp';
import { maakPadzoeker } from '../spoor/spoorpad';
import { herhaal, stroken } from '../spoor/vlakken';
import type { Baan } from './baan';
import type { Blok } from './bouwBlok';

/** Maten van een tunnelbuis met één spoor; nagemaakt, want de bron kent alleen de lijn. */
const [HALF_M, HOOG_M, VLOER_Y] = [2.9, 6.2, 0.02];
const [TUSSEN_LAMPEN_M, LAMP_Y] = [14, 3.4];

/** Wand langs de lijn: twee punten boven elkaar per hoek van de lijn. */
function wand(baan: Baan, van: number, tot: number, midden: Blok['midden'], opzij: number): THREE.BufferGeometry {
  const { plekOp } = baan.stuk(van, tot, midden);
  const aantal = Math.max(1, Math.ceil((tot - van) / 10));
  const posities = Array.from({ length: aantal + 1 }, (_, i) => {
    const { x, z, dx, dz } = plekOp(van + ((tot - van) * i) / aantal);
    return [x - dz * opzij, 0, z + dx * opzij, x - dz * opzij, HOOG_M, z + dx * opzij];
  }).flat();
  const index = Array.from({ length: aantal }, (_, i) => [0, 1, 2, 2, 1, 3].map((hoek) => i * 2 + hoek)).flat();
  const vorm = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(posities, 3)).setIndex(index);
  vorm.computeVertexNormals();
  return vorm;
}

/** Een donkere tunnel met lampen om een stuk van de baan. Hoe ver hij doorloopt is een schatting. */
export function bouwTunnel(baan: Baan, van: number, tot: number): Blok {
  const midden = baan.plek((van + tot) / 2);
  const { punten } = baan.stuk(van, tot, midden);
  const plekOp = maakPadzoeker(punten);
  const beton = new THREE.MeshStandardMaterial({ color: '#4a4743', roughness: 0.95, side: THREE.DoubleSide });
  const lamp = new THREE.MeshStandardMaterial({ color: '#fff1d0', emissive: '#ffe2b0', emissiveIntensity: 3 });
  const lampen = Array.from({ length: Math.floor((tot - van) / TUSSEN_LAMPEN_M) }, (_, i) => {
    const { x, z, dx, dz } = plekOp((i + 0.5) * TUSSEN_LAMPEN_M);
    return [-1, 1].map((kant) =>
      ({ x: x - dz * kant * (HALF_M - 0.06), y: LAMP_Y, z: z + dx * kant * (HALF_M - 0.06), hoek: Math.atan2(-dz, dx) }));
  }).flat();
  const groep = new THREE.Group();
  const strook = [{ van: -HALF_M, tot: HALF_M }];
  groep.add(
    ...[-HALF_M, HALF_M].map((opzij) => new THREE.Mesh(wand(baan, van, tot, midden, opzij), beton)),
    stroken([punten], strook, HOOG_M, beton),
    stroken([punten], strook, VLOER_Y, beton),
    herhaal(new THREE.BoxGeometry(1, 0.1, 0.06), lamp, lampen),
  );
  return {
    groep, midden,
    opruimen() {
      ruimOp(groep);
      beton.dispose();
      lamp.dispose();
    },
  };
}
