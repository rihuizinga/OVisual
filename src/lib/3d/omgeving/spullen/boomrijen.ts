import type { Plaats } from '../../wereld/typen';

interface Boom extends Plaats { maat: number; draai: number }
type Rij = { array: Float32Array; aantal: number; gewijzigd: boolean };

/** Three gebruikt kolommen. Alleen de schaal, draai om de verticale as en plaats variëren. */
function schrijf(rij: Rij, boom: Boom, cos: number, sin: number) {
  const a = rij.array;
  const i = rij.aantal++ * 16;
  if (a[i + 12] === boom.x && a[i + 14] === boom.z && a[i + 13] === boom.y
    && a[i] === cos && a[i + 8] === sin && a[i + 5] === boom.maat) return;
  rij.gewijzigd = true;
  a[i] = cos;
  a[i + 2] = -sin;
  a[i + 5] = boom.maat;
  a[i + 8] = sin;
  a[i + 10] = cos;
  a[i + 12] = boom.x;
  a[i + 13] = boom.y;
  a[i + 14] = boom.z;
  a[i + 15] = 1;
}

const ver2 = (a: Plaats, b: Plaats) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2 + (a.z - b.z) ** 2;
const rij = (array: Float32Array): Rij => ({ array, aantal: 0, gewijzigd: false });

/** De drie buffers horen steeds bij dezelfde modellen en beginnen met eenheidsmatrices. */
export function maakBoomrijen(bomen: readonly Boom[], buffers: Float32Array[], zuinig: boolean) {
  const vol = rij(buffers[0]!), eenvoudig = rij(buffers[1]!), plat = rij(buffers[2]!);
  const rijen = [vol, eenvoudig, plat];
  const vol2 = (zuinig ? 30 : 45) ** 2;
  const eenvoudig2 = (zuinig ? 100 : 130) ** 2;
  // Afronden op de precisie van de videobuffer zodat ongewijzigde matrices herkenbaar zijn.
  const vast = bomen.map(({ x, y, z, maat, draai }) => ({
    x: Math.fround(x), y: Math.fround(y), z: Math.fround(z), maat: Math.fround(maat), draai,
    cos: Math.fround(Math.cos(draai) * maat), sin: Math.fround(Math.sin(draai) * maat),
  }));
  const buurt: typeof vast = [];
  let vorige: Plaats | null = null;
  let overzicht: Plaats | null = null;
  return (oog: Plaats) => {
    const lucht = oog.y > 25;
    const wissel = !overzicht || (overzicht.y > 25) !== lucht;
    if (!wissel && vorige && ver2(oog, vorige) < 3 ** 2) return null;
    vorige = { x: oog.x, y: oog.y, z: oog.z };
    const alles = wissel || !overzicht || ver2(oog, overzicht) >= 15 ** 2;
    vol.gewijzigd = eenvoudig.gewijzigd = plat.gewijzigd = false;
    vol.aantal = eenvoudig.aantal = 0;
    // Verre bomen en de buurt wisselen tegelijk. Geen gaten of dubbelen op de grens.
    if (alles) {
      overzicht = vorige;
      buurt.length = plat.aantal = 0;
      for (let i = 0; i < vast.length; i++) {
        const boom = vast[i]!;
        const dx = oog.x - boom.x, dz = oog.z - boom.z;
        const vlak2 = dx * dx + dz * dz;
        if (lucht || vlak2 + oog.y ** 2 < eenvoudig2) {
          buurt.push(boom);
        } else {
          // De platte kroon draait naar de camera, zonder hoekberekening of quaternion.
          const schaal = boom.maat / Math.sqrt(vlak2 || 1);
          schrijf(plat, boom, Math.fround(dz * schaal), Math.fround(dx * schaal));
        }
      }
    }
    for (let i = 0; i < buurt.length; i++) {
      const boom = buurt[i]!;
      const afstand2 = (oog.x - boom.x) ** 2 + (oog.z - boom.z) ** 2 + oog.y ** 2;
      schrijf(afstand2 < vol2 ? vol : eenvoudig, boom, boom.cos, boom.sin);
    }
    return rijen;
  };
}
