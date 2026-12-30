import { fileURLToPath } from 'node:url';
import { runnerImport } from 'vite';
import type { Fotolicht, GezetLicht } from '../../src/lib/3d/omgeving/straatbeeld/plaats/zetLichten.ts';
import type { Straatbeeld } from '../../src/lib/3d/omgeving/straatbeeld/typen.ts';
import { maakTerugprojectie } from '../../src/lib/3d/spoor/wereld.ts';
import { leesPunten, type Wegennet } from '../../src/lib/wegen/wegennet.ts';
import { leesJson, midden, naar, schrijfJson, stukken, uitBgt, uitMapillary } from './delft.ts';

/**
 * Zet de stoplichten van Delft op hun echte plek: `NODE_USE_ENV_PROXY=1 node scripts/omgeving/stoplichten.ts`.
 * De paal komt uit de gemeentekaart (BGT). Welke kant hij op kijkt en voor wie hij is, komt van straatfoto's.
 * Draai dit na `verkeersborden.ts` en de kaarten van Delft.
 */
const BESTAND = 'straatbeeld/DT.json';
const BRON = ' Stoplichten: BGT, Kadaster via PDOK, CC BY 4.0, en Mapillary, CC BY-SA 4.0.';
const SINDS = '2021';
type Punt = readonly [number, number];

const [palen, fotos] = await Promise.all([uitBgt('paal'), uitMapillary('object--traffic-light--*')]);
const opStraat = palen.flatMap(({ geometry, properties }): Punt[] => {
  if (properties.plus_type !== 'verkeersregelinstallatiepaal' || properties.relatieve_hoogteligging !== 0) return [];
  const [lng, lat] = geometry.coordinates as unknown as Punt;
  const plek = naar([lat, lng]);
  return stukken.some(({ erop }) => erop(plek)) ? [plek] : [];
});
const gezien = fotos.flatMap(({ object_value, aligned_direction, geometry: { coordinates: [lng, lat] }, last_seen_at }): Fotolicht[] => {
  if (aligned_direction === undefined || object_value.includes('cyclists')) return [];
  const soort = object_value.includes('pedestrians') ? 'voet' : 'auto';
  return [{ plek: naar([lat, lng]), kijktNaar: aligned_direction, soort, oud: last_seen_at < SINDS }];
});
const wortel = fileURLToPath(new URL('../../', import.meta.url));
type Plaats = { zetLichten: (palen: Punt[], fotos: Fotolicht[], stroken: readonly Punt[][]) => GezetLicht[] };
const { module: plaats } = await runnerImport<Plaats>(`${wortel}src/lib/3d/omgeving/straatbeeld/plaats/zetLichten.ts`, {
  root: wortel, configFile: false, logLevel: 'error', resolve: { alias: { '@': `${wortel}src` } },
});
const lichten = plaats.zetLichten(opStraat, gezien, leesJson<Wegennet>('wegennet/DT.json').stroken.map(leesPunten));

const terug = maakTerugprojectie(midden);
const beeld = leesJson<Straatbeeld>(BESTAND);
schrijfJson(BESTAND, {
  ...beeld, bron: beeld.bron.replace(BRON, '') + BRON,
  lichten: lichten.map(({ plek, kijktNaar, soort, kruising, beurt }) => {
    const { lat, lng } = terug(plek);
    return [Number(lat.toFixed(6)), Number(lng.toFixed(6)), kijktNaar, soort, kruising, beurt];
  }),
});
const kruispunten = new Set(lichten.map(({ kruising }) => kruising)).size;
console.log(`${opStraat.length} palen, ${gezien.length} op foto's: ${lichten.length} stoplichten op ${kruispunten} plekken`);
process.exit(0);
