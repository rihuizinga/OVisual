import type { Pandgegevens } from '../typen';

const NAAST_M = 11;
const VAK_M = 12;
/** Tot dit jaar bouwde men in een straat vaak huis voor huis. */
const LOS_TOT = 1890;

/** Hoort dit huis bij het huis ernaast? Zelfde jaar, zelfde hoogte en even groot. */
export function zelfdeRij(a: Pandgegevens, b: Pandgegevens): boolean {
  return a.bouwjaar === b.bouwjaar && a.bouwjaar > LOS_TOT && Math.abs(a.hoogte - b.hoogte) < 0.9 && Math.abs(a.goot - b.goot) < 0.9
    && Math.min(a.grondvlak, b.grondvlak) > 0.6 * Math.max(a.grondvlak, b.grondvlak) && Math.hypot(a.x - b.x, a.z - b.z) < NAAST_M;
}

/** Geeft per gebouw een naam waaruit kleur en toeval volgen. Huizen uit één rij delen die naam. */
export function vindRijen(panden: readonly Pandgegevens[]): string[] {
  const baas = panden.map((_, i) => i);
  const zoek = (i: number): number => (baas[i] === i ? i : (baas[i] = zoek(baas[i]!)));
  const vakken = new Map<string, number[]>();
  const vak = (x: number, z: number) => `${Math.floor(x / VAK_M)},${Math.floor(z / VAK_M)}`;
  panden.forEach((pand, i) => {
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        for (const j of vakken.get(vak(pand.x + dx * VAK_M, pand.z + dz * VAK_M)) ?? []) {
          if (zelfdeRij(pand, panden[j]!)) baas[zoek(i)] = zoek(j);
        }
      }
    }
    const sleutel = vak(pand.x, pand.z);
    const lijst = vakken.get(sleutel);
    if (lijst) lijst.push(i);
    else vakken.set(sleutel, [i]);
  });
  // Het laagste nummer in de rij is overal hetzelfde, in welke volgorde de gebouwen ook komen.
  const naam = new Map<number, string>();
  panden.forEach(({ bag }, i) => {
    const eerste = naam.get(zoek(i));
    if (eerste === undefined || bag < eerste) naam.set(zoek(i), bag);
  });
  return panden.map((_, i) => naam.get(zoek(i))!);
}
