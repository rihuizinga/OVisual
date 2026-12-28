import { laadBootzinnen, laadRondvaart } from '@/gesprekken';
import { maakRondvaart, type Rondvaart } from '@/lib/3d/boot';
import type { Stationsplaats } from '../plaats/stationsplaats';
import type { Klank } from '../spel/klank';
import type { Doek } from './doek';
import type { Opruimlijst } from './opruimlijst';

export type { Rondvaart };

/** De rondvaartboot in Delft, met een zachte elektrische motor; null bij elk ander station. */
export function zetRondvaart(
  { speler, kijker }: Pick<Doek, 'speler' | 'kijker'>, { code, midden, straat }: Stationsplaats, klank: Klank,
  bewaar: Opruimlijst['bewaar'], { bijSprong }: { bijSprong?: () => void },
): Rondvaart | null {
  const boot = maakRondvaart({
    code, midden, speler, weg: straat.weg, kijkhoek: () => kijker.kijk.hoek, teksten: { laadRondvaart, laadBootzinnen },
    // Van de kade naar je stoel is een sprong; een zacht scherm houdt het rustig.
    bijOverstap: () => (bijSprong?.(), kijker.las()),
  });
  if (!boot) return null;
  bewaar({ opruimen: klank.volgAuto('boot', () => {
    const motor = boot.motor();
    return motor && motor.snelheid > 0 ? { ...motor, elektrisch: true } : null;
  }) });
  return bewaar(boot);
}
