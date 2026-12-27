import type { Plattegrond } from '@/services/ov/types';
import type { Vloer } from '../../wereld/typen';
import type { Punt } from '../../spoor/spoorpad';
import { ligtIn, type Projectie } from '../../spoor/wereld';
import { hoogteOpTrap, hoogteVanNiveau, hoogteVanPerron, hoogteVanSpoor } from './hoogte';
import { metPerronhelling } from './perronhelling';
import { maakVlakvraag } from '../rand';
import { voltooi, type Werk } from '../werk';
import { legSpoorruimte, SPOORRUIMTE_M, type Spoorruimte } from './spoorruimte';
import { maakStroken, tussen, vlakOm, type Punt3 } from './stroken';

const GANG_M = 4;
const STRAAT_M = 3;
export const TRAP_M = 2.4;
const LIFT_M = 1.8;
const BIJ_PERRON_M = 1.4;
/** Steiler dan 45 graden loopt niemand. */
const STEILST = 1;
const TREDE_M = 0.12;
const ONDER_VLOER_M = 2.2;
/** Zoveel ruimte is er onder en boven het spoor nodig om er te kunnen lopen. */
const ONDER_SPOOR_M = 3;
const BOVEN_SPOOR_M = 4.5;

type Looppad = NonNullable<Plattegrond['paden']>[number];

export interface Stationstrap {
  /** Hartlijn van laag naar hoog, in wereldhoogte. */
  lijn: Punt3[];
  breedte: number;
}

export interface Stationsvloeren {
  /**
   * Hoogte waarop de stationsgroep staat: het perron ligt `PERRON_Y` hoger. Nul bij perrons op straathoogte, positief bij hoge perrons
   * (Amsterdam: 6) en negatief onder de grond (Delft: -6).
   */
  basis: number;
  /** Namen beginnen met `perron:`, `pad:`, `trap:` of `lift:`; vervang een groep door hem weg te laten en eigen vloeren toe te voegen. */
  vloeren: Vloer[];
  /** Zelfde trappen als in `vloeren`, handig om ze te tekenen. */
  trappen: Stationstrap[];
  treinsporen: Punt[][];
  railhoogte: number;
}

interface Kaart {
  opPerron: (x: number, z: number) => boolean;
  perrons: Punt[][];
  ruimte: Spoorruimte;
  niveau: number;
  verboden: (x: number, z: number, y: number) => boolean;
}

const gelijk = (a: number, b: number) => Math.abs(a - b) < 0.01;
export const isTrein = ({ soort }: { soort: string }) => soort === 'trein';

/** De verdieping van de perrons. Oudere antwoorden van de server hebben die niet; dan telt alleen of ze onder de grond liggen. */
export function perronniveauVan({ perronniveau, perrons }: Plattegrond): number {
  const hoogtes = perrons.filter(isTrein).map(({ hoogte }) => hoogte).sort((a, b) => a - b);
  const midden = hoogtes[Math.floor(hoogtes.length / 2)] ?? 0;
  return perronniveau ?? (hoogtes.every((hoogte) => hoogte < 0) ? midden : 0);
}

function naarLijnen(paden: Looppad[], naar: Projectie, hoogte: (niveau: number) => number): Punt3[][] {
  return paden.map(({ punten }) => punten.map(([lat, lng, niveau]): Punt3 => {
    const [x, z] = naar([lat, lng]);
    return [x, hoogte(niveau), z];
  }));
}

/** Een trap eindigt soms net naast de rand van het perron: dan loopt hij door tot die rand. */
function totPerron([x, y, z]: Punt3, perrons: Punt[][]): Punt3[] {
  if (perrons.some((perron) => ligtIn([x, z], perron))) return [[x, y, z]];
  let beste: { ver: number; punt: Punt } | null = null;
  for (const perron of perrons) {
    perron.forEach((a, i) => {
      const b = perron[(i + 1) % perron.length]!;
      const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
      const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
      const ver = Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z);
      if (ver < (beste?.ver ?? BIJ_PERRON_M)) beste = { ver, punt: [a[0] + dx * t, a[1] + dz * t] };
    });
  }
  const rand = (beste as { punt: Punt } | null)?.punt;
  return rand ? [[x, y, z], [rand[0], y, rand[1]]] : [];
}

