import type { Punt } from '../../spoor/spoorpad';
import { hoogteVanSpoor } from './hoogte';
import { SPOORRUIMTE_M } from './spoorruimte';
import type { Straatkaart } from './straatvloeren';
import { isTrein, perronniveauVan } from './vloerenVanPlattegrond';

/** Ligt het spoor minder ver boven of onder de straat, dan kun je er op straat niet onderdoor of overheen. */
const LOS_M = 3;

/**
 * De smalle vlakken waar een trein op straathoogte rijdt: daar ligt nooit straat, ook niet als de kaart er een weg tekent.
 * Zo'n weg gaat in het echt onder het spoor door, maar in beeld ligt het spoor er dwars overheen.
 */
export function spoorstroken({ plattegrond, naar }: Pick<Straatkaart, 'plattegrond' | 'naar'>): Punt[][] {
  if (Math.abs(hoogteVanSpoor(perronniveauVan(plattegrond))) > LOS_M) return [];
  // Een strook loopt iets door: dan zit er in een bocht geen kier, en sta je bij een kopspoor niet op het stootblok.
  return plattegrond.sporen.filter(isTrein).flatMap(({ lijn }) => {
    const punten = lijn.map(naar);
    return punten.slice(1).flatMap(([bx, bz], i) => {
      const [ax, az] = punten[i]!;
      const lengte = Math.hypot(bx - ax, bz - az);
      if (lengte < 0.01) return [];
      const [rx, rz] = [(bx - ax) / lengte, (bz - az) / lengte];
      const plek = (langs: number, opzij: number): Punt => [ax + rx * langs - rz * opzij, az + rz * langs + rx * opzij];
      const [van, tot, half] = [-SPOORRUIMTE_M, lengte + SPOORRUIMTE_M, SPOORRUIMTE_M];
      return [[plek(van, -half), plek(tot, -half), plek(tot, half), plek(van, half)]];
    });
  });
}
