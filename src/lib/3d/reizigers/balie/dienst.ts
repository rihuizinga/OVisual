import type { Balie } from '@/lib/gesprek';
import { beginRoute } from '../../navigatie';
import type { Personagehouding } from '../../personage/beweging/beweger';
import type { Baliebezoek } from '../../personage/beweging/zitten/balie';
import type { Uiterlijk } from '../../personage/uiterlijk';
import type { Plaats, Stand } from '../../wereld/typen';
import { maakReiziger } from '../reiziger';
import type { Reiziger } from '../typen';

/** Een marktkoopman reikt je ook aan wat je koopt. */
type Klantbezoek = Baliebezoek & { geeft?: boolean };

export interface Werk {
  volg: (sec: number, bezoek?: Klantbezoek) => Personagehouding;
}

export interface Medewerker {
  r: Reiziger;
  werk: Werk;
}

interface Dienst {
  nr: number;
  /** Vast nummer, zodat je hier steeds dezelfde mensen treft en zij jou nog kennen. */
  wie: number;
  dienst: 'reisinfo' | 'gemeente' | 'markt' | 'fietsenmaker';
  soort: Balie;
  plek: Stand;
  zit: boolean;
  loket: Stand;
  uiterlijk: Uiterlijk;
  werk: Werk;
}

/** Iemand die op een vaste plek werkt. */
export function neemDienst({ nr, wie, dienst, soort, plek: { x, y, z, hoek }, zit, loket, uiterlijk, werk }: Dienst): Medewerker {
  const r: Reiziger = Object.assign(maakReiziger(nr), {
    wie, dienst, balie: { soort, loket, bezet: false }, uiterlijk,
    loper: beginRoute({ x, y, z }, [{ x, y, z }], 0, hoek), thuis: { x, y, z }, zit: zit ? 1 : 0, houding: werk.volg(0),
  });
  return { r, werk };
}

/** Praat jij met deze persoon, dan gaat dat voor; anders krijgt de klant aan het loket antwoord. */
export function bezoekVan({ aandacht }: Reiziger, klant: Reiziger | null, scherm: Plaats | null): Baliebezoek {
  if (aandacht) return { bezoek: aandacht.voor, praat: aandacht.gebaar === 'praten', wijst: aandacht.gebaar === 'kijken' ? scherm : null };
  // Om de beurt: praat de klant niet, dan praat de medewerker.
  return klant ? { bezoek: klant.houding, praat: klant.gebaar !== 'praten' } : {};
}

/** Eén beeld verder. Met weinig beweging blijft iemand zonder bezoek stil zitten of staan. */
export function werkVerder({ r, werk }: Medewerker, sec: number, bezoek: Klantbezoek, rustig: boolean) {
  const stil = rustig && !bezoek.bezoek && !r.houding.balie?.op;
  const { gezicht } = r.aandacht ?? {};
  r.houding = werk.volg(stil ? 0 : sec, bezoek);
  if (gezicht) r.houding.gezicht = gezicht;
}
