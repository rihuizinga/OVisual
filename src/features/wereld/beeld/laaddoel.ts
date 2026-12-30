import type { Plekbriefje } from '@/lib/3d/wereld/bouw/herstel';
import type { Coordinaat } from '@/services/ov/types';

/** Wat er op het laadscherm staat: een regel, daaronder groot een naam, en welke plek de kaart laat zien. */
export interface Laaddoel {
  kop: string;
  naam: string;
  opKaart: Coordinaat;
}

const METER_PER_GRAAD = 111_320;
const metHoofdletter = (naam: string) => `${naam[0]!.toUpperCase()}${naam.slice(1)}`;

/** Waar je heen gaat als je op dit scherm terugkomt: je doel, of de plek waar je was. Null als je gewoon ergens begint. */
export function laaddoel({ wegdoel, plek }: Plekbriefje): Laaddoel | null {
  if (wegdoel) return { kop: 'De weg naar', naam: metHoofdletter(wegdoel.naam), opKaart: wegdoel.plek };
  if (!plek) return null;
  const { lat, lng } = plek.gegevens.plattegrond.station;
  const { x, z } = plek.stand;
  const breedte = Math.cos((lat * Math.PI) / 180);
  return {
    kop: 'Terug naar', naam: 'Waar je was', opKaart: { lat: lat - z / METER_PER_GRAAD, lng: lng + x / (METER_PER_GRAAD * breedte) },
  };
}
