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

/** Samen met het station en het centrum bedekken deze stukken het hele centrum en Hof van Delft. Hun kaarten gaan voor. */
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

/** De rest van de gemeente ligt in rechte vakken: hun randen van west naar oost en van noord naar zuid. */
const RANDEN_X = [-2480, -1880, -1280, -600, 80, 760, 1460, 2160, 2860, 3540] as const;
const RANDEN_Z = [-2890, -2190, -1490, -820, -130, 560, 1200, 1840, 2480, 3120, 3760, 4490] as const;
/** Per rij van noord naar zuid in welke kolommen de gemeente ligt. In het midden liggen de stukken hierboven. */
const RIJEN = ['456', '234567', '1567', '01567', '0156', '1234567', '01234567', '01234567', '1234567', '12345678', '4568'] as const;

const BUITENWIJKEN: readonly Stadsdeel[] = [
  { naam: 'hoek-noordoost', vakken: [[560, -1490, 760, -820]] },
  { naam: 'hoek-noord', vakken: [[-340, -1490, 560, -1300]] },
  { naam: 'hoek-zuidwest', vakken: [[-1280, -60, -900, 560]] },
  ...RIJEN.flatMap((kolommen, r) => [...kolommen].map((teken): Stadsdeel => {
    const k = Number(teken);
    return { naam: `wijk-${r}-${k}`, vakken: [[RANDEN_X[k]!, RANDEN_Z[r]!, RANDEN_X[k + 1]!, RANDEN_Z[r + 1]!]] };
  })),
];

const ALLES = [...DELFT, ...BUITENWIJKEN];

export const stadsdelen = (station: string): readonly Stadsdeel[] => (station.toUpperCase() === 'DT' ? ALLES : []);

/** Wat de kaarten van het station en het centrum zelf bedekken. */
const KERN: Vak = [-340, -824, 340, 340];
/** Zo dicht bij de rand van de stad zeggen we dat hij hier ophoudt. */
const RAND_M = 30;

/** Loopt hier de grens van de gemeente? Null als we de hele stad niet hebben, zoals bij andere stations. */
export function bijStadsrand(station: string, { x, z }: { x: number; z: number }): boolean | null {
  const delen = stadsdelen(station);
  if (delen.length === 0) return null;
  const vakken = [KERN, ...delen.flatMap(({ vakken }) => vakken)];
  const erin = (a: number, b: number) => vakken.some(([x1, z1, x2, z2]) => a >= x1 && a <= x2 && b >= z1 && b <= z2);
  return ![[-RAND_M, 0], [RAND_M, 0], [0, -RAND_M], [0, RAND_M]].every(([dx, dz]) => erin(x + dx!, z + dz!));
}

/** Hoe ver een plek van dit stuk ligt; 0 erin. */
export const verVan = ({ vakken }: Stadsdeel, { x, z }: { x: number; z: number }) =>
  Math.min(...vakken.map(([x1, z1, x2, z2]) => Math.hypot(Math.max(x1 - x, 0, x - x2), Math.max(z1 - z, 0, z - z2))));

/** Ligt hier een stuk stad, ook als het nog moet laden? Laat je het station daar los, dan kwam het nooit. */
export const inStadsdeel = (station: string, plek: { x: number; z: number }) =>
  stadsdelen(station).some((deel) => verVan(deel, plek) === 0);
