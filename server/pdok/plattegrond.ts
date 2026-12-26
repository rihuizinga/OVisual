import type { Coordinaat, Opgang, Plattegrond } from '../../src/services/ov/types.ts';
import { metCache } from '../cache.ts';
import { haalStations } from '../ns/stations.ts';
import { maakProjectie } from '../../src/lib/3d/spoor/wereld.ts';
import { metEchteLagen, naarLagenkaart, zonderLegeLagen, type Padbron } from '../osm/lagen.ts';
import { maakLijnstukken, rijenBij } from '../osm/looppaden.ts';
import { zoekOpgangen } from '../osm/opgangen.ts';
import { maakPaden } from '../osm/paden.ts';
import { nummersBij, perronniveau as bekendPerronniveau } from '../osm/spoornummers.ts';
import { bepaalVerdiepingen, type Padnet } from '../osm/verdiepingen.ts';
import { opTijd } from '../opTijd.ts';
import { haalAllePaginas } from './haalPdok.ts';

/** Basisregistratie Grootschalige Topografie: openbare kaart van de overheid. */
const BGT = 'https://api.pdok.nl/lv/bgt/ogc/v1/collections';
const SNEL = { pogingen: 3, wachttijdMs: 9_000 };
/** De wegenlaag doet er vaak 10 tot 30 seconden over en bevat voor ons alleen trappen. */
export const TRAAG = { pogingen: 3, wachttijdMs: 45_000 };
const WACHT_OP_WEGEN_MS = 3_000;
const DAG_MS = 24 * 60 * 60 * 1000;
export const STRAAL = { lat: 0.0032, lng: 0.005 };

type Soort = Plattegrond['sporen'][number]['soort'];
type Punt = [number, number];

export interface BgtObject {
  id?: string;
  geometry:
    | { type: 'LineString'; coordinates: Punt[] }
    | { type: 'Polygon'; coordinates: Punt[][] }
    | { type: 'MultiPolygon'; coordinates: Punt[][][] };
  properties: {
    type?: string;
    functie?: string;
    plus_type?: string | null;
    fysiek_voorkomen?: string | null;
    plus_fysiek_voorkomen?: string | null;
    relatieve_hoogteligging: number;
    eind_registratie: string | null;
    termination_date: string | null;
  };
}

type Kaartvak = [west: number, zuid: number, oost: number, noord: number];

export const haalObjecten = (collectie: string, { lat, lng }: Coordinaat, geduld = SNEL): Promise<BgtObject[]> =>
  haalVak(collectie, [lng - STRAAL.lng, lat - STRAAL.lat, lng + STRAAL.lng, lat + STRAAL.lat], geduld);

