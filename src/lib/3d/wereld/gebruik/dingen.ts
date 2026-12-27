import { IK } from '../../winkel/bouwWinkel';
import { bakDing } from '../../winkel/bediening/bak';
import type { Stationswereld } from '../../station/typen';
import { AFVALSOORTEN, type Afval, type Bak } from '../afval/afval';
import type { Bedienbaar, Navigatie, Stand } from '../typen';

/** Zo ver blijf je voor een prullenbak staan. */
const VOOR_BAK_M = 0.65;
/** `bakDing` telt deze hoogte zelf op bij de vloer onder de bak. */
const BAKHOOGTE_M = 0.9;
/** Paal, pomp en balie van de stalling doen nog niets wat je merkt; fietsen komen uit `wereld/fiets`. */
const NOG_ZONDER = 'stalling-';

interface Opzet {
  station: Pick<Stationswereld, 'bedienbaar' | 'bakken'>;
  navigatie: Navigatie;
  afval: Afval;
  ik: () => Stand;
  /** Het volgende stuk afval uit je tas. */
  neemAfval: () => void;
}

/** Een bak heeft geen vaste voorkant: je gaat staan aan de kant waar je vandaan komt. */
function bakVan(bak: Bak, { navigatie, afval, ik, neemAfval }: Opzet): Bedienbaar {
  const { x, y, z } = bak.plek;
  function sta(): Stand {
    const van = ik();
    const [dx, dz] = [x - van.x, z - van.z];
    const ver = Math.hypot(dx, dz);
    const deel = ver > VOOR_BAK_M ? (ver - VOOR_BAK_M) / ver : 0;
    return { ...navigatie.stap(van, dx * deel, dz * deel), hoek: Math.atan2(dx, -dz) };
  }
  const ding = bakDing({ ...bak, plek: { x, y: y - BAKHOOGTE_M, z } }, { x, y, z, hoek: 0 }, afval, IK, neemAfval);
  /** Alleen de bak waar dit in hoort, en alleen als je iets weg te gooien hebt. */
  const past = () => {
    const stuk = afval.inHand(IK);
    return stuk !== null && (!bak.soort || AFVALSOORTEN[stuk.soort].bak === bak.soort);
  };
  return { ...ding, sta, handelingen: () => (past() ? ding.handelingen() : []), reden: () => (past() ? ding.reden!() : null) };
}

/** Alles in het station zelf dat je kunt gebruiken. */
export function stationsdingen(opzet: Opzet): Bedienbaar[] {
  const { bedienbaar = [], bakken = [] } = opzet.station;
  for (const bak of bakken) opzet.afval.zetBak(bak);
  return [...bedienbaar.filter(({ id }) => !id.startsWith(NOG_ZONDER)), ...bakken.map((bak) => bakVan(bak, opzet))];
}
