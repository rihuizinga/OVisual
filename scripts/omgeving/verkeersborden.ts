import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { runnerImport } from 'vite';
import { pakUit } from '../../src/lib/wegen/inpakken.ts';
import kaart from '../../src/services/omgeving/kaarten/DT.json' with { type: 'json' };
import centrum from '../../src/services/omgeving/kaarten/DT-centrum.json' with { type: 'json' };
import noord from '../../src/services/omgeving/kaarten/DT-noord.json' with { type: 'json' };
import spullen from '../../src/services/omgeving/centrum/DT.json' with { type: 'json' };

/**
 * Zet de verkeersborden van Delft op hun echte plek: `node scripts/omgeving/verkeersborden.ts`.
 * Draai dit na `verreKaart.ts`, `noordKaart.ts` en `verreSpullen.ts`: borden komen op de grond en aan de lantaarns uit die bestanden.
 */
const BORDEN = 'https://data.ndw.nu/api/rest/static-road-data/traffic-signs/v4/current-state?countyCode=GM0503';
const WEGEN = 'https://service.pdok.nl/rws/nationaal-wegenbestand-wegen/wfs/v1_0';
const wortel = fileURLToPath(new URL('../../', import.meta.url));
const { station: { lat, lng } } = kaart.plattegrond;
/** Het hele stuk stad dat de app kent, in graden rond het station. */
const VAK = [lat - 0.0075, lng - 0.0092, lat + 0.0125, lng + 0.0082];

async function haal<T>(adres: string): Promise<T[]> {
  const antwoord = await fetch(adres);
  if (!antwoord.ok) throw new Error(`${new URL(adres).host} gaf fout ${antwoord.status}`);
  return ((await antwoord.json()) as { features: T[] }).features;
}

interface Wegvak {
  properties: { wvkId: number };
  geometry: { type: string; coordinates: unknown };
}

const vraag = new URLSearchParams({
  service: 'WFS', version: '2.0.0', request: 'GetFeature', typeNames: 'wegvakken', outputFormat: 'application/json',
  srsName: 'EPSG:4326', bbox: `${VAK.join()},urn:ogc:def:crs:EPSG::4326`,
});
const wegen = (await haal<Wegvak>(`${WEGEN}?${vraag}`)).map(({ properties, geometry: { type, coordinates } }) => {
  const lijn = (type === 'LineString' ? coordinates : (coordinates as unknown[])[0]) as [number, number][];
  return { id: properties.wvkId, lijn: lijn.map(([x, y]) => [y, x]) };
});
const borden = await haal<unknown>(BORDEN);

const samen: Record<string, number[][]> = {};
for (const lijst of [kaart.spullen, spullen.spullen, noord.spullen] as Record<string, number[][]>[]) {
  for (const [soort, plekken] of Object.entries(lijst)) samen[soort] = [...(samen[soort] ?? []), ...plekken];
}
const grond = [kaart, centrum, noord].flatMap((bestand) => {
  const { wegdelen, terrein } = pakUit(bestand.grond as unknown as Parameters<typeof pakUit>[0]);
  return [...wegdelen, ...terrein];
});

/** De regels voor de plek staan bij de app zelf; die code gebruikt de korte namen van Vite. */
type Plaats = { maakBordpalen: (opzet: unknown, midden: { lat: number; lng: number }) => unknown[][] };
const { module: plaats } = await runnerImport<Plaats>(`${wortel}src/lib/3d/omgeving/straatbeeld/plaats/index.ts`, {
  root: wortel, configFile: false, logLevel: 'error', resolve: { alias: { '@': `${wortel}src` } },
});
const palen = plaats.maakBordpalen({ borden, wegen, grond, spullen: samen }, { lat, lng });
const inhoud = JSON.stringify({
  bron: 'Verkeersborden: Nationaal Dataportaal Wegverkeer (NDW), open data. Richting van de weg: Nationaal Wegenbestand, Rijkswaterstaat.',
  opgehaald: new Date().toISOString().slice(0, 10),
  palen,
});
const map = new URL('../../src/services/omgeving/straatbeeld/', import.meta.url);
mkdirSync(map, { recursive: true });
writeFileSync(new URL('DT.json', map), `${inhoud}\n`);
const aantal = palen.reduce((som, [, , , eraan]) => som + (eraan as unknown[]).length, 0);
console.log(`${palen.length} palen met ${aantal} borden, ${Math.round(gzipSync(inhoud).length / 1000)} kB ingepakt`);
process.exit(0);
