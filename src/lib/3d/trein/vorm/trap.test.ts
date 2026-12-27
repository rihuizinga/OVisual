import { expect, test } from 'vitest';
import { omtrekVan } from '../plan/maakPlan';
import { PROEFTREINEN, proefdeel } from '../plan/proeftrein';
import { bouwTrap } from './binnen';
import type { Bouwer } from './bouwer';

type Drie = readonly [number, number, number];

test.each(PROEFTREINEN)('%s: van vloer tot vloer sluiten de treden op elkaar aan, zonder gat waar je doorheen kijkt', (beeld) => {
  const { plan, romp } = proefdeel(beeld);
  for (const trap of plan.trappen) {
    const vakken: [number, number][] = [[Math.min(trap.van, trap.naar) - 0.05, Math.min(trap.van, trap.naar)]];
    const doos = ([, y]: Drie, [, , hoog]: Drie) => void (hoog > 0.05 && vakken.push([y - hoog / 2, y + hoog / 2]));
    bouwTrap({ doos } as unknown as Bouwer, omtrekVan(romp), trap);
    vakken.sort(([a], [b]) => a - b);
    let top = vakken[0]![1];
    for (const [onder, boven] of vakken) {
      expect(onder).toBeLessThanOrEqual(top + 0.001);
      top = Math.max(top, boven);
    }
    expect(top).toBeGreaterThan(Math.max(trap.van, trap.naar) - 0.025);
  }
});
