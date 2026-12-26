import type { Coordinaat, Plattegrond } from '../../src/services/ov/types.ts';
import { metCache } from '../cache.ts';
import { haalStations } from '../ns/stations.ts';
import { maakLijnstukken, rijenBij } from '../osm/looppaden.ts';
import { zoekOpgangen } from '../osm/opgangen.ts';
import { nummersBij, perronniveau } from '../osm/spoornummers.ts';
import { bepaalVerdiepingen, type Padnet } from '../osm/verdiepingen.ts';

/** Basisregistratie Grootschalige Topografie: openbare kaart van de overheid. */
const BGT = 'https://api.pdok.nl/lv/bgt/ogc/v1/collections';
export const STRAAL = { lat: 0.0032, lng: 0.005 };

type Soort = Plattegrond['sporen'][number]['soort'];
type Punt = [number, number];

export interface BgtObject {
  geometry:
    | { type: 'LineString'; coordinates: Punt[] }
    | { type: 'Polygon'; coordinates: Punt[][] }
    | { type: 'MultiPolygon'; coordinates: Punt[][][] };
  properties: {
    type?: string;
    functie?: string;
    plus_type?: string | null;
    relatieve_hoogteligging: number;
    eind_registratie: string | null;
    termination_date: string | null;
  };
}

async function haalObjecten(collectie: string, { lat, lng }: Coordinaat): Promise<BgtObject[]> {
  const vraag = new URLSearchParams({
    f: 'json',
    limit: '1000',
    datetime: `${new Date().toISOString().slice(0, 19)}Z`,
    bbox: [lng - STRAAL.lng, lat - STRAAL.lat, lng + STRAAL.lng, lat + STRAAL.lat].join(','),
  });
  const antwoord = await fetch(`${BGT}/${collectie}/items?${vraag}`, { signal: AbortSignal.timeout(25_000) });
  if (!antwoord.ok) throw new Error(`PDOK antwoordde met status ${antwoord.status}`);
  const { features } = (await antwoord.json()) as { features: BgtObject[] };
  return features.filter(({ properties: p }) => !p.eind_registratie && !p.termination_date);
}

const omgekeerd = (punten: Punt[]): Punt[] =>
  punten.map(([lng, lat]) => [Number(lat.toFixed(6)), Number(lng.toFixed(6))]);

/** Buitenranden van een object; gaten laten we weg. */
function vlakkenVan({ geometry }: BgtObject): Punt[][] {
  if (geometry.type === 'LineString') return [];
  const delen = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
  return delen.flatMap(([rand]) => (rand ? [omgekeerd(rand)] : []));
}

function soortSpoor({ functie, relatieve_hoogteligging: hoogte }: BgtObject['properties']): Soort | null {
  if (functie === 'trein') return 'trein';
  if (functie === 'tram') return 'tram';
  // De kaart noemt metro ook "sneltram"; onder de grond gaan we uit van metro.
  if (functie === 'sneltram') return hoogte < 0 ? 'metro' : 'tram';
  return null;
}

function kwadraatAfstand([lat, lng]: Punt, [a, b]: Punt, [c, d]: Punt): number {
  const breedte = 0.61; // Een lengtegraad is in Nederland korter dan een breedtegraad.
  const [px, py, qx, qy] = [(b - lng) * breedte, a - lat, (d - lng) * breedte, c - lat];
  const [dx, dy] = [qx - px, qy - py];
  const t = Math.max(0, Math.min(1, -(px * dx + py * dy) / (dx * dx + dy * dy || 1)));
  return (px + t * dx) ** 2 + (py + t * dy) ** 2;
}

/** Ongeveer 40 meter: trappen verder weg horen bij de straat, niet bij het station. */
const BIJ_PERRON = 0.00036 ** 2;

function ligtBij(vlak: Punt[], perrons: Punt[][]): boolean {
  return perrons.some((rand) =>
    rand.some((punt, i) => i > 0 && kwadraatAfstand(vlak[0]!, rand[i - 1]!, punt) < BIJ_PERRON),
  );
}

/** Een perron hoort bij het soort spoor dat er het dichtst langs ligt. */
function soortPerron(vlak: Punt[], hoogte: number, sporen: Plattegrond['sporen']): Soort {
  let beste: { soort: Soort; afstand: number } = { soort: 'trein', afstand: Infinity };
  for (const spoor of sporen) {
    if ((spoor.hoogte < 0) !== (hoogte < 0)) continue;
    for (let i = 1; i < spoor.lijn.length; i++) {
      for (const punt of vlak) {
        const afstand = kwadraatAfstand(punt, spoor.lijn[i - 1]!, spoor.lijn[i]!);
        if (afstand < beste.afstand) beste = { soort: spoor.soort, afstand };
      }
    }
  }
  return beste.soort;
}

