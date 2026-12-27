import { wandenOm } from '@/lib/3d/trein/halte/binnen';
import { maakAanwijzer, wijsHoofd } from '@/lib/3d/wereld/gebruik/aanwijzer';
import { maakGebruik } from '@/lib/3d/wereld/gebruik/maakGebruik';
import { isTeZien, zoekTikplek } from '@/lib/3d/wereld/plaats/tikplek';
import type { Plaats } from '@/lib/3d/wereld/typen';
import type { Acties } from '../spel/acties';
import type { Wereldbouw } from '../spel/bouwWereld';
import type { Luisteraars } from './luisteraars';

/** Verbindt de knop voor alles wat je kunt gebruiken met je personage en je vinger. */
export function maakDoen(bouw: Wereldbouw, { loopEnDoe }: Acties, luister: Luisteraars) {
  const { dingen, winkels, speler, station, kijker, toneel, reizigers, halte, poortgang: { bedoelt } } = bouw;
  const { navigatie, ruimte } = station;
  reizigers.praat?.zetScherm(luister);
  const zichtbaar = (plek: Plaats) => isTeZien(toneel.camera.position, plek, ruimte);
  const gebruik = maakGebruik({
    dingen, speler, navigatie, tas: winkels.tashandelingen, loop: loopEnDoe, bedoelt, zichtbaar, ...luister,
  });
  const wijs = maakAanwijzer(toneel.camera);
  function ververs(sec: number, snelheid: number) {
    gebruik.ververs(sec, snelheid);
    toneel.camera.updateMatrixWorld();
    const { ding, erbij, rondom } = gebruik.plekken();
    const zieJezelf = !kijker.doorEigenOgen() && speler.bezig() !== 'vliegen';
    luister.bijPlekken({
      ding: ding && wijs(ding), erbij: erbij && wijs(erbij), rondom: rondom.flatMap((plek) => wijs(plek) ?? []),
      ik: zieJezelf ? wijsHoofd(wijs, speler.stand(), speler.bezig() === 'zitten') : null,
    });
  }
  function tikOp(x: number, y: number): boolean {
    const [oog, richting] = [toneel.camera.position, kijker.richting(x, y)];
    const vloer = zoekTikplek(oog, richting, navigatie, ruimte, wandenOm(halte));
    const tot = vloer ? Math.hypot(vloer.x - oog.x, vloer.y - oog.y, vloer.z - oog.z) : Infinity;
    return gebruik.tik({ oog, richting, tot, zichtbaar });
  }
  return { ...gebruik, ververs, tikOp };
}
