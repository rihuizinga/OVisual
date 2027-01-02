import type { Coordinaat } from '@/services/ov/types';
import { oppervlak } from '@/lib/wegen/grenzen';
import type { Punt } from '../../../spoor/spoorpad';
import { maakProjectie, STRAAL_M } from '../../../spoor/wereld';
import { verzamel, voltooi, type Werk } from '../../../navigatie/werk';
import { kleurPleinen } from './pleinen';
import { kleurStationsbuurt } from './stationsbuurt';
import { grondsoort, type Kaartkenmerken } from './grondsoort';
import { DOORLOOP_M, type Gronddeel } from '../typen';
import { maakWaterdiepte } from './waterdiepte';
import { ligtOp } from './zoekGrond';

/** Stuk grond zoals `/api/wegdelen` en `/api/terrein` het geven. */
export interface Kaartstuk {
  /** Ontbreekt bij wegdelen. */
  laag?: string;
  functie: string | null;
  oppervlak: string | null;
  hoogte: number;
  /** Hoort bij een ander stuk stad, maar loopt tot hier door. */
  elders?: true;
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

/** Een brug met zoveel water eronder telt mee, ook als zijn midden net op de kade ligt. */
const NAT = 0.4;
/** Na zoveel stukken mag het volgende beeld. */
const HAP = 60;
const RASTER = 7;

/** Ligt dit stuk weg boven het water? */
function ligtBoven(ringen: Punt[][], water: readonly { ringen: Punt[][] }[]): boolean {
  const nat = (plek: Punt) => water.some((vlak) => ligtOp(plek, vlak.ringen));
  if (nat(middelpunt(ringen[0]!))) return true;
  const [xs, zs] = [ringen[0]!.map(([x]) => x), ringen[0]!.map(([, z]) => z)];
  const [x0, z0] = [Math.min(...xs), Math.min(...zs)];
  const [breed, diep] = [Math.max(...xs) - x0, Math.max(...zs) - z0];
  const raster = Array.from({ length: RASTER ** 2 }, (_, i): Punt =>
    [x0 + (((i % RASTER) + 0.5) / RASTER) * breed, z0 + ((Math.floor(i / RASTER) + 0.5) / RASTER) * diep]);
  const plekken = raster.filter((plek) => ligtOp(plek, ringen));
  return plekken.filter(nat).length > plekken.length * NAT;
}

/** Maakt van de kaart stukken vloer. Van een viaduct geeft de kaart geen hoogte; alleen bruggen over water komen mee. */
export const leesKaart = (stukken: readonly Kaartstuk[], midden: Coordinaat): Gronddeel[] => voltooi(werkLeesKaart(stukken, midden));

/** Hetzelfde in kleine hapjes, voor onderweg. */
export function* werkLeesKaart(stukken: readonly Kaartstuk[], midden: Coordinaat): Werk<Gronddeel[]> {
  const naar = maakProjectie(midden);
  const vlakken = yield* verzamel(stukken, HAP, (stuk) => {
    const groep = GROEP[stuk.laag ?? 'weg'];
    const ringen = stuk.randen.map((rand) => ringVan(rand, naar)).filter((ring) => ring.length > 2);
    return groep && ringen[0] && stuk.hoogte >= 0 && stuk.functie !== GEEN_GROND ? [{ stuk, groep, ringen }] : [];
  });
  const leesWater = maakWaterdiepte(midden);
  const water = vlakken.filter(({ groep, stuk }) => groep === 'water' && stuk.hoogte === 0);
  const delen = yield* verzamel(vlakken, HAP, ({ stuk: { elders, ...stuk }, groep, ringen }): Gronddeel[] => {
    const boven = stuk.hoogte > 0;
    // Een muur op een brug is de stenen rand onder de leuning: ongeveer 0,4 meter breed en gelijk met de stoep (AHN).
    const isWeg = groep === 'weg' || groep === 'eiland' || groep === 'muur';
    if (boven && !(isWeg && ligtBoven(ringen, water))) return [];
    const verfijnd = GROF.test(stuk.oppervlak ?? '') ? null : stuk.oppervlak;
    const kenmerken = { groep, functie: stuk.functie, voorkomen: stuk.oppervlak, verfijnd };
    const soort = grondsoort({ ...kenmerken, oppervlak: Math.abs(oppervlak(ringen[0]!)) });
    const vloer = { ...soort, ...(elders && { elders: STRAAL_M + DOORLOOP_M }) };
    if (vloer.peil === 'water') return leesWater(ringen).map((stuk) => ({ ...vloer, ...stuk }));
    return [{ ...vloer, ringen, ...(boven && { brug: true as const }) }];
  });
  const gekleurd = kleurPleinen(delen, midden);
  yield;
  return kleurStationsbuurt(gekleurd, midden);
}
