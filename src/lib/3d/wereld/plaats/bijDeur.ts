import type { Plaats, Vloer } from '../typen';

/** Zo dicht bij een buitendeur is alles ertussen weg, en vanaf hier staat het er weer. Iets verder dan de camera achter je hangt. */
const [VOL_M, NIETS_M] = [5.2, 7.5];
const HOOGTE_M = 1.5;
/** Zo heten de vloeren in en voor de buitendeuren van een station. */
const BUITENDEUR = /^(draaideur:|deur-)/;

/** Hoe dicht je bij een buitendeur bent, van 0 tot 1. Daar houdt de camera afstand en kijkt hij door de gevel heen. */
export function maakBijDeur(vloeren: readonly Vloer[]) {
  const deuren = vloeren.filter(({ id }) => BUITENDEUR.test(id)).map(({ vlak, hoogte }) => {
    const [x, z] = [0, 1].map((as) => vlak.reduce((som, punt) => som + punt[as]!, 0) / vlak.length) as [number, number];
    return { x, z, y: hoogte(x, z) };
  });
  return ({ x, y, z }: Plaats): number => {
    let dichtst = Infinity;
    for (const deur of deuren) if (Math.abs(deur.y - y) < HOOGTE_M) dichtst = Math.min(dichtst, Math.hypot(deur.x - x, deur.z - z));
    return Math.min(1, Math.max(0, (NIETS_M - dichtst) / (NIETS_M - VOL_M)));
  };
}
