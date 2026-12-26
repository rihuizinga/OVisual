import { readFileSync } from 'node:fs';
import type { Coordinaat, Halte, Vervoersoort } from '../../src/services/ov/types.ts';
import { leesbareHalte } from './leesbaar.ts';
import { woorden } from '../woorden.ts';

/** Naam, breedtegraad, lengtegraad en de eerste letters van de vervoersoorten; drukste halte eerst. */
export type HalteRij = [naam: string, lat: number, lng: number, soorten: string];

const SOORTEN: Record<string, Vervoersoort> = { m: 'metro', t: 'tram', b: 'bus' };
const VOORVOEGSEL = 'halte_';

let bewaard: { rij: HalteRij; woorden: string[] }[] | null = null;
function alles() {
  bewaard ??= (JSON.parse(readFileSync(new URL('haltes.json', import.meta.url), 'utf8')) as HalteRij[])
    .map((rij) => ({ rij, woorden: woorden(rij[0]) }));
  return bewaard;
}

/** Een halte heeft geen vaste code die elke bron kent; haar plek is wel overal gelijk. */
export const halteId = ({ lat, lng }: Coordinaat) => `${VOORVOEGSEL}${lat.toFixed(4)}_${lng.toFixed(4)}`;

/** Null als dit geen halte is, maar bijvoorbeeld een station. */
export function plekVanHalte(id: string): Coordinaat | null {
  const [, lat, lng] = /^halte_(\d\d\.\d{4})_(\d\.\d{4})$/.exec(id) ?? [];
  return lat && lng ? { lat: Number(lat), lng: Number(lng) } : null;
}

export function naamVanHalte(id: string): string | null {
  const halte = alles().find(({ rij: [, lat, lng] }) => halteId({ lat, lng }) === id);
  return halte ? leesbareHalte(halte.rij[0]).naam : null;
}

/** Hoe vaak elk woord voorkomt in de namen van haltes en deze stations. */
export function halteWoorden(stations: string[]): Map<string, number> {
  const aantallen = new Map<string, number>();
  for (const namen of [...alles().map((halte) => halte.woorden), ...stations.map(woorden)]) {
    for (const woord of namen) aantallen.set(woord, (aantallen.get(woord) ?? 0) + 1);
  }
  return aantallen;
}

function maakHalte([ruw, lat, lng, soorten]: HalteRij): Halte {
  const { naam, richting } = leesbareHalte(ruw);
  return { id: halteId({ lat, lng }), naam, toelichting: richting, soorten: [...soorten].flatMap((letter) => SOORTEN[letter] ?? []) };
}

/** Haltes waarvan de plek voldoet; bekendste eerst. */
export function haltesBij(past: (plek: Coordinaat) => boolean, aantal: number): { halte: Halte; plek: Coordinaat }[] {
  return alles()
    .filter(({ rij: [, lat, lng] }) => past({ lat, lng }))
    .slice(0, aantal)
    .map(({ rij }) => ({ halte: maakHalte(rij), plek: { lat: rij[1], lng: rij[2] } }));
}

/** Eén letter is nog geen woord: bij "amsterdam c" is iemand nog aan het typen. */
export const noemtHeleWoorden = (gezocht: string[], naam: string[]) =>
  gezocht.every((deel) => deel.length > 1 && naam.includes(deel));

/** Haltes waarbij elk getypt woord het begin is van een woord in de naam; hele woorden en bekende haltes eerst. */
export function zoekHaltes(tekst: string, aantal: number, haltes = alles()): Halte[] {
  const gezocht = woorden(tekst);
  if (gezocht.length === 0) return [];
  const gevonden = haltes.filter((halte) => gezocht.every((deel) => halte.woorden.some((woord) => woord.startsWith(deel))));
  const heel = (halte: (typeof haltes)[number]) => noemtHeleWoorden(gezocht, halte.woorden);
  return [...gevonden.filter(heel), ...gevonden.filter((halte) => !heel(halte))]
    .slice(0, aantal)
    .map(({ rij }) => maakHalte(rij));
}
