import type { Stopmoment, Vertrek } from '@/services/ov/types';
import { maakRitscherm, type Ritscherm, type Ritstops } from './ritscherm';

/** Zo vaak kijken we of er iets anders op het scherm moet. */
const KIJK_MS = 1000;

/** Houdt de schermen van één trein bij, en tekent alleen als er echt iets verandert. */
export function maakSchermdienst(zet: (scherm: Ritscherm) => void) {
  let [gekeken, vorige] = [-Infinity, ''];
  return (nu: number, rit: () => Ritstops) => {
    if (Math.abs(nu - gekeken) < KIJK_MS) return;
    gekeken = nu;
    const scherm = maakRitscherm(rit(), nu);
    const sleutel = JSON.stringify(scherm);
    if (sleutel === vorige) return;
    vorige = sleutel;
    zet(scherm);
  };
}

/**
 * Welke haltes een trein bij een station nog voor zich heeft. Komt hij nog binnen, dan is dit station zelf de volgende: dat weten we als je
 * al in deze trein zat (`komend`). Staat hij er, of rijdt hij weg, dan is het de halte hierna.
 */
export function haltesVooruit(
  fase: 'komt' | 'staat' | 'weg', komend: readonly Stopmoment[] | null, vanaf: readonly Stopmoment[] | null,
): readonly Stopmoment[] | null {
  if (fase === 'komt') return komend;
  return vanaf?.slice(1) ?? komend?.slice(1) ?? null;
}

/** "Intercity naar Venlo" is de naam van de trein; op het scherm staat alleen waar hij heen gaat. */
export const bestemmingUit = (naam: string): string => naam.slice(naam.indexOf(' naar ') + ' naar '.length);

export const ritVan = ({ bestemming, via }: Pick<Vertrek, 'bestemming' | 'via'>, stops: Ritstops['stops']): Ritstops =>
  ({ bestemming, via, stops });
