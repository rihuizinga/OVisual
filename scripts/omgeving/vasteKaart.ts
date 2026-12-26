import { writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { haalBuitenspullen } from '../../server/pdok/buitenspullen.ts';
import { haalVoorzieningen } from '../../server/ns/voorzieningen.ts';
import { haalPlattegrond } from '../../server/pdok/plattegrond.ts';
import { haalTerrein, haalWegdelen } from '../../server/pdok/wegdelen.ts';
import { pakIn } from '../../src/lib/wegen/inpakken.ts';

/** Maakt het bestand waarmee een station en zijn straten met de website meekomen: `node scripts/omgeving/vasteKaart.ts DT`. */
const POGINGEN = 6;

async function haal<T>(vraag: () => Promise<T | 'onbekend' | 'later'>): Promise<T> {
  for (let i = 0; i < POGINGEN; i++) {
    const antwoord = await vraag();
    if (antwoord === 'onbekend') throw new Error('Dit station ken ik niet');
    if (antwoord !== 'later') return antwoord as T;
  }
  throw new Error('De kaart geeft geen antwoord; probeer het later nog eens');
}

const code = (process.argv[2] ?? '').toUpperCase();
if (!/^[A-Z]{1,7}$/.test(code)) throw new Error('Geef een stationscode, zoals DT');
const wegdelen = await haal(() => haalWegdelen(code));
const terrein = await haal(() => haalTerrein(code));
const spullen = await haal(() => haalBuitenspullen(code));
const plattegrond = await haalPlattegrond(code);
if (!plattegrond) throw new Error('Van dit station is geen plattegrond');
// Openingstijden veranderen; die laten we weg, zodat de app nooit oude tijden toont.
const voorzieningen = (await haalVoorzieningen(code)).map((zaak) => ({ ...zaak, uren: [] }));
const inhoud = JSON.stringify({
  bron: 'Kaart: BGT, Kadaster via PDOK, CC BY 4.0. Spoornummers en paden: OpenStreetMap via Overture, ODbL. Voorzieningen: NS.',
  opgehaald: new Date().toISOString().slice(0, 10),
  grond: pakIn({ wegdelen, terrein }),
  spullen,
  plattegrond,
  voorzieningen,
});
writeFileSync(new URL(`../../src/services/omgeving/kaarten/${code}.json`, import.meta.url), `${inhoud}\n`);
console.log(`${code}: ${wegdelen.length + terrein.length} stukken, ${Math.round(gzipSync(inhoud).length / 1000)} kB ingepakt`);
process.exit(0);
