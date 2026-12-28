import { leesSpullen } from '../../server/pdok/buitenspullen.ts';
import type { Buitenspullen } from '../../src/lib/3d/omgeving/spullen/typen.ts';
import { leesJson, naar, schrijfJson, stukken, uitBgt, uitMapillary } from './delft.ts';

/**
 * Zet brievenbussen en ondergrondse containers in de kaarten van Delft: `NODE_USE_ENV_PROXY=1 node scripts/omgeving/buurtbakken.ts`.
 * Draai dit na `vasteKaart.ts`, `verreSpullen.ts`, `noordKaart.ts` en `wijkKaart.ts`. De gemeentekaart gaat voor; staat een
 * brievenbus daar niet op maar wel op straatfoto's van de laatste jaren, dan komt hij er ook.
 */
const SINDS = '2021';
/** Dichterbij is het dezelfde brievenbus. */
const ZELFDE_M = 30;
const FOTOBRON = ' Een deel van de brievenbussen: Mapillary, CC BY-SA 4.0.';

const [bakken, meubilair, fotos] = await Promise.all([uitBgt('bak'), uitBgt('straatmeubilair'), uitMapillary('object--mailbox')]);
type Objecten = Parameters<typeof leesSpullen>[1];
const { container = [] } = leesSpullen('bak', bakken as unknown as Objecten);
const { brievenbus: opKaart = [] } = leesSpullen('straatmeubilair', meubilair as unknown as Objecten);
const ver = (a: readonly [number, number], b: readonly [number, number]) => {
  const [[ax, az], [bx, bz]] = [naar(a), naar(b)];
  return Math.hypot(ax - bx, az - bz);
};
const opFoto = fotos.filter(({ last_seen_at }) => last_seen_at >= SINDS)
  .map(({ geometry: { coordinates: [lng, lat] } }) => [Number(lat.toFixed(6)), Number(lng.toFixed(6))] as const)
  .filter((plek) => !opKaart.some((ander) => ver(plek, ander) < ZELFDE_M));

const soorten = { brievenbus: [...opKaart, ...opFoto], container };
const geplaatst = new Set<readonly [number, number]>();
for (const { bestand, erop } of stukken) {
  const kaart = leesJson<{ bron: string; spullen: Buitenspullen }>(bestand);
  let foto = false;
  for (const [soort, plekken] of Object.entries(soorten) as [keyof typeof soorten, (readonly [number, number])[]][]) {
    const hier = plekken.filter((plek) => !geplaatst.has(plek) && erop(naar(plek)));
    hier.forEach((plek) => geplaatst.add(plek));
    foto ||= hier.some((plek) => opFoto.includes(plek));
    delete kaart.spullen[soort];
    if (hier.length > 0) kaart.spullen[soort] = hier;
    console.log(`${bestand}: ${hier.length} keer ${soort}`);
  }
  kaart.bron = kaart.bron.replace(FOTOBRON, '') + (foto ? FOTOBRON : '');
  schrijfJson(bestand, kaart);
}
process.exit(0);
