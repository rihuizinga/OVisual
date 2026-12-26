import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { groepeer, leesRegel, SOORT_VAN, type HaltePaal } from './groepeer.ts';

/**
 * Maakt de lijst met bus-, tram- en metrohaltes uit de landelijke dienstregeling.
 * Gebruik: npm run haltes -- pad/naar/gtfs-nl.zip (van https://gtfs.ovapi.nl/nl/gtfs-nl.zip).
 */
const zip = process.argv[2];
if (!zip) throw new Error('Geef het pad naar gtfs-nl.zip mee');

/** Geeft van elke regel de gevraagde kolommen. */
async function lees(bestand: string, kolommen: string[], perRij: (waarden: string[]) => void) {
  const regels = createInterface({ input: spawn('unzip', ['-p', zip!, bestand]).stdout });
  let plekken: number[] | null = null;
  for await (const regel of regels) {
    const waarden = leesRegel(regel);
    if (plekken) perRij(plekken.map((plek) => waarden[plek] ?? ''));
    else plekken = kolommen.map((kolom) => waarden.map((naam) => naam.replace('\uFEFF', '')).indexOf(kolom));
  }
}

const soortVanLijn = new Map<string, string>();
await lees('routes.txt', ['route_id', 'route_type'], ([id, type]) => {
  const soort = SOORT_VAN[type!];
  if (soort) soortVanLijn.set(id!, soort);
});
const lijnVanRit = new Map<string, string>();
await lees('trips.txt', ['route_id', 'trip_id'], ([lijn, rit]) => {
  if (soortVanLijn.has(lijn!)) lijnVanRit.set(rit!, lijn!);
});
const palen = new Map<string, HaltePaal>();
await lees('stops.txt', ['stop_id', 'stop_name', 'stop_lat', 'stop_lon'], ([id, naam, lat, lng]) => {
  palen.set(id!, { naam: naam!, lat: Number(lat), lng: Number(lng), lijnen: new Map() });
});
await lees('stop_times.txt', ['trip_id', 'stop_id'], ([id, stop]) => {
  const lijn = lijnVanRit.get(id!);
  if (lijn) palen.get(stop!)?.lijnen.set(lijn, soortVanLijn.get(lijn)!);
});

const haltes = groepeer([...palen.values()]);
writeFileSync('server/haltes/haltes.json', `[\n${haltes.map((halte) => JSON.stringify(halte)).join(',\n')}\n]\n`);
console.log(`${haltes.length} haltes`);
