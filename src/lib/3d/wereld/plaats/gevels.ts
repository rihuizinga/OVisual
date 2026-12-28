import type { Punt } from '../../spoor/spoorpad';
import type { Vrij } from './muren';

const VAK_M = 4;
const BREED = 65_536;
/** Zover steken kozijnen, plinten en lijsten uit de gevel. */
const UITSTEEK_M = 0.16;

/**
 * De omtrek van alle huizen, zodat de camera precies weet waar een gevel staat. `hoog` is hoe ver ze omhoog gaan; `telt` zegt of een
 * plek op de gevel meetelt, want het station tekent zijn eigen muren.
 */
export function maakGevels(hoog: number, telt: (x: number, z: number) => boolean) {
  /** Per vak de stukken gevel die erdoor lopen, als ax, az, bx, bz. */
  const vakken = new Map<number, number[]>();
  const vakVan = (maat: number) => Math.floor(maat / VAK_M);
  const naam = (i: number, k: number) => (k + BREED / 2) * BREED + i + BREED / 2;

  function voegStukToe([ax, az]: Punt, [bx, bz]: Punt) {
    for (let i = vakVan(Math.min(ax, bx)); i <= vakVan(Math.max(ax, bx)); i++) {
      for (let k = vakVan(Math.min(az, bz)); k <= vakVan(Math.max(az, bz)); k++) {
        const vak = vakken.get(naam(i, k));
        if (vak) vak.push(ax, az, bx, bz);
        else vakken.set(naam(i, k), [ax, az, bx, bz]);
      }
    }
  }

  const vrij: Vrij = ({ x, y, z }, richting, ver) => {
    let dichtst = ver;
    const [tx, tz] = [x + richting.x * ver, z + richting.z * ver];
    for (let i = vakVan(Math.min(x, tx)); i <= vakVan(Math.max(x, tx)); i++) {
      for (let k = vakVan(Math.min(z, tz)); k <= vakVan(Math.max(z, tz)); k++) {
        const vak = vakken.get(naam(i, k)) ?? [];
        for (let n = 0; n < vak.length; n += 4) {
          const [ax, az] = [vak[n]! - x, vak[n + 1]! - z];
          const [gx, gz] = [vak[n + 2]! - vak[n]!, vak[n + 3]! - vak[n + 1]!];
          const det = richting.x * gz - richting.z * gx;
          if (Math.abs(det) < 1e-9) continue;
          const raak = (ax * gz - az * gx) / det;
          const deel = (ax * richting.z - az * richting.x) / det;
          if (raak <= 0 || deel < 0 || deel > 1) continue;
          const voor = Math.max(0, raak - (UITSTEEK_M * Math.hypot(gx, gz)) / Math.abs(det));
          if (voor >= dichtst) continue;
          const op = y + richting.y * raak;
          if (op >= 0 && op <= hoog && telt(x + richting.x * raak, z + richting.z * raak)) dichtst = voor;
        }
      }
    }
    return dichtst;
  };

  return {
    vrij,
    voegToe: (randen: readonly (readonly Punt[])[]) => {
      for (const rand of randen) rand.forEach((punt, i) => voegStukToe(rand.at(i - 1)!, punt));
    },
  };
}
