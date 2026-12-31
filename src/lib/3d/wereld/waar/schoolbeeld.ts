import { Vector3, type Camera } from 'three';
import { maakProjectie } from '@/lib/3d/spoor/wereld';
import type { Coordinaat } from '@/services/ov/types';

interface Locatie {
  id: string;
  naam: string;
  soort: string;
  plek: Coordinaat;
}

function projecteer(midden: Coordinaat, locaties: readonly Locatie[]) {
  const naar = maakProjectie(midden);
  return locaties.map(p => {
    const [x, z] = naar([p.plek.lat, p.plek.lng]);
    const hoogte = p.soort === 'school' ? (p.naam.includes('Westplantsoen') ? 12 : 8)
      : p.soort === 'kerk' ? 22 : p.soort === 'gebouw' ? 10 : 2;
    return { x, z, hoogte };
  });
}
const cache = new WeakMap<readonly Locatie[], { midden: Coordinaat; plekken: ReturnType<typeof projecteer> }>();
const punt = new Vector3();

/** Schermcoördinaten blijven bij de locatie wanneer de oorsprong tijdens het vliegen verschuift. */
export function luchtbeeld(midden: Coordinaat, anker: Vector3, camera: Camera, locaties: readonly Locatie[]) {
  let bron = cache.get(locaties);
  if (!bron || bron.midden !== midden) {
    bron = { midden, plekken: projecteer(midden, locaties) };
    cache.set(locaties, bron);
  }
  const beeld: { index: number; x: number; y: number; afstand: number }[] = [];
  for (let index = 0; index < bron.plekken.length; index++) {
    const p = bron.plekken[index]!;
    punt.set(p.x + anker.x, p.hoogte + anker.y, p.z + anker.z);
    const afstand = punt.distanceToSquared(camera.position);
    punt.project(camera);
    if (punt.z >= -1 && punt.z <= 1 && Math.abs(punt.x) <= 1 && Math.abs(punt.y) <= 1)
      beeld.push({ index, afstand, x: (1 + punt.x) / 2, y: (1 - punt.y) / 2 });
  }
  return beeld;
}
