import * as THREE from 'three';
import { maakGemengdToeval, maakToeval } from '@/lib/rekenen/toeval';
import { maakPersonages, type Personages } from '../../personage/personages';
import type { Uiterlijk } from '../../personage/uiterlijk';
import { gidsUiterlijk } from '../../personage/werkkleding';
import { garderobe } from '../../trein/reizigers/garderobe';
import type { Plaats, Stand } from '../../wereld/typen';
import { ZITPLEKKEN } from '../model/banken';
import { VOLGORDE } from '../model/bouwBoot';
import { GIDSPLEK, KRUK } from '../model/binnen';
import { vanBoot } from './steiger';

/** Zoveel andere mensen varen er mee; dat is bedacht. */
const PASSAGIERS = 9;
const [GIDS, SCHIPPER, EERSTE] = [0, 1, 2] as const;
/** Zo ver naar voren zitten je heupen op de bank. */
const ZIT_M = 0.07;
/** De stoel voor jou: op de tweede rij, schuin voor de gids en niet achter de schipper. Ernaast en ervoor blijft vrij. */
export const MIJN_PLEK = ZITPLEKKEN[5]!;
const VRIJ = [0, 1, 4, 5];

/** De schipper lijkt op de gids, met een donkerblauwe jas. Eigen ontwerp. */
function schipperUiterlijk(): Uiterlijk {
  const mens = gidsUiterlijk(maakGemengdToeval(83));
  return { ...mens, kleding: { ...mens.kleding, jas: { soort: 'blazer', kleur: '#1f2c44' } } };
}

/** Wie er meevaart, verdeeld over de banken achter jou. */
export function kiesBanken(zaad: number): number[] {
  const toeval = maakToeval(zaad);
  const vrij = ZITPLEKKEN.map((_, i) => i).filter((i) => !VRIJ.includes(i));
  return Array.from({ length: PASSAGIERS }, () => vrij.splice(Math.floor(toeval() * vrij.length), 1)[0]!);
}

const isKoud = (nu: number) => [10, 11, 0, 1, 2].includes(new Date(nu).getUTCMonth());

/** De gids, de schipper en de andere passagiers. Ze horen bij de boot en worden dus vóór het deksel getekend. */
export function maakOpvarenden(nu: number) {
  const kast = garderobe(isKoud(nu));
  const banken = kiesBanken(Math.floor(nu / 3_600_000) % 997);
  let figuren: Personages | null = null;
  let tijd = 0;

  function maak(): Personages {
    const kleren = banken.map((_, i) => kast.kleren[i % kast.kleren.length]!);
    const nieuw = maakPersonages([gidsUiterlijk(maakGemengdToeval(47)), schipperUiterlijk(), ...kleren], { zuinig: true });
    for (const deel of nieuw.groep.children) deel.raycast = () => {};
    return nieuw;
  }
  function zet(wie: Personages, boot: Stand, sec: number, praat: boolean) {
    const zittend = { gebaar: 'zitten', zit: true, snelheid: 0 } as const;
    const om = boot.hoek + Math.PI;
    // De gids kijkt om beurten naar links en naar rechts, zodat iedereen meedoet.
    wie.zet(GIDS, {
      ...vanBoot(boot, GIDSPLEK.x, GIDSPLEK.y, GIDSPLEK.z + ZIT_M), ...zittend, hoek: om, gebaar: praat ? 'praten' : 'zitten',
      blik: Math.sin(tijd * 0.35) * 0.4,
    }, sec);
    wie.zet(SCHIPPER, { ...vanBoot(boot, KRUK.x, KRUK.y, KRUK.z - ZIT_M), ...zittend }, sec);
    banken.forEach((bank, i) => {
      const { x, y, z } = ZITPLEKKEN[bank]!;
      const blik = Math.sin(tijd * 0.12 + i * 2.1) * 0.7 + Math.sign(x) * 0.3;
      wie.zet(EERSTE + i, { ...vanBoot(boot, x, y, z - ZIT_M), ...zittend, blik }, sec);
    });
  }
  return {
    groep: new THREE.Group(),
    ververs(sec: number, boot: Stand, oog: Plaats, praat: boolean) {
      if (!figuren) {
        if (!kast.isKlaar()) return;
        figuren = maak();
        this.groep.add(figuren.groep);
      }
      tijd += sec;
      zet(figuren, boot, sec, praat);
      figuren.klaar(oog as THREE.Vector3);
      for (const deel of figuren.groep.children) deel.renderOrder = VOLGORDE.boot;
    },
    opruimen: () => figuren?.opruimen(),
  };
}
