import type { Coordinaat } from '../../services/ov/types';

type Kaartpunt = [number, number];

export type Wegsoort = 'fietspad' | 'straat' | 'drukke weg' | 'parkeervak' | 'voetgebied';

/** Waar het wegdek van gemaakt is; `null` als de kaart het niet weet. */
export type Verharding = 'asfalt' | 'beton' | 'klinkers' | 'betonstenen' | 'tegels' | 'sierbestrating' | 'grasklinkers' | 'onverhard';

/** Stuk weg van de overheidskaart (BGT, laag `wegdeel`), klein genoeg om naar een telefoon te sturen. */
export interface Wegvlak {
  soort: Wegsoort | 'trambaan';
  verharding: Verharding | null;
  /** Verdieping: 0 is straat, 1 een brug of viaduct. */
  hoogte: number;
  /** Rand als breedtegraad en lengtegraad; volgende randen zijn gaten. */
  randen: Kaartpunt[][];
}

/** Zo levert PDOK een wegdeel. Dezelfde laag haalt de server al op voor de trappen van de plattegrond. */
export interface Wegobject {
  geometry:
    | { type: 'LineString'; coordinates: Kaartpunt[] }
    | { type: 'Polygon'; coordinates: Kaartpunt[][] }
    | { type: 'MultiPolygon'; coordinates: Kaartpunt[][][] };
  properties: {
    functie?: string;
    fysiek_voorkomen?: string | null;
    plus_fysiek_voorkomen?: string | null;
    relatieve_hoogteligging: number;
  };
}

/** Wat hier niet in staat, zoals spoorbaan, snelweg en trap, is verboden voor fietsers. */
const SOORTEN: Record<string, Wegvlak['soort']> = {
  fietspad: 'fietspad',
  'rijbaan lokale weg': 'straat',
  woonerf: 'straat',
  inrit: 'straat',
  'rijbaan regionale weg': 'drukke weg',
  parkeervlak: 'parkeervak',
  voetpad: 'voetgebied',
  voetgangersgebied: 'voetgebied',
  'OV-baan': 'trambaan',
};

const VERHARDINGEN: Record<string, Verharding> = {
  asfalt: 'asfalt',
  cementbeton: 'beton',
  'beton element': 'beton',
  'gebakken klinkers': 'klinkers',
  betonstraatstenen: 'betonstenen',
  tegels: 'tegels',
  sierbestrating: 'sierbestrating',
  grasklinkers: 'grasklinkers',
  grind: 'onverhard',
  gravel: 'onverhard',
  boomschors: 'onverhard',
  zand: 'onverhard',
};

function verhardingVan({ fysiek_voorkomen: grof, plus_fysiek_voorkomen: precies }: Wegobject['properties']): Verharding | null {
  return VERHARDINGEN[precies ?? ''] ?? (grof === 'onverhard' ? 'onverhard' : null);
}

const METER_PER_GRAAD = 111_320;
/** Punten die minder uitsteken dan dit laten we weg. */
const FIJN_M = 0.12;

function vereenvoudig(punten: Kaartpunt[], breedte: number): Kaartpunt[] {
  if (punten.length < 3) return punten;
  const [[a, b], [c, d]] = [punten[0]!, punten.at(-1)!];
  const [dy, dx] = [(c - a) * METER_PER_GRAAD, (d - b) * breedte];
  const lengte = Math.hypot(dx, dy);
  let [verst, plek] = [0, 0];
  for (let i = 1; i < punten.length - 1; i++) {
    const [py, px] = [(punten[i]![0] - a) * METER_PER_GRAAD, (punten[i]![1] - b) * breedte];
    const ver = lengte < 0.01 ? Math.hypot(px, py) : Math.abs(px * dy - py * dx) / lengte;
    if (ver > verst) [verst, plek] = [ver, i];
  }
  if (verst < FIJN_M) return [punten[0]!, punten.at(-1)!];
  return [...vereenvoudig(punten.slice(0, plek + 1), breedte).slice(0, -1), ...vereenvoudig(punten.slice(plek), breedte)];
}

/** Vlakken van een kaartobject, met gaten, als breedtegraad en lengtegraad en zonder overbodige punten. */
export function maakRanden({ lat }: Coordinaat, { geometry }: Pick<Wegobject, 'geometry'>): Kaartpunt[][][] {
  if (geometry.type === 'LineString') return [];
  const breedte = METER_PER_GRAAD * Math.cos((lat * Math.PI) / 180);
  const delen = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
  const netjes = (rand: Kaartpunt[]) => rand.map(([lng, graad]): Kaartpunt => [Number(graad.toFixed(6)), Number(lng.toFixed(6))]);
  return delen
    .map(([buiten = [], ...gaten]) => [buiten, ...gaten].map((rand) => vereenvoudig(netjes(rand), breedte)))
    .filter(([buiten]) => buiten!.length > 3)
    .map((randen) => randen.filter((rand) => rand.length > 3));
}

/** Haalt uit de kaart waar je kunt fietsen of met de fiets kunt lopen. Tunnels laten we weg: hun hoogte is onbekend. */
export function maakWegvlakken(station: Coordinaat, objecten: readonly Wegobject[]): Wegvlak[] {
  return objecten.flatMap((object) => {
    const hoogte = object.properties.relatieve_hoogteligging;
    const soort = SOORTEN[object.properties.functie ?? ''];
    if (!soort || hoogte < 0) return [];
    return maakRanden(station, object).map((randen): Wegvlak => ({ soort, verharding: verhardingVan(object.properties), hoogte, randen }));
  });
}
