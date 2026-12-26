import type { Golf } from '../dsp';
import type { Aanvoer, Klanknaam } from '../voorraad';

export interface Rekenaar extends Aanvoer {
  stop: () => void;
}

/** Rekent klanken op de achtergrond uit, zodat het beeld niet hapert. Null als de browser dat niet kan. */
export function maakRekenaar(): Rekenaar | null {
  if (typeof Worker === 'undefined') return null;
  let werker: Worker | null = null;
  let af: [Klanknaam, Golf][] = [];
  const stop = () => {
    werker?.terminate();
    werker = null;
  };
  try {
    werker = new Worker(new URL('./werker.ts', import.meta.url), { type: 'module' });
  } catch {
    return null;
  }
  werker.onmessage = ({ data }: MessageEvent<[Klanknaam, Golf]>) => void af.push(data);
  // Lukt het niet, dan rekent de voorraad het zelf uit.
  werker.onerror = stop;
  return {
    werkt: () => werker !== null,
    vraag: (naam) => werker?.postMessage(naam),
    klaar() {
      const nieuw = af;
      af = [];
      return nieuw;
    },
    stop,
  };
}
