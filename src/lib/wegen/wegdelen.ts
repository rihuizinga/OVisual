export type Kaartpunt = [number, number];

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
    /** Zo heet de functie bij water, muren en bouwwerken. */
    type?: string;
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

/** Haalt uit de kaart waar je kunt fietsen of met de fiets kunt lopen. Tunnels laten we weg: hun hoogte is onbekend. */
export function maakWegvlakken(objecten: readonly Wegobject[]): Wegvlak[] {
  return objecten.flatMap(({ geometry, properties }) => {
    const hoogte = properties.relatieve_hoogteligging;
    const soort = SOORTEN[properties.functie ?? ''];
    if (!soort || hoogte < 0 || geometry.type === 'LineString') return [];
    const delen = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
    const verharding = verhardingVan(properties);
    const omgedraaid = (rand: Kaartpunt[]) => rand.map(([lng, lat]): Kaartpunt => [lat, lng]);
    return delen.map((deel): Wegvlak => ({ soort, verharding, hoogte, randen: deel.map(omgedraaid) }));
  });
}
