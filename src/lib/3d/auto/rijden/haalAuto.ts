import type { Stand } from '../../wereld/typen';
import type { Autosoort, Geparkeerd } from '../typen';
import type { Autogrond } from './ondergrond';
import { naast } from './instap';
import { past } from './voet';

/** De auto die je altijd kunt laten komen. */
const MIJN_AUTO: Pick<Geparkeerd, 'id' | 'soort' | 'kleur' | 'kenteken'> = {
  id: 'mijn-auto', soort: 'hatchback', kleur: '#c8a415', kenteken: 7,
};

/** Zo ver kijken we om je heen, in kringen, en zoveel meter moet je daarna rechtdoor kunnen. */
const [VERST_M, KRING_M, VOORUIT_M] = [30, 2, 6];
const KANTEN = 12;
const DRAAIINGEN = [0, 1, -1, 2, -2, 3, -3, 4].map((deel) => (deel * Math.PI) / 4);

/** De dichtstbijzijnde plek waar deze auto past en ook weg kan rijden, liefst met zijn neus naar waar jij kijkt. */
function zoekRijplek(ik: Stand, soort: Autosoort, grond: Autogrond): Stand | null {
  for (let ver = 0; ver <= VERST_M; ver += KRING_M) {
    for (let k = 0; k < (ver === 0 ? 1 : KANTEN); k++) {
      const richting = ik.hoek + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * ((Math.PI * 2) / KANTEN);
      const { x, z } = naast({ ...ik, hoek: richting }, ver, 0);
      const y = grond.hoogte(x, z);
      if (y === null) continue;
      const hoek = DRAAIINGEN.map((draai) => ik.hoek + draai).find((mogelijk) =>
        [0, VOORUIT_M / 2, VOORUIT_M].every((v) => past({ ...naast({ x, z, hoek: mogelijk }, v, 0), hoek: mogelijk }, soort, grond)));
      if (hoek !== undefined) return { x, y, z, hoek };
    }
  }
  return null;
}

/** Jouw auto, op een plek vlak bij je waar hij weg kan rijden; null als hij hier nergens past. Deuken blijven erin zitten. */
export function haalAuto(ik: Stand, autos: readonly Geparkeerd[], grond: Autogrond): Geparkeerd | null {
  const plek = zoekRijplek(ik, MIJN_AUTO.soort, grond);
  return plek && { ...MIJN_AUTO, ...autos.find(({ id }) => id === MIJN_AUTO.id), ...plek, helling: 0 };
}
