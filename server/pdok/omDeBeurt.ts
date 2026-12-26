/** Laat hoogstens `max` taken tegelijk lopen; de rest wacht op zijn beurt. */
export function omDeBeurt(max: number) {
  const wachtrij: (() => void)[] = [];
  let bezig = 0;
  return async <T>(taak: () => Promise<T>): Promise<T> => {
    if (bezig >= max) await new Promise<void>((beurt) => wachtrij.push(beurt));
    else bezig++;
    try {
      return await taak();
    } finally {
      // Wie klaar is geeft zijn plek door; pas zonder wachtenden komt er een plek vrij.
      const volgende = wachtrij.shift();
      if (volgende) volgende();
      else bezig--;
    }
  };
}
