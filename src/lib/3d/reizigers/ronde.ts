import type { Omstander } from '../navigatie';
import type { Plaats } from '../wereld/typen';
import type { Beeld } from './beeld';
import { letOp } from './gang/aandacht';
import { groepVan } from './gang/gezelschap';
import type { maakLeven } from './gang/leven';
import { werkHoudingBij, type Loopwereld } from './gang/lopen';
import { blijfErbuiten } from './gang/losmaken';
import { houdAfstand } from './gang/ruimte';
import { maakInDeWeg } from './plek/inDeWeg';
import { opZelfdeLaag, type maakZicht } from './plek/zicht';
import type { Reiziger } from './typen';
import type { Zwartrijders } from './zwart/maakZwartrijders';

/** Dichtbij beweegt iedereen elk beeld; verder weg om de vier beelden. */
const [DICHTBIJ_M, OM_DE] = [32, 4];

/** Verdeelt het werk: geeft wie dit beeld aan de beurt is. */
export function maakBeurten() {
  let telling = 0;
  return (er: readonly Reiziger[], sec: number, ik: Plaats): Reiziger[] => {
    telling = (telling + 1) % OM_DE;
    return er.filter((r) => {
      if (r.rit?.mee) return false;
      r.achterstand += sec;
      if (r.rit) return true;
      const { nr, loper: { plek } } = groepVan(r)[0]!;
      return nr % OM_DE === telling || (opZelfdeLaag(ik, plek) && Math.hypot(plek.x - ik.x, plek.z - ik.z) < DICHTBIJ_M);
    });
  };
}

interface Opzet {
  wereld: Loopwereld;
  leven: ReturnType<typeof maakLeven>;
  beeld: Beeld;
  zicht: ReturnType<typeof maakZicht>;
  speler: Omstander;
  zwart: Zwartrijders;
  /** Wie hier werkt, komt na de reizigers: die kijken naar wie er voor ze staat. */
  naloop: (sec: number, ik: Plaats) => void;
}

/** Eén beeld verder: iedereen leeft, houdt afstand en wordt getekend. */
export function maakRonde({ wereld, leven, beeld, zicht, speler, zwart, naloop }: Opzet) {
  const { drukte, navigatie } = wereld;
  const kiesBeurten = maakBeurten();
  const inDeWeg = maakInDeWeg();

  function loop(aanZet: readonly Reiziger[]) {
    const van = aanZet.map(({ loper }) => loper.plek);
    const gewoon = aanZet.filter((r) => !zwart.stuur(r, r.achterstand));
    for (const r of gewoon) leven.leef(r, r.achterstand);
    // Eerst buiten andermans poortje blijven en dan pas afstand houden: anders belandt iemand alsnog boven op een ander.
    aanZet.forEach((r, i) => void ((!r.zwart || gewoon.includes(r)) && blijfErbuiten(r.loper, van[i]!, navigatie)));
    // Twee keer: wie voor de een opzij gaat, kan zo weer tegen een ander aan staan.
    for (let keer = 0; keer < 2; keer++) for (const r of gewoon) if (r.aanwezig) houdAfstand(r, drukte, speler, navigatie);
    aanZet.forEach((r, i) => {
      if (r.aanwezig) werkHoudingBij(r, van[i]!, r.achterstand, wereld);
      [r.stapSec, r.achterstand] = [r.achterstand, 0];
    });
  }

  return (sec: number, er: readonly Reiziger[], ik: Plaats, oog: Plaats) => {
    zwart.ververs(sec, er);
    loop(kiesBeurten(er, sec, ik));
    zwart.kijkOm(sec, er);
    beeld.stappers.length = 0;
    for (const r of er) {
      // Wie in een rijdende trein zit, is al verschoven.
      if (r.rit?.mee) {
        letOp(groepVan(r), sec);
        werkHoudingBij(r, r.loper.plek, sec, wereld);
        [r.stapSec, r.achterstand] = [sec, 0];
      }
      r.inDeWeg = inDeWeg(r, sec, oog, ik);
      beeld.zet(r, r.stapSec, !r.inDeWeg && zicht.teken(r.houding));
      r.stapSec = 0;
    }
    naloop(sec, ik);
  };
}
