import { writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { LAGEN as DINGEN, leesSpullen } from '../../server/pdok/buitenspullen.ts';
import { maakGrond, type Grondlagen } from '../../server/pdok/grond.ts';
import { haalVak, STRAAL, TRAAG, type BgtObject } from '../../server/pdok/plattegrond.ts';
import { LAGEN } from '../../server/pdok/wegdelen.ts';
import { pakIn } from '../../src/lib/wegen/inpakken.ts';
import type { Buitenspullen } from '../../src/lib/3d/omgeving/spullen/typen.ts';
import type { Grondlaag } from '../../src/lib/wegen/grond.ts';
import kaart from '../../src/services/omgeving/kaarten/DT.json' with { type: 'json' };

/**
 * Maakt het stuk Delft langs tram 19 tot en met halte Noordeinde: `node scripts/omgeving/noordKaart.ts`.
 * Draai dit na `verreKaart.ts`, zodat de randen op elkaar passen, en daarna `verrePaden.py` voor de looppaden.
 * `VER_NOORD` is hetzelfde getal als daar.
 */
const VER_NOORD = 0.0074;
/** Hoe ver het nieuwe stuk reikt vanaf het station, in graden. Dat is zo'n 170 meter voorbij de halte. */
const [NOORD, WEST, OOST, STROOK] = [0.0114, 0.0082, 0.0022, 0.0054];
const NAAD = 1e-7;

const { station: { lat, lng }, station } = kaart.plattegrond;
type Vak = Parameters<typeof haalVak>[1];
const rand = { noord: lat + VER_NOORD, west: lng - STRAAL.lng };
/** Boven de kaart van het centrum, en een strook links ervan. */
const NIEUW: Vak[] = [
  [lng - WEST, rand.noord, lng - OOST, lat + NOORD],
  [lng - WEST, lat + STROOK, rand.west, rand.noord],
];
/** Wat een van deze lijnen raakt, staat al in de kaart van het centrum. */
const NADEN: Vak[] = [
  [rand.west, rand.noord - NAAD, lng - OOST, rand.noord],
  [rand.west, lat + STROOK, rand.west + NAAD, rand.noord],
];

async function haalAlles(bron: string, vakken: readonly Vak[]): Promise<Map<string, BgtObject>> {
  const uit = new Map<string, BgtObject>();
  for (const vak of vakken) {
    for (const object of await haalVak(bron, vak, TRAAG)) {
      if (!object.id) throw new Error(`${bron}: een stuk zonder nummer`);
      uit.set(object.id, object);
    }
  }
  return uit;
}

const lagen: Partial<Record<Grondlaag, BgtObject[]>> = {};
const alBekend = new Set<object>();
// Na elkaar: de bron is van iedereen.
for (const [laag, bron] of [['weg', 'wegdeel'], ...LAGEN] as typeof LAGEN) {
  const naad = await haalAlles(bron, NADEN);
  const objecten = await haalAlles(bron, NIEUW);
  for (const [id, object] of objecten) if (naad.has(id)) alBekend.add(object.properties);
  lagen[laag] = [...(lagen[laag] ?? []), ...objecten.values()];
}
const grond = maakGrond(station, lagen as Grondlagen, (properties) => !alBekend.has(properties));

const spullen: Buitenspullen = {};
for (const laag of Object.keys(DINGEN)) leesSpullen(laag, [...(await haalAlles(laag, NIEUW)).values()], spullen);
// Het bestand van `verreSpullen.ts` reikt hier drie keer de straal van een station ver.
const isNieuw = ([breed, lang]: readonly [number, number]) => breed > lat + 3 * STRAAL.lat || lang < rand.west;
for (const [soort, plekken] of Object.entries(spullen)) spullen[soort as keyof Buitenspullen] = plekken.filter(isNieuw);

const inhoud = JSON.stringify({
  bron: 'Kaart: BGT, Kadaster via PDOK, CC BY 4.0.', opgehaald: new Date().toISOString().slice(0, 10), grond: pakIn(grond), spullen,
});
writeFileSync(new URL('../../src/services/omgeving/kaarten/DT-noord.json', import.meta.url), `${inhoud}\n`);
const dingen = Object.values(spullen).reduce((som, plekken) => som + plekken.length, 0);
const kilo = Math.round(gzipSync(inhoud).length / 1000);
console.log(`${grond.wegdelen.length + grond.terrein.length} stukken, ${dingen} dingen, ${kilo} kB ingepakt`);
