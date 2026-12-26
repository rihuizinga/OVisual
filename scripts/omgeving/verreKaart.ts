import { writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { maakGrond, type Grondlagen } from '../../server/pdok/grond.ts';
import { haalVak, STRAAL, TRAAG, type BgtObject } from '../../server/pdok/plattegrond.ts';
import { LAGEN } from '../../server/pdok/wegdelen.ts';
import { pakIn } from '../../src/lib/wegen/inpakken.ts';
import type { Grondlaag } from '../../src/lib/wegen/grond.ts';
import kaart from '../../src/services/omgeving/kaarten/DT.json' with { type: 'json' };

/**
 * Maakt het stuk van Delft dat `DT.json` niet heeft: naar het noorden, met de Markt, de Nieuwe Kerk en de Oude Kerk.
 * Draai dit altijd meteen na `vasteKaart.ts DT`, zodat de randen op elkaar passen: `node scripts/omgeving/verreKaart.ts`.
 */
const VER_NOORD = 0.0074;
/** Zo dun is de lijn waarlangs de twee kaarten elkaar raken. */
const NAAD = 1e-7;

const { station } = kaart.plattegrond;
const [west, oost, rand] = [station.lng - STRAAL.lng, station.lng + STRAAL.lng, station.lat + STRAAL.lat];
const lagen: Partial<Record<Grondlaag, BgtObject[]>> = {};
const alBekend = new Set<object>();
const TWEE_DELEN = [[rand, (rand + station.lat + VER_NOORD) / 2], [(rand + station.lat + VER_NOORD) / 2, station.lat + VER_NOORD]] as const;

const BRONNEN: typeof LAGEN = [['weg', 'wegdeel'], ...LAGEN];
await Promise.all(BRONNEN.map(async ([laag, bron]) => {
  const naad = new Set((await haalVak(bron, [west, rand - NAAD, oost, rand], TRAAG)).map(({ id }) => id));
  const objecten = new Map<string | undefined, BgtObject>();
  for (const [zuid, noord] of TWEE_DELEN) {
    for (const object of await haalVak(bron, [west, zuid, oost, noord], TRAAG)) objecten.set(object.id, object);
  }
  if (objecten.has(undefined)) throw new Error(`${bron}: een stuk zonder nummer`);
  for (const object of objecten.values()) if (naad.has(object.id)) alBekend.add(object.properties);
  lagen[laag] = [...(lagen[laag] ?? []), ...objecten.values()];
}));

// Eerst alles samen vereenvoudigen, dan pas weglaten wat al in de andere kaart staat: zo past de naad.
const grond = maakGrond(station, lagen as Grondlagen, (properties) => !alBekend.has(properties));
const inhoud = JSON.stringify({
  bron: 'Kaart: BGT, Kadaster via PDOK, CC BY 4.0.', opgehaald: new Date().toISOString().slice(0, 10), grond: pakIn(grond),
});
writeFileSync(new URL('../../src/services/omgeving/kaarten/DT-centrum.json', import.meta.url), `${inhoud}\n`);
console.log(`${grond.wegdelen.length + grond.terrein.length} stukken, ${Math.round(gzipSync(inhoud).length / 1000)} kB ingepakt`);
