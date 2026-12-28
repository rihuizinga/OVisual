import type { Plaats } from '../../wereld/typen';

/** Zo vaak onthouden we waar je liep, en zo ver terug. */
const [OM_DE_M, BEWAAR_M] = [0.4, 6];
/** Een grotere sprong is geen lopen. */
const SPRONG_M = 4;

/** Waar je net liep. Wie achter je aan loopt, neemt dezelfde weg, dus nooit door een muur of een gracht. */
export function maakSpoor() {
  let punten: Plaats[] = [];
  return {
    volg({ x, y, z }: Plaats) {
      const vorige = punten[0];
      const af = vorige ? Math.hypot(vorige.x - x, vorige.z - z) : Infinity;
      if (af > SPRONG_M) punten = [];
      if (af < OM_DE_M) return;
      punten = [{ x, y, z }, ...punten].slice(0, Math.ceil(BEWAAR_M / OM_DE_M));
    },
    /** De plek zoveel meter achter je; null als je zo ver nog niet liep. */
    achter(ik: Plaats, meters: number): Plaats | null {
      let [vorige, over] = [ik, meters];
      for (const punt of punten) {
        const stuk = Math.hypot(punt.x - vorige.x, punt.z - vorige.z);
        if (stuk >= over) {
          const deel = over / stuk;
          return { x: vorige.x + (punt.x - vorige.x) * deel, y: punt.y, z: vorige.z + (punt.z - vorige.z) * deel };
        }
        [vorige, over] = [punt, over - stuk];
      }
      return null;
    },
  };
}
