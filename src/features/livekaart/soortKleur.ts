import type { VoertuigPositie } from '@/services/ov/types';

export const SOORT_KLEUR: Record<VoertuigPositie['soort'], string> = {
  trein: '#003082',
  metro: '#b3261e',
  tram: '#0a7d4b',
  bus: '#0a7d4b',
  'bus of tram': '#0a7d4b',
};
