import type { Group } from 'three';
import { maakBouwer } from '@/lib/3d/school/bouwer';
import { terrein } from './terrein';

export function model(groep: Group, techniek: boolean) {
  const { bouw, klaar, bomen, fietsen } = maakBouwer(groep);
  const grenzen = terrein(techniek, bouw);
  klaar();
  return { grenzen, bomen, fietsen };
}
