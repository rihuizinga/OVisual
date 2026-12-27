import type { Straathoogte } from '../straat/hoogte/straathoogte';
import type { Buurt, Tegelvorm } from './typen';

/** Wat meer dan drie meter boven de straat begint, staat echt hoger, zoals een huisje op een perron. Lager komt bijna niet voor. */
const [HOOGSTENS_HOGER_M, HOOGSTENS_LAGER_M] = [3, 6];
/** Vakken waarin we de straat bij een gebouw zoeken, in meters. Met te weinig buren telt de hele tegel. */
const [BUURT_M, MINSTENS] = [100, 8];

export interface Voet {
  x: number;
  y: number;
  z: number;
}

/** Zet gebouwen die van de bron te hoog werden terug naar hun echte hoogte. */
export function verlaag({ plek, gebouw, panden }: Tegelvorm, kenmerken: Buurt['kenmerken']) {
  panden.forEach(({ bag }, nummer) => {
    const hoogstens = kenmerken[bag]?.hoogstens;
    if (hoogstens === undefined) return;
    const hoogten = Array.from(gebouw.keys()).filter((i) => gebouw[i] === nummer).map((i) => i * 3 + 1);
    const top = hoogten.reduce((laagst, i) => Math.min(laagst, plek[i]!), Infinity) + hoogstens;
    for (const i of hoogten) plek[i] = Math.min(plek[i]!, top);
  });
}

/** Waar elk gebouw in de tegel staat: zijn laagste punt, en een hoek om te weten waar dat is. */
function voetenVan({ plek, gebouw }: Tegelvorm): Map<number, Voet> {
  const voeten = new Map<number, Voet>();
  gebouw.forEach((nummer, i) => {
    const y = plek[i * 3 + 1]!;
    const voet = voeten.get(nummer);
    if (!voet) voeten.set(nummer, { x: plek[i * 3]!, y, z: plek[i * 3 + 2]! });
    else voet.y = Math.min(voet.y, y);
  });
  return voeten;
}

const middelste = (voeten: readonly Voet[]) => voeten.map(({ y }) => y).sort((a, b) => a - b)[Math.floor(voeten.length / 2)]!;

/** Ongeveer het midden van een tegel, op de hoogte waar de middelste van zijn gebouwen staat. `null` zonder gebouwen. */
export function middenVan(tegel: Tegelvorm): Voet | null {
  const voeten = [...voetenVan(tegel).values()];
  if (voeten.length === 0) return null;
  const som = voeten.reduce((tot, { x, z }) => ({ x: tot.x + x, z: tot.z + z }), { x: 0, z: 0 });
  return { x: som.x / voeten.length, y: middelste(voeten), z: som.z / voeten.length };
}

/** Geeft bij elk gebouw de hoogte van de straat, uit de voeten in zijn eigen vak van de kaart en de vakken eromheen. */
function maakStraatzoeker(alle: readonly Voet[]) {
  const vakken = new Map<string, Voet[]>();
  const bekend = new Map<string, number>();
  const vak = ({ x, z }: Voet) => [Math.floor(x / BUURT_M), Math.floor(z / BUURT_M)] as const;
  for (const voet of alle) {
    const sleutel = vak(voet).join();
    vakken.set(sleutel, [...vakken.get(sleutel) ?? [], voet]);
  }
  return (voet: Voet): number => {
    const [i, j] = vak(voet);
    let straat = bekend.get(`${i},${j}`);
    if (straat === undefined) {
      const buren = [-1, 0, 1].flatMap((di) => [-1, 0, 1].flatMap((dj) => vakken.get(`${i + di},${j + dj}`) ?? []));
      bekend.set(`${i},${j}`, (straat = middelste(buren.length < MINSTENS ? alle : buren)));
    }
    return straat;
  };
}

/**
 * Onze straat is overal vlak. Zet elk gebouw daar precies op, op hoogte nul, zodat niets zweeft of wegzakt. De straat bij een
 * gebouw volgt uit zijn eigen buren: een verkeerde hoogte van elders, of een heuvel, kan nooit een hele wijk optillen.
 */
export function zetOpStraat(tegel: Tegelvorm) {
  const { plek, gebouw } = tegel;
  const voeten = voetenVan(tegel);
  const straatBij = maakStraatzoeker([...voeten.values()]);
  const omlaag = new Map<number, number>();
  for (const [nummer, voet] of voeten) {
    const straat = straatBij(voet);
    const hoger = voet.y - straat;
    omlaag.set(nummer, hoger > HOOGSTENS_HOGER_M || hoger < -HOOGSTENS_LAGER_M ? straat : voet.y);
  }
  gebouw.forEach((nummer, i) => (plek[i * 3 + 1]! -= omlaag.get(nummer)!));
}

/** Zet gebouwen op een lagere straat mee omlaag. Op een helling telt het laagste punt, zodat er nergens een kier onder zit. */
export function zakMetStraat({ plek, gebouw, panden }: Tegelvorm, kenmerken: Buurt['kenmerken'], straat: Straathoogte) {
  const omlaag = new Map<number, number>();
  gebouw.forEach((nummer, i) => {
    if (kenmerken[panden[nummer]?.bag ?? '']?.opPlein) return;
    omlaag.set(nummer, Math.min(omlaag.get(nummer) ?? 0, straat(plek[i * 3]!, plek[i * 3 + 2]!)));
  });
  gebouw.forEach((nummer, i) => (plek[i * 3 + 1]! += omlaag.get(nummer) ?? 0));
}
