import type { Coordinaat } from '@/services/ov/types';
import type { Bedienbaar, Plaats } from '../../../../wereld/typen';
import { naarMidden } from '../neerzetten';
import { BORD_HOOG, INFOBORDEN, LEUNT, PANEEL } from './lijst';

/** Verder dan dit hoeft niemand het bord te kennen. */
const BIJ_M = 12;
/** Zo ver ga je ervoor staan: achter de camera, zodat je jezelf niet in de weg staat. */
const LEES_M = 1.3;
/** Zo ver hangt de camera recht voor het paneel; dan vult het op een smalle telefoon net de breedte. */
const BLIK_M = 1.4;
/** De knop om te stoppen komt zo ver onder het paneel. */
const KNOP_M = 0.14;

/** Een bord dat je leest: wat erop staat, en waar de camera dan hangt. */
export interface Leesbord {
  naam: string;
  tekst: string;
  beeld: { plek: Plaats; naar: Plaats };
  knop: Plaats;
}

/** De infoborden die je kunt lezen, vlak bij jou, in meters rond dit middelpunt. */
export function infobordenBij(midden: Coordinaat, ik: Plaats, lees: (bord: Leesbord) => void): Bedienbaar[] {
  return INFOBORDEN.flatMap((bord) => {
    const punt = naarMidden(bord, midden);
    const [x, z] = punt(0, 0);
    if (Math.hypot(x - ik.x, z - ik.z) > BIJ_M) return [];
    const [staX, staZ] = punt(0, LEES_M);
    const op = (y: number, voor: number): Plaats => {
      const [px, pz] = punt(0, voor);
      return { x: px, y: BORD_HOOG + y, z: pz };
    };
    const onder = PANEEL.hoog / 2 + KNOP_M;
    const leesbord: Leesbord = {
      naam: bord.naam, tekst: bord.tekst, knop: op(-Math.cos(LEUNT) * onder, Math.sin(LEUNT) * onder),
      beeld: { plek: op(Math.sin(LEUNT) * BLIK_M, Math.cos(LEUNT) * BLIK_M), naar: op(0, 0) },
    };
    return [{
      id: `infobord-${bord.id}`, naam: `Infobord over ${bord.naam}`, bereik: 1.8,
      plek: () => ({ x, y: BORD_HOOG, z }),
      sta: () => ({ x: staX, y: 0, z: staZ, hoek: ((bord.KIJKT_NAAR + 180) * Math.PI) / 180 }),
      handelingen: () => [{ id: 'lees', naam: 'Lees het bord', gebaar: 'kijken' as const, doe: () => lees(leesbord) }],
    }];
  });
}
