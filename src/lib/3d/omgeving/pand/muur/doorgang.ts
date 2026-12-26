import { MATERIAAL, type Doorgang } from '../typen';
import { doos, type Bouwer, type Plek3, type Verf } from '../bouwer';
import type { Muurvlak } from '../vlakken';
import type { Blok } from './knip';

/** Zo ver mag de opgegeven plek van de muur liggen. */
const NAAST_M = 1;
/** Zoveel van de opening moet in deze muur passen; tussen twee pilaren scheelt het soms een paar centimeter. */
const MINSTENS = 0.8;
/** De lijst rond een doorgang: zo breed op de muur, en zo ver steekt hij aan beide kanten uit. */
const [LIJST_M, DIEP_M] = [0.28, 0.22];

/** De gaten in deze muur, in meters op de muur. Ze beginnen net onder de straat, zodat er geen drempel blijft staan. */
export function gatenIn({ nx, nz, afstand, van, tot, onder }: Muurvlak, doorgangen: readonly Doorgang[]): Blok[] {
  return doorgangen.flatMap(({ x, z, breed, hoog }): Blok[] => {
    const [langs, muur] = [x * nz - z * nx - van, tot - van];
    const naast = Math.abs(x * nx + z * nz - afstand) > NAAST_M;
    const [links, rechts] = [Math.max(0, langs - breed / 2), Math.min(muur, langs + breed / 2)];
    if (naast || onder > 0.5 || rechts - links < breed * MINSTENS) return [];
    return [[links, -1, rechts, hoog]];
  });
}

/** Lijst van natuursteen om een gat: twee stijlen en een latei, even dik aan de straat- en de stationskant. */
export function zetLijst(bouwer: Bouwer, { nx, nz, afstand, van }: Muurvlak, [links, , rechts, hoog]: Blok, grond: number, verf: Verf) {
  const steen: Verf = { ...verf, kleur: [176, 164, 138], materiaal: MATERIAAL.natuursteen, detail: [0, 0, verf.detail[2], 0] };
  const balk = (van0: number, tot0: number, onder: number, boven: number) => {
    const langs = van + (van0 + tot0) / 2;
    const plek: Plek3 = [langs * nz + afstand * nx, grond + onder, -langs * nx + afstand * nz];
    doos(bouwer, plek, [tot0 - van0, boven - onder, DIEP_M * 2], Math.atan2(nx, nz), steen);
  };
  balk(links - LIJST_M, links, 0, hoog);
  balk(rechts, rechts + LIJST_M, 0, hoog);
  balk(links - LIJST_M, rechts + LIJST_M, hoog, hoog + LIJST_M);
}
