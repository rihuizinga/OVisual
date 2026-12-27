import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { haalStations } from '../../server/ns/stations.ts';
import { haalVoorzieningen } from '../../server/ns/voorzieningen.ts';
import { haalPlattegrond } from '../../server/pdok/plattegrond.ts';

/**
 * Haalt de kaart van elk Nederlands station op, rustig één voor één, voor de startpunten op de kaart. Gebruik:
 * `node scripts/omgeving/startstations.ts <map>` en daarna `STARTKAARTEN=<map> npx vitest run startstations`: die kijkt op elk station
 * of je er kunt staan en schrijft `startstations.json`. Afgebroken? Draai het nog eens; wat er al is, blijft staan.
 */
const RUST_MS = 1000;
const map = process.argv[2];
if (!map) throw new Error('Geef een map voor de kaarten');
mkdirSync(map, { recursive: true });
const stations = (await haalStations()).filter(({ land }) => land === 'NL');
writeFileSync(join(map, '_stations.json'), JSON.stringify(stations));
for (const { code } of stations) {
  const bestand = join(map, `${code}.json`);
  if (existsSync(bestand)) continue;
  try {
    writeFileSync(bestand, JSON.stringify({ plattegrond: await haalPlattegrond(code), voorzieningen: await haalVoorzieningen(code) }));
  } catch (fout) {
    console.log(`${code}: ${String(fout)}`);
  }
  await new Promise((klaar) => setTimeout(klaar, RUST_MS));
}
process.exit(0);
