import type { Coordinaat } from '@/services/ov/types';
import type { Grond } from '@/lib/wegen/grond';
import type { Tourlijn } from '../rondleiding/maakRondleiding';
import type { Wereldbouw } from '../spel/bouwWereld';

/** Waar je bent en waar je heen kijkt, voor een kaartje in beeld. */
export interface Kaartplek {
  /** Meters vanaf het station: x oost, z zuid. */
  x: number;
  z: number;
  /** Kijkrichting in radialen; 0 is noord, rechtsom. */
  hoek: number;
  vliegt: boolean;
  /** Waar het station op de kaart ligt. */
  midden: Coordinaat;
  /** Straten die er later bij kwamen, zoals die van een wijk verderop. */
  erbij: Grond | null;
  /** De weg naar de volgende halte van de rondleiding. */
  route?: Tourlijn | null;
  bestemming?: string;
}

type Bouw = Pick<Wereldbouw, 'speler' | 'kijker' | 'ligging' | 'station' | 'bouwAan'>;

export function kaartplek({ speler, kijker, ligging, station, bouwAan }: Bouw): Kaartplek {
  const { x, z } = ligging.inStation(speler.stand());
  return { x, z, hoek: kijker.kijk.hoek, vliegt: speler.bezig() === 'vliegen', midden: station.midden, erbij: bouwAan.grond() };
}
