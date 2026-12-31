import { maakProjectie } from '@/lib/3d/spoor/wereld';
import type { Coordinaat } from '@/services/ov/types';
import { werkplekken } from './werkplekken';

const scholen = werkplekken.filter((plek) => plek[2] === 'school');
const cache = new WeakMap<Coordinaat, ReturnType<typeof projecteer>>();

function projecteer(midden: Coordinaat) {
  const naar = maakProjectie(midden);
  return scholen.map(([naam, kort, , lat, lng]) => {
    const [x, z] = naar([lat, lng]);
    return { naam, kort, letter: kort[0]!, x, z };
  });
}

export function schoolpunten(midden: Coordinaat) {
  let punten = cache.get(midden);
  if (!punten) {
    punten = projecteer(midden);
    cache.set(midden, punten);
  }
  return punten;
}

/** De rand wijst naar scholen buiten het kaartje. Splits twee bijna gelijke richtingen. */
export function schooltekens(ik: { midden: Coordinaat; x: number; z: number }, meters: number) {
  const tekens = schoolpunten(ik.midden).flatMap(({ x, z, letter }) => {
    const dx = x - ik.x, dz = z - ik.z;
    const afstand = Math.hypot(dx, dz);
    if (afstand > 2000) return [];
    const hoek = Math.atan2(dz, dx);
    const r = Math.min(.77, Math.max(.31, afstand / meters));
    return [{ letter, hoek, r, rand: afstand > meters, x: r * Math.cos(hoek), z: r * Math.sin(hoek) }];
  });
  const [a, b] = tekens;
  if (a && b && Math.hypot(a.x - b.x, a.z - b.z) < .37) {
    const richting = Math.sin(b.hoek - a.hoek) < 0 ? -1 : 1;
    const hoek = Math.asin(.2 / Math.min(a.r, b.r));
    for (const t of [a, b]) {
      const draai = t.hoek + (t === a ? -1 : 1) * richting * hoek;
      t.x = t.r * Math.cos(draai);
      t.z = t.r * Math.sin(draai);
    }
  }
  return tekens;
}
