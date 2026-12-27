import type { Coordinaat } from '@/services/ov/types';
import type { Punt } from '../../../spoor/spoorpad';
import { maakProjectie } from '../../../spoor/wereld';
import { ligtOp } from './zoekGrond';

/**
 * Water dat duidelijk dieper onder de straat ligt dan elders, gemeten met de hoogtekaart (AHN): het verschil tussen het water en
 * de kade ernaast. Elk punt wijst één stuk water op de kaart aan. Het peil moet onder een brug verspringen, want in open water zie
 * je dat als een muurtje.
 */
const DIEP_WATER = [
  // De grachten rond station Delft en het Huis van Delft: kades op 1,8 tot 1,9 meter boven NAP, water op 0,4 eronder.
  {
    diepte: 2.25,
    punten: [[52.00583, 4.35871], [52.00937, 4.35502], [52.00929, 4.3556], [52.00951, 4.35549], [52.00894, 4.35526], [52.00906, 4.35537]],
  },
] as const;

/**
 * Hier knippen we een stuk water in tweeën, tussen twee hoekpunten op de oevers onder een brug. Voorbij de brede brug ten noorden van
 * station Delft zakt de straat zelf (AHN), en daar geldt het gewone peil.
 */
const KNIPPEN = [[[52.0089525, 4.354683], [52.0088923, 4.3547197]]] as const;
/** Zo dicht bij een hoekpunt van de kaart ligt een plek van een knip. */
const RAAK_M = 1;

function knip([ring, ...gaten]: Punt[][], [a, b]: readonly [Punt, Punt]): Punt[][][] {
  const vind = ([x, z]: Punt) => {
    const ver = ring!.map(([px, pz]) => Math.hypot(px - x, pz - z));
    const dichtst = Math.min(...ver);
    return dichtst < RAAK_M ? ver.indexOf(dichtst) : -1;
  };
  const [van, tot] = [vind(a), vind(b)].sort((p, q) => p - q) as [number, number];
  if (van < 0 || tot === van || gaten.length) return [[ring!, ...gaten]];
  return [[ring!.slice(van, tot + 1)], [[...ring!.slice(tot), ...ring!.slice(0, van + 1)]]];
}

export interface Waterstuk { ringen: Punt[][]; diepte?: number }

/** Geeft per stuk water hoe diep het onder de straat ligt; zonder diepte geldt het gewone peil. Soms wordt één stuk er twee. */
export function maakWaterdiepte(station: Coordinaat): (ringen: readonly (readonly Punt[])[]) => Waterstuk[] {
  const naar = maakProjectie(station);
  const plekken = DIEP_WATER.map(({ diepte, punten }) => ({ diepte, punten: punten.map(([lat, lng]) => naar([lat, lng])) }));
  const knippen = KNIPPEN.map(([a, b]) => [naar([...a]), naar([...b])] as const);
  return (water) => {
    let stukken: Punt[][][] = [water.map((ring) => [...ring])];
    for (const lijn of knippen) stukken = stukken.flatMap((ringen) => knip(ringen, lijn));
    return stukken.map((ringen) => {
      const diepte = plekken.find(({ punten }) => punten.some((punt) => ligtOp(punt, ringen)))?.diepte;
      return { ringen, ...(diepte && { diepte }) };
    });
  };
}
