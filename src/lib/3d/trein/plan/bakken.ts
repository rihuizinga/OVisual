import type { Blok, Treinplan } from './typen';

/** Zoveel ruimte langs de wand nemen een stoel met armleuning en zijn stopcontact in, gemeten vanaf de stoel. */
const STOEL = 0.3;
const [SMALST, BREEDST] = [0.09, 0.15];

/** Afvalbakje bij een tafel: naast het blad als daar plaats is, want eronder zie je het niet. Anders eronder. */
export function bakBij({ langs, opzij, hoogte, maat }: Blok, { stoelen }: Pick<Treinplan, 'stoelen'>): Blok {
  const kant = Math.sign(opzij);
  const afstanden = stoelen
    .filter((stoel) => stoel.opzij * kant > 0 && stoel.langs > langs && Math.abs(stoel.hoogte + 0.7 - hoogte) < 0.01)
    .map((stoel) => stoel.langs - langs);
  const blad = maat[0] / 2 + 0.01;
  const breed = Math.min(BREEDST, Math.min(...afstanden) - STOEL - blad);
  if (breed < SMALST) return { langs, opzij: opzij + kant * (maat[1] / 2 - 0.07), hoogte: hoogte - 0.24, maat: [0.2, 0.1, 0.2] };
  return { langs: langs + blad + breed / 2, opzij: opzij + kant * (maat[1] / 2 - 0.05), hoogte: hoogte - 0.11, maat: [breed, 0.1, 0.2] };
}
