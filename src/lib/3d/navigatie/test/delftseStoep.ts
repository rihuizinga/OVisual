import type { Stationsplek } from '../../station/typen';
import type { Punt } from '../../spoor/spoorpad';
import type { Vloer } from '../../wereld/typen';

/**
 * Stoep langs de oostgevel van station Delft. Buiten hoort bij de wereld, niet bij het station; zonder stoep komt wie niet door de
 * draaideur kan nooit bij de gewone deur ernaast.
 */
export function delftseStoep({ plekken }: { plekken: readonly Stationsplek[] }): { vloeren: Vloer[] } {
  const ingang = (id: string) => plekken.find((plek) => plek.id === id)!;
  const [a, b] = [ingang('ingang-oost-noord'), ingang('ingang-oost-zuid')];
  const lang = Math.hypot(b.x - a.x, b.z - a.z);
  const [rx, rz] = [(b.x - a.x) / lang, (b.z - a.z) / lang];
  const hoek = (langs: number, uit: number): Punt => [a.x + rx * langs + rz * uit, a.z + rz * langs - rx * uit];
  const vlak = [hoek(-2, -0.4), hoek(lang + 2, -0.4), hoek(lang + 2, 5), hoek(-2, 5)];
  return { vloeren: [{ id: 'stoep:oost', soort: 'straat', vlak, hoogte: () => 0 }] };
}
