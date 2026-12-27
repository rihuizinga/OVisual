import type { RustigeNavigatie } from '../../navigatie';
import type { Plaats } from '../../wereld/typen';
import { inRechthoek, type Rechthoek } from '../plek/rechthoek';

/** Zo ver blijf je van een rijdende auto af. */
const LUCHT_M = 0.25;
const HOOG_M = 2;

export type Rijdend = Rechthoek & { y: number };

const erin = (auto: Rijdend, { x, y, z }: Plaats, straal: number) => {
  if (Math.abs(y - auto.y) > HOOG_M || Math.abs(x - auto.x) + Math.abs(z - auto.z) > 12) return false;
  const [vooruit, rechts] = inRechthoek(auto, [x, z]);
  return Math.abs(vooruit) < auto.halfLang + straal && Math.abs(rechts) < auto.halfBreed + straal;
};

/** Tegen een rijdende auto loop je niet door. Sta je er toch in, dan kun je er altijd uit. */
export function metAutos(buiten: RustigeNavigatie, autos: () => readonly Rijdend[]): RustigeNavigatie {
  return {
    ...buiten,
    botst: (plek, straal) => buiten.botst(plek, straal) || autos().some((auto) => erin(auto, plek, straal)),
    stap(van, dx, dz, straal) {
      const na = buiten.stap(van, dx, dz, straal);
      const vast = (plek: Plaats) => autos().some((auto) => erin(auto, plek, LUCHT_M) && !erin(auto, van, LUCHT_M));
      if (!vast(na)) return na;
      // Schuin langs de auto schuif je door.
      return [buiten.stap(van, dx, 0, straal), buiten.stap(van, 0, dz, straal)].find((plek) => !vast(plek)) ?? van;
    },
  };
}
