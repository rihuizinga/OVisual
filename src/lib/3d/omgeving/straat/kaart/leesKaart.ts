import type { Coordinaat } from '@/services/ov/types';
import { oppervlak } from '@/lib/wegen/grenzen';
import type { Punt } from '../../../spoor/spoorpad';
import { maakProjectie } from '../../../spoor/wereld';
import { kleurPleinen } from './pleinen';
import { kleurStationsbuurt } from './stationsbuurt';
import { grondsoort, type Kaartkenmerken } from './grondsoort';
import type { Gronddeel } from '../typen';
import { maakWaterdiepte } from './waterdiepte';
import { ligtOp } from './zoekGrond';

/** Stuk grond zoals `/api/wegdelen` en `/api/terrein` het geven. */
export interface Kaartstuk {
  /** Ontbreekt bij wegdelen. */
  laag?: string;
  functie: string | null;
  oppervlak: string | null;
  hoogte: number;
  /** Breedtegraad en lengtegraad; eerst de buitenrand, daarna de gaten. */
  randen: readonly (readonly (readonly [number, number])[])[];
}

const GROEP: Record<string, Kaartkenmerken['groep']> = {
  weg: 'weg', begroeid: 'groen', onbegroeid: 'terrein', water: 'water', oever: 'oever', eiland: 'eiland', pand: 'pand', muur: 'muur',
};

/** Zo noemt de kaart een oppervlak als hij het niet precies weet. */
const GROF = /verhard|^groenvoorziening$|^erf$/;

/** Een afdak staat bij de gebouwen, maar de grond eronder staat al apart op de kaart. */
const GEEN_GROND = 'overkapping';

/** Een ring zonder het herhaalde eerste punt aan het eind. */
function ringVan(rand: Kaartstuk['randen'][number], naar: ReturnType<typeof maakProjectie>): Punt[] {
  const ring = rand.map(([lat, lng]) => naar([lat, lng]));
  const [eerste, laatste] = [ring[0], ring.at(-1)];
  if (eerste && laatste && eerste !== laatste && eerste[0] === laatste[0] && eerste[1] === laatste[1]) ring.pop();
  return ring;
}

function middelpunt(ring: readonly Punt[]): Punt {
  const [x, z] = ring.reduce(([a, b], [c, d]) => [a + c, b + d] as const, [0, 0] as Punt);
  return [x / ring.length, z / ring.length];
}

/** Maakt van de kaart stukken vloer. Van een viaduct geeft de kaart geen hoogte; alleen bruggen over water komen mee. */
export function leesKaart(stukken: readonly Kaartstuk[], midden: Coordinaat): Gronddeel[] {
  const naar = maakProjectie(midden);
  const vlakken = stukken.flatMap((stuk) => {
    const groep = GROEP[stuk.laag ?? 'weg'];
    const ringen = stuk.randen.map((rand) => ringVan(rand, naar)).filter((ring) => ring.length > 2);
    return groep && ringen[0] && stuk.hoogte >= 0 && stuk.functie !== GEEN_GROND ? [{ stuk, groep, ringen }] : [];
  });
  const diepte = maakWaterdiepte(midden);
  const water = vlakken.filter(({ groep, stuk }) => groep === 'water' && stuk.hoogte === 0);
  const delen = vlakken.flatMap(({ stuk, groep, ringen }): Gronddeel[] => {
    const boven = stuk.hoogte > 0;
    const isWeg = groep === 'weg' || groep === 'eiland';
    if (boven && !(isWeg && water.some((vlak) => ligtOp(middelpunt(ringen[0]!), vlak.ringen)))) return [];
    const verfijnd = GROF.test(stuk.oppervlak ?? '') ? null : stuk.oppervlak;
    const kenmerken = { groep, functie: stuk.functie, voorkomen: stuk.oppervlak, verfijnd };
    const vloer = grondsoort({ ...kenmerken, oppervlak: Math.abs(oppervlak(ringen[0]!)) });
    const diep = vloer.peil === 'water' ? diepte(ringen) : undefined;
    return [{ ...vloer, ringen, ...(diep && { diepte: diep }), ...(boven && { brug: true as const }) }];
  });
  return kleurStationsbuurt(kleurPleinen(delen, midden), midden);
}
