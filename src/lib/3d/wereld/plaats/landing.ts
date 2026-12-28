import type { Straathoogte } from '../../omgeving/straat/hoogte/straathoogte';
import { isOpenGrond } from '../../navigatie';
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

/** Een stoep, het plein, gras of een erf; op de rijbaan of een oversteekplaats land je niet. */
const magLanden = (vloer: Vloer) =>
  vloer.soort === 'straat' && (vloer.id === 'plein' || vloer.id.startsWith('stoep:') || isOpenGrond({ vloer }));
const STRAATRASTER_M = 3;

const STAPJE_M = 0.6;
/** Vloer alleen is niet genoeg: in een boom of op een bankje kom je niet meer weg. */
const kanStappen = (navigatie: Navigatie, plek: Plaats, [dx, dz]: readonly [number, number]): boolean => {
  const na = navigatie.stap(plek, dx * STAPJE_M, dz * STAPJE_M);
  return (na.x - plek.x) * dx + (na.z - plek.z) * dz > STAPJE_M * 0.9;
};

const ruimOpStraat = (navigatie: Navigatie, grond: Straathoogte, x: number, z: number): Plaats | null => {
  const vloer = navigatie.vloerBij({ x, y: grond(x, z), z });
  if (!vloer || !magLanden(vloer)) return null;
  const plek = { x, y: vloer.hoogte(x, z), z };
  const ruim = RONDOM.every(([dx, dz]) => navigatie.vloerBij({ ...plek, x: x + dx * RUIM_M, z: z + dz * RUIM_M }));
  return ruim && RONDOM.every((kant) => kanStappen(navigatie, plek, kant)) ? plek : null;
};

/** Verder zoeken we niet als je in de stad boven water of daken hangt. */
const RONDJES = 14;

/** Vraagt de dichtstbijzijnde landingsplek op straat die er nu ligt. Hang je stil, dan kost dat maar één keer rekenen. */
export function zoekPlekRond(
  navigatie: Navigatie, zitVast: (plek: Plaats) => boolean = () => true, grond: Straathoogte = () => 0,
): (plek: Plaats) => Plaats | null {
  let [bij, vorige]: [Plaats | null, Plaats | null] = [null, null];
  return (ik) => {
    const stil = bij !== null && Math.hypot(ik.x - bij.x, ik.z - bij.z) < STRAATRASTER_M;
    if (stil && vorige && ruimOpStraat(navigatie, grond, vorige.x, vorige.z)) return vorige;
    [bij, vorige] = [{ ...ik }, null];
    for (let rond = 0; rond < RONDJES && !vorige; rond++) {
      const stappen = Math.max(1, rond * 6);
      for (let i = 0; i < stappen && !vorige; i++) {
        const hoek = (i / stappen) * Math.PI * 2;
        const ver = rond * STRAATRASTER_M;
        const plek = ruimOpStraat(navigatie, grond, ik.x + Math.sin(hoek) * ver, ik.z + Math.cos(hoek) * ver);
        vorige = plek && zitVast(plek) ? plek : null;
      }
    }
    return vorige;
  };
}

/** Zoekt plekken op straat in stukjes: roep elk beeld aan tot er een lijst komt. */
export function zoekLandingRustig(navigatie: Navigatie, straal: number, grond: Straathoogte, magHier: (plek: Plaats) => boolean) {
  const plekken: Plaats[] = [];
  let [x, z] = [-straal, -straal];
  const bekijk = () => {
    const plek = ruimOpStraat(navigatie, grond, x, z);
    if (plek && magHier(plek)) plekken.push(plek);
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

export function dichtstbij(plekken: readonly Plaats[], { x, z }: Plaats, mag: (plek: Plaats) => boolean = () => true): Plaats | null {
  let [beste, ver]: [Plaats | null, number] = [null, BEREIK_M];
  for (const plek of plekken) {
    const nu = Math.hypot(plek.x - x, plek.z - z);
    if (nu < ver && mag(plek)) [beste, ver] = [plek, nu];
  }
  return beste;
}

/** Zo dichtbij is een bekende plek goed genoeg, en zoeken we niet verder. */
const VLAKBIJ_M = 10;

/** De bekende plek, of een plek in de stad die dichterbij is. Anders vlieg je aan de rand van de buurt een heel eind terug. */
export function kortste({ x, z }: Plaats, bekend: Plaats | null, zoek: () => Plaats | null): Plaats | null {
  const ver = (plek: Plaats) => Math.hypot(plek.x - x, plek.z - z);
  if (bekend && ver(bekend) < VLAKBIJ_M) return bekend;
  const ander = zoek();
  if (!bekend || !ander) return bekend ?? ander;
  return ver(ander) < ver(bekend) ? ander : bekend;
}
