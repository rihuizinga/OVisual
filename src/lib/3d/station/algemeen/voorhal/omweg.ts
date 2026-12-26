import type { Plattegrond } from '@/services/ov/types';
import type { Punt } from '../../../spoor/spoorpad';
import type { Voorhal } from './voorhallen';

type Looppad = NonNullable<Plattegrond['paden']>[number];
type Kaartpunt = Looppad['punten'][number];

/** Achter de deuren is eerst plaats voor een rij poortjes. */
export const VOOR_TRAP_M = 6.5;
/** Zes meter omlaag, iets steiler dan een gewone trap, want dieper is het gebouw niet. */
const TRAP_M = 9.2;
/** Twee trappen naast elkaar. */
const NAAST_M = 1.35;
const BIJ_M = 10;

/** Een schuin pad van de straat door de hal naar de tunnel eronder, met de straatkant voorop. */
function zoekHelling(paden: readonly Looppad[], { hal, trapU }: Voorhal, naar: (punt: Kaartpunt) => Punt): number {
  return paden.findIndex(({ soort, punten }) => {
    const einden = [punten[0]!, punten.at(-1)!].toSorted((a, b) => b[2] - a[2]);
    const [boven, onder] = einden.map(naar);
    return soort === 'pad' && einden[0]![2] === 0 && einden[1]![2] === -1
      && boven![0] < hal.v[0] && onder![0] > hal.v[0] && Math.abs(boven![1] - trapU) < BIJ_M;
  });
}

/**
 * De kaart tekent van de straat naar de tunnel één schuine lijn, dwars door het gebouw. Zo loopt niemand: wij gaan gelijkvloers de hal
 * in en daar met twee trappen naar beneden. Waar die trappen precies liggen is een schatting. Zonder zo'n lijn blijft alles gelijk.
 */
export function legOmweg(
  paden: readonly Looppad[], voorhal: Voorhal, naar: (punt: Kaartpunt) => Punt, terug: (punt: Punt) => readonly [number, number],
): Looppad[] {
  const plek = zoekHelling(paden, voorhal, naar);
  if (plek < 0) return [...paden];
  const { hal: { v: [voor] }, trapU: u } = voorhal;
  const punten = paden[plek]!.punten.toSorted((a, b) => b[2] - a[2]);
  const op = (v: number, langs: number, niveau: number): Kaartpunt => [...terug([v, langs]), niveau];
  const [boven, onder] = [voor + VOOR_TRAP_M, voor + VOOR_TRAP_M + TRAP_M];
  // Het schuine stuk begint pas voorbij de treden, anders steekt de hoek ervan in een trap.
  return [
    ...paden.filter((_, i) => i !== plek),
    { soort: 'pad', punten: [punten[0]!, op(voor + 0.6, u, 0)] },
    ...[-NAAST_M, NAAST_M].map((opzij): Looppad => ({ soort: 'trap', punten: [op(boven, u + opzij, 0), op(onder, u + opzij, -1)] })),
    { soort: 'pad', punten: [op(onder + 1.6, u - 1, -1), op(onder + 1.6, u + 1, -1)] },
    { soort: 'pad', punten: [op(onder + 3.2, u, -1), punten.at(-1)!] },
  ];
}
