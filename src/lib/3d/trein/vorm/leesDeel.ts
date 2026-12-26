import type { GeladenTrein } from '../bouwTrein';
import { gladdeNeus } from '../kop/neus';
import type { Huidbeelden } from '../lak/huidbeelden';
import { leesZijkant, vindRuiten } from '../plan/lees';
import { maakPlan, omtrekVan } from '../plan/maakPlan';
import { soortVan } from '../plan/soorten';
import { Romp } from '../treinGeometrie';
import { bakgrenzen, frontVan, PIXELS_PER_METER } from '../treinvorm';
import { verdiep, vlakDak } from './huid';

/** Leest de tekening en maakt daar vorm en indeling van. */
export function leesDeel({ beeld, pixels, vorm: omlijnd, rijtuigen }: GeladenTrein['rompen'][number]) {
  const soort = soortVan(beeld);
  const lengte = omlijnd.breedte / PIXELS_PER_METER;
  const vorm = soort.dubbeldek ? omlijnd : vlakDak(omlijnd, soort.cabine, lengte - soort.cabine);
  const grenzen = bakgrenzen(beeld, rijtuigen);
  const zijkant = leesZijkant(vindRuiten(pixels), vorm.breedte, vorm.hoogte, soort);
  const plan = maakPlan({ romp: new Romp(vorm, grenzen), beeld, soort, zijkant });
  const diep = gladdeNeus(verdiep(vorm, plan));
  const romp = new Romp(diep, grenzen);
  return { plan, vorm: diep, romp, omtrek: omtrekVan(romp), front: frontVan(beeld), pixels };
}

/** Een gelezen treindeel, met de beelden van de buitenkant als die al uitgerekend zijn. */
export type Voorwerk = ReturnType<typeof leesDeel> & { huid?: Huidbeelden };
