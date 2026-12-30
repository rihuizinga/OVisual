import { isZuinig } from '../licht/zuinig';
import type { TreinOpPerron } from '@/services/ov/types';
import { laadTrein, type GeladenTrein } from './bouwTrein';
import { rekenHuiden } from './lak/rekenaar';
import { bouwTreinwereld, type Treinwereld } from './treinwereld';
import { leesDeel, type Voorwerk } from './vorm/leesDeel';

/** Rekent de buitenkant alvast uit op de achtergrond; `bouwTreinwereld` houdt het beeld daarna veel korter vast. */
export async function bereidVoor(trein: GeladenTrein): Promise<GeladenTrein> {
  const delen = new Map<string, Voorwerk>();
  for (const romp of trein.rompen) if (!delen.has(romp.beeld)) delen.set(romp.beeld, leesDeel(romp));
  const huiden = await rekenHuiden([...delen.values()].map(({ pixels, vorm, plan }) => ({ pixels, vorm, plan, fijn: isZuinig() ? 1 : 2 })));
  return { ...trein, voorwerk: new Map([...delen].map(([beeld, deel], i) => [beeld, { ...deel, huid: huiden[i]! }])) };
}

/** Haalt de tekening op en bouwt de trein, met het zware rekenwerk op de achtergrond. Null als NS een deel niet tekent. */
export async function laadTreinwereld(
  gemeld: TreinOpPerron, opzet?: Parameters<typeof bouwTreinwereld>[1], magNog: () => boolean = () => true,
): Promise<Treinwereld | null> {
  const geladen = await laadTrein(gemeld);
  if (!geladen || !magNog()) return null;
  const klaar = await bereidVoor(geladen);
  const wereld = magNog() ? bouwTreinwereld(klaar, opzet) : null;
  // Alles staat nu in de vormen en texturen van de trein; de uitgerekende beelden hoeven niet te blijven.
  klaar.voorwerk?.clear();
  return wereld;
}
