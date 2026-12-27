import type { Stuk } from './rijnet';

/** Komen de middens van twee auto's dichter bij elkaar dan dit, dan passen ze niet langs elkaar. */
const BREED_M = 2.5;
const GEDULD_S = 5;

function kruisen(a: Stuk, b: Stuk): boolean {
  const [[vanA, naarA], [vanB, naarB]] = [a.id.split('-'), b.id.split('-')];
  // Uit dezelfde straat, of in bochten na elkaar, rijd je achter elkaar aan.
  if (vanA === vanB || naarA === vanB || naarB === vanA) return false;
  return a.punten.some(([ax, az]) => b.punten.some(([bx, bz]) => Math.hypot(ax - bx, az - bz) < BREED_M));
}

/** Op een kruising mag je pas als je er niemand raakt: wie het eerst komt, gaat eerst. */
export function maakVoorrang() {
  const bezet = new Map<string, Map<string, Stuk>>();
  const bekend = new Map<string, boolean>();
  const raakt = (a: Stuk, b: Stuk) => {
    const sleutel = a.id < b.id ? `${a.id}|${b.id}` : `${b.id}|${a.id}`;
    const oud = bekend.get(sleutel) ?? kruisen(a, b);
    bekend.set(sleutel, oud);
    return oud;
  };
  /** Wie op zijn beurt wacht, en hoe lang al. */
  const wachters = new Map<string, { bochten: readonly Stuk[]; stil: number }>();
  const raken = (a: Iterable<Stuk>, b: readonly Stuk[]) => [...a].some((een) => b.some((ander) => raakt(een, ander)));
  return {
    /** Vraagt alle bochten van een kruising tegelijk, en houdt ze vast tot `geefVrij`. `stil` is hoe lang hij al stilstaat. */
    vraag(auto: string, bochten: readonly Stuk[], stil: number): boolean {
      const mijn = bezet.get(auto) ?? new Map<string, Stuk>();
      const nieuw = bochten.filter(({ id }) => !mijn.has(id));
      if (nieuw.length === 0) return true;
      const vol = [...bezet].some(([ander, zijn]) => ander !== auto && raken(zijn.values(), nieuw));
      // Wie al lang wacht, gaat voor; anders komt hij er in een drukke straat nooit tussen.
      const beurt = [...wachters].some(([ander, een]) =>
        ander !== auto && een.stil > GEDULD_S && een.stil > stil && raken(een.bochten, nieuw));
      if (vol || beurt) {
        wachters.set(auto, { bochten: nieuw, stil });
        return false;
      }
      wachters.delete(auto);
      for (const bocht of nieuw) mijn.set(bocht.id, bocht);
      bezet.set(auto, mijn);
      return true;
    },
    heeft: (auto: string, bocht: string) => bezet.get(auto)?.has(bocht) ?? false,
    geefVrij: (auto: string, bocht: string) => void bezet.get(auto)?.delete(bocht),
    vergeet(auto: string) {
      bezet.delete(auto);
      wachters.delete(auto);
    },
  };
}
export type Voorrang = ReturnType<typeof maakVoorrang>;
