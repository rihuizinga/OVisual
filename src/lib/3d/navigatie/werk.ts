/** Werk in kleine hapjes: na elke `yield` mag het even stilliggen tot het volgende beeld. */
export type Werk<T> = Generator<undefined, T, undefined>;

/** Doet al het werk in één keer. */
export function voltooi<T>(werk: Werk<T>): T {
  let stap = werk.next();
  while (!stap.done) stap = werk.next();
  return stap.value;
}

interface Klus<T> {
  begin: () => Werk<T>;
  klaar: (uitkomst: T) => void;
  mislukt: (fout: unknown) => void;
}

/** Wachtrij van klussen, één tegelijk. `versie` verandert als de wereld verandert: dan begint een lopende klus opnieuw. */
export function maakWerkrij<T>(versie: () => number) {
  const rij: Klus<T>[] = [];
  let lopend: { werk: Werk<T>; versie: number } | null = null;

  return {
    vraag: (begin: () => Werk<T>): Promise<T> =>
      new Promise((klaar, mislukt) => rij.push({ begin, klaar, mislukt })),
    /** Werkt hoogstens ongeveer `ms` milliseconden door. */
    werk(ms: number): void {
      const tot = performance.now() + ms;
      while (rij.length > 0 && performance.now() < tot) {
        const klus = rij[0]!;
        if (lopend?.versie !== versie()) lopend = { werk: klus.begin(), versie: versie() };
        try {
          const stap = lopend.werk.next();
          if (!stap.done) continue;
          klus.klaar(stap.value);
        } catch (fout) {
          klus.mislukt(fout);
        }
        rij.shift();
        lopend = null;
      }
    },
  };
}
