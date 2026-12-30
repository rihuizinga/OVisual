import type { Punt } from '../../spoor/spoorpad';
import type { Hindernis, Vloer } from '../../wereld/typen';
import { vlakVan } from './stelsel';
import { isMuur, type Indeling, type Meubel, type Sluis, type Winkelmaat } from './typen';

/** De winkelvloer steekt een stukje over de drempel, zodat hij aansluit op de hal. */
export const DREMPEL_M = 0.45;
const HEK_HOOG = 1.05;

const rechthoek = (x0: number, x1: number, z0: number, z1: number): Punt[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
const plat = () => 0;
/** Zoveel hoger dan de hal ligt een winkel. De drempel loopt vlak af, anders komt een rolstoel er niet meer uit. */
export const OPSTAP_M = 0.032;
/** Ook bij een deur in de zijwand steekt de vloer uit en loopt hij af. */
const metZijdeur = (half: number) => (x: number, z: number) => Math.min(overDrempel(x, z), overDrempel(z, x - half));
const overDrempel = (_x: number, z: number) => (z > 0 ? -OPSTAP_M * Math.min(1, z / DREMPEL_M) : 0);

interface Poorten {
  /** Naar binnen mag altijd, behalve als iemand er met onbetaalde spullen uit wil. */
  ingang: () => boolean;
  uitgang: () => boolean;
}

export function maakVloeren({ breed, diep, soort, zijdeur }: Winkelmaat, sluis: Sluis | null, poorten: Poorten): Vloer[] {
  const half = breed / 2;
  if (!sluis || isMuur(soort)) {
    const achter = isMuur(soort) ? -0.33 : -diep;
    if (zijdeur) {
      const [uit, van, tot] = [half + DREMPEL_M, -zijdeur.van, -zijdeur.tot];
      const vlak: Punt[] = [
        [-half, DREMPEL_M], [half, DREMPEL_M], [half, van], [uit, van], [uit, tot], [half, tot], [half, achter], [-half, achter],
      ];
      return [{ id: 'winkel-vloer', soort: 'hal', vlak, hoogte: metZijdeur(half) }];
    }
    return [{ id: 'winkel-vloer', soort: 'hal', vlak: rechthoek(-half, half, DREMPEL_M, achter), hoogte: overDrempel }];
  }
  const { half: s, z, ingang, uitgang } = sluis;
  const poort = (id: string, [x, b]: readonly [number, number], open: () => boolean): Vloer =>
    ({ id, soort: 'deur', vlak: rechthoek(x - b / 2, x + b / 2, z + 0.75, z - 0.2), hoogte: plat, open });
  return [
    {
      id: 'winkel-vloer', soort: 'hal', hoogte: plat,
      vlak: [[-half, 0], [-s, 0], [-s, z], [s, z], [s, 0], [half, 0], [half, -diep], [-half, -diep]],
    },
    { id: 'winkel-sluis', soort: 'hal', vlak: rechthoek(-s, s, DREMPEL_M, z + 0.6), hoogte: overDrempel },
    poort('winkel-ingang', ingang, poorten.ingang),
    poort('winkel-uitgang', uitgang, poorten.uitgang),
  ];
}

/** Lage glazen hekjes om de hal met de poortjes, als strookjes van plek naar plek. */
export function hekjes({ half, z, ingang, uitgang }: Sluis): [van: Punt, tot: Punt][] {
  const randen = ([midden, breed]: readonly [number, number]) => [midden - breed / 2, midden + breed / 2];
  const dwars = [-half, ...randen(ingang), ...randen(uitgang), half];
  return [
    [[-half, 0], [-half, z]], [[half, 0], [half, z]],
    [[dwars[0]!, z], [dwars[1]!, z]], [[dwars[2]!, z], [dwars[3]!, z]], [[dwars[4]!, z], [dwars[5]!, z]],
  ];
}

const DIKTE = 0.03;

function hekHindernis([[x0, z0], [x1, z1]]: [Punt, Punt]): Hindernis {
  const [links, rechts, voor, achter] = [Math.min(x0, x1), Math.max(x0, x1), Math.max(z0, z1), Math.min(z0, z1)];
  return { vlak: rechthoek(links - DIKTE, rechts + DIKTE, voor + DIKTE, achter - DIKTE), van: 0, tot: HEK_HOOG };
}

const meubelHindernis = (meubel: Meubel): Hindernis =>
  ({ vlak: vlakVan(meubel, [-meubel.breed / 2, meubel.breed / 2], [0, meubel.diep]), van: 0, tot: meubel.hoog });

export function maakHindernissen({ meubels, sluis }: Pick<Indeling, 'meubels' | 'sluis'>): Hindernis[] {
  return [...meubels.map(meubelHindernis), ...(sluis ? hekjes(sluis).map(hekHindernis) : [])];
}
