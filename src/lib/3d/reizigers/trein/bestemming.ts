import { zelfdeSpoor } from '@/lib/spoor';
import type { Haltetrein } from '../../trein/halte/haltetrein';
import type { Vertrektijd } from '../bezetting';
import { groepVan } from '../gang/gezelschap';
import type { Reiziger } from '../typen';

/** Zoveel treinen kijkt iemand vooruit: de meesten zijn er voor een van de eerste. */
const VOORUIT = 3;

const stopt = ({ via = [], bestemming }: Vertrektijd): string[] => [...via, ...(bestemming ? [bestemming] : [])];

/** Een eigen getal per persoon, zonder het toeval van de rest te verschuiven. */
const loot = (wie: number, aantal: number) => ((wie * 2654435761) >>> 8) % aantal;

/**
 * Waar iemand heen gaat: een plaats waar een van de eerste treinen van zijn spoor echt komt. Een groep gaat samen.
 * De bron noemt alleen de grotere stops, dus kleine stations kiezen we niet.
 */
export function maakBestemmingen(vertrekken: () => readonly Vertrektijd[], nu: () => number) {
  const komend = (spoor: string) => vertrekken()
    .filter((een) => zelfdeSpoor(een.spoor, spoor) && Date.parse(een.verwacht) > nu())
    .sort((a, b) => Date.parse(a.verwacht) - Date.parse(b.verwacht));

  /** De treinen van nu af aan waar iemand iets aan heeft, op volgorde. */
  function treinenVan(r: Reiziger): readonly Vertrektijd[] {
    if (r.reisdoel !== 'vertrekt') return [];
    const eerste = groepVan(r)[0]!;
    const er = komend(eerste.spoor);
    const goed = er.filter((een) => eerste.naar !== null && stopt(een).includes(eerste.naar));
    if (goed.length > 0) return goed;
    // Nog geen bestemming, of er gaat vandaag geen trein meer heen.
    const kansen = er.slice(0, VOORUIT);
    const trein = kansen[loot(eerste.wie, kansen.length || 1)];
    const plaatsen = trein ? stopt(trein) : [];
    const naar = plaatsen[loot(eerste.wie >> 3, plaatsen.length || 1)] ?? null;
    eerste.naar = naar;
    return naar === null ? er : er.filter((een) => stopt(een).includes(naar));
  }

  return {
    treinenVan,
    /** Hoeveel minuten iemand nog heeft tot zijn trein; oneindig voor wie niet met de trein gaat. */
    minutenTot(r: Reiziger): number {
      const eerste = treinenVan(r)[0];
      return eerste ? (Date.parse(eerste.verwacht) - nu()) / 60_000 : Infinity;
    },
    /** Brengt deze trein iemand naar zijn bestemming? Weten we niet waar de trein heen gaat, dan wel. */
    past(r: Reiziger, { rit, spoor }: Haltetrein): boolean {
      if (r.reisdoel !== 'vertrekt' || !zelfdeSpoor(r.spoor, spoor)) return false;
      const bekend = vertrekken().some((een) => een.rit === rit);
      return !bekend || treinenVan(r).some((een) => een.rit === rit);
    },
  };
}

export type Bestemmingen = ReturnType<typeof maakBestemmingen>;