interface Bronnen {
  spoor: BgtObject[];
  kunstwerk: BgtObject[];
  weg: BgtObject[];
  installatie: BgtObject[];
  bouwwerk: BgtObject[];
}

type Kaartdeel = Omit<Plattegrond, 'nummers' | 'opgangen'>;

export function maakPlattegrond(station: Coordinaat, { spoor, kunstwerk, weg, installatie, bouwwerk }: Bronnen): Kaartdeel {
  const sporen = spoor.flatMap((object) => {
    const soort = soortSpoor(object.properties);
    if (!soort || object.geometry.type !== 'LineString') return [];
    return [{ soort, hoogte: object.properties.relatieve_hoogteligging, lijn: omgekeerd(object.geometry.coordinates) }];
  });
  const metHoogte = (object: BgtObject) =>
    vlakkenVan(object).map((vlak) => ({ hoogte: object.properties.relatieve_hoogteligging, vlak }));
  const perrons = kunstwerk
    .filter(({ properties }) => properties.type === 'perron')
    .flatMap(metHoogte)
    .map((perron) => ({ ...perron, soort: soortPerron(perron.vlak, perron.hoogte, sporen) }));
  const randen = perrons.map(({ vlak }) => vlak);
  return {
    station,
    sporen,
    perrons,
    trappen: [
      ...weg.filter(({ properties }) => properties.functie === 'voetpad op trap'),
      ...installatie.filter(({ properties }) => properties.plus_type === 'toegangstrap'),
    ]
      .flatMap(metHoogte)
      .filter(({ vlak }) => vlak.length > 0 && ligtBij(vlak, randen)),
    kappen: bouwwerk
      .filter(({ properties }) => properties.type === 'overkapping')
      .flatMap(metHoogte)
      .filter(({ vlak }) => vlak.length > 0 && ligtBij(vlak, randen))
      .map(({ vlak }) => ({ vlak })),
  };
}

export function treinsporen({ sporen }: Pick<Plattegrond, 'sporen'>): Coordinaat[][] {
  return sporen.filter(({ soort }) => soort === 'trein').map(({ lijn }) => lijn.map(([lat, lng]) => ({ lat, lng })));
}

/** Alleen de treinsporen bij een station, voor als de rest van de plattegrond niet nodig is. */
export async function haalTreinsporen(plek: Coordinaat): Promise<Coordinaat[][]> {
  const kaart = maakPlattegrond(plek, { spoor: await haalObjecten('spoor', plek), kunstwerk: [], weg: [], installatie: [], bouwwerk: [] });
  return treinsporen({ sporen: kaart.sporen.filter(({ hoogte }) => hoogte >= 0) });
}

export function maakPadnet(kaart: Pick<Plattegrond, 'station' | 'sporen' | 'perrons' | 'nummers'>): Padnet {
  const perrons = kaart.perrons.filter(({ soort }) => soort === 'trein').map(({ vlak }) => vlak);
  return bepaalVerdiepingen(maakLijnstukken(rijenBij(kaart.station, STRAAL)), treinsporen(kaart), perrons, perronniveau(kaart.nummers));
}

export const haalPlattegrond = metCache(async (code): Promise<Plattegrond | null> => {
  const station = (await haalStations()).find((kandidaat) => kandidaat.code === code);
  if (!station || station.land !== 'NL') return null;
  const plek = { lat: station.lat, lng: station.lng };
  const [spoor, kunstwerk, weg, installatie, bouwwerk] = await Promise.all([
    haalObjecten('spoor', plek),
    haalObjecten('kunstwerkdeel_vlak', plek),
    haalObjecten('wegdeel', plek),
    haalObjecten('gebouwinstallatie', plek),
    haalObjecten('overigbouwwerk', plek),
  ]);
  const kaart = maakPlattegrond(plek, { spoor, kunstwerk, weg, installatie, bouwwerk });
  const perrons = kaart.perrons.filter(({ soort }) => soort === 'trein').map(({ vlak }) => vlak);
  const nummers = nummersBij(plek, STRAAL);
  return { ...kaart, nummers, opgangen: zoekOpgangen(maakPadnet({ ...kaart, nummers }), perrons, perronniveau(nummers)) };
}, 24 * 60 * 60 * 1000, 100);
