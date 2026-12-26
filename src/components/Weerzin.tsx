import { klok } from '@/lib/nederlandseTijd';
import { useNu } from '@/lib/useNu';
import { weerVanToen } from '@/lib/weer';
import type { Weer } from '@/services/ov/types';

/** "In Delft is het nu 4° en bewolkt.", of "was het om 10:15" als de meting al wat ouder is. */
export function Weerzin({ weer, plaats }: { weer: Weer; plaats: string }) {
  const toen = weerVanToen(weer, useNu(60_000));
  return <>In {plaats} {toen ? `was het om ${klok(toen)}` : 'is het nu'} {weer.temperatuur}° en {weer.omschrijving}.</>;
}
