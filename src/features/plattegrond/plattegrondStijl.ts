import type { Plattegrond } from '@/services/ov/types';

type Soort = Plattegrond['sporen'][number]['soort'];

export const SPOOR_KLEUR: Record<Soort, string> = { trein: '#5b6785', tram: '#0a7d4b', metro: '#b3261e' };
export const PERRON_KLEUR: Record<Soort, string> = { trein: '#ffc917', tram: '#7fd6ae', metro: '#f2a19b' };
export const TRAP_KLEUR = '#7a3fc4';
export const SPOOR_NAAM: Record<Soort, string> = { trein: 'Treinspoor', tram: 'Tramspoor', metro: 'Metrospoor' };
export const NAAM: Record<Soort, string> = { trein: 'Treinperron', tram: 'Tramperron', metro: 'Metroperron' };

/** De kaart kent alleen de ligging ten opzichte van de straat, geen verdiepingen. */
export function hoogteTekst(hoogte: number): string {
  if (hoogte === 0) return 'op straatniveau';
  return hoogte > 0 ? 'boven straatniveau' : 'onder straatniveau';
}
