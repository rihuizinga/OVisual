import type { Plint, Raam } from '../typen';
import { oppervlak, snijBlok, type Blok, type Hoek } from './knip';
import { RAAMMAAT } from './raammaat';

export interface Gevel {
  breed: number;
  /** Hoogte in meters tot waar ramen kunnen zitten. */
  goot: number;
  /** Hoogte waar de muur begint, bijvoorbeeld boven een lager dak. */
  onder: number;
  raam: Raam;
  plint: Plint;
  /** Aantal vakken naast elkaar, als we dat weten. */
  ramen?: number;
}

/** Zoveel muur hoort er rond een raam te zitten, als het vak dat toelaat. */
const RUIMTE_M = 0.4;
/** Kleine kiertjes tussen driehoeken van de bron tellen niet. */
const HEEL = 0.985;

/** Passen er minder ramen dan dit deel, dan blijft de hele muur dicht. Dat scheelt ook snijwerk. */
const MINSTENS = 0.25;

export const aantalRamen = (breed: number, raam: Raam) => Math.max(1, Math.floor((breed - 0.2) / RAAMMAAT[raam].vak[0] + 0.3));

/** Dezelfde verdeling als `TEKEN_MUUR` in `glsl/tekenPand.ts`; `null` als er op deze muur geen ramen komen. */
function verdeel({ breed, goot, onder, raam, ramen }: Gevel) {
  const [begin, { vak, raam: maat, borst }] = [onder > 1.2 ? onder : 0, RAAMMAAT[raam]];
  const hoogte = Math.max(goot, 0.5) - begin;
  if (raam === 'geen' || breed < 1.1 || hoogte < 0.9) return null;
  const lagen = Math.max(1, Math.floor(hoogte / vak[1] + 0.35));
  const aantal = ramen ?? aantalRamen(breed, raam);
  const kerk = raam === 'kerk';
  return {
    begin, lagen, aantal, maat: [breed / aantal, hoogte / lagen] as const,
    raam: [maat[0], kerk ? hoogte * 0.5 : maat[1]] as const, borst: kerk ? hoogte * 0.24 : borst,
  };
}

/** De plek die een raam nodig heeft, met wat muur eromheen. Een pui of voordeur op straat begint bijna bij de grond. */
function raamblok(v: NonNullable<ReturnType<typeof verdeel>>, plint: Plint, i: number, j: number): Blok {
  const [vakX, vakY] = v.maat;
  const pui = j === 0 && v.begin === 0 && plint !== 'muur';
  const breed = pui && plint !== 'voordeur' ? vakX - 0.16 : Math.min(v.raam[0], vakX - 0.25);
  const hoog = Math.min(v.raam[1], vakY - v.borst - 0.3);
  const opzij = Math.min(RUIMTE_M, Math.max(0, (vakX - breed) / 2 - 0.02));
  const [midden, vloer] = [(i + 0.5) * vakX, v.begin + j * vakY];
  return [midden - breed / 2 - opzij, vloer + (pui ? 0.15 : v.borst - 0.05), midden + breed / 2 + opzij, vloer + v.borst + hoog + 0.15];
}

/** Aaneengesloten vakken worden één blok; dat scheelt snijwerk. Een vak zonder muur mag bij beide. */
function voegSamen(rijen: readonly (readonly ('heel' | 'dicht' | 'leeg')[])[]) {
  const blokken: { van: number; tot: number; onder: number; boven: number }[] = [];
  rijen.forEach((rij, j) => {
    for (let i = 0; i < rij.length; i++) {
      const van = i;
      let dicht = false;
      for (; i < rij.length && rij[i] !== 'heel'; i++) dicht ||= rij[i] === 'dicht';
      if (!dicht) continue;
      const eronder = blokken.find((blok) => blok.boven === j && blok.van === van && blok.tot === i);
      if (eronder) eronder.boven = j + 1;
      else blokken.push({ van, tot: i, onder: j, boven: j + 1 });
    }
  });
  return blokken;
}

/** Een gewone rechthoekige gevel mist nergens iets. Dat zie je aan de oppervlakte, zonder elk raam na te meten. */
function isRechthoek(v: NonNullable<ReturnType<typeof verdeel>>, gevel: Gevel, driehoeken: readonly (readonly Hoek[])[]): boolean {
  let [onder, boven, som] = [Infinity, -Infinity, 0];
  for (const hoeken of driehoeken) {
    som += oppervlak(hoeken);
    for (const hoek of hoeken) [onder, boven] = [Math.min(onder, hoek[1]!), Math.max(boven, hoek[1]!)];
  }
  const eerste = raamblok(v, gevel.plint, 0, 0);
  const laatste = raamblok(v, gevel.plint, 0, v.lagen - 1);
  const kleinste = (eerste[2] - eerste[0]) * Math.min(eerste[3] - eerste[1], laatste[3] - laatste[1]);
  return onder <= eerste[1] && boven >= laatste[3] && gevel.breed * (boven - onder) - som < (1 - HEEL) * kleinste;
}

/**
 * Vakken van een gevel waar een raam niet helemaal op past, zoals onder een schuine dakrand of waar de muur een hap mist.
 * Daar komt geen raam: weglaten is beter dan doorsnijden. Elke driehoek is een lijst hoeken in meters op de muur.
 */
export function zoekDichteVakken(gevel: Gevel, driehoeken: readonly (readonly Hoek[])[]): Blok[] {
  const v = verdeel(gevel);
  if (!v || isRechthoek(v, gevel, driehoeken)) return [];
  const [vakX, vakY] = v.maat;
  const kaders = driehoeken.map((hoeken) => ({
    hoeken, x0: Math.min(...hoeken.map((h) => h[0]!)), x1: Math.max(...hoeken.map((h) => h[0]!)),
    y0: Math.min(...hoeken.map((h) => h[1]!)), y1: Math.max(...hoeken.map((h) => h[1]!)),
  }));
  const bedekt = (blok: Blok) => kaders.reduce((som, { hoeken, x0, x1, y0, y1 }) =>
    (x1 <= blok[0] || x0 >= blok[2] || y1 <= blok[1] || y0 >= blok[3] ? som : som + oppervlak(snijBlok(hoeken, blok).binnen)), 0);
  const rijen = Array.from({ length: v.lagen }, (_, j) => Array.from({ length: v.aantal }, (_, i) => {
    const blok = raamblok(v, gevel.plint, i, j);
    const vol = bedekt(blok);
    if (vol >= HEEL * (blok[2] - blok[0]) * (blok[3] - blok[1])) return 'heel';
    return vol > 0 ? 'dicht' : 'leeg';
  }));
  const [heel, dicht] = ['heel', 'dicht'].map((soort) => rijen.flat().filter((vak) => vak === soort).length) as [number, number];
  if (dicht > 0 && heel < MINSTENS * (heel + dicht)) return [[-1, -1, gevel.breed + 1, 1000]];
  return voegSamen(rijen).map(({ van, tot, onder, boven }): Blok =>
    [van * vakX, v.begin + onder * vakY, tot * vakX, v.begin + boven * vakY]);
}
