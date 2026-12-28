import { maakProjectie } from '@/lib/3d/spoor/wereld';
import type { Grond, Terreindeel, Wegdeel } from '@/lib/wegen/grond';
import type { Coordinaat } from '@/services/ov/types';

export type Kaartsoort = 'groen' | 'water' | 'erf' | 'straat' | 'drukkeWeg' | 'stoep' | 'fietspad' | 'spoor' | 'gebouw';

/** Eén vlak op het kaartje, in meters vanaf het station. */
export interface Kaartstuk {
  soort: Kaartsoort;
  /** De eerste ring is de rand, de rest zijn gaten: x en z om en om. */
  ringen: Float32Array[];
  vak: [x1: number, z1: number, x2: number, z2: number];
}

const WEGEN: Partial<Record<Wegdeel['soort'], Kaartsoort>> = { voetgebied: 'stoep', fietspad: 'fietspad', 'drukke weg': 'drukkeWeg' };
const LAGEN: Record<Terreindeel['laag'], Kaartsoort> = {
  begroeid: 'groen', oever: 'groen', water: 'water', pand: 'gebouw', muur: 'gebouw', weg: 'straat', onbegroeid: 'erf', eiland: 'erf',
};

/** Een overkapping hangt boven de straat: daar kun je gewoon onderdoor, dus die laten we weg. */
function soortVan({ laag, functie }: Terreindeel): Kaartsoort | null {
  if (functie === 'overkapping') return null;
  if (functie === 'spoorbaan') return 'spoor';
  return functie?.startsWith('voetpad') ? 'stoep' : LAGEN[laag];
}

/** Zet de grond om naar vlakken om te tekenen: van onder naar boven, dus bruggen over water en gebouwen bovenop. */
export function maakKaartstukken({ wegdelen, terrein }: Grond, midden: Coordinaat): Kaartstuk[] {
  const naarMeters = maakProjectie(midden);
  const maak = (soort: Kaartsoort, { randen }: Pick<Wegdeel, 'randen'>): Kaartstuk => {
    const vak: Kaartstuk['vak'] = [Infinity, Infinity, -Infinity, -Infinity];
    const ringen = randen.map((rand) => Float32Array.from(rand.flatMap((punt) => {
      const [x, z] = naarMeters(punt);
      [vak[0], vak[1], vak[2], vak[3]] = [Math.min(vak[0], x), Math.min(vak[1], z), Math.max(vak[2], x), Math.max(vak[3], z)];
      return [x, z];
    })));
    return { soort, ringen, vak };
  };
  const opHoogte = <T extends { hoogte: number }>(delen: readonly T[]) => [...delen].sort((a, b) => a.hoogte - b.hoogte);
  const grond = opHoogte(terrein).flatMap((deel) => {
    const soort = soortVan(deel);
    return soort ? [maak(soort, deel)] : [];
  });
  return [
    ...grond.filter(({ soort }) => soort !== 'gebouw'),
    ...opHoogte(wegdelen).map((deel) => maak(WEGEN[deel.soort] ?? 'straat', deel)),
    ...grond.filter(({ soort }) => soort === 'gebouw'),
  ];
}

/** Alleen wat binnen zoveel meter van deze plek ligt, recht en opzij gemeten. */
export const inBuurt = (stukken: readonly Kaartstuk[], x: number, z: number, meters: number) =>
  stukken.filter(({ vak: [x1, z1, x2, z2] }) => x2 > x - meters && x1 < x + meters && z2 > z - meters && z1 < z + meters);
