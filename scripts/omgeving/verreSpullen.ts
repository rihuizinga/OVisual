import { writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { LAGEN, leesSpullen } from '../../server/pdok/buitenspullen.ts';
import { haalObjecten, plekVan, STRAAL, TRAAG } from '../../server/pdok/plattegrond.ts';
import type { Buitenspullen } from '../../src/lib/3d/omgeving/spullen/typen.ts';

/**
 * Bomen, lantaarns en bankjes van een centrum dat verder ligt dan de stationskaart reikt: `node scripts/omgeving/verreSpullen.ts DT 1`.
 * Het getal is hoeveel kaartvakken naar het noorden (min: zuiden) we meenemen. Wat al in het stationsbestand staat, laten we weg.
 */
const code = (process.argv[2] ?? '').toUpperCase();
const vakken = Number(process.argv[3] ?? 1);
if (!/^[A-Z]{1,7}$/.test(code) || !Number.isInteger(vakken) || vakken === 0) {
  throw new Error('Geef een code en een aantal vakken, zoals DT 1');
}
const station = await plekVan(code);
if (!station) throw new Error('Dit station ken ik niet');

const kant = Math.sign(vakken);
const grens = station.lat + kant * STRAAL.lat;
const uit: Buitenspullen = {};
for (let i = 1; i <= Math.abs(vakken); i++) {
  const plek = { lat: station.lat + kant * i * 2 * STRAAL.lat, lng: station.lng };
  // Na elkaar: de bron is van iedereen.
  for (const laag of Object.keys(LAGEN)) leesSpullen(laag, await haalObjecten(laag, plek, TRAAG), uit);
}
let aantal = 0;
for (const [soort, plekken] of Object.entries(uit)) {
  const uniek = new Map(plekken.filter(([lat]) => (lat - grens) * kant > 0).map((plek) => [plek.join(), plek]));
  uit[soort as keyof Buitenspullen] = [...uniek.values()];
  aantal += uniek.size;
}
const bron = 'Kaart: BGT, Kadaster via PDOK, CC BY 4.0.';
const inhoud = JSON.stringify({ bron, opgehaald: new Date().toISOString().slice(0, 10), spullen: uit });
writeFileSync(new URL(`../../src/services/omgeving/centrum/${code}.json`, import.meta.url), `${inhoud}\n`);
console.log(`${code}: ${aantal} dingen, ${Math.round(gzipSync(inhoud).length / 1000)} kB ingepakt`);
process.exit(0);
