import { maakPadzoeker, padLengte, type Punt } from '../../src/lib/3d/spoor/spoorpad.ts';

const STAP_M = 20;
/** Aantal buurpunten aan elke kant dat meetelt. */
const BUREN = 2;

/** Maakt van losse meetpunten een vloeiende lijn met een punt per 20 meter. */
export function strijkGlad(lijn: Punt[]): Punt[] {
  const plekOp = maakPadzoeker(lijn);
  const aantal = Math.max(1, Math.round(padLengte(lijn) / STAP_M));
  const punten = Array.from({ length: aantal + 1 }, (_, i) => plekOp((i * padLengte(lijn)) / aantal));
  return punten.map((_, i): Punt => {
    // Aan de uiteinden telt aan beide kanten evenveel mee, zodat de lijn niet korter wordt.
    const bereik = Math.min(BUREN, i, aantal - i);
    let [x, z, gewicht] = [0, 0, 0];
    for (let j = -bereik; j <= bereik; j++) {
      const w = bereik + 1 - Math.abs(j);
      x += punten[i + j]!.x * w;
      z += punten[i + j]!.z * w;
      gewicht += w;
    }
    return [x / gewicht, z / gewicht];
  });
}
