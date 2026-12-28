import type { Punt } from '../../../spoor/spoorpad';
import {
  GEVELS, INHAM_M, krimp, LAATSTE_RIJ, laatsteRij, OMTREK, RIJHOOGTE, TERUG_M, TERUG_RIJ, UITSTEKEND, VAK_M,
} from './maten';
import { zetKruin } from './kruin';
import { KRUINEN } from './kruinen';
import { openingshoogte, randenVan, regelstukken } from './opening';
import { VOET_M } from '../nagebouwd';
import { SOORT, type Balk, type Ruit, type Wand } from './typen';

/** Het raster staat zo ver voor het glas; daardoor ligt het glas in de schaduw. */
export const DIEP_M = 0.55;
export const [STIJL_M, REGEL_M] = [0.42, 0.48];
/** De regels liggen een haar achter de stijlen, zodat de vlakken niet door elkaar flikkeren. */
const DIEPER_M = 0.03;
/** Dikte van de betegelde rand om een opening. */
const RAND_M = 0.42;

const lengte = ([ax, az]: Punt, [bx, bz]: Punt) => Math.hypot(bx - ax, bz - az);

const gevelWand = ({ naam, a, b, vakken }: (typeof GEVELS)[number]): Wand =>
  ({ gevel: naam, a, b, vakken, begin: 0, rijen: [0, laatsteRij(naam)] });

interface Raster {
  balken: Balk[];
  ruiten: Ruit[];
}

/** Maten van een wand, en de weg van een plek langs de gevel naar meters rond de hoek. */
export function meetWand({ a, b, vakken }: Pick<Wand, 'a' | 'b' | 'vakken'>) {
  const ver = lengte(a, b);
  const richting: Punt = [(b[0] - a[0]) / ver, (b[1] - a[1]) / ver];
  return {
    richting,
    breed: ver / vakken,
    binnen: (langs: number, diep: number): Punt =>
      [a[0] + richting[0] * langs + richting[1] * diep, a[1] + richting[1] * langs - richting[0] * diep],
  };
}

type Zet = (langs: number, y: number, diep: number, maat: Balk['maat'], stijging?: number) => void;

export function maakZet(wand: Pick<Wand, 'a' | 'b' | 'vakken'>, balken: Balk[]): Zet {
  const { richting, binnen } = meetWand(wand);
  return (langs, y, diep, maat, stijging) => {
    const [x, z] = binnen(langs, diep);
    balken.push({ midden: [x, y, z], richting, maat, ...(stijging && { stijging }) });
  };
}

function zetStijlen({ gevel, vakken, begin, rijen: [van, tot] }: Wand, breed: number, zet: Zet) {
  const [voet, boven] = [RIJHOOGTE[van]!, RIJHOOGTE[tot + 1]!];
  // Op de laatste hoek zet de volgende wand zijn eerste stijl.
  for (let lijn = 0; lijn < vakken; lijn++) {
    const schuif = lijn === 0 ? STIJL_M / 2 : lijn === vakken ? -STIJL_M / 2 : 0;
    const naast = [-0.01, 0.01].map((kant) => openingshoogte(gevel, begin + lijn + kant));
    const onder = Math.max(voet, Math.min(...naast));
    if (onder < boven) zet(lijn * breed + schuif, (onder + boven) / 2, DIEP_M / 2, [STIJL_M, boven - onder, DIEP_M]);
  }
}

function zetBalken(wand: Wand, balken: Balk[]) {
  const { gevel, vakken, begin, rijen: [van, tot] } = wand;
  const { breed } = meetWand(wand);
  const zet = maakZet(wand, balken);
  zetStijlen(wand, breed, zet);
  for (let rij = van; rij <= tot; rij++) {
    for (const [eerste, laatste] of regelstukken(gevel, RIJHOOGTE[rij + 1]!, [begin, begin + vakken])) {
      const uit = gevel === UITSTEKEND.gevel && eerste === 0 && UITSTEKEND.rijen.some((r) => r === rij) ? UITSTEKEND.meters : 0;
      const maat = [(laatste - eerste) * breed - 2 * DIEPER_M + uit, REGEL_M, DIEP_M - DIEPER_M] as const;
      zet(((eerste + laatste) / 2 - begin) * breed - uit / 2, RIJHOOGTE[rij + 1]!, (DIEP_M + DIEPER_M) / 2, maat);
    }
  }
}

