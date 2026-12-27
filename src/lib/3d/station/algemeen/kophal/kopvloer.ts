import type { Punt } from '../../../spoor/spoorpad';
import type { Vak } from '../halplan';

const STAP_M = 0.5;
/** Zo ver blijft de vloer van het hart van een spoor en van het stootblok aan het eind. */
const NAAST_SPOOR_M = 2.6;
const VOOR_STOOTBLOK_M = 1;
/** Een inham smaller dan dit is geen plek waar je naartoe loopt. */
const INHAM_M = 9;
const GELIJK_M = 0.3;
/** Zo lang is de helling naar het perron: ongeveer acht procent. Dat hoogteverschil is er bij ons; hoe het echt is weten we niet. */
export const HELLING_M = 12.5;
/** Zoveel helling ligt minstens op de halvloer. */
const VOET_M = 3;
/** Een smallere kop is een punt, geen plek om het perron op te lopen. */
const KOP_M = 2.5;

export interface Kopplan {
  /** Vloer van de hal, in rechte vakken naast elkaar. Alle maten in het stelsel van het station. */
  vakken: Vak[];
  /** Hellingen van de hal naar de kop van een perron: hoog bij `u1`, laag bij `u0`. */
  hellingen: { perron: string; vak: Vak }[];
}

export interface Kopstof {
  kap: readonly Punt[];
  perrons: readonly { id: string; vlak: readonly Punt[] }[];
  sporen: readonly (readonly Punt[])[];
  /** Hier loopt de vloer verder door dan de kap, onder een ander gebouw. */
  voor?: { v: readonly [number, number]; u: number };
}

/** Waar een lijn met vaste `v` de omtrek kruist, van lage naar hoge `u`. */
function kruisingen(vlak: readonly Punt[], v: number): number[] {
  return vlak.flatMap((a, i) => {
    const b = vlak[(i + 1) % vlak.length]!;
    return (a[0] > v) === (b[0] > v) ? [] : [a[1] + ((b[1] - a[1]) * (v - a[0])) / (b[0] - a[0])];
  }).toSorted((a, b) => a - b);
}

/** Hoe ver de vloer hier onder de kap kan doorlopen tot het eerste perron of spoor. */
function strook({ kap, perrons, sporen, voor }: Kopstof, v: number): Vak | null {
  const onder = kruisingen(kap, v);
  const [u0, eind] = [voor && v > voor.v[0] && v < voor.v[1] ? voor.u : onder[0], onder.at(-1)];
  if (u0 === undefined || eind === undefined) return null;
  const koppen = perrons.flatMap(({ vlak }) => kruisingen(vlak, v)[0] ?? []);
  const blokken = sporen.flat().filter(([sv]) => Math.abs(sv - v) < NAAST_SPOOR_M).map(([, u]) => u - VOOR_STOOTBLOK_M);
  const u1 = Math.min(eind, ...koppen, ...blokken);
  return u1 - u0 > HELLING_M ? [v - STAP_M / 2, u0, v + STAP_M / 2, u1] : null;
}

/** Voegt stroken samen die even ver komen. */
const voegSamen = (stroken: readonly Vak[]) => stroken.reduce<Vak[]>((uit, vak) => {
  const vorige = uit.at(-1);
  const past = vorige && Math.abs(vorige[2] - vak[0]) < 0.01 && [1, 3].every((k) => Math.abs(vorige[k]! - vak[k]!) < GELIJK_M);
  if (!past) return [...uit, vak];
  return [...uit.slice(0, -1), [vorige[0], Math.max(vorige[1], vak[1]), vak[2], Math.min(vorige[3], vak[3])]];
}, []);

/** Haalt smalle inhammen weg: die lopen dood tussen een perron en een spoor. */
function zonderInhammen(vakken: readonly Vak[]): Vak[] {
  const uit = [...vakken];
  for (let i = 1; i < uit.length - 1; i++) {
    const [v0, u0, v1, u1] = uit[i]!;
    const tot = Math.max(uit[i - 1]![3], uit[i + 1]![3]);
    if (v1 - v0 < INHAM_M && tot < u1) uit[i] = [v0, u0, v1, tot];
  }
  return voegSamen(uit);
}

/** Alle vakken samen als één omtrek: daar gaat de straat open. */
export function kopomtrek(vakken: readonly Vak[]): Punt[] {
  const rond = [
    ...vakken.flatMap(([v0, u0, v1]): Punt[] => [[v0, u0], [v1, u0]]),
    ...vakken.toReversed().flatMap(([v0, , v1, u1]): Punt[] => [[v1, u1], [v0, u1]]),
  ];
  return rond.filter(([v, u], i) => {
    const [pv, pu] = rond.at(i - 1)!;
    return Math.hypot(v - pv, u - pu) > 0.01;
  });
}

/** De rechte kop van een perron, waar je er vanuit de hal op loopt. */
function zoekKop(vlak: readonly Punt[]): readonly [van: number, tot: number, u: number] | null {
  const voorst = Math.min(...vlak.map(([, u]) => u));
  const vs = vlak.filter(([, u]) => u - voorst < GELIJK_M).map(([v]) => v);
  const [van, tot] = [Math.min(...vs), Math.max(...vs)];
  return tot - van < KOP_M ? null : [van, tot, voorst];
}

/**
 * Een kopstation: de sporen houden op en de hal ligt voor de koppen van de perrons. De kap op de kaart is de omtrek van die hal. De vloer
 * ligt op straathoogte en loopt door tot aan de stootblokken; naar elk perron ligt een helling. Die helling is een schatting.
 */
export function maakKopplan(stof: Kopstof): Kopplan {
  const vs = stof.kap.map(([v]) => v);
  const [van, tot] = [Math.min(...vs), Math.max(...vs)];
  const stroken = Array.from({ length: Math.floor((tot - van) / STAP_M) }, (_, i) => strook(stof, van + (i + 0.5) * STAP_M));
  const vakken = zonderInhammen(voegSamen(stroken.filter((vak) => vak !== null)));
  const hellingen = stof.perrons.flatMap(({ id, vlak }): Kopplan['hellingen'] => {
    const kop = zoekKop(vlak);
    if (!kop) return [];
    const [v0, v1, u] = kop;
    // De voet ligt op de halvloer; het laatste stuk mag buiten de kap liggen, zoals bij spoor 1 in Den Haag.
    const vrij = vakken.some((vak) => (v0 + v1) / 2 > vak[0] && (v0 + v1) / 2 < vak[2]
      && vak[1] < u - HELLING_M && vak[3] > u - HELLING_M + VOET_M);
    return vrij ? [{ perron: id, vak: [v0, u - HELLING_M, v1, u] }] : [];
  });
  return { vakken, hellingen };
}
