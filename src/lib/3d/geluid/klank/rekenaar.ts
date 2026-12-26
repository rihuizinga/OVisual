import type { Golf } from './dsp';
import { KLANKNAMEN, type Aanvoer, type Klanknaam } from './voorraad';

export interface Rekenaar extends Aanvoer {
  stop: () => void;
}

/** Rekent alle klanken op de achtergrond uit, zodat het beeld niet hapert. Null als de browser dat niet kan. */
export function maakRekenaar(): Rekenaar | null {
  if (typeof Worker === 'undefined') return null;
  let werker: Worker | null = null;
  let af: [Klanknaam, Golf][] = [];
  let over = KLANKNAMEN.length;
  const stop = () => {
    werker?.terminate();
    [werker, over] = [null, 0];
  };
  try {
    werker = new Worker(new URL('./werker.ts', import.meta.url), { type: 'module' });
  } catch {
    return null;
  }
  werker.onmessage = ({ data }: MessageEvent<[Klanknaam, Golf]>) => {
    af.push(data);
    if (--over === 0) stop();
  };
  // Lukt het niet, dan rekent de voorraad het zelf uit.
  werker.onerror = stop;
  return {
    klaar() {
      const nieuw = af;
      af = [];
      return nieuw;
    },
    bezig: () => over > 0,
    stop,
  };
}
