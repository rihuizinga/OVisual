import { spoorstroken, type Straatkaart } from '../../navigatie';
import type { Straathoogte } from '../../omgeving/straat/hoogte/straathoogte';
import type { Punt } from '../../spoor/spoorpad';
import { ligtIn } from '../../spoor/wereld';
import type { Navigatie, Plaats } from '../typen';

/** Loop je zoveel meters verder nog, dan is het geen afgesloten stukje meer. */
const HOOGSTENS = 2500;
const BUREN = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;

const TEKST = {
  huizen: 'er staan huizen omheen', water: 'er ligt water omheen', spoor: 'er ligt spoor langs', iets: 'er staat iets in de weg',
} as const;
type Rand = keyof typeof TEKST;

type Kaart = Pick<Straatkaart, 'naar' | 'terrein' | 'plattegrond'>;

/** Loopt een plek helemaal rond. Geeft de plekken net over de rand, of null als hij niet afgesloten is. */
function loopRond({ stap, vloerBij }: Pick<Navigatie, 'stap' | 'vloerBij'>, van: Plaats, grond: Straathoogte): Punt[] | null {
  const gezien = new Set([`${Math.round(van.x)}/${Math.round(van.z)}`]);
  const [wacht, rand]: [Plaats[], Punt[]] = [[van], []];
  while (wacht.length > 0) {
    if (gezien.size > HOOGSTENS) return null;
    const ik = wacht.pop()!;
    for (const [dx, dz] of BUREN) {
      const naar = { x: ik.x + dx, y: ik.y, z: ik.z + dz };
      const sleutel = `${Math.round(naar.x)}/${Math.round(naar.z)}`;
      if (gezien.has(sleutel)) continue;
      const na = stap(ik, dx, dz);
      const kan = Math.hypot(na.x - naar.x, na.z - naar.z) < 0.3;
      if (!kan) {
        rand.push([naar.x, naar.z]);
        continue;
      }
      gezien.add(sleutel);
      wacht.push({ ...naar, y: vloerBij(na)?.hoogte(naar.x, naar.z) ?? grond(naar.x, naar.z) });
    }
  }
  return rand;
}

/** Wat er op de kaart het meest langs de rand ligt. */
function watLigtEr({ naar, terrein, plattegrond }: Kaart, rand: readonly Punt[]): Rand {
  const [xs, zs] = [rand.map(([x]) => x), rand.map(([, z]) => z)];
  const [x1, x2, z1, z2] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  const raakt = (ring: readonly Punt[]) =>
    ring.some(([x]) => x >= x1) && ring.some(([x]) => x <= x2) && ring.some(([, z]) => z >= z1) && ring.some(([, z]) => z <= z2);
  const van = (mag: (deel: Straatkaart['terrein'][number]) => boolean) =>
    terrein.filter((deel) => deel.hoogte === 0 && mag(deel)).map(({ randen }) => randen[0]!.map((punt): Punt => naar(punt))).filter(raakt);
  const soorten: [Rand, Punt[][]][] = [
    ['spoor', [...spoorstroken({ plattegrond, naar }).filter(raakt), ...van(({ functie }) => /^(spoorbaan|overweg)$/.test(functie ?? ''))]],
    ['water', van(({ laag }) => laag === 'water')],
    ['huizen', van(({ laag }) => laag === 'pand')],
  ];
  const tel: Record<Rand, number> = { huizen: 0, water: 0, spoor: 0, iets: 0 };
  for (const plek of rand) tel[soorten.find(([, vlakken]) => vlakken.some((vlak) => ligtIn(plek, vlak)))?.[0] ?? 'iets']++;
  return (Object.keys(tel) as Rand[]).reduce((beste, soort) => (tel[soort] > tel[beste] ? soort : beste));
}

/** Loopt er een spoor op straathoogte tussen deze twee plekken door? */
function spoorErtussen(kaart: Kaart, van: Plaats, naar: Plaats): boolean {
  const stroken = spoorstroken(kaart);
  const stappen = Math.ceil(Math.hypot(naar.x - van.x, naar.z - van.z));
  return Array.from({ length: stappen }, (_, i) => i / stappen).some((deel) => {
    const plek: Punt = [van.x + (naar.x - van.x) * deel, van.z + (naar.z - van.z) * deel];
    return stroken.some((strook) => ligtIn(plek, strook));
  });
}

/** Waarom je ergens te voet niet komt, of null als we dat niet weten. */
export function zoekReden(
  kaart: Kaart, navigatie: Pick<Navigatie, 'stap' | 'vloerBij'>, van: Plaats, naar: Plaats, grond: Straathoogte = () => 0,
): string | null {
  const bijDoel = loopRond(navigatie, naar, grond);
  if (bijDoel?.length) return `Daar kom je niet: ${TEKST[watLigtEr(kaart, bijDoel)]}.`;
  const bijBegin = loopRond(navigatie, van, grond);
  if (bijBegin?.length) return `Hier kom je lopend niet weg: ${TEKST[watLigtEr(kaart, bijBegin)]}.`;
  return spoorErtussen(kaart, van, naar) ? 'Daar kom je niet: het spoor ligt ertussen.' : null;
}
