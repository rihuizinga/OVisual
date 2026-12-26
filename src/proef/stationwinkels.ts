import { maakToeval } from '@/lib/3d/mensen/bezetting';
import type { Stationswereld } from '@/lib/3d/station/typen';
import type { Plaats } from '@/lib/3d/wereld/typen';
import { bouwWinkel } from '@/lib/3d/winkel/bouwWinkel';
import { plaatsWinkel } from '@/lib/3d/winkel/plaatsWinkel';

/** Zet op de proefbank werkende winkels in de lege panden, zoals de wereld dat doet. */
export function zetProefwinkels(station: Stationswereld) {
  const winkels = station.winkels.flatMap(({ id, naam, soort, tint, pand: { plek, ...maat } }, i) =>
    // Op de proefbank is er geen tas, dus er past altijd iets bij.
    soort ? [plaatsWinkel(bouwWinkel({ ...maat, soort, naam, tint, toeval: maakToeval(i + 1), tasruimte: () => 1 }), plek, id)] : [],
  );
  for (const { groep } of winkels) station.groep.parent?.add(groep);
  return {
    ververs(sec: number, ik: Plaats) {
      for (const winkel of winkels) {
        winkel.groep.visible = ik.y > -6;
        winkel.ververs(sec, ik);
      }
    },
  };
}
