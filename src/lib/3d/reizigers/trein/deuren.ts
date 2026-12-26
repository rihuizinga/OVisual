import type { RustigeNavigatie } from '../../navigatie';
import type { Haltetrein } from '../../trein/halte/haltetrein';
import { PERRON_HOOGTE, WAND } from '../../trein/loopvlakken';
import type { TreinPlek } from '../../trein/vorm/spoorbocht';
import type { Plaats, Stand } from '../../wereld/typen';

/** Een deur waar reizigers door gaan, in treinmaten. */
export interface Deur {
  id: string;
  langs: number;
  /** Hoogte van de vloer achter de deur, boven het spoor. */
  vloer: number;
}

/** Vanaf hier kun je er met zijn allen door. */
const OPEN = 0.95;
/** Afstand tot het midden van de trein: op het balkon, en op het perron recht voor de deur. */
const [BINNEN_M, BUITEN_M] = [0.5, WAND + 0.9];
/** Staan op het balkon: langs de trein, en opzij naar de deur toe. */
const BALKON = [[-0.36, 0.6], [0.36, 0.6], [-0.36, -0.1], [0.36, -0.1]] as const;
/** Wie instapt, wacht naast de deur: het midden blijft vrij voor wie eruit komt. */
const NAAST = [
  [1.25, 2.45], [-1.25, 2.45], [1.5, 3.2], [-1.5, 3.2], [2.05, 2.5], [-2.05, 2.5], [2.35, 3.25], [-2.35, 3.25], [2.9, 2.6], [-2.9, 2.6],
] as const;
/** Een paar passen van de deur, om op de anderen te wachten. */
const UITLOOP = [[2.6, 4], [-2.6, 4], [3.4, 3.4], [-3.4, 3.4]] as const;

export const BALKONPLEKKEN = BALKON.length;

/** De deuren voor reizigers; die van de conducteur niet. */
export function leesDeuren({ trein }: Haltetrein): Deur[] {
  return trein.deurstaten().filter(({ groep }) => groep === 'gewoon').map(({ id, plaats }) => {
    const { langs, hoogte } = trein.naarTrein(plaats);
    return { id, langs, vloer: hoogte };
  });
}

/** Welke deuren nu echt open staan, en niet aan het sluiten zijn. */
export const openDeuren = ({ trein }: Haltetrein): Set<string> =>
  new Set(trein.deurstaten().filter(({ stand, beweging }) => stand >= OPEN && beweging !== 'sluit').map(({ id }) => id));

/** Plekken rond een deur. `kant` is de kant van het perron. */
export function rondDeur({ trein }: Haltetrein, { langs, vloer }: Deur) {
  const kant = trein.kant ?? 1;
  // In de trein kijkt hoek 0 naar links en een halve draai naar rechts.
  const [erin, eruit] = kant === 1 ? [0, Math.PI] : [Math.PI, 0];
  const plek = (verder: number, opzij: number, hoogte: number, hoek: number): Stand =>
    ({ ...trein.naarWereld({ langs: langs + verder, opzij: kant * opzij, hoogte }), hoek: trein.hoekInWereld(langs + verder, hoek) });
  const buiten = plek(0, BUITEN_M, PERRON_HOOGTE, erin);

  /** De eerste plek die echt op het perron ligt, zonder paal of trap ertussen. */
  function opPerron(kansen: readonly (readonly [number, number])[], navigatie: RustigeNavigatie, vrij: (plek: Plaats) => boolean) {
    for (const [verder, opzij] of kansen) {
      const wens = plek(verder, opzij, PERRON_HOOGTE, erin);
      const echt = navigatie.stap(buiten, wens.x - buiten.x, wens.z - buiten.z);
      const lukt = Math.hypot(echt.x - wens.x, echt.z - wens.z) < 0.15 && navigatie.vloerBij(echt)?.soort === 'perron';
      if (lukt && vrij(echt)) return { ...echt, hoek: wens.hoek };
    }
    return null;
  }

  return {
    buiten,
    binnen: plek(0, BINNEN_M, vloer, eruit),
    balkon(nummer: number): Stand {
      const [verder, opzij] = BALKON[nummer % BALKONPLEKKEN]!;
      return plek(verder, opzij, vloer, eruit);
    },
    ernaast: (navigatie: RustigeNavigatie, vrij: (plek: Plaats) => boolean) => opPerron(NAAST, navigatie, vrij),
    uitloop: (navigatie: RustigeNavigatie, vrij: (plek: Plaats) => boolean) => opPerron(UITLOOP, navigatie, vrij),
  };
}

/** Hoe ver iemand uit het midden van de trein is, naar de kant van het perron toe. */
export const naarBuiten = ({ trein }: Haltetrein, { opzij }: TreinPlek) => opzij * (trein.kant ?? 1);
