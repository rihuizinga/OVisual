import { ligtIn } from '../../../spoor/wereld';
import type { Bouwplaats } from '../../basis/bouwplaats';
import type { Bordstuk } from '../../../borden/tekenWegwijzer';
import { hangWegwijzer } from '../../onderdelen/bewegwijzering';
import type { Halplan, Vak } from '../halplan';
import type { Stationskaart } from '../meetKaart';
import type { Kaarttrap } from '../trappen';

/** Elk spoor één keer, op nummer; van 5a en 5b samen blijft 5 over. */
export function spoorvolgorde(sporen: readonly string[]): string[] {
  const nummers = new Map<number, Set<string>>();
  for (const spoor of sporen) {
    const nummer = parseInt(spoor, 10);
    nummers.set(nummer, (nummers.get(nummer) ?? new Set()).add(spoor));
  }
  return [...nummers].toSorted(([a], [b]) => a - b).map(([nummer, namen]) => (namen.size === 1 ? [...namen][0]! : String(nummer)));
}

/** Voor wie de trap op komt. Zonder pijl, want de hal heeft meer dan één uitgang. */
const NAAR_BUITEN: readonly Bordstuk[] = [{ beeld: 'uitgang' }, { tekst: 'Uitgang', sub: 'Exit' }, { ruimte: true }];

/** Boven elke trap naar beneden: naar welke sporen hij gaat. Alleen als de kaart de sporen kent. */
export function hangTrapborden(
  plaats: Bouwplaats,
  kaart: Stationskaart,
  { y }: Halplan,
  trapgaten: readonly Vak[],
  trappen: readonly Kaarttrap[],
) {
  for (const [v0, u0, v1, u1] of trapgaten) {
    const hier = trappen.filter(({ punten }) => {
      const [v, u] = punten[0]!;
      return v > v0 - 0.5 && v < v1 + 0.5 && u > u0 - 1 && u < u1 + 1;
    });
    const sporen = spoorvolgorde(hier.flatMap((trap) => sporenOnder(plaats, kaart, trap)));
    if (sporen.length === 0) continue;
    const boven = hier[0]!.punten[0]![1];
    const zuid = Math.abs(boven - u1) < Math.abs(boven - u0);
    const [u, graden] = zuid ? [u1 + 0.1, 180] : [u0 - 0.1, 0];
    const stukken: Bordstuk[] = [{ beeld: 'trein' }, ...sporen.map((spoor) => ({ spoor })), { ruimte: true }, { pijl: 'omlaag' }];
    hangWegwijzer(plaats, { laag: 'boven', v: (v0 + v1) / 2, y: y + 2.7, u, graden, voet: y }, v1 - v0 + 0.36, stukken, NAAR_BUITEN);
  }
}

function sporenOnder({ stelsel }: Bouwplaats, { perrons }: Stationskaart, { punten }: Kaarttrap): string[] {
  const [a, b] = [punten.at(-2)!, punten.at(-1)!];
  const lengte = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const voet = stelsel.naarWereld(b[0] + (b[0] - a[0]) / lengte, b[1] + (b[1] - a[1]) / lengte);
  return perrons.find(({ vloer }) => ligtIn(voet, vloer.vlak))?.sporen ?? [];
}
