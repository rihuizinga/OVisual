import { maakBocht } from '../../../wegen/bocht';
import { leesPunten, type Wegennet } from '../../../wegen/wegennet';
import type { Punt } from '../../spoor/spoorpad';

/** Zo hard rijdt het verkeer: dertig in de straat, stapvoets op een erf. */
const [STRAAT_MS, ERF_MS] = [7.8, 3.2];
/** Zijwaartse versnelling in een bocht, en langzamer dan dit rijdt niemand een bocht. */
const [BOCHT_MS2, BOCHT_MIN_MS] = [2, 2.2];

/** Een stuk rijstrook of een bocht tussen twee stroken. */
export interface Stuk {
  id: string;
  punten: readonly Punt[];
  lengte: number;
  /** Zo hard mag je er. */
  top: number;
  /** De strook waar je uitkomt. */
  naar: number;
  bocht: boolean;
}

export interface Rijnet {
  stroken: readonly Stuk[];
  verder: (strook: number) => readonly number[];
  bocht: (van: number, naar: number) => Stuk;
}

const stap = (punten: readonly Punt[], i: number) => Math.hypot(punten[i + 1]![0] - punten[i]![0], punten[i + 1]![1] - punten[i]![1]);
const lengteVan = (punten: readonly Punt[]) => punten.slice(1).reduce((som, _, i) => som + stap(punten, i), 0);
const hoekVan = ([ax, az]: Punt, [bx, bz]: Punt) => Math.atan2(bx - ax, az - bz);
export const verschil = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

export interface Padplek { x: number; z: number; hoek: number }

/** Waar je bent na zoveel meter langs deze punten; ervoor en erna gaat de lijn rechtdoor. */
export function plekIn(punten: readonly Punt[], langs: number): Padplek {
  let [i, over] = [0, langs];
  while (i < punten.length - 2 && over > stap(punten, i)) over -= stap(punten, i++);
  const [[ax, az], [bx, bz]]: [Punt, Punt] = [punten[i]!, punten[i + 1]!];
  const t = over / (stap(punten, i) || 1);
  return { x: ax + (bx - ax) * t, z: az + (bz - az) * t, hoek: hoekVan([ax, az], [bx, bz]) };
}

/** Hoe hard je door deze punten kunt sturen. */
function bochtsnelheid(punten: readonly Punt[], lengte: number): number {
  const om = Math.abs(verschil(hoekVan(punten.at(-2)!, punten.at(-1)!), hoekVan(punten[0]!, punten[1]!)));
  return Math.max(BOCHT_MIN_MS, Math.sqrt((BOCHT_MS2 * lengte) / Math.max(0.01, om)));
}

/** Alle rijstroken rond het station, met de bochten ertussen. */
export function maakRijnet({ stroken }: Pick<Wegennet, 'stroken'>): Rijnet {
  const banen = stroken.map((strook, i): Stuk => {
    const punten = leesPunten(strook);
    return { id: `${i}`, punten, lengte: lengteVan(punten), top: strook.erf ? ERF_MS : STRAAT_MS, naar: i, bocht: false };
  });
  const bochten = new Map<string, Stuk>();
  return {
    stroken: banen,
    verder: (strook) => stroken[strook]!.verder,
    bocht(van, naar) {
      const id = `${van}-${naar}`;
      const oud = bochten.get(id);
      if (oud) return oud;
      const punten = maakBocht(banen[van]!.punten, banen[naar]!.punten);
      const lengte = lengteVan(punten);
      const top = Math.min(banen[van]!.top, banen[naar]!.top, bochtsnelheid(punten, lengte));
      const nieuw = { id, punten, lengte, top, naar, bocht: true };
      bochten.set(id, nieuw);
      return nieuw;
    },
  };
}
