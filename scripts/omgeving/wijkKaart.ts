import { writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { LAGEN as DINGEN, leesSpullen } from '../../server/pdok/buitenspullen.ts';
import { maakGrond, type Grondlagen } from '../../server/pdok/grond.ts';
import { haalVak, STRAAL, TRAAG, type BgtObject } from '../../server/pdok/plattegrond.ts';
import { LAGEN } from '../../server/pdok/wegdelen.ts';
import { maakProjectie } from '../../src/lib/3d/spoor/wereld.ts';
import { pakIn } from '../../src/lib/wegen/inpakken.ts';
import type { Buitenspullen, Spulsoort } from '../../src/lib/3d/omgeving/spullen/typen.ts';
import type { Grond, Grondlaag } from '../../src/lib/wegen/grond.ts';
import station from '../../src/services/omgeving/kaarten/DT.json' with { type: 'json' };
import noord from '../../src/services/omgeving/kaarten/DT-noord.json' with { type: 'json' };
import centrum from '../../src/services/omgeving/centrum/DT.json' with { type: 'json' };
import { stadsdelen, type Vak } from '../../src/services/omgeving/stadsdelen.ts';

/**
 * Maakt de straten van het centrum en Hof van Delft die de andere kaarten van Delft niet hebben, elk stuk in een eigen bestand:
 * `node scripts/omgeving/wijkKaart.ts`. Draai dit na `verreKaart.ts` en `noordKaart.ts`, zodat de randen op elkaar passen.
 */
const TEGELIJK = 4;
/** Een vak van zo veel graden geeft de bron vlot terug. */
const BLOK = { lng: 0.007, lat: 0.0045 };

const midden = station.plattegrond.station;
type Graden = Parameters<typeof haalVak>[1];
/** Hoe ver `verreKaart.ts` en `noordKaart.ts` reiken, in graden. Dezelfde getallen als daar. */
const [VER_NOORD, NOORD, WEST, OOST, STROOK] = [0.0074, 0.0114, 0.0082, 0.0022, 0.0054];
/** Gebieden die al een kaart hebben: het station, het centrum en het stuk bij Noordeinde. */
const OUD: Graden[] = [
  [midden.lng - STRAAL.lng, midden.lat - STRAAL.lat, midden.lng + STRAAL.lng, midden.lat + STRAAL.lat],
  [midden.lng - STRAAL.lng, midden.lat + STRAAL.lat, midden.lng + STRAAL.lng, midden.lat + VER_NOORD],
  [midden.lng - WEST, midden.lat + VER_NOORD, midden.lng - OOST, midden.lat + NOORD],
  [midden.lng - WEST, midden.lat + STROOK, midden.lng - STRAAL.lng, midden.lat + VER_NOORD],
];
/** Het hele gebied om de vakken; wat het station al heeft, valt later af. */
const omVakken = (vakken: readonly Vak[]): Vak => [
  Math.min(...vakken.map(([x]) => x)), Math.min(...vakken.map(([, z]) => z)),
  Math.max(...vakken.map(([, , x]) => x)), Math.max(...vakken.map(([, , , z]) => z)),
];
const naarVak = ([x1, z1, x2, z2]: Vak): Graden => {
  const breed = maakProjectie(midden)([midden.lat, midden.lng + 1])[0];
  const hoog = -maakProjectie(midden)([midden.lat + 1, midden.lng])[1];
  return [midden.lng + x1 / breed, midden.lat - z2 / hoog, midden.lng + x2 / breed, midden.lat - z1 / hoog];
};

function blokken([west, zuid, oost, top]: Graden) {
  const uit: Graden[] = [];
  for (let x = west; x < oost - 1e-9; x += BLOK.lng) {
    for (let y = zuid; y < top - 1e-9; y += BLOK.lat) uit.push([x, y, Math.min(oost, x + BLOK.lng), Math.min(top, y + BLOK.lat)]);
  }
  return uit;
}

/** Een paar vragen tegelijk; de bron is van iedereen. */
async function elk<T>(rij: readonly T[], doe: (een: T) => Promise<void>) {
  const wachtrij = [...rij];
  await Promise.all(Array.from({ length: TEGELIJK }, async () => {
    for (let een = wachtrij.shift(); een !== undefined; een = wachtrij.shift()) await doe(een);
  }));
}

interface Gevonden { bron: string; plek: number; object: BgtObject }
const gebieden = [
  ...OUD.map((vak) => ({ naam: null, vak })),
  ...stadsdelen('DT').filter(({ tram }) => !tram).map(({ naam, vakken }) => ({ naam, vak: naarVak(omVakken(vakken)) })),
];
const bronnen: typeof LAGEN = [
  ['weg', 'wegdeel'], ...LAGEN,
  ...Object.keys(DINGEN).map((bron) => ['ding', bron] as unknown as (typeof LAGEN)[number]),
];
const gevonden = new Map<string, Gevonden>();
const vragen = bronnen.flatMap(([, bron]) => gebieden.flatMap(({ vak }, plek) => blokken(vak).map((blok) => ({ bron, plek, blok }))));
await elk([...new Map(vragen.map((vraag) => [JSON.stringify(vraag), vraag])).values()], async ({ bron, plek, blok }) => {
  for (const object of await haalVak(bron, blok, TRAAG)) {
    if (!object.id) throw new Error(`${bron}: een stuk zonder nummer`);
    const sleutel = `${bron} ${object.id}`;
    const al = gevonden.get(sleutel);
    // Wat twee gebieden raakt, hoort bij het eerste: een stuk staat maar in één bestand.
    if (!al || al.plek > plek) gevonden.set(sleutel, { bron, plek, object });
  }
});

const plekVan = new Map<object, number>();
const lagen: Partial<Record<Grondlaag, BgtObject[]>> = {};
// Op nummer, zodat dezelfde kaart altijd hetzelfde bestand geeft.
const rij = [...gevonden].sort(([a], [b]) => (a < b ? -1 : 1)).map(([, een]) => een);
for (const [laag, bron] of [['weg', 'wegdeel'], ...LAGEN] as typeof LAGEN) {
  const objecten = rij.filter((een) => een.bron === bron);
  for (const { object, plek } of objecten) plekVan.set(object.properties, plek);
  lagen[laag] = [...(lagen[laag] ?? []), ...objecten.map(({ object }) => object)];
}
const bekend = new Set([station.spullen, noord.spullen, centrum.spullen].flatMap((spullen) => 
  Object.entries(spullen as unknown as Buitenspullen)
  .flatMap(([soort, plekken]) => plekken.map((plek) => `${soort} ${plek.join()}`))));

function spullenIn(plek: number): Buitenspullen {
  const uit: Buitenspullen = {};
  for (const laag of Object.keys(DINGEN)) {
    leesSpullen(laag, rij.filter((een) => een.bron === laag && een.plek === plek).map(({ object }) => object), uit);
  }
  for (const [soort, plekken] of Object.entries(uit)) {
    uit[soort as Spulsoort] = plekken.filter((een) => !bekend.has(`${soort} ${een.join()}`));
  }
  return uit;
}

const telDingen = (spullen: Buitenspullen) => Object.values(spullen).reduce((som, plekken) => som + plekken.length, 0);
gebieden.forEach(({ naam }, plek) => {
  if (!naam) return;
  // Alles telt mee bij het vereenvoudigen, dan passen de randen; alleen het eigen deel komt in het bestand.
  const grond: Grond = maakGrond(midden, lagen as Grondlagen, (properties) => plekVan.get(properties) === plek);
  const spullen = spullenIn(plek);
  const inhoud = JSON.stringify({
    bron: 'Kaart: BGT, Kadaster via PDOK, CC BY 4.0.', opgehaald: new Date().toISOString().slice(0, 10), grond: pakIn(grond), spullen,
  });
  writeFileSync(new URL(`../../src/services/omgeving/kaarten/DT-${naam}.json`, import.meta.url), `${inhoud}\n`);
  const kilo = Math.round(gzipSync(inhoud).length / 1000);
  console.log(`${naam}: ${grond.wegdelen.length + grond.terrein.length} stukken, ${telDingen(spullen)} dingen, ${kilo} kB ingepakt`);
});
