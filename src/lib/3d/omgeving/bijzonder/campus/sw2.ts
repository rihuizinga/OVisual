import { rondom, type Maaksel } from './maaksel';
import { SW2, SW2_HOOG } from './maten';

const PLINT_M = 4;

/** Witte toren met een rooster van diepe ramen, op een glazen begane grond. */
export function bouwSw2(maak: Maaksel) {
  for (const [a, b] of rondom(SW2)) {
    maak.muur(a, b, [0, PLINT_M], { kleur: '#4a5a62', soort: 'glas', gloed: 0.4 }, [2.6, PLINT_M]);
    maak.muur(a, b, [PLINT_M, SW2_HOOG], { kleur: '#dcdedd', soort: 'sw2' }, [2.75, 2.8]);
  }
  maak.dek(SW2, () => SW2_HOOG - 0.6, { kleur: '#9a9a96' });
}
