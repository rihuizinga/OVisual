import type { Geluid } from '@/lib/3d/geluid/maakGeluid';
import { sfeerOp } from '@/lib/3d/wereld/aarde/dagdeel';
import type { Weer } from '@/services/ov/types';

/** Zo vaak kijken we of het licht of donker is. */
const LICHT_MS = 60_000;

/** Het echte weer als geluid: regen, wind en overdag vogels. */
export function maakWeerklank(geluid: Pick<Geluid, 'zetWeer'>, midden: Parameters<typeof sfeerOp>[1]) {
  let [weer, gemeten]: [Weer | null, number] = [null, -Infinity];
  return {
    nu: () => weer,
    zet: (nieuw: Weer | null) => void ([weer, gemeten] = [nieuw, -Infinity]),
    ververs() {
      const nu = Date.now();
      if (nu - gemeten < LICHT_MS) return;
      gemeten = nu;
      geluid.zetWeer({
        regen: weer?.neerslag === 'regen' ? weer.sterkte : 0,
        wind: weer?.wind ?? 0,
        sneeuw: weer?.neerslag === 'sneeuw' ? 1 : 0,
        daglicht: 1 - sfeerOp(nu, midden, weer, 0).lampen,
      });
    },
  };
}
