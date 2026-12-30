import type { Leesbord } from '../../omgeving/bijzonder/markt/infoborden/lezen';
import type { Speler } from '../speler';
import type { Bedienbaar, Plaats } from '../typen';
import { plat } from './kiesDing';

/** Loop je zo ver door, dan ben je klaar met lezen. */
const WEG_M = 0.35;

/** Een bord lezen: de camera gaat ernaartoe, en weer terug als je klaar bent of wegloopt. */
export function maakBordlezer(speler: Pick<Speler, 'stand' | 'bezig'>) {
  let nu: { bord: Leesbord; begin: Plaats } | null = null;
  function bord(): Leesbord | null {
    if (nu && (speler.bezig() !== 'lopen' || plat(speler.stand(), nu.begin) > WEG_M)) nu = null;
    return nu && nu.bord;
  }
  return {
    lees: (nieuw: Leesbord) => void (nu = { bord: nieuw, begin: speler.stand() }),
    /** Waar de camera hangt zolang je leest, anders null. */
    camera: () => bord()?.beeld ?? null,
    /** Wat er op het bord staat, voor wie het laat voorlezen. */
    tekst: () => bord()?.tekst ?? null,
    /** Zolang je leest kun je alleen stoppen met lezen; anders null. */
    dingen(): Bedienbaar[] | null {
      const open = bord();
      return open && [{
        id: 'bord-dicht', naam: `Bord over ${open.naam}`, altijd: true, bereik: 3, plek: () => open.knop,
        handelingen: () => [{ id: 'bord-dicht', naam: 'Klaar met lezen', doe: () => void (nu = null) }],
      }];
    },
  };
}
