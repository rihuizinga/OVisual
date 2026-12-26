import type { Plattegrond } from '@/services/ov/types';

type Soort = Plattegrond['sporen'][number]['soort'];

/** De kaart blijft grijs; alleen wat bij jouw reis hoort krijgt kleur. */
export const SPOOR_KLEUR: Record<Soort, string> = { trein: '#5b6785', tram: '#5f8a78', metro: '#a8766f' };
export const PERRON_KLEUR: Record<Soort, string> = { trein: '#ffffff', tram: '#e3f1ea', metro: '#f6e6e3' };
export const TRAP_KLEUR = '#0d1b4c';
export const NAAM: Record<Soort, string> = { trein: 'Treinperron', tram: 'Tramhalte', metro: 'Metroperron' };

/** Tekst op het bordje: treinsporen alleen een nummer, ander vervoer met zijn naam ervoor. */
export function bordtekst({ nummer, soort }: Plattegrond['nummers'][number]): string {
  if (soort === 'trein') return nummer;
  return `${soort === 'tram' ? 'Tram' : 'Metro'} ${nummer}`;
}

/** De kaart kent alleen de ligging ten opzichte van de straat, geen verdiepingen. */
export function hoogteTekst(hoogte: number): string {
  if (hoogte === 0) return 'op straatniveau';
  return hoogte > 0 ? 'boven straatniveau' : 'onder straatniveau';
}
