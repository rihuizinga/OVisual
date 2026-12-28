import { readFileSync, writeFileSync } from 'node:fs';
import { haalVak, TRAAG, type BgtObject } from '../../server/pdok/plattegrond.ts';
import { maakProjectie } from '../../src/lib/3d/spoor/wereld.ts';
import { pakUit, type IngepakteGrond } from '../../src/lib/wegen/inpakken.ts';
import { stadsdelen } from '../../src/services/omgeving/stadsdelen.ts';

/** Wat de scripts voor heel Delft delen: de kaartstukken, en vragen aan het Kadaster en Mapillary in kleine vakken. */
export const MAP = new URL('../../src/services/omgeving/', import.meta.url);
export const leesJson = <T>(naam: string): T => JSON.parse(readFileSync(new URL(naam, MAP), 'utf8')) as T;
export const schrijfJson = (naam: string, inhoud: unknown) => writeFileSync(new URL(naam, MAP), `${JSON.stringify(inhoud)}\n`);

const station = leesJson<{ plattegrond: { station: { lat: number; lng: number } } }>('kaarten/DT.json').plattegrond.station;
export const midden = { lat: station.lat, lng: station.lng };
export const naar = maakProjectie(midden);
type Punt = readonly [number, number];

/** De grond van elk stuk, en het bestand waar de spullen van dat stuk in staan. Het station gaat voor. */
const STUKKEN = [
  { grond: 'kaarten/DT.json', spullen: 'kaarten/DT.json' },
  { grond: 'kaarten/DT-centrum.json', spullen: 'centrum/DT.json' },
  ...stadsdelen('DT').map(({ naam }) => ({ grond: `kaarten/DT-${naam}.json`, spullen: `kaarten/DT-${naam}.json` })),
];

function maakVlak(randen: readonly (readonly (readonly [number, number])[])[]) {
  const ringen = randen.map((rand) => rand.map(([lat, lng]) => naar([lat, lng])));
  const [xs, zs] = [ringen[0]!.map(([x]) => x), ringen[0]!.map(([, z]) => z)];
  const [x1, x2, z1, z2] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  return ([x, z]: Punt) => {
    if (x < x1 || x > x2 || z < z1 || z > z2) return false;
    let binnen = false;
    for (const ring of ringen) {
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [[ax, az], [bx, bz]] = [ring[i]!, ring[j]!];
        if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) binnen = !binnen;
      }
    }
    return binnen;
  };
}

/** Per stuk: waar je op straat kunt staan, dus niet in het water, in een huis of op de rijbaan. */
export const stukken = STUKKEN.map(({ grond, spullen }) => {
  const { wegdelen, terrein } = pakUit(leesJson<{ grond: IngepakteGrond }>(grond).grond);
  const vast = [
    ...wegdelen.filter(({ hoogte, functie }) => hoogte === 0 && !/^(rijbaan|OV-baan|spoorbaan)/.test(functie ?? '')),
    ...terrein.filter(({ hoogte, laag }) => hoogte === 0 && ['begroeid', 'onbegroeid', 'eiland'].includes(laag)),
  ].map(({ randen }) => maakVlak(randen));
  return { bestand: spullen, erop: (plek: Punt) => vast.some((ligt) => ligt(plek)) };
});

/** Het hele gebied, in graden om het station. */
const [WEST, ZUID, OOST, NOORD] = [midden.lng - 0.0195, midden.lat - 0.0085, midden.lng + 0.014, midden.lat + 0.0165];
const [BREED, HOOG] = [0.0068, 0.005];
const TEGELIJK = 4;

/** Alles in het gebied, een paar vakken tegelijk en elk ding één keer. */
type Vak = [west: number, zuid: number, oost: number, noord: number];
async function overal<T extends { id?: string | number }>(haal: (vak: Vak) => Promise<readonly T[]>): Promise<T[]> {
  const vakken: Vak[] = [];
  for (let x = WEST; x < OOST; x += BREED) for (let y = ZUID; y < NOORD; y += HOOG) vakken.push([x, y, x + BREED, y + HOOG]);
  const uit = new Map<string, T>();
  await Promise.all(Array.from({ length: TEGELIJK }, async () => {
    for (let vak = vakken.pop(); vak; vak = vakken.pop()) for (const een of await haal(vak)) uit.set(String(een.id), een);
  }));
  // Op nummer, zodat dezelfde kaart altijd hetzelfde bestand geeft.
  return [...uit].sort(([a], [b]) => (a < b ? -1 : 1)).map(([, een]) => een);
}

export const uitBgt = (laag: string): Promise<BgtObject[]> => overal((vak) => haalVak(laag, vak, TRAAG));

export interface Fotoding {
  id: string;
  object_value: string;
  /** Waar het ding heen kijkt, in graden. */
  aligned_direction?: number;
  geometry: { coordinates: [lng: number, lat: number] };
  last_seen_at: string;
}

/** Dingen die Mapillary op straatfoto's herkende. De toegangssleutel hoort bij de omgeving; hier staat hij niet. */
export const uitMapillary = (soorten: string): Promise<Fotoding[]> => overal(async (vak) => {
  const velden = 'id,object_value,aligned_direction,geometry,last_seen_at';
  const bbox = vak.map((een) => een.toFixed(6)).join();
  const vraag = new URLSearchParams({ fields: velden, object_values: soorten, bbox, limit: '1000' });
  const antwoord = await fetch(`https://graph.mapillary.com/map_features?${vraag}`);
  if (!antwoord.ok) throw new Error(`Mapillary gaf fout ${antwoord.status}`);
  return ((await antwoord.json()) as { data: Fotoding[] }).data;
});
