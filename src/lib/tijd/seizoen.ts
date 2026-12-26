import { nederlandseTijd } from '../nederlandseTijd';

/** Wat er bij de tijd van het jaar hoort, naar de datum in Nederland. */
export interface Seizoen {
  /** Kerstlichtjes: 1 december tot en met 6 januari. */
  kerst: boolean;
  /** Sneeuwvlokken en vallende sneeuw als versiering: 1 december tot en met februari. Zegt niets over het echte weer. */
  winter: boolean;
}

export function seizoen(moment: Date): Seizoen {
  const dag = nederlandseTijd(moment).datum.slice(5);
  return { kerst: dag >= '12-01' || dag <= '01-06', winter: dag >= '12-01' || dag < '03-01' };
}
