import type { Punt } from '../../spoor/spoorpad';
import type { Stationsplaats } from '../plaats/stationsplaats';
import type { Stand } from '../typen';
import { keurPlek } from './keurPlek';

/** Zoveel meter van het midden proberen we ook: daar kan net een hokje of een trap staan. */
const OPZIJ_M = [0, 4, -4, 8, -8, 14, -14, 22, -22];

const middenVan = (vlak: readonly Punt[]): Punt => {
  const som = vlak.reduce<Punt>(([a, b], [x, z]) => [a + x, b + z], [0, 0]);
  return [som[0] / vlak.length, som[1] / vlak.length];
};

/**
 * Waar je begint als je op de kaart een station koos. Weten we waar de ingang is, dan sta je daarvoor. Anders sta je midden op het perron
 * dat het dichtst bij het station ligt, met zicht op het langste stuk perron.
 */
export function stationsbegin(station: Stationsplaats): Stand {
  const { begin, wereld: { plekken, perrons } } = station;
  if (plekken.some(({ soort }) => soort === 'ingang' || soort === 'wachtplek')) return begin;
  const dichtbij = perrons.map(({ vlak, y }) => ({ vlak, y, midden: middenVan(vlak) }))
    .sort((a, b) => Math.hypot(...a.midden) - Math.hypot(...b.midden));
  for (const { vlak, y, midden: [mx, mz] } of dichtbij) {
    const [ex, ez] = vlak.reduce((ver, p) => (Math.hypot(p[0] - mx, p[1] - mz) > Math.hypot(ver[0] - mx, ver[1] - mz) ? p : ver));
    const hoek = Math.atan2(ex - mx, mz - ez);
    for (const m of OPZIJ_M) {
      const stand = { x: mx + Math.sin(hoek) * m, y, z: mz - Math.cos(hoek) * m, hoek };
      if (keurPlek(station, stand).length === 0) return stand;
    }
  }
  return begin;
}
