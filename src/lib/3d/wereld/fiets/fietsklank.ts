import type { Fietsbeeld } from '../../fiets';
import type { maakStraatklank, Rijdendefiets } from '../klank/straat';

export type Fietsklanken = Pick<ReturnType<typeof maakStraatklank>, 'fiets' | 'volgFiets'>;

interface Fietsers {
  /** De fiets onder jou; `null` als je niet rijdt. */
  mijn: () => Fietsbeeld | null;
  /** Zoveel anderen kunnen er tegelijk rijden. */
  aantal: number;
  ander: (nummer: number) => Fietsbeeld | null;
  hoorbaar: () => boolean;
}

const alsKlank = (beeld: Fietsbeeld | null): Rijdendefiets | null => beeld && {
  plek: { x: beeld.x, y: beeld.y, z: beeld.z }, snelheid: Math.abs(beeld.snelheid), trapt: beeld.trapt, remt: beeld.remt,
};

/** Trappen, uitrollen en remmen, van jou en van de anderen op straat. Geeft terug hoe je ermee stopt. */
export function laatFietsenHoren({ volgFiets }: Fietsklanken, { mijn, aantal, ander, hoorbaar }: Fietsers): () => void {
  const stil = [
    volgFiets('mijn', () => (hoorbaar() ? alsKlank(mijn()) : null)),
    ...Array.from({ length: aantal }, (_, i) => volgFiets(`fietser ${i}`, () => (hoorbaar() ? alsKlank(ander(i)) : null), { ander: true })),
  ];
  return () => stil.forEach((stop) => stop());
}
