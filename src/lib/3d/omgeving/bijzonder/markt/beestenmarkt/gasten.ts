import type { Coordinaat } from '@/services/ov/types';
import type { Punt } from '../../../../spoor/spoorpad';
import type { Zitplek } from '../../../../wereld/typen';
import { naarMidden } from '../neerzetten';
import { seizoenOp } from '../terras/seizoen';
import { STOELEN, tafelsVan, type Tafel } from '../terras/tafels';
import { BEESTENMARKT, HOEK, ZAKEN } from './plein';

/** Een tafel neemt zoveel ruimte in vanaf het midden; de stoelen schuif je opzij. */
const TAFEL_HALF_M = 0.4;
/** Achter je stoel sta je zo ver van het midden, en zo ver blijf je van een andere tafel. */
const [ACHTER_M, VRIJ_M] = [1.2, 0.85];

const alleTafels = (nu: number): Tafel[] =>
  BEESTENMARKT.rijen.flatMap((rij) => rij.terrassen.flatMap((_, nr) => tafelsVan(rij, nr, seizoenOp(nu))));

/** Elke stoel waar je achterlangs bij kunt, in meters rond dit middelpunt. */
export function terrasstoelen(midden: Coordinaat, nu = Date.now()): Zitplek[] {
  const [punt, tafels] = [naarMidden(HOEK, midden), alleTafels(nu)];
  return tafels.flatMap((tafel, nr) => STOELEN.flatMap(([graden, ver], kant): Zitplek[] => {
    const hoek = tafel.draai + (graden * Math.PI) / 180;
    const op = (r: number): Punt => [tafel.x + Math.sin(hoek) * r, tafel.z + Math.cos(hoek) * r];
    const [ax, az] = op(ACHTER_M);
    if (tafels.some((ander) => ander !== tafel && Math.hypot(ander.x - ax, ander.z - az) < VRIJ_M)) return [];
    const [[x, z], [cx, cz], [ux, uz]] = [punt(...op(ver)), punt(tafel.x, tafel.z), punt(ax, az)];
    return [{ id: `beestenmarkt-${nr}-${kant}`, x, y: 0, z, hoek: Math.atan2(cx - x, z - cz), uit: { x: ux, y: 0, z: uz } }];
  }));
}

/** Tafels en naamborden waar je omheen loopt, in de meters van het plein. */
export const terrasvakken = (nu: number) => [
  ...alleTafels(nu).map(({ x, z }) => ({ x, z, half: [TAFEL_HALF_M, TAFEL_HALF_M] as const, hoog: 0.8 })),
  ...ZAKEN.map(({ x, z, draai }) => ({ x, z, half: draai ? [0.08, 0.85] as const : [0.85, 0.08] as const, hoog: 1.6 })),
];
