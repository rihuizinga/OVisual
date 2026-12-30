import type { Stand } from '../../wereld/typen';
import { MATEN } from '../model/maten';
import type { Autosoort } from '../typen';
import type { Autogrond } from './ondergrond';

/** Een auto blijft iets binnen zijn eigen breedte vrij; zo past hij door een straat met aan twee kanten auto's. */
const KRAP_M = 0.04;

type Ligging = Pick<Stand, 'x' | 'z' | 'hoek'>;

/** Punten langs de auto, met hoe ver je daar iets mag raken. */
function maakVoet(soort: Autosoort) {
  const { lang, breed, wielbasis } = MATEN[soort];
  const straal = breed / 2 - KRAP_M;
  const [voor, rondom] = [lang / 2 - straal, [-1, -0.34, 0.34, 1]];
  const wielen = [[wielbasis / 2, -1], [wielbasis / 2, 1], [-wielbasis / 2, -1], [-wielbasis / 2, 1]] as const;
  // Ook het midden: anders staat hij met zijn wielen aan twee kanten van een slootje.
  const midden = [[0, 0], [lang * 0.3, 0], [-lang * 0.3, 0]] as const;
  const hoeken = [...midden, ...wielen, [lang / 2, -0.8], [lang / 2, 0.8], [-lang / 2, -0.8], [-lang / 2, 0.8]] as const;
  return { cirkels: rondom.map((deel) => ({ v: deel * voor, straal })), hoeken: hoeken.map(([v, kant]) => ({ v, r: kant * straal })) };
}
const VOETEN = new Map<Autosoort, ReturnType<typeof maakVoet>>();
const voetVan = (soort: Autosoort) => VOETEN.get(soort) ?? VOETEN.set(soort, maakVoet(soort)).get(soort)!;

/** Past de auto hier, zonder iets te raken of van de weg te vallen? */
export function past({ x, z, hoek }: Ligging, soort: Autosoort, { hoogte, botst }: Autogrond): boolean {
  const [s, c] = [Math.sin(hoek), Math.cos(hoek)];
  const { cirkels, hoeken } = voetVan(soort);
  return cirkels.every(({ v, straal }) => !botst(x + v * s, z - v * c, straal))
    && hoeken.every(({ v, r }) => hoogte(x + v * s + r * c, z - v * c + r * s) !== null);
}

/** Zo ver steekt de bumper al over de rand als de auto valt. */
const OVER_M = 0.25;

/** Hangt de bumper boven het water? `kant` is 1 als hij vooruit rijdt en -1 achteruit. Een paal of hek houdt hem tegen. */
export function bovenWater({ x, z, hoek }: Ligging, kant: number, soort: Autosoort, { water, botst }: Autogrond): boolean {
  const [s, c] = [Math.sin(hoek), Math.cos(hoek)];
  const { lang, breed } = MATEN[soort];
  const v = kant * (lang / 2 + OVER_M);
  const nat = [-0.6, 0, 0.6].filter((deel) => {
    const r = (deel * breed) / 2;
    return water?.(x + v * s + r * c, z - v * c + r * s);
  });
  return nat.length > 1 && !botst(x + v * s, z - v * c, breed / 2 - 0.2);
}
