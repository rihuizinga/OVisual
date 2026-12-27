import type { Coordinaat } from '@/services/ov/types';
import type { Kraamplek } from '../../../../personage/beweging/markt/kraamwerk';
import { naarMidden } from '../neerzetten';
import { NOORDKANT } from '../terras/maten';
import { isMarkt, KRAAM, KRAMEN, SOORTEN, type Soort } from './maten';

/** Binnen deze afstand staan er verkopers; verder weg zie je ze tussen de waren toch niet. */
const ZIET_M = 26;
/** Een andere kraam moet zoveel dichterbij zijn voordat de verkoper daar staat. Zo wisselt het niet heen en weer. */
const SPELING_M = 1;
/** Zover achter een verkoper zit het achterdoek; daarachter zie je alleen het zeil. */
const ACHTER_M = 0.5;
/** Zo ver staat een verkoper achter het midden van de kraam; dan raakt een arm de tafel niet, ook niet als die opzij loopt. */
const TERUG_M = 0.28;
/** Van de verkoper tot waar de klant tegen de kraam komt, iets voor de tafel langs. */
export const TAFELRAND_M = TERUG_M + 1.03;
/** Een hand blijft net boven wat er op tafel ligt. */
const WAREN_HOOG = KRAAM.tafel + 0.36;
/** Kijk je van zo dichtbij mee, dan ben je klant. */
const KLANT_M = 5.5;

export interface Verkoopplek extends Kraamplek {
  soort: Soort;
  /** Vast nummer van de kraam. */
  nummer: number;
}

/** De plekken achter alle kramen, in meters rond dit middelpunt. */
export function verkoopplekken(midden: Coordinaat): Verkoopplek[] {
  const punt = naarMidden(NOORDKANT, midden);
  return KRAMEN.map(({ x, z, graden, soort }, nummer) => {
    const voor = graden ? -1 : 1;
    const [px, pz] = punt(x, z - voor * TERUG_M);
    const [vx, vz] = punt(x, z + voor);
    const hoek = Math.atan2(vx - px, pz - vz);
    return { x: px, y: 0, z: pz, hoek, opzij: KRAAM.breed / 2 - 0.8, waren: WAREN_HOOG, soort, nummer };
  });
}

export const ver = (plek: { x: number; z: number }, ik: { x: number; z: number }) => Math.hypot(plek.x - ik.x, plek.z - ik.z);

/** Hoeveel meter je voor deze verkoper staat, en hoeveel meter ernaast. */
function vanuit({ x, z, hoek }: Verkoopplek, ik: { x: number; z: number }) {
  const [vx, vz, dx, dz] = [Math.sin(hoek), -Math.cos(hoek), ik.x - x, ik.z - z];
  return { vx, vz, voor: dx * vx + dz * vz, naast: dz * vx - dx * vz };
}

/** De dichtstbijzijnde kraam van deze soort die je van voren ziet, of niets. Wie er al staat, blijft liever staan. */
export function kiesPlek(plekken: readonly Verkoopplek[], soort: Soort, ik: { x: number; z: number }, nu: Verkoopplek | null) {
  const afstand = (plek: Verkoopplek) => ver(plek, ik) - (plek === nu ? SPELING_M : 0);
  const kan = plekken.filter((plek) => plek.soort === soort && ver(plek, ik) < ZIET_M && vanuit(plek, ik).voor > -ACHTER_M);
  return kan.reduce<Verkoopplek | null>((a, b) => (a && afstand(a) <= afstand(b) ? a : b), null);
}

/** Staat er iemand voor deze kraam, dan is dat een klant: op ooghoogte, recht tegenover de tafel. */
export function klantBij(plek: Verkoopplek, ik: { x: number; z: number }) {
  const { vx, vz, voor, naast } = vanuit(plek, ik);
  if (voor < 1 || voor > KLANT_M || Math.abs(naast) > KRAAM.breed / 2) return null;
  return { x: plek.x + vx * 1.6 - vz * naast, y: 1.6, z: plek.z + vz * 1.6 + vx * naast };
}

/**
 * Waar nu een verkoper hoort te staan: hooguit vier plekken, één per soort waar, bij de kramen die je van voren ziet.
 * Leeg als er geen markt is. `y` is de straat.
 */
export function verkopersBij(midden: Coordinaat, ik: { x: number; z: number }, nu: number): Verkoopplek[] {
  if (!isMarkt(nu)) return [];
  const plekken = verkoopplekken(midden);
  return SOORTEN.flatMap((soort) => kiesPlek(plekken, soort, ik, null) ?? []);
}
