import type { Plaats } from '../../wereld/typen';
import type { Looppunt } from '../looppunten';
import type { Etappe, Kosten, maakVloergraaf, Overgang, Rolwens } from '../vloergraaf';
import type { Werk } from '../werk';
import type { Zoekwijze } from '../zoektocht';

/**
 * De eerste overgang waar de laatste zoektocht vanaf dit begin niet kwam. De grove kaart weet niet waar het onderweg te smal is
 * voor een rolstoel; slaan we deze overgang over, dan kiest ze een andere kant.
 */
export const gestrand = (etappes: readonly Etappe[], begin: Looppunt, wijze: Zoekwijze): Plaats | undefined =>
  etappes.map(({ uit }): Plaats | Overgang => uit).find((uit) => {
    const stand = 'op' in uit ? uit.op[wijze] : begin[wijze];
    return !stand?.klaar || stand.beurt !== begin[wijze]!.beurt;
  });

/** Een rolstoel op een krappe plek mag daar altijd weg, ook over een rand. Is er dan wel een weg vanaf een vloer ernaast? */
export function* kanVanRand(
  zoekVloeren: ReturnType<typeof maakVloergraaf>['zoekVloeren'], kan: Rolwens['kan'], rondom: readonly { punt: Looppunt }[],
  begin: Looppunt, eind: Looppunt, kosten: Kosten,
): Werk<boolean> {
  const ernaast = new Map(rondom.map(({ punt }) => [punt.deel, punt]));
  ernaast.delete(begin.deel);
  for (const punt of ernaast.values()) if (yield* zoekVloeren(punt, eind, kosten, { kan, smal: new Set() })) return true;
  return false;
}
