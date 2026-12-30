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
 * Met een begin van een naam erachter, zoals `wijk- hoek-`, komen alleen die stukken er; de rest telt wel mee voor de randen.
 */
const alleen = process.argv.slice(2);
const TEGELIJK = 4;
/** Het zijn duizenden vragen; eentje die hapert, mag het geheel niet stoppen. */
const GEDULD = { ...TRAAG, pogingen: 8 };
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
  for (const object of await haalVak(bron, blok, GEDULD)) {
    if (!object.id) throw new Error(`${bron}: een stuk zonder nummer`);
    const sleutel = `${bron} ${object.id}`;
    const al = gevonden.get(sleutel);
    // Wat twee gebieden raakt, hoort bij het eerste: een stuk staat maar in één bestand.
    if (!al || al.plek > plek) gevonden.set(sleutel, { bron, plek, object });
  }
});

/** Hoe ver een stuk reikt, in graden. */
function reikt({ geometry: { coordinates } }: BgtObject): Graden {
  const getallen = (coordinates as unknown[]).flat(3) as number[];
  const uit: Graden = [Infinity, Infinity, -Infinity, -Infinity];
  for (let i = 0; i < getallen.length; i += 2) {
    const [x, y] = [getallen[i]!, getallen[i + 1]!];
    uit[0] = Math.min(uit[0], x);
    uit[1] = Math.min(uit[1], y);
    uit[2] = Math.max(uit[2], x);
    uit[3] = Math.max(uit[3], y);
  }
  return uit;
}

const plekVan = new Map<object, number>();
// Op nummer, zodat dezelfde kaart altijd hetzelfde bestand geeft.
const rij = [...gevonden].sort(([a], [b]) => (a < b ? -1 : 1)).map(([, een]) => een);
const opKaart = ([['weg', 'wegdeel'], ...LAGEN] as typeof LAGEN).map(([laag, bron]) => ({
  laag, objecten: rij.filter((een) => een.bron === bron).map(({ object, plek }) => ({ object, plek, vak: reikt(object) })),
}));
for (const { objecten } of opKaart) for (const { object, plek } of objecten) plekVan.set(object.properties, plek);

/** Een stuk en alles wat eraan grenst: meer is niet nodig om de randen te laten passen. */
function lagenBij(plek: number): Grondlagen {
  const om: Graden = [Infinity, Infinity, -Infinity, -Infinity];
  for (const { objecten } of opKaart) {
    for (const { vak } of objecten.filter((een) => een.plek === plek)) {
      [om[0], om[1]] = [Math.min(om[0], vak[0]), Math.min(om[1], vak[1])];
      [om[2], om[3]] = [Math.max(om[2], vak[2]), Math.max(om[3], vak[3])];
    }
  }
  const raakt = ([w, z, o, n]: Graden) => w <= om[2] && o >= om[0] && z <= om[3] && n >= om[1];
  const lagen: Partial<Record<Grondlaag, BgtObject[]>> = {};
  for (const { laag, objecten } of opKaart) {
    lagen[laag] = [...(lagen[laag] ?? []), ...objecten.filter(({ vak }) => raakt(vak)).map(({ object }) => object)];
  }
  return lagen;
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
  if (!naam || (alleen.length > 0 && !alleen.some((begin) => naam.startsWith(begin)))) return;
  // Alles telt mee bij het vereenvoudigen, dan passen de randen; alleen het eigen deel komt in het bestand.
  const grond: Grond = maakGrond(midden, lagenBij(plek), (properties) => plekVan.get(properties) === plek);
  const spullen = spullenIn(plek);
  const inhoud = JSON.stringify({
    bron: 'Kaart: BGT, Kadaster via PDOK, CC BY 4.0.', opgehaald: new Date().toISOString().slice(0, 10), grond: pakIn(grond), spullen,
  });
  writeFileSync(new URL(`../../src/services/omgeving/kaarten/DT-${naam}.json`, import.meta.url), `${inhoud}\n`);
  const kilo = Math.round(gzipSync(inhoud).length / 1000);
  console.log(`${naam}: ${grond.wegdelen.length + grond.terrein.length} stukken, ${telDingen(spullen)} dingen, ${kilo} kB ingepakt`);
});
