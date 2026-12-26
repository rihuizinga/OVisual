import { meng } from '@/lib/rekenen/getal';
import type { Punt } from '../../../spoor/spoorpad';
import { GEVELS, krimp, LAATSTE_RIJ, OMTREK, OPENINGEN, RIJHOOGTE, TERUG_RIJ, TOPPEN, UITSTEKEND, VAK_M, type Vakkenreeks } from './maten';
import { SOORT, type Balk, type Gevelnaam, type Ruit, type Wand } from './typen';

/** Het raster staat zo ver voor het glas; daardoor ligt het glas diep in de schaduw. */
export const DIEP_M = 0.9;
const [STIJL_M, REGEL_M] = [0.6, 0.6];
/** De regels liggen een haar achter de stijlen, zodat de vlakken niet door elkaar flikkeren. */
const TERUG_M = 0.05;

const lengte = ([ax, az]: Punt, [bx, bz]: Punt) => Math.hypot(bx - ax, bz - az);

const gevelWand = ({ naam, a, b, vakken }: (typeof GEVELS)[number]): Wand =>
  ({ gevel: naam, a, b, vakken, begin: 0, rijen: [0, LAATSTE_RIJ] });

/** Boven een gevel staat alleen het raster nog; dat loopt precies door op de gevel eronder. */
function wandVanTop({ gevel, kolommen: [van, tot], rijen }: Vakkenreeks): Wand {
  const { a, b, vakken } = GEVELS.find(({ naam }) => naam === gevel)!;
  const op = (kolom: number): Punt => [meng(a[0], b[0], kolom / vakken), meng(a[1], b[1], kolom / vakken)];
  return { gevel, a: op(van), b: op(tot + 1), vakken: tot - van + 1, begin: van, rijen, open: true };
}

const inReeks = (gevel: Gevelnaam, kolom: number, rij: number) => (reeks: Vakkenreeks) =>
  reeks.gevel === gevel && kolom >= reeks.kolommen[0] && kolom <= reeks.kolommen[1] && rij >= reeks.rijen[0] && rij <= reeks.rijen[1];

/** Aaneengesloten stukken waarvoor `telt` waar is, als [eerste, laatste]. */
function stukken(aantal: number, telt: (i: number) => boolean): [number, number][] {
  const uit: [number, number][] = [];
  for (let i = 0; i < aantal; i++) {
    if (!telt(i)) continue;
    const vorig = uit.at(-1);
    if (vorig && vorig[1] === i - 1) vorig[1] = i;
    else uit.push([i, i]);
  }
  return uit;
}

interface Raster {
  balken: Balk[];
  ruiten: Ruit[];
  /** Open raster boven het dak; alleen de eenvoudige vorm tekent dat als vlak. */
  toppen: Ruit[];
}

const soortVan = (wand: Wand, rij: number, opening: boolean) => {
  if (wand.open) return SOORT.top;
  if (opening) return SOORT.opening;
  return rij === 0 ? SOORT.begane : SOORT.woning;
};

/** Maten van een wand, en de weg van een plek langs de gevel naar meters rond de hoek. */
function meetWand(wand: Wand) {
  const { gevel, a, b, vakken, begin } = wand;
  const ver = lengte(a, b);
  const richting: Punt = [(b[0] - a[0]) / ver, (b[1] - a[1]) / ver];
  return {
    richting,
    breed: ver / vakken,
    binnen: (langs: number, diep: number): Punt =>
      [a[0] + richting[0] * langs + richting[1] * diep, a[1] + richting[1] * langs - richting[0] * diep],
    isOpening: (i: number, rij: number) => i >= 0 && i < vakken && OPENINGEN.some(inReeks(gevel, begin + i, rij)),
  };
}

