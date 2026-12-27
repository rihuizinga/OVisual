import type { Punt } from '../../spoor/spoorpad';
import type { Stationsplaats } from '../../wereld/plaats/stationsplaats';
import type { Hindernis, Plaats } from '../../wereld/typen';
import { LAADPAAL } from '../model/laadpaal';
import type { Geparkeerd } from '../typen';
import { hindernisVan } from './parkeer';

/** Zoveel auto's per beeld gaan er in de navigatie. */
const TEGELIJK = 12;
/** Vlak bij jou zetten we geen auto neer; anders sta je er ineens in. */
const NIET_OP_JOU_M = 4;

/** De paal en de auto zelf staan in de weg. */
function hindernissenVan(auto: Geparkeerd): Hindernis[] {
  if (!auto.laadt) return [hindernisVan(auto)];
  const { x, z, half, hoog } = LAADPAAL;
  const [s, c] = [Math.sin(auto.hoek), Math.cos(auto.hoek)];
  // Vooruit is (s, -c) en rechts is (c, s).
  const op = (r: number, v: number): Punt => [auto.x + r * c + v * s, auto.z + r * s - v * c];
  const vlak = [[-half, -half], [half, -half], [half, half], [-half, half]].map(([a, b]) => op(x + a!, -z + b!));
  return [hindernisVan(auto), { vlak, van: auto.y, tot: auto.y + hoog }];
}

/** Zet geparkeerde auto's in de navigatie, een paar per beeld, en haalt ze weer weg. */
export function maakVloer({ navigatie }: Pick<Stationsplaats, 'navigatie'>) {
  const staat = new Map<string, () => void>();
  let rij: Geparkeerd[] = [];
  return {
    zet(autos: readonly Geparkeerd[]) {
      const nieuw = new Set(autos.map(({ id }) => id));
      for (const [id, weg] of staat) {
        if (nieuw.has(id)) continue;
        weg();
        staat.delete(id);
      }
      rij = autos.filter(({ id }) => !staat.has(id));
    },
    werk(ik: Plaats) {
      const later: Geparkeerd[] = [];
      for (const auto of rij.splice(0, TEGELIJK)) {
        if (Math.hypot(auto.x - ik.x, auto.z - ik.z) < NIET_OP_JOU_M) later.push(auto);
        else staat.set(auto.id, navigatie.voegToe({ vloeren: [], hindernissen: hindernissenVan(auto) }));
      }
      rij.push(...later);
    },
    /** Hier rijdt hij weg. */
    haalWeg(id: string) {
      staat.get(id)?.();
      staat.delete(id);
      rij = rij.filter((auto) => auto.id !== id);
    },
    /** Je zet hem net zelf neer, en staat er al naast. */
    zetMeteen(auto: Geparkeerd) {
      staat.set(auto.id, navigatie.voegToe({ vloeren: [], hindernissen: hindernissenVan(auto) }));
    },
    opruimen() {
      rij = [];
      for (const weg of staat.values()) weg();
      staat.clear();
    },
  };
}
