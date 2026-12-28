import { BORD_PX, type Zijbord } from '../../../borden/tekenRoltrapbord';
import { maakRoltrappen, PERRONKANTEN, TUSSEN_Y } from '../plan';

/**
 * Bovenaan elke roltrap naar een perron staat een donkere paal met een dwarsbalk. Aan de kant van de roltrap hangen een klok, een scherm
 * met treinen en de spoornummers, schuin naar beneden en aan twee kanten te lezen; aan de andere kant een blauw bord. Van foto's van de
 * eigenaar; de maten en de tekst op het zuidelijke zijbord zijn geschat.
 */
export const MAAT = { paal: 0.18, top: 3.36, bord: 0.62, midden: 2.78, schuin: 15, dik: 0.12, uitelkaar: 0.11 } as const;
/** Zoveel meter is één beeldpunt. */
const PER_PX = MAAT.bord / BORD_PX.hoog;
/** Breedte van het digitale deel, en van elk stuk ervan. */
export const BREED = { klok: BORD_PX.klok * PER_PX, treinen: BORD_PX.treinen * PER_PX, sporen: BORD_PX.sporen * PER_PX } as const;
export const DIGITAAL_M = BREED.klok + BREED.treinen + BREED.sporen;
/** Van het midden van de paal tot de rand van een bord. */
export const SPLEET_M = 0.16;

const PAAL_V = 10.2;
/** Zo ver voor de roltrap staat de paal, tussen de trap en de roltrap in. */
const VOOR_M = 0.6;

export interface Bordpaal {
  id: string;
  /** Welke perronkant: -1 is spoor 3 en 4. */
  kant: -1 | 1;
  sporen: readonly string[];
  v: number;
  u: number;
  /** Het bord kijkt naar de liften; 0 is naar het noorden. */
  graden: 0 | 180;
  /** Aan welke kant van de paal, voor wie het leest, de roltrap ligt. */
  roltrap: 'links' | 'rechts';
  zijbord: Zijbord;
}

export const BORDPALEN: readonly Bordpaal[] = PERRONKANTEN.flatMap(({ kant, id, sporen }) =>
  maakRoltrappen().onder.filter(({ vloerOnder }) => vloerOnder === id).map((band): Bordpaal => {
    const noord = band.onder[1] < band.boven[1];
    const roltrap = (kant < 0) === noord ? 'links' : 'rechts';
    const binnen = roltrap === 'links' ? 'rechts' : 'links';
    return {
      id: band.id, kant, sporen, v: kant * PAAL_V, u: band.boven[1] + (noord ? VOOR_M : -VOOR_M), graden: noord ? 180 : 0, roltrap,
      zijbord: noord
        ? { tekst: 'Stationshal', beeld: 'uitgang', pijl: 'rechtdoor', strook: binnen, groen: true }
        : { tekst: 'Fietsenstalling', beeld: 'fiets', pijl: binnen, strook: binnen },
    };
  }));

export const VOET_Y = TUSSEN_Y;
