import type { Navigatie, Plaats, Vloer } from '../../wereld/typen';
import { AFRONDEN, isTeSteil, MAX_DREMPEL_M } from './rolstoel';

const KIJK_M = 0.1;

export type Obstakel = 'rand' | 'steil';

/** Een lift gaat recht omhoog; daar is geen rand. */
const isRand = (van: Vloer, naar: Vloer, hoog: number) =>
  van !== naar && Math.abs(hoog) > MAX_DREMPEL_M + AFRONDEN && [van, naar].every(({ soort, geschat }) => soort !== 'lift' && !geschat);

/** Wat houdt een rolstoel het eerst tegen op deze looproute? `null`: geen rand en geen steil stuk, dus misschien is het te smal. */
export function rolstoelobstakel({ vloerBij }: Pick<Navigatie, 'vloerBij'>, van: Plaats, route: readonly Plaats[]): Obstakel | null {
  let vorige: { vloer: Vloer; y: number } | null = null;
  for (const [i, naar] of route.entries()) {
    const uit = route[i - 1] ?? van;
    const delen = Math.max(1, Math.ceil(Math.hypot(naar.x - uit.x, naar.z - uit.z) / KIJK_M));
    for (let j = 1; j <= delen; j++) {
      const t = j / delen;
      const [x, z] = [uit.x + (naar.x - uit.x) * t, uit.z + (naar.z - uit.z) * t];
      const vloer = vloerBij({ x, y: vorige?.y ?? uit.y, z });
      if (!vloer) continue;
      const y = vloer.hoogte(x, z);
      if (vorige && isRand(vorige.vloer, vloer, y - vorige.y)) return 'rand';
      if (vloer.soort !== 'lift' && isTeSteil(vloer, x, z)) return 'steil';
      vorige = { vloer, y };
    }
    // Na een lift gaat de route verder op een andere verdieping.
    if (vorige && Math.abs(vorige.y - naar.y) > 1) vorige = null;
  }
  return null;
}
