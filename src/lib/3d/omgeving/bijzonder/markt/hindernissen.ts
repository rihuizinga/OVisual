import type { Coordinaat } from '@/services/ov/types';
import { afstandKm } from '@/lib/afstand';
import type { Hindernis } from '../../../wereld/typen';
import { terrasvakken } from './beestenmarkt/gasten';
import { HOEK } from './beestenmarkt/plein';
import { BOOM as PLEINBOOM, BOOMPLEK } from './bastiaansplein/maten';
import * as hart from './blauwhart/maten';
import { HUGO } from './kerk/hugo';
import { BORD_HOOG, INFOBORDEN } from './infoborden/lijst';
import * as kerk from './kerk/maten';
import { BEREIK_KM } from './klinkt';
import { isMarkt, KRAAM, PER_GROEP, RIJEN as KRAAMRIJEN } from './kramen/maten';
import { LANTAARNS } from './leven/fietsen';
import { MIDDEN_MARKT, naarMidden, type Standplaats } from './neerzetten';
import { DISSEL, HEK_Z, KAST, ORGEL } from './orgel/maten';
import * as stadhuis from './stadhuis/maten';
import { KERSTBOOM, NOORDKANT, RIJEN } from './terras/maten';
import { seizoenOp } from './terras/seizoen';
import { voorkant } from './terras/tafels';

/** Zoveel ruimte houd je vanzelf over naast een stoel of een bak. */
const RAND_M = 0.25;
/** Ruimte rond een lantaarn met fietsen ertegenaan. */
const FIETS_M = 0.8;

/** Rechthoek op de grond, in de meters van zijn eigen gebouw. */
interface Vak {
  bij: Standplaats;
  x: readonly [van: number, tot: number];
  z: readonly [van: number, tot: number];
  hoog: number;
}

function vakken(nu: number): Vak[] {
  const { half } = kerk.VIERKANT;
  const seizoen = seizoenOp(nu);
  const vierkant = (bij: Standplaats, x: number, z: number, straal: number, hoog: number): Vak =>
    ({ bij, x: [x - straal, x + straal], z: [z - straal, z + straal], hoog });
  return [
    { bij: stadhuis, x: [-1.9, 1.9], z: [0, 3.2], hoog: 5 },
    { bij: kerk, x: [-half, half], z: [half, half + 2.3], hoog: 6 },
    vierkant(kerk, HUGO.x, HUGO.z, HUGO.half, 5),
    ...INFOBORDEN.map((bord) => vierkant(bord, 0, 0, 0.35, BORD_HOOG)),
    { bij: hart, x: [-hart.VOET.x, hart.VOET.x], z: [-hart.VOET.z, hart.VOET.z], hoog: hart.VOET.hoog },
    // Draaiorgel met zijn hek en de dissel rechts.
    { bij: kerk, x: [ORGEL.x - 3.3, ORGEL.x + DISSEL], z: [ORGEL.z + KAST.achter, ORGEL.z + HEK_Z + 0.1], hoog: 3 },
    // Achthoekig gebouwtje rechts van de toren.
    vierkant(kerk, 8.9, 9, 2.1, 6),
    ...LANTAARNS.map(([x, z]) => vierkant(MIDDEN_MARKT, x, z, FIETS_M, 1.2)),
    ...stadhuis.FIETSVAKKEN.map(([x0, x1, z0, z1]): Vak => ({ bij: stadhuis, x: [x0, x1], z: [z0, z1], hoog: 1.2 })),
    ...RIJEN.flatMap(({ bij, terrassen }) => terrassen.map((terras): Vak => ({
      bij, hoog: 1.2,
      x: [terras.van - RAND_M, terras.tot + RAND_M],
      z: [terras.achter - RAND_M, voorkant(terras, seizoen) + RAND_M],
    }))),
    ...terrasvakken(nu).map(({ x, z, half: [a, b], hoog }): Vak => ({ bij: HOEK, x: [x - a, x + a], z: [z - b, z + b], hoog })),
    ...(isMarkt(nu) ? KRAAMRIJEN.flatMap(({ z, vanaf }) => vanaf.map((van): Vak => ({
      bij: NOORDKANT, hoog: 3, x: [van, van + PER_GROEP * KRAAM.breed], z: [z - KRAAM.diep - 0.1, z + KRAAM.diep + 0.1],
    }))) : []),
    ...(seizoen.kerstboom ? [vierkant(NOORDKANT, KERSTBOOM.x, KERSTBOOM.z, 1.25, KERSTBOOM.hoog)] : []),
    ...(seizoen.kerstboom ? [vierkant(BOOMPLEK, 0, 0, 1.25, PLEINBOOM.hoog)] : []),
  ];
}

/** Waar je op de Markt omheen loopt, in meters rond dit middelpunt. Leeg als de Markt te ver weg is. */
export function marktHindernissen(midden: Coordinaat, nu = Date.now()): Hindernis[] {
  if (afstandKm(kerk.PLEK, midden) > BEREIK_KM) return [];
  return vakken(nu).map(({ bij, x: [x0, x1], z: [z0, z1], hoog }) => {
    const punt = naarMidden(bij, midden);
    return { vlak: [punt(x0, z0), punt(x1, z0), punt(x1, z1), punt(x0, z1)], van: 0, tot: hoog };
  });
}
