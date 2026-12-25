import type { Halte } from '../types';
import { VOORBEELDHALTES } from './haltes';

const MAX_RESULTATEN = 6;

function woorden(tekst: string): string[] {
  return tekst
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

/** Vindt haltes waarbij elk getypt woord het begin is van een woord in naam of plaats. */
export function zoekVoorbeeldhaltes(tekst: string): Halte[] {
  const gezocht = woorden(tekst);
  if (gezocht.length === 0) return [];

  return VOORBEELDHALTES.filter((halte) => {
    const beschikbaar = woorden(`${halte.naam} ${halte.plaats}`);
    return gezocht.every((deel) => beschikbaar.some((woord) => woord.startsWith(deel)));
  }).slice(0, MAX_RESULTATEN);
}