/** De bron kent streepjes van een halve meter die een hele verdieping overbruggen; dat zijn geen trappen. */
function isBeloopbaar({ lijn }: Stationstrap): boolean {
  const lengte = lijn.slice(1).reduce((som, [x, , z], i) => som + Math.hypot(x - lijn[i]![0], z - lijn[i]![2]), 0);
  return Math.abs(lijn.at(-1)![1] - lijn[0]![1]) <= lengte * STEILST;
}

function maakTrappen(paden: Looppad[], naar: Projectie, { niveau, perrons }: Kaart): Stationstrap[] {
  return paden.map((pad) => {
    const [begin, eind] = [pad.punten[0]!, pad.punten.at(-1)!];
    const einde = (punt: typeof begin): Punt3[] => {
      const [x, z] = naar([punt[0], punt[1]]);
      return gelijk(punt[2], niveau) ? totPerron([x, hoogteVanPerron(niveau), z], perrons) : [];
    };
    const [voor, na] = [einde(begin).reverse(), einde(eind)];
    // Een buitentrap op straathoogte heeft niets met het perron te maken.
    const bijPerron = niveau !== 0 || (!vlak(pad) && voor.length + na.length > 0);
    const [lijn] = naarLijnen([pad], naar, (n) => (bijPerron ? hoogteOpTrap(n, niveau) : hoogteVanNiveau(n)));
    const heel = bijPerron ? [...voor.slice(0, -1), ...lijn!, ...na.slice(1)] : lijn!;
    return { lijn: heel[0]![1] > heel.at(-1)![1] ? heel.reverse() : heel, breedte: TRAP_M };
  }).filter(isBeloopbaar);
}

const vlak = ({ punten }: Looppad) => punten.every(([, , niveau]) => gelijk(niveau, punten[0]![2]));

/** Perrons met openingen voor trappen naar beneden, en zonder de stroken waar treinen rijden. */
function* maakPerrons({ perrons, ruimte, niveau }: Kaart, trappen: Stationstrap[]): Werk<Vloer[]> {
  const y = hoogteVanPerron(niveau);
  const uit: Vloer[] = [];
  for (const [i, perron] of perrons.entries()) {
    const gaten = [...(yield* trapgaten(perron, () => y, trappen, Infinity)), ...(yield* ruimte.stroken(perron))];
    uit.push({ id: `perron:${i}`, soort: 'perron', vlak: perron, gaten, hoogte: () => y });
  }
  return uit;
}

/**
 * Openingen in een vloer boven een trap die eronderdoor of erop uitkomt. `diep`: een trap die verder onder de vloer ligt, stoort niet.
 * De bovenste tree valt samen met de vloer, dus daar blijft hij dicht.
 */
function* trapgaten(vloer: readonly Punt[], hoogte: Vloer['hoogte'], trappen: Stationstrap[], diep: number): Werk<Punt[][]> {
  const [xs, zs] = [vloer.map(([x]) => x), vloer.map(([, z]) => z)];
  const [links, rechts, boven, onderkant] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  const uit: Punt[][] = [];
  const stukken = trappen.flatMap(({ lijn, breedte }) => lijn.slice(1).map((b, i) => ({ a: lijn[i]!, b, breedte })));
  for (const { a, b, breedte } of stukken) {
    if (Math.max(a[0], b[0]) + breedte < links || Math.min(a[0], b[0]) - breedte > rechts) continue;
    if (Math.max(a[2], b[2]) + breedte < boven || Math.min(a[2], b[2]) - breedte > onderkant) continue;
    yield;
    const op = (t: number) => tussen(a, b, t);
    const open = Array.from({ length: 41 }, (_, j) => j / 40).filter((t) => {
      const [x, y, z] = op(t);
      const onder = hoogte(x, z) - y;
      return onder > TREDE_M && onder < diep;
    });
    if (open.length < 2) continue;
    const gat = vlakOm(op(open[0]!), op(open.at(-1)!), breedte / 2);
    const raakt = [...gat, ...open.map((t): Punt => [op(t)[0], op(t)[2]])].some((punt) => ligtIn(punt, vloer));
    if (raakt) uit.push(gat);
  }
  return uit;
}

