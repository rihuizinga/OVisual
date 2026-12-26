import type { Punt } from '../../src/lib/3d/spoor/spoorpad.ts';
import type { Lagenkaart, Pad } from './lagen.ts';
import { kruisen } from './meetkunde.ts';

const HELLING_M = 40;
/** Steiler dan dit is geen helling meer; dan blijft de overgang onbekend. */
const MIN_HELLING_M = 14;
const VOOR_SPOOR_M = 6;
const STAP_M = 4;

export type Punt3 = readonly [x: number, z: number, niveau: number];

const afstand = (a: Punt, b: Punt) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Punten om de paar meter, met de afstand langs de lijn. */
function verdeel(lijn: readonly Punt[], stap: number): { punt: Punt; langs: number }[] {
  let langs = 0;
  return lijn.flatMap((punt, i) => {
    if (i === 0) return [{ punt, langs }];
    const vorige = lijn[i - 1]!;
    const lengte = afstand(vorige, punt);
    const delen = Math.max(1, Math.ceil(lengte / stap));
    const uit = Array.from({ length: delen }, (_, j) => {
      const t = (j + 1) / delen;
      return { punt: [vorige[0] + (punt[0] - vorige[0]) * t, vorige[1] + (punt[1] - vorige[1]) * t] as Punt, langs: langs + lengte * t };
    });
    langs += lengte;
    return uit;
  });
}

const lengteVan = (lijn: readonly Punt[]) => lijn.reduce((som, punt, i) => (i ? som + afstand(lijn[i - 1]!, punt) : 0), 0);

/** Afstand over de paden vanaf een knoop, tot hooguit een hellinglengte ver. */
function afstandenVanaf(begin: number, paden: Pad[]): Map<number, number> {
  const uit = new Map([[begin, 0]]);
  const rij = [begin];
  for (const id of rij) {
    for (const { van, naar, lijn } of paden) {
      if (van !== id && naar !== id) continue;
      const [buur, ver] = [van === id ? naar : van, uit.get(id)! + lengteVan(lijn)];
      if (ver >= (uit.get(buur) ?? HELLING_M)) continue;
      uit.set(buur, ver);
      rij.push(buur);
    }
  }
  return uit;
}

interface Helling {
  naarNiveau: number;
  lengte: number;
  afstanden: Map<number, number>;
}

function totSpoor(paden: Pad[], afstanden: Map<number, number>, treinsporen: Punt[][]): number {
  let kortst = Infinity;
  for (const { van, naar, lijn } of paden) {
    const [a, b] = [afstanden.get(van) ?? Infinity, afstanden.get(naar) ?? Infinity];
    if (Math.min(a, b) > HELLING_M) continue;
    const punten = verdeel(lijn, 1);
    const lengte = punten.at(-1)!.langs;
    punten.forEach(({ punt, langs }, i) => {
      if (i === 0 || !treinsporen.some((spoor) => kruisen([punten[i - 1]!.punt, punt], spoor))) return;
      kortst = Math.min(kortst, a + langs, b + lengte - langs);
    });
  }
  return kortst;
}

/**
 * Een tunnel die zonder trap op de straat uitkomt, loopt daar schuin. Dat de paden aansluiten staat op de kaart;
 * hoe steil het is niet, dus de lengte is een benadering. Past het niet voor het spoor, dan blijft de overgang onbekend.
 */
export function maakHellingen(paden: Pad[], overgangen: readonly number[], { treinsporen }: Lagenkaart): Map<Pad, Punt3[]> {
  const perNiveau = new Map<number, Helling[]>();
  for (const id of overgangen) {
    const niveaus = [...new Set(paden.filter(({ van, naar }) => van === id || naar === id).map(({ niveau }) => niveau))];
    const vlak = niveaus.sort((a, b) => Math.abs(a) - Math.abs(b))[0]!;
    // Liefst loopt de tunnel schuin; ligt het spoor daar te dichtbij, dan de weg ernaartoe.
    for (const anders of niveaus.slice(1)) {
      for (const [niveau, naarNiveau] of [[anders, vlak], [vlak, anders]] as const) {
        const laag = paden.filter((pad) => pad.niveau === niveau);
        const afstanden = afstandenVanaf(id, laag);
        const lengte = Math.min(HELLING_M, totSpoor(laag, afstanden, treinsporen) - VOOR_SPOOR_M);
        if (lengte < MIN_HELLING_M) continue;
        perNiveau.set(niveau, [...(perNiveau.get(niveau) ?? []), { naarNiveau, lengte, afstanden }]);
        break;
      }
    }
  }
  return new Map(paden.flatMap((pad): [Pad, Punt3[]][] => {
    const hellingen = (perNiveau.get(pad.niveau) ?? []).filter(({ afstanden }) => afstanden.has(pad.van) || afstanden.has(pad.naar));
    if (hellingen.length === 0) return [];
    const punten = verdeel(pad.lijn, STAP_M);
    const lengte = punten.at(-1)!.langs;
    return [[pad, punten.map(({ punt, langs }): Punt3 => {
      let hoogst = pad.niveau;
      for (const { naarNiveau, lengte: helling, afstanden } of hellingen) {
        const ver = Math.min((afstanden.get(pad.van) ?? Infinity) + langs, (afstanden.get(pad.naar) ?? Infinity) + lengte - langs);
        const niveau = naarNiveau + (pad.niveau - naarNiveau) * Math.min(1, ver / helling);
        if (Math.abs(niveau - naarNiveau) < Math.abs(hoogst - naarNiveau)) hoogst = niveau;
      }
      return [...punt, hoogst];
    })]];
  }));
}
