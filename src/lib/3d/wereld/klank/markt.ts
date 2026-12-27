import type { Coordinaat } from '@/services/ov/types';
import { NAT } from '@/lib/3d/materiaal';
import { klankplekken } from '@/lib/3d/omgeving/bijzonder/markt/klinkt';
import { ZWERM } from '@/lib/3d/omgeving/bijzonder/markt/leven/duifstand';
import { orgelNu } from '@/lib/3d/omgeving/bijzonder/markt/orgel/stand';
import { terrasdrukte } from '@/lib/3d/omgeving/bijzonder/markt/terras/drukte';
import type { Punt } from '@/lib/3d/spoor/spoorpad';
import type { Straatklank } from './straat';

/** Zo hoog hangen de klokken van de Nieuwe Kerk ongeveer. */
const KLOK_M = 50;
/** Hoofdhoogte van wie zit. */
const ZIT_M = 1.1;

type Klank = Pick<Straatklank, 'voegTorenToe' | 'voegOrgelToe' | 'voegTerrasToe' | 'voegDuivenToe' | 'duivenVliegenOp'>;
const op = ([x, z]: Punt, y = 0) => ({ x, y, z });

/** De klokken van de Nieuwe Kerk, het draaiorgel, de terrassen en de duiven. Null bij een ander station. */
export function zetMarktklank(klank: Klank, midden: Coordinaat) {
  const plekken = klankplekken(midden);
  if (!plekken) return null;
  const { toren, orgel, hoek, terrassen, duiven } = plekken;
  const zit = (groep: number) => op(duiven[ZWERM.plek[groep]!]!);
  const gehoord = [...ZWERM.opgevlogen];
  const zaten = ZWERM.plek.map((_, groep) => zit(groep));
  let [laatst, drukte] = [-Infinity, 0];
  const weg = [
    klank.voegTorenToe(op(toren, KLOK_M)),
    klank.voegOrgelToe({
      plek: op(orgel), hoek,
      speelt: () => orgelNu().speelt, maat: () => orgelNu().maat, wijsje: () => orgelNu().wijsje,
    }),
    ...terrassen.map((plek) => klank.voegTerrasToe(op(plek, ZIT_M), () => drukte)),
    ...ZWERM.plek.map((_, groep) => klank.voegDuivenToe(() => zit(groep), () => ZWERM.wakker)),
  ];
  return {
    /** Elk beeld: vliegt er een groepje op, dan klapperen de vleugels waar het zat. */
    ververs(nu = Date.now()) {
      if (Math.abs(nu - laatst) > 5000) [laatst, drukte] = [nu, terrasdrukte(nu, NAT.value)];
      ZWERM.opgevlogen.forEach((keer, groep) => {
        if (keer === gehoord[groep]) return;
        klank.duivenVliegenOp(zaten[groep]!);
        [gehoord[groep], zaten[groep]] = [keer, zit(groep)];
      });
    },
    opruimen: () => weg.forEach((stop) => stop()),
  };
}
