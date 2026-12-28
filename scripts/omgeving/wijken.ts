import type { Coordinaat } from '../../src/services/ov/types.ts';

/** West, noord, oost, zuid in meters rond het station: x naar het oosten, z naar het zuiden. */
export type Vak = readonly [x1: number, z1: number, x2: number, z2: number];
type Graden = [west: number, zuid: number, oost: number, noord: number];

/** Hoe ver `verreKaart.ts` en `noordKaart.ts` reiken, in graden. Dezelfde getallen als daar. */
const [VER_NOORD, NOORD, WEST, OOST, STROOK] = [0.0074, 0.0114, 0.0082, 0.0022, 0.0054];

/** Gebieden die al een kaart hebben: het station, het centrum en het stuk bij Noordeinde. */
export const OUD: ((midden: Coordinaat, straal: { lat: number; lng: number }) => Graden)[] = [
  ({ lat, lng }, straal) => [lng - straal.lng, lat - straal.lat, lng + straal.lng, lat + straal.lat],
  ({ lat, lng }, straal) => [lng - straal.lng, lat + straal.lat, lng + straal.lng, lat + VER_NOORD],
  ({ lat, lng }) => [lng - WEST, lat + VER_NOORD, lng - OOST, lat + NOORD],
  ({ lat, lng }, straal) => [lng - WEST, lat + STROOK, lng - straal.lng, lat + VER_NOORD],
];

/** De rest van het centrum en Hof van Delft. Samen bedekken ze beide wijken tot aan de rand van de wijde luchtfoto. */
export const WIJKEN: { naam: string; vak: Vak }[] = [
  { naam: 'oost', vak: [340, -830, 760, -60] },
  { naam: 'zuidoost', vak: [-60, -60, 760, 560] },
  { naam: 'zuidwest', vak: [-900, -60, -60, 560] },
  { naam: 'west', vak: [-1280, -640, -340, -60] },
  { naam: 'noordwest', vak: [-1280, -1080, -340, -640] },
  { naam: 'hof', vak: [-1280, -1490, -340, -1080] },
  { naam: 'noordoost', vak: [-340, -1300, 560, -820] },
];
