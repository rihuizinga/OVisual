export type Punt = readonly [x: number, z: number];

export interface Spoorpad {
  punten: Punt[];
  /** Afstand langs het pad waar de trein ongeveer stopt. */
  stop: number;
  lengte: number;
}

export interface PadPlek {
  x: number;
  z: number;
  /** Rijrichting langs het pad, lengte 1. */
  dx: number;
  dz: number;
}

const AANSLUITING_M = 1;
const MAX_BOCHT_COS = Math.cos((25 * Math.PI) / 180);
const BEREIK_M = 420;

const afstand = (a: Punt, b: Punt) => Math.hypot(a[0] - b[0], a[1] - b[1]);

export function padLengte(punten: readonly Punt[]): number {
  return punten.reduce((som, punt, i) => (i ? som + afstand(punten[i - 1]!, punt) : 0), 0);
}

/** Afstand tot de lijn, en hoe ver langs de lijn dat punt ligt. */
export function dichtstOpLijn(lijn: readonly Punt[], punt: Punt): { afstand: number; langs: number } {
  let beste = { afstand: Infinity, langs: 0 };
  let langs = 0;
  for (let i = 1; i < lijn.length; i++) {
    const [a, b] = [lijn[i - 1]!, lijn[i]!];
    const lengte = afstand(a, b);
    if (lengte === 0) continue;
    const [dx, dz] = [(b[0] - a[0]) / lengte, (b[1] - a[1]) / lengte];
    const t = Math.max(0, Math.min(lengte, (punt[0] - a[0]) * dx + (punt[1] - a[1]) * dz));
    const d = afstand(punt, [a[0] + dx * t, a[1] + dz * t]);
    if (d < beste.afstand) beste = { afstand: d, langs: langs + t };
    langs += lengte;
  }
  return beste;
}

function richtingVan(a: Punt, b: Punt): Punt {
  const lengte = afstand(a, b) || 1;
  return [(b[0] - a[0]) / lengte, (b[1] - a[1]) / lengte];
}

/** Plakt aansluitende sporen achter het pad, zo rechtdoor mogelijk. */
function verleng(pad: Punt[], over: Set<readonly Punt[]>, tot: number): Punt[] {
  const uit = [...pad];
  let lengte = padLengte(uit);
  while (lengte < tot) {
    const eind = uit.at(-1)!;
    const richting = richtingVan(uit.at(-2)!, eind);
    let beste: { lijn: readonly Punt[]; vervolg: Punt[]; cos: number } | null = null;
    for (const lijn of over) {
      for (const vervolg of [[...lijn], [...lijn].reverse()]) {
        if (afstand(vervolg[0]!, eind) > AANSLUITING_M) continue;
        const r = richtingVan(vervolg[0]!, vervolg[1]!);
        const cos = r[0] * richting[0] + r[1] * richting[1];
        if (cos > (beste?.cos ?? MAX_BOCHT_COS)) beste = { lijn, vervolg, cos };
      }
    }
    if (!beste) break;
    over.delete(beste.lijn);
    uit.push(...beste.vervolg.slice(1));
    lengte = padLengte(uit);
  }
  return uit;
}

/** Zoekt het spoor bij een stopplek en volgt het naar beide kanten. */
export function maakSpoorpad(lijnen: readonly (readonly Punt[])[], stopplek: Punt): Spoorpad | null {
  const bruikbaar = lijnen.filter((lijn) => lijn.length > 1);
  const begin = bruikbaar
    .map((lijn) => ({ lijn, afstand: dichtstOpLijn(lijn, stopplek).afstand }))
    .sort((a, b) => a.afstand - b.afstand)[0];
  if (!begin || begin.afstand > 15) return null;
  const over = new Set(bruikbaar);
  over.delete(begin.lijn);
  const vooruit = verleng([...begin.lijn], over, padLengte(begin.lijn) + BEREIK_M);
  const punten = verleng(vooruit.reverse(), over, padLengte(vooruit) + BEREIK_M).reverse();
  return { punten, stop: dichtstOpLijn(punten, stopplek).langs, lengte: padLengte(punten) };
}

/** Houdt de hele trein op het spoor, ook bij een kopspoor. */
export function middenVanTrein({ stop, lengte }: Spoorpad, treinLengte: number): number {
  if (treinLengte >= lengte) return lengte / 2;
  return Math.max(treinLengte / 2, Math.min(lengte - treinLengte / 2, stop));
}

/** Geeft een snelle opzoekfunctie; buiten het pad loopt het spoor rechtdoor. */
export function maakPadzoeker(punten: readonly Punt[]): (langs: number) => PadPlek {
  const afstanden = [0];
  for (let i = 1; i < punten.length; i++) afstanden.push(afstanden[i - 1]! + afstand(punten[i - 1]!, punten[i]!));
  return (langs) => {
    let [i, tot] = [1, punten.length - 1];
    while (i < tot) {
      const midden = (i + tot) >> 1;
      if (afstanden[midden]! < langs) i = midden + 1;
      else tot = midden;
    }
    const [a, b] = [punten[i - 1]!, punten[i]!];
    const [dx, dz] = richtingVan(a, b);
    const rest = langs - afstanden[i - 1]!;
    return { x: a[0] + dx * rest, z: a[1] + dz * rest, dx, dz };
  };
}
