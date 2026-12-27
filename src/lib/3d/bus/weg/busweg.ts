import { dichtstOpLijn, maakPadzoeker, type PadPlek, type Punt } from '../../spoor/spoorpad';
import type { Rijstand } from '../binnen/ligging';

/** De weg van één bus, met de afstand langs de weg als maat. Die hoort bij de vooras, en bij een tram bij de neus. */
export interface Busweg {
  punten: readonly Punt[];
  lengte: number;
  /** Afstanden waar hij met de neus op een halte staat, in volgorde. */
  stops: readonly number[];
  /** Hoogte van het wegdek. */
  y: number;
  plekOp: (langs: number) => PadPlek;
}

export function maakBusweg(punten: readonly Punt[], neuzen: readonly Punt[], y: number, neusM: number): Busweg {
  const zoek = maakPadzoeker([...punten]);
  const lengte = punten.reduce((som, [x, z], i) => (i ? som + Math.hypot(x - punten[i - 1]![0], z - punten[i - 1]![1]) : 0), 0);
  return { punten, lengte, y, plekOp: zoek, stops: neuzen.map((neus) => dichtstOpLijn(punten, neus).langs - neusM) };
}

/** Zo ligt de bus op de weg: allebei de assen op de lijn, met de voorkant als plek. `stuur` is hoe ver de voorwielen naar rechts staan. */
export const opAssen = (assen: { voor: number; achter: number }) => (weg: Busweg, langs: number): Rijstand & { stuur: number } => {
  const [voor, achter] = [weg.plekOp(langs), weg.plekOp(langs - assen.achter + assen.voor)];
  const hoek = Math.atan2(voor.x - achter.x, achter.z - voor.z);
  const wiel = Math.atan2(voor.dx, -voor.dz) - hoek;
  return {
    x: voor.x + Math.sin(hoek) * assen.voor, y: weg.y, z: voor.z - Math.cos(hoek) * assen.voor, hoek,
    stuur: Math.atan2(Math.sin(wiel), Math.cos(wiel)),
  };
};
