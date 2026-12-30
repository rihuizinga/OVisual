import { isZuinig } from '../../licht/zuinig';

let rij: Promise<void> = Promise.resolve();

export interface Beurt {
  /** Pas hierna mag je beginnen. */
  begin: Promise<void>;
  /** De volgende mag. Vaker roepen kan geen kwaad. */
  klaar: () => void;
}

/**
 * Een straat voorbereiden kost even zo'n zeventig megabyte. Op een telefoon gaat dat om de beurt: eerst de straat waar je staat, dan
 * die verderop. Een computer doet ze tegelijk.
 */
export function vraagBeurt(): Beurt {
  if (!isZuinig()) return { begin: Promise.resolve(), klaar: () => {} };
  let klaar = () => {};
  const begin = rij;
  rij = Promise.all([begin, new Promise<void>((los) => (klaar = los))]).then(() => {});
  return { begin, klaar };
}