function zetBalken(wand: Wand, balken: Balk[]) {
  const { vakken, open, rijen: [van, tot] } = wand;
  const { richting, breed, binnen, isOpening } = meetWand(wand);
  const zet = (langs: number, y: number, diep: number, maat: Balk['maat']) => {
    const [x, z] = binnen(langs, diep);
    balken.push({ midden: [x, y, z], richting, maat });
  };
  // Op de laatste hoek zet de volgende wand zijn eerste stijl.
  for (let lijn = 0; lijn < vakken + (open ? 1 : 0); lijn++) {
    const schuif = lijn === 0 ? STIJL_M / 2 : lijn === vakken ? -STIJL_M / 2 : 0;
    for (const [eerste, laatste] of stukken(tot - van + 1, (r) => !(isOpening(lijn - 1, van + r) && isOpening(lijn, van + r)))) {
      const [onder, boven] = [RIJHOOGTE[van + eerste]!, RIJHOOGTE[van + laatste + 1]!];
      zet(lijn * breed + schuif, (onder + boven) / 2, DIEP_M / 2, [STIJL_M, boven - onder, DIEP_M]);
    }
  }
  for (let rij = van; rij <= tot; rij++) {
    for (const [eerste, laatste] of stukken(vakken, (i) => !(isOpening(i, rij) && isOpening(i, rij + 1)))) {
      const uit = wand.gevel === UITSTEKEND.gevel && eerste === 0 && UITSTEKEND.rijen.some((r) => r === rij) ? UITSTEKEND.meters : 0;
      const maat = [(laatste - eerste + 1) * breed - 2 * TERUG_M + uit, REGEL_M, DIEP_M - TERUG_M] as const;
      zet(((eerste + laatste + 1) / 2) * breed - uit / 2, RIJHOOGTE[rij + 1]!, (DIEP_M + TERUG_M) / 2, maat);
    }
  }
}

function zetRuiten(wand: Wand, ruiten: Ruit[]) {
  const { breed, binnen, isOpening } = meetWand(wand);
  for (let rij = wand.rijen[0]; rij <= wand.rijen[1]; rij++) {
    for (const opening of [false, true]) {
      for (const [eerste, laatste] of stukken(wand.vakken, (i) => isOpening(i, rij) === opening)) {
        ruiten.push({
          a: binnen(eerste * breed, DIEP_M), b: binnen((laatste + 1) * breed, DIEP_M), onder: RIJHOOGTE[rij]!, boven: RIJHOOGTE[rij + 1]!,
          kolommen: [wand.begin + eerste, wand.begin + laatste + 1], rij, soort: soortVan(wand, rij, opening),
        });
      }
    }
  }
}

/** De verdieping achter de toppen: glas zonder raster ervoor. */
function wandenTerug(omtrek: readonly Punt[]): Wand[] {
  return omtrek.map((a, i): Wand => {
    const b = omtrek[(i + 1) % omtrek.length]!;
    return { gevel: GEVELS[i]!.naam, a, b, vakken: Math.round(lengte(a, b) / VAK_M), begin: 0, rijen: [TERUG_RIJ, TERUG_RIJ] };
  });
}

/** Het hele gebouw als dozen, stroken glas en dakvlakken, in meters rond de zuidoosthoek. */
export function maakRaster(): Raster & { daken: { rand: readonly Punt[]; hoogte: number }[] } {
  const [balken, ruiten, toppen]: [Balk[], Ruit[], Ruit[]] = [[], [], []];
  const binnenrand = krimp(OMTREK);
  for (const wand of [...GEVELS.map(gevelWand), ...TOPPEN.map(wandVanTop)]) {
    zetBalken(wand, balken);
    zetRuiten(wand, wand.open ? toppen : ruiten);
  }
  for (const wand of wandenTerug(binnenrand)) zetRuiten(wand, ruiten);
  const daken = [{ rand: OMTREK, hoogte: RIJHOOGTE[LAATSTE_RIJ + 1]! }, { rand: binnenrand, hoogte: RIJHOOGTE[TERUG_RIJ + 1]! }];
  return { balken, ruiten, toppen, daken };
}
