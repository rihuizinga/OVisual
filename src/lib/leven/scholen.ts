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
