import type { Coordinaat } from '@/services/ov/types';
import plaatsen from './plaatsen.json';
import provincies from './provincies.json';

export interface Vliegplaats {
  naam: string;
  provincie: string;
  /** Een herkenbare plek in het centrum, zoals het grote plein. */
  plek: Coordinaat;
  /** Staat ook op de kaart van het hele land. */
  groot?: boolean;
  /** Waar de naam staat ten opzichte van de stip, zodat namen niet over elkaar vallen. Gewoon: rechts. */
  kant?: string;
  /** Idem op de kaart van het hele land, als dat daar anders moet. */
  kantLand?: string;
}

export interface Provincie {
  naam: string;
  /** Links, boven, breedte en hoogte op de kaart. */
  kader: number[];
  vorm: string;
}

/** Maat van de kaart, in dezelfde eenheid als de vormen in provincies.json. */
export const [BREED, HOOG] = [245.2, 290];
/** Linkerbovenhoek van de kaart, en hoeveel smaller een graad is dan hij hoog is op onze breedte. */
const [WEST, NOORD, SMALLER] = [3.3, 53.6, Math.cos((52.2 * Math.PI) / 180)];
/** Ruimte rond een provincie, zodat namen aan de rand passen. */
const RAND = 0.8;

export const PROVINCIES: Provincie[] = provincies;
export const PLAATSEN: Vliegplaats[] = plaatsen;

export const opKaart = ({ lat, lng }: Coordinaat): [number, number] => [(lng - WEST) * SMALLER * 100, (NOORD - lat) * 100];

/** Vergroting en verschuiving waarmee een provincie, of zonder provincie het hele land, de kaart vult. */
export function zicht(provincie: Provincie | null): { maal: number; x: number; y: number } {
  if (!provincie) return { maal: 1, x: 0, y: 0 };
  const [x, y, breed, hoog] = provincie.kader as [number, number, number, number];
  const maal = Math.min(BREED / breed, HOOG / hoog) * RAND;
  return { maal, x: BREED / 2 - (x + breed / 2) * maal, y: HOOG / 2 - (y + hoog / 2) * maal };
}

export const plaatsenIn = (provincie: Provincie | null) =>
  PLAATSEN.filter((plaats) => (provincie ? plaats.provincie === provincie.naam : plaats.groot));
