import type { Meubel } from '../../station/basis/inrichting';
import { MEUBELS } from '../../station/onderdelen/meubels';
import { ZITHOOGTE_M, type Plaats, type Zitplek } from '../../wereld/typen';
import type { Ding } from './plaats';
import { BUURTMODELLEN } from './stationsbuurt/modellen';

/** Verder dan dit hoeft niemand een bank te kennen: je gaat zitten waar je bij staat. */
const BIJ_M = 8;

const ZITJES: Partial<Record<Ding['soort'], Meubel['zitjes']>> = {
  bank: MEUBELS.houtenBank.zitjes, betonbank: BUURTMODELLEN.betonbank.zitjes,
};

/** Drie plaatsen per bank, op de getekende zitting. De bank kijkt naar (sin, -cos) en de breedte ligt daar dwars op. */
export function maakZitplekken(dingen: readonly Ding[]): Zitplek[] {
  return dingen.filter(({ soort }) => ZITJES[soort]).flatMap(({ soort, x, y, z, hoek }, nummer) =>
    (ZITJES[soort] ?? []).map((zitje, i): Zitplek => {
      const [voorX, voorZ] = [Math.sin(hoek), -Math.cos(hoek)];
      return {
        id: `straat-${Math.round(x)}-${Math.round(z)}-${nummer}-${i}`,
        x: x + voorZ * zitje.x + voorX * zitje.z, y: y + zitje.y - ZITHOOGTE_M, z: z - voorX * zitje.x + voorZ * zitje.z, hoek,
      };
    }));
}

export const zitplekkenBij = (plekken: readonly Zitplek[], ik: Plaats): Zitplek[] =>
  plekken.filter(({ x, z }) => Math.abs(x - ik.x) < BIJ_M && Math.abs(z - ik.z) < BIJ_M);
