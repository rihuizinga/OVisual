import { maakSpoorpad, type Punt } from '../../src/lib/3d/spoor/spoorpad.ts';
import { maakProjectie, maakTerugprojectie } from '../../src/lib/3d/spoor/wereld.ts';
import { afstandKm } from '../../src/lib/afstand.ts';
import { zelfdeSpoor } from '../../src/lib/spoor.ts';
import type { Coordinaat, Ritlijn } from '../../src/services/ov/types.ts';
import { metCache } from '../cache.ts';
import { nummersBij } from '../osm/spoornummers.ts';
import { haalTreinsporen, STRAAL } from '../pdok/plattegrond.ts';
import { strijkGlad } from './gladstrijken.ts';
import { legPerronspoor } from './perronspoor.ts';
import { haalSpoornet, zoekAanloop, zoekBaan } from './spoorkaart.ts';
import { haalStations } from './stations.ts';

const BEWAAR_MS = 30 * 60 * 1000;
/** Spoor voor de eerste stop, zodat je de trein ziet aankomen. */
const AANLOOP_KM = 0.6;

const alsPunt = ({ lat, lng }: Coordinaat): [number, number] => [lat, lng];

/** Bewerkt een lijn in meters rond een middelpunt. */
function opVlak(lijn: Coordinaat[], midden: Coordinaat, bewerk: (vlak: Punt[]) => Punt[]): Coordinaat[] {
  const naar = maakProjectie(midden);
  return bewerk(lijn.map((punt) => naar(alsPunt(punt)))).map(maakTerugprojectie(midden));
}

interface Stop {
  /** Stopplek op het juiste spoor, of anders het midden van het station. */
  plek: Coordinaat;
  perronspoor: Coordinaat[] | null;
}

/** Spoor langs het perron, naar beide kanten doorgetrokken. */
const haalStop = metCache(async (sleutel): Promise<Stop | null> => {
  const [code, spoor] = sleutel.split(':');
  const station = (await haalStations()).find((kandidaat) => kandidaat.code === code);
  if (!station) return null;
  const midden = { lat: station.lat, lng: station.lng };
  const bord = spoor && nummersBij(midden, STRAAL).find(({ soort, nummer }) => soort === 'trein' && zelfdeSpoor(nummer, spoor));
  if (!bord) return { plek: midden, perronspoor: null };
  const [naar, terug] = [maakProjectie(midden), maakTerugprojectie(midden)];
  // Zonder overheidskaart rijden we over de lijn van NS; dat is minder precies maar goed genoeg.
  const sporen = await haalTreinsporen(midden).catch(() => []);
  const pad = maakSpoorpad(sporen.map((lijn) => lijn.map((punt) => naar(alsPunt(punt)))), naar(alsPunt(bord.plek)));
  return { plek: bord.plek, perronspoor: pad && pad.punten.map(terug) };
}, BEWAAR_MS);

function dichtstePunt(lijn: Coordinaat[], plek: Coordinaat): number {
  return lijn.reduce((beste, punt, i) => (afstandKm(punt, plek) < afstandKm(lijn[beste]!, plek) ? i : beste), 0);
}

/** Rijlijn langs alle stops, als "UT:7,ASA:3". */
export const haalRitlijn = metCache(async (sleutel): Promise<Ritlijn | null> => {
  const codes = sleutel.split(',').map((stop) => stop.split(':')[0]!.toLowerCase());
  const [net, ...stops] = await Promise.all([haalSpoornet(), ...sleutel.split(',').map((stop) => haalStop(stop))]);
  const banen = codes.slice(1).map((code, i) => zoekBaan(net, codes[i]!, code));
  if (banen.includes(null) || stops.includes(null)) return null;

  const route = banen.flatMap((baan) => baan!);
  let lijn = [...zoekAanloop(net, codes[0]!, route, AANLOOP_KM), ...route];
  for (const stop of stops) {
    const { plek, perronspoor } = stop!;
    if (!perronspoor) continue;
    const naar = maakProjectie(plek);
    lijn = opVlak(lijn, plek, (vlak) => legPerronspoor(vlak, perronspoor.map((punt) => naar(alsPunt(punt))), [0, 0]));
  }
  lijn = opVlak(lijn, lijn[0]!, strijkGlad);
  const rond = (graden: number) => Number(graden.toFixed(6));
  return {
    punten: lijn.map(({ lat, lng }) => [rond(lat), rond(lng)]),
    stops: stops.map((stop) => dichtstePunt(lijn, stop!.plek)),
  };
}, BEWAAR_MS);
