import type { Busweg } from './busweg';

/** Zo rustig rijdt de chauffeur; schattingen die staand prettig zijn. */
const [TREK, REM, OPZIJ] = [0.9, 1, 1.1];
/** Harder gaat hij nergens: 36 kilometer per uur. */
const TOP_MS = 10;
const STAP_M = 1;
/** Zo langzaam kruipt hij de laatste centimeters naar de halte. */
const KRUIP_MS = 0.12;

export interface Snelheidskaart {
  /** Hoe hard hij hier mag met de bochten die komen, en met de halte `stop` als hij daar moet staan. */
  mag: (langs: number, stop?: number) => number;
  /** Hoeveel seconden hij erover doet van hier tot stilstand daar. */
  duurt: (van: number, tot: number) => number;
}

function bochtgrens({ plekOp }: Busweg, langs: number): number {
  const [a, b] = [plekOp(langs - 2), plekOp(langs + 2)];
  const bocht = Math.abs(Math.atan2(a.dx * b.dz - a.dz * b.dx, a.dx * b.dx + a.dz * b.dz)) / 4;
  return Math.min(TOP_MS, Math.sqrt(OPZIJ / Math.max(bocht, 1e-4)));
}

export function maakSnelheidskaart(weg: Busweg): Snelheidskaart {
  const aantal = Math.ceil(weg.lengte / STAP_M) + 1;
  const grens = Array.from({ length: aantal }, (_, i) => bochtgrens(weg, i * STAP_M));
  // Van achteren naar voren: op tijd remmen voor de volgende bocht.
  for (let i = aantal - 2; i >= 0; i--) grens[i] = Math.min(grens[i]!, Math.sqrt(grens[i + 1]! ** 2 + 2 * REM * STAP_M));
  const mag = (langs: number, stop?: number) => {
    const deel = Math.max(0, Math.min(aantal - 1.001, langs / STAP_M));
    const i = Math.floor(deel);
    const vrij = grens[i]! + (grens[i + 1]! - grens[i]!) * (deel - i);
    return stop === undefined ? vrij : Math.min(vrij, Math.sqrt(2 * REM * Math.max(0, stop - langs)) + KRUIP_MS);
  };
  return {
    mag,
    duurt(van, tot) {
      let [sec, langs, snel] = [0, van, mag(van, tot)];
      while (langs < tot - 0.02 && sec < 600) {
        snel = Math.min(mag(langs, tot), snel + TREK * 0.1);
        langs += snel * 0.1;
        sec += 0.1;
      }
      return sec;
    },
  };
}

/** Nieuwe snelheid na `sec` seconden, op weg naar wat er mag. Voor een mens op de weg remt hij hard. */
export const volgSnelheid = (nu: number, doel: number, sec: number, nood = false): number =>
  (doel >= nu ? Math.min(doel, nu + TREK * sec) : Math.max(doel, nu - (nood ? 5 : 2.2) * sec));
