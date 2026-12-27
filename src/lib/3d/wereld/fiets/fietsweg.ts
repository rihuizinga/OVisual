import { werkRijroute, type Rijdbaar, type Rijvlak } from '../../fiets';
import type { Werk } from '../../navigatie/werk';
import type { Punt } from '../../spoor/spoorpad';
import type { Plaats } from '../typen';

/** Zoveel meter zoeken we buiten begin en eind om; vinden we niets, dan nog eens wat ruimer. */
const OMWEGEN_M = [60, 160];
/** Het doel zelf is vaak een deur: dan stop je zo dichtbij als je met de fiets mag komen. */
const BIJ_DOEL_M = 4;
/** Een punt halverwege ligt liever op de weg dan op de stoep ernaast, dan hoef je daar niet af te stappen. */
const BIJ_WEG_M = 10;
/** Zoveel mag een doel van de straat in hoogte verschillen. */
export const HOOGTE_M = 0.8;

export interface Straatgrond {
  /** Waar een fiets met stuur en al past. */
  ruim: Rijdbaar;
  grond: (x: number, z: number) => number;
}

type Soort = Rijvlak['soort'];

/** De plek zelf, of de dichtstbijzijnde waar je met de fiets kunt staan. */
function plekBij(mag: (x: number, z: number) => boolean, { x, z }: Plaats, hoogstens: number): Punt | null {
  for (let ver = 0; ver <= hoogstens; ver += 0.5) {
    for (let i = 0; i < (ver === 0 ? 1 : 16); i++) {
      const hoek = (i * Math.PI) / 8;
      const [px, pz] = [x + Math.sin(hoek) * ver, z + Math.cos(hoek) * ver];
      if ([[0, 0], [0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8]].every(([dx, dz]) => mag(px + dx!, pz + dz!))) return [px, pz];
    }
  }
  return null;
}

function eindVan(soort: Soort, naar: Plaats, halverwege: boolean): Punt | null {
  const opWeg = (x: number, z: number) => ![null, 'voetgebied'].includes(soort(x, z));
  return (halverwege ? plekBij(opWeg, naar, BIJ_WEG_M) : null) ?? plekBij((x, z) => soort(x, z) !== null, naar, BIJ_DOEL_M);
}

/** Zoekt een fietsroute door straten die er liggen, in een vierkant om begin en eind heen. */
export function* zoekFietsweg({ ruim, grond }: Straatgrond, van: Plaats, naar: Plaats, halverwege: boolean): Werk<Punt[] | null> {
  const soort: Soort = (x, z) => ruim({ x, y: grond(x, z), z })?.soort ?? null;
  const eind = eindVan(soort, naar, halverwege);
  if (!eind) return null;
  const [mx, mz] = [(van.x + eind[0]) / 2, (van.z + eind[1]) / 2];
  const [rx, rz] = [Math.abs(van.x - mx), Math.abs(van.z - mz)];
  const vlak = (x: number, z: number) => soort(x + mx, z + mz);
  for (const om of OMWEGEN_M) {
    const zoek = { straal: Math.max(rx, rz) + om, soort: vlak };
    const route = yield* werkRijroute(zoek, [van.x - mx, van.z - mz], [eind[0] - mx, eind[1] - mz]);
    if (route && route.length > 1) return route.map(([x, z]): Punt => [x + mx, z + mz]);
  }
  return null;
}