/** Alles wat een vak op de kaart raakt, ook als het erbuiten verdergaat. */
export async function haalVak(collectie: string, vak: Kaartvak, geduld = SNEL): Promise<BgtObject[]> {
  const vraag = new URLSearchParams({
    f: 'json',
    limit: '1000',
    datetime: `${new Date().toISOString().slice(0, 19)}Z`,
    bbox: vak.join(','),
  });
  const features = await haalAllePaginas<BgtObject>(`${BGT}/${collectie}/items?${vraag}`, geduld);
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

type Kaartdeel = Omit<Plattegrond, 'nummers' | 'opgangen' | 'paden' | 'perronniveau'>;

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

type Netkaart = Pick<Plattegrond, 'station' | 'sporen' | 'perrons' | 'nummers'>;

const treinperrons = ({ perrons }: Pick<Plattegrond, 'perrons'>) => perrons.filter(({ soort }) => soort === 'trein');

/** Verdieping van de treinperrons. OpenStreetMap noemt vaak 0 als niemand iets invulde; de BGT weet zeker of ze onder de grond liggen. */
function perronniveauUitBron({ perrons, nummers }: Pick<Plattegrond, 'perrons' | 'nummers'>): number {
  const hoogtes = treinperrons({ perrons }).map(({ hoogte }) => hoogte).sort((a, b) => a - b);
  const ondergronds = hoogtes.length > 0 && hoogtes.at(-1)! < 0;
  const bekend = bekendPerronniveau(nummers);
  return ondergronds && bekend >= 0 ? hoogtes[Math.floor(hoogtes.length / 2)]! : bekend;
}

const padbron = (kaart: Netkaart, niveau: number): Padbron => ({
  station: kaart.station,
  perrons: treinperrons(kaart).map(({ vlak }) => vlak),
  treinsporen: treinsporen(kaart),
  perronniveau: niveau,
});

/** Het looppadennet met de verdieping van de perrons erin. */
export function maakPadnet(kaart: Netkaart): { net: Padnet; perronniveau: number } {
  const niveau = perronniveauUitBron(kaart);
  // Een pad boven een spoor in een tunnel ligt gewoon op straat.
  const sporen = niveau < 0 ? kaart.sporen.filter(({ hoogte }) => hoogte >= 0) : kaart.sporen;
  const vlakken = treinperrons(kaart).map(({ vlak }) => vlak);
  const net = bepaalVerdiepingen(maakLijnstukken(rijenBij(kaart.station, STRAAL)), treinsporen({ sporen }), vlakken, niveau);
  const naar = maakProjectie(kaart.station);
  return zonderLegeLagen(metEchteLagen(net, naar, naarLagenkaart(padbron(kaart, niveau), naar)), niveau);
}

export async function plekVan(code: string): Promise<Coordinaat | null> {
  const station = (await haalStations()).find((kandidaat) => kandidaat.code === code);
  return station?.land === 'NL' ? { lat: station.lat, lng: station.lng } : null;
}

const haalBasis = metCache(async (code) => {
  const plek = await plekVan(code);
  if (!plek) return null;
  const [spoor, kunstwerk, installatie, bouwwerk] = await Promise.all(
    ['spoor', 'kunstwerkdeel_vlak', 'gebouwinstallatie', 'overigbouwwerk'].map((laag) => haalObjecten(laag, plek)),
  );
  return { plek, spoor: spoor!, kunstwerk: kunstwerk!, installatie: installatie!, bouwwerk: bouwwerk! };
}, DAG_MS, 40);

/** Alle wegdelen van de kaart; de plattegrond en het wegdek delen dit antwoord. */
export const haalWegen = metCache(async (code) => {
  const plek = await plekVan(code);
  return plek ? haalObjecten('wegdeel', plek, TRAAG) : [];
}, DAG_MS, 40);

/** Van perrons onder de grond gaan trappen altijd omhoog; "omlaag" is daar een fout in de bron. */
export function betrouwbareOpgangen(opgangen: Opgang[], perrons: Pick<Plattegrond['perrons'][number], 'hoogte'>[]): Opgang[] {
  const ondergronds = perrons.length > 0 && perrons.every(({ hoogte }) => hoogte < 0);
  return ondergronds ? opgangen.filter(({ richting }) => richting === 'omhoog') : opgangen;
}

/** Alles wat we uit de looppaden afleiden. */
export function looplagen(
  kaart: Netkaart, { net, perronniveau } = maakPadnet(kaart),
): Pick<Plattegrond, 'opgangen' | 'paden' | 'perronniveau'> {
  const perrons = treinperrons(kaart);
  const vlakken = perrons.map(({ vlak }) => vlak);
  return {
    opgangen: betrouwbareOpgangen(zoekOpgangen(net, vlakken, perronniveau), perrons),
    paden: maakPaden(net, padbron(kaart, perronniveau)),
    perronniveau,
  };
}

/** Plattegrond zonder de trage wegenlaag, met het looppadennet. Dat net kost veel rekentijd, dus we maken het één keer per station. */
const haalZonderWegen = metCache(async (code) => {
  const basis = await haalBasis(code);
  if (!basis) return null;
  const { plek, ...bronnen } = basis;
  const kaart = { ...maakPlattegrond(plek, { ...bronnen, weg: [] }), nummers: nummersBij(plek, STRAAL) };
  const padnet = maakPadnet(kaart);
  return { plattegrond: { ...kaart, ...looplagen(kaart, padnet) } satisfies Plattegrond, padnet };
}, DAG_MS, 40);

/** Het looppadennet van een station, voor looproutes. */
export const haalPadnet = async (code: string) => (await haalZonderWegen(code))?.padnet ?? null;

const haalCompleet = metCache(async (code): Promise<Plattegrond | null> => {
  const [weg, basis, zonder] = await Promise.all([haalWegen(code), haalBasis(code), haalZonderWegen(code)]);
  if (!basis || !zonder) return null;
  // De wegenlaag voegt alleen trappen toe.
  const { plek, ...bronnen } = basis;
  return { ...zonder.plattegrond, trappen: maakPlattegrond(plek, { ...bronnen, weg }).trappen };
}, DAG_MS, 100);

/** Laat de reiziger niet wachten op de trage wegenlaag; die is er bij een volgend bezoek wel. */
export async function haalPlattegrond(code: string): Promise<Plattegrond | null> {
  const compleet = haalCompleet(code);
  const zonder = await haalZonderWegen(code);
  return (await opTijd(compleet, WACHT_OP_WEGEN_MS)) ?? zonder?.plattegrond ?? null;
}
