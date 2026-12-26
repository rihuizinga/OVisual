import { writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { maakGrond } from '../../server/pdok/grond.ts';
import { haalObjecten, TRAAG } from '../../server/pdok/plattegrond.ts';
import type { Grond } from '../../src/lib/wegen/grond.ts';
import { pakIn } from '../../src/lib/wegen/inpakken.ts';

/**
 * Maakt de stoepen en straten rond een halte buiten de kaart van het station: `node scripts/omgeving/haltekaart.ts`.
 * Alleen wat je nodig hebt om er te lopen, dus zonder tuinen en gebouwen.
 */
const HALTES = [{ naam: 'prinsenhof', plek: { lat: 52.01094, lng: 4.35362 }, straal: 172 }];
const METER_PER_GRAAD = 111_320;

for (const { naam, plek, straal } of HALTES) {
  const [weg, water] = await Promise.all(
    ['wegdeel', 'waterdeel'].map((collectie) => haalObjecten(collectie, plek, TRAAG)),
  );
  const breedte = METER_PER_GRAAD * Math.cos((plek.lat * Math.PI) / 180);
  const dichtbij = ({ randen }: { randen: readonly (readonly (readonly [number, number])[])[] }) => {
    const punten = randen[0]!.map(([lat, lng]) => [(lng - plek.lng) * breedte, (plek.lat - lat) * METER_PER_GRAAD] as const);
    return ([0, 1] as const).every((as) => punten.some((punt) => punt[as] < straal) && punten.some((punt) => punt[as] > -straal));
  };
  const alles = maakGrond(plek, { weg: weg!, water: water! });
  const grond: Grond = { wegdelen: alles.wegdelen.filter(dichtbij), terrein: alles.terrein.filter(dichtbij) };
  const inhoud = JSON.stringify({
    bron: 'Kaart: BGT, Kadaster via PDOK, CC BY 4.0', opgehaald: new Date().toISOString().slice(0, 10), grond: pakIn(grond),
  });
  writeFileSync(new URL(`../../src/lib/3d/bus/halte/kaarten/${naam}.json`, import.meta.url), `${inhoud}\n`);
  const stukken = grond.wegdelen.length + grond.terrein.length;
  console.log(`${naam}: ${stukken} stukken, ${Math.round(gzipSync(inhoud).length / 1000)} kB ingepakt`);
}
process.exit(0);
