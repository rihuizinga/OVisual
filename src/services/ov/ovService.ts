import { zoekVoorbeeldhaltes } from './mock/zoekVoorbeeldhaltes';
import type { Halte } from './types';

export interface OvService {
  zoekHaltes(tekst: string): Promise<Halte[]>;
}

// Voorbeelddata tot de echte databron is gekoppeld.
export const ovService: OvService = {
  zoekHaltes: async (tekst) => zoekVoorbeeldhaltes(tekst),
};