/** Betegelde voet onder elke gevel, voor waar de straat lager ligt dan het plein. */
function zetVoet(balken: Balk[]) {
  for (const gevel of GEVELS) {
    const lang = gevel.vakken * meetWand(gevel).breed;
    maakZet(gevel, balken)(lang / 2, -VOET_M / 2, DIEP_M / 2, [lang, VOET_M, DIEP_M]);
  }
}

/** Betegelde rand langs de bovenkant van elke opening. */
function zetRanden(balken: Balk[]) {
  for (const gevel of GEVELS) {
    const { breed } = meetWand(gevel);
    const zet = maakZet(gevel, balken);
    for (const { van, tot } of randenVan(gevel.naam)) {
      const [lang, hoogte] = [(tot[0] - van[0]) * breed, (van[1] + tot[1]) / 2];
      if (lang < 0.01) zet(van[0] * breed, hoogte, DIEP_M / 2, [RAND_M, Math.abs(tot[1] - van[1]) + RAND_M, DIEP_M + 0.04]);
      else zet(((van[0] + tot[0]) / 2) * breed, hoogte + RAND_M / 2, DIEP_M / 2, [lang, RAND_M, DIEP_M + 0.02], tot[1] - van[1]);
    }
  }
}

function zetRuiten(wand: Wand, ruiten: Ruit[]) {
  const { breed, binnen } = meetWand(wand);
  const { vakken, begin, rijen: [van, tot] } = wand;
  const [a, b] = [binnen(0, DIEP_M), binnen(vakken * breed, DIEP_M)];
  for (let rij = van; rij <= tot; rij++) {
    const [onder, boven] = [RIJHOOGTE[rij]!, RIJHOOGTE[rij + 1]!];
    ruiten.push({ a, b, onder, boven, kolommen: [begin, begin + vakken], rij, soort: rij === 0 ? SOORT.begane : SOORT.woning });
  }
}

/** Het glas van een opening ligt als één beeld een haar voor de gewone ramen en volgt de bovenrand. */
function zetOpeningen(ruiten: Ruit[]) {
  for (const gevel of GEVELS) {
    const { breed, binnen } = meetWand(gevel);
    for (const { van, tot } of randenVan(gevel.naam)) {
      if (tot[0] - van[0] < 1e-6) continue;
      const [a, b] = [binnen(van[0] * breed, DIEP_M), binnen(tot[0] * breed, DIEP_M)];
      const kolommen = [van[0], tot[0]] as const;
      ruiten.push({ a, b, onder: 0, boven: van[1], bovenB: tot[1], naarVoren: 0.04, kolommen, rij: 0, soort: SOORT.opening });
    }
  }
}

/** Glas zonder raster ervoor, langs een omtrek die terug ligt. Een zijde waar het dak niet terug ligt, krijgt niets. */
const wandenTerug = (omtrek: readonly Punt[], meters: readonly number[], rij: number): Wand[] => omtrek.flatMap((a, i) => {
  const b = omtrek[(i + 1) % omtrek.length]!;
  if (meters[i] === 0) return [];
  return [{ gevel: GEVELS[i]!.naam, a, b, vakken: Math.round(lengte(a, b) / VAK_M), begin: 0, rijen: [rij, rij] as const }];
});

/** Het hele gebouw als dozen, stroken glas en dakvlakken, in meters rond de zuidoosthoek. */
export function maakRaster(): Raster & { daken: { rand: readonly Punt[]; hoogte: number }[] } {
  const [balken, ruiten]: [Balk[], Ruit[]] = [[], []];
  const [dakrand, binnenrand] = [krimp(OMTREK, INHAM_M), krimp(OMTREK, TERUG_M)];
  for (const wand of GEVELS.map(gevelWand)) {
    zetBalken(wand, balken);
    zetRuiten(wand, ruiten);
  }
  for (const kruin of KRUINEN) zetKruin(kruin, balken, ruiten);
  zetVoet(balken);
  zetRanden(balken);
  zetOpeningen(ruiten);
  const terug = [...wandenTerug(dakrand, INHAM_M, LAATSTE_RIJ), ...wandenTerug(binnenrand, TERUG_M, TERUG_RIJ)];
  for (const wand of terug) zetRuiten(wand, ruiten);
  const daken = [
    { rand: OMTREK, hoogte: RIJHOOGTE[LAATSTE_RIJ]! }, { rand: dakrand, hoogte: RIJHOOGTE[LAATSTE_RIJ + 1]! },
    { rand: binnenrand, hoogte: RIJHOOGTE[TERUG_RIJ + 1]! },
  ];
  return { balken, ruiten, daken };
}
