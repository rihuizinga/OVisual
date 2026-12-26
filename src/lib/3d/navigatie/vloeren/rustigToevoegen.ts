import type { Navigatie, Vloer } from '../../wereld/typen';

/** Legt veel vloeren neer zonder hapering: roep elk beeld `werk` aan tot die waar geeft. `weg` haalt alles weer weg. */
export function voegRustigToe(navigatie: Navigatie, vloeren: readonly Vloer[]): { werk: (ms: number) => boolean; weg: () => void } {
  const weghalen: (() => void)[] = [];
  let volgende = 0;
  return {
    werk(ms) {
      const tot = performance.now() + ms;
      while (volgende < vloeren.length && performance.now() < tot) weghalen.push(navigatie.voegToe({ vloeren: [vloeren[volgende++]!] }));
      return volgende === vloeren.length;
    },
    weg() {
      volgende = vloeren.length;
      for (const haalWeg of weghalen.splice(0)) haalWeg();
    },
  };
}
