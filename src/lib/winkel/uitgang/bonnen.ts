import type { Bon } from '../kassa';

/** In de gleuf van een kassa, in de hand, of al gescand en weggestopt. */
type Waar = { kassa: string } | 'hand' | 'weg';

/** Van iedereen het laatste bonnetje en waar dat nu is. `bijOpbergen` loopt als iemand het in de tas stopt. */
export function maakBonnen(bijOpbergen?: (wie: string) => void) {
  const mijn = new Map<string, { bon: Bon; waar: Waar }>();
  const gleuf = (wie: string): string | null => {
    const waar = mijn.get(wie)?.waar;
    return typeof waar === 'object' ? waar.kassa : null;
  };
  const inHand = (wie: string) => mijn.get(wie)?.waar === 'hand';
  function bergOp(wie: string) {
    if (!inHand(wie)) return;
    mijn.get(wie)!.waar = 'weg';
    bijOpbergen?.(wie);
  }
  return {
    van: (wie: string): Bon | null => mijn.get(wie)?.bon ?? null,
    /** Bij welke kassa iemands bonnetje nog hangt. */
    gleuf, inHand, bergOp,
    /** Wat er uit de gleuf van deze kassa hangt. */
    hangt: (kassa: string): Bon | null => [...mijn].find(([wie]) => gleuf(wie) === kassa)?.[1].bon ?? null,
    /** Rolt uit de kassa. Een ouder bonnetje in je hand gaat eerst je tas in. */
    druk(wie: string, bon: Bon, kassa: string) {
      bergOp(wie);
      mijn.set(wie, { bon, waar: { kassa } });
    },
    /** Aan de toonbank geeft iemand het je. Heb je het nergens voor nodig, dan hoef je er niets mee. */
    geef(wie: string, bon: Bon, nodig: boolean) {
      bergOp(wie);
      mijn.set(wie, { bon, waar: nodig ? 'hand' : 'weg' });
    },
    pak(wie: string): boolean {
      if (gleuf(wie) === null) return false;
      mijn.get(wie)!.waar = 'hand';
      return true;
    },
    vergeet(wie: string) {
      bergOp(wie);
      mijn.delete(wie);
    },
  };
}

export type Bonnen = ReturnType<typeof maakBonnen>;
