import type { Stationswereld } from '../../station/typen';
import type { Plaats } from '../../wereld/typen';
import { zoekRustig, type Wegennet } from '../mensen/wegzoeker';
import type { Werk } from '../werk';

const BINNEN_DE_DEUR_M = 2.5;
const NAAST_ELKAAR_M = 4;
/** Klanten verschijnen liever niet waar je bij staat. */
const UIT_ZICHT_M = 14;

const ver = (a: Plaats, b: Plaats) => Math.hypot(a.x - b.x, a.z - b.z);

/** Plekken in de hal waar klanten vandaan komen: net binnen een ingang, en boven aan de trappen. */
export function maakAanloop(navigatie: Wegennet, toeval: () => number) {
  const plekken: Plaats[] = [];
  return {
    /** Zoekt de plekken op vanwaar je `deur` kunt bereiken. */
    *zoek(station: Pick<Stationswereld, 'plekken'>, deur: Plaats): Werk<void> {
      const mogelijk = station.plekken
        .filter(({ soort, eind }) => soort === 'ingang' || ((soort === 'trap' || soort === 'roltrap') && eind === 'boven'))
        .map(({ x, y, z, hoek, soort }) => (soort === 'ingang'
          ? navigatie.stap({ x, y, z }, Math.sin(hoek) * BINNEN_DE_DEUR_M, -Math.cos(hoek) * BINNEN_DE_DEUR_M)
          : { x, y, z }));
      for (const [i, plek] of mogelijk.entries()) {
        yield;
        // Trap en roltrap komen naast elkaar boven; één plek is genoeg.
        if (mogelijk.slice(0, i).some((ander) => ver(ander, plek) < NAAST_ELKAAR_M)) continue;
        if (yield* zoekRustig(navigatie, plek, deur)) plekken.push(plek);
      }
    },
    /** Een plek waar de speler niet bij staat, of null als die er niet is. */
    kies(ik: Plaats): Plaats | null {
      const uitZicht = plekken.filter((plek) => ver(plek, ik) > UIT_ZICHT_M);
      return uitZicht[Math.floor(toeval() * uitZicht.length)] ?? null;
    },
  };
}
