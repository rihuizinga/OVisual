import type { Navigatie, Plaats, Vloer } from '../typen';

const RASTER_M = 2.5;
const VRIJ_M = 0.8;
/** Verder weg trekt een landingsplek je niet naar zich toe. */
const BEREIK_M = 160;
const RONDOM = [[VRIJ_M, 0], [-VRIJ_M, 0], [0, VRIJ_M], [0, -VRIJ_M]] as const;

/** Plekken in de open lucht waar je ruim staat; daar kun je veilig landen. */
export function zoekLandingsplekken(vloeren: readonly Vloer[], navigatie: Navigatie, magHier: (vloer: Vloer, plek: Plaats) => boolean): Plaats[] {
  return vloeren.flatMap((vloer) => {
    const [xs, zs] = [vloer.vlak.map(([x]) => x), vloer.vlak.map(([, z]) => z)];
    const plekken: Plaats[] = [];
    for (let x = Math.min(...xs) + RASTER_M / 2; x < Math.max(...xs); x += RASTER_M) {
      for (let z = Math.min(...zs) + RASTER_M / 2; z < Math.max(...zs); z += RASTER_M) {
        const plek = { x, y: vloer.hoogte(x, z), z };
        const ruim = navigatie.vloerBij(plek)?.id === vloer.id && RONDOM.every(([dx, dz]) => navigatie.vloerBij({ ...plek, x: x + dx, z: z + dz }));
        if (ruim && magHier(vloer, plek)) plekken.push(plek);
      }
    }
    return plekken;
  });
}

export function dichtstbij(plekken: readonly Plaats[], { x, z }: Plaats, bereik = BEREIK_M): Plaats | null {
  let [beste, ver]: [Plaats | null, number] = [null, bereik];
  for (const plek of plekken) {
    const nu = Math.hypot(plek.x - x, plek.z - z);
    if (nu < ver) [beste, ver] = [plek, nu];
  }
  return beste;
}
