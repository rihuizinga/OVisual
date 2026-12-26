import { writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { haalBuitenspullen } from '../../server/pdok/buitenspullen.ts';
import { haalTerrein, haalWegdelen } from '../../server/pdok/wegdelen.ts';
import { pakIn } from '../../src/lib/wegen/inpakken.ts';

/** Maakt het bestand waarmee de straat van een station met de website meekomt: `node scripts/omgeving/vasteKaart.ts DT`. */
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
const inhoud = JSON.stringify({
  bron: 'Basisregistratie Grootschalige Topografie (BGT), Kadaster via PDOK, CC BY 4.0',
  opgehaald: new Date().toISOString().slice(0, 10),
  grond: pakIn({ wegdelen, terrein }),
  spullen,
});
writeFileSync(new URL(`../../src/services/omgeving/kaarten/${code}.json`, import.meta.url), `${inhoud}\n`);
console.log(`${code}: ${wegdelen.length + terrein.length} stukken, ${Math.round(gzipSync(inhoud).length / 1000)} kB ingepakt`);
process.exit(0);
