/** West, noord, oost, zuid in meters rond het station: x naar het oosten, z naar het zuiden. */
export type Vak = readonly [x1: number, z1: number, x2: number, z2: number];

/** Een stuk stad met een eigen kaart, dat pas komt als je in de buurt bent. */
export interface Stadsdeel {
  /** Het bestand heet `kaarten/<station>-<naam>.json`. */
  naam: string;
  /** Hier liggen straten die de kaart van het station niet heeft. */
  vakken: readonly Vak[];
  /** Hier rijdt de tram heen; zit je erin, dan komt dit stuk alvast. */
  tram?: true;
}

/** Samen met het station en het centrum bedekken deze stukken het hele centrum en Hof van Delft. */
const DELFT: readonly Stadsdeel[] = [
  { naam: 'noord', vakken: [[-562, -1269, -151, -824], [-562, -824, -341, -601]], tram: true },
  { naam: 'oost', vakken: [[340, -830, 760, -60]] },
  { naam: 'zuidoost', vakken: [[340, -60, 760, 560], [-60, 340, 340, 560]] },
  { naam: 'zuidwest', vakken: [[-900, -60, -340, 560], [-340, 340, -60, 560]] },
  { naam: 'west', vakken: [[-1280, -640, -340, -60]] },
  { naam: 'noordwest', vakken: [[-1280, -1080, -340, -640]] },
  { naam: 'hof', vakken: [[-1280, -1490, -340, -1080]] },
  { naam: 'noordoost', vakken: [[-340, -1300, 560, -820]] },
];

export const stadsdelen = (station: string): readonly Stadsdeel[] => (station.toUpperCase() === 'DT' ? DELFT : []);

/** Hoe ver een plek van dit stuk ligt; 0 erin. */
export const verVan = ({ vakken }: Stadsdeel, { x, z }: { x: number; z: number }) =>
  Math.min(...vakken.map(([x1, z1, x2, z2]) => Math.hypot(Math.max(x1 - x, 0, x - x2), Math.max(z1 - z, 0, z - z2))));
