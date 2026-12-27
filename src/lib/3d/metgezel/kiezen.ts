import type { Toeval } from '@/lib/rekenen/toeval';
import type { Uiterlijk } from '../personage/uiterlijk';
import { HONDEN } from './hond/rassen';
import type { Metgezel } from './maakMetgezellen';

type Kansen = Record<Metgezel['soort'], number>;

/** Hoeveel van de mensen iets of iemand bij zich hebben: schattingen. Honden zie je vooral buiten. */
export const KANSEN: Record<'stad' | 'station', Kansen> = {
  stad: { hond: 0.09, kinderwagen: 0.03, buggy: 0.04, rollator: 0.045, boodschappentas: 0.08, winkeltas: 0.07 },
  station: { hond: 0.02, kinderwagen: 0.015, buggy: 0.025, rollator: 0.02, boodschappentas: 0.03, winkeltas: 0.03 },
};

/** Wie al een koffer, stok, rolstoel of tas in de hand heeft, heeft geen hand vrij. Kinderen lopen hier niet alleen met een hond. */
function kanMee({ lijf, accessoires: a }: Uiterlijk): boolean {
  return lijf.leeftijd !== 'kind' && !a.koffer && !a.stok && !a.rolstoel && a.tas.soort !== 'draagtas' && a.inHand === 'niets';
}

/** Wat er met iemand meegaat, of niets. Los van hoe iemand eruitziet: iedereen kan een hond, kind of rollator hebben. */
export function kiesMetgezel(uiterlijk: Uiterlijk, waar: keyof typeof KANSEN, toeval: Toeval): Metgezel | null {
  let worp = toeval();
  const kleur = Math.floor(toeval() * 1000);
  const ras = HONDEN[Math.floor(toeval() * HONDEN.length)]!;
  if (!kanMee(uiterlijk)) return null;
  for (const [soort, kans] of Object.entries(KANSEN[waar]) as [Metgezel['soort'], number][]) {
    if ((worp -= kans) < 0) return soort === 'hond' ? { soort, ras, kleur } : { soort, kleur };
  }
  return null;
}

/** Hiervoor heb je twee handen nodig, en je neemt de lift of de helling. */
export const heeftWielen = (wat: Metgezel | null) => wat?.soort === 'kinderwagen' || wat?.soort === 'buggy' || wat?.soort === 'rollator';
