import type { Punt } from '../../spoor/spoorpad';
import { verzamel, voltooi, type Werk } from '../../navigatie/werk';
import type { Hindernis } from '../../wereld/typen';
import type { Zoeker } from '../straat/kaart/zoekGrond';
import { isBegaanbaar, type Ding } from './plaats';

/**
 * Breedte, diepte en hoogte in meters van wat je tegenhoudt. Bij een boom telt alleen de stam. Een bank is precies
 * zo diep als getekend, anders kun je er niet voor staan om te gaan zitten. Een container is zo breed als zijn stalen plaat:
 * ze staan op een rij, en door de kier ertussen loopt niemand.
 */
const MAAT: Record<Ding['soort'], readonly [breed: number, diep: number, hoog: number]> = {
  boom: [0.4, 0.4, 3], lantaarn: [0.28, 0.28, 5], pleinlantaarn: [0.68, 0.68, 6],
  bank: [1.95, 0.62, 0.95], fietsenrek: [3.5, 1.9, 1.1],
  brugfiets: [0.6, 1.8, 1.1],
  afvalbak: [0.5, 0.5, 1.1], bloembak: [2.2, 0.8, 1.2], paaltje: [0.16, 0.16, 0.95],
  brievenbus: [1, 0.45, 1.45], container: [1.72, 0.92, 1.14],
  betonbank: [4.05, 0.6, 0.46], bolbak: [1.1, 1.1, 0.9], lichtmast: [0.24, 0.24, 9], kadelantaarn: [0.2, 0.2, 5],
  vlag: [0.2, 0.2, 8], vlagRood: [0.2, 0.2, 8],
};
/** Zoveel ruimte moet er ernaast zijn om erlangs te kunnen. */
const LANGS_M = 1;

/** Met aan twee kanten water of muur zou iets de enige weg afsluiten. Dan loop je er liever doorheen. */
function sluitAf({ x, z }: Ding, half: number, zoek: Zoeker): boolean {
  const ver = half + LANGS_M;
  return [0, 1, 2, 3].some((i) => {
    const [dx, dz] = [Math.cos((i * Math.PI) / 4) * ver, Math.sin((i * Math.PI) / 4) * ver];
    return !isBegaanbaar(zoek([x + dx, z + dz])) && !isBegaanbaar(zoek([x - dx, z - dz]));
  });
}

/** Waar je omheen moet lopen. */
export const maakHindernissen = (dingen: readonly Ding[], zoek: Zoeker): Hindernis[] => voltooi(werkHindernissen(dingen, zoek));

/** Hetzelfde, een handvol per keer. */
export function werkHindernissen(dingen: readonly Ding[], zoek: Zoeker): Werk<Hindernis[]> {
  return verzamel(dingen, 50, (ding): Hindernis[] => {
    const [breed, diep, hoog] = MAAT[ding.soort];
    if (sluitAf(ding, Math.max(breed, diep) / 2, zoek)) return [];
    // De voorkant kijkt naar (sin, -cos); de breedte ligt daar dwars op.
    const [c, s] = [Math.cos(ding.hoek), Math.sin(ding.hoek)];
    const vlak = ([[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]] as const).map(([i, j]): Punt =>
      [ding.x + i * breed * c + j * diep * s, ding.z + i * breed * s - j * diep * c]);
    return [{ vlak, van: ding.y, tot: ding.y + hoog }];
  });
}
