import { maakToeval } from '@/lib/rekenen/toeval';
import type { Terras } from './maten';
import type { Seizoen } from './seizoen';

/** Ruimte per tafel met stoelen. */
export const TAFEL_M = 1.9;

/** Voorkant van een terras. In de winter blijft alleen de rij het dichtst bij de gevel over. */
export const voorkant = ({ voor, achter }: Terras, { winter }: Pick<Seizoen, 'winter'>) => (winter ? achter + TAFEL_M : voor);

export interface Tafel {
  x: number;
  z: number;
  draai: number;
}

/** Waar de tafels van één terras staan. */
export function zetTafels(terras: Terras, seizoen: Seizoen, zaad: number): Tafel[] {
  const toeval = maakToeval(zaad);
  const { van, tot, achter } = terras;
  const [breed, diep] = [tot - van, voorkant(terras, seizoen) - achter];
  const [rijen, kolommen] = [Math.max(1, Math.floor(diep / TAFEL_M)), Math.floor(breed / TAFEL_M)];
  return Array.from({ length: rijen * kolommen }, (_, i) => ({
    x: van + ((i % kolommen) + 0.5) * (breed / kolommen) + (toeval() - 0.5) * 0.24,
    z: achter + (Math.floor(i / kolommen) + 0.5) * (diep / rijen) + (toeval() - 0.5) * 0.24,
    draai: toeval() * Math.PI * 2,
  }));
}
