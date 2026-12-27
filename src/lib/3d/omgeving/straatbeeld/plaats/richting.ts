import type { Punt } from '../../../spoor/spoorpad';

const GRAAD = 180 / Math.PI;
/** De bron rondt af op een windstreek. Scheelt de weg meer dan dit, dan hoort het bord bij een andere straat. */
const HOOGSTENS = 50;

/** Kleinste verschil tussen twee richtingen, in graden. */
export const verschil = (a: number, b: number) => Math.abs(((((a - b) % 360) + 540) % 360) - 180);

/** Richting van het stuk weg het dichtst bij een plek: 0 is noord, met de klok mee. */
function wegrichting([x, z]: Punt, weg: readonly Punt[]): number | null {
  let [beste, richting]: [number, number | null] = [Infinity, null];
  for (let i = 1; i < weg.length; i++) {
    const [[ax, az], [bx, bz]] = [weg[i - 1]!, weg[i]!];
    const [dx, dz] = [bx - ax, bz - az];
    const lang = dx * dx + dz * dz;
    if (lang === 0) continue;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / lang));
    const ver = Math.hypot(x - ax - t * dx, z - az - t * dz);
    if (ver < beste) [beste, richting] = [ver, Math.atan2(dx, -dz) * GRAAD];
  }
  return richting;
}

/**
 * Waar de voorkant van het bord naar kijkt, in hele graden. De bron geeft de rijrichting van wie het leest, op een windstreek afgerond;
 * de weg zelf maakt dat precies. Wie leest, rijdt het bord tegemoet: de voorkant kijkt dus de andere kant op.
 */
export function kijktNaar(rijrichting: number, plek: Punt, weg: readonly Punt[] | undefined): number {
  const langs = weg && wegrichting(plek, weg);
  const precies = typeof langs !== 'number' ? rijrichting
    : [langs, langs + 180].find((richting) => verschil(richting, rijrichting) <= HOOGSTENS) ?? rijrichting;
  return ((Math.round(precies) + 180) % 360 + 360) % 360;
}