function* maakPaden(
  paden: Looppad[], naar: Projectie, { opPerron, ruimte, niveau, verboden }: Kaart, trappen: Stationstrap[],
): Werk<Vloer[]> {
  const hoogte = (n: number) => (niveau !== 0 && gelijk(n, niveau) ? hoogteVanPerron(niveau) : hoogteVanNiveau(n));
  const lijnen = naarLijnen(paden, naar, hoogte);
  const opStraat = (pad: Looppad) => vlak(pad) && pad.punten[0]![2] === 0;
  const vlakBijPerron = niveau === 0 ? yield* metPerronhelling(lijnen.filter((_, i) => opStraat(paden[i]!)), opPerron) : [];
  let volgende = 0;
  const uit: Vloer[] = [];
  for (const [i, pad] of paden.entries()) {
    yield;
    const straat = opStraat(pad);
    const lijn = straat && niveau === 0 ? vlakBijPerron[volgende++]! : lijnen[i]!;
    const buiten = straat && !lijn.some(([x, , z]) => opPerron(x, z) || ruimte.tot(x, z) < SPOORRUIMTE_M);
    const breedte = buiten ? STRAAT_M : GANG_M;
    const stroken = maakStroken(lijn, { id: `pad:${i}`, soort: buiten ? 'straat' : 'gang', breedte, overlap: breedte / 2, verboden });
    for (const vloer of stroken) {
      const gaten = yield* trapgaten(vloer.vlak, vloer.hoogte, trappen, ONDER_VLOER_M);
      uit.push({ ...vloer, geschat: true, gaten });
    }
  }
  return uit;
}

function maakLiften(paden: Looppad[], naar: Projectie, { niveau }: Kaart): Vloer[] {
  return paden.flatMap(({ punten }, i) => punten.map(([lat, lng, n]): Vloer => {
    const [x, z] = naar([lat, lng]);
    // Een haartje hoger dan de vloer eromheen, zodat je echt in de lift staat.
    const y = (gelijk(n, niveau) ? hoogteVanPerron(niveau) : hoogteVanNiveau(n)) + 0.02;
    const half = LIFT_M / 2;
    return {
      id: `lift:${i}:${n}`,
      soort: 'lift',
      hoogte: () => y,
      vlak: [[x - half, z - half], [x + half, z - half], [x + half, z + half], [x - half, z + half]],
    };
  }));
}

/**
 * Beloopbare vloeren van een willekeurig station, uit de kaart alleen. De hoogte is 6 meter per verdieping en de breedte van gangen
 * en trappen een schatting; de plek komt uit de bron. Wat op railhoogte binnen een spoor zou komen, valt weg.
 * In hapjes van een paar milliseconden, zodat het beeld van een groot station niet hapert.
 */
export function* legVloeren(plattegrond: Plattegrond, naar: Projectie): Werk<Stationsvloeren> {
  const niveau = perronniveauVan(plattegrond);
  const treinsporen = plattegrond.sporen.filter(isTrein).map(({ lijn }) => lijn.map(naar));
  const [ruimte, railhoogte] = [yield* legSpoorruimte(treinsporen), hoogteVanSpoor(niveau)];
  const perrons = plattegrond.perrons.filter(isTrein).map(({ vlak: rand }) => rand.map(naar));
  const kaart: Kaart = {
    perrons,
    opPerron: maakVlakvraag(perrons),
    ruimte,
    niveau,
    verboden: (x, z, y) => y > railhoogte - ONDER_SPOOR_M && y < railhoogte + BOVEN_SPOOR_M && ruimte.tot(x, z) < SPOORRUIMTE_M,
  };
  const paden = plattegrond.paden ?? [];
  const soort = (gezocht: Looppad['soort']) => paden.filter((pad) => pad.soort === gezocht);
  const trappen = maakTrappen(soort('trap'), naar, kaart);
  return {
    basis: hoogteVanNiveau(niveau),
    railhoogte,
    treinsporen,
    trappen,
    vloeren: [
      ...(yield* maakPerrons(kaart, trappen)),
      ...(yield* maakPaden(soort('pad'), naar, kaart, trappen)),
      ...trappen.flatMap(({ lijn, breedte }, i) => maakStroken(lijn, {
        id: `trap:${i}`, soort: 'trap', breedte, overlap: 0.15, verboden: kaart.verboden,
      })),
      ...maakLiften(soort('lift'), naar, kaart),
    ],
  };
}

/** Zelfde als `legVloeren`, maar in één keer. */
export const vloerenVanPlattegrond = (plattegrond: Plattegrond, naar: Projectie): Stationsvloeren => voltooi(legVloeren(plattegrond, naar));
