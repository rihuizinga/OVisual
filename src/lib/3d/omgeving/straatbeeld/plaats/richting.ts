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

/** Zo dichtbij moet een straat liggen om hem met een pijl te bedoelen, en zo ver moet je er dan in kunnen. */
const STRAAT_M = 16;
/** Scheelt het minder dan dit, dan wijst de pijl die straat in. */
const WIJST = 45;

/** Alle kanten waar je vanaf deze plek een straat in kunt. */
function straatkanten([x, z]: Punt, wegen: Iterable<readonly Punt[]>): number[] {
  return [...wegen].flatMap((weg) => {
    const stukken = weg.slice(1).flatMap(([bx, bz], i): Punt[] => {
      const [ax, az] = weg[i]!;
      const delen = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 2));
      return Array.from({ length: delen }, (_, k): Punt => [ax + ((bx - ax) * k) / delen, az + ((bz - az) * k) / delen]);
    }).concat(weg.slice(-1));
    const ver = stukken.map(([a, b]) => Math.hypot(a - x, b - z));
    const hier = ver.indexOf(Math.min(...ver));
    if (ver[hier]! > STRAAT_M) return [];
    return [hier - STRAAT_M / 2, hier + STRAAT_M / 2].flatMap((daar) => {
      const [punt, begin] = [stukken[daar], stukken[hier]!];
      return punt ? [Math.atan2(punt[0] - begin[0], begin[1] - punt[1]) * GRAAD] : [];
    });
  });
}

/**
 * Een pijl naar links of rechts hoort een straat in te wijzen. Bij sommige borden noemt de bron niet waar de lezer vandaan komt, maar
 * waar de pijl heen wijst. Is er opzij geen straat en rechtdoor wel, dan staat het bord dus een kwartslag gedraaid.
 */
export function kijktMetPijl(
  voorkant: number, rijrichting: number, pijl: 90 | -90, plek: Punt, wegen: Iterable<readonly Punt[]>,
): number {
  const kanten = straatkanten(plek, wegen);
  const dichtst = (richting: number) => [...kanten].sort((a, b) => verschil(a, richting) - verschil(b, richting))[0];
  const [opzij, rechtdoor] = [dichtst(rijrichting + pijl), dichtst(rijrichting)];
  if (opzij === undefined || rechtdoor === undefined) return voorkant;
  if (verschil(opzij, rijrichting + pijl) <= WIJST || verschil(rechtdoor, rijrichting) > WIJST) return voorkant;
  return ((Math.round(rechtdoor) - pijl + 180) % 360 + 360) % 360;
}
