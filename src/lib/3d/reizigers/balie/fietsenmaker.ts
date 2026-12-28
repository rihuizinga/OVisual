import { maakToeval } from '@/lib/rekenen/toeval';
import { maakWegwijzer } from '../../personage/beweging/wijzen/wegwijzer';
import { fietsenmakerUiterlijk } from '../../personage/werkkleding';
import type { Fietswinkel } from '../../station/typen';
import type { Plaats } from '../../wereld/typen';
import type { Beeld } from '../beeld';
import { ver } from '../plek/meten';
import type { Reiziger } from '../typen';
import { bezoekVan, neemDienst, werkVerder } from './dienst';

const WIE = 7_303_000;
/** Sta je zo dicht voor de toonbank, dan kijkt de fietsenmaker op. */
const ZIET_JE_M = 1.6;

interface Opzet {
  winkel: Fietswinkel | undefined;
  /** Het eerste vrije nummer in de tekening. */
  vanaf: number;
  zicht: { ziet: (plek: Plaats) => boolean; teken: (plek: Plaats) => boolean };
  rustig: boolean;
}

/** De fietsenmaker achter de toonbank van Fiets & Service. Zonder die winkel, of als hij dicht is, staat er niemand. */
export function maakFietsenmaker({ winkel, vanaf, zicht, rustig }: Opzet) {
  const mens = winkel && neemDienst({
    nr: vanaf, wie: WIE, dienst: 'fietsenmaker', soort: 'fietswinkel', plek: winkel.sta, zit: false, loket: winkel.loket,
    uiterlijk: fietsenmakerUiterlijk(maakToeval(WIE)), werk: maakWegwijzer(winkel.sta),
  });
  const alle: readonly Reiziger[] = mens ? [mens.r] : [];
  if (mens) mens.r.aanwezig = winkel.open();
  return {
    alle,
    aanwezig: (): readonly Reiziger[] => alle.filter((r) => r.aanwezig),
    ververs(sec: number, ik: Plaats, beeld: Beeld) {
      if (!mens) return;
      const { r } = mens;
      // Voor jouw ogen komt of gaat er niemand.
      if (r.aanwezig !== winkel.open() && !r.aandacht && !zicht.ziet(winkel.sta)) r.aanwezig = winkel.open();
      if (r.aanwezig) {
        const bezoek = bezoekVan(r, null, null);
        const staatVoor = Math.abs(ik.y - winkel.loket.y) < 1 && ver(ik, winkel.loket) < ZIET_JE_M;
        werkVerder(mens, sec, !bezoek.bezoek && staatVoor ? { bezoek: ik } : bezoek, rustig);
      }
      beeld.zet(r, sec, r.aanwezig && zicht.teken(r.houding));
    },
  };
}
