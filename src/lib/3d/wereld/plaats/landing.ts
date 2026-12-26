import type { Navigatie, Plaats, Vloer } from '../typen';

const RASTER_M = 1.5;
/** Liefst zo veel ruimte om je heen dat ook de camera achter je past; op een smal perron is minder ook goed. */
const [RUIM_M, KRAP_M] = [2, 0.8];
/** Verder weg trekt een landingsplek je niet naar zich toe. */
const BEREIK_M = 160;
const RONDOM = Array.from({ length: 8 }, (_, i) => [Math.sin((i * Math.PI) / 4), Math.cos((i * Math.PI) / 4)] as const);

type Magvraag = (vloer: Vloer, plek: Plaats) => boolean;

function zoekOp(vloer: Vloer, navigatie: Navigatie, magHier: Magvraag, vrij: number): Plaats[] {
  const [xs, zs] = [vloer.vlak.map(([x]) => x), vloer.vlak.map(([, z]) => z)];
  const plekken: Plaats[] = [];
  for (let x = Math.min(...xs) + RASTER_M / 2; x < Math.max(...xs); x += RASTER_M) {
    for (let z = Math.min(...zs) + RASTER_M / 2; z < Math.max(...zs); z += RASTER_M) {
      const plek = { x, y: vloer.hoogte(x, z), z };
      const past = navigatie.vloerBij(plek)?.id === vloer.id
        && RONDOM.every(([dx, dz]) => navigatie.vloerBij({ ...plek, x: x + dx * vrij, z: z + dz * vrij }));
      if (past && magHier(vloer, plek)) plekken.push(plek);
    }
  }
  return plekken;
}

/** Plekken in de open lucht waar je ruim staat; daar kun je veilig landen. */
export function zoekLandingsplekken(vloeren: readonly Vloer[], navigatie: Navigatie, magHier: Magvraag): Plaats[] {
  const ruim = vloeren.flatMap((vloer) => zoekOp(vloer, navigatie, magHier, RUIM_M));
  return ruim.length > 0 ? ruim : vloeren.flatMap((vloer) => zoekOp(vloer, navigatie, magHier, KRAP_M));
}

/** Een stoep of het plein; op de rijbaan of een oversteekplaats land je niet. */
const magLanden = ({ id, soort }: Vloer) => soort === 'straat' && (id === 'plein' || id.startsWith('stoep:'));
const STRAATRASTER_M = 3;

/** Zoekt plekken op straat in stukjes: roep elk beeld aan tot er een lijst komt. */
export function zoekLandingRustig(navigatie: Navigatie, straal: number, magHier: (plek: Plaats) => boolean) {
  const plekken: Plaats[] = [];
  let [x, z] = [-straal, -straal];
  const bekijk = () => {
    const vloer = navigatie.vloerBij({ x, y: 0, z });
    if (!vloer || !magLanden(vloer)) return;
    const plek = { x, y: vloer.hoogte(x, z), z };
    const past = RONDOM.every(([dx, dz]) => navigatie.vloerBij({ ...plek, x: x + dx * RUIM_M, z: z + dz * RUIM_M }));
    if (past && magHier(plek)) plekken.push(plek);
  };
  return (ms: number): Plaats[] | null => {
    const tot = performance.now() + ms;
    while (x <= straal && performance.now() < tot) {
      bekijk();
      z += STRAATRASTER_M;
      if (z > straal) [x, z] = [x + STRAATRASTER_M, -straal];
    }
    return x > straal ? plekken : null;
  };
}

export function dichtstbij(plekken: readonly Plaats[], { x, z }: Plaats, bereik = BEREIK_M): Plaats | null {
  let [beste, ver]: [Plaats | null, number] = [null, bereik];
  for (const plek of plekken) {
    const nu = Math.hypot(plek.x - x, plek.z - z);
    if (nu < ver) [beste, ver] = [plek, nu];
  }
  return beste;
}
