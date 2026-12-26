import { maakToeval } from '@/lib/rekenen/toeval';
import { kiesOnderdelen, onderdeel } from '../../personage/onderdelen';
import type { Uiterlijk } from '../../personage/uiterlijk';
import { maakKleerkast } from '../../reizigers/kleerkast';

/** Zoveel verschillende figuren zijn er; ook zoveel mensen tekenen we hooguit tegelijk. */
export const MEESTE = 14;
const ZAAD = 7;
/** Vormen die iedereen deelt. */
const GEDEELD = ['spullen', 'midden', 'verweg'];

/** Een rugzak of koffer steekt door de stoel; die ligt in het rek. */
function zittend(uiterlijk: Uiterlijk): Uiterlijk {
  Object.assign(uiterlijk.accessoires, { koffer: null, stok: false, tas: { ...uiterlijk.accessoires.tas, soort: 'geen' } });
  return uiterlijk;
}

function maakGarderobe(koud: boolean) {
  const kleren = maakKleerkast(MEESTE, koud, maakToeval(ZAAD)).alles.map(zittend);
  const wacht = [...new Set([...GEDEELD, ...kleren.flatMap(kiesOnderdelen)])];
  return {
    kleren,
    /** Maakt één kledingstuk per keer. True als alles klaarligt. */
    maakVerder(): boolean {
      const naam = wacht.pop();
      if (naam) onderdeel(naam);
      return wacht.length === 0;
    },
  };
}
export type Garderobe = ReturnType<typeof maakGarderobe>;

const kasten = new Map<boolean, Garderobe>();

/** Alle treinen delen dezelfde kleren: die maken we maar één keer, stukje voor stukje, zodat het beeld niet stokt. */
export function garderobe(koud: boolean): Garderobe {
  let kast = kasten.get(koud);
  if (!kast) kasten.set(koud, (kast = maakGarderobe(koud)));
  return kast;
}
