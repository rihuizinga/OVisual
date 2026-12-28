import { klem, kortsteDraai, meng } from '@/lib/rekenen/getal';
import type { Coordinaat } from '@/services/ov/types';
import type { Punt } from '../../spoor/spoorpad';
import { maakProjectie } from '../../spoor/wereld';
import type { Stand } from '../../wereld/typen';
import rondje from './rondje.json';

/** Zo hoog ligt het water in de binnenstad, gemeten vanaf de straat. */
export const WATER_Y = -1.6;
/** Rustig varen, in meters per seconde; en zo snel draait een lange boot in een bocht, in radialen per seconde. */
const [VAART_MS, DRAAI_RS, TREKT_OP] = [2, 0.11, 0.18];
/** Een radiaal draaien op de plaats telt als zoveel meter. */
const DRAAI_M = 5;

/** Waar de boot is na `t` seconden varen; `langs` is de afstand sinds de steiger. */
export interface Vaarplek extends Stand {
  snelheid: number;
  langs: number;
}

/** Een vloeiende lijn door vier punten, tussen het tweede en het derde. */
const glad = (a: number, b: number, c: number, d: number, t: number) =>
  b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));

/** Hoe hard het op elk punt hooguit kan: langzamer in een bocht, en rustig optrekken en afremmen. */
function snelheden(stappen: readonly { ver: number; draai: number; weg: number }[]): number[] {
  const grens = stappen.map(({ ver, draai, weg }) =>
    Math.min((VAART_MS * weg) / Math.max(ver, 1e-6), (DRAAI_RS * weg) / Math.max(draai, 1e-6)));
  const uit = Array.from({ length: stappen.length + 1 }, (_, i) =>
    (i === 0 || i === stappen.length ? 0 : Math.min(grens[i - 1]!, grens[i]!, VAART_MS)));
  for (let i = 1; i < uit.length; i++) uit[i] = Math.min(uit[i]!, Math.sqrt(uit[i - 1]! ** 2 + 2 * TREKT_OP * stappen[i - 1]!.weg));
  for (let i = uit.length - 2; i >= 0; i--) uit[i] = Math.min(uit[i]!, Math.sqrt(uit[i + 1]! ** 2 + 2 * TREKT_OP * stappen[i]!.weg));
  return uit;
}

/**
 * Het rondje van de Hugo de Groot: Koornmarkt, Boterbrug, Oude Delft en terug. De lijn is op de kaart uitgerekend, zodat de hele
 * boot tussen de kades past; het is onze eigen route en niet die van de echte rondvaart. `rondje.json` is in meters vanaf zijn midden.
 */
export function maakRoute(midden: Coordinaat) {
  const [dx, dz] = maakProjectie(midden)([rondje.lat, rondje.lng]);
  const punten = rondje.punten.map(([x, z, graden]) => [x! + dx, z! + dz, (graden! * Math.PI) / 180] as const);
  // De hoek mag nooit terugspringen van 360 naar 0.
  const hoeken = punten.reduce<number[]>((al, [, , hoek]) => [...al, al.length ? al.at(-1)! + kortsteDraai(hoek - al.at(-1)!) : hoek], []);
  const stappen = punten.slice(1).map(([x, z], i) => {
    const [ver, draai] = [Math.hypot(x - punten[i]![0], z - punten[i]![1]), Math.abs(hoeken[i + 1]! - hoeken[i]!)];
    return { ver, draai, weg: Math.hypot(ver, draai * DRAAI_M) };
  });
  const hard = snelheden(stappen);
  const [tijden, afstanden] = [[0], [0]];
  stappen.forEach(({ ver, weg }, i) => {
    tijden.push(tijden[i]! + (2 * weg) / (hard[i]! + hard[i + 1]!));
    afstanden.push(afstanden[i]! + ver);
  });

  function stukBij(t: number): number {
    let [laag, hoog] = [0, stappen.length - 1];
    while (laag < hoog) {
      const half = (laag + hoog + 1) >> 1;
      if (tijden[half]! <= t) laag = half;
      else hoog = half - 1;
    }
    return laag;
  }
  function plek(sec: number): Vaarplek {
    const t = klem(sec, 0, tijden.at(-1)!);
    const i = stukBij(t);
    const [duur, van, tot] = [tijden[i + 1]! - tijden[i]!, hard[i]!, hard[i + 1]!];
    const na = t - tijden[i]!;
    const deel = klem((van * na + ((tot - van) * na * na) / (2 * duur)) / stappen[i]!.weg);
    const op = (lees: (k: number) => number) =>
      glad(...([i - 1, i, i + 1, i + 2].map((k) => lees(klem(k, 0, punten.length - 1))) as [number, number, number, number]), deel);
    return {
      x: op((k) => punten[k]![0]), y: WATER_Y, z: op((k) => punten[k]![1]), hoek: op((k) => hoeken[k]!),
      snelheid: ((van + (tot - van) * (na / duur)) * stappen[i]!.ver) / stappen[i]!.weg,
      langs: afstanden[i]! + stappen[i]!.ver * deel,
    };
  }
  /** De plek na zoveel meter, zonder tijd: om te weten waar langs de route iets ligt. */
  function bij(langs: number): Stand {
    const i = klem(afstanden.findLastIndex((ver) => ver <= langs), 0, stappen.length - 1);
    const deel = klem((langs - afstanden[i]!) / Math.max(stappen[i]!.ver, 1e-6));
    const op = (k: 0 | 1) => meng(punten[i]![k], punten[i + 1]![k], deel);
    return { x: op(0), y: WATER_Y, z: op(1), hoek: meng(hoeken[i]!, hoeken[i + 1]!, deel) };
  }
  return { plek, bij, verschuiving: [dx, dz] as Punt, duur: tijden.at(-1)!, lengte: afstanden.at(-1)! };
}

export type Route = ReturnType<typeof maakRoute>;
