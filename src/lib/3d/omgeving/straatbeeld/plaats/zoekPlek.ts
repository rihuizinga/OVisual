import type { Punt } from '../../../spoor/spoorpad';

/** Waar een paal mag staan: op stoephoogte, en dus niet op de rijbaan, op het fietspad, in het water of in een huis. */
export type Magstaan = (plek: Punt) => boolean;

/** Zo ver blijft een paal van de rand van de stoep; dichterbij hangt hij half boven de rijbaan. */
const RAND_M = 0.2;
/** Verder schuiven we niet: dan klopt de plek niet meer met de bron. */
const TOT_M = 4;
const [STAP_M, KANTEN] = [0.25, 24];
/** Zo dicht op een boom of bank past geen paal. */
const RUIM_M = 0.5;

const op = ([x, z]: Punt, hoek: number, ver: number): Punt => [x + Math.sin(hoek) * ver, z - Math.cos(hoek) * ver];

/** De plek zelf als die goed is, en anders de dichtstbijzijnde goede plek. `null` als die er niet is. */
export function zoekPlek(begin: Punt, mag: Magstaan, bezet: readonly Punt[] = []): Punt | null {
  const dichtbij = bezet.filter(([x, z]) => Math.hypot(x - begin[0], z - begin[1]) < TOT_M + RUIM_M);
  const goed = (plek: Punt) => mag(plek)
    && dichtbij.every(([x, z]) => Math.hypot(x - plek[0], z - plek[1]) >= RUIM_M)
    && [0, 1, 2, 3, 4, 5, 6, 7].every((i) => mag(op(plek, (i * Math.PI) / 4, RAND_M)));
  if (goed(begin)) return begin;
  for (let ver = STAP_M; ver <= TOT_M; ver += STAP_M) {
    for (let i = 0; i < KANTEN; i++) {
      const plek = op(begin, (i * 2 * Math.PI) / KANTEN, ver);
      if (goed(plek)) return plek;
    }
  }
  return null;
}
