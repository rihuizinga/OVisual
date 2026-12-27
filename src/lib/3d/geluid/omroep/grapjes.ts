import { kenmerk } from '../stem/pak';
import type { Toegift } from './omroeper';
import type { maakOmroepstem } from './omroepstem';
import type { Omroep, Omroepplek } from './stationsomroep';

/** Een grapje na een omroep. Tussen opzet en clou is het even stil. */
export interface Grapje {
  opzet: string;
  clou?: string;
}

/** Wat er nu te lachen valt bij deze omroep; leeg als er niets past. */
export type Grapbron = (omroep: Omroep) => readonly Grapje[];

/** Hooguit één op de zoveel omroepen krijgt een grapje. */
const EEN_OP: Record<Omroepplek, number> = { trein: 3, station: 8 };

export const graptekst = ({ opzet, clou }: Grapje) => (clou ? `${opzet} ${clou}` : opzet);

/** Elk grapje is een eigen klein bestand, dat pas komt als het aan de beurt is. */
export const grapbestand = (grapje: Grapje) => `grap-${kenmerk(graptekst(grapje))}`;

/** Kiest af en toe een grapje, en nooit twee keer hetzelfde zolang je in de wereld bent. */
export function maakGrapkeuze(toeval: () => number = Math.random) {
  const geheel = (tot: number) => Math.floor(toeval() * tot);
  const gezegd = new Set<string>();
  const nog: Record<Omroepplek, number> = { trein: geheel(EEN_OP.trein), station: geheel(EEN_OP.station) };
  let bron: Grapbron = () => [];
  return {
    zetBron: (nieuw: Grapbron) => void (bron = nieuw),
    /** Vraag dit één keer per omroep. */
    kies(omroep: Omroep): Grapje | null {
      if (nog[omroep.plek] > 0) {
        nog[omroep.plek]--;
        return null;
      }
      const kan = omroep.grap ? bron(omroep).filter((grapje) => !gezegd.has(graptekst(grapje))) : [];
      return kan[geheel(kan.length)] ?? null;
    },
    /** Dit grapje begint nu echt. Niet te regelmatig, anders weet je wanneer er een komt. */
    begint(grapje: Grapje, plek: Omroepplek) {
      gezegd.add(graptekst(grapje));
      nog[plek] = EEN_OP[plek] - 1 + geheel(2);
    },
  };
}

type Grapstem = Pick<ReturnType<typeof maakOmroepstem>, 'grapje'>;

/** Geeft een omroep af en toe een grapje mee. Staat het geluid uit, dan lees je het alleen en halen we niets op. */
export function maakToegift({ kies, begint }: ReturnType<typeof maakGrapkeuze>, stem: Grapstem, hoorbaar: (plek: Omroepplek) => boolean) {
  return (omroep: Omroep): Toegift | null => {
    const grapje = kies(omroep);
    if (!grapje) return null;
    const { laad, kan, zeg } = stem.grapje(grapje);
    if (hoorbaar(omroep.plek)) laad();
    return { tekst: graptekst(grapje), zeg, kan: () => !hoorbaar(omroep.plek) || kan(), begint: () => begint(grapje, omroep.plek) };
  };
}
