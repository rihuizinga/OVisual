import type { Coordinaat } from '@/services/ov/types';
import type { Punt } from '../spoor/spoorpad';
import { BUSSTATIONS } from './halte/delft';
import { busbanen, bushaltes } from './halte/indeling';
import { maakBusstelsel } from './stelsel';
import { maakTramweg, TRAMHALTES } from './tram/weg';
import { maakRitweg } from './weg/delft';

/** Waar bij dit station bussen staan. De straat laat dit open: het busstation legt er zijn eigen vloer. */
export function busbanenBij(code: string, station: Coordinaat): Punt[][] {
  const kaart = BUSSTATIONS[code];
  return kaart ? busbanen(kaart, maakBusstelsel(kaart.midden, kaart.vooruit, station)) : [];
}

/** Over welke lijnen onze bussen en trams hier rijden, vanuit en naar elke kant. */
export function voertuigroutesBij(code: string, station: Coordinaat): (readonly Punt[])[] {
  const kaart = BUSSTATIONS[code];
  if (!kaart) return [];
  const stelsel = maakBusstelsel(kaart.midden, kaart.vooruit, station);
  const kanten = [['noord', 'zuid', true], ['noord', 'zuid', false], ['zuid', 'noord', false]] as const;
  const bussen = bushaltes(kaart, stelsel).flatMap(({ letter }) =>
    kanten.map(([van, naar, bolwerk]) => maakRitweg(kaart, stelsel, letter, { van, naar, bolwerk })));
  return [...bussen, ...Object.keys(TRAMHALTES).map(maakTramweg)].flatMap((rit) => (rit ? [rit.weg.punten] : []));
}
