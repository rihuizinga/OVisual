import type { Punt } from '../../spoor/spoorpad';

const VAK_M = 100;
const vak = (meter: number) => Math.floor(meter / VAK_M);

/** Eén keer per wijk. Grote vlakken apart houden begrenst de opslag, ook voor een hele gracht. */
export function buurtindex<T>(delen: readonly T[], punten: (deel: T) => readonly Punt[]) {
  const vakken = new Map<string, number[]>();
  const groot: number[] = [];
  const grenzen = new Float64Array(4 * delen.length);
  delen.forEach((deel, i) => {
    let links = Infinity, rechts = -Infinity, boven = Infinity, onder = -Infinity;
    for (const [x, z] of punten(deel)) {
      links = Math.min(links, x);
      rechts = Math.max(rechts, x);
      boven = Math.min(boven, z);
      onder = Math.max(onder, z);
    }
    grenzen.set([links, rechts, boven, onder], 4 * i);
    if ((vak(rechts) - vak(links) + 1) * (vak(onder) - vak(boven) + 1) > 16) {
      groot.push(i);
      return;
    }
    for (let x = vak(links); x <= vak(rechts); x++) {
      for (let z = vak(boven); z <= vak(onder); z++) {
        const sleutel = x + ',' + z;
        const lijst = vakken.get(sleutel);
        if (lijst) lijst.push(i);
        else vakken.set(sleutel, [i]);
      }
    }
  });
  const gezien = new Uint8Array(delen.length);
  return ([x, z]: Punt, straal: number): T[] => {
    const ids: number[] = [];
    function bezoek(i: number) {
      if (gezien[i]) return;
      const j = 4 * i;
      const dx = Math.max(grenzen[j]! - x, 0, x - grenzen[j + 1]!);
      const dz = Math.max(grenzen[j + 2]! - z, 0, z - grenzen[j + 3]!);
      if (dx * dx + dz * dz >= straal * straal) return;
      gezien[i] = 1;
      ids.push(i);
    }
    groot.forEach(bezoek);
    for (let a = vak(x - straal); a <= vak(x + straal); a++) {
      for (let b = vak(z - straal); b <= vak(z + straal); b++) vakken.get(a + ',' + b)?.forEach(bezoek);
    }
    // Volgorde bepaalt welke vloer boven ligt bij overlappende vlakken.
    return ids.sort((a, b) => a - b).map(i => {
      gezien[i] = 0;
      return delen[i]!;
    });
  };
}
