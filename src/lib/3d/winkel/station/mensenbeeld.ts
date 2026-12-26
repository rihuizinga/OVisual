import { kiesOnderdelen, onderdeel } from '../../personage/onderdelen';
import { maakPersonages } from '../../personage/personages';
import { willekeurigUiterlijk } from '../../personage/willekeurig';
import type { Plaats } from '../../wereld/typen';
import type { Winkelmens } from '../mensen/winkelmensen';
import type { Werk } from '../werk';

const VER_WEG = { x: 0, y: -500, z: 0, hoek: 0, gebaar: 'staan', snelheid: 0 } as const;

/** Tekent personeel en klanten van alle winkels samen. `wie` geeft op elke plek in de lijst wie er nu te zien is. */
export function* maakMensenbeeld(aantal: number, toeval: () => number) {
  const uiterlijken = Array.from({ length: aantal }, () => willekeurigUiterlijk(toeval));
  // Kleren en haar worden bewaard. Zo zijn ze er al als we iedereen aankleden.
  for (const naam of new Set(uiterlijken.flatMap(kiesOnderdelen))) {
    yield;
    onderdeel(naam);
  }
  yield;
  const figuren = maakPersonages(uiterlijken);
  const erWas = uiterlijken.map(() => true);
  yield;
  return {
    groep: figuren.groep,
    ververs(sec: number, oog: Plaats, wie: (nummer: number) => Winkelmens | null) {
      let iemand = false;
      erWas.forEach((was, i) => {
        const mens = wie(i);
        iemand ||= mens !== null;
        if (mens || was) figuren.zet(i, mens?.houding ?? VER_WEG, sec);
        erWas[i] = mens !== null;
      });
      figuren.groep.visible = iemand;
      if (iemand) figuren.klaar(oog);
    },
    opruimen: figuren.opruimen,
  };
}

export type Mensenbeeld = ReturnType<typeof maakMensenbeeld> extends Werk<infer T> ? T : never;
