import * as THREE from 'three';
import { klem, meng } from '@/lib/rekenen/getal';
import { maakPersonages, type Personages } from '../../personage/personages';
import { garderobe } from '../../trein/reizigers/garderobe';
import type { Plaats, Stand } from '../../wereld/typen';
import type { Route } from './route';
import { vanBoot } from './steiger';
import type { maakVerteller } from './verteller';

/** De bruggen op het rondje: waar de boot eronder gaat en waar hij er weer uitkomt, in meters vanaf de steiger. */
export const BRUGGEN = [[61, 75], [285, 293], [442, 445], [598, 606], [852, 854], [972, 979], [1090, 1094]] as const;
/** Hier roepen ze: als je eraan komt, en als je aan de andere kant wegvaart. */
export const ROEP = { nadert: [18, 5], voorbij: [6, 16] } as const;
/** Zo ver van de leuning staan ze, en zo ver uit elkaar. */
const [LEUNING_M, NAAST_M, LOOP_MS, ZICHT_M] = [0.7, 0.45, 1.4, 70] as const;

export interface Bootzinnen {
  nadert: readonly string[];
  voorbij: readonly string[];
}

/** Twee mensen op de brug waar je naartoe vaart. Ze roepen iets, lopen naar de overkant en zwaaien je na. */
export function maakBrugmensen(route: Route, koud: boolean, { roep }: Pick<ReturnType<typeof maakVerteller>, 'roep'>) {
  const kast = garderobe(koud);
  const groep = new THREE.Group();
  let figuren: Personages | null = null;
  let [brug, over, riep, zwaait] = [-1, 0, 0, 0];

  function kies(langs: number) {
    const nieuw = BRUGGEN.findIndex(([, uit]) => langs < uit + ROEP.voorbij[1] + 4);
    if (nieuw === brug) return;
    [brug, over, riep] = [nieuw, 0, 0];
    if (figuren && nieuw >= 0) [0, 1].forEach((i) => figuren!.zetUiterlijk(i, kast.kleren[(nieuw * 2 + i) % kast.kleren.length]!));
  }
  function plek(i: number): Stand {
    const [van, tot] = BRUGGEN[brug]!;
    const marge = Math.min(LEUNING_M, (tot - van) * 0.35);
    const lijn = route.bij(meng(van + marge, tot - marge, over));
    return { ...vanBoot(lijn, (i ? 1 : -1) * NAAST_M, 0, 0), y: 0 };
  }
  function zeg(langs: number, zinnen: Bootzinnen | null) {
    const [van, tot] = BRUGGEN[brug]!;
    const nadert = langs > van - ROEP.nadert[0] && langs < van - ROEP.nadert[1];
    const voorbij = langs > tot + ROEP.voorbij[0] && langs < tot + ROEP.voorbij[1];
    const beurt = nadert ? 1 : voorbij ? 2 : 0;
    if (!zinnen || !beurt || riep >= beurt) return;
    const rij = nadert ? zinnen.nadert : zinnen.voorbij;
    if (!roep(rij[(brug * 3 + 1) % rij.length]!)) return;
    [riep, zwaait] = [beurt, 4];
  }
  return {
    groep,
    /** `langs` is waar de boot is, `oog` waar jij kijkt. */
    ververs(sec: number, langs: number, oog: Plaats, zinnen: Bootzinnen | null) {
      kies(langs);
      if (brug < 0) return void (groep.visible = false);
      zeg(langs, zinnen);
      zwaait -= sec;
      const [van, tot] = BRUGGEN[brug]!;
      const loopt = langs > van && over < 1;
      if (loopt) over = klem(over + (LOOP_MS * sec) / Math.max(1, tot - van - 2 * LEUNING_M));
      const midden = route.bij((van + tot) / 2);
      groep.visible = Math.hypot(midden.x - oog.x, midden.z - oog.z) < ZICHT_M && kast.isKlaar();
      if (!groep.visible) return;
      if (!figuren) {
        figuren = maakPersonages([0, 1].map((i) => kast.kleren[(brug * 2 + i) % kast.kleren.length]!), { zuinig: true });
        groep.add(figuren.groep);
      }
      for (const i of [0, 1]) {
        const stand = plek(i);
        const hoek = over > 0 ? stand.hoek : stand.hoek + Math.PI;
        const gebaar = loopt ? 'lopen' : zwaait > 0 ? 'zwaaien' : 'staan';
        figuren.zet(i, { ...stand, hoek, gebaar, snelheid: loopt ? LOOP_MS : 0 }, sec);
      }
      figuren.klaar(oog as THREE.Vector3);
    },
    opruimen: () => figuren?.opruimen(),
  };
}
